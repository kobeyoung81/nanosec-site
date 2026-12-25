#!/usr/bin/env node
// 浏览器冒烟：用指定的 Chrome/Chromium（`CHROME_BIN`）对 dist 做真机检查。
// 用来跑旧版 Chromium 103（CI 里下载快照）；同一脚本也能跑最新版 Chrome。
//
// 检查：
//   - 全部 14 个导航/内容页能打开，页面标题非空，0 个未捕获异常 / console error
//   - 360 / 390 / 768 / 1024 / 1440 宽度下无横向溢出
//   - 导航/菜单/侧栏控件的触控目标 ≥ 44px（.ns-*、菜单按钮、侧栏链接、主题选择）
//   - 文档页侧栏：≥50rem 直接可见；窄屏用菜单按钮打开、点到侧栏里的链接
//   - 菜单不依赖 Popover API（页面里没有 popover 属性 / popovertarget）
//   - 窄屏顶部菜单用原生 <details> 打开，链接 ≥ 44px
//   - 目录高亮组件（starlight-toc）正常初始化，滚动后能标出当前小节
//
// 用法：CHROME_BIN=/path/to/chrome node scripts/smoke.mjs

import { createServer } from 'node:http';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize, resolve } from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const CHROME_BIN = process.env.CHROME_BIN;
const LABEL = process.env.SMOKE_LABEL || 'chromium';

if (!CHROME_BIN) {
  console.error('FAIL: 需要设置 CHROME_BIN 指向 chrome / chromium 可执行文件');
  process.exit(1);
}
if (!existsSync(join(DIST, 'index.html'))) {
  console.error('FAIL: 没有 dist/index.html，先跑 npm run build');
  process.exit(1);
}

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.ico': 'image/x-icon',
};

const server = createServer((req, res) => {
  try {
    const url = new URL(req.url, 'http://127.0.0.1');
    const pathname = decodeURIComponent(url.pathname);
    let rel = pathname.endsWith('/') ? `${pathname.slice(1)}index.html` : pathname.slice(1);
    let file = resolve(DIST, normalize(rel));
    if (!file.startsWith(resolve(DIST))) {
      res.writeHead(403).end();
      return;
    }
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    if (!existsSync(file) || !statSync(file).isFile()) {
      res.writeHead(404, { 'content-type': 'text/plain' }).end('not found');
      return;
    }
    res.writeHead(200, { 'content-type': MIME[extname(file)] || 'application/octet-stream' });
    res.end(readFileSync(file));
  } catch {
    res.writeHead(500).end();
  }
});

await new Promise((resolveListen) => server.listen(0, '127.0.0.1', resolveListen));
const port = server.address().port;
const BASE = `http://127.0.0.1:${port}`;

