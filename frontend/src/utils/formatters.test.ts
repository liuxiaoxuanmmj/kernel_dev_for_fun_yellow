/**
 * formatters 工具函数单元测试
 * 对应 Commit: dad7a5bb - 修复日期显示不正确
 *
 * 注：setupTests.ts 中对 dayjs 存在全局 mock，本文件需要真实的 dayjs 行为，
 * 因此通过 jest.unmock('dayjs') 恢复原始实现。
 *
 * 重点验证 formatDateOnly 在移除 UTC 转换后的本地时间格式化行为，
 * 确保：
 * 1. 纯日期字段（plannedCommercialReviewDate、plannedMainReviewDate 等）显示正确；
 * 2. 带时区的 ISO 时间字符串（createdAt、reviewTime 等）按本地时区显示，
 *    避免因 UTC 格式化导致的跨天显示错误（如 UTC 19日 16:00 在北京时间应为 20日 00:00）。
 */

jest.unmock('dayjs')

import { formatDateOnly, formatDate } from './formatters'

describe('formatDateOnly', () => {
  /**
   * 空值防护：原函数对 undefined / null / '' 均返回占位符 '-'
   * 这是所有列表/详情页空日期的统一展示语义。
   */
  it('空值（undefined / null / 空字符串）应返回 "-"', () => {
    expect(formatDateOnly(undefined)).toBe('-')
    expect(formatDateOnly(null as any)).toBe('-')
    expect(formatDateOnly('')).toBe('-')
  })

  /**
   * 标准日期字符串：后端某些场景会直接返回 YYYY-MM-DD 格式（如导出版本），
   * 此时应原样输出日期部分。
   */
  it('标准 YYYY-MM-DD 字符串应原样返回日期部分', () => {
    expect(formatDateOnly('2026-04-20')).toBe('2026-04-20')
    expect(formatDateOnly('2028-02-29')).toBe('2028-02-29')
  })

  /**
   * 带 Z 的 UTC ISO 字符串：这是 Prisma DateTime 字段最常见的序列化格式。
   * 使用本地时间格式化后，应显示为用户所在时区的日期。
   * 例：UTC 2026-04-20 00:00:00Z = 北京时间 2026-04-20 08:00:00，日期仍为 20 日。
   */
  it('带 Z 的 UTC ISO 字符串应按本地时间显示日期', () => {
    expect(formatDateOnly('2026-04-20T00:00:00.000Z')).toBe('2026-04-20')
  })

  /**
   * 跨天边界场景（本次 Commit 的核心修复点）：
   * UTC 2026-04-19 16:00:00Z 对应的北京时间是 2026-04-20 00:00:00。
   * 旧实现使用 dayjs.utc(date).format('YYYY-MM-DD') 会输出 "2026-04-19"（UTC 日期），
   * 新实现使用本地时间格式化后应输出 "2026-04-20"，与用户感知一致。
   */
  it('跨天边界的 UTC 时间应按本地时间正确显示日期', () => {
    expect(formatDateOnly('2026-04-19T16:00:00.000Z')).toBe('2026-04-20')
  })

  /**
   * Date 对象输入：某些场景（如单元测试 Mock、前端本地构造）会直接传入 Date 实例。
   */
  it('Date 对象应按本地时间格式化', () => {
    const date = new Date('2026-04-20T00:00:00.000Z')
    expect(formatDateOnly(date)).toBe('2026-04-20')
  })

  /**
   * 带显式时区偏移的字符串：如后端返回 +08:00 格式，
   * dayjs 会正确解析并按本地时间输出日期。
   */
  it('带时区偏移的字符串应按本地时间解析并输出日期', () => {
    expect(formatDateOnly('2026-04-20T08:00:00+08:00')).toBe('2026-04-20')
  })
})

describe('formatDate', () => {
  /**
   * formatDate 用于需要展示时分秒的场景（如创建时间、更新时间）。
   * 它同样基于本地时间格式化，输出 YYYY-MM-DD HH:mm:ss。
   */
  it('空值应返回 "-"', () => {
    expect(formatDate(undefined)).toBe('-')
    expect(formatDate(null as any)).toBe('-')
    expect(formatDate('')).toBe('-')
  })

  it('应格式化为 YYYY-MM-DD HH:mm:ss 本地时间', () => {
    const result = formatDate('2026-04-20T08:30:00.000Z')
    // 由于各运行环境时区可能不同，仅验证格式规范性和日期前缀
    expect(result).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)
    // 在北京时间(CST+8)环境下应为 2026-04-20 16:30:00
    // 在 UTC 环境下应为 2026-04-20 08:30:00
    expect(result.startsWith('2026-04-20')).toBe(true)
  })
})
