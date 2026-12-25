import { srcUrl, sourceLabel } from '../lib/sources';

export type Lang = 'zh' | 'en';

export interface Link {
  href: string;
  label: string;
  labelEn?: string;
}

export const src = (path: string, start?: number, end?: number): Link => {
  const name = sourceLabel(path);
  return { href: srcUrl(path, start, end), label: name.zh, labelEn: name.en };
};

export const labelOf = (l: Link, lang: string): string =>
  lang === 'en' && l.labelEn ? l.labelEn : l.label;

export const navItems: { href: string; zh: string; en: string }[] = [
  { href: '#product', zh: '产品', en: 'Product' },
  { href: '#orchestration', zh: '编排', en: 'Orchestration' },
  { href: '/channels/', zh: '渠道', en: 'Channels' },
  { href: '/guides/', zh: '指南', en: 'Guides' },
  { href: '#deploy', zh: '部署', en: 'Deploy' },
  { href: '/compare/', zh: '对比', en: 'Compare' },
  { href: '/faq/', zh: 'FAQ', en: 'FAQ' },
  { href: '/docs/quickstart/', zh: '文档', en: 'Docs' },
  { href: '/changelog/', zh: '版本记录', en: 'Changelog' },
];

export const services = [
  'nanoadmin',
  'nanoagent',
  'nanoartifacts',
  'nanoauth',
  'nanobus',
  'nanobusiness',
  'nanogateway',
  'nanoportal',
  'nanoprovisioner',
  'nanoworkspace',
];

export const capabilityLinks = {
  container: [
    src('README.md', 47, 48),
    src('docs/ARCHITECTURE.md', 742, 744),
    src('docs/ARCHITECTURE.md', 733, 734),
  ],
  channels: [src('README.md', 44, 46)],
  audit: [
    src('docs/MANAGEMENT_PORTAL_DESIGN.md', 693, 705),
    src('docs/ARCHITECTURE.md', 797, 799),
    src('docs/ARCHITECTURE.md', 649, 650),
    src('docs/ARCHITECTURE.md', 733, 734),
    src('docs/ARCHITECTURE.md', 812, 814),
    src('nanoartifacts/internal/config/config.go', 20, 20),
    src('nanoartifacts/internal/config/config.go', 40, 40),
  ],
};

export const overviewLinks = [
  [
    src('nanobusiness/README.md', 3, 5),
    src('nanobusiness/internal/spec/schema.json', 63, 84),
    src('nanobusiness/internal/spec/schema.json', 236, 243),
    src('nanobusiness/internal/service/runtime.go', 2269, 2276),
    src('docs/ARCHITECTURE.md', 1165, 1168),
  ],
  [
    src('nanobusiness/internal/store/doc.go', 30, 55),
    src('nanobusiness/README.md', 16, 18),
    src('docs/ARCHITECTURE.md', 1207, 1208),
  ],
  [
    src('docs/ARCHITECTURE.md', 1175, 1186),
    src('docs/ARCHITECTURE.md', 1171, 1173),
    src('docs/ARCHITECTURE.md', 797, 799),
  ],
  [src('nanobusiness/README.md', 1, 18)],
];

export const actLinks = [
  [src('docs/ARCHITECTURE.md', 1180, 1186), src('nanobusiness/README.md', 16, 18)],
  [
    src('nanobusiness/README.md', 3, 5),
    src('nanobusiness/internal/store/doc.go', 50, 52),
    src('nanobusiness/internal/spec/schema.json', 63, 84),
    src('nanobusiness/internal/spec/schema.json', 236, 243),
    src('nanobusiness/internal/service/runtime.go', 2269, 2276),
    src('nanobusiness/internal/service/runtime.go', 2294, 2306),
    src('nanobusiness/internal/service/runtime.go', 1545, 1575),
    src('docs/ARCHITECTURE.md', 1175, 1178),
    src('docs/ARCHITECTURE.md', 1205, 1208),
  ],
  [
    src('docs/ARCHITECTURE.md', 1171, 1173),
    src('docs/ARCHITECTURE.md', 1205, 1209),
    src('docs/ARCHITECTURE.md', 797, 799),
    src('nanobusiness/README.md', 3, 5),
  ],
];

export const shotLinks = [src('README.md', 28, 37), src('README.md', 106, 112)];

export const deployLinks = [
  src('README.md', 63, 73),
  src('README.md', 79, 86),
  src('docs/DEPLOYMENT.md', 139, 166),
  src('docs/DEPLOYMENT.md', 175, 181),
  src('docs/DEPLOYMENT.md', 195, 208),
  src('.env.example', 7, 26),
];

export const compareLinks = [
  src('README.md', 44, 49),
  src('README.md', 22, 22),
  src('docs/DEPLOYMENT.md', 22, 27),
  src('docs/ARCHITECTURE.md', 733, 744),
  src('docs/ARCHITECTURE.md', 797, 799),
  src('docs/MANAGEMENT_PORTAL_DESIGN.md', 693, 705),
  src('nanobusiness/README.md', 3, 5),
];

export const securityLinks = [
  src('README.md', 57, 61),
  src('docs/ARCHITECTURE.md', 649, 650),
  src('docs/ARCHITECTURE.md', 738, 740),
  src('docs/ARCHITECTURE.md', 797, 799),
  src('docs/ARCHITECTURE.md', 733, 734),
  src('docs/MANAGEMENT_PORTAL_DESIGN.md', 693, 714),
  src('SECURITY.md', 8, 16),
  src('SECURITY.md', 28, 35),
];

