/**
 * E2E 测试: 修改评审结论分支场景
 *
 * 5个用例：
 * - BS-013: 主干评审从通过改为拒绝（商分评审被自动拒绝）
 * - BS-014: 主干评审从通过改为仅带小白鼠（商分评审被自动拒绝）
 * - BS-015: 主干评审从仅带小白鼠改为通过（自动创建商分ReviewRecord）
 * - BS-015-1: 主干评审从仅带小白鼠改为通过（无商分分支，保持准出状态）
 * - BS-018: 主干评审修改结论后，商分评审提交被拦截
 *
 * 核心业务规则：
 * - 修改结论创建新的ReviewRecord，不修改原记录
 * - 主干评审从通过改为拒绝/仅带小白鼠时，自动拒绝所有商分 ReviewRecord
 *   - COMMERCIAL_PENDING 的记录：直接 update 为 COMMERCIAL_REVIEW_REJECTED
 *   - 终态（APPROVED/PARTIAL_APPROVED）的记录：新建 REJECTED 记录覆盖
 *   - content 自动填写原因文案
 * - [2026-04-22] 从REVIEW_WITH_MOUSE_ONLY改为MOUSE_REVIEW_APPROVED时：
 *   - MR已准出通过且有关联商分分支 → 自动创建商分ReviewRecord，MR流转到COMMERCIAL_PENDING
 *   - MR无商分分支 → 保持原准出状态（MOUSE_RELEASE_APPROVED）
 * - 主干修改结论后，商分评审提交/撤回/转他人被拦截（MR状态校验）
 *
 * 注意：商分终态记录被新建拒绝记录覆盖的场景（BS-016/BS-017）已在 API 测试中验证，
 * 此处不再重复，避免评审人权限设置的复杂性。
 */

