#!/usr/bin/env node
// 死链与静态自检：扫 dist 里每个 HTML 页，检查
//   - 站内链接 / 图片 / 脚本 / 样式引用都能在 dist 里落到文件（含锚点 id）
//   - 每页有 <title>、meta description、canonical、且恰好一个 h1
//   - sitemap 列出预期的页面集合，且每条都指向存在的 HTML
//   - 可见文本不含站点规范禁用的词
//   - 首页正文在静态 HTML 里（关掉 JS 仍可读）
//   - dist 里不含内部路径与测试凭证
//
// 用法：node scripts/check-links.mjs   （先 npm run build）

import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const SITE = 'https://nanosec.dev';
// astro.config.mjs 里 Starlight 的站点级 description；页面不写自己的描述时会回退到它。
const SITE_DESCRIPTION =
  'NanoSec 是自托管的多用户 AI 员工平台：每个账号一个隔离容器，账号下的多个智能体共用它；企微、飞书、微信客服、网页与 CLI 到同一个人、同一份历史。Go 编写，AGPL-3.0。';

// 首版 8 页（site-map）+ P2 内容页 4 个（/channels/ /compare/ /compare/openbot/ /faq/）。404 进 dist，但不进 sitemap。
const EXPECTED = [
  '/',
  '/channels/',
  '/compare/',
  '/compare/openbot/',
  '/faq/',
  '/docs/quickstart/',
  '/security/',
  '/changelog/',
  '/deploy/',
  '/brand/',
  '/404/',
];
// /404/ 不进 sitemap；其余页面（含已公开的 /compare/openbot/，B-51）全部进。
const EXPECTED_IN_SITEMAP = EXPECTED.filter((p) => p !== '/404/');

const BANNED = ['最', '第一', '免费', '一键', '颠覆', '赋能', '本地优先', '数据不出你的电脑'];
// 不该出现在公开页面里的内容：主目录绝对路径、内部回环端口、内部开发域名、硬编码凭证。
const LEAKS = [
  ['绝对主目录路径', /\/home\/[a-z0-9._-]+\//i],
  ['内部回环端口 14504', /:14504\b/],
  ['内部开发域名', /devnanosec|\.kobeyoung81\.cn/i],
  ['疑似硬编码凭证', /\b(password|passwd|token|secret)\s*[:=]\s*["'][^"']{6,}["']/i],
];

const failures = [];
const checks = [];
const fail = (msg) => failures.push(msg);
const ok = (msg) => checks.push(msg);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

/** dist 里的 HTML 文件 → 页面 URL 路径（并给出锚点所在文件的映射）。 */
function urlPathFor(file) {
  const rel = relative(DIST, file).split(sep).join('/');
  if (rel === 'index.html') return '/';
  if (rel === '404.html') return '/404/';
  if (rel.endsWith('/index.html')) return '/' + rel.slice(0, -'index.html'.length);
  return '/' + rel;
}

/** 将页面 URL 路径映射到 dist 里的文件；找不到返回 null。 */
function fileForUrlPath(pathname) {
  const clean = decodeURIComponent(pathname.split('#')[0].split('?')[0]);
  if (clean === '/') return 'index.html';
  if (clean === '/404' || clean === '/404/') return '404.html';
  const noSlash = clean.endsWith('/') ? clean.slice(0, -1) : clean;
  const base = noSlash.slice(1);
  const candidates = clean.endsWith('/')
    ? [base + '/index.html']
    : [base + '.html', base + '/index.html', base];
  for (const candidate of candidates) {
    const full = join(DIST, candidate);
    if (existsSync(full) && statSync(full).isFile()) return candidate;
  }
  return null;
}

function decodeEntities(text) {
  return text
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

function visibleText(html) {
  return decodeEntities(
    html
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, ' ')
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, ' ')
      .replace(/<[^>]+>/g, ' ')
  ).replace(/\s+/g, ' ');
}

const htmlFiles = walk(DIST)
  .filter((f) => f.endsWith('.html'))
  .sort();

if (htmlFiles.length === 0) {
  console.error('FAIL: dist 里没有 HTML，先跑 npm run build');
  process.exit(1);
}

const pageSet = new Set(htmlFiles.map(urlPathFor));
for (const expected of EXPECTED) {
  if (!pageSet.has(expected)) fail(`缺少预期页面 ${expected}`);
}
if (EXPECTED.every((p) => pageSet.has(p))) ok(`${EXPECTED.length} 个预期页面齐全：${EXPECTED.join(' ')}`);

