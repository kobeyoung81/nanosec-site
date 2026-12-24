# nanosec-site

NanoSec 官网与用户文档 —— https://nanosec.dev

## 本地

```bash
npm ci
npm run dev        # http://localhost:4321
npm run build      # 输出 dist/
npm run check      # 构建 + 死链与静态自检
npm run preview    # 预览 dist/
```

需要 Node 22.23.4 或更新版本。

## 结构

| 路径 | 内容 |
| --- | --- |
| `src/pages/index.astro` | 首页 |
| `src/content/docs/docs/quickstart.mdx` | 快速开始（Starlight 文档） |
| `src/pages/security.astro` | 安全 |
| `src/pages/changelog.astro` | 版本记录（数据在 `src/data/releases.ts`） |
| `src/pages/deploy.astro` | 部署 |
| `src/pages/compare/openbot.astro` | 与 OpenBot 对比（对照对象待锁定，见页首提示） |
| `src/pages/brand.astro` | 品牌资源 |
| `src/pages/404.astro` | 404 |
| `public/assets/` | 图片与标识（命名：用途-页面-描述-尺寸） |
| `scripts/check-links.mjs` | 死链与静态自检 |

站点基于 Astro + Starlight，静态输出。事实基线是主仓 `nanosec` 的 `9dffdce`（v0.5.0-rc13，2026-12-22）；每条宣称旁的链接指向主仓该提交上的文件与行号。sitemap 排除 `/404/` 与 `/compare/openbot/`（O1 未锁定前该页标 noindex，不进 sitemap）。

## 部署

- `public/CNAME` = `nanosec.dev`；`public/.nojekyll` 让 GitHub Pages 提供 `_astro/`。
- `.github/workflows/ci.yml`：分支与 PR 上构建 + 死链检查。
- `.github/workflows/deploy.yml`：推送到 `master`（或手动触发）后构建、检查并发布到 GitHub Pages。
- 上线前需要在仓库 Settings → Pages 里把 Source 设为 GitHub Actions，并把 `nanosec.dev` 的 DNS 指向 Pages（apex A/AAAA/ALIAS；`www` CNAME → `nanosec.dev`）；`http` 跳 `https` 由 Pages 的 Enforce HTTPS 负责。
