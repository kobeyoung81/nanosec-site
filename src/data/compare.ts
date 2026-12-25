import { src, type Link } from './landing';
import { tagUrl } from '../lib/sources';

export interface Bi {
  zh: string;
  en: string;
}

export interface CompareCell {
  text: Bi;
  links: Link[];
  /** 右列逐格没有具体出处时，点开的对照对象公开页。 */
  siteUrl?: string;
  siteLabel?: string;
}

export interface CompareRow {
  dim: Bi;
  nex: CompareCell;
  bot: CompareCell;
}

export const OPENBOT_URL = 'https://openbot.run/';
export const OPENBOT_REPO = 'https://github.com/openbot-hub/openbot';
export const OPENBOT_CHECKED = '2026-12-24';

const row = (
  dim: Bi,
  nex: { zh: string; en: string; links: Link[] },
  bot: { zh: string; en: string } | { zh: string; en: string; links: Link[] },
): CompareRow => ({
  dim,
  nex: { text: { zh: nex.zh, en: nex.en }, links: nex.links },
  bot: 'links' in bot
    ? { text: { zh: bot.zh, en: bot.en }, links: bot.links }
    : {
        text: { zh: bot.zh, en: bot.en },
        links: [],
        siteUrl: OPENBOT_URL,
        siteLabel: 'openbot.run',
      },
});

