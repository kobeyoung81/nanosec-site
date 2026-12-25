// 结构化数据（JSON-LD）。只用站上已有的事实与可见文本，不写评分 / 评价。
// 站点默认语言是中文，静态 HTML 里的 JSON-LD 跟着默认中文走（?lang=en 是客户端切换）。

export const ORIGIN = 'https://nanosec.dev';

export interface Crumb {
  name: string;
  path: string;
}

export interface FaqItem {
  q: string;
  a: string;
}

const SITE_DESCRIPTION =
  'NanoSec 是自托管的多用户 AI 员工平台：每个账号一个隔离容器，账号下的多个智能体共用它；企微、飞书、微信客服、网页与 CLI 到同一个人、同一份历史。Go 编写，AGPL-3.0。';

/** 面包屑：首页 → 当前页；item 一律用绝对地址。 */
export function breadcrumbLd(crumbs: Crumb[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: crumbs.map((c, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: c.name,
      item: ORIGIN + c.path,
    })),
  };
}

/** 首页：SoftwareApplication + Organization + WebSite（不写 aggregateRating / review）。 */
export function homeLd() {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'SoftwareApplication',
      name: 'NanoSec',
      url: `${ORIGIN}/`,
      description: SITE_DESCRIPTION,
      softwareVersion: 'v0.5.0-rc13',
      applicationCategory: 'DeveloperApplication',
      operatingSystem: 'Docker, Docker Swarm, Kubernetes',
      license: 'https://github.com/kobeyoung81/nanosec/blob/9dffdce/LICENSE',
      codeRepository: 'https://github.com/kobeyoung81/nanosec',
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'NanoSec',
      url: `${ORIGIN}/`,
      logo: `${ORIGIN}/assets/logo-brand-mark-256x256.svg`,
      sameAs: ['https://github.com/kobeyoung81/nanosec'],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'NanoSec',
      url: `${ORIGIN}/`,
      inLanguage: 'zh-CN',
      description: SITE_DESCRIPTION,
    },
  ];
}

/** FAQPage：问答必须来自页面渲染的同一份数据（不要手写第二份）。 */
export function faqPageLd(items: FaqItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    url: `${ORIGIN}/faq/`,
    inLanguage: 'zh-CN',
    mainEntity: items.map((it) => ({
      '@type': 'Question',
      name: it.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: it.a,
      },
    })),
  };
}
