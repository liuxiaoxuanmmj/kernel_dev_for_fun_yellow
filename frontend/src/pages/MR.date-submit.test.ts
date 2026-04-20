/**
 * MR 页面表单提交数据转换逻辑单元测试
 * 对应 Commit: dad7a5bb - 修复日期显示不正确
 *
 * 本文件不复现完整的 MR.tsx 组件（避免 import.meta.env 在 Jest 中解析失败），
 * 而是独立测试 submitData 构造过程中，日期字段从 dayjs 对象转为 YYYY-MM-DD 的核心逻辑。
 *
 * 原代码逻辑（MR.tsx 第 422-423 行）：
 *   plannedCommercialReviewDate: values.plannedCommercialReviewDate
 *     ? values.plannedCommercialReviewDate.format('YYYY-MM-DD')
 *     : null,
 *   plannedMainReviewDate: values.plannedMainReviewDate
 *     ? values.plannedMainReviewDate.format('YYYY-MM-DD')
 *     : null,
 *
 * 注：setupTests.ts 中对 dayjs 存在全局 mock，本文件需要真实的 dayjs 行为，
 * 因此通过 jest.unmock('dayjs') 恢复原始实现。
 */

jest.unmock('dayjs')

import dayjs from 'dayjs'

/**
 * 复现 MR.tsx 中 plannedCommercialReviewDate / plannedMainReviewDate 的转换函数。
 * Ant Design 6.x DatePicker 返回的是 dayjs 对象（本地时区 00:00:00），
 * 通过 format('YYYY-MM-DD') 可直接得到纯日期字符串，彻底消除 toISOString() 带来的时区偏差。
 */
function convertPlannedDate(dateValue: dayjs.Dayjs | null | undefined): string | null {
  if (!dateValue) return null
  return dateValue.format('YYYY-MM-DD')
}

describe('MR 表单日期提交转换逻辑', () => {
  /**
   * 核心正向用例：用户在前端 DatePicker 选择 2026-04-20 后，
   * 提交到后端的格式必须是 "2026-04-20"，不能是 "2026-04-19T16:00:00.000Z"。
   */
  it('dayjs 对象应转换为 YYYY-MM-DD 纯日期字符串', () => {
    const date = dayjs('2026-04-20')
    expect(convertPlannedDate(date)).toBe('2026-04-20')
  })

  /**
   * 空值处理：用户未选择日期时，前端提交 null，便于后端识别为"未提供"。
   */
  it('null 值应转换为 null', () => {
    expect(convertPlannedDate(null)).toBeNull()
  })

  it('undefined 值应转换为 null', () => {
    expect(convertPlannedDate(undefined)).toBeNull()
  })

  /**
   * 格式安全性验证：确保结果中不含时间部分和时区标识。
   * 这是与旧实现（toISOString）的本质区别，也是修复时区问题的关键。
   */
  it('结果不应包含时间部分和时区信息', () => {
    // 模拟用户通过 DatePicker 选择本地日期 2026-04-20（含 +08:00 时区信息）
    const date = dayjs('2026-04-20T00:00:00+08:00')
    const result = convertPlannedDate(date)

    expect(result).toBe('2026-04-20')
    // 确保不是 ISO 8601 格式（如 2026-04-19T16:00:00.000Z）
    expect(result?.includes('T')).toBe(false)
    expect(result?.includes('Z')).toBe(false)
    expect(result?.includes('+')).toBe(false)
  })

  /**
   * 边界日期：月末、年末、闰年 2 月 29 日均应正确输出。
   */
  it('月末日期应正确格式化', () => {
    expect(convertPlannedDate(dayjs('2026-01-31'))).toBe('2026-01-31')
    expect(convertPlannedDate(dayjs('2026-02-28'))).toBe('2026-02-28')
    expect(convertPlannedDate(dayjs('2026-12-31'))).toBe('2026-12-31')
  })

  it('闰年 2 月 29 日应正确格式化', () => {
    expect(convertPlannedDate(dayjs('2028-02-29'))).toBe('2028-02-29')
  })

  /**
   * 跨天场景：选择北京时间 2026-04-20 00:00（对应 UTC 2026-04-19 16:00），
   * 旧 toISOString 会输出 "2026-04-19T16:00:00.000Z"，可能导致后端存为 4 月 19 日；
   * 新 format('YYYY-MM-DD') 稳定输出 "2026-04-20"，与用户选择完全一致。
   */
  it('跨天边界日期（UTC 前一天）应输出用户选择的本地日期', () => {
    // dayjs 解析带时区字符串后，format('YYYY-MM-DD') 按本地时间输出
    const date = dayjs('2026-04-20T00:00:00+08:00')
    expect(convertPlannedDate(date)).toBe('2026-04-20')
  })
})
