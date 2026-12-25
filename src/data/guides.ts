import { src, type Link } from './landing';

export interface Bi {
  zh: string;
  en: string;
}

export interface GuidePoint {
  text: Bi;
  links: Link[];
}

export interface GuideCode {
  code: string;
  note?: Bi;
}

export interface GuideSection {
  id: string;
  title: Bi;
  intro?: Bi;
  points: GuidePoint[];
  codes?: GuideCode[];
}

export interface Guide {
  id: string;
  href: string;
  title: Bi;
  summary: Bi;
  metaTitle: Bi;
  description: Bi;
  lede: Bi;
  sections: GuideSection[];
}

export const guides: Guide[] = [
  {
    id: 'wecom',
    href: '/guides/wecom/',
    title: { zh: '在企业微信里接入 NanoSec', en: 'Connect NanoSec to WeCom' },
    summary: {
      zh: '前提、channels.wecom.* 七个键与默认值、控制台或命令行改法、重启网关与验证。',
      en: 'Prerequisites, the seven channels.wecom.* keys with defaults, console or CLI edits, restarting the gateway and verifying.',
    },
    metaTitle: { zh: '在企业微信里接入 NanoSec | NanoSec 指南', en: 'Connect NanoSec to WeCom | NanoSec guides' },
    description: {
      zh: '把企业微信接入 NanoSec 的操作指南：前提、gateway 的 channels.wecom.* 七个配置键与默认值、控制台或命令行改法、重启网关与验证。每条附主仓出处。',
      en: 'How to connect WeCom (Enterprise WeChat) to NanoSec: prerequisites, the seven gateway channels.wecom.* keys and their defaults, console or CLI edits, restarting the gateway and verifying. Every claim has a repository source.',
    },
    lede: {
      zh: '企业微信是网关的适配器之一，走 HTTP callback。本页列出要填的 channels.wecom.* 键、在哪里改、改完怎么生效；每条都能在主仓 9dffdce 找到出处。',
      en: 'WeCom is one of the gateway adapters and receives over an HTTP callback. This page lists the channels.wecom.* keys to fill, where to edit them and how a change takes effect; every claim links to the repository at 9dffdce.',
    },
    sections: [
      {
        id: 'before',
        title: { zh: '前提', en: 'Prerequisites' },
        points: [
          {
            text: {
              zh: '需要企业微信企业账号与回调服务（企业注册 + 回调服务器）。',
              en: 'You need a WeCom enterprise account and a callback server (enterprise registration plus a callback endpoint).',
            },
            links: [src('docs/PRD.md', 337, 342)],
          },
          {
            text: {
              zh: '回调监听默认在容器内 :8081（channels.wecom.callbackAddr 的默认值），HTTP 路径是 /callback；主仓 compose 对网关只发布 127.0.0.1:14402:8080，没有发布 8081。要让企业微信的回调到达网关，需要你自己加端口映射、反向代理或集群 Service 暴露该地址（主仓没有现成配置）。',
              en: 'The callback listener defaults to :8081 inside the container (the channels.wecom.callbackAddr default) and serves the HTTP path /callback; the repository compose file only publishes 127.0.0.1:14402:8080 for the gateway, not 8081. For WeCom callbacks to reach the gateway you must publish that address yourself with a port mapping, a reverse proxy or a cluster Service (the repository ships no ready-made configuration).',
            },
            links: [
              src('nanogateway/internal/config/loader.go', 15, 15),
              src('nanogateway/internal/config/loader.go', 94, 97),
              src('nanogateway/internal/channel/wecom/adapter.go', 87, 87),
              src('docker-compose.yml', 316, 316),
            ],
          },
          {
            text: {
              zh: '企业微信适配器走 HTTP callback（仓库内置 go-workwx）。网关共五个适配器：网页对话、企业微信、飞书、微信客服、CLI。',
              en: 'The WeCom adapter receives over an HTTP callback (go-workwx is vendored in). The gateway ships five adapters: web chat, WeCom, Feishu, WeChat customer service and CLI.',
            },
            links: [src('docs/ARCHITECTURE.md', 439, 442), src('nanogateway/README.md', 11, 12)],
          },
          {
            text: {
              zh: '渠道密钥不是环境变量：它们在 admin_config 的 channels.<name>.* 下，在控制台编辑。',
              en: 'Channel secrets are not environment variables: they live in admin_config under channels.<name>.* and are edited in the console.',
            },
            links: [src('nanogateway/README.md', 58, 60)],
          },
          {
            text: {
              zh: '至少要启用一条渠道，否则网关以 no channels enabled 退出；网页渠道默认启用。',
              en: 'At least one channel must be enabled or the gateway exits with “no channels enabled”; the web channel is on by default.',
            },
            links: [src('nanogateway/README.md', 39, 40), src('docs/DEPLOYMENT.md', 258, 262)],
          },
        ],
      },
      {
        id: 'keys',
        title: { zh: '要填的配置键：channels.wecom.*', en: 'The keys to fill: channels.wecom.*' },
        points: [
          {
            text: { zh: 'channels.wecom.enabled，默认 false（bool，是否启用企业微信渠道）。', en: 'channels.wecom.enabled, default false (bool; turns the WeCom channel on).' },
            links: [src('nanoadmin/internal/seed/defaults.go', 23, 23)],
          },
          {
            text: { zh: 'channels.wecom.corpID（secret，默认空）。', en: 'channels.wecom.corpID (secret, default empty).' },
            links: [src('nanoadmin/internal/seed/defaults.go', 24, 24)],
          },
          {
            text: { zh: 'channels.wecom.corpSecret（secret，默认空）。', en: 'channels.wecom.corpSecret (secret, default empty).' },
            links: [src('nanoadmin/internal/seed/defaults.go', 25, 25)],
          },
          {
            text: { zh: 'channels.wecom.agentID，默认 0（int）。', en: 'channels.wecom.agentID, default 0 (int).' },
            links: [src('nanoadmin/internal/seed/defaults.go', 26, 26)],
          },
          {
            text: { zh: 'channels.wecom.token（secret，回调 token，默认空）。', en: 'channels.wecom.token (secret, callback token, default empty).' },
            links: [src('nanoadmin/internal/seed/defaults.go', 27, 27)],
          },
          {
            text: { zh: 'channels.wecom.encodingAESKey（secret，回调 AES 密钥，默认空）。', en: 'channels.wecom.encodingAESKey (secret, callback AES key, default empty).' },
            links: [src('nanoadmin/internal/seed/defaults.go', 28, 28)],
          },
          {
            text: { zh: 'channels.wecom.callbackAddr，默认 :8081（回调监听地址）。', en: 'channels.wecom.callbackAddr, default :8081 (callback listen address).' },
            links: [src('nanoadmin/internal/seed/defaults.go', 29, 29)],
          },
          {
            text: {
              zh: '输出选项：channels.wecom.streaming 默认 false（整条投递、不流式）；channels.wecom.markdown 默认 true（渲染 Markdown）；channels.wecom.maxContentLen 默认 0（0 = 不限长）。',
              en: 'Output options: channels.wecom.streaming defaults to false (full messages, no streaming); channels.wecom.markdown defaults to true (renders markdown); channels.wecom.maxContentLen defaults to 0 (0 = unlimited).',
            },
            links: [src('nanoadmin/internal/seed/defaults.go', 48, 50)],
          },
          {
            text: {
              zh: '自动回执：ack.enabled 默认 false，ack.text 默认空；打开后渠道会在智能体开始思考前先回一句「收到」。',
              en: 'Auto-acknowledgement: ack.enabled defaults to false and ack.text to empty; when on, the channel answers “received” before the agent starts thinking.',
            },
            links: [src('nanoadmin/internal/seed/defaults.go', 56, 57), src('nanogateway/README.md', 17, 18)],
          },
        ],
      },
      {
        id: 'set',
        title: { zh: '怎么改：控制台或命令行', en: 'How to set them: console or CLI' },
        points: [
          {
            text: {
              zh: '运营配置在 admin 模块的 admin_config：在控制台 Configs 页编辑，或用 CLI 改。',
              en: 'Operational configuration lives in the admin module’s admin_config: edit it on the console Configs page or from the CLI.',
            },
            links: [src('docs/DEPLOYMENT.md', 242, 244)],
          },
          {
            text: {
              zh: '网关改完要重启才读新配置（其它服务多数按请求或短缓存重读，网关是例外）。',
              en: 'Restart the gateway after editing: most services re-read their component per request or on a short cache, but the gateway is the exception.',
            },
            links: [src('docs/DEPLOYMENT.md', 254, 256)],
          },
          {
            text: {
              zh: 'gateway 组件的键族：channels.{cli,wecom,feishu,wechatkf,web}.*、ack.*、auth.jwksUrl；网关从 admin_config 读取 channels.wecom.*，callbackAddr 为空时回落到默认值。',
              en: 'The gateway component’s key families: channels.{cli,wecom,feishu,wechatkf,web}.*, ack.*, auth.jwksUrl; the gateway reads channels.wecom.* from admin_config and falls back to the default when callbackAddr is empty.',
            },
            links: [src('docs/ARCHITECTURE.md', 1003, 1003), src('nanogateway/internal/config/loader.go', 84, 97)],
          },
        ],
        codes: [
          {
            code: `docker compose exec nanoadmin nanoadmin config set gateway channels.wecom.enabled true
docker compose exec nanoadmin nanoadmin config set gateway channels.wecom.corpID <你的 Corp ID>
docker compose exec nanoadmin nanoadmin config set gateway channels.wecom.corpSecret <你的 Corp Secret>
docker compose exec nanoadmin nanoadmin config set gateway channels.wecom.agentID <应用 Agent ID>
docker compose exec nanoadmin nanoadmin config set gateway channels.wecom.token <回调 Token>
docker compose exec nanoadmin nanoadmin config set gateway channels.wecom.encodingAESKey <回调 EncodingAESKey>
docker compose restart nanogateway`,
            note: {
              zh: '把尖括号里的值换成企业微信应用里的实际值；密钥写进 admin_config，不要写进 .env。',
              en: 'Replace the angle-bracket values with the ones from your WeCom app; the secrets go into admin_config, not into .env.',
            },
          },
        ],
      },
      {
        id: 'verify',
        title: { zh: '验证', en: 'Verify' },
        points: [
          {
            text: {
              zh: '改完并重启 nanogateway 后，网关才会读到新的 channels.wecom.*。',
              en: 'After the edit and a nanogateway restart, the gateway reads the new channels.wecom.* values.',
            },
            links: [src('docs/DEPLOYMENT.md', 254, 256)],
          },
          {
            text: {
              zh: '渠道启用后网关才不会以 no channels enabled 退出；网页渠道默认启用（channels.web.enabled=true）。',
              en: 'With a channel enabled the gateway no longer exits with “no channels enabled”; the web channel is enabled by default (channels.web.enabled=true).',
            },
            links: [src('docs/DEPLOYMENT.md', 258, 262), src('nanogateway/README.md', 39, 40)],
          },
          {
            text: {
              zh: '网关卡在宿主只映射 127.0.0.1 的 14402（容器网络里是 8080）；网页对话由门户在自己的源下代理，浏览器不直接用这个端口。',
              en: 'The gateway is mapped to 127.0.0.1:14402 on the host (8080 inside the compose network); the portal proxies web chat under its own origin, so browsers do not use that port.',
            },
            links: [src('nanogateway/README.md', 22, 25), src('docs/DEPLOYMENT.md', 258, 262), src('README.md', 84, 86)],
          },
          {
            text: {
              zh: '确认回调可达：用企业微信后台或外部机器请求你暴露的回调地址（路径 /callback）；nanogateway 启动日志有 wecom: channel started，addr 即 callbackAddr。',
              en: 'Confirm the callback is reachable: request your exposed callback URL (path /callback) from the WeCom admin or from outside; nanogateway logs wecom: channel started with addr set to callbackAddr.',
            },
            links: [
              src('nanogateway/internal/channel/wecom/adapter.go', 87, 87),
              src('nanogateway/internal/channel/wecom/adapter.go', 97, 97),
            ],
          },
          {
            text: {
              zh: '自动回执默认关闭；需要时设 ack.enabled=true 并填 ack.text。',
              en: 'Auto-acknowledgement is off by default; set ack.enabled=true and fill ack.text when you want it.',
            },
            links: [src('nanoadmin/internal/seed/defaults.go', 56, 57)],
          },
        ],
      },
    ],
  },
  {
    id: 'upgrade-backup-rollback',
    href: '/guides/upgrade-backup-rollback/',
    title: { zh: '升级、备份与回滚', en: 'Upgrade, backup and rollback' },
    summary: {
      zh: '升级时重建镜像、两个 init 容器的重跑条件、备份整库与容器卷、回滚到上一个 release tag。',
      en: 'Rebuild images to upgrade, when the two init containers re-run, backing up the database and container volumes, rolling back to the previous release tag.',
    },
    metaTitle: { zh: '升级、备份与回滚 | NanoSec 指南', en: 'Upgrade, backup and rollback | NanoSec guides' },
    description: {
      zh: 'NanoSec 运维指南：升级（docker compose up -d --build 与 init 容器）、升级后验证、备份（mongodump 与 nanosec-data-<user-id> 卷）、回滚到上一个 release tag。每条附主仓出处。',
      en: 'NanoSec operations guide: upgrading (docker compose up -d --build and the init containers), verifying after an upgrade, backup (mongodump and the nanosec-data-<user-id> volumes) and rolling back to the previous release tag. Every claim has a repository source.',
    },
    lede: {
      zh: '日常运维三件事：升级时重建镜像、备份时把整库与容器卷一起管好、回滚时回到上一个 release tag。命令与端口以主仓 9dffdce 为准。',
      en: 'Three routine operations: rebuild images to upgrade, back up both the database and the container volumes, and roll back to the previous release tag. Commands and ports follow the repository at 9dffdce.',
    },
    sections: [
      {
        id: 'upgrade',
        title: { zh: '升级', en: 'Upgrade' },
        points: [
          {
            text: {
              zh: '升级就是重建镜像并重建服务：docker compose up -d --build。',
              en: 'Upgrading means rebuilding the images and recreating the services: docker compose up -d --build.',
            },
            links: [src('docs/DEPLOYMENT.md', 293, 298)],
          },
          {
            text: {
              zh: 'admin-init 与 bus-init 是 init 容器（restart: "no"）：改了它们的输入后，要 docker compose up -d --force-recreate admin-init bus-init 才会重跑（或整栈 down / up）。',
              en: 'admin-init and bus-init are init containers (restart: "no"): after changing their inputs they only re-run with docker compose up -d --force-recreate admin-init bus-init (or a full down / up).',
            },
            links: [src('docs/DEPLOYMENT.md', 304, 308), src('README.md', 79, 82)],
          },
          {
            text: {
              zh: 'docker compose down 不碰栈外的 MongoDB；每个用户的工作区卷由 provisioner 创建，在 teardown 后保留，是要备份的东西。',
              en: 'docker compose down leaves the external MongoDB untouched; the per-user workspace volumes created by the provisioner survive a teardown and are what to back up.',
            },
            links: [src('docs/DEPLOYMENT.md', 300, 302)],
          },
          {
            text: {
              zh: '智能体镜像（nanosec 服务）在 agent profile 后面，up 不启动也不构建它；要单独 docker compose build nanosec。',
              en: 'The agent image (the nanosec service) sits behind the agent profile, so up neither starts nor builds it; build it with docker compose build nanosec.',
            },
            links: [src('docs/DEPLOYMENT.md', 188, 192), src('README.md', 79, 82)],
          },
        ],
        codes: [
          {
            code: `docker compose up -d --build
docker compose up -d --force-recreate admin-init bus-init
docker compose build nanosec`,
            note: {
              zh: '第二条只在改了 init 容器输入时需要；第三条只在要更新智能体镜像时需要。',
              en: 'The second line is only needed after changing the init containers’ inputs; the third only when the agent image must be rebuilt.',
            },
          },
        ],
      },
      {
        id: 'verify',
        title: { zh: '升级后验证', en: 'Verify after upgrade' },
        points: [
          {
            text: {
              zh: 'docker compose ps：所有服务 up，两个 init 容器 exited 0；控制台 14403 是唯一发布到回环之外的端口，bus 14400 / auth 14401 / gateway 14402 / admin 14404 只答 127.0.0.1。',
              en: 'docker compose ps: every service up and both init containers exited 0; console 14403 is the only port published beyond loopback, while bus 14400 / auth 14401 / gateway 14402 / admin 14404 answer on 127.0.0.1.',
            },
            links: [src('docs/DEPLOYMENT.md', 160, 161), src('README.md', 84, 86)],
          },
          {
            text: {
              zh: 'curl http://localhost:14403/healthz 返回 200（门户 nginx 在服务）；curl http://localhost:14401/auth/v1/.well-known/jwks 能看到 nanoauth 的密钥集。',
              en: 'curl http://localhost:14403/healthz returns 200 (the portal’s nginx is serving); curl http://localhost:14401/auth/v1/.well-known/jwks shows nanoauth’s key set.',
            },
            links: [src('docs/DEPLOYMENT.md', 162, 163)],
          },
          {
            text: {
              zh: 'bus 的 REST 接口只认令牌：带 NANOSEC_BUS_INTERNAL_TOKEN 请求 GET /api/v1/runners，能答就说明它的存储可达。',
              en: 'The bus REST surface requires the token: send GET /api/v1/runners with NANOSEC_BUS_INTERNAL_TOKEN; an answer proves its store is reachable.',
            },
            links: [src('docs/DEPLOYMENT.md', 164, 165)],
          },
          {
            text: {
              zh: '发布状态：尚无正式 release；仓库里的 tag 全部是 -rc 预发布，CHANGELOG 的 [Unreleased] 也没有条目。',
              en: 'Release status: there is no stable release yet; every tag is a -rc pre-release and CHANGELOG’s [Unreleased] is empty.',
            },
            links: [src('CHANGELOG.md', 10, 23)],
          },
        ],
        codes: [
          {
            code: `docker compose ps
curl -s http://localhost:14403/healthz
curl -s http://localhost:14401/auth/v1/.well-known/jwks | head -c 80
curl -s -H "Authorization: Bearer $NANOSEC_BUS_INTERNAL_TOKEN" http://localhost:14400/api/v1/runners | head -c 120`,
          },
        ],
      },
      {
        id: 'backup',
        title: { zh: '备份', en: 'Backup' },
        points: [
          {
            text: {
              zh: '数据库：mongodump 整个 nanosec 库。它含平台全部集合——包括 nanoauth 的 RSA 私钥（admin_config，component auth）与口令哈希（auth_users）——所以备份按密钥管理。',
              en: 'Database: mongodump the one database (nanosec). It holds every platform collection — including nanoauth’s RSA private key (admin_config, component auth) and the password hashes (auth_users) — so backups are secrets.',
            },
            links: [src('docs/DEPLOYMENT.md', 610, 612), src('docs/DEPLOYMENT.md', 112, 113)],
          },
          {
            text: {
              zh: '智能体状态：每个智能体的工作区与会话转录在各自的容器卷 nanosec-data-<user-id> 里；agent 的 JSONL 是权威会话，门户里的副本是可重建的投影。',
              en: 'Agent state: each agent’s workspace and session transcript live in its own container volume nanosec-data-<user-id>; the agent’s JSONL is the authoritative transcript and the portal’s copy is a rebuildable projection.',
            },
            links: [src('docs/DEPLOYMENT.md', 613, 616)],
          },
          {
            text: {
              zh: 'JWT 键在 admin_config 的 auth.jwtPrivateKey（secret）与 auth.jwtPublicKey；删掉这两行会在下次启动重新生成密钥对，已发出的令牌全部失效。',
              en: 'JWT keys live in admin_config under auth.jwtPrivateKey (secret) and auth.jwtPublicKey; deleting those rows forces a fresh keypair on next boot and invalidates every issued token.',
            },
            links: [src('docs/DEPLOYMENT.md', 617, 619)],
          },
          {
            text: {
              zh: '配置：admin_config 每个 (component, key) 一行，由 nanoadmin config seed 播种；种子只补空缺，重跑不会覆盖已改的值。',
              en: 'Configuration: admin_config is one row per (component, key), seeded by nanoadmin config seed; the seeds only fill gaps, so re-running never overwrites an edit.',
            },
            links: [src('docs/DEPLOYMENT.md', 620, 622)],
          },
          {
            text: {
              zh: '迁移：各模块启动时应用自己的 manifest 并记到 sys_migrations（<service>:<file>）；nanoadmin migrate status 与 nanobus migrate status 看已应用项。',
              en: 'Migrations: each module applies its own manifests at startup and records them in sys_migrations (<service>:<file>); nanoadmin migrate status and nanobus migrate status show what has been applied.',
            },
            links: [src('docs/DEPLOYMENT.md', 623, 625)],
          },
        ],
        codes: [
          {
            code: `mongodump --db nanosec --out ./nanosec-backup
nanoadmin migrate status
nanobus migrate status`,
            note: {
              zh: 'mongodump 用你的 MongoDB 连接信息；备份文件按密钥管理，不要提交进仓库。',
              en: 'Point mongodump at your MongoDB; treat the backup as a secret and never commit it.',
            },
          },
        ],
      },
      {
        id: 'rollback',
        title: { zh: '回滚', en: 'Rollback' },
        points: [
          {
            text: {
              zh: '生产回滚：部署上一个 release tag，versions.lock 跟着回退；迁移必须与 N-1 兼容，破坏性改动拆成「先加、下一个 release 再删」。',
              en: 'Production rollback: deploy the previous release tag and versions.lock follows it back; migrations must stay compatible with N-1, so destructive changes are split into “add” and “remove one release later”.',
            },
            links: [src('docs/GIT-WORKFLOW.md', 139, 145)],
          },
          {
            text: {
              zh: '镜像 tag 不可变：由 git tag 构建的版本 tag（如 0.2.0）是 release 锚点与回滚目标；latest / stable 不用。',
              en: 'Image tags are immutable: a version tag built from a git tag (e.g. 0.2.0) is the release anchor and rollback target; latest / stable are not used.',
            },
            links: [src('docs/RELEASING.md', 32, 36)],
          },
          {
            text: {
              zh: '回滚就是回上一个镜像，而不是第二套实现：模块不可用时控制台只报「模块未加载」，旧镜像即可。',
              en: 'Rollback is the previous image rather than a second implementation: when a module is unavailable the console reports “module not loaded”, and the previous image restores it.',
            },
            links: [src('docs/ARCHITECTURE.md', 572, 574), src('docs/ARCHITECTURE.md', 601, 603)],
          },
          {
            text: {
              zh: '代码回退：在 develop 上 revert 对应 PR；不要改写已发布的 tag。',
              en: 'Code rollback: revert the pull request on develop; never rewrite a released tag.',
            },
            links: [src('docs/GIT-WORKFLOW.md', 145, 145)],
          },
          {
            text: {
              zh: '同宿主多栈（生产 / staging / 开发）用 ENV_PREFIX 区分整栈名字（compose 项目、容器、卷与 Mongo 库），切换前先按主仓的运维文档核对前缀。',
              en: 'Multiple stacks on one host (production / staging / dev) are separated by ENV_PREFIX, which drives the compose project, containers, volumes and Mongo database; check the prefix before switching.',
            },
            links: [src('docs/DEPLOYMENT.md', 310, 328)],
          },
        ],
      },
    ],
  },
];