const profile = mkdtempSync(join(tmpdir(), 'nanosec-smoke-'));
const chrome = spawn(
  CHROME_BIN,
  [
    '--headless',
    '--no-sandbox',
    '--disable-gpu',
    '--disable-dev-shm-usage',
    '--hide-scrollbars',
    '--remote-debugging-port=0',
    `--user-data-dir=${profile}`,
    '--window-size=1440,900',
    'about:blank',
  ],
  { stdio: ['ignore', 'ignore', 'pipe'] },
);
let chromeStderr = '';
chrome.stderr.on('data', (chunk) => {
  chromeStderr += chunk.toString();
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function waitForPort() {
  const portFile = join(profile, 'DevToolsActivePort');
  for (let i = 0; i < 100; i += 1) {
    if (existsSync(portFile)) {
      const [p, wsPath] = readFileSync(portFile, 'utf8').trim().split('\n');
      if (p && wsPath) return `ws://127.0.0.1:${p}${wsPath}`;
    }
    await sleep(100);
  }
  throw new Error(`Chromium 没有启动调试端口：${chromeStderr.slice(-500)}`);
}

class Browser {
  constructor(url) {
    this.url = url;
    this.nextId = 1;
    this.pending = new Map();
    this.listeners = new Set();
  }
  async connect() {
    this.ws = new WebSocket(this.url);
    await new Promise((res, rej) => {
      this.ws.onopen = res;
      this.ws.onerror = (e) => rej(new Error(`WebSocket 连接失败: ${e.message ?? ''}`));
    });
    this.ws.onmessage = (event) => {
      const msg = JSON.parse(event.data);
      if (msg.id) {
        const pending = this.pending.get(msg.id);
        if (!pending) return;
        this.pending.delete(msg.id);
        if (msg.error) pending.reject(new Error(`${pending.method}: ${msg.error.message}`));
        else pending.resolve(msg.result);
      } else {
        for (const fn of this.listeners) fn(msg);
      }
    };
  }
  send(method, params = {}, sessionId) {
    const id = this.nextId;
    this.nextId += 1;
    return new Promise((resolvePromise, reject) => {
      this.pending.set(id, { resolve: resolvePromise, reject, method });
      this.ws.send(JSON.stringify({ id, method, params, ...(sessionId ? { sessionId } : {}) }));
    });
  }
  on(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }
  waitEvent(method, sessionId, timeout = 15000) {
    return new Promise((resolvePromise, reject) => {
      const timer = setTimeout(() => {
        off();
        reject(new Error(`等事件超时: ${method}`));
      }, timeout);
      const off = this.on((msg) => {
        if (msg.method === method && (!sessionId || msg.sessionId === sessionId)) {
          clearTimeout(timer);
          off();
          resolvePromise(msg.params);
        }
      });
    });
  }
}

const failures = [];
const passes = [];
const fail = (msg) => failures.push(msg);
const ok = (msg) => passes.push(msg);

const browser = new Browser(await waitForPort());
await browser.connect();

async function openPage() {
  const { targetId } = await browser.send('Target.createTarget', { url: 'about:blank' });
  const { sessionId } = await browser.send('Target.attachToTarget', { targetId, flatten: true });
  const send = (method, params) => browser.send(method, params, sessionId);
  const errors = [];
  browser.on((msg) => {
    if (msg.sessionId !== sessionId) return;
    if (msg.method === 'Runtime.exceptionThrown') {
      const d = msg.params.exceptionDetails;
      errors.push(d.exception?.description ?? d.text);
    }
    if (msg.method === 'Runtime.consoleAPICalled' && msg.params.type === 'error') {
      errors.push(msg.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
    }
  });
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Log.enable');
  return { sessionId, send, errors };
}

async function evaluate(page, expression) {
  const result = await page.send('Runtime.evaluate', {
    expression,
    returnByValue: true,
    awaitPromise: true,
  });
  if (result.exceptionDetails) {
    throw new Error(
      `evaluate 失败: ${result.exceptionDetails.exception?.description ?? result.exceptionDetails.text}`,
    );
  }
  return result.result.value;
}

async function goto(page, path, width, height) {
  await page.send('Emulation.setDeviceMetricsOverride', {
    width,
    height,
    deviceScaleFactor: 1,
    mobile: false,
  });
  const loaded = browser.waitEvent('Page.loadEventFired', page.sessionId);
  await page.send('Page.navigate', { url: BASE + path });
  await loaded;
  await sleep(450);
}

const PAGES = [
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
];
const WIDTHS = [
  { width: 1440, height: 900 },
  { width: 1024, height: 768 },
  { width: 768, height: 1024 },
  { width: 390, height: 844 },
  { width: 360, height: 800 },
];

const MEASURE = `(() => {
  const visible = (el) => {
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
  };
  const box = (el) => {
    const r = el.getBoundingClientRect();
    return { w: Math.round(r.width), h: Math.round(r.height), text: (el.getAttribute('aria-label') || el.textContent || '').trim().slice(0, 20) };
  };
  const selectors = [
    '.ns-brand',
    '.ns-nav a',
    '.ns-source',
    '.ns-lang-btn',
    '.ns-mobile-nav > summary',
    '.ns-mobile-panel a',
    '.ns-btn',
    '.ns-tab-btn',
    '.ns-copy',
    '.ns-inline-evidence > summary',
    '.ns-details > summary',
    '.ns-faq > summary',
    '.ns-evidence > summary',
    '.ns-footer-nav a',
    '.sl-menu-button',
    '#starlight__sidebar a',
    'starlight-theme-select select',
  ];
  const small = [];
  for (const sel of selectors) {
    for (const el of document.querySelectorAll(sel)) {
      if (!visible(el)) continue;
      const b = box(el);
      if (b.w < 44 || b.h < 44) small.push({ sel, ...b });
    }
  }
  const btn = document.querySelector('.sl-menu-button');
  const pane = document.querySelector('#starlight__sidebar');
  return {
    small,
    docWidth: document.documentElement.scrollWidth,
    bodyWidth: document.body.scrollWidth,
    winWidth: window.innerWidth,
    title: document.title.trim(),
    hasPopoverAttr: document.querySelectorAll('[popover]').length,
    popovertarget: document.querySelectorAll('[popovertarget]').length,
    menuButton: btn && visible(btn) ? box(btn) : null,
    sidebar: pane && visible(pane) ? (() => {
      const r = pane.getBoundingClientRect();
      return { w: Math.round(r.width), h: Math.round(r.height) };
    })() : null,
    sidebarLinks: [...document.querySelectorAll('#starlight__sidebar a')]
      .filter(visible).map(box),
  };
})()`;

// 有中英双语块的页面（`?lang=en` 时同一结构）：R-1 回归——EN 在每个宽度都要无横向溢出。
const EN_PAGES = [
  '/',
  '/channels/',
  '/compare/',
  '/compare/openbot/',
  '/compare/dify/',
  '/faq/',
  '/guides/',
  '/guides/wecom/',
  '/guides/upgrade-backup-rollback/',
];

try {
  const page = await openPage();

  for (const { width, height } of WIDTHS) {
    for (const path of PAGES) {
      page.errors.length = 0;
      await goto(page, path, width, height);
      const m = await evaluate(page, MEASURE);
      const tag = `${LABEL} ${width}px ${path}`;
      if (!m.title) fail(`${tag}: 页面标题为空`);
      if (m.docWidth > m.winWidth + 1 || m.bodyWidth > m.winWidth + 1) {
        fail(`${tag}: 横向溢出 doc=${m.docWidth} body=${m.bodyWidth} win=${m.winWidth}`);
      }
      if (m.hasPopoverAttr !== 0 || m.popovertarget !== 0) {
        fail(`${tag}: 还在用 popover（[popover]=${m.hasPopoverAttr}, popovertarget=${m.popovertarget}）`);
      }
      for (const item of m.small) {
        fail(`${tag}: 触控目标 <44px ${item.sel} ${item.w}×${item.h} (${item.text})`);
      }
      if (path !== '/docs/quickstart/') {
        if (m.menuButton) fail(`${tag}: 非文档页不应有侧栏菜单按钮`);
      } else if (width >= 800) {
        if (!m.sidebar || m.sidebar.w < 200) fail(`${tag}: 宽屏左侧栏不可见`);
        if (m.menuButton) fail(`${tag}: 宽屏菜单按钮应隐藏（${JSON.stringify(m.menuButton)}）`);
      } else {
        if (m.sidebar) fail(`${tag}: 窄屏侧栏初始应隐藏`);
        if (!m.menuButton) fail(`${tag}: 窄屏缺菜单按钮`);
        else if (m.menuButton.w < 44 || m.menuButton.h < 44) {
          fail(`${tag}: 菜单按钮 ${m.menuButton.w}×${m.menuButton.h} < 44`);
        }
      }
      if (page.errors.length > 0) fail(`${tag}: 未捕获错误 ${page.errors.join(' | ')}`);

      if (EN_PAGES.includes(path)) {
        page.errors.length = 0;
        await goto(page, `${path}?lang=en`, width, height);
        const mEn = await evaluate(page, MEASURE);
        const tagEn = `${LABEL} ${width}px ${path}?lang=en`;
        if (mEn.docWidth > mEn.winWidth + 1 || mEn.bodyWidth > mEn.winWidth + 1) {
          fail(`${tagEn}: 横向溢出 doc=${mEn.docWidth} body=${mEn.bodyWidth} win=${mEn.winWidth}`);
        }
        for (const item of mEn.small) {
          fail(`${tagEn}: 触控目标 <44px ${item.sel} ${item.w}×${item.h} (${item.text})`);
        }
        if (page.errors.length > 0) fail(`${tagEn}: 未捕获错误 ${page.errors.join(' | ')}`);
      }
    }
  }

  // 文档页：窄屏用菜单按钮开合侧栏、点到链接；宽屏目录高亮
  for (const { width, height } of WIDTHS) {
    page.errors.length = 0;
    await goto(page, '/docs/quickstart/', width, height);
    const tag = `${LABEL} ${width}px /docs/quickstart/`;

    if (width < 800) {
      const opened = await evaluate(
        page,
        `(() => {
          const btn = document.querySelector('.sl-menu-button');
          if (!btn) return { ok: false, why: 'no button' };
          btn.click();
          return {
            ok: true,
            openAttr: document.documentElement.hasAttribute('data-menu-open'),
            expanded: btn.getAttribute('aria-expanded'),
            paneDisplay: getComputedStyle(document.querySelector('#starlight__sidebar')).display,
            inert: document.querySelector('.main-frame').hasAttribute('inert'),
          };
        })()`,
      );
      if (!opened.ok || !opened.openAttr || opened.expanded !== 'true' || opened.paneDisplay === 'none' || !opened.inert) {
        fail(`${tag}: 菜单按钮未打开侧栏 ${JSON.stringify(opened)}`);
      }
      await sleep(150);
      const links = await evaluate(
        page,
        `(() => {
          const pane = document.querySelector('#starlight__sidebar');
          return [...pane.querySelectorAll('a')].filter((a) => {
            const r = a.getBoundingClientRect();
            return r.width > 0 && r.height > 0;
          }).map((a) => {
            const r = a.getBoundingClientRect();
            return { href: a.getAttribute('href'), w: Math.round(r.width), h: Math.round(r.height) };
          });
        })()`,
      );
      if (links.length === 0) fail(`${tag}: 打开的侧栏里没有可见链接`);
      for (const link of links) {
        if (link.w < 44 || link.h < 44) fail(`${tag}: 侧栏链接 ${link.href} ${link.w}×${link.h} < 44`);
      }
      if (links.length > 0) {
        const loaded = browser.waitEvent('Page.loadEventFired', page.sessionId).catch(() => null);
        await evaluate(page, `document.querySelector('#starlight__sidebar a').click(); true`);
        await Promise.race([loaded, sleep(3000)]);
        await sleep(300);
        const after = await evaluate(
          page,
          `({ path: location.pathname, menuOpen: document.documentElement.hasAttribute('data-menu-open') })`,
        );
        if (after.path !== '/docs/quickstart/') {
          fail(`${tag}: 点击侧栏链接后未到 /docs/quickstart/（在 ${after.path}）`);
        }
        if (after.menuOpen) fail(`${tag}: 点链接后菜单没有收起`);
      }
      if (page.errors.length > 0) fail(`${tag}: 未捕获错误 ${page.errors.join(' | ')}`);
    } else {
      const toc = await evaluate(
        page,
        `(() => {
          window.scrollTo(0, document.body.scrollHeight);
          return new Promise((resolve) => setTimeout(() => resolve({
            hasToc: !!document.querySelector('starlight-toc'),
            current: document.querySelector('starlight-toc a[aria-current="true"]')?.getAttribute('href') ?? null,
          }), 700));
        })()`,
      );
      if (!toc.hasToc || !toc.current) fail(`${tag}: 目录高亮没有标出当前小节 ${JSON.stringify(toc)}`);
      if (page.errors.length > 0) fail(`${tag}: 未捕获错误 ${page.errors.join(' | ')}`);
    }
  }

  // 首页：窄屏 / 平板（360、390、768）顶部菜单用原生 <details> 打开，链接 ≥44px，打开时也不横向溢出
  for (const { width, height } of [WIDTHS[3], WIDTHS[4], WIDTHS[2]]) {
    page.errors.length = 0;
    await goto(page, '/', width, height);
    const tag = `${LABEL} ${width}px 顶部菜单`;
    const result = await evaluate(
      page,
      `(() => {
        const details = document.querySelector('.ns-mobile-nav');
        if (!details) return { ok: false, why: 'no .ns-mobile-nav' };
        const summary = details.querySelector('summary');
        const before = details.open;
        summary.click();
        const opened = details.open;
        const links = [...details.querySelectorAll('.ns-mobile-panel a')].map((a) => {
          const r = a.getBoundingClientRect();
          return { text: a.textContent.trim(), w: Math.round(r.width), h: Math.round(r.height) };
        });
        const nav = document.querySelector('.ns-nav');
        const navVisible = nav ? getComputedStyle(nav).display !== 'none' : false;
        return {
          ok: true,
          before,
          opened,
          links,
          navVisible,
          overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        };
      })()`,
    );
    if (!result.ok) fail(`${tag}: ${result.why}`);
    else {
      if (result.before || !result.opened) fail(`${tag}: 菜单没有打开 ${JSON.stringify(result)}`);
      if (result.links.length !== 10) fail(`${tag}: 链接数 ${result.links.length}，期望 10`);
      for (const link of result.links) {
        if (link.w < 44 || link.h < 44) fail(`${tag}: 菜单链接「${link.text}」${link.w}×${link.h} < 44`);
      }
      if (result.navVisible) fail(`${tag}: 窄屏不应同时显示桌面导航`);
      if (result.overflow) fail(`${tag}: 打开菜单后横向溢出`);
    }
    if (page.errors.length > 0) fail(`${tag}: 未捕获错误 ${page.errors.join(' | ')}`);
  }

  // 1024 / 1440：桌面导航可见，10 个入口不横滑
  for (const { width, height } of [WIDTHS[1], WIDTHS[0]]) {
    await goto(page, '/', width, height);
    const tag = `${LABEL} ${width}px 顶部导航`;
    const navWide = await evaluate(
      page,
      `(() => {
        const nav = document.querySelector('.ns-nav');
        const r = nav.getBoundingClientRect();
        const mobile = document.querySelector('.ns-mobile-nav');
        return {
          navVisible: r.width > 0,
          scrollable: nav.scrollWidth > nav.clientWidth + 1,
          links: nav.querySelectorAll('a').length,
          mobileVisible: mobile ? getComputedStyle(mobile).display !== 'none' : false,
          overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        };
      })()`,
    );
    if (!navWide.navVisible || navWide.links !== 10 || navWide.scrollable || navWide.mobileVisible || navWide.overflow) {
      fail(`${tag}：${JSON.stringify(navWide)}`);
    }
    // EN 在 1024 也要 10 个入口且不横溢（R-1：原 1024 EN 溢出 23px）
    await goto(page, '/?lang=en', width, height);
    const navWideEn = await evaluate(
      page,
      `(() => {
        const nav = document.querySelector('.ns-nav');
        const r = nav.getBoundingClientRect();
        const mobile = document.querySelector('.ns-mobile-nav');
        return {
          lang: document.documentElement.lang,
          navVisible: r.width > 0,
          scrollable: nav.scrollWidth > nav.clientWidth + 1,
          links: nav.querySelectorAll('a').length,
          mobileVisible: mobile ? getComputedStyle(mobile).display !== 'none' : false,
          overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
          docWidth: document.documentElement.scrollWidth,
          winWidth: window.innerWidth,
        };
      })()`,
    );
    if (
      navWideEn.lang !== 'en' ||
      !navWideEn.navVisible ||
      navWideEn.links !== 10 ||
      navWideEn.scrollable ||
      navWideEn.mobileVisible ||
      navWideEn.overflow
    ) {
      fail(`${tag} EN：${JSON.stringify(navWideEn)}`);
    }
  }

  await evaluate(page, `(() => { try { localStorage.removeItem('nanosec-lang'); } catch {} return true; })()`);

  // 首页：真实界面三张 tab 可点击与键盘切换（P4 视觉改版）
  for (const { width, height } of WIDTHS) {
    page.errors.length = 0;
    await goto(page, '/', width, height);
    const tag = `${LABEL} ${width}px 首页 tab`;
    const tabs = await evaluate(
      page,
      `(() => {
        const visible = (el) => {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
        };
        const groups = [...document.querySelectorAll('[data-lang-block="zh"] [data-tabs]')];
        const out = [];
        for (const group of groups) {
          const tablist = group.querySelector('.ns-tablist');
          const tabButtons = [...group.querySelectorAll('[role="tab"]')];
          const panels = tabButtons.map((t) => document.getElementById(t.getAttribute('aria-controls')));
          const initial = {
            tablistVisible: tablist ? visible(tablist) : false,
            tabs: tabButtons.length,
            selected: tabButtons.findIndex((t) => t.getAttribute('aria-selected') === 'true'),
            visiblePanels: panels.filter((p) => p && visible(p)).length,
          };
          tabButtons[1].click();
          const afterClick = {
            selected: tabButtons.findIndex((t) => t.getAttribute('aria-selected') === 'true'),
            visiblePanels: panels.filter((p) => p && visible(p)).length,
            secondVisible: panels[1] ? visible(panels[1]) : false,
          };
          tabButtons[1].focus();
          tabButtons[1].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
          const afterKey = {
            selected: tabButtons.findIndex((t) => t.getAttribute('aria-selected') === 'true'),
            focused: document.activeElement === tabButtons[2],
            thirdVisible: panels[2] ? visible(panels[2]) : false,
          };
          tabButtons[2].dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
          const afterHome = {
            selected: tabButtons.findIndex((t) => t.getAttribute('aria-selected') === 'true'),
            firstVisible: panels[0] ? visible(panels[0]) : false,
          };
          out.push({ initial, afterClick, afterKey, afterHome });
        }
        return { groups: out.length, out };
      })()`,
    );
    if (tabs.groups !== 1) fail(`${tag}: 可见 tab 组数 ${tabs.groups}，期望 1（真实界面三张）`);
    for (const [gi, g] of tabs.out.entries()) {
      if (!g.initial.tablistVisible || g.initial.tabs !== 3 || g.initial.selected !== 0 || g.initial.visiblePanels !== 1) {
        fail(`${tag} 组${gi}: 初始 tab 状态 ${JSON.stringify(g.initial)}`);
      }
      if (g.afterClick.selected !== 1 || g.afterClick.visiblePanels !== 1 || !g.afterClick.secondVisible) {
        fail(`${tag} 组${gi}: 点击第二个 tab 后 ${JSON.stringify(g.afterClick)}`);
      }
      if (g.afterKey.selected !== 2 || !g.afterKey.focused || !g.afterKey.thirdVisible) {
        fail(`${tag} 组${gi}: 键盘 ArrowRight 后 ${JSON.stringify(g.afterKey)}`);
      }
      if (g.afterHome.selected !== 0 || !g.afterHome.firstVisible) {
        fail(`${tag} 组${gi}: 键盘 Home 后 ${JSON.stringify(g.afterHome)}`);
      }
    }
    if (page.errors.length > 0) fail(`${tag}: 未捕获错误 ${page.errors.join(' | ')}`);
  }

  // 首页：语言切换（同页同结构）与 ?lang=en
  for (const { width, height } of [WIDTHS[3], WIDTHS[0]]) {
    page.errors.length = 0;
    await goto(page, '/', width, height);
    const tag = `${LABEL} ${width}px 语言切换`;
    const langState = await evaluate(
      page,
      `(() => {
        const visible = (el) => {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
        };
        const block = (lang) => document.querySelector('[data-lang-block="' + lang + '"]');
        const state = () => ({
          htmlLang: document.documentElement.lang,
          title: document.title,
          zh: block('zh') ? visible(block('zh')) : false,
          en: block('en') ? visible(block('en')) : false,
          navText: (() => { const nav = document.querySelector('.ns-nav'); return nav ? nav.innerText : ''; })(),
        });
        const before = state();
        document.querySelector('[data-set-lang="en"]').click();
        const en = state();
        document.querySelector('[data-set-lang="zh"]').click();
        const zh = state();
        return { before, en, zh };
      })()`,
    );
    if (!langState.before.zh || langState.before.en) fail(`${tag}: 初始应只显示中文 ${JSON.stringify(langState.before)}`);
    if (langState.en.zh || !langState.en.en || langState.en.htmlLang !== 'en' || !langState.en.title.includes('Put an AI team')) {
      fail(`${tag}: 切到英文后 ${JSON.stringify(langState.en)}`);
    }
    if (!langState.en.navText.includes('Channels')) fail(`${tag}: 英文导航未切换 ${JSON.stringify(langState.en.navText)}`);
    if (!langState.zh.zh || langState.zh.en || langState.zh.htmlLang !== 'zh-CN') {
      fail(`${tag}: 切回中文后 ${JSON.stringify(langState.zh)}`);
    }
    await goto(page, '/?lang=en', width, height);
    const queryLang = await evaluate(
      page,
      `(() => {
        const visible = (el) => {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
        };
        return {
          htmlLang: document.documentElement.lang,
          enVisible: visible(document.querySelector('[data-lang-block="en"]')),
          zhVisible: visible(document.querySelector('[data-lang-block="zh"]')),
        };
      })()`,
    );
    if (queryLang.htmlLang !== 'en' || !queryLang.enVisible || queryLang.zhVisible) {
      fail(`${tag}: ?lang=en 未切到英文 ${JSON.stringify(queryLang)}`);
    }
    await evaluate(
      page,
      `(() => {
        try { localStorage.removeItem('nanosec-lang'); } catch {}
        document.querySelector('[data-set-lang="zh"]').click();
        try { localStorage.removeItem('nanosec-lang'); } catch {}
        return true;
      })()`,
    );
    if (page.errors.length > 0) fail(`${tag}: 未捕获错误 ${page.errors.join(' | ')}`);
  }

  // P3 内容页（/guides/ 两篇指南 /compare/dify/）：中英切换、?lang=en、导航与页面结构
  const CONTENT_PAGES = ['/channels/', '/compare/', '/compare/openbot/', '/compare/dify/', '/faq/', '/guides/', '/guides/wecom/', '/guides/upgrade-backup-rollback/'];
  for (const path of CONTENT_PAGES) {
    for (const { width, height } of [WIDTHS[0], WIDTHS[3]]) {
      page.errors.length = 0;
      await goto(page, path, width, height);
      const tag = `${LABEL} ${width}px ${path}`;
      const langState = await evaluate(
        page,
        `(() => {
          const visible = (el) => {
            const r = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
          };
          const block = (lang) => document.querySelector('[data-lang-block="' + lang + '"]');
          const state = () => ({
            htmlLang: document.documentElement.lang,
            zh: block('zh') ? visible(block('zh')) : false,
            en: block('en') ? visible(block('en')) : false,
            title: document.title,
          });
          const before = state();
          document.querySelector('[data-set-lang="en"]').click();
          const en = state();
          document.querySelector('[data-set-lang="zh"]').click();
          const zh = state();
          return {
            before,
            en,
            zh,
            nav: [...document.querySelectorAll('.ns-nav a')].map((a) => a.getAttribute('href')),
            blocksZh: document.querySelectorAll('[data-lang-block="zh"]').length,
            blocksEn: document.querySelectorAll('[data-lang-block="en"]').length,
          };
        })()`,
      );
      if (!langState.before.zh || langState.before.en) fail(`${tag} 双语：初始应只显示中文 ${JSON.stringify(langState.before)}`);
      if (langState.en.zh || !langState.en.en || langState.en.htmlLang !== 'en') {
        fail(`${tag} 双语：切到英文后 ${JSON.stringify(langState.en)}`);
      }
      if (!langState.zh.zh || langState.zh.en || langState.zh.htmlLang !== 'zh-CN') {
        fail(`${tag} 双语：切回中文后 ${JSON.stringify(langState.zh)}`);
      }
      if (langState.blocksZh === 0 || langState.blocksZh !== langState.blocksEn) {
        fail(`${tag}: 中英块数不一致 zh=${langState.blocksZh} en=${langState.blocksEn}`);
      }
      if (width === WIDTHS[0].width) {
        if (langState.nav.length !== 10) fail(`${tag}: 桌面导航入口 ${langState.nav.length}，期望 10`);
        if (!langState.nav.includes('/#product')) fail(`${tag}: 内容页顶栏首页锚点应带 / 前缀 ${JSON.stringify(langState.nav)}`);
        if (!langState.nav.includes('/channels/') || !langState.nav.includes('/compare/') || !langState.nav.includes('/faq/') || !langState.nav.includes('/guides/')) {
          fail(`${tag}: 顶栏缺 /channels/ /compare/ /faq/ /guides/ ${JSON.stringify(langState.nav)}`);
        }
      }
      await goto(page, path + '?lang=en', width, height);
      const queryLang = await evaluate(
        page,
        `(() => {
          const visible = (el) => {
            const r = el.getBoundingClientRect();
            const cs = getComputedStyle(el);
            return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
          };
          return {
            htmlLang: document.documentElement.lang,
            enVisible: visible(document.querySelector('[data-lang-block="en"]')),
            zhVisible: visible(document.querySelector('[data-lang-block="zh"]')),
          };
        })()`,
      );
      if (queryLang.htmlLang !== 'en' || !queryLang.enVisible || queryLang.zhVisible) {
        fail(`${tag}: ?lang=en 未切到英文 ${JSON.stringify(queryLang)}`);
      }
      await evaluate(page, `(() => { try { localStorage.removeItem('nanosec-lang'); } catch {} return true; })()`);
      if (page.errors.length > 0) fail(`${tag}: 未捕获错误 ${page.errors.join(' | ')}`);
    }
  }

  // 内容页窄屏：自写菜单可开、入口 10 个且 ≥44px，打开后不横向溢出
  for (const path of CONTENT_PAGES) {
    page.errors.length = 0;
    await goto(page, path, 390, 844);
    const tag = `${LABEL} 390px ${path} 顶部菜单`;
    const menu = await evaluate(
      page,
      `(() => {
        const details = document.querySelector('.ns-mobile-nav');
        if (!details) return { ok: false, why: 'no .ns-mobile-nav' };
        details.querySelector('summary').click();
        const links = [...details.querySelectorAll('.ns-mobile-panel a')].map((a) => {
          const r = a.getBoundingClientRect();
          return { text: a.textContent.trim(), w: Math.round(r.width), h: Math.round(r.height) };
        });
        return { ok: true, opened: details.open, links, overflow: document.documentElement.scrollWidth > window.innerWidth + 1 };
      })()`,
    );
    if (!menu.ok) fail(`${tag}: ${menu.why}`);
    else {
      if (!menu.opened) fail(`${tag}: 菜单没有打开`);
      if (menu.links.length !== 10) fail(`${tag}: 链接数 ${menu.links.length}，期望 10`);
      for (const link of menu.links) {
        if (link.w < 44 || link.h < 44) fail(`${tag}: 菜单链接「${link.text}」${link.w}×${link.h} < 44`);
      }
      if (menu.overflow) fail(`${tag}: 打开菜单后横向溢出`);
    }
    if (page.errors.length > 0) fail(`${tag}: 未捕获错误 ${page.errors.join(' | ')}`);
  }

  // /faq/：8 条 details 可展开；/channels/：六节齐全
  {
    page.errors.length = 0;
    await goto(page, '/faq/', 390, 844);
    const tag = `${LABEL} 390px /faq/ details`;
    const faq = await evaluate(
      page,
      `(() => {
        const visible = (el) => {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
        };
        const first = document.querySelector('[data-lang-block="zh"] .ns-faq');
        const body = first ? first.querySelector('.ns-faq-body') : null;
        const before = first ? first.open : null;
        if (first) first.querySelector('summary').click();
        return {
          count: document.querySelectorAll('[data-lang-block="zh"] .ns-faq').length,
          before,
          after: first ? first.open : null,
          bodyVisible: body ? visible(body) : false,
        };
      })()`,
    );
    if (faq.count !== 8) fail(`${tag}: 中文 FAQ 条数 ${faq.count}，期望 8`);
    if (faq.before || !faq.after || !faq.bodyVisible) fail(`${tag}: details 未展开 ${JSON.stringify(faq)}`);
    if (page.errors.length > 0) fail(`${tag}: 未捕获错误 ${page.errors.join(' | ')}`);
  }
  {
    page.errors.length = 0;
    await goto(page, '/channels/', 390, 844);
    const tag = `${LABEL} 390px /channels/ 六节`;
    const sections = await evaluate(
      page,
      `(() => document.querySelectorAll('[data-lang-block="zh"] section[id^="zh-ch-"]').length)()`,
    );
    if (sections !== 6) fail(`${tag}: 渠道小节 ${sections} 个，期望 6`);
    if (page.errors.length > 0) fail(`${tag}: 未捕获错误 ${page.errors.join(' | ')}`);
  }

  // P3 内容页：/compare/dify/ 14 维；/guides/ 2 张卡；/guides/wecom/ 4 节；代码块不弄出横向溢出
  {
    page.errors.length = 0;
    await goto(page, '/compare/dify/', 390, 844);
    const tag = `${LABEL} 390px /compare/dify/ 维度`;
    const rows = await evaluate(page, `(() => document.querySelectorAll('[data-lang-block="zh"] tbody tr').length)()`);
    if (rows !== 14) fail(`${tag}: 维度行 ${rows} 个，期望 14`);
    if (page.errors.length > 0) fail(`${tag}: 未捕获错误 ${page.errors.join(' | ')}`);
  }
  {
    page.errors.length = 0;
    await goto(page, '/guides/', 390, 844);
    const tag = `${LABEL} 390px /guides/ 卡片`;
    const cards = await evaluate(page, `(() => document.querySelectorAll('[data-lang-block="zh"] .ns-card').length)()`);
    if (cards !== 2) fail(`${tag}: 指南卡 ${cards} 张，期望 2`);
    if (page.errors.length > 0) fail(`${tag}: 未捕获错误 ${page.errors.join(' | ')}`);
  }
  {
    page.errors.length = 0;
    await goto(page, '/guides/wecom/', 390, 844);
    const tag = `${LABEL} 390px /guides/wecom/ 小节`;
    const state = await evaluate(
      page,
      `(() => ({
        sections: ['zh-before', 'zh-keys', 'zh-set', 'zh-verify', 'zh-sources'].filter((id) => document.getElementById(id)).length,
        codeBlocks: document.querySelectorAll('[data-lang-block="zh"] .ns-code pre').length,
        codeScrollable: [...document.querySelectorAll('[data-lang-block="zh"] .ns-code pre')].every((el) => el.scrollWidth <= el.clientWidth + 1 || getComputedStyle(el).overflowX === 'auto'),
      }))()`,
    );
    if (state.sections !== 5) fail(`${tag}: 小节 ${state.sections} 个，期望 5（4 节 + 出处）`);
    if (state.codeBlocks < 1 || !state.codeScrollable) fail(`${tag}: 代码块 ${JSON.stringify(state)}`);
    if (page.errors.length > 0) fail(`${tag}: 未捕获错误 ${page.errors.join(' | ')}`);
  }

  // 首页：FAQ details 可展开、证据折叠可展开、复制按钮存在且点击不抛错
  {
    page.errors.length = 0;
    await goto(page, '/', 390, 844);
    const tag = `${LABEL} 390px FAQ/证据/复制`;
    const detailsState = await evaluate(
      page,
      `(() => {
        const visible = (el) => {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
        };
        const faq = document.querySelector('[data-lang-block="zh"] .ns-faq');
        const faqBody = faq ? faq.querySelector('.ns-faq-body') : null;
        const faqBefore = faq ? faq.open : null;
        if (faq) faq.querySelector('summary').click();
        const faqAfter = faq ? faq.open : null;
        const evidence = document.querySelector('.ns-evidence[data-lang-block="zh"]');
        const evidenceBefore = evidence ? evidence.open : null;
        if (evidence) evidence.querySelector('summary').click();
        const evidenceAfter = evidence ? evidence.open : null;
        const sourceLinks = evidence ? [...evidence.querySelectorAll('.ns-srclist a')].filter(visible).length : 0;
        const copies = [...document.querySelectorAll('[data-lang-block="zh"] .ns-copy')];
        const copyVisible = copies.every(visible);
        if (copies[0]) copies[0].click();
        return {
          faqBefore,
          faqAfter,
          faqBodyVisible: faqBody ? visible(faqBody) : false,
          evidenceBefore,
          evidenceAfter,
          sourceLinks,
          copies: copies.length,
          copyVisible,
        };
      })()`,
    );
    if (detailsState.faqBefore || !detailsState.faqAfter || !detailsState.faqBodyVisible) {
      fail(`${tag}: FAQ details 未展开 ${JSON.stringify(detailsState)}`);
    }
    if (detailsState.evidenceBefore || !detailsState.evidenceAfter || detailsState.sourceLinks < 10) {
      fail(`${tag}: 事实出处折叠未展开 ${JSON.stringify(detailsState)}`);
    }
    if (detailsState.copies !== 1 || !detailsState.copyVisible) {
      fail(`${tag}: 复制按钮状态 ${JSON.stringify(detailsState)}`);
    }
    await sleep(200);
    if (page.errors.length > 0) fail(`${tag}: 未捕获错误 ${page.errors.join(' | ')}`);
  }

  // 关 JS：三幕/截图按 details 纵向展开，tab 按钮隐藏，正文可读
  {
    const nojs = await openPage();
    await nojs.send('Emulation.setScriptExecutionDisabled', { value: true });
    await goto(nojs, '/', 390, 844);
    const tag = `${LABEL} 390px 关 JS`;
    const state = await evaluate(
      nojs,
      `(() => {
        const visible = (el) => {
          const r = el.getBoundingClientRect();
          const cs = getComputedStyle(el);
          return r.width > 0 && r.height > 0 && cs.display !== 'none' && cs.visibility !== 'hidden';
        };
        const tablist = document.querySelector('[data-lang-block="zh"] .ns-tablist');
        const panels = [...document.querySelectorAll('[data-lang-block="zh"] .ns-tab-panel')];
        const faq = document.querySelector('[data-lang-block="zh"] .ns-faq');
        const summary = faq ? faq.querySelector('summary') : null;
        if (summary) summary.click();
        const main = document.querySelector('main');
        return {
          hasJsClass: document.documentElement.classList.contains('js'),
          tablistVisible: tablist ? visible(tablist) : false,
          panels: panels.length,
          openPanels: panels.filter((p) => p.open && visible(p)).length,
          faqOpen: faq ? faq.open : null,
          flowText: document.querySelector('[data-lang-block="zh"] .ns-wf')
            ? document.querySelector('[data-lang-block="zh"] .ns-wf').innerText
            : '',
          text: main ? main.innerText.slice(0, 120) : '',
        };
      })()`,
    );
    if (state.hasJsClass) fail(`${tag}: 关 JS 时不应有 .js 类`);
    if (state.tablistVisible) fail(`${tag}: 关 JS 时 tab 按钮应隐藏`);
    if (state.panels !== 3 || state.openPanels !== 3) fail(`${tag}: 关 JS 时三张截图应纵向展开 ${JSON.stringify(state)}`);
    if (!state.faqOpen) fail(`${tag}: 关 JS 时 FAQ details 打不开 ${JSON.stringify(state)}`);
    if (!state.text.includes('把 AI 团队')) fail(`${tag}: 关 JS 正文不可读 ${JSON.stringify(state.text)}`);
    if (!state.flowText.includes('需求分析') || !state.flowText.includes('人工门')) fail(`${tag}: 关 JS 时流程图正文不可读`);
    if (nojs.errors.length > 0) fail(`${tag}: 未捕获错误 ${nojs.errors.join(' | ')}`);
  }
} finally {
  try {
    await browser.send('Browser.close');
  } catch {}
  await sleep(200);
  try {
    chrome.kill('SIGKILL');
  } catch {}
  server.close();
  rmSync(profile, { recursive: true, force: true });
}

if (failures.length > 0) {
  console.error(`\nFAIL（${LABEL}，${failures.length} 项）`);
  for (const f of failures) console.error('  - ' + f);
  process.exit(1);
}
console.log(`PASS（${LABEL}）`);
console.log(`  ✓ ${WIDTHS.map((w) => w.width).join(' / ')} px × ${PAGES.length} 页（+ ${EN_PAGES.length} 页 ?lang=en）：无横向溢出、0 未捕获错误、触控目标 ≥44px`);
console.log('  ✓ 文档页：宽屏侧栏可见；窄屏菜单按钮（无 popover）打开侧栏并可点到链接');
console.log('  ✓ 首页：窄屏/平板菜单可打开、10 个入口 ≥44px；1024/1440 桌面导航不横滑');
console.log('  ✓ 首页：真实界面三张 tab 可点击与键盘切换；中英切换与 ?lang=en；FAQ/证据 details 可展开');
console.log('  ✓ 目录高亮（starlight-toc）正常初始化并标出当前小节');
process.exit(0);
