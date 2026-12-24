import { src, type Link } from './landing';

// 每条 FAQ 的出处链接，与 landingCopy[lang].faq.items 按下标一一对应。
export const faqLinks: Link[][] = [
  [src('README.md', 9, 10), src('README.md', 44, 46), src('README.md', 47, 49), src('README.md', 22, 22)],
  [src('README.md', 63, 66)],
  [src('README.md', 53, 54), src('docs/ARCHITECTURE.md', 649, 650)],
  [src('README.md', 44, 46)],
  [src('docs/DEPLOYMENT.md', 227, 232), src('nanoportal/web/src/i18n/locales/zh-CN.json', 958, 978)],
  [src('docs/MANAGEMENT_PORTAL_DESIGN.md', 693, 714)],
  [src('CHANGELOG.md', 7, 23), src('README.md', 24, 24)],
  [src('SECURITY.md', 8, 16), src('SECURITY.md', 28, 35)],
];

export const faqPage = {
  zh: {
    title: '常见问题：是什么、怎么装、数据在哪 | NanoSec',
    description:
      'NanoSec 常见问题：定位、安装前提、数据位置、支持的渠道、模型接入、角色权限、版本状态与漏洞报告。8 条问答，每条附主仓出处。',
    h1: '常见问题',
    lede: '关于 NanoSec 的 8 个问题：它是什么、需要什么才能装、数据放在哪、支持哪些渠道、怎么接模型、权限怎么分、有没有正式版、怎么报漏洞。每条附主仓出处。',
    sourcesTitle: '事实出处（主仓 9dffdce）',
    sourceNote: '主仓基线：develop @ 9dffdce（v0.5.0-rc13，2026-12-22）。',
    tenantNote: '「多租户」口径来自产品《定位一页纸》；主仓 README.md:9 写作 multi-user。',
    relatedTitle: '相关页面',
    related: [
      { href: '/channels/', zh: '六条渠道怎么接', en: 'How to connect the six channels' },
      { href: '/compare/', zh: '与其他选择对比', en: 'Compare with other choices' },
      { href: '/docs/quickstart/', zh: '快速开始', en: 'Quick start' },
      { href: '/deploy/', zh: '部署', en: 'Deploy' },
      { href: '/security/', zh: '安全', en: 'Security' },
      { href: '/changelog/', zh: '版本记录', en: 'Changelog' },
    ],
  },
  en: {
    title: 'FAQ: what it is, how to install, where data lives | NanoSec',
    description:
      'NanoSec FAQ: positioning, install requirements, where data lives, supported channels, model setup, roles, release status and vulnerability reporting. Eight answers, each with a repository source.',
    h1: 'Frequently asked questions',
    lede: 'Eight questions about NanoSec: what it is, what you need to install it, where data lives, which channels are supported, how to connect a model, how roles work, whether there is a stable release, and how to report a vulnerability. Each has a repository source.',
    sourcesTitle: 'Fact sources (nanosec 9dffdce)',
    sourceNote: 'Repository baseline: develop @ 9dffdce (v0.5.0-rc13, 2026-12-22).',
    tenantNote: '“Multi-tenant” follows the product positioning one-pager; README.md:9 in the repository says multi-user.',
    relatedTitle: 'Related pages',
    related: [
      { href: '/channels/', zh: '六条渠道怎么接', en: 'How to connect the six channels' },
      { href: '/compare/', zh: '与其他选择对比', en: 'Compare with other choices' },
      { href: '/docs/quickstart/', zh: '快速开始', en: 'Quick start' },
      { href: '/deploy/', zh: '部署', en: 'Deploy' },
      { href: '/security/', zh: '安全', en: 'Security' },
      { href: '/changelog/', zh: '版本记录', en: 'Changelog' },
    ],
  },
};
