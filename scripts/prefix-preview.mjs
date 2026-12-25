#!/usr/bin/env node
// 预览通道（B-80）：把构建产物里的根路径引用改到 `/preview/<分支>/` 子路径下。
// 用法：node scripts/prefix-preview.mjs <dist 目录> <base，例如 /preview/feat-x>

import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const dist = resolve(process.argv[2] ?? 'dist');
let base = process.argv[3] ?? '';
if (!base.startsWith('/')) base = `/${base}`;
base = base.replace(/\/+$/, '');
if (!base || base === '/') {
  console.error('需要指定预览前缀，例如 /preview/feat-x');
  process.exit(1);
}

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

let changed = 0;
for (const file of walk(dist)) {
  if (!file.endsWith('.html') && !file.endsWith('.css')) continue;
  const before = readFileSync(file, 'utf8');
  let after = before;

  // href="/..." / src="/..." / srcset="/..."：只改属性值，不动 https:// 绝对地址
  const prefixGuard = `(?!\\/|${escapeRe(base.slice(1))})`;
  const attrRe = new RegExp(`(\\b(?:href|src|action|data-href|data-src)=")\\/${prefixGuard}`, 'g');
  if (file.endsWith('.html')) {
    after = after.replace(attrRe, `$1${base}/`);
    after = after.replace(/(\bsrcset=")([^"]+)"/g, (m, head, value) => {
      const next = value
        .split(',')
        .map((part) => part.trim().replace(new RegExp(`^\\/${prefixGuard}`), `${base}/`))
        .join(', ');
      return `${head}${next}"`;
    });
  } else {
    after = after.replace(new RegExp(`url\\(\\/${prefixGuard}`, 'g'), `url(${base}/`);
  }

  if (after !== before) {
    writeFileSync(file, after);
    changed += 1;
  }
}

// 防止重复前缀
const sample = walk(dist).find((f) => f.endsWith('.html'));
if (sample) {
  const html = readFileSync(sample, 'utf8');
  if (html.includes(`${base}/` + base.slice(1) + '/')) {
    console.error('FAIL: 检测到重复前缀');
    process.exit(1);
  }
}

console.log(`prefixed ${changed} files under ${base}`);
console.log(`preview url example: https://nanosec.dev${base}/`);
