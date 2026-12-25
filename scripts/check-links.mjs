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

// 首版 8 页（site-map）+ P2 内容页 4 个（/channels/ /compare/ /compare/openbot/ /faq/）+ P3 内容页 4 个（/guides/ 两篇指南 /compare/dify/）。404 进 dist，但不进 sitemap。
const EXPECTED = [
  '/',
  '/channels/',
  '/compare/',
  '/compare/openbot/',
  '/compare/dify/',
  '/faq/',
  '/guides/',
  '/guides/wecom/',
  '/guides/upgrade-backup-rollback/',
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

// B-87：页面可见文本不出现仓库路径与行号引用。
const REPO_REF_PATTERNS = [
  [
    '文件名加行号',
    /[A-Za-z0-9_.-]+\.(?:md|go|json|ya?ml|ts|tsx|astro|py|sh|css|html|txt|mod|sum|toml):\d+(?:-\d+)?/,
  ],
  ['src/… 引用', /\bsrc\/[A-Za-z0-9_./-]+/],
  ['docs/deploy/scripts 仓库路径', /\b(?:docs|deploy|scripts)\/[A-Za-z0-9_./-]+\.[a-z0-9]+/],
  [
    '服务模块仓库路径',
    /\b(?:nanoadmin|nanoagent|nanoartifacts|nanoauth|nanobus|nanobusiness|nanogateway|nanoportal|nanoprovisioner|nanoworkspace|nanoui)\/[A-Za-z0-9_./-]+/,
  ],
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
// 每页解析通过的 JSON-LD 节点，供后面的结构化数据断言使用。
const ldNodes = new Map();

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
  const bilingualH1 = pageUrl === '/' && h1s.length === 2;
  if (h1s.length !== 1 && !bilingualH1) fail(`${name}: h1 个数=${h1s.length}，期望 1`);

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

  // --- B-87：页面可见文本不出现仓库路径与行号（文件名:行、src/…、模块路径、docs/deploy/scripts 文件）---
  for (const [label, pattern] of REPO_REF_PATTERNS) {
    const m = text.match(pattern);
    if (m) fail(`${name}: 可见文本含${label}「${m[0].slice(0, 80)}」`);
  }
  if (/[A-Za-z0-9_./-]+\.(?:md|go|json|ya?ml|ts|tsx):\d+/.test(html)) {
    fail(`${name}: 源文件里残留「文件名:行号」引用（B-87）`);
  }

  // --- 结构化数据（JSON-LD，B-61）：可解析、不写无来源的 rating / review ---
  const nodes = [];
  for (const m of html.matchAll(/<script\b[^>]*type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/gi)) {
    const raw = m[1];
    let parsed;
    try {
      parsed = JSON.parse(raw);
    } catch (err) {
      fail(`${name}: JSON-LD 不能 JSON.parse（${err.message}）`);
      continue;
    }
    if (/"aggregateRating"|"review"/.test(raw)) {
      fail(`${name}: JSON-LD 含无来源的 aggregateRating / review`);
    }
    for (const node of Array.isArray(parsed) ? parsed : [parsed]) {
      if (!node['@type']) fail(`${name}: JSON-LD 节点缺 @type`);
      else nodes.push(node);
    }
  }
  ldNodes.set(pageUrl, nodes);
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
  'screens',
  'orchestration',
  'capabilities',
  'security',
  'channels',
  'deploy',
  'compare',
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
  'href="/guides/"',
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
// 顶栏（SiteHeader 的 .ns-nav）本身要挂指南入口，不能只靠页脚出现 href。
const homeNavHtml = homeHtml.match(/<nav class="ns-nav"[\s\S]*?<\/nav>/)?.[0] ?? '';
const homeNavHrefs = [...homeNavHtml.matchAll(/<a\b[^>]*href="([^"]*)"/g)].map((m) => m[1]);
if (!homeNavHrefs.includes('/guides/')) fail('首页顶栏 .ns-nav 缺少 /guides/ 入口（B-63）');
if (homeNavHrefs.length !== 10) fail(`首页顶栏 .ns-nav 入口 ${homeNavHrefs.length} 个，期望 10（9 项 + GitHub）`);
if (!homeHtml.includes('href="/compare/openbot/"')) fail('首页缺少到 /compare/openbot/ 的链接（B-54）');
if (!homeHtml.includes('href="/faq/"')) fail('首页缺少到 /faq/ 的链接（B-53/B-54）');
if (!homeHtml.includes('href="/guides/wecom/"')) fail('首页缺少到企业微信指南的链接（B-63）');
if (!homeHtml.includes('href="/guides/upgrade-backup-rollback/"')) fail('首页缺少到升级备份回滚指南的链接（B-63）');
const homeCompact = homeText.replace(/\s+/g, '');
if (!homeCompact.includes('把AI团队，装进你自己的机房。')) {
  fail('首页静态 HTML 里找不到 h1 主句「把 AI 团队，装进你自己的机房。」');
}
if (!homeCompact.toLowerCase().includes('putanaiteaminsideyourownmachineroom')) {
  fail('首页英文 h1 主句缺失（Put an AI team inside your own machine room）');
}
for (const phrase of [
  '看它怎么干活',
  '照着装起来',
  '从一句话，到一次交付',
  '需求分析',
  '人工门',
  '运行记录 · 实时',
  '三条能力',
  '渠道原生',
  '可审计',
  '真实界面',
  '六条渠道',
  '三条命令',
  '三种部署形态',
  '安全与治理',
  '什么时候选 NanoSec',
  'FAQ',
  '事实出处',
  'v0.5.0-rc13',
  'AGPL-3.0',
]) {
  if (!homeText.includes(phrase)) fail(`首页静态 HTML 里找不到正文短语「${phrase}」`);
}
for (const phrase of [
  'See it at work',
  'From one sentence to a finished delivery',
  'Three capabilities',
  'Six channels',
  'Fact sources',
  'The real interface at a glance',
  'When to choose NanoSec',
  'Three commands',
]) {
  if (!homeText.includes(phrase)) fail(`首页英文版里找不到短语「${phrase}」`);
}
for (const lang of ['zh', 'en']) {
  const block = homeHtml.match(new RegExp(`<div[^>]*data-lang-block="${lang}"[^>]*>[\\s\\S]*?<h1`))?.[0] ?? '';
  if (!block) fail(`首页 ${lang} 语言块缺少 <h1>（B-93）`);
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
if (/一条命令起\s*10\s*个服务|Ten services in one command/.test(homeText)) {
  fail('首页部署形态不应写「一条命令起 10 个服务」（up 起 9 个常驻 + 2 个一次性，nanosec 在 agent profile）（B-1）');
}
if (!homeText.includes('9 个常驻服务') || !homeText.includes('Nine long-running services')) {
  fail('首页部署形态应写「9 个常驻服务（另有 2 个一次性初始化容器）」（B-1）');
}
if (homeText.includes('nanoadmin 实现') || !homeText.includes('nanoadmin 镜像')) {
  fail('首页证据区的服务 Dockerfile 证据应使用镜像业务标签（N-2）');
}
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
// 真实界面三张（工作台 / 作品库 / 管理台）：各有 640/1280/2020 WebP（≤200 KB），首页显示宽度 ≤560px（B-85）。
const shotStems = ['shot-home-console-light-zh', 'shot-brand-artifacts', 'shot-brand-admin'];
for (const stem of shotStems) {
  for (const suffix of ['640x400', '1280x800', '2020x1263']) {
    const name = `${stem}-${suffix}.webp`;
    const full = join(DIST, 'assets', name);
    if (!existsSync(full)) fail(`首页截图缩小版缺失 assets/${name}`);
    else if (statSync(full).size > 200000) {
      fail(`首页截图 assets/${name} 体积 ${statSync(full).size} B > 200000 B`);
    }
  }
  const re = new RegExp(`srcset="[^"]*${stem}-640x400\\.webp 640w[^"]*${stem}-1280x800\\.webp 1280w[^"]*${stem}-2020x1263\\.webp 2020w`);
  const matches = homeHtml.match(new RegExp(re.source, 'g')) ?? [];
  if (matches.length < 2) fail(`首页截图 ${stem} 缺少中英两份 640/1280/2020 srcset`);
}
for (const img of homeHtml.match(/<img\b[^>]*>/g) ?? []) {
  if (/-1280x800\.webp/.test(img) && !/\bsrcset="/.test(img)) {
    fail(`首页图片缺少 srcset：${img.slice(0, 90)}`);
  }
  if (/-1280x800\.webp/.test(img) && !/sizes="[^"]*560px/.test(img)) {
    fail(`首页截图 sizes 应限制在 560px 以内：${img.slice(0, 90)}`);
  }
}
const astroCss = readdirSync(join(DIST, '_astro')).filter((f) => f.endsWith('.css')).map((f) => join(DIST, '_astro', f));
const landingCssFile = astroCss.find((f) => /JsonLd\./.test(f)) ?? astroCss[0];
const landingCss = landingCssFile ? readFileSync(landingCssFile, 'utf8') : '';
const frameWidths = [...landingCss.matchAll(/\.ns-frame\{[^}]*max-width:\s*([^;}]+)/g)].map((m) => m[1].trim());
if (frameWidths.length === 0 || frameWidths.some((w) => w !== '560px')) {
  fail(`截图外框 .ns-frame 的最大宽度应全部为 560px（B-85），实测 ${JSON.stringify(frameWidths)}`);
}
if ((homeHtml.match(/class="ns-tab-panel ns-shot-panel"/g) ?? []).length < 6) {
  fail('首页缺少真实界面三张 tab（中英各 3 个 details 面板）');
}
// P4 首页结构（B-82/B-83/B-84/B-86/B-89）：场景、指标卡、流程图 + 日志、能力、治理、渠道、部署、对比。
for (const [label, pattern, min] of [
  ['首屏对话场景', /class="ns-scene"/g, 2],
  ['岗位徽章', /class="ns-agent /g, 8],
  ['指标卡', /class="ns-stat\b/g, 8],
  ['流程图节点', /class="ns-node/g, 12],
  ['人工门节点', /class="ns-node ns-node-gate"/g, 2],
  ['流程箭头', /class="ns-arrow"/g, 6],
  ['运行日志行', /class="ns-log-line"/g, 14],
  ['三条能力卡片', /class="ns-cap\b/g, 6],
  ['安全治理卡片', /class="ns-gov-card"/g, 8],
  ['渠道芯片', /class="ns-chip"/g, 12],
  ['服务名标签', /<div class="ns-svc ns-reveal">/g, 2],
  ['部署命令块', /class="ns-code-block ns-reveal"/g, 2],
  ['三种部署形态', /class="ns-dep ns-reveal"/g, 2],
  ['首页对比表', /class="ns-compare-table"/g, 2],
  ['滚动渐显', /ns-reveal/g, 10],
  ['内联 Lucide 图标', /class="ns-cap-ic"/g, 6],
]) {
  const count = (homeHtml.match(pattern) ?? []).length;
  if (count < min) fail(`首页缺少 P4 结构「${label}」（${count} < ${min}）`);
}
if (!homeHtml.includes('href="/favicon.ico"')) fail('首页缺少 /favicon.ico 声明（B-92）');
if ((homeHtml.match(/class="ns-faq"/g) ?? []).length < 10) {
  fail('首页 FAQ details 少于 5 条（中英两份）');
}
if (!homeHtml.includes('class="ns-evidence"')) fail('首页缺少折叠的事实出处 details');
if (!homeText.includes('inline / uri / repo / artifact')) fail('首页三幕③ locator 列举缺 repo（B-58）');
if (/每位 AI 员工一个隔离容器/.test(homeText)) fail('首页仍写「每位 AI 员工一个隔离容器」（B-59）');
if (!homeText.includes('账号下的多个智能体共用这个容器')) fail('首页 FAQ 第 1 条应写每个账号一个隔离容器（B-59）');
if (!homeText.includes('「多租户」口径来自产品《定位一页纸》')) fail('首页事实出处应注明「多租户」口径（B-60）');
ok('首页：独立落地页（P4 企业蓝视觉）、中英同结构、首屏对话场景 + 指标卡 + 流程图/日志 + ≤560px 三图 + 能力/治理/渠道/部署/对比');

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
if (!compareIndexHtml.includes('href="/compare/dify/"')) fail('/compare/: 缺少到 /compare/dify/ 的入口（B-63）');
if (!compareIndexText.includes('openbot.run')) fail('/compare/: 缺少对照对象 openbot.run');
if (!compareIndexText.includes('Dify')) fail('/compare/: 缺少对照对象 Dify（B-63）');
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
if (!compareText.includes('softwareVersion')) fail('/compare/openbot/: 版本行应指向 openbot.run 的 softwareVersion（B-68）');
if (/0\.96\.\d/.test(compareText)) fail('/compare/openbot/: 版本号写死会漂，改指向 openbot.run（B-68）');
ok('P2 内容页：/channels/、/compare/、/compare/openbot/、/faq/ 中英同结构、断言齐全');

// --- P3：/guides/、两篇指南、/compare/dify/（B-62/B-65/B-66）---
const guidesHtml = pageHtml('/guides/');
const guidesText = visibleText(guidesHtml);
bilingual('/guides/', guidesHtml);
if (!guidesHtml.includes('href="/guides/wecom/"')) fail('/guides/: 缺少到 /guides/wecom/ 的入口');
if (!guidesHtml.includes('href="/guides/upgrade-backup-rollback/"')) fail('/guides/: 缺少到 /guides/upgrade-backup-rollback/ 的入口');
for (const phrase of ['已有指南', '在企业微信里接入 NanoSec', '升级、备份与回滚']) {
  if (!guidesText.includes(phrase)) fail(`/guides/: 缺少内容「${phrase}」`);
}

const wecomHtml = pageHtml('/guides/wecom/');
const wecomText = visibleText(wecomHtml);
bilingual('/guides/wecom/', wecomHtml);
for (const phrase of [
  'channels.wecom.enabled',
  'channels.wecom.corpID',
  'channels.wecom.corpSecret',
  'channels.wecom.agentID',
  'channels.wecom.token',
  'channels.wecom.encodingAESKey',
  'channels.wecom.callbackAddr',
  ':8081',
  'no channels enabled',
  'docker compose restart nanogateway',
  'ack.enabled',
  '/callback',
  '127.0.0.1:14402:8080',
  'wecom: channel started',
]) {
  if (!wecomText.includes(phrase)) fail(`/guides/wecom/: 缺少内容「${phrase}」`);
}
for (const ref of [
  'docs/PRD.md#L337-L342',
  'nanoadmin/internal/seed/defaults.go#L23',
  'nanogateway/internal/config/loader.go#L15',
  'nanogateway/internal/config/loader.go#L84-L97',
  'nanogateway/internal/channel/wecom/adapter.go#L87',
  'nanogateway/internal/channel/wecom/adapter.go#L97',
  'docker-compose.yml#L316',
  'docs/ARCHITECTURE.md#L439-L442',
  'docs/ARCHITECTURE.md#L1003',
]) {
  if (!wecomHtml.includes(ref)) fail(`/guides/wecom/: 缺少出处链接 ${ref}`);
}
for (const label of ['产品需求', '架构说明', '网关配置加载', '企业微信适配器', '部署说明']) {
  if (!wecomText.includes(label)) fail(`/guides/wecom/: 出处链接应使用业务语言标签「${label}」（B-87）`);
}

const opsHtml = pageHtml('/guides/upgrade-backup-rollback/');
const opsText = visibleText(opsHtml);
bilingual('/guides/upgrade-backup-rollback/', opsHtml);
for (const phrase of [
  'docker compose up -d --build',
  '--force-recreate admin-init bus-init',
  'docker compose build nanosec',
  'mongodump --db nanosec',
  'nanosec-data-<user-id>',
  'sys_migrations',
  '14403',
  '14400',
  'NANOSEC_BUS_INTERNAL_TOKEN',
]) {
  if (!opsText.includes(phrase)) fail(`/guides/upgrade-backup-rollback/: 缺少内容「${phrase}」`);
}
for (const ref of [
  'docs/DEPLOYMENT.md#L293-L298',
  'docs/DEPLOYMENT.md#L304-L308',
  'docs/DEPLOYMENT.md#L610-L612',
  'docs/GIT-WORKFLOW.md#L139-L145',
  'docs/RELEASING.md#L32-L36',
  'CHANGELOG.md#L10-L23',
]) {
  if (!opsHtml.includes(ref)) fail(`/guides/upgrade-backup-rollback/: 缺少出处链接 ${ref}`);
}
for (const label of ['部署说明', '协作流程', '发布流程', '变更记录']) {
  if (!opsText.includes(label)) fail(`/guides/upgrade-backup-rollback/: 出处链接应使用业务语言标签「${label}」（B-87）`);
}

const difyHtml = pageHtml('/compare/dify/');
const difyText = visibleText(difyHtml);
bilingual('/compare/dify/', difyHtml);
if (/<meta\s+name="robots"\s+content="noindex"/i.test(difyHtml)) fail('/compare/dify/: 不应带 robots noindex');
if (!difyText.includes('dify.ai')) fail('/compare/dify/: 缺少对照对象 dify.ai');
if (!difyText.includes('2026-12-25')) fail('/compare/dify/: 缺少核查日期 2026-12-25');
if (!difyText.includes('未公开')) fail('/compare/dify/: 查不到的项应写「未公开」');
for (const phrase of [
  'Dify Enterprise 官网列 audit logs',
  'Dify Enterprise on the site lists audit logs',
  'WeCom Bot',
  'marketplace.dify.ai',
  'Compare models and prompts',
]) {
  if (!difyText.includes(phrase)) fail(`/compare/dify/: 缺少公开事实「${phrase}」`);
}
if (difyText.includes('README.md') || /\bLICENSE\b/.test(difyText)) {
  fail('/compare/dify/: 对照对象出处链接文字应是业务语言，不出现 README.md / LICENSE 文件名（R-4）');
}
if (!difyHtml.includes('href="https://marketplace.dify.ai/plugins/langgenius/wecom-bot"')) {
  fail('/compare/dify/: 缺少 WeCom Bot 插件出处（marketplace.dify.ai）');
}
let difyCells = 0;
for (const tbody of difyHtml.matchAll(/<tbody>([\s\S]*?)<\/tbody>/g)) {
  for (const rowHtml of tbody[1].matchAll(/<tr\b[\s\S]*?<\/tr>/g)) {
    const tds = [...rowHtml[0].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/g)].map((m) => m[1]);
    if (tds.length < 2) continue;
    difyCells += 1;
    const right = tds[tds.length - 1];
    const hasSource =
      /未公开|Not published/.test(right) ||
      /href="https:\/\/(?:dify\.ai|github\.com\/langgenius\/dify)/.test(right);
    if (!hasSource) {
      fail(`/compare/dify/: 右列有一格既没有出处也没有写「未公开」：${visibleText(right).slice(0, 60)}`);
    }
  }
}
if (difyCells < 28) fail(`/compare/dify/: 对照表右列 ${difyCells} 格，期望中英共 ≥28 格（14 行 × 2）`);
const difyRowsShown = (difyHtml.match(/<th scope="row">/g) ?? []).length;
if (difyRowsShown !== 28) fail(`/compare/dify/: 维度行 ${difyRowsShown} 个，期望 28（14 维 × 中英）`);
const openbotRowsShown = (compareHtml.match(/<th scope="row">/g) ?? []).length;
if (openbotRowsShown !== difyRowsShown) fail(`/compare/openbot/ 与 /compare/dify/ 维度数不一致（${openbotRowsShown} vs ${difyRowsShown}）`);
ok('P3 内容页：/guides/、两篇指南、/compare/dify/ 中英同结构、出处与「未公开」断言齐全');

// --- JSON-LD（B-61 / B-67）---
const ldTypesOf = (pageUrl) => (ldNodes.get(pageUrl) ?? []).map((n) => n['@type']);
for (const pageUrl of EXPECTED) {
  if (pageUrl === '/404/') continue;
  if (ldTypesOf(pageUrl).length === 0) fail(`${pageUrl}: 缺少 JSON-LD（B-61）`);
}
const homeNodes = ldNodes.get('/') ?? [];
for (const type of ['SoftwareApplication', 'Organization', 'WebSite']) {
  if (!homeNodes.some((n) => n['@type'] === type && n.url === `${SITE}/`)) {
    fail(`/: 缺少首页 JSON-LD ${type}（或 url 不是 ${SITE}/）`);
  }
}
const appNode = homeNodes.find((n) => n['@type'] === 'SoftwareApplication');
if (!appNode || appNode.name !== 'NanoSec' || !appNode.description || !appNode.softwareVersion) {
  fail('/: SoftwareApplication 缺 name / description / softwareVersion');
}
for (const pageUrl of EXPECTED) {
  if (pageUrl === '/' || pageUrl === '/404/') continue;
  const bc = (ldNodes.get(pageUrl) ?? []).find((n) => n['@type'] === 'BreadcrumbList');
  if (!bc) {
    fail(`${pageUrl}: 缺 BreadcrumbList`);
    continue;
  }
  const items = Array.isArray(bc.itemListElement) ? bc.itemListElement : [];
  if (items.length < 2) fail(`${pageUrl}: BreadcrumbList 少于 2 项`);
  items.forEach((it, i) => {
    if (it.position !== i + 1) fail(`${pageUrl}: BreadcrumbList 第 ${i + 1} 项 position 应为 ${i + 1}`);
    if (typeof it.name !== 'string' || !it.name) fail(`${pageUrl}: BreadcrumbList 第 ${i + 1} 项缺 name`);
    if (typeof it.item !== 'string' || !it.item.startsWith(`${SITE}/`)) {
      fail(`${pageUrl}: BreadcrumbList item 不是本站绝对地址 ${it.item}`);
    }
  });
  if (items[0]?.item !== `${SITE}/`) fail(`${pageUrl}: BreadcrumbList 首项应是首页`);
  if (items[items.length - 1]?.item !== SITE + pageUrl) {
    fail(`${pageUrl}: BreadcrumbList 末项应是当前页 ${SITE + pageUrl}`);
  }
}
const faqNode = (ldNodes.get('/faq/') ?? []).find((n) => n['@type'] === 'FAQPage');
if (!faqNode) fail('/faq/: 缺 FAQPage JSON-LD');
else {
  const visibleFaq = [];
  const details = [...faqHtml.matchAll(/<details class="ns-faq">([\s\S]*?)<\/details>/g)].map((m) => m[1]);
  for (const d of details.slice(0, 8)) {
    const q = decodeEntities((d.match(/<summary>([\s\S]*?)<\/summary>/) ?? [])[1] ?? '').trim();
    const a = decodeEntities((d.match(/<div class="ns-faq-body">\s*<p>([\s\S]*?)<\/p>/) ?? [])[1] ?? '').trim();
    visibleFaq.push({ q, a });
  }
  const entities = Array.isArray(faqNode.mainEntity) ? faqNode.mainEntity : [];
  if (entities.length !== 8) fail(`/faq/: FAQPage mainEntity ${entities.length} 条，期望 8 条`);
  if (visibleFaq.length !== 8 || visibleFaq.some((v) => !v.q || !v.a)) {
    fail(`/faq/: 可见 FAQ 提取失败（${visibleFaq.length} 条）`);
  }
  entities.forEach((e, i) => {
    const v = visibleFaq[i] ?? {};
    if (e.name !== v.q) fail(`/faq/: FAQPage 第 ${i + 1} 问与可见文案不一致`);
    if ((e.acceptedAnswer?.text ?? '') !== v.a) fail(`/faq/: FAQPage 第 ${i + 1} 条答案与可见文案不一致`);
  });
  if (faqNode.url !== `${SITE}/faq/`) fail(`/faq/: FAQPage url 应为 ${SITE}/faq/`);
}
ok('JSON-LD：首页三类、每页 BreadcrumbList、/faq/ FAQPage 与可见文案逐条一致，无 rating/review');

// --- sitemap ---
const sitemapPaths = new Set();
const sitemapFiles = readdirSync(DIST).filter((f) => /^sitemap-\d+\.xml$/.test(f));
if (sitemapFiles.length === 0) {
  fail('dist 里没有 sitemap-*.xml');
} else {
  const locs = new Set();
  for (const f of sitemapFiles) {
    const xml = readFileSync(join(DIST, f), 'utf8');
    for (const m of xml.matchAll(/<loc>([^<]+)<\/loc>/g)) locs.add(m[1]);
  }
  const paths = sitemapPaths;
  for (const loc of locs) paths.add(new URL(loc).pathname);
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

// --- /llms.txt（B-60）：纯文本、三段齐全、白名单与 sitemap 一致 ---
const llmsFile = join(DIST, 'llms.txt');
if (!existsSync(llmsFile)) {
  fail('dist 里没有 llms.txt（B-60）');
} else {
  const llms = readFileSync(llmsFile, 'utf8');
  for (const phrase of [
    '## 1. 实体声明',
    '## 2. 数字口径与日期',
    '## 3. 可抓 URL 白名单',
    'https://nanosec.dev',
    'https://github.com/kobeyoung81/nanosec',
    'v0.5.0-rc13',
    '2026-12-22',
    '9dffdce',
    'AGPL-3.0',
    '服务：十个',
    '渠道：六条',
    '尚无正式 release',
    'do not fetch',
  ]) {
    if (!llms.includes(phrase)) fail(`llms.txt: 缺少「${phrase}」`);
  }
  for (const word of BANNED) {
    if (llms.includes(word)) fail(`llms.txt: 含站点规范禁用词「${word}」`);
  }
  for (const [label, pattern] of LEAKS) {
    if (pattern.test(llms)) fail(`llms.txt: 含不应出现的内容「${label}」`);
  }
  const listStart = llms.indexOf('## 3.');
  const listed = [...llms.slice(listStart).matchAll(/^- (https:\/\/nanosec\.dev\/\S*)\s*$/gm)].map(
    (m) => new URL(m[1]).pathname,
  );
  const listedSet = new Set(listed);
  if (listedSet.size !== listed.length) fail('llms.txt: 白名单有重复地址');
  for (const path of listedSet) {
    if (!fileForUrlPath(path)) fail(`llms.txt: 白名单里的 ${path} 在 dist 里不存在`);
    if (!sitemapPaths.has(path)) fail(`llms.txt: 白名单里的 ${path} 不在 sitemap 里`);
  }
  for (const path of sitemapPaths) {
    if (!listedSet.has(path)) fail(`llms.txt: 白名单缺 sitemap 地址 ${path}`);
  }
  ok(`llms.txt：三段齐全、白名单 ${listedSet.size} 个地址与 sitemap 一致`);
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
    if (/prefers-reduced-motion/.test(text)) {
      fail(`${name}: 动效应常开，不应出现 prefers-reduced-motion（B-89）`);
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
  if (/prefers-reduced-motion/.test(html)) fail(`${name}: 动效应常开，不应出现 prefers-reduced-motion（B-89）`);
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
// --- 动效与字体（B-86/B-89）：@keyframes 在产物里、@font-face 自托管、color-mix 有 @supports 守卫 ---
for (const key of ['ns-drift', 'ns-blink', 'ns-tp', 'ns-k1', 'ns-pop', 'ns-cyc', 'ns-cyg', 'ns-run', 'ns-ln']) {
  if (!new RegExp(`@keyframes\\s+${key}\\s*\\{`).test(landingCss)) {
    fail(`首页样式缺少动效 @keyframes ${key}（B-89）`);
  }
}
if (!landingCss.includes('@font-face')) fail('站点样式缺少 @font-face 自托管字体（B-86）');
if (!landingCss.includes('Inter') || !landingCss.includes('JetBrains Mono')) {
  fail('站点字体应包含 Inter 与 JetBrains Mono（B-86）');
}
if (!/color-mix\(in srgb/.test(landingCss) || !/@supports[^{]*color-mix/.test(landingCss)) {
  fail('color-mix 透明度应包在 @supports 守卫里并留 rgba 回退（Chrome 103 四件套）');
}
if (!/\.ns-avatar|\.ns-cap-ic|svg/.test(landingCss)) fail('内联 SVG 图标缺少样式');
for (const tailwindSample of ['max-w-\\[42rem\\]', 'font-mono', 'rounded-card']) {
  if (!landingCss.includes(tailwindSample.replace(/\\\\/g, '\\'))) {
    fail(`Tailwind v4 工具类未产出：${tailwindSample}`);
  }
}

// --- 资源文件存在性：public/assets 全部进 dist（含 fonts 目录 B-91） ---
const assetFiles = walk(join(DIST, 'assets')).map((f) => relative(join(DIST, 'assets'), f));
for (const name of [
  'fonts/inter-latin-var.woff2',
  'fonts/jetbrains-mono-latin-var.woff2',
  'fonts/OFL-Inter.txt',
  'fonts/OFL-JetBrainsMono.txt',
]) {
  if (!existsSync(join(DIST, 'assets', name))) fail(`缺少字体文件或许可 assets/${name}（B-91）`);
  else if (statSync(join(DIST, 'assets', name)).size === 0) fail(`字体文件为空 assets/${name}`);
}
if (!existsSync(join(DIST, 'favicon.ico'))) fail('dist 缺少 favicon.ico（B-92）');
ok(`dist/assets 有 ${assetFiles.length} 个文件（含自托管字体与 OFL 许可）`);

if (failures.length > 0) {
  console.error(`\nFAIL（${failures.length} 项）`);
  for (const f of failures) console.error('  - ' + f);
  process.exit(1);
}

console.log('PASS');
for (const c of checks) console.log('  ✓ ' + c);
