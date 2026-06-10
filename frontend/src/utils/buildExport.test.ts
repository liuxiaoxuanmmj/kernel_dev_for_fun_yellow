import { computeExportStatus, extractChangeId, type MrTransferItem } from './buildExport'

// ============================================================
// computeExportStatus 测试
// ============================================================
describe('computeExportStatus', () => {
  const makeItems = (
    left: number,
    allowed: number,
    rejected: number,
  ): MrTransferItem[] => {
    const items: MrTransferItem[] = []
    for (let i = 0; i < left; i++) {
      items.push({
        key: `left_${i}`,
        description: 'desc',
        mrUrl: 'http://example.com/mr/1',
        username: 'user',
        userId: 'u1',
        zone: 'left',
      })
    }
    for (let i = 0; i < allowed; i++) {
      items.push({
        key: `allowed_${i}`,
        description: 'desc',
        mrUrl: 'http://example.com/mr/1',
        username: 'user',
        userId: 'u1',
        zone: 'allowed',
      })
    }
    for (let i = 0; i < rejected; i++) {
      items.push({
        key: `rejected_${i}`,
        description: 'desc',
        mrUrl: 'http://example.com/mr/1',
        username: 'user',
        userId: 'u1',
        zone: 'rejected',
      })
    }
    return items
  }

  it('全部在 left → null', () => {
    expect(computeExportStatus(makeItems(5, 0, 0))).toBeNull()
  })

  it('全部在 left（空数组） → null', () => {
    expect(computeExportStatus([])).toBeNull()
  })

  it('allowed 有、rejected 无 → ALL_ALLOWED', () => {
    expect(computeExportStatus(makeItems(3, 2, 0))).toBe('ALL_ALLOWED')
    expect(computeExportStatus(makeItems(0, 1, 0))).toBe('ALL_ALLOWED')
    expect(computeExportStatus(makeItems(0, 5, 0))).toBe('ALL_ALLOWED')
  })

  it('allowed 无、rejected 有 → ALL_REJECTED', () => {
    expect(computeExportStatus(makeItems(3, 0, 2))).toBe('ALL_REJECTED')
    expect(computeExportStatus(makeItems(0, 0, 1))).toBe('ALL_REJECTED')
    expect(computeExportStatus(makeItems(0, 0, 5))).toBe('ALL_REJECTED')
  })

  it('allowed 有、rejected 有 → PARTIAL_ALLOWED', () => {
    expect(computeExportStatus(makeItems(1, 1, 1))).toBe('PARTIAL_ALLOWED')
    expect(computeExportStatus(makeItems(0, 2, 3))).toBe('PARTIAL_ALLOWED')
    expect(computeExportStatus(makeItems(5, 1, 1))).toBe('PARTIAL_ALLOWED')
  })
})

// ============================================================
// extractChangeId 测试
// ============================================================
describe('extractChangeId', () => {
  it('标准 URL 中应提取 change_id', () => {
    expect(
      extractChangeId('https://kirin-ci.hisi.huawei.com/#/report/report?change_id=AbCdEf123'),
    ).toBe('AbCdEf123')
  })

  it('无 hash 的 URL 中应提取 change_id', () => {
    expect(
      extractChangeId('https://example.com/api?change_id=xyz789'),
    ).toBe('xyz789')
  })

  it('多个查询参数中应正确提取 change_id', () => {
    expect(
      extractChangeId(
        'https://example.com/api?foo=bar&change_id=multi_param_123&baz=qux',
      ),
    ).toBe('multi_param_123')
  })

  it('URL 中无 change_id 时应返回 null', () => {
    expect(extractChangeId('https://example.com/api')).toBeNull()
    expect(extractChangeId('https://example.com/api?foo=bar')).toBeNull()
  })

  it('空字符串应返回 null', () => {
    expect(extractChangeId('')).toBeNull()
  })

  it('41 位 change_id（生产环境格式）应正确提取', () => {
    const longId = 'BuYCzuQyGzN8Pq6jZRDm4dDn5L7MxAh1N7uFizvEP'
    expect(
      extractChangeId(
        `https://kirin-ci.hisi.huawei.com/#/report/report?change_id=${longId}`,
      ),
    ).toBe(longId)
  })
})
