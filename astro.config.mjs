import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import sitemap from '@astrojs/sitemap';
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
  vite: {
    build: {
      // 旧浏览器基线：Chrome 103（不再把 min-width 改写成 width>= 等范围语法）。
      cssTarget: ['chrome103'],
    },
  },
  integrations: [
    starlight({
      title: 'NanoSec',
      description:
        'NanoSec 是自托管的多用户 AI 员工平台：每位 AI 员工一个隔离容器，企微、飞书、微信客服、网页与 CLI 到同一个员工、同一份历史。Go 编写，AGPL-3.0。',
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
        Header: './src/components/Header.astro',
        PageFrame: './src/components/PageFrame.astro',
        MobileMenuToggle: './src/components/MobileMenuToggle.astro',
        ThemeSelect: './src/components/ThemeSelect.astro',
        TableOfContents: './src/components/TableOfContents.astro',
        MobileTableOfContents: './src/components/MobileTableOfContents.astro',
      },
      customCss: ['./src/styles/site.css'],
    }),
    // O1 未锁定：对照页在锁定前不进 sitemap（页面本身带 noindex）。
    sitemap({ filter: (page) => !page.includes('/compare/openbot/') }),
    legacyCss(),
  ],
});
