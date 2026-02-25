import type { Role, BranchType, BranchStatus, ReviewStatus, ApprovalStatus, BuildStatus, TestStatus, ProblemType, ImpactFactor } from '../types'

export const ROLE_OPTIONS: { label: string; value: Role }[] = [
  { label: '项目经理 (PL)', value: 'PL' },
  { label: '项目协调人 (XM)', value: 'XM' },
  { label: '系统工程师 (SE)', value: 'SE' },
  { label: '属地系统工程师 (LOCAL_CHIEF_SE)', value: 'LOCAL_CHIEF_SE' },
  { label: '开发人员 (DEVELOPER)', value: 'DEVELOPER' },
  { label: '测试人员 (TESTER)', value: 'TESTER' },
  { label: '首席架构师 (CHIEF_ARCHITECT)', value: 'CHIEF_ARCHITECT' },
  { label: '产品经理 (PRODUCT_PM)', value: 'PRODUCT_PM' },
  { label: '系统管理员 (ADMINISTRATOR)', value: 'ADMINISTRATOR' },
]

export const BRANCH_TYPE_OPTIONS: { label: string; value: BranchType }[] = [
  { label: 'HIONE开发分支', value: 'HIONE_DEV' },
  { label: 'HIONE主线分支', value: 'HIONE_MAIN' },
  { label: '商业版分支', value: 'COMMERCIAL' },
]

export const BRANCH_STATUS_OPTIONS: { label: string; value: BranchStatus }[] = [
  { label: '活跃', value: 'ACTIVE' },
  { label: '非活跃', value: 'INACTIVE' },
]

export const REVIEW_STATUS_OPTIONS: { label: string; value: ReviewStatus }[] = [
  { label: '待评审', value: 'PENDING' },
  { label: '已批准（鼠标点击）', value: 'APPROVED_WITH_MOUSE' },
  { label: '已批准并发布', value: 'APPROVED_AND_RELEASED' },
  { label: '已拒绝', value: 'REJECTED' },
  { label: '已归档', value: 'ARCHIVED' },
]

export const APPROVAL_STATUS_OPTIONS: { label: string; value: ApprovalStatus }[] = [
  { label: '待审批', value: 'PENDING' },
  { label: '已通过', value: 'APPROVED' },
  { label: '已拒绝', value: 'REJECTED' },
]

export const BUILD_STATUS_OPTIONS: { label: string; value: BuildStatus }[] = [
  { label: '待构建', value: 'PENDING' },
  { label: '构建中', value: 'BUILDING' },
  { label: '构建成功', value: 'SUCCESS' },
  { label: '构建失败', value: 'FAILED' },
]

export const TEST_STATUS_OPTIONS: { label: string; value: TestStatus }[] = [
  { label: '待测试', value: 'PENDING' },
  { label: '测试中', value: 'TESTING' },
  { label: '测试通过', value: 'PASSED' },
  { label: '测试失败', value: 'FAILED' },
]

export const PROBLEM_TYPE_OPTIONS: { label: string; value: ProblemType }[] = [
  { label: '渗透测试', value: 'PENETRATION' },
  { label: '稳定性', value: 'STABILITY' },
  { label: '性能', value: 'PERFORMANCE' },
  { label: '一致性', value: 'CONSISTENCY' },
]

export const IMPACT_FACTOR_OPTIONS: { label: string; value: ImpactFactor }[] = [
  { label: '功耗', value: 'POWER' },
  { label: '性能', value: 'PERFORMANCE' },
  { label: '安全性', value: 'SECURITY' },
]

export const STATUS_COLORS: Record<string, string> = {
  PENDING: 'blue',
  APPROVED: 'green',
  APPROVED_WITH_MOUSE: 'green',
  APPROVED_AND_RELEASED: 'green',
  REJECTED: 'red',
  ARCHIVED: 'default',
  BUILDING: 'orange',
  SUCCESS: 'green',
  FAILED: 'red',
  TESTING: 'orange',
  PASSED: 'green',
  ACTIVE: 'green',
  INACTIVE: 'default',
}
