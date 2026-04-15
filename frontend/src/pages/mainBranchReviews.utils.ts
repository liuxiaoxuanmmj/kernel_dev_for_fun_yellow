import dayjs from 'dayjs'
import type { Review } from '../types'

/**
 * 组装主干评审导出 Excel 的 AOA 数据（Array of Arrays）
 * 便于单元测试覆盖数据映射逻辑
 *
 * [2026-04-15] 提取为独立函数
 */
export function buildMainBranchReviewExportRows(data: (Review & { MRRecord?: any })[]) {
  const headers = ['IDx', '问题单', '修改描述', 'MR链接', '责任人', '模块', '评审记录']
  const rows = data.map((item, index) => {
    const mr = item.MRRecord
    // 问题单：多个用 \n 换行；没有则显示“待提”
    const problemNumbers = mr?.arOrDtsNumbers?.length
      ? mr.arOrDtsNumbers.join('\n')
      : '待提'
    // 责任人：优先 User.username + 空格 + id，否则回退 createdBy
    const responsiblePerson = mr?.User
      ? `${mr.User.username} ${mr.User.id}`
      : (mr?.createdBy || '')
    // 评审记录：reviewTime 格式化为 YYYYMMDD + 中文冒号 + content
    const reviewRecordText = item.reviewTime
      ? `${dayjs(item.reviewTime).format('YYYYMMDD')}：${item.content || ''}`
      : ''
    return [
      index + 1,
      problemNumbers,
      mr?.description || '',
      mr?.mrUrl || '',
      responsiblePerson,
      '', // 模块：先空着
      reviewRecordText,
    ]
  })
  return [headers, ...rows]
}
