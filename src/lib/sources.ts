export const REPO = 'https://github.com/kobeyoung81/nanosec';
export const COMMIT = '9dffdce23be9d621112db61a7159bc2f4cc9c8c0';
export const COMMIT_SHORT = '9dffdce';

/** 指向主仓在基线提交 9dffdce 上的某个文件（可带行号区间）。 */
export function srcUrl(path: string, start?: number, end?: number): string {
  const base = `${REPO}/blob/${COMMIT}/${path}`;
  if (!start) return base;
  return end ? `${base}#L${start}-L${end}` : `${base}#L${start}`;
}

/** 主仓某个提交的页面地址。 */
export function commitUrl(sha: string): string {
  return `${REPO}/commit/${sha}`;
}

/** 主仓某个 tag 的地址。 */
export function tagUrl(tag: string): string {
  return `${REPO}/tree/${tag}`;
}

/**
 * 页面上的出处链接用业务语言命名，不出现仓库路径与行号（站点规范 B-87）。
 * 路径到名称的映射只在这里维护；行号区间留在链接地址里，不写进可见文本。
 */
const SOURCE_LABELS: Record<string, { zh: string; en: string }> = {
  'README.md': { zh: '仓库说明', en: 'Repository guide' },
  'docs/ARCHITECTURE.md': { zh: '架构说明', en: 'Architecture notes' },
  'docs/DEPLOYMENT.md': { zh: '部署说明', en: 'Deployment guide' },
  'docs/MANAGEMENT_PORTAL_DESIGN.md': { zh: '管理门户设计', en: 'Management portal design' },
  'docs/PRD.md': { zh: '产品需求', en: 'Product requirements' },
  'docs/GIT-WORKFLOW.md': { zh: '协作流程', en: 'Git workflow' },
  'docs/RELEASING.md': { zh: '发布流程', en: 'Releasing guide' },
  'docs/WECHAT_MINI_PROGRAM_DESIGN.md': { zh: '小程序设计', en: 'Mini program design' },
  'SECURITY.md': { zh: '安全策略', en: 'Security policy' },
  'CHANGELOG.md': { zh: '变更记录', en: 'Changelog' },
  'NOTICE': { zh: '商标声明', en: 'Trademark notice' },
  'LICENSE': { zh: '许可全文', en: 'License text' },
  '.env.example': { zh: '环境变量示例', en: 'Environment example' },
  'docker-compose.yml': { zh: 'Compose 编排', en: 'Compose stack' },
  'nanobusiness/README.md': { zh: '业务单元说明', en: 'Business units guide' },
  'nanobusiness/internal/spec/schema.json': { zh: '业务单元规格定义', en: 'Business unit schema' },
  'nanobusiness/internal/service/runtime.go': { zh: '业务单元运行时', en: 'Business unit runtime' },
  'nanobusiness/internal/store/doc.go': { zh: '业务单元存储', en: 'Business unit storage' },
  'nanogateway/README.md': { zh: '网关说明', en: 'Gateway guide' },
  'nanogateway/internal/config/loader.go': { zh: '网关配置加载', en: 'Gateway config' },
  'nanogateway/internal/channel/wecom/adapter.go': { zh: '企业微信适配器', en: 'WeCom adapter' },
  'nanoui/README.md': { zh: '控制台界面说明', en: 'Console guide' },
  'nanoadmin/internal/seed/defaults.go': { zh: '管理台默认配置', en: 'Admin defaults' },
  'nanoartifacts/internal/config/config.go': { zh: '存储配置', en: 'Storage config' },
  'nanoportal/web/src/i18n/locales/zh-CN.json': { zh: '控制台界面文案', en: 'Console strings' },
  'nanoportal/server/internal/api/server.go': { zh: '门户接口', en: 'Portal API' },
  'nanoportal/server/internal/api/agents.go': { zh: '智能体接口', en: 'Agents API' },
  'nanoportal/server/internal/store/agentdefaults.go': { zh: '内置智能体默认值', en: 'Built-in agent defaults' },
  'nanoportal/server/internal/api/genesis_route_test.go': { zh: '内置智能体用例', en: 'Built-in agent tests' },
  'nanoportal/deploy/nginx.conf': { zh: '门户网关配置', en: 'Portal proxy config' },
  'nanobus/internal/server/handler_rest.go': { zh: '总线 REST 路由', en: 'Bus REST routes' },
  'nanobus/internal/server/server.go': { zh: '总线服务', en: 'Bus server' },
  'nanobus/internal/server/internalkey_test.go': { zh: '总线令牌用例', en: 'Bus token tests' },
  'nanobus/internal/store/user.go': { zh: '总线用户存储', en: 'Bus user store' },
  'nanoprovisioner/internal/runner/storage.go': { zh: '供给服务存储', en: 'Provisioner storage' },
  'nanoprovisioner/deploy/k8s/rbac.yaml': { zh: '供给服务 RBAC', en: 'Provisioner RBAC' },
  'nanoauth/ui/public/plugin.json': { zh: '认证插件清单', en: 'Auth plugin manifest' },
  'nanoagent/cmd/nanosec/main.go': { zh: '智能体入口', en: 'Agent entry' },
  'deploy/k8s/README.md': { zh: 'Kubernetes 部署说明', en: 'Kubernetes guide' },
  'deploy/k8s/08-nanoadmin-init.yaml': { zh: '管理台初始化清单', en: 'Admin init manifest' },
  'deploy/swarm/docker-stack.yml': { zh: 'Swarm 栈定义', en: 'Swarm stack' },
  'scripts/release/render-manifests.sh': { zh: '清单渲染脚本', en: 'Manifest renderer' },
};

export function sourceLabel(path: string): { zh: string; en: string } {
  const known = SOURCE_LABELS[path];
  if (known) return known;
  const head = path.split('/')[0] || 'repository';
  if (path.endsWith('/Dockerfile')) {
    return { zh: `${head} 镜像`, en: `${head} image` };
  }
  return { zh: `${head} 实现`, en: `${head} source` };
}