let linkCount = 0;

for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8');
  const pageUrl = urlPathFor(file);
  const name = relative(DIST, file);

  // --- 页面元信息 ---
  const title = html.match(/<title>([^<]*)<\/title>/)?.[1]?.trim();
  if (!title) fail(`${name}: 缺 <title>`);
  const description = html.match(/<meta\s+name="description"\s+content="([^"]*)"/i)?.[1]?.trim();
  if (!description) fail(`${name}: 缺 meta description`);
  else if (description === SITE_DESCRIPTION) fail(`${name}: 用了站点级默认 description，缺页面自己的描述`);
  const canonical = html.match(/<link\s+rel="canonical"\s+href="([^"]*)"/i)?.[1]?.trim();
  if (!canonical) fail(`${name}: 缺 canonical`);
  else if (canonical !== SITE + pageUrl) fail(`${name}: canonical=${canonical}，期望 ${SITE + pageUrl}`);
  const ogImage = html.match(/<meta\s+property="og:image"\s+content="([^"]*)"/i)?.[1]?.trim();
  if (!ogImage) fail(`${name}: 缺 og:image`);
  else if (!ogImage.startsWith(SITE + '/')) fail(`${name}: og:image 不是本站绝对地址 ${ogImage}`);
  else if (!fileForUrlPath(new URL(ogImage).pathname)) fail(`${name}: og:image 指向的文件不存在 ${ogImage}`);
  const twitterImage = html.match(/<meta\s+name="twitter:image"\s+content="([^"]*)"/i)?.[1]?.trim();
  if (!twitterImage) fail(`${name}: 缺 twitter:image`);
  const h1s = html.match(/<h1\b[^>]*>/gi) ?? [];
  if (h1s.length !== 1) fail(`${name}: h1 个数=${h1s.length}，期望 1`);

  // --- 站内引用 ---
  const refs = new Set();
  for (const m of html.matchAll(/<a\b[^>]*\bhref="([^"]*)"/gi)) refs.add(m[1]);
  for (const m of html.matchAll(/<img\b[^>]*\bsrc="([^"]*)"/gi)) refs.add(m[1]);
  for (const m of html.matchAll(/<img\b[^>]*\bsrcset="([^"]*)"/gi)) {
    for (const part of m[1].split(',')) {
      const url = part.trim().split(/\s+/)[0];
      if (url) refs.add(url);
    }
  }
  for (const m of html.matchAll(/<script\b[^>]*\bsrc="([^"]*)"/gi)) refs.add(m[1]);
  for (const m of html.matchAll(/<link\b[^>]*\bhref="([^"]*)"/gi)) {
    if (!/\brel="(canonical|alternate|sitemap|icon)"/i.test(m[0])) refs.add(m[1]);
  }

  for (const ref of refs) {
    if (
      ref === '' ||
      ref.startsWith('#') ||
      /^[a-z][a-z0-9+.-]*:/i.test(ref) ||
      ref.startsWith('//')
    ) {
      continue;
    }
    linkCount += 1;
    const absolute = ref.startsWith('/') ? ref : new URL(ref, SITE + pageUrl).pathname + new URL(ref, SITE + pageUrl).hash;
    const [pathPart, hashPart] = absolute.split('#');
    const target = fileForUrlPath(pathPart);
    if (!target) {
      fail(`${name}: 站内链接指向不存在的文件 ${ref}`);
      continue;
    }
    if (hashPart) {
      const targetHtml = readFileSync(join(DIST, target), 'utf8');
      const escaped = hashPart.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const hasAnchor = new RegExp(`\\bid="${escaped}"|\\bname="${escaped}"`).test(targetHtml);
      if (!hasAnchor) fail(`${name}: 链接锚点不存在 ${ref}`);
    }
  }

  if (pageUrl === '/404/') {
    const mainHtml = html.match(/<main[\s\S]*<\/main>/)?.[0] ?? '';
    for (const must of ['href="/"', 'href="/docs/quickstart/"', 'href="/changelog/"']) {
      if (!mainHtml.includes(must)) fail(`${name}: 404 页正文缺少出口链接 ${must}`);
    }
    if (/type="search"/i.test(html) || /pagefind/i.test(html)) fail(`${name}: 404 页不应有搜索框`);
  }

  // /compare/openbot/ 的 noindex 与旧 O1 文案由下面「P2 内容页」一节统一断言。

  // --- 可见文本：禁用词 ---
  const text = visibleText(html);
  for (const word of BANNED) {
    if (text.includes(word)) fail(`${name}: 可见文本含禁用词「${word}」`);
  }

  // --- 内部路径 / 凭证 ---
  for (const [label, pattern] of LEAKS) {
    if (pattern.test(html)) fail(`${name}: 含不应出现的内容「${label}」`);
  }
}

