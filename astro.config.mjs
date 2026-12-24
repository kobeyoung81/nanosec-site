import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://nanosec.dev',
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
        Header: './src/components/Header.astro',
      },
      customCss: ['./src/styles/site.css'],
    }),
    // O1 未锁定：对照页在锁定前不进 sitemap（页面本身带 noindex）。
    sitemap({ filter: (page) => !page.includes('/compare/openbot/') }),
  ],
});
