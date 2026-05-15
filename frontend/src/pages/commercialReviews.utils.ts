import type { Review } from '../types'

/**
 * 组装商分评审导出 Excel 的 AOA 数据（Array of Arrays）
 *
 * 设计原则：
 * - 单一职责：本函数只负责数据映射与分组，不处理文件 I/O 或网络请求
 * - 按分支（ReviewBranch.name）分组，每个分支一个 sheet
 * - 便于单元测试覆盖数据映射逻辑
 *
 * [2026-05-15] 提取为独立函数
 */

/**
 * Excel 表头定义
 * 与主干评审导出不同，商分评审包含 9 列：
 * IDx、问题单、问题描述、责任人、模块、MR链接、评审结论、说明、备注
 */
const EXPORT_HEADERS = ['IDx', '问题单', '问题描述', '责任人', '模块', 'MR链接', '评审结论', '说明', '备注']

/**
 * 提取问题单号字符串
 * @param mr - MRRecord 对象
 * @returns 多个问题单用换行符拼接；没有则返回 "待提"
 */
function extractProblemNumbers(mr: any): string {
  if (mr?.arOrDtsNumbers?.length) {
    return mr.arOrDtsNumbers.join('\n')
  }
  return '待提'
}

/**
 * 提取责任人字符串
 * @param mr - MRRecord 对象
 * @returns 格式：username + 空格 + id；无用户信息则回退 createdBy
 */
function extractResponsiblePerson(mr: any): string {
  if (mr?.User) {
    return `${mr.User.username} ${mr.User.id}`
  }
  return mr?.createdBy || ''
}

/**
 * 提取对应分支的 MR 链接
 * @param mr - MRRecord 对象
 * @param branchId - 分支 ID
 * @returns 优先从 otherMrUrls 中取对应分支的链接，否则回退主 mrUrl
 */
function extractBranchMrUrl(mr: any, branchId: string | undefined): string {
  if (branchId && mr?.otherMrUrls) {
    const branchUrl = mr.otherMrUrls[branchId]
    if (branchUrl) {
      return branchUrl
    }
  }
  return mr?.mrUrl || ''
}

/**
 * 将单条 Review 记录映射为 Excel 行数据
 * @param item - 评审记录
 * @param index - 当前 sheet 内的自增序号（从 0 开始）
 * @returns 一行 9 列的数据数组
 */
function mapReviewToRow(item: Review & { MRRecord?: any }, index: number): any[] {
  const mr = item.MRRecord
  const problemNumbers = extractProblemNumbers(mr)
  const responsiblePerson = extractResponsiblePerson(mr)
  const mrLink = extractBranchMrUrl(mr, item.branchId)

  return [
    index + 1,           // IDx：从 1 开始自增
    problemNumbers,      // 问题单
    mr?.description || '', // 问题描述
    responsiblePerson,   // 责任人
    '',                  // 模块：先空着，待后续业务补充
    mrLink,              // MR链接
    item.content || '',  // 评审结论：商分评审意见
    '',                  // 说明：留空
    '',                  // 备注：留空
  ]
}

/**
 * 按分支名称对评审记录进行分组
 * @param data - 评审记录数组
 * @returns Map<分支名称, 评审记录数组>
 */
function groupByBranch(data: (Review & { MRRecord?: any })[]): Map<string, typeof data> {
  const groups = new Map<string, typeof data>()

  for (const item of data) {
    // 使用分支名称作为分组键；无分支信息时归入兜底分组
    const branchName = item.ReviewBranch?.name || '未分配分支'
    if (!groups.has(branchName)) {
      groups.set(branchName, [])
    }
    groups.get(branchName)!.push(item)
  }

  return groups
}

/**
 * 组装商分评审导出 Excel 数据
 *
 * @param data - 后端返回的商分评审记录数组（已包含 MRRecord 关联数据）
 * @returns 以 sheet 名称为键、AOA 数据为值的对象
 *
 * 使用示例：
 * ```ts
 * const sheets = buildCommercialReviewExportSheets(data)
 * const workbook = XLSX.utils.book_new()
 * for (const [sheetName, aoa] of Object.entries(sheets)) {
 *   const worksheet = XLSX.utils.aoa_to_sheet(aoa)
 *   XLSX.utils.book_append_sheet(workbook, worksheet, sheetName)
 * }
 * XLSX.writeFile(workbook, '商分评审.xlsx')
 * ```
 */
export function buildCommercialReviewExportSheets(
  data: (Review & { MRRecord?: any })[],
): Record<string, any[][]> {
  // 按分支分组
  const groups = groupByBranch(data)
  const sheets: Record<string, any[][]> = {}

  for (const [branchName, items] of groups) {
    // 将分组内的记录映射为行数据
    const rows = items.map((item, index) => mapReviewToRow(item, index))
    sheets[branchName] = [EXPORT_HEADERS, ...rows]
  }

  return sheets
}