ok(`检查了 ${htmlFiles.length} 个页面、${linkCount} 条站内引用，全部落到 dist 文件`);

// --- 首页：独立落地页 + 中英双语 + P1 验收条款 ---
const homeHtml = readFileSync(join(DIST, 'index.html'), 'utf8');
const homeText = visibleText(homeHtml);
if (/class="page sl-flex"|data-has-sidebar|starlight/i.test(homeHtml)) {
  fail('首页仍在 Starlight 文档壳里（应独立落地页，不再套 StarlightPage）');
}
for (const id of [
  'product',
  'orchestration',
  'how',
  'capabilities',
  'screens',
  'channels',
  'deploy',
  'compare',
  'security',
  'faq',
  'evidence',
]) {
  if (!new RegExp(`<section[^>]*\\bid="${id}"`).test(homeHtml)) {
    fail(`首页缺少落地页分屏 #${id}`);
  }
}
for (const nav of [
  'href="#product"',
  'href="#orchestration"',
  'href="/channels/"',
  'href="#deploy"',
  'href="/compare/"',
  'href="/faq/"',
  'href="/docs/quickstart/"',
  'href="/changelog/"',
  'https://github.com/kobeyoung81/nanosec',
]) {
  if (!homeHtml.includes(nav)) fail(`首页顶栏缺少入口 ${nav}`);
}
if (!homeHtml.includes('href="/brand/"')) fail('首页页脚缺少品牌页入口 /brand/');
if (!homeHtml.includes('href="/compare/openbot/"')) fail('首页缺少到 /compare/openbot/ 的链接（B-54）');
if (!homeHtml.includes('href="/faq/"')) fail('首页缺少到 /faq/ 的链接（B-53/B-54）');
for (const phrase of [
  '把 AI 团队，装进你自己的机房。',
  '看它怎么干活',
  '照着装起来',
  '编排总览',
  '派活',
  '编排',
  '落地',
  '三条能力',
  '渠道原生',
  '可审计',
  '真实界面',
  '六条渠道',
  '三条核心命令',
  'FAQ',
  '事实出处',
  'v0.5.0-rc13',
  'AGPL-3.0',
]) {
  if (!homeText.includes(phrase)) fail(`首页静态 HTML 里找不到正文短语「${phrase}」`);
}
for (const phrase of [
  'Put an AI team inside your own machine room.',
  'Orchestration at a glance',
  'See it at work',
  'Three capabilities',
  'Six channels',
  'Fact sources',
]) {
  if (!homeText.includes(phrase)) fail(`首页英文版里找不到短语「${phrase}」`);
}
const zhBlocks = (homeHtml.match(/data-lang-block="zh"/g) ?? []).length;
const enBlocks = (homeHtml.match(/data-lang-block="en"/g) ?? []).length;
if (zhBlocks === 0 || zhBlocks !== enBlocks) {
  fail(`首页中英结构不一致：zh block=${zhBlocks}，en block=${enBlocks}`);
}
if (!homeHtml.includes('data-set-lang="zh"') || !homeHtml.includes('data-set-lang="en"')) {
  fail('首页缺少可点的语言切换按钮');
}
for (const stale of ['41/41', '十分钟']) {
  if (homeText.includes(stale)) fail(`首页含无出处的数字/说法「${stale}」`);
}
if (!homeText.includes('容器按档位限配额，存储按用户设上限') || homeText.includes('容器与存储按档位')) {
  fail('首页能力卡应区分「容器按档位配额」与「存储按用户上限」（B-1）');
}
if (!homeText.includes('containers have tiered quotas and storage has a per-user ceiling')) {
  fail('首页英文能力卡应区分容器档位配额与存储按用户上限（B-1）');
}
if (!homeText.includes('十个服务')) fail('首页缺少「十个服务」口径');
for (const service of [
  'nanoadmin',
  'nanoagent',
  'nanoartifacts',
  'nanoauth',
  'nanobus',
  'nanobusiness',
  'nanogateway',
  'nanoportal',
  'nanoprovisioner',
  'nanoworkspace',
]) {
  if (!homeText.includes(service)) fail(`首页「十个服务」清单缺少 ${service}`);
}
// 首屏图 ≤200 KB，且有缩小版 / srcset。
const heroSources = [
  'shot-home-console-light-zh-640x400.webp',
  'shot-home-console-light-zh-1280x800.webp',
  'shot-home-console-light-zh-2020x1263.webp',
];
for (const name of heroSources) {
  const full = join(DIST, 'assets', name);
  if (!existsSync(full)) fail(`首屏图缩小版缺失 assets/${name}`);
  else if (statSync(full).size > 200000) {
    fail(`首屏图 assets/${name} 体积 ${statSync(full).size} B > 200000 B`);
  }
}
const heroFigures = homeHtml.match(/<figure class="ns-hero-shot"[\s\S]*?<\/figure>/g) ?? [];
if (heroFigures.length < 2) fail('首页缺少中英两份首屏图');
for (const fig of heroFigures) {
  if (!/srcset="[^"]*shot-home-console-light-zh-640x400\.webp 640w[^"]*1280w[^"]*2020w/.test(fig)) {
    fail('首页首屏图缺少 640/1280/2020 srcset');
  }
}
for (const img of homeHtml.match(/<img\b[^>]*>/g) ?? []) {
  if (/-1280x800\.webp/.test(img) && !/\bsrcset="/.test(img)) {
    fail(`首页图片缺少 srcset：${img.slice(0, 90)}`);
  }
}
if ((homeHtml.match(/class="ns-tab-panel ns-act"/g) ?? []).length < 6) {
  fail('首页缺少三幕 tab（中英各 3 个 details 面板）');
}
if ((homeHtml.match(/class="ns-faq"/g) ?? []).length < 10) {
  fail('首页 FAQ details 少于 5 条（中英两份）');
}
if (!homeHtml.includes('class="ns-evidence"')) fail('首页缺少折叠的事实出处 details');
if (!homeText.includes('inline / uri / repo / artifact')) fail('首页三幕③ locator 列举缺 repo（B-58）');
if (/每位 AI 员工一个隔离容器/.test(homeText)) fail('首页仍写「每位 AI 员工一个隔离容器」（B-59）');
if (!homeText.includes('账号下的多个智能体共用这个容器')) fail('首页 FAQ 第 1 条应写每个账号一个隔离容器（B-59）');
if (!homeText.includes('「多租户」口径来自产品《定位一页纸》')) fail('首页事实出处应注明「多租户」口径（B-60）');
ok('首页：独立落地页、中英同结构、11 个分屏、首屏图 ≤200 KB 且有 srcset');

