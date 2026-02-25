import dayjs from 'dayjs'
import { STATUS_COLORS, ROLE_OPTIONS, BRANCH_TYPE_OPTIONS, REVIEW_STATUS_OPTIONS, APPROVAL_STATUS_OPTIONS, BUILD_STATUS_OPTIONS, TEST_STATUS_OPTIONS, PROBLEM_TYPE_OPTIONS, IMPACT_FACTOR_OPTIONS } from './constants'

export function formatDate(date: string | Date | undefined): string {
  if (!date) return '-'
  return dayjs(date).format('YYYY-MM-DD HH:mm:ss')
}

export function formatDateOnly(date: string | Date | undefined): string {
  if (!date) return '-'
  return dayjs(date).format('YYYY-MM-DD')
}

export function getStatusColor(status: string): string {
  return STATUS_COLORS[status] || 'default'
}

export function formatStatus(status: string): string {
  const statusMap: Record<string, string> = {
    PENDING: '待处理',
    APPROVED: '已通过',
    APPROVED_WITH_MOUSE: '已批准（鼠标点击）',
    APPROVED_AND_RELEASED: '已批准并发布',
    REJECTED: '已拒绝',
    ARCHIVED: '已归档',
    BUILDING: '构建中',
    SUCCESS: '成功',
    FAILED: '失败',
    TESTING: '测试中',
    PASSED: '通过',
    ACTIVE: '活跃',
    INACTIVE: '非活跃',
  }
  return statusMap[status] || status
}

export function formatRole(role: string): string {
  const option = ROLE_OPTIONS.find(opt => opt.value === role)
  return option?.label || role
}

export function formatBranchType(type: string): string {
  const option = BRANCH_TYPE_OPTIONS.find(opt => opt.value === type)
  return option?.label || type
}

export function formatReviewStatus(status: string): string {
  const option = REVIEW_STATUS_OPTIONS.find(opt => opt.value === status)
  return option?.label || formatStatus(status)
}

export function formatApprovalStatus(status: string): string {
  const option = APPROVAL_STATUS_OPTIONS.find(opt => opt.value === status)
  return option?.label || formatStatus(status)
}

export function formatBuildStatus(status: string): string {
  const option = BUILD_STATUS_OPTIONS.find(opt => opt.value === status)
  return option?.label || formatStatus(status)
}

export function formatTestStatus(status: string): string {
  const option = TEST_STATUS_OPTIONS.find(opt => opt.value === status)
  return option?.label || formatStatus(status)
}

export function formatProblemType(type: string): string {
  const option = PROBLEM_TYPE_OPTIONS.find(opt => opt.value === type)
  return option?.label || type
}

export function formatImpactFactor(factor: string): string {
  const option = IMPACT_FACTOR_OPTIONS.find(opt => opt.value === factor)
  return option?.label || factor
}

export function formatImpactFactors(factors: string[]): string {
  if (!factors || factors.length === 0) return '-'
  return factors.map(formatImpactFactor).join(', ')
}

export function formatArOrDtsNumbers(numbers: string[]): string {
  if (!numbers || numbers.length === 0) return '-'
  return numbers.join(', ')
}
