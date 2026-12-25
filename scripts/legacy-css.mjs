// 把构建产物里的 CSS 降到 Chrome 103 能解析的形态：
//   - Lightning CSS 的 cssTarget 已经负责媒体查询范围语法（width>= 等），这里不再重复；
//   - :has() 无法由 Lightning CSS 降级，受影响的规则在 Chrome 103 下整条无效；
//     这里把含 :has() 的选择器从选择器列表里剔除，列表清空就删掉整条规则。
//
// 用法：node scripts/legacy-css.mjs   （对现有 dist 就地改写）
// 也导出 downgradeCss(css) 供 astro.config.mjs 的构建钩子调用。

import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

const GROUP_AT_RULES = /^@(media|supports|layer|container|scope|document)\b/i;

/** 从 i（指向 '{'）开始找配对的 '}'，跳过字符串与注释。返回内容区间与结尾下标。 */
function findBlock(css, openIndex) {
  let depth = 0;
  let quote = '';
  for (let i = openIndex; i < css.length; i += 1) {
    const ch = css[i];
    if (quote) {
      if (ch === '\\') i += 1;
      else if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (ch === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      if (end === -1) return { start: openIndex + 1, end: css.length, close: css.length };
      i = end + 1;
      continue;
    }
    if (ch === '{') depth += 1;
    else if (ch === '}') {
      depth -= 1;
      if (depth === 0) return { start: openIndex + 1, end: i, close: i };
    }
  }
  return { start: openIndex + 1, end: css.length, close: css.length };
}

/** 按顶层逗号拆选择器列表（括号与字符串内的逗号不算）。 */
function splitSelectors(prelude) {
  const parts = [];
  let current = '';
  let depth = 0;
  let quote = '';
  for (let i = 0; i < prelude.length; i += 1) {
    const ch = prelude[i];
    if (quote) {
      current += ch;
      if (ch === '\\') {
        current += prelude[i + 1] ?? '';
        i += 1;
      } else if (ch === quote) quote = '';
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      current += ch;
      continue;
    }
    if (ch === '(' || ch === '[') depth += 1;
    if (ch === ')' || ch === ']') depth -= 1;
    if (ch === ',' && depth === 0) {
      parts.push(current);
      current = '';
      continue;
    }
    current += ch;
  }
  if (current.trim() !== '') parts.push(current);
  return parts;
}

function transformRules(css) {
  let out = '';
  let i = 0;
  while (i < css.length) {
    // 跳过空白与注释
    if (css[i] === '/' && css[i + 1] === '*') {
      const end = css.indexOf('*/', i + 2);
      if (end === -1) {
        out += css.slice(i);
        break;
      }
      out += css.slice(i, end + 2);
      i = end + 2;
      continue;
    }
    if (/\s/.test(css[i])) {
      out += css[i];
      i += 1;
      continue;
    }

    // 读到顶层的 '{' 或 ';'
    let j = i;
    let quote = '';
    let paren = 0;
    while (j < css.length) {
      const ch = css[j];
      if (quote) {
        if (ch === '\\') j += 1;
        else if (ch === quote) quote = '';
        j += 1;
        continue;
      }
      if (ch === '"' || ch === "'") {
        quote = ch;
        j += 1;
        continue;
      }
      if (ch === '/' && css[j + 1] === '*') {
        const end = css.indexOf('*/', j + 2);
        j = end === -1 ? css.length : end + 2;
        continue;
      }
      if (ch === '(') paren += 1;
      else if (ch === ')') paren -= 1;
      else if (paren === 0 && (ch === '{' || ch === ';')) break;
      j += 1;
    }

    const prelude = css.slice(i, j).trim();
    if (j >= css.length) {
      out += css.slice(i);
      break;
    }
    if (css[j] === ';') {
      out += css.slice(i, j + 1);
      i = j + 1;
      continue;
    }

    const block = findBlock(css, j);
    const body = css.slice(block.start, block.end);
    const rawPrelude = css.slice(i, j);
    const next = block.close + 1;

    if (prelude.startsWith('@')) {
      // 动效常开（B-89）：站点负责人拍板不随系统「减少动态效果」关闭，直接丢整段。
      if (/^@media\s*\(prefers-reduced-motion\b/i.test(prelude)) {
        i = next;
        continue;
      }
      if (GROUP_AT_RULES.test(prelude)) {
        out += `${rawPrelude}{${transformRules(body)}}`;
      } else {
        out += css.slice(i, next);
      }
    } else {
      const kept = splitSelectors(prelude).filter((sel) => !sel.includes(':has('));
      if (kept.length > 0) out += `${kept.join(',')}{${body}}`;
    }
    i = next;
  }
  return out;
}

export function downgradeCss(css) {
  return transformRules(css);
}

function walkCss(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walkCss(full, out);
    else if (name.endsWith('.css')) out.push(full);
  }
  return out;
}

const isCli = process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1];
if (isCli) {
  const dist = process.argv[2]
    ? join(process.cwd(), process.argv[2])
    : fileURLToPath(new URL('../dist/', import.meta.url));
  for (const file of walkCss(dist)) {
    const before = readFileSync(file, 'utf8');
    const after = downgradeCss(before);
    if (after !== before) {
      writeFileSync(file, after);
      console.log(`downgraded ${relative(dist, file)}`);
    }
  }
}
