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
