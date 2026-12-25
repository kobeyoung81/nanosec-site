# nanosec-site

NanoSec 官网与用户文档 —— https://nanosec.dev

## 本地

```bash
npm ci
npm run dev        # http://localhost:4321
npm run build      # 输出 dist/（CSS 降到 Chrome 103 基线）
npm run check      # 构建 + 死链与静态自检（含旧浏览器产物扫描与仓库路径扫描）
npm run check:external  # 外链可达性（需要网络）
CHROME_BIN=/path/to/chrome npm run smoke  # 真机冒烟（1440/1024/768/390/360）
npm run preview    # 预览 dist/
```

需要 Node 22.23.4 或更新版本。

## 结构

| 路径 | 内容 |
| --- | --- |
| `src/pages/index.astro` | 首页（独立落地页，中英双语同页同结构，不套 Starlight 壳） |
| `src/data/landing.ts` | 首页中英文案、分屏内容与出处链接 |
| `src/pages/channels.astro` | 渠道：六条渠道怎么接、能干什么、限制（中英双语，数据在 `src/data/channels.ts`） |
| `src/pages/compare/index.astro` | 对比索引：类别级摘要 + 逐项对照入口（中英双语） |
| `src/pages/compare/openbot.astro` | 与 OpenBot（openbot.run）逐项对照（中英双语，数据在 `src/data/compare.ts`） |
| `src/pages/compare/dify.astro` | 与 Dify（dify.ai）逐项对照，14 维度同模板（中英双语，数据在 `src/data/dify.ts`） |
| `src/pages/guides/index.astro` | 指南索引（中英双语） |
| `src/pages/guides/[id].astro` | 指南正文：`/guides/wecom/`（企业微信接入）、`/guides/upgrade-backup-rollback/`（升级、备份与回滚），数据在 `src/data/guides.ts` |
| `src/pages/faq.astro` | 常见问题：8 条 details（中英双语，数据在 `src/data/faq.ts`）；FAQPage JSON-LD 与可见问答同源 |
| `src/styles/tokens.css` | 设计变量（企业蓝 `#155dfc` → 紫 `#7c5cff`、`#f6f8fc` 浅灰底、圆角与阴影）、Inter / JetBrains Mono 自托管 `@font-face`（OFL）与 Tailwind v4 `@theme` |
| `src/styles/landing.css` | 落地页与内容页共用样式（Tailwind v4 工具类 + 组件层；首屏对话场景 14s 循环、流程图节点轮播与日志逐行、五宽响应式、移动导航、tab 与表格滚动容器） |
| `src/components/InlineIcon.astro` | Lucide（MIT）内联 SVG 图标与 Simple Icons（CC0，WeChat）渠道图标 |
| `design/mock-f-v2.html` | 视觉基准（「企业蓝综合版（动态）」，不参与构建） |
| `public/favicon.ico` | 由品牌标识生成的 16/32/48 图标（B-92） |
| `public/assets/fonts/` | 自托管字体 woff2 与 OFL 许可（Inter、JetBrains Mono） |
| `src/components/SiteHeader.astro`、`SiteFooter.astro`、`SiteScript.astro` | 独立页面共用的顶栏、页脚与语言切换/storage/tab 脚本 |
| `src/components/JsonLd.astro`、`src/lib/jsonld.ts` | 结构化数据（JSON-LD）：首页 SoftwareApplication + Organization + WebSite；各页 BreadcrumbList；`/faq/` FAQPage（取自 `landingCopy.zh.faq.items`）。不写 rating / review |
| `public/llms.txt` | 面向模型的站点说明：实体声明、数字口径与日期、可抓 URL 白名单（与 sitemap 14 个地址一致） |
| `src/content/docs/docs/quickstart.mdx` | 快速开始（Starlight 文档） |
| `src/pages/security.astro` | 安全 |
| `src/pages/changelog.astro` | 版本记录（数据在 `src/data/releases.ts`） |
| `src/pages/deploy.astro` | 部署 |
| `src/pages/brand.astro` | 品牌资源 |
| `src/pages/404.astro` | 404 |
| `public/assets/` | 图片与标识（命名：用途-页面-描述-尺寸）；截图另有 640/1280/2020 宽 WebP 缩小版供 `srcset` 使用，首屏图 ≤200 KB |
| `scripts/check-links.mjs` | 死链与静态自检（含旧浏览器产物扫描） |
| `scripts/check-external.mjs` | 外链可达性检查 |
| `scripts/legacy-css.mjs` | 构建后降级 CSS：剔除 `:has()` 选择器 |
| `scripts/smoke.mjs` | 浏览器真机冒烟（零依赖 CDP，可指定 Chrome/Chromium） |
| `src/components/` | Starlight 组件覆写：菜单不用 Popover API、目录脚本不用 `:has()`、OG 图 |