// --- P2 内容页：/channels/ /compare/ /compare/openbot/ /faq/（B-50..B-56）---
const pageHtml = (p) => readFileSync(join(DIST, p.slice(1), 'index.html'), 'utf8');
const bilingual = (name, html) => {
  const zh = (html.match(/data-lang-block="zh"/g) ?? []).length;
  const en = (html.match(/data-lang-block="en"/g) ?? []).length;
  if (zh === 0 || zh !== en) fail(`${name}: 中英结构不一致（zh=${zh}, en=${en}）`);
  if (!html.includes('data-set-lang="zh"') || !html.includes('data-set-lang="en"')) {
    fail(`${name}: 缺少可点的语言切换按钮`);
  }
};

const channelsHtml = pageHtml('/channels/');
const channelsText = visibleText(channelsHtml);
bilingual('/channels/', channelsHtml);
for (const id of ['web', 'wecom', 'feishu', 'wechatkf', 'cli', 'miniapp']) {
  if (!channelsHtml.includes(`id="zh-ch-${id}"`) || !channelsHtml.includes(`id="en-ch-${id}"`)) {
    fail(`/channels/: 缺少渠道小节 ${id}`);
  }
}
for (const phrase of [
  '六条渠道：怎么接、能干什么、限制',
  '渠道配置（通用）',
  '网页对话',
  '企业微信',
  '飞书',
  '微信客服',
  '微信小程序',
  '怎么接',
  '能干什么',
  '限制',
  'How to connect',
  'What it does',
  'Limits',
  '不是主通用聊天界面',
]) {
  if (!channelsText.includes(phrase)) fail(`/channels/: 缺少内容「${phrase}」`);
}
for (const [label, expected] of [
  ['怎么接', 6],
  ['能干什么', 6],
  ['限制', 6],
]) {
  const n = (channelsHtml.match(new RegExp(`<h3>${label}</h3>`, 'g')) ?? []).length;
  if (n !== expected) fail(`/channels/: 中文「${label}」小节 ${n} 个，期望 ${expected}`);
}

