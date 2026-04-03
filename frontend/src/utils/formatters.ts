import dayjs from 'dayjs'
import utc from 'dayjs/plugin/utc'

// 启用 UTC 插件，用于纯日期字段的格式化，避免本地时区转换导致日期错位
// 例：后端返回 2024-02-15T23:19:54Z，若用本地时区(+8)会显示为 2024-02-16
dayjs.extend(utc)
import { STATUS_COLORS, BRANCH_TYPE_OPTIONS, REVIEW_STATUS_OPTIONS, APPROVAL_STATUS_OPTIONS, BUILD_STATUS_OPTIONS, TEST_STATUS_OPTIONS, MR_TYPE_OPTIONS } from './constants'
import { ROLE_OPTIONS } from './roleMapping'

export function formatDate(date: string | Date | undefined): string {
  if (!date) return '-'
  return dayjs(date).format('YYYY-MM-DD HH:mm:ss')
}

/**
 * 仅显示日期部分（YYYY-MM-DD）。
 * 使用 UTC 格式化，确保与数据库中 timestamp without time zone 的日期语义一致，
 * 防止因本地时区转换而出现跨天显示错误。
 */
export function formatDateOnly(date: string | Date | undefined): string {
  if (!date) return '-'
  return dayjs.utc(date).format('YYYY-MM-DD')
}

export function getStatusColor(status: string): string {
  return STATUS_COLORS[status] || 'default'
}

export function formatStatus(status: string): string {
  const statusMap: Record<string, string> = {
    PENDING: '待处理',
    APPROVED: '已通过',
    MOUSE_REVIEW_APPROVED: '小白鼠评审通过',
    MOUSE_REVIEW_REJECTED: '小白鼠评审拒绝',
    REVIEW_WITH_MOUSE_ONLY: '评审仅带小白鼠',
    MOUSE_READY_TO_EXIT: '小白鼠准出',
    COMMERCIAL_PENDING: '商分待评审',
    MOUSE_EXIT_REJECTED: '小白鼠准出拒绝',
    COMMERCIAL_REVIEW_APPROVED: '商分评审通过',
    COMMERCIAL_REVIEW_REJECTED: '商分评审拒绝',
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