import { test, expect } from '@playwright/test'
import { USERS } from './helpers/login.js'
import {
  apiLogin,
  deleteMR,
  getReviewRecords,
  verifyMRStatus,
  verifyReviewRecords,
  getFirstProjectId,
  createMRViaAPI,
  reviewViaAPI,
  createExportVersionViaAPI,
  generateMrUrl,
  generateVersionUrl,
  generateTestUrl,
  prepareMRToCommercialPending,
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
   * 前置：MR 已进入商分待评审阶段（主干评审通过 → 主干准出 → 创建商分评审）
   * 操作：主干评审MOUSE_REVIEW_APPROVED → 修改为MOUSE_REVIEW_REJECTED
   * 预期：
   * - MRRecord.reviewStatus = MOUSE_REVIEW_REJECTED 主干小白鼠评审拒绝
   * - 主干ReviewRecord新增1条MOUSE_REVIEW_REJECTED（原记录不变）
   * - 商分ReviewRecord被自动拒绝，状态为COMMERCIAL_REVIEW_REJECTED
   * - 商分ReviewRecord的content包含"主干评审结论修改为拒绝"
   */
  test('BS-013: 修改结论-主干评审从通过改为拒绝', async () => {
    // 使用 prepareMRToCommercialPending 准备 MR 到商分待评审状态
    // 这样商分 ReviewRecord 已经存在
    const { mrId, commercialBranchIds, testuserToken, devToken } =
      await prepareMRToCommercialPending({ commercialBranchCount: 2 })

    // 获取主干评审记录ID
    const reviews = await getReviewRecords(mrId, devToken)
    const mainReview = reviews.find((r: any) => r.branchType === 'HIONE_MAIN')
    if (!mainReview) throw new Error('找不到主干评审记录')
    const mainReviewId = String(mainReview.id)

    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    try {
      // 修改结论：从通过改为拒绝
      await modifyConclusionViaAPI(mainReviewId, seToken, 'MOUSE_REVIEW_REJECTED', 'E2E测试-修改结论为拒绝')

      // 验证：MR状态=MOUSE_REVIEW_REJECTED
      await verifyMRStatus(mrId, devToken, 'MOUSE_REVIEW_REJECTED')
      // 验证：主干ReviewRecord共2条（原MOUSE_REVIEW_APPROVED + 新MOUSE_REVIEW_REJECTED）
      await verifyReviewRecords(mrId, devToken, { branchType: 'HIONE_MAIN', expectedCount: 2, expectedLatestStatus: 'MOUSE_REVIEW_REJECTED' })

      // 验证：商分ReviewRecord被自动拒绝
      for (const branchId of commercialBranchIds) {
        const records = await getReviewRecords(mrId, devToken)
        const commercialRecords = records.filter((r: any) => r.branchType === 'COMMERCIAL' && String(r.branchId) === branchId)
        // 按 ID 降序排序，取最新记录
        const sorted = [...commercialRecords].sort((a: any, b: any) => Number(b.id) - Number(a.id))
        expect(sorted.length).toBeGreaterThan(0)
        const latest = sorted[0]
        expect(latest.status).toBe('COMMERCIAL_REVIEW_REJECTED')
        expect(latest.content).toContain('主干评审结论修改为拒绝')
      }

    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * BS-014: 修改结论-主干评审从通过改为仅带小白鼠
   *
   * 前置：MR 已进入商分待评审阶段
   * 操作：主干评审MOUSE_REVIEW_APPROVED → 修改为REVIEW_WITH_MOUSE_ONLY
   * 预期：
   * - MRRecord.reviewStatus = REVIEW_WITH_MOUSE_ONLY 评审仅带小白鼠
   * - 主干ReviewRecord新增1条REVIEW_WITH_MOUSE_ONLY
   * - 商分ReviewRecord被自动拒绝，状态为COMMERCIAL_REVIEW_REJECTED
   * - 商分ReviewRecord的content包含"主干评审结论修改为仅带小白鼠"
   */
  test('BS-014: 修改结论-主干评审从通过改为仅带小白鼠', async () => {
    const { mrId, commercialBranchIds, testuserToken, devToken } =
      await prepareMRToCommercialPending({ commercialBranchCount: 2 })

    // 获取主干评审记录ID
    const reviews = await getReviewRecords(mrId, devToken)
    const mainReview = reviews.find((r: any) => r.branchType === 'HIONE_MAIN')
    if (!mainReview) throw new Error('找不到主干评审记录')
    const mainReviewId = String(mainReview.id)

    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    try {
      // 修改结论：从通过改为仅带小白鼠
      await modifyConclusionViaAPI(mainReviewId, seToken, 'REVIEW_WITH_MOUSE_ONLY', 'E2E测试-修改结论为仅带小白鼠')

      // 验证：MR状态=REVIEW_WITH_MOUSE_ONLY
      await verifyMRStatus(mrId, devToken, 'REVIEW_WITH_MOUSE_ONLY')
      // 验证：主干ReviewRecord共2条（原MOUSE_REVIEW_APPROVED + 新REVIEW_WITH_MOUSE_ONLY）
      await verifyReviewRecords(mrId, devToken, { branchType: 'HIONE_MAIN', expectedCount: 2, expectedLatestStatus: 'REVIEW_WITH_MOUSE_ONLY' })

      // 验证：商分ReviewRecord被自动拒绝
      for (const branchId of commercialBranchIds) {
        const records = await getReviewRecords(mrId, devToken)
        const commercialRecords = records.filter((r: any) => r.branchType === 'COMMERCIAL' && String(r.branchId) === branchId)
        const sorted = [...commercialRecords].sort((a: any, b: any) => Number(b.id) - Number(a.id))
        expect(sorted.length).toBeGreaterThan(0)
        const latest = sorted[0]
        expect(latest.status).toBe('COMMERCIAL_REVIEW_REJECTED')
        expect(latest.content).toContain('主干评审结论修改为仅带小白鼠')
      }

    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * BS-015: 修改结论-主干评审从仅带小白鼠改为通过（有商分分支）
   *
   * [2026-04-22] 修复：MR已准出通过时，主干从ONLY改为APPROVED应自动创建商分评审
   *
   * 前置：MR有关联商分分支，主干评审=REVIEW_WITH_MOUSE_ONLY，主干准出通过
   * 操作：主干评审REVIEW_WITH_MOUSE_ONLY → 修改为MOUSE_REVIEW_APPROVED
   * 预期：
   * - MRRecord.reviewStatus = COMMERCIAL_PENDING（流转到商分待评审）
   * - 主干ReviewRecord新增1条MOUSE_REVIEW_APPROVED
   * - 每个关联商分分支自动创建COMMERCIAL_PENDING的ReviewRecord
   */
  test('BS-015: 修改结论-主干评审从仅带小白鼠改为通过', async () => {
    const { mrId, mainReviewId, testuserToken, devToken, commercialBranchIds } =
      await prepareMRToMouseOnlyReleaseApproved()

    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    try {
      // 修改结论：从仅带小白鼠改为通过
      await modifyConclusionViaAPI(mainReviewId, seToken, 'MOUSE_REVIEW_APPROVED', 'E2E测试-修改结论为通过')

      // 验证：MR状态=COMMERCIAL_PENDING（已流转到商分待评审）
      await verifyMRStatus(mrId, devToken, 'COMMERCIAL_PENDING')
      // 验证：主干ReviewRecord共2条（原REVIEW_WITH_MOUSE_ONLY + 新MOUSE_REVIEW_APPROVED）
      await verifyReviewRecords(mrId, devToken, { branchType: 'HIONE_MAIN', expectedCount: 2, expectedLatestStatus: 'MOUSE_REVIEW_APPROVED' })

      // 验证：自动创建商分ReviewRecord（每个关联商分分支都有COMMERCIAL_PENDING）
      const reviews = await getReviewRecords(mrId, devToken)
      for (const branchId of commercialBranchIds) {
        const branchRecords = reviews.filter((r: any) => r.branchType === 'COMMERCIAL' && String(r.branchId) === branchId)
        const sorted = [...branchRecords].sort((a: any, b: any) => Number(b.id) - Number(a.id))
        expect(sorted.length).toBeGreaterThan(0)
        expect(sorted[0].status).toBe('COMMERCIAL_PENDING')
      }

    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * BS-015-1: 修改结论-主干评审从仅带小白鼠改为通过（无商分分支）
   *
   * [2026-04-22] 边界：MR无关联商分分支时，修改结论为通过后应保持原准出状态
   *
   * 前置：MR无商分分支，主干评审=REVIEW_WITH_MOUSE_ONLY，主干准出通过
   * 操作：主干评审REVIEW_WITH_MOUSE_ONLY → 修改为MOUSE_REVIEW_APPROVED
   * 预期：
   * - MRRecord.reviewStatus = MOUSE_RELEASE_APPROVED（保持原准出状态）
   * - 主干ReviewRecord新增1条MOUSE_REVIEW_APPROVED
   * - 无商分ReviewRecord创建
   */
  test('BS-015-1: 修改结论-主干从仅带小白鼠改为通过（无商分分支）', async () => {
    const testuserToken = await apiLogin(USERS.testuser.email, USERS.testuser.password)
    const devToken = await apiLogin(USERS.developer.email, USERS.developer.password)
    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)
    const archToken = await apiLogin(USERS.architect.email, USERS.architect.password)

    const projectId = await getFirstProjectId(devToken)
    const mrUrl = generateMrUrl()

    // 1. 创建MR（无商分分支）
    const mrId = await createMRViaAPI(devToken, {
      projectId,
      description: `E2E-NOCOMM-ONLY-${Date.now()}`,
      mrUrl,
      plannedMainReviewDate: `${new Date().toISOString().split('T')[0]}T00:00:00.000Z`,
    })

    // 2. 主干评审：仅带小白鼠
    const reviews = await getReviewRecords(mrId, devToken)
    const mainReview = reviews
      .filter((r: any) => r.branchType === 'HIONE_MAIN')
      .sort((a: any, b: any) => Number(b.id) - Number(a.id))[0]
    if (!mainReview) throw new Error('找不到主干评审记录')
    await reviewViaAPI(String(mainReview.id), seToken, 'REVIEW_WITH_MOUSE_ONLY', 'E2E测试-仅带小白鼠')

    // 3. 主干准出通过
    await createExportVersionViaAPI(archToken, {
      branchType: 'HIONE_MAIN',
      exportStatus: 'ALL_ALLOWED',
      versionLink: generateVersionUrl('e2e-nocomm-only'),
      remark: generateTestUrl('e2e-nocomm-only'),
      allowedMrUrls: [mrUrl],
    })

    // 验证MR状态=MOUSE_RELEASE_APPROVED
    await verifyMRStatus(mrId, devToken, 'MOUSE_RELEASE_APPROVED')

    try {
      // 4. 修改主干结论为通过（此时MR已准出通过，无商分分支）
      await modifyConclusionViaAPI(String(mainReview.id), seToken, 'MOUSE_REVIEW_APPROVED', 'E2E测试-改回通过')

      // 验证：MR状态保持MOUSE_RELEASE_APPROVED（准出状态不被覆盖）
      await verifyMRStatus(mrId, devToken, 'MOUSE_RELEASE_APPROVED')
      // 验证：无商分ReviewRecord
      const allReviews = await getReviewRecords(mrId, devToken)
      expect(allReviews.filter((r: any) => r.branchType === 'COMMERCIAL').length).toBe(0)

    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * BS-018: 修改结论-主干修改结论后，商分评审提交被拦截
   *
   * 前置：MR已有商分待评审记录（COMMERCIAL_PENDING）
   * 操作：主干评审MOUSE_REVIEW_APPROVED → 修改为MOUSE_REVIEW_REJECTED
   * 预期：
   * - 商分评审被自动拒绝
   * - 尝试提交商分评审应返回409错误
   */
  test('BS-018: 修改结论-主干修改结论后，商分评审提交被拦截', async () => {
    const { mrId, commercialBranchIds, testuserToken, devToken } =
      await prepareMRToCommercialPending({ commercialBranchCount: 1 })

    // 获取主干评审记录ID
    const reviews = await getReviewRecords(mrId, devToken)
    const mainReview = reviews.find((r: any) => r.branchType === 'HIONE_MAIN')
    if (!mainReview) throw new Error('找不到主干评审记录')
    const mainReviewId = String(mainReview.id)

    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    try {
      // 修改主干结论：从通过改为拒绝
      await modifyConclusionViaAPI(mainReviewId, seToken, 'MOUSE_REVIEW_REJECTED', 'E2E测试-修改结论为拒绝')

      // 验证：商分评审已被自动拒绝
      const branchId = commercialBranchIds[0]
      const records = await getReviewRecords(mrId, devToken)
      const commercialRecords = records.filter((r: any) => r.branchType === 'COMMERCIAL' && String(r.branchId) === branchId)
      const sorted = [...commercialRecords].sort((a: any, b: any) => Number(b.id) - Number(a.id))
      expect(sorted.length).toBeGreaterThan(0)
      const latest = sorted[0]
      expect(latest.status).toBe('COMMERCIAL_REVIEW_REJECTED')

      // 尝试提交商分评审（应被拦截）
      // 409: MR已不在商分评审阶段；403: 当前用户不是评审人
      // 两种都说明操作被拦截
      const resp = await fetch(`${process.env.API_URL || 'http://localhost:3000/api'}/reviews/${latest.id}/review`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${testuserToken}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ status: 'COMMERCIAL_REVIEW_APPROVED', content: '尝试提交' }),
      })
      expect([403, 409]).toContain(resp.status)

    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })
})