const faqHtml = pageHtml('/faq/');
const faqText = visibleText(faqHtml);
bilingual('/faq/', faqHtml);
if ((faqHtml.match(/class="ns-faq"/g) ?? []).length < 16) fail('/faq/: FAQ details 少于 16 条（中英各 8 条）');
if (/每位 AI 员工一个隔离容器/.test(faqText)) fail('/faq/: 仍写「每位 AI 员工一个隔离容器」（B-59）');
if (!faqText.includes('账号下的多个智能体共用这个容器')) fail('/faq/: 第 1 条应写每个账号一个隔离容器（B-59）');
if (!faqText.includes('「多租户」口径来自产品《定位一页纸》')) fail('/faq/: 事实出处应注明「多租户」口径（B-60）');

const compareIndexHtml = pageHtml('/compare/');
const compareIndexText = visibleText(compareIndexHtml);
bilingual('/compare/', compareIndexHtml);
if (!compareIndexHtml.includes('href="/compare/openbot/"')) fail('/compare/: 缺少到 /compare/openbot/ 的入口');
if (!compareIndexText.includes('openbot.run')) fail('/compare/: 缺少对照对象 openbot.run');
if (!compareIndexHtml.includes('href="/#compare"')) fail('/compare/: 缺少回首页对比一节的入口');
if (!compareIndexHtml.includes('class="ns-compare-table"')) fail('/compare/: 缺少类别级对比表');

const compareHtml = pageHtml('/compare/openbot/');
const compareText = visibleText(compareHtml);
bilingual('/compare/openbot/', compareHtml);
if (/<meta\s+name="robots"\s+content="noindex"/i.test(compareHtml)) {
  fail('/compare/openbot/: 已公开（B-51），不应再带 robots noindex');
}
for (const stale of ['本页不应上线', '待锁定', 'O1']) {
  if (compareText.includes(stale)) fail(`/compare/openbot/: 还含旧文案「${stale}」`);
}
if (!compareText.includes('openbot.run')) fail('/compare/openbot/: 缺少对照对象 openbot.run');
if (!compareText.includes('2026-12-24')) fail('/compare/openbot/: 缺少核查日期 2026-12-24');
if (!compareText.includes('未公开')) fail('/compare/openbot/: 查不到的项应写「未公开」');
let botCells = 0;
for (const tbody of compareHtml.matchAll(/<tbody>([\s\S]*?)<\/tbody>/g)) {
  for (const rowHtml of tbody[1].matchAll(/<tr\b[\s\S]*?<\/tr>/g)) {
    const tds = [...rowHtml[0].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1]);
    if (tds.length < 2) continue;
    botCells += 1;
    const right = tds[tds.length - 1];
    const hasSource =
      /未公开|Not published/.test(right) || /href="https:\/\/openbot\.run\/?"/.test(right);
    if (!hasSource) {
      fail(`/compare/openbot/: 右列有一格既没有出处也没有写「未公开」：${visibleText(right).slice(0, 60)}`);
    }
  }
}
if (botCells < 28) fail(`/compare/openbot/: 对照表右列 ${botCells} 格，期望中英共 ≥28 格（14 行 × 2）`);
ok('P2 内容页：/channels/、/compare/、/compare/openbot/、/faq/ 中英同结构、断言齐全');

// --- sitemap ---
const sitemapFiles = readdirSync(DIST).filter((f) => /^sitemap-\d+\.xml$/.test(f));
if (sitemapFiles.length === 0) {
  fail('dist 里没有 sitemap-*.xml');
} else {
  const locs = new Set();
  for (const f of sitemapFiles) {
    const xml = readFileSync(join(DIST, f), 'utf8');
    for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) locs.add(m[1]);
  }
  const paths = new Set([...locs].map((loc) => new URL(loc).pathname));
  for (const expected of EXPECTED_IN_SITEMAP) {
    if (!paths.has(expected)) fail(`sitemap 缺 ${expected}`);
  }
  for (const path of paths) {
    if (!fileForUrlPath(path)) fail(`sitemap 里的 ${path} 在 dist 里没有对应页面`);
  }
  for (const path of paths) {
    if (!EXPECTED_IN_SITEMAP.includes(path)) fail(`sitemap 里有预期之外的地址 ${path}`);
  }
  ok(`sitemap 含 ${paths.size} 个地址：${[...paths].sort().join(' ')}`);
}

