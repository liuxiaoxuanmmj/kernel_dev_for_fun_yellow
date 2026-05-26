import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'

dayjs.extend(utc)
import { STATUS_COLORS, BRANCH_TYPE_OPTIONS, REVIEW_STATUS_OPTIONS, APPROVAL_STATUS_OPTIONS, BUILD_STATUS_OPTIONS, TEST_STATUS_OPTIONS, MR_TYPE_OPTIONS, IMPACT_FACTOR_OPTIONS } from './constants'
import { ROLE_OPTIONS } from './roleMapping'

/**
 * 将时间戳转换为 UTC+8 时间格式（YYYY-MM-DD HH:mm:ss）
 * 后端返回的时间通常是 UTC 时间（如 2026-04-24T16:00:00.000Z），
 * 需要转换为 UTC+8 时区显示，确保所有用户看到一致的时间。
 */
export function formatDate(date: string | Date | undefined): string {
  if (!date) return '-'
  return dayjs.utc(date).utcOffset(8).format('YYYY-MM-DD HH:mm:ss')
}

/**
 * 将时间戳转换为 UTC+8 时间格式（YYYY-MM-DD HH:mm）
 */
export function formatDateTime(date: string | Date | undefined): string {
  if (!date) return '-'
  return dayjs.utc(date).utcOffset(8).format('YYYY-MM-DD HH:mm')
}

/**
 * 仅显示日期部分（YYYY-MM-DD），使用 UTC+8 时区。
 */
export function formatDateOnly(date: string | Date | undefined): string {
  if (!date) return '-'
  return dayjs.utc(date).utcOffset(8).format('YYYY-MM-DD')
}

export function getStatusColor(status: string): string {
  return STATUS_COLORS[status] || 'default'
}

export function formatStatus(status: string): string {
  const statusMap: Record<string, string> = {
    PENDING: '待处理',
    APPROVED: '已通过',
    REJECTED: '已拒绝',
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

export function formatArOrDtsNumbers(numbers: string[]): string {
  if (!numbers || numbers.length === 0) return '-'
  return numbers.join(', ')
}



export function formatMRTypes(types: string[] | undefined): string {
  if (!types || types.length === 0) return '-'
  return types.map(type => {
    const option = MR_TYPE_OPTIONS.find(opt => opt.value === type)
    return option?.label || type
  }).join(', ')
}

/**
 * 将影响因素枚举数组格式化为中文标签字符串
 * @param factors 影响因素枚举值数组（如 ['POWER', 'PERFORMANCE']）
 * @returns 中文标签拼接字符串（如 '功耗, 性能'），空值返回 '-'
 */
export function formatImpactFactors(factors: string[] | undefined): string {
  if (!factors || factors.length === 0) return '-'
  return factors.map(factor => {
    const option = IMPACT_FACTOR_OPTIONS.find(opt => opt.value === factor)
    return option?.label || factor
  }).join(', ')
}
