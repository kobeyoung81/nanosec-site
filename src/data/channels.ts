import { src, type Link } from './landing';

export interface Bi {
  zh: string;
  en: string;
}

export interface Point {
  text: Bi;
  links: Link[];
}

export interface Channel {
  id: string;
  name: Bi;
  how: Point[];
  can: Point[];
  limits: Point[];
}

const p = (zh: string, en: string, links: Link[]): Point => ({ text: { zh, en }, links });

export const channelsCommon: Point[] = [
  p(
    '渠道配置在 admin_config 的网关组件：在控制台 Configs 页改，或用命令 docker compose exec nanoadmin nanoadmin config set gateway channels.<name>.<key> <value>；改完重启 nanogateway。',
    'Channel settings live in admin_config (the gateway component): edit them on the console Configs page, or run docker compose exec nanoadmin nanoadmin config set gateway channels.<name>.<key> <value>; restart nanogateway afterwards.',
    [
      src('docs/DEPLOYMENT.md', 242, 252),
      src('docs/DEPLOYMENT.md', 254, 256),
      src('docs/ARCHITECTURE.md', 1003, 1003),
      src('nanogateway/README.md', 58, 60),
    ],
  ),
  p(
    '至少启用一条渠道，否则 nanogateway 以 "no channels enabled" 退出；网页对话默认开启。',
    'At least one channel must be enabled or nanogateway exits with "no channels enabled"; web chat is on by default.',
    [src('nanogateway/README.md', 39, 40), src('docs/DEPLOYMENT.md', 258, 262)],
  ),
  p(
    '每渠道的输出选项：streaming（逐 token 增量）、markdown（是否渲染 Markdown）、maxContentLen（单条上限，0 = 不限）；默认值见下各节。',
    'Per-channel delivery options: streaming (token-by-token), markdown and maxContentLen (0 = unlimited); defaults are listed under each channel below.',
    [src('nanoadmin/internal/seed/defaults.go', 44, 55)],
  ),
  p(
    '自动回执（ack.enabled 默认 false；ack.text）：渠道可先回一句「已收到」再等智能体。',
    'Auto-acknowledgement (ack.enabled defaults to false; ack.text): a channel can reply "received" before the agent starts.',
    [src('nanoadmin/internal/seed/defaults.go', 56, 57), src('nanogateway/README.md', 17, 18)],
  ),
  p(
    '适配器与传输：cli stdin/stdout；wecom HTTP callback（go-workwx）；feishu WebSocket（oapi-sdk-go）；web WebSocket + REST；wechatkf polling + callback。',
    'Adapters and transports: cli stdin/stdout; wecom HTTP callback (go-workwx); feishu WebSocket (oapi-sdk-go); web WebSocket + REST; wechatkf polling + callback.',
    [src('docs/ARCHITECTURE.md', 439, 445)],
  ),
];

