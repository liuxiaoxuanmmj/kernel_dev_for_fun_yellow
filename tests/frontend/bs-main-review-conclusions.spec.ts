/**
 * E2E 测试: 主干评审结论分支场景
 *
 * 1个用例：
 * - BS-001: 主干评审-仅带小白鼠（REVIEW_WITH_MOUSE_ONLY）
 *
 * 其他主干评审结论（MOUSE_REVIEW_APPROVED / MOUSE_REVIEW_REJECTED）已由 LC 系列覆盖。
 *
 * 核心业务规则：
 * - REVIEW_WITH_MOUSE_ONLY + 主干准出通过 → MR状态=MOUSE_RELEASE_APPROVED，不创建商分ReviewRecord
 * - 即使MR关联了商分分支，REVIEW_WITH_MOUSE_ONLY 也不会触发商分评审流程
 */

import { test, expect } from '@playwright/test'
import { USERS } from './helpers/login.js'
import {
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
  test.beforeEach(async ({}, testInfo) => {
    testInfo.setTimeout(60000)
  })

  /**
   * BS-001: 主干评审-仅带小白鼠
   *
   * 操作：localchiefse选择"仅带小白鼠"，architect创建准出记录（全部准出）
   * 预期：
   * - MRRecord.reviewStatus = MOUSE_RELEASE_APPROVED 主干小白鼠准出通过
   * - 无商分ReviewRecord（REVIEW_WITH_MOUSE_ONLY不触发商分评审）
   */
  test('BS-001: 主干评审-仅带小白鼠', async () => {
    const { mrId, mrUrl, testuserToken, devToken } =
      await prepareMRToMouseOnlyReleaseApproved()

    try {
      // 验证：MR状态=MOUSE_RELEASE_APPROVED 主干小白鼠准出通过
      await verifyMRStatus(mrId, devToken, 'MOUSE_RELEASE_APPROVED')

      // 验证：无商分ReviewRecord（REVIEW_WITH_MOUSE_ONLY不触发商分评审）
      const reviews = await getReviewRecords(mrId, devToken)
      const commercialReviews = reviews.filter((r: any) => r.branchType === 'COMMERCIAL')
      expect(commercialReviews.length).toBe(0)

    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })
})