export const openbotRows: CompareRow[] = [
  row(
    { zh: '形态', en: 'Form' },
    {
      zh: '自托管服务端：浏览器控制台与六条渠道；Compose / Swarm / Kubernetes 部署',
      en: 'Self-hosted server: browser console and six channels; deployed on Compose / Swarm / Kubernetes',
      links: [src('README.md', 44, 49), src('docs/DEPLOYMENT.md', 22, 27)],
    },
    {
      zh: '桌面应用：macOS 13+（Apple silicon / Intel）、Windows 10+（x64）、Linux（x64 / arm64 AppImage）；另有 iPhone / Android 应用（「Connects to your computer」）与 Chrome 扩展',
      en: 'Desktop app: macOS 13+ (Apple silicon / Intel), Windows 10+ (x64), Linux (x64 / arm64 AppImage); plus iPhone / Android apps (“Connects to your computer”) and a Chrome extension',
    },
  ),
  row(
    { zh: '隔离', en: 'Isolation' },
    {
      zh: '一人一容器，可销毁重建',
      en: 'One container per person, disposable and re-provisionable',
      links: [src('README.md', 47, 49), src('docs/ARCHITECTURE.md', 741, 745)],
    },
    { zh: '未公开', en: 'Not published' },
  ),
  row(
    { zh: '渠道 / 入口', en: 'Channels / entry points' },
    {
      zh: '网页、企微、飞书、微信客服、CLI、微信小程序',
      en: 'Web, WeCom, Feishu, WeChat customer service, CLI, WeChat Mini Program',
      links: [src('README.md', 44, 45)],
    },
    {
      zh: '桌面应用、手机应用（连接你的电脑）、Chrome 扩展',
      en: 'Desktop app, mobile apps (connect to your computer), Chrome extension',
    },
  ),
  row(
    { zh: '团队协作', en: 'Teamwork' },
    {
      zh: '业务单元：角色（agent / human）、资产、流程、人工门',
      en: 'Business units: roles (agent / human), assets, flows, human gates',
      links: [src('nanobusiness/README.md', 3, 5), src('nanobusiness/internal/spec/schema.json', 63, 84)],
    },
    {
      zh: '「Agents work as a team」：每个 agent 有自己的 name、instructions、workspace，可互发消息、交接任务、共享文件；Workflows 含 approval steps；Multiplayer 邀请同事',
      en: '“Agents work as a team”: each agent has its own name, instructions and workspace, and can message each other, hand off tasks and share files; Workflows include approval steps; Multiplayer invites colleagues',
    },
  ),
  row(
    { zh: '权限', en: 'Permissions' },
    {
      zh: '五角色',
      en: 'Five roles',
      links: [src('docs/MANAGEMENT_PORTAL_DESIGN.md', 693, 705)],
    },
    { zh: '未公开', en: 'Not published' },
  ),
  row(
    { zh: '审计', en: 'Audit' },
    {
      zh: 'admin_audit_log 与容器内逐会话 JSONL',
      en: 'admin_audit_log plus per-session JSONL inside the container',
      links: [src('docs/ARCHITECTURE.md', 797, 799), src('docs/ARCHITECTURE.md', 649, 650)],
    },
    { zh: '未公开', en: 'Not published' },
  ),
  row(
    { zh: '配额', en: 'Quotas' },
    {
      zh: '容器按档位 512 MB / 1 CPU 起；存储按用户上限、按内容去重计',
      en: 'Tiered container quotas from 512 MB / 1 CPU; per-user storage ceiling counted after content dedupe',
      links: [src('docs/ARCHITECTURE.md', 732, 734), src('docs/ARCHITECTURE.md', 812, 814)],
    },
    { zh: '未公开', en: 'Not published' },
  ),
  row(
    { zh: '模型 / 服务商', en: 'Models / providers' },
    {
      zh: '控制台模型中心添加服务商（openai / anthropic / google，Base URL 与 API 密钥），再添加模型',
      en: 'Add a provider in the console Model Center (openai / anthropic / google, Base URL and API key), then add a model',
      links: [src('docs/DEPLOYMENT.md', 227, 232), src('nanoportal/web/src/i18n/locales/zh-CN.json', 958, 978)],
    },
    {
      zh: 'Codex、Claude Code、Gemini、Grok、OpenCode、Cursor、Cline、Muse Code、Pi、Mercury；支持 ACP agent、OpenAI 兼容端点、Ollama / LM Studio',
      en: 'Codex, Claude Code, Gemini, Grok, OpenCode, Cursor, Cline, Muse Code, Pi, Mercury; ACP agents, OpenAI-compatible endpoints, Ollama / LM Studio',
    },
  ),
  row(
    { zh: '数据在哪', en: 'Where data lives' },
    {
      zh: '你的 MongoDB 与容器卷；会话权威副本是容器内按会话 id 命名的 JSONL',
      en: 'Your MongoDB and container volumes; the authoritative session copy is a per-session JSONL file inside the container',
      links: [src('README.md', 57, 59), src('docs/ARCHITECTURE.md', 649, 650)],
    },
    {
      zh: '「Workspaces, conversations, files and browser data stay on the computer that runs OpenBot」；提示词发给所选的 AI 服务商',
      en: '“Workspaces, conversations, files and browser data stay on the computer that runs OpenBot”; prompts go to the selected AI provider',
    },
  ),
  row(
    { zh: '部署', en: 'Deployment' },
    {
      zh: 'Compose、Swarm、Kubernetes',
      en: 'Compose, Swarm, Kubernetes',
      links: [src('docs/DEPLOYMENT.md', 22, 27)],
    },
    {
      zh: '桌面应用装在自己的电脑上；「OpenBot for Teams」是企业托管服务（managed servers，联系销售）',
      en: 'A desktop app on your own computer; “OpenBot for Teams” is an enterprise hosted service (managed servers, contact sales)',
    },
  ),
  row(
    { zh: '技术栈', en: 'Stack' },
    {
      zh: 'Go 单仓、一个 MongoDB',
      en: 'One Go module, one MongoDB',
      links: [src('README.md', 9, 10), src('README.md', 57, 59)],
    },
    { zh: '未公开', en: 'Not published' },
  ),
  row(
    { zh: '价格', en: 'Price' },
    {
      zh: '自托管，无厂商 SaaS；唯一外部依赖是你指向的模型 API',
      en: 'Self-hosted, no vendor SaaS; the only external dependency is the model API you point at',
      links: [src('README.md', 60, 61)],
    },
    {
      zh: '个人使用 $0；「OpenBot for Teams」是企业托管服务，联系销售',
      en: 'Personal use $0; “OpenBot for Teams” is an enterprise hosted service, contact sales',
    },
  ),
  row(
    { zh: '许可', en: 'License' },
    {
      zh: 'AGPL-3.0',
      en: 'AGPL-3.0',
      links: [src('README.md', 22, 22)],
    },
    {
      zh: 'PolyForm Noncommercial 1.0.0（个人 / 非商业）；商业使用需另外许可',
      en: 'PolyForm Noncommercial 1.0.0 (personal / noncommercial); commercial use needs a separate license',
    },
  ),
  row(
    { zh: '版本', en: 'Version' },
    {
      zh: 'v0.5.0-rc13（2026-12-22）',
      en: 'v0.5.0-rc13 (2026-12-22)',
      links: [{ href: tagUrl('v0.5.0-rc13'), label: 'tag v0.5.0-rc13' }, src('CHANGELOG.md', 7, 23)],
    },
    {
      zh: '详见 openbot.run（页面 JSON-LD 的 softwareVersion；核查日期 2026-12-24）',
      en: 'See openbot.run (softwareVersion in the page’s JSON-LD; checked 2026-12-24)',
    },
  ),
];