站点基于 Astro + Starlight，静态输出。事实基线是主仓 `nanosec` 的 `9dffdce`（v0.5.0-rc13，2026-12-22）；每条宣称旁的链接指向主仓该提交上的文件与行号。sitemap 列出除 `/404/` 之外的全部页面（共 14 个，含 `/channels/`、`/compare/`、`/compare/openbot/`、`/compare/dify/`、`/faq/`、`/guides/` 与两篇指南）；`public/llms.txt` 的白名单与 sitemap 一致（`check-links.mjs` 断言）。

`/`、`/channels/`、`/compare/`、`/compare/openbot/`、`/compare/dify/`、`/faq/`、`/guides/` 与两篇指南是独立落地页（中英同页同结构，`?lang=en` 切换，共用 `SiteHeader`/`SiteFooter`/`SiteScript` 与 `landing.css`）；文档与其余官网页用 Starlight。`/compare/openbot/` 的对照对象是 openbot.run（Synthetify Labs 的 OpenBot），右列事实来自其公开页，核查日期 2026-12-24（查不到写「未公开」）；`/compare/dify/` 的对照对象是 dify.ai（LangGenius 的 Dify），右列事实来自 dify.ai 官网、定价页与 GitHub 仓库，核查日期 2026-12-25。

浏览器基线是 Chrome 103（兼容四件套）：`astro.config.mjs` 设 `vite.build.target` 与 `cssTarget = ['chrome103']`；`postcss.config.mjs` 用 `postcss-media-minmax` 把区间媒体查询降级；`color-mix()` 透明度包在 `@supports` 守卫里并留 rgba 回退；`legacy-css.mjs` 在构建后剔掉 `:has()` 与 `prefers-reduced-motion` 媒体块（动效常开，站点负责人 2026-12-25 拍板）。菜单不依赖 Popover API，窄屏顶部菜单用原生 `<details>`。首页真实界面三张 tab 用 `<details open>` 做关 JS 回退（`html.js` 存在时才显示 tablist 并由脚本切面板）；语言切换是同页中英两份 `data-lang-block`，不依赖服务端。`check-links.mjs` 会拦住范围语法、`:has(`、`popover`/`popovertarget`、`prefers-reduced-motion` 回流到 dist，扫描页面可见文本不出现仓库路径与行号（B-87），并断言 P4 首页结构、中英结构、截图 ≤560px 与 srcset、自托管字体与许可。

## 部署

- `public/CNAME` = `nanosec.dev`；`public/.nojekyll` 让 GitHub Pages 提供 `_astro/`。
- `.github/workflows/ci.yml`：构建 + 死链/旧浏览器产物扫描；外链检查；Chromium 103（快照 1002910）与最新版 Chrome 两档冒烟（1440 / 1024 / 768 / 390 / 360）。
- `.github/workflows/deploy.yml`：推送到 `master`（或手动触发）后构建、检查并发布到 GitHub Pages。
- `.github/workflows/preview.yml`：分支预览（B-80）——PR 或手动触发时，用 `PREVIEW_BASE=/preview/<分支>` 构建分支，`scripts/prefix-preview.mjs` 把根路径引用改到子路径，再与 `master` 的构建一起发布；预览地址 `https://nanosec.dev/preview/<分支>/`。
- 上线前需要在仓库 Settings → Pages 里把 Source 设为 GitHub Actions，并把 `nanosec.dev` 的 DNS 指向 Pages（apex A/AAAA/ALIAS；`www` CNAME → `nanosec.dev`）；`http` 跳 `https` 由 Pages 的 Enforce HTTPS 负责。
