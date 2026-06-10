/**
 * MR 穿梭框项
 * 用于三栏拖拽穿梭框，记录每个 MR 当前所在的区域
 */
export interface MrTransferItem {
  /** MR 唯一标识 */
  key: string
  /** MR 描述 */
  description: string
  /** MR 链接 */
  mrUrl: string
  /** 创建人姓名 */
  username: string
  /** 创建人工号 */
  userId: string
  /** 当前所在区域：left=未分配 allowed=允许准出 rejected=拒绝准出 */
  zone: 'left' | 'allowed' | 'rejected'
}

/**
 * 根据三栏穿梭框的 MR 分布自动判断准出结果。
 *
 * 规则：
 * - allowed 有、rejected 无 → ALL_ALLOWED（全部允许）
 * - allowed 无、rejected 有 → ALL_REJECTED（全部拒绝）
 * - allowed 有、rejected 有 → PARTIAL_ALLOWED（部分准出）
 * - allowed 无、rejected 无 → null（未分配任何 MR，禁止提交）
 *
 * @param items MR 穿梭框数据列表
 * @returns 准出结果枚举值，或 null 表示未分配
 */
export function computeExportStatus(
  items: MrTransferItem[],
): 'ALL_ALLOWED' | 'PARTIAL_ALLOWED' | 'ALL_REJECTED' | null {
  const allowedCount = items.filter((m) => m.zone === 'allowed').length
  const rejectedCount = items.filter((m) => m.zone === 'rejected').length

  if (allowedCount > 0 && rejectedCount === 0) return 'ALL_ALLOWED'
  if (allowedCount === 0 && rejectedCount > 0) return 'ALL_REJECTED'
  if (allowedCount > 0 && rejectedCount > 0) return 'PARTIAL_ALLOWED'
  return null
}

/**
 * 从 MR URL 中提取 change_id 参数。
 *
 * 支持 URL 格式：
 * - https://host/path?change_id=xxx
 * - https://host/path#/route?change_id=xxx
 *
 * @param mrUrl MR 链接
 * @returns change_id 值，若不存在则返回 null
 */
export function extractChangeId(mrUrl: string): string | null {
  const match = mrUrl.match(/[?&]change_id=([^&]+)/)
  return match ? match[1] : null
}
