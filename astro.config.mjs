import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import sitemap from '@astrojs/sitemap';
import tailwindcss from '@tailwindcss/vite';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { downgradeCss } from './scripts/legacy-css.mjs';

// Chrome 103 还看不懂 :has()：构建完成后把含 :has() 的选择器从产物 CSS 里剔掉
// （媒体查询范围语法由下面 vite.build.cssTarget 交给 Lightning CSS 降级）。
function legacyCss() {
  const walk = (dir, out = []) => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      if (statSync(full).isDirectory()) walk(full, out);
      else if (name.endsWith('.css')) out.push(full);
    }
    return out;
  };
  return {
    name: 'nanosec-legacy-css',
    hooks: {
      'astro:build:done': ({ dir }) => {
        for (const file of walk(fileURLToPath(dir))) {
          const before = readFileSync(file, 'utf8');
          const after = downgradeCss(before);
          if (after !== before) writeFileSync(file, after);
        }
      },
    },
  };
}

export default defineConfig({
  site: 'https://nanosec.dev',
  // 预览通道用 `/preview/<分支>/` 作为子路径构建；正式站仍是根路径。
  base: process.env.PREVIEW_BASE || '/',
  vite: {
    plugins: [tailwindcss()],
    build: {
      // 旧浏览器基线：Chrome 103（四件套之一：target 与 cssTarget 都设 chrome103）。
      target: ['chrome103'],
      cssTarget: ['chrome103'],
    },
  },
  integrations: [
    starlight({
      title: 'NanoSec',
      description:
        'NanoSec 是自托管的多用户 AI 员工平台：每个账号一个隔离容器，账号下的多个智能体共用它；企微、飞书、微信客服、网页与 CLI 到同一个人、同一份历史。Go 编写，AGPL-3.0。',
      logo: {
        src: './public/assets/logo-brand-mark-256x256.svg',
        alt: 'NanoSec',
      },
      favicon: '/assets/logo-brand-mark-256x256.svg',
      locales: {
        root: { label: '简体中文', lang: 'zh-CN' },
      },
      pagefind: false,
      credits: false,
      lastUpdated: false,
      pagination: false,
      disable404Route: true,
      sidebar: [
        {
          label: '文档',
          items: [{ label: '快速开始', slug: 'docs/quickstart' }],
        },
      ],
      components: {
        Head: './src/components/Head.astro',
        ThemeProvider: './src/components/ThemeProvider.astro',
        Header: './src/components/Header.astro',
        PageFrame: './src/components/PageFrame.astro',
        MobileMenuToggle: './src/components/MobileMenuToggle.astro',
        ThemeSelect: './src/components/ThemeSelect.astro',
        TableOfContents: './src/components/TableOfContents.astro',
        MobileTableOfContents: './src/components/MobileTableOfContents.astro',
      },
      customCss: ['./src/styles/site.css'],
    }),
    sitemap(),
    legacyCss(),
  ],
});