export const channels: Channel[] = [
  {
    id: 'web',
    name: { zh: '网页对话', en: 'Web chat' },
    how: [
      p(
        '默认开启：channels.web.enabled=true 由 admin-init 写入种子；监听 :8080（宿主回环 14402）。',
        'On by default: channels.web.enabled=true is seeded by admin-init; listens on :8080 (host loopback 14402).',
        [
          src('nanoadmin/internal/seed/defaults.go', 42, 43),
          src('docs/DEPLOYMENT.md', 258, 262),
          src('nanogateway/README.md', 25, 25),
        ],
      ),
      p(
        '浏览器只用一个源：门户 nginx 把 /ws/agent/ 与 /api/v1/ 反代到 nanogateway:8080（web 渠道），不需要另配网关地址。',
        'One origin for the browser: the portal nginx proxies /ws/agent/ and /api/v1/ to nanogateway:8080 (the web channel); there is no gateway URL to configure.',
        [src('docs/DEPLOYMENT.md', 266, 269)],
      ),
    ],
    can: [
      p(
        'WebSocket + REST 双向；逐 token 流式输出（channels.web.streaming=true），渲染 Markdown（channels.web.markdown=true）。',
        'WebSocket + REST both ways; token-by-token streaming (channels.web.streaming=true) and Markdown rendering (channels.web.markdown=true).',
        [src('docs/ARCHITECTURE.md', 444, 444), src('nanoadmin/internal/seed/defaults.go', 46, 47)],
      ),
      p(
        '同一个会话可开多个标签页，每个标签页都收到事件；写失败的连接只断开自己。',
        'One chat can have several open tabs and every one receives the event; a failing write drops only that connection.',
        [src('docs/ARCHITECTURE.md', 456, 459)],
      ),
    ],
    limits: [
      p(
        '浏览器令牌：网关校验浏览器的 JWT（经 bus 的 validate_token RPC 问 nanoauth），按 chat 分流。',
        'Browser token: the gateway validates the browser JWT (through the bus validate_token RPC to nanoauth) and keys sockets by chat.',
        [src('docs/ARCHITECTURE.md', 456, 460), src('docs/DEPLOYMENT.md', 271, 274)],
      ),
      p(
        '另外四个适配器信平台签名，只有 web 渠道校验浏览器令牌。',
        'The other four adapters trust the platform signature; only the web channel authenticates browsers.',
        [src('nanogateway/README.md', 68, 69)],
      ),
    ],
  },
  {
    id: 'wecom',
    name: { zh: '企业微信', en: 'WeCom' },
    how: [
      p(
        'channels.wecom.enabled=true，并填 corpID、corpSecret、agentID、token、encodingAESKey；callbackAddr 默认 :8081。',
        'Set channels.wecom.enabled=true and fill corpID, corpSecret, agentID, token, encodingAESKey; callbackAddr defaults to :8081.',
        [src('nanoadmin/internal/seed/defaults.go', 23, 29), src('nanogateway/internal/config/loader.go', 84, 97)],
      ),
      p(
        '入：HTTP callback（vendored go-workwx）；出：WeCom API。',
        'In: HTTP callback (vendored go-workwx); out: WeCom API.',
        [src('docs/ARCHITECTURE.md', 442, 442)],
      ),
      p(
        '需要企业微信企业注册与回调服务。',
        'Requires a WeCom enterprise account and a callback server.',
        [src('docs/PRD.md', 337, 337)],
      ),
    ],
    can: [
      p(
        '渲染 Markdown（channels.wecom.markdown=true）；整条消息发送（channels.wecom.streaming=false）；maxContentLen 默认 0（不限）。',
        'Renders Markdown (channels.wecom.markdown=true); sends full messages (channels.wecom.streaming=false); maxContentLen defaults to 0 (unlimited).',
        [src('nanoadmin/internal/seed/defaults.go', 48, 50)],
      ),
    ],
    limits: [
      p(
        '非流式：等整条回复拼完再发送（channels.wecom.streaming=false）。',
        'No streaming: the full reply is assembled before sending (channels.wecom.streaming=false).',
        [src('nanoadmin/internal/seed/defaults.go', 48, 48)],
      ),
      p(
        '凭证在 admin_config 的 channels.wecom.*，不是环境变量。',
        'Credentials live in admin_config under channels.wecom.*, not in environment variables.',
        [src('nanogateway/README.md', 58, 60)],
      ),
    ],
  },
  {
    id: 'feishu',
    name: { zh: '飞书', en: 'Feishu' },
    how: [
      p(
        'channels.feishu.enabled=true，填 appId、appSecret、encryptKey、verificationToken。',
        'Set channels.feishu.enabled=true and fill appId, appSecret, encryptKey, verificationToken.',
        [src('nanoadmin/internal/seed/defaults.go', 30, 34), src('nanogateway/internal/config/loader.go', 99, 103)],
      ),
      p(
        'WebSocket 接入（oapi-sdk-go），出为 Feishu API。',
        'Connects over WebSocket (oapi-sdk-go); out to the Feishu API.',
        [src('docs/ARCHITECTURE.md', 443, 443)],
      ),
    ],
    can: [
      p(
        '渲染 Markdown（channels.feishu.markdown=true）。',
        'Renders Markdown (channels.feishu.markdown=true).',
        [src('nanoadmin/internal/seed/defaults.go', 54, 55)],
      ),
    ],
    limits: [
      p(
        '非流式（channels.feishu.streaming=false）。',
        'No streaming (channels.feishu.streaming=false).',
        [src('nanoadmin/internal/seed/defaults.go', 54, 54)],
      ),
    ],
  },
  {
    id: 'wechatkf',
    name: { zh: '微信客服', en: 'WeChat customer service' },
    how: [
      p(
        'channels.wechatkf.enabled=true，填 corpID、kfSecret、openKfID、token、encodingAESKey；callbackAddr 默认 :8082。',
        'Set channels.wechatkf.enabled=true and fill corpID, kfSecret, openKfID, token, encodingAESKey; callbackAddr defaults to :8082.',
        [src('nanoadmin/internal/seed/defaults.go', 35, 41), src('nanogateway/internal/config/loader.go', 105, 114)],
      ),
      p(
        '入：polling + callback；出：WeChat API。',
        'In: polling + callback; out: WeChat API.',
        [src('docs/ARCHITECTURE.md', 445, 445)],
      ),
    ],
    can: [
      p(
        '纯文本发送；maxContentLen 默认 4000 字符。',
        'Plain text; maxContentLen defaults to 4000 characters.',
        [src('nanoadmin/internal/seed/defaults.go', 52, 53)],
      ),
    ],
    limits: [
      p(
        '不渲染 Markdown（channels.wechatkf.markdown=false）；非流式；单条上限 4000 字符。',
        'No Markdown rendering (channels.wechatkf.markdown=false); no streaming; 4000-character limit per message.',
        [src('nanoadmin/internal/seed/defaults.go', 51, 53)],
      ),
    ],
  },
  {
    id: 'cli',
    name: { zh: 'CLI', en: 'CLI' },
    how: [
      p(
        'channels.cli.enabled 默认 true，channels.cli.userID 默认 "default"。',
        'channels.cli.enabled defaults to true and channels.cli.userID to "default".',
        [src('nanoadmin/internal/seed/defaults.go', 21, 22), src('nanogateway/internal/config/loader.go', 81, 82)],
      ),
      p(
        '一条命令发一条消息：docker compose run --rm nanogateway --bus-url http://nanobus:9000 --message "Hello"。',
        'One command sends one message: docker compose run --rm nanogateway --bus-url http://nanobus:9000 --message "Hello".',
        [src('docs/DEPLOYMENT.md', 286, 291)],
      ),
      p(
        '或直接跑二进制：./nanogateway --bus-url http://localhost:9000 --message "hello"。',
        'Or run the binary directly: ./nanogateway --bus-url http://localhost:9000 --message "hello".',
        [src('nanogateway/README.md', 39, 45)],
      ),
    ],
    can: [
      p(
        'stdin/stdout 适配器；一条命令发一条消息然后退出。',
        'stdin/stdout adapter; one command sends one message and exits.',
        [src('docs/ARCHITECTURE.md', 441, 441), src('nanogateway/README.md', 40, 45)],
      ),
    ],
    limits: [
      p(
        '用于开发和冒烟测试；日常对话走网页渠道。',
        'Meant for development and smoke tests; regular conversations go through web chat.',
        [src('docs/PRD.md', 341, 341), src('docs/DEPLOYMENT.md', 290, 291)],
      ),
      p(
        '需要 channels.cli.enabled 与一个 userID，消息归属该用户。',
        'Needs channels.cli.enabled and a userID; messages belong to that user.',
        [src('docs/DEPLOYMENT.md', 290, 291), src('nanoadmin/internal/seed/defaults.go', 22, 22)],
      ),
    ],
  },
  {
    id: 'miniapp',
    name: { zh: '微信小程序', en: 'WeChat Mini Program' },
    how: [
      p(
        '独立部署，不在 compose 栈里：nanoui/backend 默认端口 8088，单独起（cd backend && NANOUI_BACKEND_NANOAUTH_URL=… go run ./cmd/nanoui-backend）。',
        'Deployed on its own, outside the compose stack: nanoui/backend listens on 8088 by default (cd backend && NANOUI_BACKEND_NANOAUTH_URL=… go run ./cmd/nanoui-backend).',
        [src('nanoui/README.md', 6, 7), src('nanoui/README.md', 24, 34)],
      ),
      p(
        '小程序在微信开发者工具里打开 miniapp/，请求域名指向这个后端的 HTTPS 地址。',
        'Open miniapp/ in WeChat DevTools; its request domain must be the backend HTTPS address.',
        [src('nanoui/README.md', 37, 38)],
      ),
    ],
    can: [
      p(
        '四个 tab：Home（你的智能体）、Chat（接网关的 web 渠道）、Me（账号、绑定、偏好）、Subscription（订阅）。',
        'Four tabs: Home (your agent at a glance), Chat (wired to the gateway web channel), Me (account, bindings, preferences) and Subscription.',
        [src('nanoui/README.md', 11, 12)],
      ),
      p(
        '微信登录：小程序把 code 交给后端换成平台会话；另有账号绑定、订阅套餐与订单。',
        'WeChat login: the Mini Program hands a code to the backend, which exchanges it for a platform session; plus account bindings, subscription plans and orders.',
        [src('nanoui/README.md', 13, 17)],
      ),
    ],
    limits: [
      p(
        '不是主通用聊天界面：设计文档把它的主角色定为账号中心、订阅中心与绑定智能体管理。',
        'Not the main general-purpose chat interface: the design document scopes it to the account centre, subscription centre and binding-owned agent management.',
        [src('docs/WECHAT_MINI_PROGRAM_DESIGN.md', 29, 29)],
      ),
      p(
        '不随 compose 栈部署，需要带域名的 HTTPS 源；网关的「五个渠道开箱」不含小程序。',
        'Not part of the compose stack; needs an HTTPS origin with a registered domain; the gateway README lists five channels out of the box, without the Mini Program.',
        [
          src('nanoui/README.md', 6, 7),
          src('nanoui/README.md', 24, 24),
          src('nanogateway/README.md', 11, 12),
        ],
      ),
      p(
        'WeChat Pay 预支付目前是占位实现（占位 prepay_id）。',
        'WeChat Pay prepay is currently stubbed (placeholder prepay_id).',
        [src('docs/WECHAT_MINI_PROGRAM_DESIGN.md', 18, 18)],
      ),
    ],
  },
];

