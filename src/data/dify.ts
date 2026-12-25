import { openbotRows, type CompareRow } from './compare';
import type { Link } from './landing';

export const DIFY_URL = 'https://dify.ai/';
export const DIFY_PRICING = 'https://dify.ai/pricing';
export const DIFY_REPO = 'https://github.com/langgenius/dify';
export const DIFY_README = 'https://github.com/langgenius/dify/blob/main/README.md';
export const DIFY_LICENSE = 'https://github.com/langgenius/dify/blob/main/LICENSE';
export const DIFY_RELEASES = 'https://github.com/langgenius/dify/releases';
export const DIFY_WECOM_PLUGIN = 'https://marketplace.dify.ai/plugins/langgenius/wecom-bot';
export const DIFY_CHECKED = '2026-12-25';

const link = (href: string, label: string, labelEn?: string): Link => ({ href, label, labelEn });
const SITE = link(DIFY_URL, 'dify.ai');
const PRICING = link(DIFY_PRICING, 'dify.ai/pricing');
const README = link(DIFY_README, 'Dify 官方说明', 'Dify README');
const LICENSE = link(DIFY_LICENSE, 'Dify 许可条款', 'Dify license');
const RELEASES = link(DIFY_RELEASES, 'Releases');
const REPO = link(DIFY_REPO, 'github.com/langgenius/dify');
const MARKETPLACE_WECOM = link(DIFY_WECOM_PLUGIN, 'marketplace.dify.ai/plugins/langgenius/wecom-bot');

// 与 /compare/openbot/ 共用同一模板：维度与 NanoSec 一列直接取 openbotRows，
// 保证两页维度、顺序与 NanoSec 列完全一致（B-66：14 个维度）。
const difyRow = (dimZh: string, bot: { zh: string; en: string; links?: Link[] }): CompareRow => {
  const base = openbotRows.find((r) => r.dim.zh === dimZh);
  if (!base) throw new Error(`difyRow: 未知维度 ${dimZh}`);
  const links = bot.links ?? [];
  return {
    dim: base.dim,
    nex: base.nex,
    bot: links.length > 0
      ? { text: { zh: bot.zh, en: bot.en }, links }
      : { text: { zh: bot.zh, en: bot.en }, links: [], siteUrl: DIFY_URL, siteLabel: 'dify.ai' },
  };
};

