export interface RouteConfig {
  path: string
  menuKey: string
}

export const routeConfig: RouteConfig[] = [
  { path: 'dashboard', menuKey: 'dashboard' },
  { path: 'users', menuKey: 'users' },
  { path: 'group', menuKey: 'group' },
  { path: 'xmteam', menuKey: 'xmteam' },
  { path: 'issues', menuKey: 'issues' },
  { path: 'versions', menuKey: 'versions' },
  { path: 'branches', menuKey: 'branches' },
  { path: 'projects', menuKey: 'projects' },
  { path: 'review-schedule', menuKey: 'review-schedule' },
  { path: 'problem-tags', menuKey: 'problem-tags' },
  { path: 'mr', menuKey: 'mr' },
  { path: 'mainbranch-reviews', menuKey: 'mainbranch-reviews' },
  { path: 'commercial-reviews', menuKey: 'commercial-reviews' },
  { path: 'approvals', menuKey: 'approvals' },
  { path: 'patchset-checks', menuKey: 'patchset-checks' },
  { path: 'builds', menuKey: 'builds' },
  { path: 'version-release', menuKey: 'version-release' },
  { path: 'task-dispatch', menuKey: 'task-dispatch' },
  { path: 'tasks', menuKey: 'tasks' },
  { path: 'nodes', menuKey: 'nodes' },
  { path: 'test-cases', menuKey: 'test-cases' },
  { path: 'devices', menuKey: 'devices' },
  { path: 'tests', menuKey: 'tests' },
  { path: 'compat-overview', menuKey: 'compat-overview' },
  { path: 'syscall-detail', menuKey: 'syscall-detail' },
  { path: 'ai-test', menuKey: 'ai-test' },
  { path: 'xfmea', menuKey: 'xfmea' },
  { path: 'feedback-module-config', menuKey: 'feedback-module-config' },
  { path: 'file-analysis', menuKey: 'file-analysis' },
  { path: 'paper-management', menuKey: 'paper-management' },
]

export const getMenuKeyByPath = (path: string): string | undefined => {
  const config = routeConfig.find(r => r.path === path)
  return config?.menuKey
}
