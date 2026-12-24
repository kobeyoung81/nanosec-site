export interface ReleaseTag {
  tag: string;
  sha: string;
  date: string;
  title: string;
}

/** 主仓 9dffdce 上实测到的 17 个 tag，全部是预发布（-rc）。倒序。 */
export const releases: ReleaseTag[] = [
  { tag: 'v0.5.0-rc13', sha: '9dffdce', date: '2026-12-22', title: 'fix(mcp): stop advertising file args as URIs and carry the real media type' },
  { tag: 'v0.5.0-rc12', sha: 'ea6d4a3', date: '2026-12-19', title: 'fix(bu): bind dispatch state before posting so online started reports apply' },
  { tag: 'v0.5.0-rc11', sha: 'd4623f6', date: '2026-12-16', title: 'feat(bu): resume a stalled in-progress task from its own session' },
  { tag: 'v0.5.0-rc10', sha: 'abb7e80', date: '2026-12-16', title: 'fix(web): start the task transcript at its newest row' },
  { tag: 'v0.5.0-rc9', sha: '2c99d74', date: '2026-12-16', title: 'refactor(nanobus,nanoworkspace): drop the bu task-thread projection' },
  { tag: 'v0.5.0-rc8', sha: 'd61361e', date: '2026-12-15', title: 'fix(nanoagent): agent_list schema no longer sends properties: null' },
  { tag: 'v0.5.0-rc7', sha: '5d9cabd', date: '2026-12-14', title: 'fix(agent): a business-unit question no longer blocks its task' },
  { tag: 'v0.5.0-rc6', sha: '368512e', date: '2026-12-14', title: "fix(nanoagent): the read tool delivers its body within the agent's own budget" },
  { tag: 'v0.5.0-rc5', sha: 'ed53dc9', date: '2026-12-13', title: 'chore(release): drop the pre-monorepo versions.lock' },
  { tag: 'v0.5.0-rc4', sha: '441e4ba', date: '2026-12-13', title: 'refactor(bu): refuse the delivery key instead of ignoring it' },
  { tag: 'v0.5.0-rc3', sha: 'ec3db2f', date: '2026-12-12', title: 'Merge origin/develop into develop' },
  { tag: 'v0.5.0-rc2', sha: '85c33e3', date: '2026-12-12', title: 'feat(agent-ui): 频道列表把私聊折叠成底部一个条目 (#34)' },
  { tag: 'v0.5.0-rc1', sha: '2263cbf', date: '2026-12-12', title: 'fix(bu,mcp,web): the binding tools answer on the agent surface, a rework names its author, and the panel keys exist (#33)' },
  { tag: 'v0.4.0-rc1', sha: '215ddb8', date: '2026-12-11', title: 'fix(bu,agent): a PR is checked not demanded, branch matching ignores case, and refresh logs get pinned (#31)' },
  { tag: 'v0.3.0-rc1', sha: '40dcaf6', date: '2026-12-10', title: 'fix(bu): compare-and-set the task in the state it is actually in when submitting (#26)' },
  { tag: 'v0.2.0-rc.2', sha: '3a93cb3', date: '2026-12-10', title: 'ci: let preflight run on release and hotfix branches (#10)' },
  { tag: 'v0.2.0-rc.1', sha: '06b2b05', date: '2026-12-10', title: 'ci: let one build script produce dev- and rc- tags' },
];

/** 基线：开发线 develop 的当前提交（2026-12-22）。 */
export const BASELINE_TAG = 'v0.5.0-rc13';
export const BASELINE_SHA = '9dffdce';
export const BASELINE_DATE = '2026-12-22';
