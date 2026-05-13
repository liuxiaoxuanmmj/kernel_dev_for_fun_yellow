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
  test.beforeEach(async ({}, testInfo) => {
    testInfo.setTimeout(120000)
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

    const testuserToken = await apiLogin(USERS.testuser.email, USERS.testuser.password)
    await ensureSchedule(scheduleDate, testuserToken)

    const devToken = await apiLogin(USERS.developer.email, USERS.developer.password)
    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)
    const archToken = await apiLogin(USERS.architect.email, USERS.architect.password)
    const ownerToken = await apiLogin(USERS.branchowner.email, USERS.branchowner.password)

    const projectId = await getFirstProjectId(testuserToken)
    const commercialBranches = await getSortedCommercialBranches(testuserToken)
    const commercialBranch1Id = String(commercialBranches[0].id)
    const commercialBranch2Id = String(commercialBranches[1].id)

    let createdMRId: string | null = null

    try {
      // 阶段1: developer 通过API创建MR（2个商分分支）
      console.log(`[LC-001 阶段1] developer 创建MR`)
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
      console.log(`[LC-001 阶段1] MR创建成功: id=${createdMRId}`)

      // 验证：MR状态=PENDING 主干待评审，只有主干ReviewRecord，无商分ReviewRecord
      await verifyMRStatus(createdMRId, devToken, 'PENDING')
      await verifyReviewRecords(createdMRId, devToken, { branchType: 'HIONE_MAIN', expectedCount: 1, expectedLatestStatus: 'PENDING' })
      const reviews1 = await getReviewRecords(createdMRId, devToken)
      expect(reviews1.filter((r: any) => r.branchType === 'COMMERCIAL').length).toBe(0)

      // 阶段2: localchiefse 主干评审通过
      console.log('[LC-001 阶段2] localchiefse 主干评审通过')
      const reviews2 = await getReviewRecords(createdMRId, devToken)
      const mainReview2 = reviews2.find((r: any) => r.branchType === 'HIONE_MAIN')
      await reviewViaAPI(String(mainReview2.id), seToken, 'MOUSE_REVIEW_APPROVED', 'E2E测试-LC001-主干评审通过')

      // [2026-05-07] 模拟 Jenkins 补丁集校验通过
      await mockJenkinsCallback(mrUrl, 'pass')

      // 验证：MR状态=MOUSE_REVIEW_APPROVED 补丁集校验通过，仍无商分ReviewRecord
      await verifyMRStatus(createdMRId, devToken, 'MOUSE_REVIEW_APPROVED')
      await verifyReviewRecords(createdMRId, devToken, { branchType: 'HIONE_MAIN', expectedCount: 1, expectedLatestStatus: 'MOUSE_REVIEW_APPROVED' })
      const reviews2b = await getReviewRecords(createdMRId, devToken)
      expect(reviews2b.filter((r: any) => r.branchType === 'COMMERCIAL').length).toBe(0)

      // 阶段3: architect 主干小白鼠准出（全部准出）
      console.log('[LC-001 阶段3] architect 主干小白鼠准出')
      await createExportVersionViaAPI(archToken, {
        branchType: 'HIONE_MAIN',
        exportStatus: 'ALL_ALLOWED',
        versionLink: generateVersionUrl(uid),
        remark: generateTestUrl(uid),
        allowedMrUrls: [mrUrl],
      })

      // 验证：MR状态=COMMERCIAL_PENDING 商分待评审，自动创建2条商分ReviewRecord
      await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_PENDING')
      await verifyReviewRecords(createdMRId, devToken, { branchType: 'COMMERCIAL', expectedCount: 2, expectedLatestStatus: 'COMMERCIAL_PENDING' })

      // 阶段4: localchiefse 商分评审通过（2个分支）
      console.log('[LC-001 阶段4] localchiefse 商分评审通过')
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

      // 验证：MR状态=COMMERCIAL_REVIEW_APPROVED 商分评审全部通过
      await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_REVIEW_APPROVED')
      await verifyReviewRecords(createdMRId, devToken, { branchType: 'COMMERCIAL', expectedCount: 2, expectedLatestStatus: 'COMMERCIAL_REVIEW_APPROVED' })

      // 阶段5: architect 商分小白鼠准出（全部准出）
      console.log('[LC-001 阶段5] architect 商分小白鼠准出')
      await createExportVersionViaAPI(archToken, {
        branchType: 'COMMERCIAL',
        exportStatus: 'ALL_ALLOWED',
        versionLink: generateVersionUrl(`${uid}-comm`),
        remark: generateTestUrl(`${uid}-comm`),
        allowedMrUrls: [mrUrl],
      })

      // 验证：MR状态=COMMERCIAL_MOUSE_RELEASE_APPROVED 商分小白鼠准出通过，自动创建ApprovalRecord
      await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_MOUSE_RELEASE_APPROVED')
      const approvals5 = await waitForAsyncOperation(
        () => getApprovalsByMR(createdMRId, devToken),
        1,
      )
      expect(approvals5.length).toBeGreaterThan(0)
      const targetApproval = approvals5.find((a: any) => a.branchOwnerIds?.includes('branchowner@example.com')) || approvals5[0]
      const targetApprovalId = String(targetApproval.id)
      expect(targetApproval.status).toBe('PENDING')

      // 阶段6a: architect 审批通过
      console.log('[LC-001 阶段6a] architect 审批通过')
      await approveViaAPI(targetApprovalId, archToken, true, 'E2E测试-架构师审批通过')

      // 验证：MR状态不变，ApprovalRecord仍为PENDING（单方通过）
      await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_MOUSE_RELEASE_APPROVED')
      await verifyApprovalStatus(createdMRId, devToken, 'PENDING', targetApprovalId)

      // 阶段6b: branchowner 审批通过
      console.log('[LC-001 阶段6b] branchowner 审批通过')
      await approveViaAPI(targetApprovalId, ownerToken, true, 'E2E测试-Owner审批通过')

      // 验证：MR状态不变（审批不影响MR状态），ApprovalRecord=APPROVED
      await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_MOUSE_RELEASE_APPROVED')
      await verifyApprovalStatus(createdMRId, devToken, 'APPROVED', targetApprovalId)

      console.log('[LC-001] 全流程-全部通过 测试完成 ✓')

    } finally {
      if (createdMRId) {
        console.log(`[LC-001 Cleanup] 删除测试 MR: ${createdMRId}`)
        await deleteMR(createdMRId, testuserToken)
      }
    }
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

    const testuserToken = await apiLogin(USERS.testuser.email, USERS.testuser.password)
    await ensureSchedule(scheduleDate, testuserToken)

    const devToken = await apiLogin(USERS.developer.email, USERS.developer.password)
    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)
    const archToken = await apiLogin(USERS.architect.email, USERS.architect.password)
    const ownerToken = await apiLogin(USERS.branchowner.email, USERS.branchowner.password)

    const projectId = await getFirstProjectId(testuserToken)
    const commercialBranches = await getSortedCommercialBranches(testuserToken)
    const commercialBranch1Id = String(commercialBranches[0].id)
    const commercialBranch2Id = String(commercialBranches[1].id)

    let createdMRId: string | null = null

    try {
      // 阶段1: developer 通过API创建MR（2个商分分支）
      console.log('[LC-002 阶段1] developer 创建MR')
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
      console.log(`[LC-002 阶段1] MR创建成功: id=${createdMRId}`)

      await verifyMRStatus(createdMRId, devToken, 'PENDING')
      await verifyReviewRecords(createdMRId, devToken, { branchType: 'HIONE_MAIN', expectedCount: 1, expectedLatestStatus: 'PENDING' })

      // 阶段2a: localchiefse 主干评审拒绝
      console.log('[LC-002 阶段2a] localchiefse 主干评审拒绝')
      const reviews2a = await getReviewRecords(createdMRId, devToken)
      const mainReview2a = reviews2a.find((r: any) => r.branchType === 'HIONE_MAIN')
      await reviewViaAPI(String(mainReview2a.id), seToken, 'MOUSE_REVIEW_REJECTED', 'E2E测试-主干评审拒绝')

      await verifyMRStatus(createdMRId, devToken, 'MOUSE_REVIEW_REJECTED')
      await verifyReviewRecords(createdMRId, devToken, { branchType: 'HIONE_MAIN', expectedCount: 1, expectedLatestStatus: 'MOUSE_REVIEW_REJECTED' })

      // 阶段2b: developer 编辑MR重新提交（通过API修改描述，触发recreateRejectedReviews）
      console.log('[LC-002 阶段2b] developer 编辑MR重新提交')
      const mrDetail = await getMRDetail(createdMRId, devToken)
      const mrData = mrDetail.data || mrDetail
      await updateMRViaAPI(createdMRId, devToken, {
        description: `E2E-${uid}-edited`,
        plannedMainReviewDate: mrData.plannedMainReviewDate,
        plannedCommercialReviewDate: mrData.plannedCommercialReviewDate,
        otherMrUrls: mrData.otherMrUrls || {},
      })

      // 验证：MR状态=PENDING，主干ReviewRecord共2条（原MOUSE_REVIEW_REJECTED + 新增PENDING）
      await verifyMRStatus(createdMRId, devToken, 'PENDING')
      await verifyReviewRecords(createdMRId, devToken, { branchType: 'HIONE_MAIN', expectedCount: 2, expectedLatestStatus: 'PENDING' })

      // 阶段2c: localchiefse 再次主干评审通过
      console.log('[LC-002 阶段2c] localchiefse 再次主干评审通过')
      const reviews2c = await getReviewRecords(createdMRId, devToken)
      const mainPendingReviews = reviews2c.filter((r: any) => r.branchType === 'HIONE_MAIN' && r.status === 'PENDING')
      const latestMainReview = mainPendingReviews[mainPendingReviews.length - 1]
      await reviewViaAPI(String(latestMainReview.id), seToken, 'MOUSE_REVIEW_APPROVED', 'E2E测试-LC002-再次主干评审通过')

      // [2026-05-07] 模拟 Jenkins 补丁集校验通过
      await mockJenkinsCallback(mrUrl, 'pass')

      await verifyMRStatus(createdMRId, devToken, 'MOUSE_REVIEW_APPROVED')
      await verifyReviewRecords(createdMRId, devToken, { branchType: 'HIONE_MAIN', expectedCount: 2, expectedLatestStatus: 'MOUSE_REVIEW_APPROVED' })

      // 阶段3-6: 同LC-001（主干准出→商分评审→商分准出→审批）
      console.log('[LC-002 阶段3] architect 主干准出')
      await createExportVersionViaAPI(archToken, {
        branchType: 'HIONE_MAIN',
        exportStatus: 'ALL_ALLOWED',
        versionLink: generateVersionUrl(uid),
        remark: generateTestUrl(uid),
        allowedMrUrls: [mrUrl],
      })

      await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_PENDING')
      await verifyReviewRecords(createdMRId, devToken, { branchType: 'COMMERCIAL', expectedCount: 2, expectedLatestStatus: 'COMMERCIAL_PENDING' })

      console.log('[LC-002 阶段4] localchiefse 商分评审通过')
      const reviews4 = await getReviewRecords(createdMRId, devToken)
      const commercialReviews4 = reviews4.filter((r: any) => r.branchType === 'COMMERCIAL')
      for (const cr of commercialReviews4) {
        await reviewViaAPI(String(cr.id), seToken, 'COMMERCIAL_REVIEW_APPROVED', 'E2E测试-LC002-商分评审通过')
      }

      await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_REVIEW_APPROVED')

      console.log('[LC-002 阶段5] architect 商分准出')
      await createExportVersionViaAPI(archToken, {
        branchType: 'COMMERCIAL',
        exportStatus: 'ALL_ALLOWED',
        versionLink: generateVersionUrl(`${uid}-comm`),
        remark: generateTestUrl(`${uid}-comm`),
        allowedMrUrls: [mrUrl],
      })

      await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_MOUSE_RELEASE_APPROVED')

      console.log('[LC-002 阶段6] 双方审批通过')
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

      // 验证：审批不影响MR状态
      await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_MOUSE_RELEASE_APPROVED')

      console.log('[LC-002] 全流程-主干评审拒绝后重新通过 测试完成 ✓')

    } finally {
      if (createdMRId) {
        console.log(`[LC-002 Cleanup] 删除测试 MR: ${createdMRId}`)
        await deleteMR(createdMRId, testuserToken)
      }
    }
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

    const testuserToken = await apiLogin(USERS.testuser.email, USERS.testuser.password)
    await ensureSchedule(scheduleDate, testuserToken)

    const devToken = await apiLogin(USERS.developer.email, USERS.developer.password)
    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)
    const archToken = await apiLogin(USERS.architect.email, USERS.architect.password)
    const ownerToken = await apiLogin(USERS.branchowner.email, USERS.branchowner.password)

    const projectId = await getFirstProjectId(testuserToken)
    const commercialBranches = await getSortedCommercialBranches(testuserToken)
    const commercialBranch1Id = String(commercialBranches[0].id)
    const commercialBranch2Id = String(commercialBranches[1].id)

    let createdMRId: string | null = null

    try {
      // 阶段1-3: 通过API准备到商分待评审状态
      console.log('[LC-003 阶段1-3] 准备MR到商分待评审状态')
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

      // 主干评审通过
      const reviews1 = await getReviewRecords(createdMRId, devToken)
      const mainReview1 = reviews1.find((r: any) => r.branchType === 'HIONE_MAIN')
      await reviewViaAPI(String(mainReview1.id), seToken, 'MOUSE_REVIEW_APPROVED', 'E2E测试-主干评审通过')

      // [2026-05-07] 模拟 Jenkins 补丁集校验通过
      await mockJenkinsCallback(mrUrl, 'pass')

      // 主干准出通过
      await createExportVersionViaAPI(archToken, {
        branchType: 'HIONE_MAIN',
        exportStatus: 'ALL_ALLOWED',
        versionLink: generateVersionUrl(uid),
        remark: generateTestUrl(uid),
        allowedMrUrls: [mrUrl],
      })

      await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_PENDING')
      console.log(`[LC-003 阶段1-3] MR已到商分待评审: id=${createdMRId}`)

      // 阶段4a: localchiefse 商分评审拒绝（2个分支都拒绝）
      console.log('[LC-003 阶段4a] localchiefse 商分评审拒绝')
      const reviews4a = await getReviewRecords(createdMRId, devToken)
      const commercialReviews4a = reviews4a.filter((r: any) => r.branchType === 'COMMERCIAL')
      for (const cr of commercialReviews4a) {
        await reviewViaAPI(String(cr.id), seToken, 'COMMERCIAL_REVIEW_REJECTED', 'E2E测试-商分评审拒绝')
      }

      await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_REVIEW_REJECTED')
      await verifyReviewRecords(createdMRId, devToken, { branchType: 'COMMERCIAL', expectedCount: 2, expectedLatestStatus: 'COMMERCIAL_REVIEW_REJECTED' })

      // 阶段4b: localchiefse 撤回分支A评审（通过API）
      console.log('[LC-003 阶段4b] localchiefse 撤回分支A评审')
      const reviews4b = await getReviewRecords(createdMRId, devToken)
      const branchARejected = reviews4b.find(
        (r: any) => String(r.branchId) === commercialBranch1Id && r.status === 'COMMERCIAL_REVIEW_REJECTED',
      )
      if (branchARejected) {
        await withdrawReviewViaAPI(String(branchARejected.id), seToken, 'E2E测试-撤回分支A评审')
      }

      // 验证：MR状态=COMMERCIAL_PENDING（分支A已撤回产生新PENDING）
      await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_PENDING')

      // 验证：分支A的ReviewRecord=3条（原1条REJECTED + 撤回标记1条REJECTED + 新1条PENDING）
      // 分支B的ReviewRecord=1条REJECTED不变
      const reviews4bAfter = await getReviewRecords(createdMRId, devToken)
      const branchAReviews = reviews4bAfter.filter((r: any) => String(r.branchId) === commercialBranch1Id)
      const branchBReviews = reviews4bAfter.filter((r: any) => String(r.branchId) === commercialBranch2Id)
      expect(branchAReviews.length).toBe(3)
      expect(branchBReviews.length).toBe(1)

      // 阶段4c: developer 编辑MR直接提交（不改日期，触发recreateRejectedReviews）
      console.log('[LC-003 阶段4c] developer 编辑MR直接提交')
      const mrDetail4c = await getMRDetail(createdMRId, devToken)
      const mrData4c = mrDetail4c.data || mrDetail4c
      // 受限编辑状态：只允许编辑 plannedCommercialReviewDate 和 otherMrUrls
      await updateMRViaAPI(createdMRId, devToken, {
        plannedCommercialReviewDate: mrData4c.plannedCommercialReviewDate,
        otherMrUrls: mrData4c.otherMrUrls || {},
      })

      // 验证：MR状态=COMMERCIAL_PENDING
      await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_PENDING')

      // 验证：分支B新增1条COMMERCIAL_PENDING（recreateRejectedReviews为被拒绝的分支创建新记录）
      const reviews4c = await getReviewRecords(createdMRId, devToken)
      const branchBReviews4c = reviews4c.filter((r: any) => String(r.branchId) === commercialBranch2Id)
      expect(branchBReviews4c.length).toBe(2)

      // 阶段4d: localchiefse 商分评审通过（2个分支的PENDING记录）
      console.log('[LC-003 阶段4d] localchiefse 商分评审通过')
      const reviews4d = await getReviewRecords(createdMRId, devToken)
      const commercialPending4d = reviews4d.filter((r: any) => r.branchType === 'COMMERCIAL' && r.status === 'COMMERCIAL_PENDING')
      for (const cr of commercialPending4d) {
        await reviewViaAPI(String(cr.id), seToken, 'COMMERCIAL_REVIEW_APPROVED', 'E2E测试-LC003-商分评审通过')
      }

      await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_REVIEW_APPROVED')

      // 阶段5-6: 商分准出→审批
      console.log('[LC-003 阶段5] architect 商分准出')
      await createExportVersionViaAPI(archToken, {
        branchType: 'COMMERCIAL',
        exportStatus: 'ALL_ALLOWED',
        versionLink: generateVersionUrl(`${uid}-comm`),
        remark: generateTestUrl(`${uid}-comm`),
        allowedMrUrls: [mrUrl],
      })

      await verifyMRStatus(createdMRId, devToken, 'COMMERCIAL_MOUSE_RELEASE_APPROVED')

      console.log('[LC-003 阶段6] 双方审批通过')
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

      console.log('[LC-003] 全流程-商分评审拒绝后重新通过 测试完成 ✓')

    } finally {
      if (createdMRId) {
        console.log(`[LC-003 Cleanup] 删除测试 MR: ${createdMRId}`)
        await deleteMR(createdMRId, testuserToken)
      }
    }
  })
})