export const channelsPage = {
  zh: {
    title: '渠道：六条渠道怎么接、能干什么、限制 | NanoSec',
    description:
      'NanoSec 的六条渠道：网页对话、企业微信、飞书、微信客服、CLI、微信小程序。每条写清怎么接、能干什么、限制，并附主仓出处。',
    h1: '六条渠道：怎么接、能干什么、限制',
    lede: '六条渠道到同一个人、同一份历史。每条渠道写清怎么接、能干什么、限制，每条都能在主仓找到出处。',
    commonTitle: '渠道配置（通用）',
    labelHow: '怎么接',
    labelCan: '能干什么',
    labelLimits: '限制',
    sourcesLabel: '出处',
    listNote: '六条渠道到同一个人、同一份历史',
    compareLink: '与其他选择对比',
    compareHref: '/compare/',
    faqLink: '常见问题',
    faqHref: '/faq/',
  },
  en: {
    title: 'Channels: how to connect, what they do, limits | NanoSec',
    description:
      'The six NanoSec channels: web chat, WeCom, Feishu, WeChat customer service, CLI and the WeChat Mini Program — how to connect each, what it does and its limits, with sources.',
    h1: 'Six channels: how to connect, what they do and their limits',
    lede: 'Six channels reach the same person and the same history. Each channel lists how to connect it, what it does and its limits, with a source in the repository.',
    commonTitle: 'Channel configuration (shared)',
    labelHow: 'How to connect',
    labelCan: 'What it does',
    labelLimits: 'Limits',
    sourcesLabel: 'Sources',
    listNote: 'Six channels reach the same person and the same history',
    compareLink: 'Compare with other choices',
    compareHref: '/compare/',
    faqLink: 'FAQ',
    faqHref: '/faq/',
  },
};