// --- 旧浏览器产物扫描：Chrome 103 看不懂的东西不能漏进 dist ---
//   B-10 媒体查询范围语法（width>= / width<=，Chrome 104+）
//   B-11 Popover API（popovertarget / :popover-open，Chrome 114+）
//   B-12 :has()（Chrome 105+；CSS 选择器与 JS 里的 querySelectorAll）
const distFiles = walk(DIST);
const cssFiles = distFiles.filter((f) => f.endsWith('.css'));
const jsFiles = distFiles.filter((f) => f.endsWith('.js'));
for (const file of [...cssFiles, ...jsFiles]) {
  const text = readFileSync(file, 'utf8');
  const name = relative(DIST, file);
  if (file.endsWith('.css')) {
    for (const m of text.matchAll(/\b(?:width|height)\s*[<>]=?/g)) {
      fail(`${name}: 还有媒体查询范围语法 ${m[0]}（Chrome 104+）`);
    }
    for (const m of text.matchAll(/:popover-open/g)) {
      fail(`${name}: 还有 :popover-open（Chrome 114+）`);
    }
  }
  const hasCount = (text.match(/:has\(/g) ?? []).length;
  if (hasCount > 0) fail(`${name}: 还有 ${hasCount} 处 :has()（Chrome 105+）`);
}
for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8');
  const name = relative(DIST, file);
  if (/popovertarget\s*=/i.test(html)) fail(`${name}: 还有 popovertarget（Popover API，Chrome 114+）`);
  if (/<[a-z][^>]*\spopover(?:\s|=|>)/i.test(html)) fail(`${name}: 还有 popover 属性（Popover API）`);
}
const quickstartHtml = readFileSync(join(DIST, 'docs/quickstart/index.html'), 'utf8');
if (!/<button[^>]*aria-controls="starlight__sidebar"/.test(quickstartHtml)) {
  fail('文档页缺少不依赖 popover 的侧栏菜单按钮（应有 aria-controls="starlight__sidebar"）');
}
if (!quickstartHtml.includes('id="starlight__sidebar"')) {
  fail('文档页缺少侧栏面板 #starlight__sidebar');
}
const quickstartText = visibleText(quickstartHtml);
for (const phrase of [
  '模型中心',
  '添加服务商',
  '添加模型',
  '下发到内置类型',
  '首次对话',
  '内置智能体',
  '我的账户',
  '新建智能体',
  '运行中',
  '重启智能体',
  '用户容器',
  'docker compose down',
]) {
  if (!quickstartText.includes(phrase)) fail(`quickstart 缺少必需内容「${phrase}」`);
}
for (const stale of ['My Agent', '用户与智能体', '「账户」页']) {
  if (quickstartText.includes(stale)) fail(`quickstart 还写着过时或界面不存在的内容「${stale}」`);
}
// B-45：出处区间不能含主仓过时断言 docs/DEPLOYMENT.md:168-170（bus 无匿名 /healthz）。
if (quickstartHtml.includes('docs/DEPLOYMENT.md#L147-L208')) {
  fail('quickstart 出处仍引用 docs/DEPLOYMENT.md:147-208（含 168-170 过时断言）');
}
if (!quickstartHtml.includes('docs/DEPLOYMENT.md#L139-L167') || !quickstartHtml.includes('docs/DEPLOYMENT.md#L172-L208')) {
  fail('quickstart 出处应拆为 docs/DEPLOYMENT.md:139-167 与 172-208（避开 168-170）');
}
ok(
  `旧浏览器产物扫描：${cssFiles.length} 份 CSS 无媒体范围语法，CSS/JS 无 :has()，HTML 无 popover / popovertarget`,
);

// --- 资源文件存在性：public/assets 全部进 dist ---
const assetFiles = readdirSync(join(DIST, 'assets'));
for (const f of assetFiles) {
  if (!statSync(join(DIST, 'assets', f)).isFile()) fail(`assets/${f} 不是文件`);
}
ok(`dist/assets 有 ${assetFiles.length} 个文件`);

if (failures.length > 0) {
  console.error(`\nFAIL（${failures.length} 项）`);
  for (const f of failures) console.error('  - ' + f);
  process.exit(1);
}

console.log('PASS');
for (const c of checks) console.log('  ✓ ' + c);
