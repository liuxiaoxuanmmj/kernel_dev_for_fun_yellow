/**
 * E2E 测试: 商分评审分支场景
 *
 * 5个用例：
 * - BS-008: 主干准出通过后编辑MR添加商分分支（无商分→有商分）
 * - BS-009: 商分评审-2个分支全部通过
 * - BS-010: 商分评审-1个通过1个拒绝 → COMMERCIAL_REVIEW_PARTIAL_APPROVED
 * - BS-011: 商分评审-2个分支全部拒绝
 * - BS-012: 编辑MR改变商分分支（删除A，新增C）
 *
 * 核心业务规则：
 * - 主干准出通过后，编辑MR添加商分分支会创建新的商分ReviewRecord
 * - 删除商分分支会自动拒绝其ReviewRecord
 * - 新增商分分支会创建新的COMMERCIAL_PENDING ReviewRecord
 * - 受限编辑状态下只能修改 plannedCommercialReviewDate 和 otherMrUrls
 *
 * 健壮性设计：
 * - 所有操作通过API完成，避免前端UI不稳定
 * - 受限编辑状态只传允许的字段，避免后端校验失败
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
  getMRDetail,
  verifyMRStatus,
  verifyReviewRecords,
  prepareMRToCommercialPending,
  prepareMRToMainReleaseApprovedNoCommercial,
  getSortedCommercialBranches,
  updateMRViaAPI,
  reviewViaAPI,
} from './helpers/api-helper.js'

// 串行执行：避免并发时排班创建冲突导致偶发失败
test.describe.configure({ mode: 'serial' })

test.describe('商分评审分支场景', () => {
  test.beforeEach(async ({}, testInfo) => {
    testInfo.setTimeout(60000)
  })

  /**
   * BS-008: 主干准出通过后编辑MR添加商分分支
   *
   * 操作：主干准出通过（无商分分支）→ 编辑MR添加1个商分分支
   * 预期：
   * - MRRecord.reviewStatus = COMMERCIAL_PENDING 商分待评审
   * - 新增1条商分ReviewRecord，status = COMMERCIAL_PENDING
   */
  test('BS-008: 主干准出通过后编辑MR添加商分分支', async () => {
    const { mrId, mrUrl, testuserToken, devToken } =
      await prepareMRToMainReleaseApprovedNoCommercial()

    // 验证初始状态：无商分ReviewRecord
    const reviews0 = await getReviewRecords(mrId, devToken)
    expect(reviews0.filter((r: any) => r.branchType === 'COMMERCIAL').length).toBe(0)

    // 通过API编辑MR：添加1个商分分支（优先选择包含 branchowner 的）
    const commercialBranches = await getSortedCommercialBranches(devToken)
    const newBranch = commercialBranches[0]

    // 获取MR当前信息，保留日期字段
    const mrDetail = await getMRDetail(mrId, devToken)
    const mrData = mrDetail.data || mrDetail

    const newOtherMrUrls: Record<string, string> = {}
    newOtherMrUrls[String(newBranch.id)] = generateMrUrl()

    // 受限编辑状态：只允许编辑 plannedCommercialReviewDate 和 otherMrUrls
    const updateData: Record<string, any> = { otherMrUrls: newOtherMrUrls }
    if (mrData.plannedCommercialReviewDate) {
      updateData.plannedCommercialReviewDate = mrData.plannedCommercialReviewDate
    }

    await updateMRViaAPI(mrId, devToken, updateData)

    // 验证：MR状态=COMMERCIAL_PENDING 商分待评审
    await verifyMRStatus(mrId, devToken, 'COMMERCIAL_PENDING')
    // 验证：新增1条商分ReviewRecord
    await verifyReviewRecords(mrId, devToken, { branchType: 'COMMERCIAL', expectedCount: 1, expectedLatestStatus: 'COMMERCIAL_PENDING' })

    await deleteMR(mrId, testuserToken)
  })

  /**
   * BS-009: 商分评审-2个分支全部通过
   *
   * 操作：localchiefse对2个商分分支都选择"通过"
   * 预期：
   * - MRRecord.reviewStatus = COMMERCIAL_REVIEW_APPROVED 商分评审全部通过
   * - 2条商分ReviewRecord，status = COMMERCIAL_REVIEW_APPROVED
   */
  test('BS-009: 商分评审-2个分支全部通过', async () => {
    const { mrId, commercialReviewIds, testuserToken, devToken } =
      await prepareMRToCommercialPending()

    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    try {
      for (const reviewId of commercialReviewIds) {
        await reviewViaAPI(reviewId, seToken, 'COMMERCIAL_REVIEW_APPROVED', 'E2E测试-商分评审通过')
      }

      // 验证：MR状态=COMMERCIAL_REVIEW_APPROVED
      await verifyMRStatus(mrId, devToken, 'COMMERCIAL_REVIEW_APPROVED')
      await verifyReviewRecords(mrId, devToken, { branchType: 'COMMERCIAL', expectedCount: 2, expectedLatestStatus: 'COMMERCIAL_REVIEW_APPROVED' })

    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * BS-010: 商分评审-1个通过1个拒绝
   *
   * 操作：localchiefse对分支A选择"通过"，对分支B选择"拒绝"
   * 预期：
   * - MRRecord.reviewStatus = COMMERCIAL_REVIEW_PARTIAL_APPROVED 商分评审部分通过
   * - 分支A ReviewRecord: COMMERCIAL_REVIEW_APPROVED
   * - 分支B ReviewRecord: COMMERCIAL_REVIEW_REJECTED
   */
  test('BS-010: 商分评审-1个通过1个拒绝', async () => {
    const { mrId, commercialReviewIds, testuserToken, devToken } =
      await prepareMRToCommercialPending()

    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    try {
      // 分支A通过
      await reviewViaAPI(commercialReviewIds[0], seToken, 'COMMERCIAL_REVIEW_APPROVED', 'E2E测试-商分评审通过')
      // 分支B拒绝
      await reviewViaAPI(commercialReviewIds[1], seToken, 'COMMERCIAL_REVIEW_REJECTED', 'E2E测试-商分评审拒绝')

      // 验证：MR状态=COMMERCIAL_REVIEW_PARTIAL_APPROVED 商分评审部分通过
      await verifyMRStatus(mrId, devToken, 'COMMERCIAL_REVIEW_PARTIAL_APPROVED')

    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * BS-011: 商分评审-2个分支全部拒绝
   *
   * 操作：localchiefse对2个商分分支都选择"拒绝"
   * 预期：
   * - MRRecord.reviewStatus = COMMERCIAL_REVIEW_REJECTED 商分评审全部拒绝
   * - 2条商分ReviewRecord，status = COMMERCIAL_REVIEW_REJECTED
   */
  test('BS-011: 商分评审-2个分支全部拒绝', async () => {
    const { mrId, commercialReviewIds, testuserToken, devToken } =
      await prepareMRToCommercialPending()

    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    try {
      for (const reviewId of commercialReviewIds) {
        await reviewViaAPI(reviewId, seToken, 'COMMERCIAL_REVIEW_REJECTED', 'E2E测试-商分评审拒绝')
      }

      // 验证：MR状态=COMMERCIAL_REVIEW_REJECTED
      await verifyMRStatus(mrId, devToken, 'COMMERCIAL_REVIEW_REJECTED')
      await verifyReviewRecords(mrId, devToken, { branchType: 'COMMERCIAL', expectedCount: 2, expectedLatestStatus: 'COMMERCIAL_REVIEW_REJECTED' })

    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * BS-012: 编辑MR改变商分分支（删除A，新增C）
   *
   * 操作：编辑MR，删除分支A的URL，添加分支C的URL
   * 预期：
   * - 分支A的ReviewRecord自动变为COMMERCIAL_REVIEW_REJECTED（删除分支自动拒绝）
   * - 分支C新增1条COMMERCIAL_PENDING ReviewRecord
   * - MRRecord.reviewStatus = COMMERCIAL_PENDING（仍有待评审的分支C）
   */
  test('BS-012: 编辑MR改变商分分支（删除A，新增C）', async () => {
    const { mrId, commercialBranchIds, testuserToken, devToken } =
      await prepareMRToCommercialPending({ commercialBranchCount: 2 })

    try {
      // 找一个不在当前列表中的商分分支作为分支C
      const allCommercialBranches = await getSortedCommercialBranches(devToken)
      const newBranch = allCommercialBranches.find(
        (b: any) => !commercialBranchIds.includes(String(b.id)),
      )
      if (!newBranch) {
        throw new Error('没有足够的商分分支用于BS-012测试')
      }

      // 通过API编辑MR：删除分支A，新增分支C
      const mrDetail = await getMRDetail(mrId, devToken)
      const mrData = mrDetail.data || mrDetail
      const currentOtherMrUrls = mrData.otherMrUrls || {}

      // 构造新的otherMrUrls：删除分支A，新增分支C
      const newOtherMrUrls: Record<string, string> = {}
      for (const [branchId, url] of Object.entries(currentOtherMrUrls)) {
        // 保留分支B
        if (branchId !== commercialBranchIds[0]) {
          newOtherMrUrls[branchId] = url as string
        }
      }
      // 新增分支C
      newOtherMrUrls[String(newBranch.id)] = generateMrUrl()

      // 受限编辑状态：只允许编辑 plannedCommercialReviewDate 和 otherMrUrls
      const updateData: Record<string, any> = { otherMrUrls: newOtherMrUrls }
      if (mrData.plannedCommercialReviewDate) {
        updateData.plannedCommercialReviewDate = mrData.plannedCommercialReviewDate
      }

      await updateMRViaAPI(mrId, devToken, updateData)

      // 验证：MR状态=COMMERCIAL_PENDING（分支C待评审）
      await verifyMRStatus(mrId, devToken, 'COMMERCIAL_PENDING')

      // 验证：分支A的ReviewRecord被自动拒绝
      const reviews = await getReviewRecords(mrId, devToken)
      const branchAReviews = reviews.filter((r: any) => String(r.branchId) === commercialBranchIds[0])
      expect(branchAReviews.some((r: any) => r.status === 'COMMERCIAL_REVIEW_REJECTED')).toBe(true)

      // 验证：分支C新增了COMMERCIAL_PENDING ReviewRecord
      const branchCReviews = reviews.filter((r: any) => String(r.branchId) === String(newBranch.id))
      expect(branchCReviews.some((r: any) => r.status === 'COMMERCIAL_PENDING')).toBe(true)

    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })
})
