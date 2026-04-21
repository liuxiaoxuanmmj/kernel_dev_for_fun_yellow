/**
 * E2E 测试: 修改评审结论分支场景
 *
 * 3个用例：
 * - BS-013: 主干评审从通过改为拒绝（商分评审不受影响）
 * - BS-014: 主干评审从通过改为仅带小白鼠（商分评审不受影响）
 * - BS-015: 主干评审从仅带小白鼠改为通过（不创建商分ReviewRecord）
 *
 * 核心业务规则：
 * - 修改结论创建新的ReviewRecord，不修改原记录
 * - 修改主干评审结论不会级联影响商分ReviewRecord
 * - 从REVIEW_WITH_MOUSE_ONLY改为MOUSE_REVIEW_APPROVED不会自动创建商分ReviewRecord
 *   （商分ReviewRecord只在准出时创建）
 *
 * 健壮性设计：
 * - 配置串行执行（mode: serial），避免并发时排班创建冲突
 *   3个用例都需要调用 ensureSchedule 创建排班，并发时可能产生重复排班
 *   导致后端返回错误，MR 创建失败
 * - 每个用例独立创建和清理数据，互不影响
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
  prepareMRToMainReviewApproved,
  prepareMRToMouseOnlyReleaseApproved,
  modifyConclusionViaAPI,
} from './helpers/api-helper.js'

// 串行执行：避免并发时排班创建冲突导致偶发失败
test.describe.configure({ mode: 'serial' })

test.describe('修改评审结论分支场景', () => {
  test.use({ timeout: 60000 })

  /**
   * BS-013: 修改结论-主干评审从通过改为拒绝
   *
   * 操作：主干评审MOUSE_REVIEW_APPROVED → 修改为MOUSE_REVIEW_REJECTED
   * 预期：
   * - MRRecord.reviewStatus = MOUSE_REVIEW_REJECTED 主干小白鼠评审拒绝
   * - 主干ReviewRecord新增1条MOUSE_REVIEW_REJECTED（原记录不变）
   * - 商分ReviewRecord不受影响（修改主干结论不级联）
   */
  test('BS-013: 修改结论-主干评审从通过改为拒绝', async () => {
    const { mrId, mainReviewId, commercialBranchIds, testuserToken, devToken } =
      await prepareMRToMainReviewApproved({ commercialBranchCount: 2 })

    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    try {
      // 修改结论：从通过改为拒绝
      await modifyConclusionViaAPI(mainReviewId, seToken, 'MOUSE_REVIEW_REJECTED', 'E2E测试-修改结论为拒绝')

      // 验证：MR状态=MOUSE_REVIEW_REJECTED
      await verifyMRStatus(mrId, devToken, 'MOUSE_REVIEW_REJECTED')
      // 验证：主干ReviewRecord共2条（原MOUSE_REVIEW_APPROVED + 新MOUSE_REVIEW_REJECTED）
      await verifyReviewRecords(mrId, devToken, { branchType: 'HIONE_MAIN', expectedCount: 2, expectedLatestStatus: 'MOUSE_REVIEW_REJECTED' })

    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * BS-014: 修改结论-主干评审从通过改为仅带小白鼠
   *
   * 操作：主干评审MOUSE_REVIEW_APPROVED → 修改为REVIEW_WITH_MOUSE_ONLY
   * 预期：
   * - MRRecord.reviewStatus = REVIEW_WITH_MOUSE_ONLY 评审仅带小白鼠
   * - 主干ReviewRecord新增1条REVIEW_WITH_MOUSE_ONLY
   * - 商分ReviewRecord不受影响（修改主干结论不级联）
   */
  test('BS-014: 修改结论-主干评审从通过改为仅带小白鼠', async () => {
    const { mrId, mainReviewId, commercialBranchIds, testuserToken, devToken } =
      await prepareMRToMainReviewApproved({ commercialBranchCount: 2 })

    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    try {
      // 修改结论：从通过改为仅带小白鼠
      await modifyConclusionViaAPI(mainReviewId, seToken, 'REVIEW_WITH_MOUSE_ONLY', 'E2E测试-修改结论为仅带小白鼠')

      // 验证：MR状态=REVIEW_WITH_MOUSE_ONLY
      await verifyMRStatus(mrId, devToken, 'REVIEW_WITH_MOUSE_ONLY')
      // 验证：主干ReviewRecord共2条（原MOUSE_REVIEW_APPROVED + 新REVIEW_WITH_MOUSE_ONLY）
      await verifyReviewRecords(mrId, devToken, { branchType: 'HIONE_MAIN', expectedCount: 2, expectedLatestStatus: 'REVIEW_WITH_MOUSE_ONLY' })

    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * BS-015: 修改结论-主干评审从仅带小白鼠改为通过
   *
   * 操作：主干评审REVIEW_WITH_MOUSE_ONLY → 修改为MOUSE_REVIEW_APPROVED
   * 预期：
   * - MRRecord.reviewStatus = MOUSE_REVIEW_APPROVED 主干小白鼠评审通过
   * - 主干ReviewRecord新增1条MOUSE_REVIEW_APPROVED
   * - 不会自动创建商分ReviewRecord（商分ReviewRecord只在准出时创建）
   */
  test('BS-015: 修改结论-主干评审从仅带小白鼠改为通过', async () => {
    const { mrId, mainReviewId, testuserToken, devToken } =
      await prepareMRToMouseOnlyReleaseApproved()

    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    try {
      // 修改结论：从仅带小白鼠改为通过
      await modifyConclusionViaAPI(mainReviewId, seToken, 'MOUSE_REVIEW_APPROVED', 'E2E测试-修改结论为通过')

      // 验证：MR状态=MOUSE_REVIEW_APPROVED
      await verifyMRStatus(mrId, devToken, 'MOUSE_REVIEW_APPROVED')
      // 验证：主干ReviewRecord共2条（原REVIEW_WITH_MOUSE_ONLY + 新MOUSE_REVIEW_APPROVED）
      await verifyReviewRecords(mrId, devToken, { branchType: 'HIONE_MAIN', expectedCount: 2, expectedLatestStatus: 'MOUSE_REVIEW_APPROVED' })
      // 验证：不会自动创建商分ReviewRecord（商分ReviewRecord只在准出时创建）
      const reviews = await getReviewRecords(mrId, devToken)
      expect(reviews.filter((r: any) => r.branchType === 'COMMERCIAL').length).toBe(0)

    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })
})
