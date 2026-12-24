#!/usr/bin/env node
// 浏览器冒烟：用指定的 Chrome/Chromium（`CHROME_BIN`）对 dist 做真机检查。
// 用来跑旧版 Chromium 103（CI 里下载快照）；同一脚本也能跑最新版 Chrome。
//
// 检查：
//   - 6 个导航页能打开，页面标题非空，0 个未捕获异常 / console error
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

const PAGES = ['/', '/docs/quickstart/', '/security/', '/changelog/', '/deploy/', '/brand/'];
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
    '.ns-mobile-nav > summary',
    '.ns-mobile-panel a',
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

  // 窄屏顶部菜单（<details>）能打开，链接 ≥44px，打开时也不横向溢出
  for (const { width, height } of [WIDTHS[3], WIDTHS[4]]) {
    page.errors.length = 0;
    await goto(page, '/', width, height);
    const tag = `${LABEL} ${width}px 顶部菜单`;
    const result = await evaluate(
      page,
      `(() => {
        const details = document.querySelector('.ns-mobile-nav');
        if (!details) return { ok: false, why: 'no .ns-mobile-nav' };
        details.open = true;
        const links = [...details.querySelectorAll('.ns-mobile-panel a')].map((a) => {
          const r = a.getBoundingClientRect();
          return { text: a.textContent.trim(), w: Math.round(r.width), h: Math.round(r.height) };
        });
        return {
          ok: true,
          links,
          overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
        };
      })()`,
    );
    if (!result.ok) fail(`${tag}: ${result.why}`);
    else {
      if (result.links.length < 7) fail(`${tag}: 链接数 ${result.links.length}，期望 7`);
      for (const link of result.links) {
        if (link.w < 44 || link.h < 44) fail(`${tag}: 菜单链接「${link.text}」${link.w}×${link.h} < 44`);
      }
      if (result.overflow) fail(`${tag}: 打开菜单后横向溢出`);
    }
    if (page.errors.length > 0) fail(`${tag}: 未捕获错误 ${page.errors.join(' | ')}`);
  }

  // 768 宽度（40rem<w<50rem）顶部仍用桌面导航，确认它可见且不横滑
  await goto(page, '/', 768, 1024);
  const nav768 = await evaluate(
    page,
    `(() => {
      const nav = document.querySelector('.ns-nav');
      const r = nav.getBoundingClientRect();
      return {
        navVisible: r.width > 0,
        scrollable: nav.scrollWidth > nav.clientWidth + 1,
        links: nav.querySelectorAll('a').length,
        overflow: document.documentElement.scrollWidth > window.innerWidth + 1,
      };
    })()`,
  );
  if (!nav768.navVisible || nav768.links !== 6 || nav768.scrollable || nav768.overflow) {
    fail(`${LABEL} 768px 顶部导航：${JSON.stringify(nav768)}`);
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
console.log(`  ✓ ${WIDTHS.map((w) => w.width).join(' / ')} px × ${PAGES.length} 页：无横向溢出、0 未捕获错误、触控目标 ≥44px`);
console.log('  ✓ 文档页：宽屏侧栏可见；窄屏菜单按钮（无 popover）打开侧栏并可点到链接');
console.log('  ✓ 窄屏顶部菜单可打开、链接 ≥44px；768px 顶部导航无横滑');
console.log('  ✓ 目录高亮（starlight-toc）正常初始化并标出当前小节');
process.exit(0);