export const comparePages = {
  index: {
    zh: {
      title: '对比：NanoSec 与别的选择 | NanoSec',
      description:
        'NanoSec 的对比页：类别级对照（SaaS 助手 / 单机开源 / NanoSec）摘要，以及逐项对照 NanoSec 与 openbot.run、dify.ai 的入口；每条附出处。',
      h1: '对比：NanoSec 与别的选择',
      lede: '先看类别级对照，再看逐项对照。每条 NanoSec 的宣称都链到主仓出处。',
      pagesTitle: '逐项对照',
      cards: [
        {
          title: 'NanoSec 与 OpenBot（openbot.run）',
          body: '按维度逐项对照 NanoSec 与 openbot.run（Synthetify Labs 的 OpenBot）：形态、隔离、渠道、团队协作、权限、审计、配额、模型、数据、部署、技术栈、价格、许可、版本。每格有出处或写「未公开」。核查日期：2026-12-24。',
          cta: '看逐项对照',
          href: '/compare/openbot/',
        },
        {
          title: 'NanoSec 与 Dify（dify.ai）',
          body: '按同样 14 个维度逐项对照 NanoSec 与 Dify（LangGenius）：形态、隔离、渠道、团队协作、权限、审计、配额、模型、数据、部署、技术栈、价格、许可、版本。右列来自 dify.ai 与 GitHub 公开页，每格有出处或写「未公开」。核查日期：2026-12-25。',
          cta: '看逐项对照',
          href: '/compare/dify/',
        },
      ],
      homepageTitle: '类别级对照（首页摘要）',
      homepageNote: '完整说明见首页',
      homepageHref: '/#compare',
      tableHead: ['', 'SaaS 助手', '单机开源', 'NanoSec'],
      howTitle: '怎么用这张表',
      how: [
        '先看硬性条件：隔离、权限、审计、配额。',
        '再看形态、许可与价格是否匹配。',
        '每格附出处；查不到写「未公开」；不写优劣评价。',
      ],
      sourcesTitle: '事实出处（主仓 9dffdce）',
    },
    en: {
      title: 'Compare: NanoSec and the alternatives | NanoSec',
      description:
        'NanoSec comparison: a category-level summary (SaaS assistant / single-user open source / NanoSec) and item-by-item comparisons of NanoSec against openbot.run and dify.ai; every claim has a source.',
      h1: 'Compare: NanoSec and the alternatives',
      lede: 'Start with the category-level summary, then the item-by-item comparison. Every NanoSec claim links to the repository.',
      pagesTitle: 'Item by item',
      cards: [
        {
          title: 'NanoSec and OpenBot (openbot.run)',
          body: 'An item-by-item comparison of NanoSec and openbot.run (Synthetify Labs’ OpenBot): form, isolation, channels, teamwork, permissions, audit, quotas, models, data, deployment, stack, price, license, version. Each cell has a source or says “Not published”. Checked 2026-12-24.',
          cta: 'See the comparison',
          href: '/compare/openbot/',
        },
        {
          title: 'NanoSec and Dify (dify.ai)',
          body: 'The same 14 dimensions, comparing NanoSec and Dify (LangGenius): form, isolation, channels, teamwork, permissions, audit, quotas, models, data, deployment, stack, price, license, version. The right column comes from dify.ai and GitHub public pages; each cell has a source or says “Not published”. Checked 2026-12-25.',
          cta: 'See the comparison',
          href: '/compare/dify/',
        },
      ],
      homepageTitle: 'Category summary (home page)',
      homepageNote: 'Full wording on the home page',
      homepageHref: '/#compare',
      tableHead: ['', 'SaaS assistant', 'Single-user open source', 'NanoSec'],
      howTitle: 'How to read the table',
      how: [
        'Check the hard requirements first: isolation, permissions, audit, quotas.',
        'Then check whether form, license and price fit.',
        'Every cell has a source, or says “Not published”; no pros or cons.',
      ],
      sourcesTitle: 'Fact sources (nanosec 9dffdce)',
    },
  },
  openbot: {
    zh: {
      title: 'NanoSec 与 OpenBot：差在哪，怎么选 | NanoSec',
      description:
        '按维度逐项对照 NanoSec 与 openbot.run（Synthetify Labs 的 OpenBot）。右列来自 openbot.run 公开页，核查日期 2026-12-24；查不到写「未公开」。不写优劣评价。',
      h1: 'NanoSec 与 OpenBot：逐项对照',
      lede: '对照对象是 openbot.run（Synthetify Labs 的 OpenBot）。右列来自 openbot.run 的公开页与 GitHub 仓库，核查日期 2026-12-24；官网查不到就写「未公开」。本页只列事实与出处，不写优劣评价。',
      tableHead: ['维度', 'NanoSec', 'OpenBot（openbot.run）'],
      tableCaption: '右列出处均为 openbot.run 公开页（核查日期 2026-12-24）。',
      howTitle: '怎么用这张表',
      how: [
        '先看硬性条件：隔离、权限、审计、配额。',
        '再看形态、许可与价格是否匹配。',
        '每格附出处；查不到写「未公开」；不写优劣评价。',
      ],
      nexSourcesTitle: 'NanoSec 出处（主仓 9dffdce）',
      botSourcesTitle: '对照对象出处（核查日期 2026-12-24）',
      botSourcesNote: '右列只记录 openbot.run 官网自述与公开仓库；不写优劣评价。',
      backCompare: '所有对比',
      faqLink: '常见问题',
    },
    en: {
      title: 'NanoSec vs OpenBot: the differences | NanoSec',
      description:
        'An item-by-item comparison of NanoSec and openbot.run (Synthetify Labs’ OpenBot). The right column comes from openbot.run’s public pages, checked 2026-12-24; missing facts say “Not published”. No pros or cons.',
      h1: 'NanoSec vs OpenBot, item by item',
      lede: 'The comparison target is openbot.run (Synthetify Labs’ OpenBot). The right column comes from openbot.run’s public pages and GitHub repository, checked 2026-12-24; facts the site does not state are marked “Not published”. This page lists facts and sources only, with no pros or cons.',
      tableHead: ['Dimension', 'NanoSec', 'OpenBot (openbot.run)'],
      tableCaption: 'Right-column sources are all openbot.run public pages (checked 2026-12-24).',
      howTitle: 'How to read the table',
      how: [
        'Check the hard requirements first: isolation, permissions, audit, quotas.',
        'Then check whether form, license and price fit.',
        'Every cell has a source, or says “Not published”; no pros or cons.',
      ],
      nexSourcesTitle: 'NanoSec sources (nanosec 9dffdce)',
      botSourcesTitle: 'Comparison target sources (checked 2026-12-24)',
      botSourcesNote: 'The right column records openbot.run’s own public pages and repository only; no pros or cons.',
      backCompare: 'All comparisons',
      faqLink: 'FAQ',
    },
  },
};
