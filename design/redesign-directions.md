# NanoSec 官网改版意见（2026-12-25）

> 样稿与总览在作品库 → NanoSec 空间 → 「视觉设计」文件夹：`官网风格样稿 A~E` + `五个风格方案总览`。
> 本文只是意见，不改站；落地走 `site_sprint`。

## 1. 实测诊断（浏览器 MCP，1440 宽，nanosec.dev 首页）

| 指标 | nanosec.dev | 对标（11 个知名开源站） |
|---|---|---|
| 专属字体 | 无，全站 `system-ui` | 10/11 有专属或网页字体（Ollama 例外，标题 72px 补偿） |
| SVG 图标 | 0（仅 logo 位图） | 21 – 308 个 |
| 渐变层 | 0 | 0 – 25（n8n 16、OpenBot 13） |
| 圆角 | 95% 元素为 0 | 普遍 8 – 16px |
| 首页高度 / 文字 | 7114px / 4801 字，「编排总览」一屏 1142 字 | — |
| 大图 | 1024 宽截图被拉到 1086 宽（发虚） | — |

对标数据：n8n、Supabase、Dify、Ollama、Cal.com、Astro、Excalidraw、FastGPT、OpenBot、Chatwoot、Docmost（取首页实时样式）。

## 2. 五个方向

| 方案 | 一句话 | 参考 | 适合 | 代价 |
|---|---|---|---|---|
| A 机房黑（推荐） | 近黑底、点阵、光晕、会话窗口 + 真实截图 | OpenBot / Astro / Supabase | 开发者、运维；最贴「装进机房」 | 企业采购者觉得「极客」 |
| B 白纸大字 | 白底、标题 118px、细线分栏 | Ollama / Docmost / Dify | 想省事、加载快、不买字体 | 靠排版功力 |
| C 企业蓝 | 浅灰底、蓝紫柔光、大圆角卡片 | Dify / FastGPT / Chatwoot | 国内企业采购者 | 容易撞脸 |
| D 暖手绘 | 米色纸面、粗线卡片、机器人插画、企微对话 | Excalidraw / Cal.com / n8n | 非技术访客、社媒传播 | 要持续画插画、严肃感弱 |
| E 等宽编排图 | 黑白等宽字、会动的业务单元流程图、人工门虚线 | Ollama 克制 / Linear 等宽 | 突出编排与人工门 | 对非技术访客偏冷 |

建议：A 为主，第二屏用 E 的流程图；也可 A 的质感 + B 的大字 + E 的流程图。

## 3. 技术框架意见

1. 不换框架：Astro 7 + Starlight 保留，Starlight 只管 `/docs/`。
2. 不引 UI 框架（Tailwind v4 依赖 `@property`/`color-mix()`，Chrome 103 不支持）；加 `src/styles/tokens.css` 设计变量层。
3. 字体：中文用系统字体；英文/数字配 Inter 或 IBM Plex Sans（OFL）；等宽 JetBrains Mono / IBM Plex Mono；中文标题可选得意黑（OFL）。
4. 图标 Lucide / Tabler（MIT）内联 SVG；渠道图标 Simple Icons（CC0）；插画自绘 SVG。
5. 截图重拍 2020 宽，深浅各一套，加窗口框。
6. 动效只用 CSS `@keyframes`，**常开**（2026-12-25 站点负责人拍板，覆盖本文早先「尊重 `prefers-reduced-motion`」的意见；实现以 `site-style` 与 `design/README.md` 为准）。
7. 守住 Chrome 103：不用 `:has()`、`color-mix()`、区间媒体查询、容器查询、popover。

## 4. 样稿自测

五份样稿在 1440 / 1024 / 768 / 390 / 360 五宽下：无横向溢出、触控目标均 ≥44px、0 脚本错误（B、E 各修复过一次窄屏溢出）。

## 5. 下一步

用户选定方向 → 写入 `site-backlog`（P4）→ 起 `site_sprint`。

## 6. 综合版 F（12-25 用户选定方向）

- 用户拍板：以 **C 企业蓝**为风格基础，并入 **D 的首屏企微对话 + 机器人团队场景**、**E 的业务单元流程图**，加动态（**不**随系统「减少动态效果」关闭），并加大信息量。
- 样稿 `site-style-mocks/f-combined.html`，作品库 `9a61e5b5…`「官网风格样稿 F · 企业蓝综合版（动态）」。
- 动画：对话逐条出现（14s 循环）、机器人依次弹出、打字指示、流程图节点 10.5s 轮流高亮、箭头流动光点、背景光晕漂移、滚动渐显（IntersectionObserver，无 JS 时内容仍完整可见）。
- 信息量：4 张指标卡、流程图 + 实时日志、三条能力卡（带键值标签）、安全与治理四项、渠道标签、10 个服务名、三条命令 + 三种部署形态、对比表。
- 自测：1440/1024/768/390/360 无溢出、触控 ≥44px、0 脚本错误；动画状态随时间推进（已采样验证）。
- 下一步：用户确认 F → 写入 `site-backlog`（P4）→ 起 `site_sprint`。

## 7. 12-25 反馈修订（F v2）与一处更正

- F v2：机器人 → 岗位徽章（需求分析 / 架构设计 / 编码实现 / 评审门，线条图标，商务风）；截图从通栏大图改为 ≤560px、与文案并排、工作台 / 作品库 / 管理台三张可切换（1280 宽素材按 ≥2 倍像素密度显示，不发虚）；页脚标明文案规则。
- **硬性文案规则**：官网任何页面不出现 `docs/…:行号`、`README.md:行号`、`src/…` 之类代码路径引用；需要出处时写业务语言 + 可点链接（文档页 / GitHub 目录），不指向行号。建议 CI 加检查：文本匹配 `[A-Za-z0-9_/.-]+\.md:\d+` 即失败。
- **更正**：此前写「Tailwind v4 与 Chrome 103 冲突、不引 UI 框架」不准确。核实主仓：`nanoportal/web`、`nanobusiness/web` 均用 Tailwind 4.3，并通过 `vite.config.ts` 的 `build.target: 'chrome103'` + `cssTarget: 'chrome103'`、`postcss-media-minmax`（区间媒体查询降级）、`@supports not (color-mix…)` 手写回退 + `legacyColorFallbacks.test.ts` 覆盖检查，实现 Chrome 103 兼容。官网站仓可沿用同一套（Astro + `@tailwindcss/vite` + 相同兼容配置），设计变量放 `@theme`。