export const evidenceGroups = [
  {
    zh: '服务与口径',
    en: 'Services and baseline',
    items: [
      ...services.map((s) => src(`${s}/Dockerfile`)),
      src('README.md', 9, 10),
      src('README.md', 57, 59),
      src('README.md', 22, 22),
      src('nanobusiness/README.md', 7, 8),
    ],
  },
  {
    zh: '渠道、容器与会话',
    en: 'Channels, containers and sessions',
    items: [
      src('README.md', 44, 48),
      src('README.md', 53, 54),
      src('docs/ARCHITECTURE.md', 649, 650),
      src('docs/ARCHITECTURE.md', 733, 734),
      src('docs/ARCHITECTURE.md', 738, 740),
      src('docs/ARCHITECTURE.md', 742, 744),
      src('docs/ARCHITECTURE.md', 797, 799),
      src('docs/ARCHITECTURE.md', 812, 814),
    ],
  },
  {
    zh: '编排（业务单元）',
    en: 'Orchestration (business units)',
    items: [
      src('nanobusiness/README.md', 3, 5),
      src('nanobusiness/README.md', 16, 18),
      src('nanobusiness/internal/store/doc.go', 30, 55),
      src('nanobusiness/internal/spec/schema.json', 63, 84),
      src('nanobusiness/internal/spec/schema.json', 236, 243),
      src('nanobusiness/internal/service/runtime.go', 2269, 2276),
      src('nanobusiness/internal/service/runtime.go', 2294, 2306),
      src('nanobusiness/internal/service/runtime.go', 1545, 1575),
      src('docs/ARCHITECTURE.md', 1144, 1210),
    ],
  },
  {
    zh: '部署',
    en: 'Deploy',
    items: [
      src('README.md', 63, 73),
      src('README.md', 79, 86),
      src('docs/DEPLOYMENT.md', 139, 166),
      src('docs/DEPLOYMENT.md', 175, 181),
      src('docs/DEPLOYMENT.md', 195, 208),
      src('.env.example', 7, 26),
    ],
  },
  {
    zh: '安全与治理',
    en: 'Security and governance',
    items: [
      src('docs/MANAGEMENT_PORTAL_DESIGN.md', 693, 714),
      src('SECURITY.md', 8, 16),
      src('SECURITY.md', 28, 35),
      src('README.md', 57, 61),
    ],
  },
  {
    zh: '版本与截图',
    en: 'Releases and screenshots',
    items: [
      src('CHANGELOG.md', 7, 23),
      src('README.md', 24, 24),
      src('README.md', 28, 37),
      src('README.md', 106, 112),
    ],
  },
];

