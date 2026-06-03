/**
 * E2E 测试: 主干评审结论分支场景
 *
 * 1个用例：
 * - BS-001: 主干评审-仅带小白鼠（REVIEW_WITH_MOUSE_ONLY）
 *
 * 其他主干评审结论（MOUSE_REVIEW_APPROVED / MOUSE_REVIEW_REJECTED）已由 LC 系列覆盖。
 *
 * 核心业务规则：
 * - [2026-05-27] REVIEW_WITH_MOUSE_ONLY + 主干准出通过 → 与 APPROVED 同等对待
 *   若MR有关联商分分支，自动创建商分ReviewRecord，MR状态=COMMERCIAL_PENDING
 *   若MR无商分分支，MR状态=MOUSE_RELEASE_APPROVED
 */

import { test, expect } from '@playwright/test'
import { USERS } from './helpers/login.js'
import {
  setupTestEnvironment,
  apiLogin,
  deleteMR,
  generateMrUrl,
  generateVersionUrl,
  generateTestUrl,
  getReviewRecords,
  verifyMRStatus,
  verifyReviewRecords,
  prepareMRToMouseOnlyReleaseApproved,
} from './helpers/api-helper.js'

// 串行执行：避免并发时排班创建冲突导致偶发失败
test.describe.configure({ mode: 'serial' })

test.describe('主干评审结论分支场景', () => {
  let mrId: string
  let token: string

  test.beforeEach(async ({}, testInfo) => {
    testInfo.setTimeout(60000)
    await setupTestEnvironment()
    token = await apiLogin(USERS.testuser.email, USERS.testuser.password)
  })

  test.afterEach(async () => {
    if (mrId) await deleteMR(mrId, token)
  })

  /**
   * BS-001: 主干评审-仅带小白鼠
   *
   * 操作：localchiefse选择"仅带小白鼠"，architect创建准出记录（全部准出）
   * 预期：
   * - [2026-05-27] MR有关联商分分支时，自动创建商分ReviewRecord
   * - MR状态=COMMERCIAL_PENDING（有商分分支）或 MOUSE_RELEASE_APPROVED（无商分分支）
   */
  test('BS-001: 主干评审-仅带小白鼠', async () => {
    const { mrId, mrUrl, commercialBranchIds, testuserToken, devToken } =
      await prepareMRToMouseOnlyReleaseApproved()


    try {
      // [2026-05-27] 有商分分支时，REVIEW_WITH_MOUSE_ONLY 准出后自动创建商分评审
      await verifyMRStatus(mrId, devToken, 'COMMERCIAL_PENDING')

      // 验证：每个关联商分分支都有COMMERCIAL_PENDING评审记录
      const reviews = await getReviewRecords(mrId, devToken)
      for (const branchId of commercialBranchIds) {
        const branchRecords = reviews.filter(
          (r: any) => r.branchType === 'COMMERCIAL' && String(r.branchId) === branchId
        )
        const sorted = [...branchRecords].sort((a: any, b: any) => Number(b.id) - Number(a.id))
        expect(sorted.length).toBeGreaterThan(0)
        expect(sorted[0].status).toBe('COMMERCIAL_PENDING')
      }

    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })
})
