#!/usr/bin/env node
// 外链检查：从 dist 的 HTML 里抽出绝对 URL（a href / img src 等），逐条请求看是否可达。
// 与 check-links.mjs（站内检查，离线）互补；CI 单独跑这个脚本，需要网络。
//
// 用法：node scripts/check-external.mjs

import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const DIST = fileURLToPath(new URL('../dist/', import.meta.url));
const CONCURRENCY = 6;
const TIMEOUT_MS = 20000;

const walk = (dir, out = []) => {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else if (name.endsWith('.html')) out.push(full);
  }
  return out;
};

const urls = new Map();
for (const file of walk(DIST)) {
  const html = readFileSync(file, 'utf8').replace(/&amp;/g, '&');
  for (const m of html.matchAll(/\b(?:href|src)="(https?:\/\/[^"]+)"/gi)) {
    const url = m[1].split('#')[0];
    let hostname;
    try {
      hostname = new URL(url).hostname;
    } catch {
      continue;
    }
    if (hostname === 'nanosec.dev' || hostname === 'www.nanosec.dev') continue;
    if (hostname === 'localhost' || hostname === '127.0.0.1' || hostname === 'www.w3.org') continue;
    if (!urls.has(url)) urls.set(url, new Set());
    urls.get(url).add(relative(DIST, file));
  }
}

const list = [...urls.keys()].sort();
if (list.length === 0) {
  console.error('FAIL: 没有找到任何外链，先跑 npm run build');
  process.exit(1);
}

async function check(url) {
  for (const method of ['HEAD', 'GET']) {
    try {
      const res = await fetch(url, {
        method,
        redirect: 'follow',
        signal: AbortSignal.timeout(TIMEOUT_MS),
        headers: { 'user-agent': 'Mozilla/5.0 nanosec-site-link-check' },
      });
      if (method === 'HEAD' && [400, 403, 405, 501].includes(res.status)) {
        await res.body?.cancel();
        continue;
      }
      await res.body?.cancel();
      return { ok: res.status >= 200 && res.status < 400, status: res.status };
    } catch (err) {
      if (method === 'GET') return { ok: false, status: 0, error: String(err?.message ?? err) };
    }
  }
  return { ok: false, status: 0 };
}

const failures = [];
let index = 0;
async function worker() {
  while (index < list.length) {
    const i = index;
    index += 1;
    const url = list[i];
    const result = await check(url);
    if (!result.ok) {
      const pages = [...urls.get(url)].slice(0, 4).join(', ');
      failures.push(`${result.status || result.error} ${url}（出现于 ${pages}）`);
    }
  }
}
await Promise.all(Array.from({ length: CONCURRENCY }, worker));

if (failures.length > 0) {
  console.error(`\nFAIL（外链 ${failures.length} / ${list.length} 条不可达）`);
  for (const f of failures) console.error('  - ' + f);
  process.exit(1);
}
console.log(`PASS（外链 ${list.length} 条全部可达）`);