export const difyRows: CompareRow[] = [
  difyRow('形态', {
    zh: '三个版本：Dify Cloud（官网「Ready to use」）、Dify Enterprise（自托管或跑在你的 VPC）、Dify Community Edition（开源、自托管）；官网定位「AI agent management platform」',
    en: 'Three editions: Dify Cloud (the site’s “Ready to use”), Dify Enterprise (self-host or run in your VPC) and Dify Community Edition (open source, self-hosted); the site calls it an “AI agent management platform”',
    links: [PRICING, SITE],
  }),
  difyRow('隔离', { zh: '未公开', en: 'Not published' }),
  difyRow('渠道 / 入口', {
    zh: '发布为 web app、embed 与 API；企业微信有官方插件 WeCom Bot（把企业微信回调接入 Dify，marketplace.dify.ai，2026-12-25 查）；飞书 / 微信客服渠道集成未在官网与仓库列出（未公开）',
    en: 'Published as a web app, embed and API; WeCom has an official plugin, WeCom Bot (receives WeCom callbacks into Dify, marketplace.dify.ai, checked 2026-12-25); Feishu / WeChat customer-service channel integrations are not listed on the site or repository (not published)',
    links: [README, MARKETPLACE_WECOM],
  }),
  difyRow('团队协作', {
    zh: 'Workflows 含 schedule / webhook 触发与人工审阅步骤（README 原文 pause for a teammate to review the draft）；Agents 带 skills、MCP、命令与文件沙箱；Dify Cloud Sandbox 限 1 名团队成员',
    en: 'Workflows with schedule / webhook triggers and a human review step (README: pause for a teammate to review the draft); Agents with skills, MCP, command and file sandbox; Dify Cloud Sandbox allows 1 team member',
    links: [README, PRICING],
  }),
  difyRow('权限', {
    zh: 'Dify Enterprise 官网列 SSO / SAML、RBAC；其他版本的角色与权限细节未公开',
    en: 'Dify Enterprise lists SSO / SAML and RBAC; role and permission details for the other editions are not published',
    links: [SITE, PRICING],
  }),
  difyRow('审计', {
    zh: 'Dify Enterprise 官网列 audit logs；README 列 run logs 与 Opik / Langfuse / Arize Phoenix 追踪；两组日志的字段与保留期未公开',
    en: 'Dify Enterprise on the site lists audit logs; README lists run logs and Opik / Langfuse / Arize Phoenix tracing; the fields and retention of both logs are not published',
    links: [SITE, README],
  }),
  difyRow('配额', {
    zh: '每用户配额档位未公开；Dify Cloud Sandbox：500 app runs/月、200 AI credits（一次性）、至多 5 apps、日志留存至多 30 天、50 篇知识文档 / 50 MB',
    en: 'Per-user quota tiers are not published; Dify Cloud Sandbox: 500 app runs/month, 200 AI credits (one-off), up to 5 apps, logs retained for up to 30 days, 50 knowledge documents / 50 MB',
    links: [PRICING],
  }),
  difyRow('模型 / 服务商', {
    zh: 'Dify README 列「Compare models and prompts」；可在平台安装模型服务商（官网 Marketplace 或自定义）；具体支持列表未公开',
    en: 'Dify’s README lists “Compare models and prompts”; model providers are installed in the platform (Marketplace on the site, or your own); the specific provider list is not published',
    links: [README, SITE],
  }),
  difyRow('数据在哪', {
    zh: 'Community Edition 与 Enterprise 可自托管（Enterprise 可跑在你的 VPC）；Dify Cloud 的数据存放位置未公开',
    en: 'Community Edition and Enterprise can be self-hosted (Enterprise can run in your VPC); where Dify Cloud stores data is not published',
    links: [PRICING, README],
  }),
  difyRow('部署', {
    zh: 'Docker Compose（≥2 CPU 核心、4 GiB 内存、Docker Compose v2.35.0+、OpenSSL；cd docker && cp .env.example .env && openssl rand -hex 32，设 DIFY_AGENT_LOCAL_SANDBOX_AUTH_TOKEN）；另有 Cloud 与 Enterprise',
    en: 'Docker Compose (at least 2 CPU cores, 4 GiB RAM, Docker Compose v2.35.0+, OpenSSL; cd docker && cp .env.example .env && openssl rand -hex 32, set DIFY_AGENT_LOCAL_SANDBOX_AUTH_TOKEN); plus Cloud and Enterprise',
    links: [README, PRICING],
  }),
  difyRow('技术栈', { zh: '未公开（官网与 README 未列技术栈）', en: 'Not published (the site and README do not list a stack)', links: [REPO] }),
  difyRow('价格', {
    zh: 'Dify Cloud：Sandbox 标价 Free（500 app runs/月、200 AI credits 一次性、1 名成员、上限 5 个 apps、日志至多 30 天、50 篇知识文档 / 50 MB）；Professional $590 / workspace / 年；Team $1590 / workspace / 年；Enterprise 联系销售',
    en: 'Dify Cloud: Sandbox free (500 app runs/month, 200 one-off AI credits, 1 team member, up to 5 apps, logs retained up to 30 days, 50 knowledge documents / 50 MB); Professional $590 / workspace / year; Team $1590 / workspace / year; Enterprise contact sales',
    links: [PRICING],
  }),
  difyRow('许可', {
    zh: '「modified version of the Apache License 2.0, with the following additional conditions」：未经授权不得用 Dify 源码运营多租户环境（tenant = workspace）；不得移除前端 LOGO / 版权；其余按 Apache 2.0；© 2025 LangGenius, Inc.',
    en: '“modified version of the Apache License 2.0, with the following additional conditions”: running a multi-tenant environment (tenant = workspace) with Dify’s source needs authorization; the frontend LOGO / copyright may not be removed; otherwise Apache 2.0; © 2025 LangGenius, Inc.',
    links: [LICENSE],
  }),
  difyRow('版本', {
    zh: 'GitHub Releases 的当前 release 为 v1.21.0（2026-12-11 发布；2026-12-25 查）；官网 /pricing 无统一软件版本',
    en: 'Latest GitHub release v1.21.0 (published 2026-12-11; checked 2026-12-25); the site’s /pricing page lists no single software version',
    links: [RELEASES, PRICING],
  }),
];

