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
  getMRDetail,
  updateMRViaAPI,
  mockJenkinsCallback,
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
    const { mrId, mrUrl, commercialBranchIds, testuserToken, devToken } =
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

      // [2026-05-07] 模拟 Jenkins 补丁集校验通过
      await mockJenkinsCallback(mrUrl, 'pass')

      // 验证：MR状态=MOUSE_PATCHSET_CHECK_PASS
      await verifyMRStatus(mrId, devToken, 'MOUSE_PATCHSET_CHECK_PASS')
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
    const { mrId, mrUrl, mainReviewId, testuserToken, devToken, commercialBranchIds } =
      await prepareMRToMouseOnlyReleaseApproved()

    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)
    const archToken = await apiLogin(USERS.architect.email, USERS.architect.password)

    try {
      // 修改结论：从仅带小白鼠改为通过
      await modifyConclusionViaAPI(mainReviewId, seToken, 'MOUSE_REVIEW_APPROVED', 'E2E测试-修改结论为通过')

      // [2026-05-07] 模拟 Jenkins 补丁集校验通过
      await mockJenkinsCallback(mrUrl, 'pass')

      // 主干准出通过（补丁集校验通过后再次准出，触发商分评审创建）
      await createExportVersionViaAPI(archToken, {
        branchType: 'HIONE_MAIN',
        exportStatus: 'ALL_ALLOWED',
        versionLink: generateVersionUrl('bs015'),
        remark: generateTestUrl('bs015'),
        allowedMrUrls: [mrUrl],
      })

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
    // [2026-04-28] 使用未来日期避免"不能选择过去的日期"校验失败
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const mrId = await createMRViaAPI(devToken, {
      projectId,
      description: `E2E-NOCOMM-ONLY-${Date.now()}`,
      mrUrl,
      plannedMainReviewDate: `${tomorrow.toISOString().split('T')[0]}T00:00:00.000Z`,
    })

    // 2. 主干评审：仅带小白鼠
    const reviews = await getReviewRecords(mrId, devToken)
    const mainReview = reviews
      .filter((r: any) => r.branchType === 'HIONE_MAIN')
      .sort((a: any, b: any) => Number(b.id) - Number(a.id))[0]
    if (!mainReview) throw new Error('找不到主干评审记录')
    await reviewViaAPI(String(mainReview.id), seToken, 'REVIEW_WITH_MOUSE_ONLY', 'E2E测试-仅带小白鼠')

    // [2026-05-07] 模拟 Jenkins 补丁集校验通过
    await mockJenkinsCallback(mrUrl, 'pass')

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

      // [2026-05-07] 模拟 Jenkins 补丁集校验通过
      await mockJenkinsCallback(mrUrl, 'pass')

      // 再次准出（补丁集校验通过后）
      await createExportVersionViaAPI(archToken, {
        branchType: 'HIONE_MAIN',
        exportStatus: 'ALL_ALLOWED',
        versionLink: generateVersionUrl('bs015-1'),
        remark: generateTestUrl('bs015-1'),
        allowedMrUrls: [mrUrl],
      })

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

  /**
   * BS-019: 主干评审从通过改为拒绝后编辑MR，商分评审不应被重建
   *
   * [2026-04-23] 修复验证：主干评审和商分评审不可能同时创建，
   * 一定是先有主干ReviewRecord，经过准出流程才会有商分ReviewRecord。
   *
   * 前置：MR 已进入商分待评审阶段（主干通过→准出→商分评审存在）
   * 操作：主干评审MOUSE_REVIEW_APPROVED → 修改为MOUSE_REVIEW_REJECTED → 编辑MR
   * 预期：
   * - MRRecord.reviewStatus = PENDING（回退到主干待评审）
   * - 主干ReviewRecord新增1条PENDING（原MOUSE_REVIEW_REJECTED不变）
   * - 商分ReviewRecord保持COMMERCIAL_REVIEW_REJECTED，不新建记录
   * - 商分ReviewRecord总条数不变
   */
  test('BS-019: 主干改拒绝后编辑MR不重建商分评审', async () => {
    const { mrId, commercialBranchIds, testuserToken, devToken } =
      await prepareMRToCommercialPending({ commercialBranchCount: 2 })

    // 获取主干评审记录ID
    const reviews = await getReviewRecords(mrId, devToken)
    const mainReview = reviews.find((r: any) => r.branchType === 'HIONE_MAIN')
    if (!mainReview) throw new Error('找不到主干评审记录')
    const mainReviewId = String(mainReview.id)

    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    try {
      // 1. 修改结论：从通过改为拒绝
      await modifyConclusionViaAPI(mainReviewId, seToken, 'MOUSE_REVIEW_REJECTED', 'E2E测试-BS019-修改结论为拒绝')

      // 验证：MR状态=MOUSE_REVIEW_REJECTED
      await verifyMRStatus(mrId, devToken, 'MOUSE_REVIEW_REJECTED')

      // 记录编辑前的商分评审数量
      const reviewsBefore = await getReviewRecords(mrId, devToken)
      const commercialCountBefore = reviewsBefore.filter((r: any) => r.branchType === 'COMMERCIAL').length

      // 2. 编辑MR（触发recreateRejectedReviews）
      const mrDetail = await getMRDetail(mrId, devToken)
      const mrData = mrDetail.data || mrDetail
      await updateMRViaAPI(mrId, devToken, {
        description: 'E2E-BS019-edited',
        plannedMainReviewDate: mrData.plannedMainReviewDate,
        plannedCommercialReviewDate: mrData.plannedCommercialReviewDate,
        otherMrUrls: mrData.otherMrUrls || {},
      })

      // 3. 验证MR状态回退为PENDING
      await verifyMRStatus(mrId, devToken, 'PENDING')

      // 4. 验证主干评审新增PENDING记录（原MOUSE_REVIEW_APPROVED + 修改结论的MOUSE_REVIEW_REJECTED + 新建的PENDING = 3条）
      // 注意：prepareMRToCommercialPending 已让主干评审通过，modifyConclusion 又新建了1条REJECTED，
      // 编辑MR后又新建了1条PENDING，所以主干共3条记录
      await verifyReviewRecords(mrId, devToken, { branchType: 'HIONE_MAIN', expectedCount: 3, expectedLatestStatus: 'PENDING' })

      // 5. 验证商分评审没有被重建（记录总数不变，最新仍为COMMERCIAL_REVIEW_REJECTED）
      const reviewsAfter = await getReviewRecords(mrId, devToken)
      const commercialCountAfter = reviewsAfter.filter((r: any) => r.branchType === 'COMMERCIAL').length
      expect(commercialCountAfter).toBe(commercialCountBefore)

      for (const branchId of commercialBranchIds) {
        const branchRecords = reviewsAfter.filter((r: any) => r.branchType === 'COMMERCIAL' && String(r.branchId) === branchId)
        const sorted = [...branchRecords].sort((a: any, b: any) => Number(b.id) - Number(a.id))
        expect(sorted.length).toBeGreaterThan(0)
        expect(sorted[0].status).toBe('COMMERCIAL_REVIEW_REJECTED')
      }

    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * BS-020: 修改结论-主干从仅带小白鼠改回通过（MR已有商分历史，非准出状态）
   *
   * [2026-04-23] 修复验证：MR曾经进入商分阶段后，主干被改为拒绝/仅带小白鼠，
   * 再次改回通过时应重新创建商分评审，而不是直接更新为MOUSE_REVIEW_APPROVED。
   *
   * 前置：MR已进入商分待评审阶段（主干通过→准出→商分评审已创建）
   * 操作1：主干评审改为REVIEW_WITH_MOUSE_ONLY（商分评审被自动拒绝）
   * 操作2：主干评审改回MOUSE_REVIEW_APPROVED
   * 预期：
   * - MR状态流转：COMMERCIAL_PENDING → REVIEW_WITH_MOUSE_ONLY → COMMERCIAL_PENDING
   * - 商分评审：原COMMERCIAL_PENDING → 自动拒绝为COMMERCIAL_REVIEW_REJECTED → 新建COMMERCIAL_PENDING
   * - 每个商分分支最终有3条记录（原PENDING、自动拒绝的REJECTED、新建的PENDING）
   */
  test('BS-020: 修改结论-主干从仅带小白鼠改回通过（有商分历史）', async () => {
    // 1. 准备MR到商分待评审状态
    const { mrId, mrUrl, commercialBranchIds, testuserToken, devToken } =
      await prepareMRToCommercialPending({ commercialBranchCount: 2 })

    // 2. 获取主干评审记录ID
    let reviews = await getReviewRecords(mrId, devToken)
    let mainReview = reviews.find((r: any) => r.branchType === 'HIONE_MAIN')
    if (!mainReview) throw new Error('找不到主干评审记录')
    let mainReviewId = String(mainReview.id)

    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)
    const archToken = await apiLogin(USERS.architect.email, USERS.architect.password)

    try {
      // 3. 第一次修改结论：从通过改为仅带小白鼠
      await modifyConclusionViaAPI(mainReviewId, seToken, 'REVIEW_WITH_MOUSE_ONLY', 'E2E测试-BS020-改为仅带小白鼠')

      // [2026-05-07] 模拟 Jenkins 补丁集校验通过
      await mockJenkinsCallback(mrUrl, 'pass')

      // 验证：MR状态=MOUSE_PATCHSET_CHECK_PASS
      await verifyMRStatus(mrId, devToken, 'MOUSE_PATCHSET_CHECK_PASS')

      // 验证：商分评审被自动拒绝（每个分支最新为COMMERCIAL_REVIEW_REJECTED）
      let allReviews = await getReviewRecords(mrId, devToken)
      for (const branchId of commercialBranchIds) {
        const branchRecords = allReviews.filter((r: any) => r.branchType === 'COMMERCIAL' && String(r.branchId) === branchId)
        const sorted = [...branchRecords].sort((a: any, b: any) => Number(b.id) - Number(a.id))
        expect(sorted.length).toBeGreaterThan(0)
        expect(sorted[0].status).toBe('COMMERCIAL_REVIEW_REJECTED')
        expect(sorted[0].content).toContain('主干评审结论修改为仅带小白鼠')
      }

      // 4. 重新获取最新的主干评审记录ID（修改结论后新建了记录，旧ID已非最新）
      reviews = await getReviewRecords(mrId, devToken)
      mainReview = reviews
        .filter((r: any) => r.branchType === 'HIONE_MAIN')
        .sort((a: any, b: any) => Number(b.id) - Number(a.id))[0]
      if (!mainReview) throw new Error('修改结论后找不到主干评审记录')
      mainReviewId = String(mainReview.id)

      // 5. 第二次修改结论：从仅带小白鼠改回通过
      await modifyConclusionViaAPI(mainReviewId, seToken, 'MOUSE_REVIEW_APPROVED', 'E2E测试-BS020-改回通过')

      // [2026-05-07] 模拟 Jenkins 补丁集校验通过
      await mockJenkinsCallback(mrUrl, 'pass')

      // 再次准出（补丁集校验通过后，触发商分评审重建）
      await createExportVersionViaAPI(archToken, {
        branchType: 'HIONE_MAIN',
        exportStatus: 'ALL_ALLOWED',
        versionLink: generateVersionUrl('bs020'),
        remark: generateTestUrl('bs020'),
        allowedMrUrls: [mrUrl],
      })

      // 6. 验证：MR状态=COMMERCIAL_PENDING（重新进入商分待评审）
      await verifyMRStatus(mrId, devToken, 'COMMERCIAL_PENDING')

      // 验证：主干ReviewRecord共3条（原PENDING被update为APPROVED + 修改结论的REVIEW_WITH_MOUSE_ONLY + 改回的MOUSE_REVIEW_APPROVED）
      await verifyReviewRecords(mrId, devToken, { branchType: 'HIONE_MAIN', expectedCount: 3, expectedLatestStatus: 'MOUSE_REVIEW_APPROVED' })

      // 验证：每个商分分支最新为COMMERCIAL_PENDING
      // 注意：rejectCommercialReviewsOnMainConclusionChange 对 COMMERCIAL_PENDING 是直接 update 为 REJECTED（不新建），
      // 所以总数 = 2（原PENDING被update为REJECTED + syncCommercialReviewsOnMainApproved新建的PENDING）
      allReviews = await getReviewRecords(mrId, devToken)
      for (const branchId of commercialBranchIds) {
        const branchRecords = allReviews.filter((r: any) => r.branchType === 'COMMERCIAL' && String(r.branchId) === branchId)
        const sorted = [...branchRecords].sort((a: any, b: any) => Number(b.id) - Number(a.id))
        expect(sorted.length).toBe(2)
        expect(sorted[0].status).toBe('COMMERCIAL_PENDING')
        expect(sorted[1].status).toBe('COMMERCIAL_REVIEW_REJECTED')
      }

    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * BS-021: 修改结论-主干从拒绝改回通过（MR已有商分历史，非准出状态）
   *
   * 与BS-020类似，中间状态改为MOUSE_REVIEW_REJECTED，验证同样适用。
   */
  test('BS-021: 修改结论-主干从拒绝改回通过（有商分历史）', async () => {
    const { mrId, mrUrl, commercialBranchIds, testuserToken, devToken } =
      await prepareMRToCommercialPending({ commercialBranchCount: 2 })

    let reviews = await getReviewRecords(mrId, devToken)
    let mainReview = reviews.find((r: any) => r.branchType === 'HIONE_MAIN')
    if (!mainReview) throw new Error('找不到主干评审记录')
    let mainReviewId = String(mainReview.id)

    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)
    const archToken = await apiLogin(USERS.architect.email, USERS.architect.password)

    try {
      // 第一次修改结论：从通过改为拒绝
      await modifyConclusionViaAPI(mainReviewId, seToken, 'MOUSE_REVIEW_REJECTED', 'E2E测试-BS021-改为拒绝')
      await verifyMRStatus(mrId, devToken, 'MOUSE_REVIEW_REJECTED')

      // 验证：商分评审被自动拒绝
      let allReviews = await getReviewRecords(mrId, devToken)
      for (const branchId of commercialBranchIds) {
        const branchRecords = allReviews.filter((r: any) => r.branchType === 'COMMERCIAL' && String(r.branchId) === branchId)
        const sorted = [...branchRecords].sort((a: any, b: any) => Number(b.id) - Number(a.id))
        expect(sorted[0].status).toBe('COMMERCIAL_REVIEW_REJECTED')
        expect(sorted[0].content).toContain('主干评审结论修改为拒绝')
      }

      // 重新获取最新主干评审记录
      reviews = await getReviewRecords(mrId, devToken)
      mainReview = reviews
        .filter((r: any) => r.branchType === 'HIONE_MAIN')
        .sort((a: any, b: any) => Number(b.id) - Number(a.id))[0]
      mainReviewId = String(mainReview.id)

      // 第二次修改结论：从拒绝改回通过
      await modifyConclusionViaAPI(mainReviewId, seToken, 'MOUSE_REVIEW_APPROVED', 'E2E测试-BS021-改回通过')

      // [2026-05-07] 模拟 Jenkins 补丁集校验通过
      await mockJenkinsCallback(mrUrl, 'pass')

      // 再次准出（补丁集校验通过后，触发商分评审重建）
      await createExportVersionViaAPI(archToken, {
        branchType: 'HIONE_MAIN',
        exportStatus: 'ALL_ALLOWED',
        versionLink: generateVersionUrl('bs021'),
        remark: generateTestUrl('bs021'),
        allowedMrUrls: [mrUrl],
      })

      // 验证：MR状态重新变为COMMERCIAL_PENDING
      await verifyMRStatus(mrId, devToken, 'COMMERCIAL_PENDING')

      // 验证：每个商分分支最新为COMMERCIAL_PENDING
      allReviews = await getReviewRecords(mrId, devToken)
      for (const branchId of commercialBranchIds) {
        const branchRecords = allReviews.filter((r: any) => r.branchType === 'COMMERCIAL' && String(r.branchId) === branchId)
        const sorted = [...branchRecords].sort((a: any, b: any) => Number(b.id) - Number(a.id))
        expect(sorted[0].status).toBe('COMMERCIAL_PENDING')
      }

    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * BS-022: 健壮性-主干从仅带小白鼠改回通过后商分评审提交正常
   *
   * 验证：主干改回通过后重新创建的商分评审可以正常被提交。
   */
  test('BS-022: 修改结论-主干改回通过后商分评审可正常提交', async () => {
    const { mrId, mrUrl, commercialBranchIds, commercialReviewIds, testuserToken, devToken } =
      await prepareMRToCommercialPending({ commercialBranchCount: 1 })

    let reviews = await getReviewRecords(mrId, devToken)
    let mainReview = reviews.find((r: any) => r.branchType === 'HIONE_MAIN')
    if (!mainReview) throw new Error('找不到主干评审记录')
    let mainReviewId = String(mainReview.id)

    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)
    const archToken = await apiLogin(USERS.architect.email, USERS.architect.password)

    try {
      // 先改为仅带小白鼠（商分评审被自动拒绝）
      await modifyConclusionViaAPI(mainReviewId, seToken, 'REVIEW_WITH_MOUSE_ONLY', 'E2E测试-BS022-改为仅带小白鼠')

      // [2026-05-07] 模拟 Jenkins 补丁集校验通过
      await mockJenkinsCallback(mrUrl, 'pass')
      await verifyMRStatus(mrId, devToken, 'MOUSE_PATCHSET_CHECK_PASS')

      // 重新获取最新主干评审记录
      reviews = await getReviewRecords(mrId, devToken)
      mainReview = reviews
        .filter((r: any) => r.branchType === 'HIONE_MAIN')
        .sort((a: any, b: any) => Number(b.id) - Number(a.id))[0]
      mainReviewId = String(mainReview.id)

      // 改回通过（应重新创建商分评审）
      await modifyConclusionViaAPI(mainReviewId, seToken, 'MOUSE_REVIEW_APPROVED', 'E2E测试-BS022-改回通过')

      // [2026-05-07] 模拟 Jenkins 补丁集校验通过
      await mockJenkinsCallback(mrUrl, 'pass')

      // 再次准出（补丁集校验通过后，触发商分评审重建）
      await createExportVersionViaAPI(archToken, {
        branchType: 'HIONE_MAIN',
        exportStatus: 'ALL_ALLOWED',
        versionLink: generateVersionUrl('bs022'),
        remark: generateTestUrl('bs022'),
        allowedMrUrls: [mrUrl],
      })

      await verifyMRStatus(mrId, devToken, 'COMMERCIAL_PENDING')

      // 验证新创建的商分评审可以正常提交
      const allReviews = await getReviewRecords(mrId, devToken)
      const newCommercialReview = allReviews
        .filter((r: any) => r.branchType === 'COMMERCIAL')
        .sort((a: any, b: any) => Number(b.id) - Number(a.id))[0]
      expect(newCommercialReview.status).toBe('COMMERCIAL_PENDING')

      // 新商分评审提交通过
      await reviewViaAPI(String(newCommercialReview.id), seToken, 'COMMERCIAL_REVIEW_APPROVED', 'E2E测试-BS022-商分通过')
      await verifyMRStatus(mrId, devToken, 'COMMERCIAL_REVIEW_APPROVED')

    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })
})
