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
  setupTestEnvironment,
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
  let mrIds: string[] = []
  let token: string

  test.beforeEach(async ({}, testInfo) => {
    testInfo.setTimeout(60000)
    await setupTestEnvironment()
    token = await apiLogin(USERS.testuser.email, USERS.testuser.password)
  })

  test.afterEach(async () => {
    for (const id of mrIds) await deleteMR(id, token)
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
    const { mrId, mrUrl, devToken } =
      await prepareMRToMainReleaseApprovedNoCommercial()
    mrIds.push(mrId)

    const reviews0 = await getReviewRecords(mrId, devToken)
    expect(reviews0.filter((r: any) => r.branchType === 'COMMERCIAL').length).toBe(0)

    const commercialBranches = await getSortedCommercialBranches(devToken)
    const newBranch = commercialBranches[0]

    const mrDetail = await getMRDetail(mrId, devToken)
    const mrData = mrDetail.data || mrDetail

    const newOtherMrUrls: Record<string, string> = {}
    newOtherMrUrls[String(newBranch.id)] = generateMrUrl()

    const updateData: Record<string, any> = { otherMrUrls: newOtherMrUrls }
    if (mrData.plannedCommercialReviewDate) {
      updateData.plannedCommercialReviewDate = mrData.plannedCommercialReviewDate
    }

    await updateMRViaAPI(mrId, devToken, updateData)

    await verifyMRStatus(mrId, devToken, 'COMMERCIAL_PENDING')
    await verifyReviewRecords(mrId, devToken, { branchType: 'COMMERCIAL', expectedCount: 1, expectedLatestStatus: 'COMMERCIAL_PENDING' })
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
    const { mrId, commercialReviewIds, devToken } =
      await prepareMRToCommercialPending()
    mrIds.push(mrId)

    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    for (const reviewId of commercialReviewIds) {
      await reviewViaAPI(reviewId, seToken, 'COMMERCIAL_REVIEW_APPROVED', 'E2E测试-商分评审通过')
    }

    await verifyMRStatus(mrId, devToken, 'COMMERCIAL_REVIEW_APPROVED')
    await verifyReviewRecords(mrId, devToken, { branchType: 'COMMERCIAL', expectedCount: 2, expectedLatestStatus: 'COMMERCIAL_REVIEW_APPROVED' })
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
    const { mrId, commercialReviewIds, devToken } =
      await prepareMRToCommercialPending()
    mrIds.push(mrId)

    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    await reviewViaAPI(commercialReviewIds[0], seToken, 'COMMERCIAL_REVIEW_APPROVED', 'E2E测试-商分评审通过')
    await reviewViaAPI(commercialReviewIds[1], seToken, 'COMMERCIAL_REVIEW_REJECTED', 'E2E测试-商分评审拒绝')

    await verifyMRStatus(mrId, devToken, 'COMMERCIAL_REVIEW_PARTIAL_APPROVED')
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
    const { mrId, commercialReviewIds, devToken } =
      await prepareMRToCommercialPending()
    mrIds.push(mrId)

    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    for (const reviewId of commercialReviewIds) {
      await reviewViaAPI(reviewId, seToken, 'COMMERCIAL_REVIEW_REJECTED', 'E2E测试-商分评审拒绝')
    }

    await verifyMRStatus(mrId, devToken, 'COMMERCIAL_REVIEW_REJECTED')
    await verifyReviewRecords(mrId, devToken, { branchType: 'COMMERCIAL', expectedCount: 2, expectedLatestStatus: 'COMMERCIAL_REVIEW_REJECTED' })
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
    const { mrId, commercialBranchIds, devToken } =
      await prepareMRToCommercialPending({ commercialBranchCount: 2 })
    mrIds.push(mrId)

    const allCommercialBranches = await getSortedCommercialBranches(devToken)
    const newBranch = allCommercialBranches.find(
      (b: any) => !commercialBranchIds.includes(String(b.id)),
    )
    if (!newBranch) {
      throw new Error('没有足够的商分分支用于BS-012测试')
    }

    const mrDetail = await getMRDetail(mrId, devToken)
    const mrData = mrDetail.data || mrDetail
    const currentOtherMrUrls = mrData.otherMrUrls || {}

    const newOtherMrUrls: Record<string, string> = {}
    for (const [branchId, url] of Object.entries(currentOtherMrUrls)) {
      if (branchId !== commercialBranchIds[0]) {
        newOtherMrUrls[branchId] = url as string
      }
    }
    newOtherMrUrls[String(newBranch.id)] = generateMrUrl()

    const updateData: Record<string, any> = { otherMrUrls: newOtherMrUrls }
    if (mrData.plannedCommercialReviewDate) {
      updateData.plannedCommercialReviewDate = mrData.plannedCommercialReviewDate
    }

    await updateMRViaAPI(mrId, devToken, updateData)

    await verifyMRStatus(mrId, devToken, 'COMMERCIAL_PENDING')

    const reviews = await getReviewRecords(mrId, devToken)
    const branchAReviews = reviews.filter((r: any) => String(r.branchId) === commercialBranchIds[0])
    expect(branchAReviews.some((r: any) => r.status === 'COMMERCIAL_REVIEW_REJECTED')).toBe(true)

    const branchCReviews = reviews.filter((r: any) => String(r.branchId) === String(newBranch.id))
    expect(branchCReviews.some((r: any) => r.status === 'COMMERCIAL_PENDING')).toBe(true)
  })
})