export const difyTargetSources = [
  link(DIFY_URL, 'dify.ai'),
  link(DIFY_PRICING, 'dify.ai/pricing'),
  link(DIFY_REPO, 'github.com/langgenius/dify'),
  link(DIFY_README, 'Dify 官方说明（main）', 'Dify README (main)'),
  link(DIFY_LICENSE, 'Dify 许可条款（main）', 'Dify license (main)'),
  link(DIFY_RELEASES, 'Releases'),
  link(DIFY_WECOM_PLUGIN, 'WeCom Bot 插件（marketplace.dify.ai）'),
];

export const difyPage = {
  zh: {
    title: 'NanoSec 与 Dify：差在哪，怎么选 | NanoSec',
    description:
      '按 14 个维度逐项对照 NanoSec 与 Dify（dify.ai，LangGenius）。右列来自 dify.ai、官方插件市场与 GitHub 公开页，核查日期 2026-12-25；查不到写「未公开」。不写优劣评价。',
    h1: 'NanoSec 与 Dify：逐项对照',
    lede: '对照对象是 dify.ai 与 github.com/langgenius/dify（LangGenius 的 Dify）。右列来自 dify.ai 官网、定价页、官方插件市场（marketplace.dify.ai）与 GitHub 仓库，核查日期 2026-12-25；查不到就写「未公开」。本页只列事实与出处，不写优劣评价。',
    tableHead: ['维度', 'NanoSec', 'Dify（dify.ai）'] as [string, string, string],
    tableCaption: '右列出处均为 dify.ai 与 github.com/langgenius/dify 公开页（核查日期 2026-12-25）。',
    howTitle: '怎么用这张表',
    how: [
      '先看硬性条件：隔离、权限、审计、配额。',
      '再看形态、许可与价格是否匹配。',
      '每格附出处；查不到写「未公开」；不写优劣评价。',
    ],
    nexSourcesTitle: 'NanoSec 出处（主仓 9dffdce）',
    botSourcesTitle: '对照对象出处（核查日期 2026-12-25）',
    botSourcesNote: '右列只记录 dify.ai 官网、定价页与公开仓库；不写优劣评价。',
    backCompare: '所有对比',
    faqLink: '常见问题',
  },
  en: {
    title: 'NanoSec vs Dify: the differences | NanoSec',
    description:
      'A 14-dimension comparison of NanoSec and Dify (dify.ai, LangGenius). The right column comes from dify.ai, its official plugin marketplace and GitHub public pages, checked 2026-12-25; missing facts say “Not published”. No pros or cons.',
    h1: 'NanoSec vs Dify, item by item',
    lede: 'The comparison target is dify.ai and github.com/langgenius/dify (LangGenius’ Dify). The right column comes from the dify.ai site, pricing page, official plugin marketplace (marketplace.dify.ai) and GitHub repository, checked 2026-12-25; facts the site does not state are marked “Not published”. This page lists facts and sources only, with no pros or cons.',
    tableHead: ['Dimension', 'NanoSec', 'Dify (dify.ai)'] as [string, string, string],
    tableCaption: 'Right-column sources are all dify.ai and github.com/langgenius/dify public pages (checked 2026-12-25).',
    howTitle: 'How to read the table',
    how: [
      'Check the hard requirements first: isolation, permissions, audit, quotas.',
      'Then check whether form, license and price fit.',
      'Every cell has a source, or says “Not published”; no pros or cons.',
    ],
    nexSourcesTitle: 'NanoSec sources (nanosec 9dffdce)',
    botSourcesTitle: 'Comparison target sources (checked 2026-12-25)',
    botSourcesNote: 'The right column records dify.ai, its pricing page and public repository only; no pros or cons.',
    backCompare: 'All comparisons',
    faqLink: 'FAQ',
  },
};