export const landingCopy: Record<Lang, any> = {
  zh: {
    skip: '跳到正文',
    brandHome: 'NanoSec 首页',
    navLabel: '站点导航',
    menu: '菜单',
    langLabel: '语言',
    hero: {
      eyebrow: '自托管 · 多租户 · AGPL-3.0',
      title: '把 AI 团队，装进你自己的机房。',
      lede: '每位成员一个隔离容器，六条渠道进同一支团队；业务单元、工作流、人工门与审计都在平台里。',
      primary: '看它怎么干活',
      secondary: '照着装起来',
      github: 'GitHub 源码',
      statusTag: '当前',
      statusNote: '预发布',
      statusRelease: '尚无正式发布，见',
      statusLink: '版本记录',
      figureAlt: 'NanoSec 工作台：左侧智能体与频道，中间会话与输入区，浅色主题，演示数据',
      figureCaption: '中文工作台（浅色主题，演示数据）：左侧智能体，中间会话与输入区。',
      titleLead: '把 AI 团队，',
      titleMid: '装进你自己的',
      titleEm: '机房',
      titleTail: '。',
      pill: 'v0.5.0-rc13 · 自托管 · 多租户 · AGPL-3.0',
      ver: '10 个服务 · MongoDB · 对外端口 14403 · Docker / Swarm / Kubernetes',
      scene: {
        hd: '企业微信 · 业务单元「nanosec」',
        tag: 'bu:prd_delivery',
        me: '把这一批交付做完。',
        roles: [
          { name: '需求分析', icon: 'requirements', c: '#155dfc', c2: '#3b82f6' },
          { name: '架构设计', icon: 'architecture', c: '#6d28d9', c2: '#8b5cf6' },
          { name: '编码实现', icon: 'code', c: '#0f766e', c2: '#14b8a6' },
          { name: '评审门', icon: 'gate', c: '#15803d', c2: '#22c55e' },
        ],
        reply: '收到。已拆成 9 个任务：需求分析 → 设计 → 实现 → 评审 → 部署 → 验收。到人工门时会停下来等你拍板。',
        replyMeta: '09:41 · 任务经总线派给 product / architect / developer',
        done: '验收通过，9/9 完成。记录与资产修订已入库，可随时回看。',
        doneMeta: '10:36 · approved · 你在 10:31 拍的板',
      },
    },
    stats: [
      { b: '1 人 = 1 容器', span: '独立文件系统、配额与工具；free 512 MB / pro 2 GB / ultra 4 GB' },
      { b: '6 条渠道', span: '企微 · 飞书 · 微信客服 · 网页 · CLI · 小程序，同一份历史' },
      { b: '5 个角色', span: 'admin · support · operator · auditor · user，审计日志可追溯' },
      { b: '9 / 9 任务', span: '2026-12-22 一批交付在 nanosec 业务单元上完整跑过' },
    ],
    workflow: {
      kicker: '01',
      title: '从一句话，到一次交付',
      sub: '一个业务单元 = 角色 + 资产 + 流程 + 门。被打回的任务带着意见重跑，直到走到人工门。下面的流程图和右侧日志会循环演示一次完整流转。',
      hdLeft: 'prd_delivery · nanosec 业务单元',
      hdRight: 'running · 9 tasks',
      rows: [
        [
          { name: '需求分析', role: 'product' },
          { name: '设计', role: 'architect' },
          { name: '实现', role: 'developer' },
        ],
        [
          { name: '代码评审', role: 'code-reviewer' },
          { name: '人工门', role: 'approved / revise / rejected', gate: true },
          { name: '部署 · 验收', role: 'sre · qa' },
        ],
      ],
      loop: 'revise / rejected → 带着意见打回，重跑该任务',
      legend: ['智能体岗位（按 *.bu.json 定义流转）', '人工门（停下等人拍板）'],
      logTitle: '运行记录 · 实时',
      log: [
        [{ c: 'd', s: '09:41' }, { c: 'b', s: ' [企微 ▸ nanosec]' }, { s: ' 把这一批交付做完。' }],
        [{ c: 'd', s: '09:41' }, { c: 'k', s: ' bus' }, { s: ' dispatch → product-237308c3 · ' }, { c: 'k', s: 'task_ack' }, { s: ' ok' }],
        [{ c: 'd', s: '09:52' }, { c: 'k', s: ' task_submit' }, { s: ' done → design · architect-83540114' }],
        [{ c: 'd', s: '10:07' }, { c: 'k', s: ' task_submit' }, { s: ' done · 39 tests → implementation' }],
        [{ c: 'd', s: '10:20' }, { s: ' code-reviewer → ' }, { c: 'k', s: 'approved' }, { s: ' → deploy_to_dev' }],
        [{ c: 'd', s: '10:31' }, { s: ' human gate · u:00254a6f → ' }, { c: 'k', s: 'approved' }],
        [{ c: 'd', s: '10:36' }, { s: ' 9/9 tasks done · admin_audit_log +12' }],
      ],
    },
    overview: {
      title: '编排总览',
      lede: '一个业务单元描述「谁做什么、交付什么、谁拍板」。平台由十个服务组成，共享一个 MongoDB。',
      services: '十个服务（各有 Dockerfile）：',
      cards: [
        {
          title: '业务单元 = 角色 + 资产 + 流程 + 门',
          body: '一个 *.bu.json 描述参数、角色、资产与流程；角色分 agent 与 human 两种，人工门用 human 角色与 review 任务表达（结论 approved / revise / rejected）。',
        },
        {
          title: '工作流：approved / revise / rejected 与打回环',
          body: '任务结果可报 done、approved、revise、rejected 等；被打回的任务带着意见重跑，流程按定义推进，直到走到结束节点。',
        },
        {
          title: '团队编排：多智能体岗位、人工门、资产交接、审计',
          body: 'agent 岗位派给绑定的智能体，human 岗位让人停下拍板；交付按资产修订与 locator 交接，管理动作写入 admin_audit_log。',
        },
        {
          title: '自举实证：NanoSec 自己的研发跑在 nanosec 业务单元上',
          body: '多批交付已完整跑过；2026-12-22 的一批 9/9 个任务完成。数字来自业务单元运行记录，不是仓库文件。',
        },
      ],
      recordNote: '出处：业务单元运行记录（NanoSec 业务单元，2026-12-22，已完成运行 9/9 任务）；平台代码见《业务单元说明》。',
    },
    acts: {
      title: '看它怎么干活：派活 → 编排 → 落地',
      lede: '三幕都落在当前平台已有的能力上。打开每一幕看发生了什么；关掉 JavaScript 时，三幕按 details 纵向展开。',
      tabs: ['① 派活', '② 编排', '③ 落地'],
      panels: [
        {
          body: '你在渠道里对一个业务单元说一句话（例如在企微里说「把这一批交付做完」）。平台把就绪任务以一条 inbound 消息派给绑定的智能体（channel=bu，session_id = bu:<workflow>:<task>），智能体通过 MCP 领任务。',
          bullets: [
            '渠道消息进入平台，到同一个人、同一份历史。',
            '任务派发走总线，智能体用 mcp__bu__* 领取。',
          ],
        },
        {
          body: '业务单元把任务分给各角色：agent 岗位交回资产修订，human 岗位让流程停在人工门等你批准或打回；打回就是 revise，重跑留在事件账本里。',
          bullets: [
            '角色分 agent 与 human 两种，绑定后才能发布。',
            '任务结果有 approved / revise / rejected，打回带意见重跑。',
            '人工门：human 岗位 + review 任务，结论 approved / revise / rejected。',
          ],
        },
        {
          body: '交付按资产修订与 locator 记录，验收结论落在评审任务上；验收、变更记录、审计流水都能回溯：事件账本记流程，admin_audit_log 记管理动作。',
          bullets: [
            '验收：评审任务给出结论，引擎只记录不代判。',
            '变更记录：资产修订带 locator（inline / uri / repo / artifact）。',
            '审计流水：事件账本 + admin_audit_log，打回与重跑留痕。',
          ],
        },
      ],
    },
    capabilities: {
      kicker: '02',
      title: '三条能力',
      cards: [
        {
          title: '一容器一人',
          icon: 'container',
          kv: ['Docker', 'Swarm', 'Kubernetes', '512 MB – 4 GB'],
          number: '1',
          unit: '人 = 1 个容器',
          note: '三档配额：free 512 MB / 1 CPU · pro 2048 MB / 2 CPU · ultra 4096 MB / 4 CPU',
          body: '每个账号的智能体在独立容器里运行，带自己的文件系统、配额与工具，可重启、销毁、重建；容器跑在 Docker、Swarm 或 Kubernetes 上。',
          evidence: '看证据',
        },
        {
          title: '渠道原生',
          icon: 'channel',
          kv: ['企业微信', '飞书', '微信客服', '网页', 'CLI', '小程序'],
          number: '6',
          unit: '条渠道到同一个人',
          note: '企微 · 飞书 · 微信客服 · 网页对话 · CLI · 微信小程序',
          body: '六条渠道到同一个人、同一份历史：换渠道不用换智能体，也不用重述上下文。',
          evidence: '看证据',
        },
        {
          title: '可审计',
          icon: 'audit',
          kv: ['admin', 'support', 'operator', 'auditor', 'user'],
          number: '5',
          unit: '个角色 + 审计日志',
          note: 'admin · support(Operations) · operator(DevOps) · auditor · user',
          body: '五角色权限、管理动作写入 admin_audit_log、会话权威副本是容器内 JSONL、容器按档位限配额，存储按用户设上限（按内容去重计）；交付按资产修订与 locator（inline / uri / repo / artifact）记录。',
          evidence: '看证据',
        },
      ],
    },
    shots: {
      title: '真实界面',
      lede: '工作台、作品库、管理台三张截图，演示数据；按原始分辨率显示，宽度不超过 560px。',
      note: '工作台截图界面内显示的拍摄时间为 2026-11-21。',
      barHost: '你的主机:14403',
      headTitle: '真实界面，一眼看懂',
      tabs: ['工作台', '作品库', '管理台'],
      captions: [
        '工作台（浅色主题，演示数据）：左侧智能体，中间会话与输入区。',
        '作品库（演示数据）：左侧空间与文件夹，右侧渲染的文档。',
        '管理台总览（演示数据）：平台健康、用户、容器与告警。',
      ],
      alts: [
        'NanoSec 工作台：左侧智能体与频道，中间会话与输入区，浅色主题，演示数据',
        'NanoSec 作品库：左侧空间与文件夹，右侧渲染的文档，演示数据',
        'NanoSec 管理台总览：平台健康、用户、容器与告警，演示数据',
      ],
    },
    channels: {
      title: '六条渠道',
      lede: '六条渠道进同一个人、同一份历史。',
      more: '每条渠道怎么接、能干什么、限制',
      moreHref: '/channels/',
      guide: '指南：在企业微信里接入 NanoSec',
      guideHref: '/guides/wecom/',
      items: [
        { name: '网页对话', icon: 'web', note: '控制台里的对话入口' },
        { name: '企业微信', icon: 'wechat', note: '企业微信渠道' },
        { name: '飞书', icon: 'feishu', note: '飞书渠道' },
        { name: '微信客服', icon: 'wechat', note: '微信客服渠道' },
        { name: 'CLI', icon: 'cli', note: '命令行渠道' },
        { name: '微信小程序', icon: 'miniapp', note: '微信小程序入口' },
      ],
    },
    deploy: {
      kicker: '04',
      title: '三条命令，装进机房',
      formsList: [
        { name: '单机 Compose', desc: '一条命令起 9 个常驻服务（另有 2 个一次性初始化容器），适合试用与小团队' },
        { name: 'Docker Swarm', desc: '多节点、容器可迁移，适合一个机房内几台机器' },
        { name: 'Kubernetes', desc: '按档位限配额，接入现有运维体系' },
      ],
      lede: '前提：Docker 与 Compose v2，以及一个可连的 MongoDB 7+（单节点副本集即可）；栈不自带数据库容器。',
      steps: [
        { title: '克隆仓库并进入目录', code: 'git clone https://github.com/kobeyoung81/nanosec.git && cd nanosec' },
        {
          title: '复制环境变量文件并填三个必填键',
          code: 'cp .env.example .env',
          note: '填 NANOSEC_BUS_DATABASE_URI、NANOSEC_BUS_INTERNAL_TOKEN（openssl rand -hex 24）、NANOARTIFACTS_SESSION_SECRET（openssl rand -hex 32）。',
        },
        { title: '启动整个栈', code: 'docker compose up -d' },
      ],
      copy: '复制',
      copied: '已复制',
      copyFailed: '请手动复制',
      full: '完整步骤（9 步，含模型与首次对话）',
      fullHref: '/docs/quickstart/',
      forms: '三种部署形态',
      formsHref: '/deploy/',
      guide: '指南：升级、备份与回滚',
      guideHref: '/guides/upgrade-backup-rollback/',
      portsSummary: '端口表：14403 对外，其余只映射到 127.0.0.1',
      portsHead: ['端口', '服务', '监听'],
      ports: [
        ['14403', '控制台（门户）', '唯一发布到回环之外的端口'],
        ['14400', 'bus', '127.0.0.1'],
        ['14401', 'auth', '127.0.0.1'],
        ['14402', 'gateway', '127.0.0.1'],
        ['14404', 'admin', '127.0.0.1'],
      ],
      moreSummary: '更多：初始化与智能体镜像',
      more: [
        '两个一次性初始化容器先运行：admin-init 写目录种子，bus-init 应用总线清单。',
        '智能体镜像不在 up 里：用 docker compose build nanosec 构建，由 nanoprovisioner 按用户拉起。',
        '首个注册账号成为管理员（auth.firstUserIsAdmin 种子为 true）；开放注册前可关掉该规则。',
      ],
    },
    compare: {
      kicker: '05',
      title: '什么时候选 NanoSec',
      lede: '按类别对照（SaaS 助手 / 单机开源 / NanoSec），不针对某一款产品。NanoSec 一列的事实都有主仓出处；另两列只描述类别。',
      head: ['', 'SaaS 助手', '单机开源', 'NanoSec'],
      rows: [
        ['运行在哪', '厂商云', '你的电脑', '你的机房或私有云'],
        ['多用户隔离', '取决于厂商', '通常单用户', '一人一容器（Docker / Swarm / Kubernetes）'],
        ['渠道', '取决于厂商', '取决于项目', '六条渠道到同一个人、同一份历史'],
        ['权限与审计', '取决于厂商', '通常没有', '五角色、admin_audit_log、逐会话 JSONL'],
        ['配额', '取决于厂商', '通常没有', '三档容器配额 + 存储配额（按内容去重计）'],
        ['编排', '取决于厂商', '通常没有', '业务单元：角色、资产、流程、人工门'],
        ['许可', '专有', '视项目而定', 'AGPL-3.0'],
      ],
      moreIndex: '对比页（索引）',
      moreIndexHref: '/compare/',
      moreOpenbot: '逐项对照：NanoSec 与 OpenBot',
      moreOpenbotHref: '/compare/openbot/',
      pickTitle: '什么时候选别人',
      pick: [
        '只服务一个人、不需要隔离、审计与配额 → 单机开源工具更轻。',
        '不想自己运维基础设施 → 选托管 SaaS。',
        '要拖拽式可视化编排 → 选可视化编排平台；NanoSec 的业务单元以 *.bu.json 定义文件为核心。',
      ],
    },
    security: {
      kicker: '03',
      title: '安全与治理',
      lede: 'NanoSec 跑在你的基础设施里；数据在你的 MongoDB 和容器卷里。这里只列要点，完整说明在安全页。',
      items: [
        {
          title: '边界',
          body: '唯一的外部依赖是你指向的模型 API；一个 MongoDB，每个模块只写自己的前缀；跨模块读写走带共享令牌的内部 HTTP。',
        },
        {
          title: '隔离',
          body: '每个账号的智能体在独立容器里运行，拿不到数据库 URI；会话的权威副本是容器内按会话 id 命名的 JSONL。',
        },
        {
          title: '权限',
          body: '五个角色；只有 admin 能授予或收回 admin；在岗管理员只剩一名时，不能被降级、冻结或删除。',
        },
        {
          title: '审计与配额',
          body: '管理动作写入 admin_audit_log；容器按档位限配额；存储按用户设上限，按内容去重后计入。',
        },
        {
          title: '报漏洞',
          body: '用 GitHub 私密漏洞报告（Security → Report a vulnerability）；3 个工作日确认、10 个工作日裁决、公开前请给 90 天。',
        },
      ],
      more: '完整安全页',
      moreHref: '/security/',
    },
    faq: {
      title: 'FAQ',
      more: '查看全部 8 条常见问题',
      moreHref: '/faq/',
      items: [
        {
          q: 'NanoSec 是什么？',
          a: '自托管的多租户 AI 员工平台：每个账号一个隔离容器，账号下的多个智能体共用这个容器；六条渠道到同一个人、同一份历史；Go 编写，一个仓库十个服务，AGPL-3.0。',
        },
        {
          q: '需要什么才能装？',
          a: 'Docker 与 Compose v2；一个可达的 MongoDB 7+（单节点副本集即可）；栈不自带数据库容器。',
        },
        {
          q: '数据放在哪？',
          a: '在你的 MongoDB 和容器卷里；会话的权威副本是容器内按会话 id 命名的 JSONL，门户里的会话是可重建的投影。',
        },
        {
          q: '支持哪些渠道？',
          a: '网页对话、企业微信、飞书、微信客服、CLI、微信小程序，六条渠道到同一个人、同一份历史。',
        },
        {
          q: '怎么接模型？',
          a: '在控制台「模型中心」添加服务商（openai / anthropic / google，Base URL 与 API 密钥），添加模型，再点「下发到内置类型」；全新安装的模型目录是空的。',
        },
        {
          q: '权限怎么分？',
          a: '五个角色：Admin（admin）、Operations（support）、DevOps（operator）、Audit（auditor）、Normal user（user）；只有 admin 能授予或收回 admin。',
        },
        {
          q: '现在有正式版吗？',
          a: '还没有。仓库里的 17 个 tag 全部是 -rc 预发布，GitHub Releases 为空；当前开发线是 v0.5.0-rc13。',
        },
        {
          q: '怎么报漏洞？',
          a: '用 GitHub 私密漏洞报告，不要在公开 issue、discussion 或 PR 里描述问题；3 个工作日确认、10 个工作日裁决、公开前请给 90 天。',
        },
      ],
    },
    evidence: {
      title: '事实出处（主仓 9dffdce）',
      lede: '主仓基线：develop @ 9dffdce（v0.5.0-rc13，2026-12-22）。每条宣称旁的链接指向该提交上的出处。',
      note: '自举实证里的 9/9 来自业务单元运行记录（NanoSec 业务单元，2026-12-22），不是仓库文件。',
      tenantNote: '「多租户」口径来自产品《定位一页纸》；仓库说明写作 multi-user。',
    },
    footer: {
      channels: '渠道',
      guides: '指南',
      compare: '对比',
      compareOpenbot: '对比 OpenBot',
      faq: 'FAQ',
      brand: '品牌资源',
      docs: '快速开始',
      deploy: '部署',
      security: '安全',
      changelog: '版本记录',
      github: 'GitHub 源码',
      baseline: '事实基线：主仓 9dffdce · v0.5.0-rc13 · 2026-12-22',
    },
  },
  en: {
    skip: 'Skip to content',
    brandHome: 'NanoSec home',
    navLabel: 'Site navigation',
    menu: 'Menu',
    langLabel: 'Language',
    hero: {
      eyebrow: 'Self-hosted · Multi-tenant · AGPL-3.0',
      title: 'Put an AI team inside your own machine room.',
      lede: 'Each member runs in its own isolated container, and six channels reach the same team; business units, workflows, human gates and audit live in the platform.',
      primary: 'See it at work',
      secondary: 'Install it step by step',
      github: 'Source on GitHub',
      statusTag: 'Current',
      statusNote: 'pre-release',
      statusRelease: 'No stable release yet — see',
      statusLink: 'Changelog',
      figureAlt: 'NanoSec workbench: agents and channels on the left, conversation and composer in the middle, light theme, demo data',
      figureCaption: 'Chinese workbench (light theme, demo data): agents on the left, conversation and composer in the middle.',
      titleLead: 'Put an AI team inside your own ',
      titleMid: '',
      titleEm: 'machine room',
      titleTail: '.',
      pill: 'v0.5.0-rc13 · Self-hosted · Multi-tenant · AGPL-3.0',
      ver: '10 services · MongoDB · port 14403 public · Docker / Swarm / Kubernetes',
      scene: {
        hd: 'WeCom · business unit “nanosec”',
        tag: 'bu:prd_delivery',
        me: 'Finish this delivery batch.',
        roles: [
          { name: 'Requirements', icon: 'requirements', c: '#155dfc', c2: '#3b82f6' },
          { name: 'Architecture', icon: 'architecture', c: '#6d28d9', c2: '#8b5cf6' },
          { name: 'Implementation', icon: 'code', c: '#0f766e', c2: '#14b8a6' },
          { name: 'Review gate', icon: 'gate', c: '#15803d', c2: '#22c55e' },
        ],
        reply: 'Got it. Split into 9 tasks: requirements → design → implementation → review → deploy → acceptance. It stops at the human gate for your call.',
        replyMeta: '09:41 · tasks dispatched over the bus to product / architect / developer',
        done: 'Accepted, 9/9 done. The record and asset revisions are saved and can be revisited.',
        doneMeta: '10:36 · approved · you signed off at 10:31',
      },
    },
    stats: [
      { b: '1 person = 1 container', span: 'Own filesystem, quotas and tools; free 512 MB / pro 2 GB / ultra 4 GB' },
      { b: '6 channels', span: 'WeCom · Feishu · WeChat customer service · Web · CLI · Mini Program, one history' },
      { b: '5 roles', span: 'admin · support · operator · auditor · user, with auditable admin actions' },
      { b: '9 / 9 tasks', span: 'A 2026-12-22 delivery batch completed on the nanosec business unit' },
    ],
    workflow: {
      kicker: '01',
      title: 'From one sentence to a finished delivery',
      sub: 'A business unit = roles + assets + flows + gates. A sent-back task reruns with the note and continues until it reaches the human gate. The flow chart and the log on the right loop through one full run.',
      hdLeft: 'prd_delivery · nanosec business unit',
      hdRight: 'running · 9 tasks',
      rows: [
        [
          { name: 'Requirements', role: 'product' },
          { name: 'Design', role: 'architect' },
          { name: 'Implementation', role: 'developer' },
        ],
        [
          { name: 'Code review', role: 'code-reviewer' },
          { name: 'Human gate', role: 'approved / revise / rejected', gate: true },
          { name: 'Deploy · acceptance', role: 'sre · qa' },
        ],
      ],
      loop: 'revise / rejected → send back with the note and rerun the task',
      legend: ['Agent seats (flow defined by *.bu.json)', 'Human gate (waits for a person to decide)'],
      logTitle: 'Run log · live',
      log: [
        [{ c: 'd', s: '09:41' }, { c: 'b', s: ' [WeCom ▸ nanosec]' }, { s: ' Finish this delivery batch.' }],
        [{ c: 'd', s: '09:41' }, { c: 'k', s: ' bus' }, { s: ' dispatch → product-237308c3 · ' }, { c: 'k', s: 'task_ack' }, { s: ' ok' }],
        [{ c: 'd', s: '09:52' }, { c: 'k', s: ' task_submit' }, { s: ' done → design · architect-83540114' }],
        [{ c: 'd', s: '10:07' }, { c: 'k', s: ' task_submit' }, { s: ' done · 39 tests → implementation' }],
        [{ c: 'd', s: '10:20' }, { s: ' code-reviewer → ' }, { c: 'k', s: 'approved' }, { s: ' → deploy_to_dev' }],
        [{ c: 'd', s: '10:31' }, { s: ' human gate · u:00254a6f → ' }, { c: 'k', s: 'approved' }],
        [{ c: 'd', s: '10:36' }, { s: ' 9/9 tasks done · admin_audit_log +12' }],
      ],
    },
    overview: {
      title: 'Orchestration at a glance',
      lede: 'A business unit describes who does what, what gets delivered, and who signs off. The platform is ten services sharing one MongoDB.',
      services: 'Ten services (each with a Dockerfile):',
      cards: [
        {
          title: 'Business unit = roles + assets + flows + gates',
          body: 'One *.bu.json describes parameters, roles, assets and flows; roles are agent or human, and human gates use human roles with review tasks (approved / revise / rejected).',
        },
        {
          title: 'Workflows: approved / revise / rejected, with a send-back loop',
          body: 'A task can report done, approved, revise, rejected and more; a sent-back task reruns with the note, and the flow advances by definition until it reaches the end node.',
        },
        {
          title: 'Team orchestration: agent seats, human gates, asset handoff, audit',
          body: 'Agent seats dispatch to bound agents; human seats stop for a person to decide. Deliveries hand off as asset revisions with a locator, and admin actions go to admin_audit_log.',
        },
        {
          title: 'Self-hosting proof: NanoSec runs its own development on the nanosec business unit',
          body: 'Several delivery batches have run to completion; the 2026-12-22 batch completed 9/9 tasks. The number comes from a business-unit run record, not a repository file.',
        },
      ],
      recordNote: 'Source: business-unit run record (nanosec business unit, 2026-12-22, completed run 9/9 tasks); the platform code is covered by the business units guide.',
    },
    acts: {
      title: 'See it at work: assign → orchestrate → land',
      lede: 'All three acts use capabilities the platform has today. Open each act to see what happens; with JavaScript off, the acts stack as details.',
      tabs: ['① Assign', '② Orchestrate', '③ Land'],
      panels: [
        {
          body: 'You tell a business unit what you need in a channel (for example in WeCom: “finish this batch”). The platform posts a ready task to the bound agent as one inbound message (channel=bu, session_id = bu:<workflow>:<task>); the agent claims it through MCP.',
          bullets: [
            'Channel messages enter the platform and reach the same person and history.',
            'Task dispatch goes over the bus; agents claim tasks with mcp__bu__*.',
          ],
        },
        {
          body: 'The unit hands tasks to its roles: agent seats return asset revisions, human seats stop the flow at a human gate until you approve or send back; a send-back is revise, and the rerun stays in the event ledger.',
          bullets: [
            'Roles are agent or human; a unit publishes only after every granted role is bound.',
            'Task outcomes include approved / revise / rejected; a send-back reruns with the note.',
            'Human gates: a human seat plus a review task, with approved / revise / rejected outcomes.',
          ],
        },
        {
          body: 'Deliveries are recorded as asset revisions with a locator, and the acceptance call lives in review tasks. Acceptance, change records and audit all trace back: the event ledger covers the flow, admin_audit_log covers admin actions.',
          bullets: [
            'Acceptance: review tasks decide; the engine records and does not judge.',
            'Change record: asset revisions carry a locator (inline / uri / repo / artifact).',
            'Audit trail: event ledger + admin_audit_log keep send-backs and reruns.',
          ],
        },
      ],
    },
    capabilities: {
      kicker: '02',
      title: 'Three capabilities',
      cards: [
        {
          title: 'One container per person',
          icon: 'container',
          kv: ['Docker', 'Swarm', 'Kubernetes', '512 MB – 4 GB'],
          number: '1',
          unit: 'person = 1 container',
          note: 'Three quota tiers: free 512 MB / 1 CPU · pro 2048 MB / 2 CPU · ultra 4096 MB / 4 CPU',
          body: 'Every account runs its agent in its own container with its own filesystem, quotas and tools; it can restart, be disposed and re-provisioned — on Docker, Swarm or Kubernetes.',
          evidence: 'See sources',
        },
        {
          title: 'Native channels',
          icon: 'channel',
          kv: ['WeCom', 'Feishu', 'WeChat CS', 'Web', 'CLI', 'Mini Program'],
          number: '6',
          unit: 'channels, one person',
          note: 'WeCom · Feishu · WeChat customer service · Web chat · CLI · WeChat Mini Program',
          body: 'Six channels reach the same person and the same history: switching channel does not switch agent or lose context.',
          evidence: 'See sources',
        },
        {
          title: 'Auditable',
          icon: 'audit',
          kv: ['admin', 'support', 'operator', 'auditor', 'user'],
          number: '5',
          unit: 'roles + audit log',
          note: 'admin · support (Operations) · operator (DevOps) · auditor · user',
          body: 'Five roles; admin actions land in admin_audit_log; the authoritative session copy is a JSONL file inside the container; containers have tiered quotas and storage has a per-user ceiling (deduplicated by content); deliveries are recorded as asset revisions with a locator (inline / uri / repo / artifact).',
          evidence: 'See sources',
        },
      ],
    },
    shots: {
      title: 'The real interface',
      lede: 'Workbench, work library and admin console screenshots with demo data; shown at native resolution and no wider than 560px.',
      note: 'The workbench screenshot shows 2026-11-21 inside the UI.',
      barHost: 'your-host:14403',
      headTitle: 'The real interface at a glance',
      tabs: ['Workbench', 'Work library', 'Admin console'],
      captions: [
        'Workbench (light theme, demo data): agents on the left, conversation and composer in the middle.',
        'Work library (demo data): spaces and folders on the left, the rendered document on the right.',
        'Admin console overview (demo data): platform health, users, containers and alerts.',
      ],
      alts: [
        'NanoSec workbench: agents and channels on the left, conversation and composer in the middle, light theme, demo data',
        'NanoSec work library: spaces and folders on the left, rendered document on the right, demo data',
        'NanoSec admin console overview: platform health, users, containers and alerts, demo data',
      ],
    },
    channels: {
      title: 'Six channels',
      lede: 'Six channels reach the same person and the same history.',
      more: 'How to connect each channel, what it does and its limits',
      moreHref: '/channels/',
      guide: 'Guide: connect NanoSec to WeCom',
      guideHref: '/guides/wecom/',
      items: [
        { name: 'Web chat', icon: 'web', note: 'Chat inside the console' },
        { name: 'WeCom', icon: 'wechat', note: 'WeCom channel' },
        { name: 'Feishu', icon: 'feishu', note: 'Feishu channel' },
        { name: 'WeChat customer service', icon: 'wechat', note: 'WeChat customer-service channel' },
        { name: 'CLI', icon: 'cli', note: 'Command-line channel' },
        { name: 'WeChat Mini Program', icon: 'miniapp', note: 'WeChat Mini Program entry' },
      ],
    },
    deploy: {
      kicker: '04',
      title: 'Three commands, into your own machine room',
      formsList: [
        { name: 'Single-node Compose', desc: 'Nine long-running services in one command (plus two one-shot init containers), for trials and small teams' },
        { name: 'Docker Swarm', desc: 'Multiple nodes with movable containers, for a few machines in one room' },
        { name: 'Kubernetes', desc: 'Tiered quotas, fitting your existing operations stack' },
      ],
      lede: 'Requirements: Docker with Compose v2, and a MongoDB 7+ you can reach (a single-node replica set is enough); the stack does not ship a database container.',
      steps: [
        { title: 'Clone the repository and enter it', code: 'git clone https://github.com/kobeyoung81/nanosec.git && cd nanosec' },
        {
          title: 'Copy the env file and fill three required keys',
          code: 'cp .env.example .env',
          note: 'Fill NANOSEC_BUS_DATABASE_URI, NANOSEC_BUS_INTERNAL_TOKEN (openssl rand -hex 24) and NANOARTIFACTS_SESSION_SECRET (openssl rand -hex 32).',
        },
        { title: 'Start the stack', code: 'docker compose up -d' },
      ],
      copy: 'Copy',
      copied: 'Copied',
      copyFailed: 'Copy manually',
      full: 'Full steps (9 steps, including models and the first conversation)',
      fullHref: '/docs/quickstart/',
      forms: 'Three deployment forms',
      formsHref: '/deploy/',
      guide: 'Guide: upgrade, backup and rollback',
      guideHref: '/guides/upgrade-backup-rollback/',
      portsSummary: 'Ports: 14403 is public; the rest bind to 127.0.0.1',
      portsHead: ['Port', 'Service', 'Listen'],
      ports: [
        ['14403', 'Console (portal)', 'The only port published beyond loopback'],
        ['14400', 'bus', '127.0.0.1'],
        ['14401', 'auth', '127.0.0.1'],
        ['14402', 'gateway', '127.0.0.1'],
        ['14404', 'admin', '127.0.0.1'],
      ],
      moreSummary: 'More: init containers and the agent image',
      more: [
        'Two one-shot init containers run first: admin-init seeds the catalogues, bus-init applies the bus manifests.',
        'The agent image is not started by up: build it with docker compose build nanosec; nanoprovisioner launches it per user.',
        'The first registered account becomes administrator (auth.firstUserIsAdmin is seeded true); turn the rule off before exposing registration.',
      ],
    },
    compare: {
      kicker: '05',
      title: 'When to choose NanoSec',
      lede: 'A category-level comparison (SaaS assistants / single-user open source / NanoSec), not about one specific product. Every claim in the NanoSec column links to the repository; the other two columns describe categories only.',
      head: ['', 'SaaS assistant', 'Single-user open source', 'NanoSec'],
      rows: [
        ['Where it runs', 'Vendor cloud', 'Your computer', 'Your machine room or private cloud'],
        ['Multi-user isolation', 'Depends on the vendor', 'Usually single-user', 'One container per person (Docker / Swarm / Kubernetes)'],
        ['Channels', 'Depends on the vendor', 'Depends on the project', 'Six channels, one person, one history'],
        ['Roles and audit', 'Depends on the vendor', 'Usually none', 'Five roles, admin_audit_log, per-session JSONL'],
        ['Quotas', 'Depends on the vendor', 'Usually none', 'Three container quota tiers + storage quota (deduplicated by content)'],
        ['Orchestration', 'Depends on the vendor', 'Usually none', 'Business units: roles, assets, flows, human gates'],
        ['License', 'Proprietary', 'Depends on the project', 'AGPL-3.0'],
      ],
      moreIndex: 'Compare (index)',
      moreIndexHref: '/compare/',
      moreOpenbot: 'Item by item: NanoSec vs OpenBot',
      moreOpenbotHref: '/compare/openbot/',
      pickTitle: 'When to pick something else',
      pick: [
        'Serving one person, with no need for isolation, audit or quotas → a single-user open-source tool is lighter.',
        'You do not want to run infrastructure yourself → pick a hosted SaaS.',
        'You want drag-and-drop visual orchestration → pick a visual orchestration platform; NanoSec business units centre on *.bu.json definition files.',
      ],
    },
    security: {
      kicker: '03',
      title: 'Security and governance',
      lede: 'NanoSec runs on your infrastructure; data lives in your MongoDB and container volumes. These are the highlights; the full page has the details.',
      items: [
        {
          title: 'Boundary',
          body: 'The only external dependency is the model API you point at; one MongoDB with one prefix per module; cross-module reads go over internal HTTP with a shared token.',
        },
        {
          title: 'Isolation',
          body: 'Every account agent runs in its own container and never receives the database URI; the authoritative session copy is a per-session JSONL file inside the container.',
        },
        {
          title: 'Roles',
          body: 'Five roles; only admin may grant or revoke admin; the last remaining administrator cannot be demoted, frozen or deleted.',
        },
        {
          title: 'Audit and quotas',
          body: 'Admin actions are written to admin_audit_log; containers have tiered quotas; storage has a per-user ceiling counted after content dedupe.',
        },
        {
          title: 'Report a vulnerability',
          body: 'Use GitHub private vulnerability reporting (Security → Report a vulnerability); acknowledged in 3 working days, decided in 10, and 90 days before publication.',
        },
      ],
      more: 'Full security page',
      moreHref: '/security/',
    },
    faq: {
      title: 'FAQ',
      more: 'All 8 questions',
      moreHref: '/faq/',
      items: [
        {
          q: 'What is NanoSec?',
          a: 'A self-hosted, multi-tenant AI staff platform: one isolated container per account, with several agents sharing it; six channels into the same person and the same history; written in Go, ten services in one repository, AGPL-3.0.',
        },
        {
          q: 'What do I need to install it?',
          a: 'Docker with Compose v2, and a MongoDB 7+ you can reach (a single-node replica set is enough); the stack does not ship a database container.',
        },
        {
          q: 'Where does my data live?',
          a: 'In your MongoDB and container volumes. The authoritative session copy is a per-session JSONL file inside the container; the console copy is a rebuildable projection.',
        },
        {
          q: 'Which channels are supported?',
          a: 'Web chat, WeCom, Feishu, WeChat customer service, CLI and WeChat Mini Program: six channels into the same person and the same history.',
        },
        {
          q: 'How do I connect a model?',
          a: 'In the console Model Center, add a provider (openai / anthropic / google, Base URL and API key), add a model, then click Apply to built-in types; a fresh installation starts with an empty model catalogue.',
        },
        {
          q: 'How do roles work?',
          a: 'Five roles: Admin (admin), Operations (support), DevOps (operator), Audit (auditor) and Normal user (user); only admin may grant or revoke admin.',
        },
        {
          q: 'Is there a stable release?',
          a: 'Not yet. All 17 tags in the repository are -rc pre-releases and GitHub Releases is empty; the current develop line is v0.5.0-rc13.',
        },
        {
          q: 'How do I report a vulnerability?',
          a: 'Use GitHub private vulnerability reporting; do not describe it in a public issue, discussion or pull request. Acknowledged in 3 working days, decided in 10, and 90 days before publication.',
        },
      ],
    },
    evidence: {
      title: 'Fact sources (nanosec 9dffdce)',
      lede: 'Repository baseline: develop @ 9dffdce (v0.5.0-rc13, 2026-12-22). Links next to each claim point to the source at that commit.',
      note: 'The 9/9 in the self-hosting proof comes from a business-unit run record (nanosec business unit, 2026-12-22), not a repository file.',
      tenantNote: '“Multi-tenant” follows the product positioning one-pager; the repository guide says multi-user.',
    },
    footer: {
      channels: 'Channels',
      guides: 'Guides',
      compare: 'Compare',
      compareOpenbot: 'Compare OpenBot',
      faq: 'FAQ',
      brand: 'Brand assets',
      docs: 'Quick start',
      deploy: 'Deploy',
      security: 'Security',
      changelog: 'Changelog',
      github: 'Source on GitHub',
      baseline: 'Baseline: nanosec 9dffdce · v0.5.0-rc13 · 2026-12-22',
    },
  },
};
