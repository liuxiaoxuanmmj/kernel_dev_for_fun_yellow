/**
 * E2E 测试: MR 全生命周期流程
 *
 * 覆盖从创建MR到审批完成的完整链路：
 * 创建MR → 主干评审 → 主干小白鼠准出 → 商分评审 → 商分小白鼠准出 → 审批
 *
 * 3个全流程用例：
 * - LC-001: 全流程-全部通过
 * - LC-002: 全流程-主干评审拒绝后重新通过（通过编辑MR触发recreateRejectedReviews）
 * - LC-003: 全流程-商分评审拒绝后重新通过（通过撤回评审+编辑MR触发）
 *
 * 每个用例关联2个商分分支，验证多分支状态聚合逻辑。
 *
 * 核心业务规则：
 * - 创建MR时只创建主干ReviewRecord(PENDING)，不创建商分ReviewRecord
 * - 主干小白鼠准出通过(ALL_ALLOWED/PARTIAL_ALLOWED)时，为在准出列表中的MR创建商分ReviewRecord
 * - 商分小白鼠准出通过时，自动创建ApprovalRecord
 * - 审批不影响MRRecord和ReviewRecord的状态
 * - 编辑MR时recreateRejectedReviews()无条件调用
 *
 * 健壮性设计：
 * - 所有操作通过API完成，避免前端UI不稳定
 * - 验证函数自带重试轮询，无需硬编码等待时间
 * - 每个用例独立创建和清理数据，互不影响
 * - URL和描述使用唯一标识符，多次执行不冲突
 */

import { test, expect } from '@playwright/test'
import { USERS } from './helpers/login.js'
import {
  setupTestEnvironment,
  apiLogin,
  ensureSchedule,
  deleteMR,
  generateMrUrl,
  generateVersionUrl,
  generateTestUrl,
  getFirstProjectId,
  getSortedCommercialBranches,
  createMRViaAPI,
  reviewViaAPI,
  withdrawReviewViaAPI,
  createExportVersionViaAPI,
  approveViaAPI,
  updateMRViaAPI,
  getReviewRecords,
  getMRDetail,
  getApprovalsByMR,
  verifyMRStatus,
  verifyReviewRecords,
  verifyApprovalStatus,
  waitForAsyncOperation,
  mockJenkinsCallback,
} from './helpers/api-helper.js'

// 串行执行：避免并发时排班创建冲突导致偶发失败
test.describe.configure({ mode: 'serial' })

