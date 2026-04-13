import type { BranchType, BranchStatus, ReviewStatus, ApprovalStatus, BuildStatus, TestStatus, MRType } from '../types'

export const BRANCH_TYPE_OPTIONS: { label: string; value: BranchType }[] = [
  { label: 'HIONE开发分支', value: 'HIONE_DEV' },
  { label: 'HIONE主线分支', value: 'HIONE_MAIN' },
  { label: '商业版分支', value: 'COMMERCIAL' },
  { label: '内部分支', value: 'INTERNAL' },
]

export const BRANCH_STATUS_OPTIONS: { label: string; value: BranchStatus }[] = [
  { label: '活跃', value: 'ACTIVE' },
  { label: '非活跃', value: 'INACTIVE' },
]

export const REVIEW_STATUS_OPTIONS: { label: string; value: ReviewStatus }[] = [
  { label: '主干待评审', value: 'PENDING' },
  { label: '小白鼠评审通过', value: 'MOUSE_REVIEW_APPROVED' },
  { label: '小白鼠评审拒绝', value: 'MOUSE_REVIEW_REJECTED' },
  { label: '评审仅带小白鼠', value: 'REVIEW_WITH_MOUSE_ONLY' },
  { label: '主干小白鼠准出', value: 'MOUSE_WAIT_RELEASE' },
  { label: '主干小白鼠准出拒绝', value: 'MOUSE_RELEASE_REJECTED' },
  { label: '主干小白鼠准出通过', value: 'MOUSE_RELEASE_APPROVED' },
  { label: '主干小白鼠准出部分通过', value: 'MOUSE_RELEASE_PARTIAL_APPROVED' },
  { label: '商分待评审', value: 'COMMERCIAL_PENDING' },
  { label: '商分评审通过', value: 'COMMERCIAL_REVIEW_APPROVED' },
  { label: '商分评审拒绝', value: 'COMMERCIAL_REVIEW_REJECTED' },
  { label: '商分评审部分通过', value: 'COMMERCIAL_REVIEW_PARTIAL_APPROVED' },
  { label: '商分小白鼠准出', value: 'COMMERCIAL_MOUSE_WAIT_RELEASE' },
  { label: '商分小白鼠准出拒绝', value: 'COMMERCIAL_MOUSE_RELEASE_REJECTED' },
  { label: '商分小白鼠准出通过', value: 'COMMERCIAL_MOUSE_RELEASE_APPROVED' },
  { label: '商分小白鼠部分准出通过', value: 'COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED' },
  { label: '已归档', value: 'ARCHIVED' },
]

// 商分评审状态选项（只包含商分相关状态）
export const COMMERCIAL_REVIEW_STATUS_OPTIONS: { label: string; value: ReviewStatus }[] = [
  { label: '商分待评审', value: 'COMMERCIAL_PENDING' },
  { label: '商分评审通过', value: 'COMMERCIAL_REVIEW_APPROVED' },
  { label: '商分评审拒绝', value: 'COMMERCIAL_REVIEW_REJECTED' },
  { label: '商分评审部分通过', value: 'COMMERCIAL_REVIEW_PARTIAL_APPROVED' },
  { label: '商分小白鼠准出', value: 'COMMERCIAL_MOUSE_WAIT_RELEASE' },
  { label: '商分小白鼠准出拒绝', value: 'COMMERCIAL_MOUSE_RELEASE_REJECTED' },
  { label: '商分小白鼠准出通过', value: 'COMMERCIAL_MOUSE_RELEASE_APPROVED' },
  { label: '商分小白鼠部分准出通过', value: 'COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED' },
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

export const IMPACT_FACTOR_OPTIONS: { label: string; value: string }[] = [
  { label: '功耗', value: 'POWER' },
  { label: '性能', value: 'PERFORMANCE' },
  { label: '安全性', value: 'SECURITY' },
  { label: '兼容性', value: 'COMPATIBILITY' },
  { label: '一致性', value: 'CONSISTENCY' },
]

export const TEST_TYPE_OPTIONS: { label: string; value: string }[] = [
  { label: 'cida测试', value: 'CIDA' },
  { label: '数据一致性测试', value: 'CONSIST' },
  { label: '长时运行测试', value: 'LONG_RUN' },
  { label: '微性能测试', value: 'MICRO_PERF' },
  { label: '系统功能测试', value: 'SYSTEM_FUNC' },
  { label: '系统稳定性测试', value: 'SYSTEM_STABILITY' },
  { label: '系统性能测试', value: 'SYSTEM_PERF' },
  { label: '兼容性测试', value: 'COMPATIBILITY' },
  { label: '模糊测试', value: 'FUZZING' },
  { label: '模块测试', value: 'MODULE' },
]

export const MR_TYPE_OPTIONS: { label: string; value: MRType }[] = [
  { label: '性能优化', value: 'PERFORMANCE_OPTIMIZATION' },
  { label: '功耗优化', value: 'POWER_OPTIMIZATION' },
  { label: '特性补齐', value: 'FEATURE_COMPLETION' },
  { label: '问题修复', value: 'BUGFIX' },
  { label: '其他', value: 'OTHER' },
]





export const STATUS_COLORS: Record<string, string> = {
  PENDING: 'blue',
  MOUSE_REVIEW_APPROVED: 'green',
  MOUSE_REVIEW_REJECTED: 'red',
  REVIEW_WITH_MOUSE_ONLY: 'orange',
  MOUSE_WAIT_RELEASE: 'green',
  MOUSE_RELEASE_REJECTED: 'red',
  MOUSE_RELEASE_APPROVED: 'green',
  MOUSE_RELEASE_PARTIAL_APPROVED: 'orange',
  COMMERCIAL_PENDING: 'blue',
  COMMERCIAL_REVIEW_APPROVED: 'green',
  COMMERCIAL_REVIEW_REJECTED: 'red',
  COMMERCIAL_REVIEW_PARTIAL_APPROVED: 'orange',
  COMMERCIAL_MOUSE_WAIT_RELEASE: 'green',
  COMMERCIAL_MOUSE_RELEASE_REJECTED: 'red',
  COMMERCIAL_MOUSE_RELEASE_APPROVED: 'green',
  COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED: 'orange',
  ARCHIVED: 'default',
  BUILDING: 'orange',
  SUCCESS: 'green',
  FAILED: 'red',
  TESTING: 'orange',
  PASSED: 'green',
  ACTIVE: 'green',
  INACTIVE: 'default',
}