export const guidesIndex = {
  zh: {
    title: '指南：接入渠道与运维 | NanoSec',
    description: 'NanoSec 指南索引：在企业微信里接入、升级备份与回滚。每条步骤附主仓出处，命令与端口与主仓一致。',
    h1: '指南',
    lede: '照做的步骤：把渠道接进来，把升级、备份与回滚做稳。每条步骤附主仓出处。',
    listTitle: '已有指南',
    open: '读这篇指南',
    howTitle: '怎么读这些指南',
    how: [
      '先看前提，再照着改；每条宣称都链到主仓文件与行号。',
      '运维命令需要 Docker 与 Compose v2，并有一个可连的 MongoDB 7+。',
      '只写能照做的步骤；未实现的功能不写。',
    ],
    relatedTitle: '相关页面',
    related: [
      { href: '/channels/', zh: '六条渠道怎么接', en: 'How to connect the six channels' },
      { href: '/deploy/', zh: '部署形态', en: 'Deployment forms' },
      { href: '/docs/quickstart/', zh: '快速开始', en: 'Quick start' },
      { href: '/compare/', zh: '与其他选择对比', en: 'Compare with other choices' },
      { href: '/faq/', zh: '常见问题', en: 'FAQ' },
    ],
  },
  en: {
    title: 'Guides: channels and operations | NanoSec',
    description: 'NanoSec guides: connect WeCom, and upgrade, back up and roll back. Every step has a repository source; commands and ports match the repository.',
    h1: 'Guides',
    lede: 'Steps you can follow: connect a channel, and keep upgrades, backups and rollbacks solid. Every step has a repository source.',
    listTitle: 'Guides',
    open: 'Read the guide',
    howTitle: 'How to read these guides',
    how: [
      'Read the prerequisites first, then follow along; every claim links to a repository file and line.',
      'The operations commands need Docker with Compose v2 and a MongoDB 7+ you can reach.',
      'Only steps that work are written here; nothing that is not implemented.',
    ],
    relatedTitle: 'Related pages',
    related: [
      { href: '/channels/', zh: '六条渠道怎么接', en: 'How to connect the six channels' },
      { href: '/deploy/', zh: '部署形态', en: 'Deployment forms' },
      { href: '/docs/quickstart/', zh: '快速开始', en: 'Quick start' },
      { href: '/compare/', zh: '与其他选择对比', en: 'Compare with other choices' },
      { href: '/faq/', zh: '常见问题', en: 'FAQ' },
    ],
  },
};