test.describe('MR全生命周期流程', () => {
  let createdMRId: string | null = null
  let token: string

  test.beforeEach(async ({}, testInfo) => {
    testInfo.setTimeout(120000)
    await setupTestEnvironment()
    token = await apiLogin(USERS.testuser.email, USERS.testuser.password)
  })

  test.afterEach(async () => {
    if (createdMRId) await deleteMR(createdMRId, token)
  })

  /**
   * LC-001: 全流程-全部通过
   *
   * 流程路径：
   * PENDING → MOUSE_REVIEW_APPROVED → COMMERCIAL_PENDING → COMMERCIAL_REVIEW_APPROVED
   * → COMMERCIAL_MOUSE_RELEASE_APPROVED → 审批APPROVED
   *
   * 验证点：
   * - 创建MR时只创建主干ReviewRecord，不创建商分ReviewRecord
   * - 主干准出通过后自动创建商分ReviewRecord，MR状态直接变为COMMERCIAL_PENDING
   * - 商分准出通过后自动创建ApprovalRecord
   * - 审批不影响MR状态
   */
  test('LC-001: 全流程-全部通过', async () => {
    const uid = `LC001-${Date.now()}`
    const mrUrl = generateMrUrl()

    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const nextWeek = new Date()
    nextWeek.setDate(nextWeek.getDate() + 7)
    const scheduleDate = tomorrow.toISOString().split('T')[0]
    const mainDateStr = nextWeek.toISOString().split('T')[0]

    const testuserToken = token
    await ensureSchedule(scheduleDate, testuserToken)

    const devToken = await apiLogin(USERS.developer.email, USERS.developer.password)
    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)
    const archToken = await apiLogin(USERS.architect.email, USERS.architect.password)
    const ownerToken = await apiLogin(USERS.branchowner.email, USERS.branchowner.password)

    const projectId = await getFirstProjectId(testuserToken)
    const commercialBranches = await getSortedCommercialBranches(testuserToken)
    const commercialBranch1Id = String(commercialBranches[0].id)
    const commercialBranch2Id = String(commercialBranches[1].id)

    const commercialBranchUrls: Record<string, string> = {
      [commercialBranch1Id]: generateMrUrl(),
      [commercialBranch2Id]: generateMrUrl(),
    }

    createdMRId = await createMRViaAPI(devToken, {
      projectId,
      description: `E2E-${uid}`,
      mrUrl,
      commercialBranchUrls,
      plannedCommercialReviewDate: `${scheduleDate}T00:00:00.000Z`,
      plannedMainReviewDate: `${mainDateStr}T00:00:00.000Z`,
    })

    await verifyMRStatus(createdMRId, devToken, 'PENDING')
    await verifyReviewRecords(createdMRId, devToken, { branchType: 'HIONE_MAIN', expectedCount: 1, expectedLatestStatus: 'PENDING' })
    const reviews1 = await getReviewRecords(createdMRId, devToken)
    expect(reviews1.filter((r: any) => r.branchType === 'COMMERCIAL').length).toBe(0)

    const reviews2 = await getReviewRecords(createdMRId, devToken)
    const mainReview2 = reviews2.find((r: any) => r.branchType === 'HIONE_MAIN')
    await reviewViaAPI(String(mainReview2.id), seToken, 'MOUSE_REVIEW_APPROVED', 'E2E测试-LC001-主干评审通过')

    await mockJenkinsCallback(mrUrl, 'pass')

    await verifyMRStatus(createdMRId, devToken, 'MOUSE_REVIEW_APPROVED')
    await verifyReviewRecords(createdMRId, devToken, { branchType: 'HIONE_MAIN', expectedCount: 1, expectedLatestStatus: 'MOUSE_REVIEW_APPROVED' })
    const reviews2b = await getReviewRecords(createdMRId, devToken)
    expect(reviews2b.filter((r: any) => r.branchType === 'COMMERCIAL').length).toBe(0)

    await createExportVersionViaAPI(archToken, {
      branchType: 'HIONE_MAIN',
      exportStatus: 'ALL_ALLOWED',
      versionLink: generateVersionUrl(uid),
      remark: generateTestUrl(uid),
      allowedMrUrls: [mrUrl],
    })

    await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_PENDING')
    await verifyReviewRecords(createdMRId, devToken, { branchType: 'COMMERCIAL', expectedCount: 2, expectedLatestStatus: 'COMMERCIAL_PENDING' })

    const reviews4 = await waitForAsyncOperation(
      async () => {
        const r = await getReviewRecords(createdMRId, devToken)
        return r.filter((r: any) => r.branchType === 'COMMERCIAL')
      },
      2,
    )
    for (const cr of reviews4) {
      await reviewViaAPI(String(cr.id), seToken, 'COMMERCIAL_REVIEW_APPROVED', 'E2E测试-LC001-商分评审通过')
    }

    await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_REVIEW_APPROVED')
    await verifyReviewRecords(createdMRId, devToken, { branchType: 'COMMERCIAL', expectedCount: 2, expectedLatestStatus: 'COMMERCIAL_REVIEW_APPROVED' })

    await createExportVersionViaAPI(archToken, {
      branchType: 'COMMERCIAL',
      exportStatus: 'ALL_ALLOWED',
      versionLink: generateVersionUrl(`${uid}-comm`),
      remark: generateTestUrl(`${uid}-comm`),
      allowedMrUrls: [mrUrl],
    })

    await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_MOUSE_RELEASE_APPROVED')
    const approvals5 = await waitForAsyncOperation(
      () => getApprovalsByMR(createdMRId, devToken),
      1,
    )
    expect(approvals5.length).toBeGreaterThan(0)
    const targetApproval = approvals5.find((a: any) => a.branchOwnerIds?.includes('branchowner@example.com')) || approvals5[0]
    const targetApprovalId = String(targetApproval.id)
    expect(targetApproval.status).toBe('PENDING')

    await approveViaAPI(targetApprovalId, archToken, true, 'E2E测试-架构师审批通过')

    await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_MOUSE_RELEASE_APPROVED')
    await verifyApprovalStatus(createdMRId, devToken, 'PENDING', targetApprovalId)

    await approveViaAPI(targetApprovalId, ownerToken, true, 'E2E测试-Owner审批通过')

    await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_MOUSE_RELEASE_APPROVED')
    await verifyApprovalStatus(createdMRId, devToken, 'APPROVED', targetApprovalId)
  })

  /**
   * LC-002: 全流程-主干评审拒绝后重新通过
   *
   * 流程路径：
   * PENDING → MOUSE_REVIEW_REJECTED → (编辑MR触发recreateRejectedReviews)
   * → PENDING → MOUSE_REVIEW_APPROVED → COMMERCIAL_PENDING → ... → 审批APPROVED
   *
   * 关键验证点：
   * - 编辑MR后，主干ReviewRecord新增一条PENDING（原拒绝记录不变）
   * - ReviewRecord总数正确递增
   */
  test('LC-002: 全流程-主干评审拒绝后重新通过', async () => {
    const uid = `LC002-${Date.now()}`
    const mrUrl = generateMrUrl()

    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const nextWeek = new Date()
    nextWeek.setDate(nextWeek.getDate() + 7)
    const scheduleDate = tomorrow.toISOString().split('T')[0]
    const mainDateStr = nextWeek.toISOString().split('T')[0]

    const testuserToken = token
    await ensureSchedule(scheduleDate, testuserToken)

    const devToken = await apiLogin(USERS.developer.email, USERS.developer.password)
    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)
    const archToken = await apiLogin(USERS.architect.email, USERS.architect.password)
    const ownerToken = await apiLogin(USERS.branchowner.email, USERS.branchowner.password)

    const projectId = await getFirstProjectId(testuserToken)
    const commercialBranches = await getSortedCommercialBranches(testuserToken)
    const commercialBranch1Id = String(commercialBranches[0].id)
    const commercialBranch2Id = String(commercialBranches[1].id)

    const commercialBranchUrls: Record<string, string> = {
      [commercialBranch1Id]: generateMrUrl(),
      [commercialBranch2Id]: generateMrUrl(),
    }

    createdMRId = await createMRViaAPI(devToken, {
      projectId,
      description: `E2E-${uid}`,
      mrUrl,
      commercialBranchUrls,
      plannedCommercialReviewDate: `${scheduleDate}T00:00:00.000Z`,
      plannedMainReviewDate: `${mainDateStr}T00:00:00.000Z`,
    })

    await verifyMRStatus(createdMRId, devToken, 'PENDING')
    await verifyReviewRecords(createdMRId, devToken, { branchType: 'HIONE_MAIN', expectedCount: 1, expectedLatestStatus: 'PENDING' })

    const reviews2a = await getReviewRecords(createdMRId, devToken)
    const mainReview2a = reviews2a.find((r: any) => r.branchType === 'HIONE_MAIN')
    await reviewViaAPI(String(mainReview2a.id), seToken, 'MOUSE_REVIEW_REJECTED', 'E2E测试-主干评审拒绝')

    await verifyMRStatus(createdMRId, devToken, 'MOUSE_REVIEW_REJECTED')
    await verifyReviewRecords(createdMRId, devToken, { branchType: 'HIONE_MAIN', expectedCount: 1, expectedLatestStatus: 'MOUSE_REVIEW_REJECTED' })

    const mrDetail = await getMRDetail(createdMRId, devToken)
    const mrData = mrDetail.data || mrDetail
    await updateMRViaAPI(createdMRId, devToken, {
      description: `E2E-${uid}-edited`,
      plannedMainReviewDate: mrData.plannedMainReviewDate,
      plannedCommercialReviewDate: mrData.plannedCommercialReviewDate,
      otherMrUrls: mrData.otherMrUrls || {},
    })

    await verifyMRStatus(createdMRId, devToken, 'PENDING')
    await verifyReviewRecords(createdMRId, devToken, { branchType: 'HIONE_MAIN', expectedCount: 2, expectedLatestStatus: 'PENDING' })

    const reviews2c = await getReviewRecords(createdMRId, devToken)
    const mainPendingReviews = reviews2c.filter((r: any) => r.branchType === 'HIONE_MAIN' && r.status === 'PENDING')
    const latestMainReview = mainPendingReviews[mainPendingReviews.length - 1]
    await reviewViaAPI(String(latestMainReview.id), seToken, 'MOUSE_REVIEW_APPROVED', 'E2E测试-LC002-再次主干评审通过')

    await mockJenkinsCallback(mrUrl, 'pass')

    await verifyMRStatus(createdMRId, devToken, 'MOUSE_REVIEW_APPROVED')
    await verifyReviewRecords(createdMRId, devToken, { branchType: 'HIONE_MAIN', expectedCount: 2, expectedLatestStatus: 'MOUSE_REVIEW_APPROVED' })

    await createExportVersionViaAPI(archToken, {
      branchType: 'HIONE_MAIN',
      exportStatus: 'ALL_ALLOWED',
      versionLink: generateVersionUrl(uid),
      remark: generateTestUrl(uid),
      allowedMrUrls: [mrUrl],
    })

    await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_PENDING')
    await verifyReviewRecords(createdMRId, devToken, { branchType: 'COMMERCIAL', expectedCount: 2, expectedLatestStatus: 'COMMERCIAL_PENDING' })

    const reviews4 = await getReviewRecords(createdMRId, devToken)
    const commercialReviews4 = reviews4.filter((r: any) => r.branchType === 'COMMERCIAL')
    for (const cr of commercialReviews4) {
      await reviewViaAPI(String(cr.id), seToken, 'COMMERCIAL_REVIEW_APPROVED', 'E2E测试-LC002-商分评审通过')
    }

    await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_REVIEW_APPROVED')

    await createExportVersionViaAPI(archToken, {
      branchType: 'COMMERCIAL',
      exportStatus: 'ALL_ALLOWED',
      versionLink: generateVersionUrl(`${uid}-comm`),
      remark: generateTestUrl(`${uid}-comm`),
      allowedMrUrls: [mrUrl],
    })

    await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_MOUSE_RELEASE_APPROVED')

    const approvals6 = await waitForAsyncOperation(
      () => getApprovalsByMR(createdMRId, devToken),
      1,
    )
    const targetApproval6 = approvals6.find((a: any) => a.branchOwnerIds?.includes('branchowner@example.com')) || approvals6[0]
    const approvalId = String(targetApproval6.id)

    await approveViaAPI(approvalId, archToken, true, 'E2E测试-架构师审批通过')
    await verifyApprovalStatus(createdMRId, devToken, 'PENDING', approvalId)

    await approveViaAPI(approvalId, ownerToken, true, 'E2E测试-Owner审批通过')
    await verifyApprovalStatus(createdMRId, devToken, 'APPROVED', approvalId)

    await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_MOUSE_RELEASE_APPROVED')
  })

  /**
   * LC-003: 全流程-商分评审拒绝后重新通过
   *
   * 流程路径：
   * ... → COMMERCIAL_PENDING → COMMERCIAL_REVIEW_REJECTED
   * → (撤回分支A评审) → (编辑MR触发recreateRejectedReviews为分支B创建新记录)
   * → COMMERCIAL_PENDING → COMMERCIAL_REVIEW_APPROVED → ... → 审批APPROVED
   *
   * 关键验证点：
   * - 撤回评审产生"拒绝标记+新PENDING"两条记录
   * - 编辑MR直接提交（不改日期）也能触发recreateRejectedReviews
   * - 每次操作后ReviewRecord总条数正确
   */
  test('LC-003: 全流程-商分评审拒绝后重新通过', async () => {
    const uid = `LC003-${Date.now()}`
    const mrUrl = generateMrUrl()

    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const nextWeek = new Date()
    nextWeek.setDate(nextWeek.getDate() + 7)
    const scheduleDate = tomorrow.toISOString().split('T')[0]
    const mainDateStr = nextWeek.toISOString().split('T')[0]

    const testuserToken = token
    await ensureSchedule(scheduleDate, testuserToken)

    const devToken = await apiLogin(USERS.developer.email, USERS.developer.password)
    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)
    const archToken = await apiLogin(USERS.architect.email, USERS.architect.password)
    const ownerToken = await apiLogin(USERS.branchowner.email, USERS.branchowner.password)

    const projectId = await getFirstProjectId(testuserToken)
    const commercialBranches = await getSortedCommercialBranches(testuserToken)
    const commercialBranch1Id = String(commercialBranches[0].id)
    const commercialBranch2Id = String(commercialBranches[1].id)

    const commercialBranchUrls: Record<string, string> = {
      [commercialBranch1Id]: generateMrUrl(),
      [commercialBranch2Id]: generateMrUrl(),
    }

    createdMRId = await createMRViaAPI(devToken, {
      projectId,
      description: `E2E-${uid}`,
      mrUrl,
      commercialBranchUrls,
      plannedCommercialReviewDate: `${scheduleDate}T00:00:00.000Z`,
      plannedMainReviewDate: `${mainDateStr}T00:00:00.000Z`,
    })

    const reviews1 = await getReviewRecords(createdMRId, devToken)
    const mainReview1 = reviews1.find((r: any) => r.branchType === 'HIONE_MAIN')
    await reviewViaAPI(String(mainReview1.id), seToken, 'MOUSE_REVIEW_APPROVED', 'E2E测试-主干评审通过')

    await mockJenkinsCallback(mrUrl, 'pass')

    await createExportVersionViaAPI(archToken, {
      branchType: 'HIONE_MAIN',
      exportStatus: 'ALL_ALLOWED',
      versionLink: generateVersionUrl(uid),
      remark: generateTestUrl(uid),
      allowedMrUrls: [mrUrl],
    })

    await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_PENDING')

    const reviews4a = await getReviewRecords(createdMRId, devToken)
    const commercialReviews4a = reviews4a.filter((r: any) => r.branchType === 'COMMERCIAL')
    for (const cr of commercialReviews4a) {
      await reviewViaAPI(String(cr.id), seToken, 'COMMERCIAL_REVIEW_REJECTED', 'E2E测试-商分评审拒绝')
    }

    await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_REVIEW_REJECTED')
    await verifyReviewRecords(createdMRId, devToken, { branchType: 'COMMERCIAL', expectedCount: 2, expectedLatestStatus: 'COMMERCIAL_REVIEW_REJECTED' })

    const reviews4b = await getReviewRecords(createdMRId, devToken)
    const branchARejected = reviews4b.find(
      (r: any) => String(r.branchId) === commercialBranch1Id && r.status === 'COMMERCIAL_REVIEW_REJECTED',
    )
    if (branchARejected) {
      await withdrawReviewViaAPI(String(branchARejected.id), seToken, 'E2E测试-撤回分支A评审')
    }

    await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_PENDING')

    const reviews4bAfter = await getReviewRecords(createdMRId, devToken)
    const branchAReviews = reviews4bAfter.filter((r: any) => String(r.branchId) === commercialBranch1Id)
    const branchBReviews = reviews4bAfter.filter((r: any) => String(r.branchId) === commercialBranch2Id)
    expect(branchAReviews.length).toBe(3)
    expect(branchBReviews.length).toBe(1)

    const mrDetail4c = await getMRDetail(createdMRId, devToken)
    const mrData4c = mrDetail4c.data || mrDetail4c
    await updateMRViaAPI(createdMRId, devToken, {
      plannedCommercialReviewDate: mrData4c.plannedCommercialReviewDate,
      otherMrUrls: mrData4c.otherMrUrls || {},
    })

    await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_PENDING')

    const reviews4c = await getReviewRecords(createdMRId, devToken)
    const branchBReviews4c = reviews4c.filter((r: any) => String(r.branchId) === commercialBranch2Id)
    expect(branchBReviews4c.length).toBe(2)

    const reviews4d = await getReviewRecords(createdMRId, devToken)
    const commercialPending4d = reviews4d.filter((r: any) => r.branchType === 'COMMERCIAL' && r.status === 'COMMERCIAL_PENDING')
    for (const cr of commercialPending4d) {
      await reviewViaAPI(String(cr.id), seToken, 'COMMERCIAL_REVIEW_APPROVED', 'E2E测试-LC003-商分评审通过')
    }

    await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_REVIEW_APPROVED')

    await createExportVersionViaAPI(archToken, {
      branchType: 'COMMERCIAL',
      exportStatus: 'ALL_ALLOWED',
      versionLink: generateVersionUrl(`${uid}-comm`),
      remark: generateTestUrl(`${uid}-comm`),
      allowedMrUrls: [mrUrl],
    })

    await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_MOUSE_RELEASE_APPROVED')

    const approvals6 = await waitForAsyncOperation(
      () => getApprovalsByMR(createdMRId, devToken),
      1,
    )
    const targetApproval6 = approvals6.find((a: any) => a.branchOwnerIds?.includes('branchowner@example.com')) || approvals6[0]
    const approvalId = String(targetApproval6.id)

    await approveViaAPI(approvalId, archToken, true, 'E2E测试-架构师审批通过')
    await verifyApprovalStatus(createdMRId, devToken, 'PENDING', approvalId)

    await approveViaAPI(approvalId, ownerToken, true, 'E2E测试-Owner审批通过')
    await verifyApprovalStatus(createdMRId, devToken, 'APPROVED', approvalId)

    await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_MOUSE_RELEASE_APPROVED')
  })
})
