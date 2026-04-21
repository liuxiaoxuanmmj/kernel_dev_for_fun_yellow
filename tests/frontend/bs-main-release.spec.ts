/**
 * E2E 测试: 主干小白鼠准出分支场景
 *
 * 6个用例：
 * - BS-002: 全部准出（有商分分支）→ COMMERCIAL_PENDING
 * - BS-003: 部分准出（有商分分支）→ COMMERCIAL_PENDING（PARTIAL_ALLOWED也创建商分ReviewRecord）
 * - BS-004: 全部拒绝 → MOUSE_RELEASE_REJECTED，无商分ReviewRecord
 * - BS-005: 一个MR被多个准出记录关联
 * - BS-006: 全部准出（无商分分支）→ MOUSE_RELEASE_APPROVED
 * - BS-007: 全部准出（REVIEW_WITH_MOUSE_ONLY）→ MOUSE_RELEASE_APPROVED，无商分ReviewRecord
 *
 * 核心业务规则：
 * - ALL_ALLOWED/PARTIAL_ALLOWED + MR在准出列表 + 主干评审MOUSE_REVIEW_APPROVED → 创建商分ReviewRecord
 * - ALL_REJECTED → MR状态=MOUSE_RELEASE_REJECTED，不创建商分ReviewRecord
 * - 无商分分支 + ALL_ALLOWED → MR状态=MOUSE_RELEASE_APPROVED
 * - REVIEW_WITH_MOUSE_ONLY + ALL_ALLOWED → MR状态=MOUSE_RELEASE_APPROVED，不创建商分ReviewRecord
 * - rejectedMrUrls 中的链接必须是系统中已存在的MR链接
 *
 * 健壮性设计：
 * - 部分准出需要创建第二个MR作为被拒绝的MR链接
 * - 版本链接使用唯一标识符，避免多次执行冲突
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
  prepareMRToMainReleaseApprovedNoCommercial,
  prepareMRToMouseOnlyReleaseApproved,
  createExportVersionViaAPI,
  createMRViaAPI,
  waitForAsyncOperation,
} from './helpers/api-helper.js'

// 串行执行：避免并发时排班创建冲突导致偶发失败
test.describe.configure({ mode: 'serial' })

test.describe('主干小白鼠准出分支场景', () => {
  test.use({ timeout: 60000 })

  /**
   * BS-002: 主干准出-全部准出（有商分分支）
   *
   * 操作：architect创建准出记录（全部准出）
   * 预期：
   * - MRRecord.reviewStatus = COMMERCIAL_PENDING 商分待评审
   * - 2条商分ReviewRecord，status = COMMERCIAL_PENDING
   */
  test('BS-002: 主干准出-全部准出（有商分分支）', async () => {
    const { mrId, mrUrl, testuserToken, devToken } =
      await prepareMRToMainReviewApproved({ commercialBranchCount: 2 })

    const archToken = await apiLogin(USERS.architect.email, USERS.architect.password)

    try {
      await createExportVersionViaAPI(archToken, {
        branchType: 'HIONE_MAIN',
        exportStatus: 'ALL_ALLOWED',
        versionLink: generateVersionUrl('bs002'),
        remark: generateTestUrl('bs002'),
        allowedMrUrls: [mrUrl],
      })

      // 验证：MR状态=COMMERCIAL_PENDING，2条商分ReviewRecord
      await verifyMRStatus(mrId, devToken, 'COMMERCIAL_PENDING')
      await verifyReviewRecords(mrId, devToken, { branchType: 'COMMERCIAL', expectedCount: 2, expectedLatestStatus: 'COMMERCIAL_PENDING' })

    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * BS-003: 主干准出-部分准出（有商分分支）
   *
   * 操作：architect创建准出记录（部分准出：mrUrl准出，mrUrl2拒绝）
   * 预期：
   * - MRRecord.reviewStatus = COMMERCIAL_PENDING（PARTIAL_ALLOWED也创建商分ReviewRecord）
   * - 2条商分ReviewRecord，status = COMMERCIAL_PENDING
   *
   * 注意：rejectedMrUrls 必须是系统中已存在的MR链接，所以需要创建第二个MR
   */
  test('BS-003: 主干准出-部分准出（有商分分支）', async () => {
    const { mrId, mrUrl, testuserToken, devToken } =
      await prepareMRToMainReviewApproved({ commercialBranchCount: 2 })

    const archToken = await apiLogin(USERS.architect.email, USERS.architect.password)

    // 创建第二个MR作为被拒绝的MR（部分准出需要另一个MR链接）
    const { mrId: mrId2, mrUrl: mrUrl2 } = await prepareMRToMainReviewApproved({ commercialBranchCount: 0 })

    try {
      await createExportVersionViaAPI(archToken, {
        branchType: 'HIONE_MAIN',
        exportStatus: 'PARTIAL_ALLOWED',
        versionLink: generateVersionUrl('bs003'),
        remark: generateTestUrl('bs003'),
        allowedMrUrls: [mrUrl],
        rejectedMrUrls: [mrUrl2],
        reviewComments: 'E2E测试-部分准出评审意见',
      })

      // 验证：MR状态=COMMERCIAL_PENDING（PARTIAL_ALLOWED也创建商分ReviewRecord）
      await verifyMRStatus(mrId, devToken, 'COMMERCIAL_PENDING')
      await verifyReviewRecords(mrId, devToken, { branchType: 'COMMERCIAL', expectedCount: 2, expectedLatestStatus: 'COMMERCIAL_PENDING' })

    } finally {
      await deleteMR(mrId, testuserToken)
      await deleteMR(mrId2, testuserToken)
    }
  })

  /**
   * BS-004: 主干准出-全部拒绝
   *
   * 操作：architect创建准出记录（全部拒绝）
   * 预期：
   * - MRRecord.reviewStatus = MOUSE_RELEASE_REJECTED 主干小白鼠准出拒绝
   * - 无商分ReviewRecord
   */
  test('BS-004: 主干准出-全部拒绝', async () => {
    const { mrId, mrUrl, testuserToken, devToken } =
      await prepareMRToMainReviewApproved({ commercialBranchCount: 2 })

    const archToken = await apiLogin(USERS.architect.email, USERS.architect.password)

    try {
      await createExportVersionViaAPI(archToken, {
        branchType: 'HIONE_MAIN',
        exportStatus: 'ALL_REJECTED',
        versionLink: generateVersionUrl('bs004'),
        remark: generateTestUrl('bs004'),
        rejectedMrUrls: [mrUrl],
        reviewComments: 'E2E测试-全部拒绝评审意见',
      })

      // 验证：MR状态=MOUSE_RELEASE_REJECTED
      await verifyMRStatus(mrId, devToken, 'MOUSE_RELEASE_REJECTED')
      const reviews = await getReviewRecords(mrId, devToken)
      expect(reviews.filter((r: any) => r.branchType === 'COMMERCIAL').length).toBe(0)

    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * BS-005: 主干准出-一个MR被多个准出记录关联
   *
   * 操作：创建第1次全部准出 → 创建第2次部分准出（同一个MR链接）
   * 预期：
   * - 第1次：MR状态=COMMERCIAL_PENDING，2条商分ReviewRecord
   * - 第2次：商分ReviewRecord数量不变（已存在不重复创建）
   */
  test('BS-005: 主干准出-一个MR被多个准出记录关联', async () => {
    const { mrId, mrUrl, testuserToken, devToken } =
      await prepareMRToMainReviewApproved({ commercialBranchCount: 2 })

    const archToken = await apiLogin(USERS.architect.email, USERS.architect.password)

    // 创建第二个MR作为部分准出中被拒绝的MR
    const { mrId: mrId2, mrUrl: mrUrl2 } = await prepareMRToMainReviewApproved({ commercialBranchCount: 0 })

    try {
      // 第1次：全部准出
      await createExportVersionViaAPI(archToken, {
        branchType: 'HIONE_MAIN',
        exportStatus: 'ALL_ALLOWED',
        versionLink: generateVersionUrl('bs005-1'),
        remark: generateTestUrl('bs005-1'),
        allowedMrUrls: [mrUrl],
      })

      // 验证第1次：MR状态=COMMERCIAL_PENDING，2条商分ReviewRecord
      await verifyMRStatus(mrId, devToken, 'COMMERCIAL_PENDING')
      await verifyReviewRecords(mrId, devToken, { branchType: 'COMMERCIAL', expectedCount: 2, expectedLatestStatus: 'COMMERCIAL_PENDING' })

      // 第2次：部分准出（同一个MR链接准出，mrUrl2拒绝）
      await createExportVersionViaAPI(archToken, {
        branchType: 'HIONE_MAIN',
        exportStatus: 'PARTIAL_ALLOWED',
        versionLink: generateVersionUrl('bs005-2'),
        remark: generateTestUrl('bs005-2'),
        allowedMrUrls: [mrUrl],
        rejectedMrUrls: [mrUrl2],
        reviewComments: 'E2E测试-第2次部分准出',
      })

      // 验证第2次：商分ReviewRecord数量不变（已存在不重复创建）
      await verifyReviewRecords(mrId, devToken, { branchType: 'COMMERCIAL', expectedCount: 2, expectedLatestStatus: 'COMMERCIAL_PENDING' })

    } finally {
      await deleteMR(mrId, testuserToken)
      await deleteMR(mrId2, testuserToken)
    }
  })

  /**
   * BS-006: 主干准出-全部准出（无商分分支）
   *
   * 操作：architect创建准出记录（全部准出），MR无商分分支
   * 预期：
   * - MRRecord.reviewStatus = MOUSE_RELEASE_APPROVED 主干小白鼠准出通过
   * - 无商分ReviewRecord
   */
  test('BS-006: 主干准出-全部准出（无商分分支）', async () => {
    const { mrId, mrUrl, testuserToken, devToken } =
      await prepareMRToMainReleaseApprovedNoCommercial()

    const archToken = await apiLogin(USERS.architect.email, USERS.architect.password)

    try {
      await createExportVersionViaAPI(archToken, {
        branchType: 'HIONE_MAIN',
        exportStatus: 'ALL_ALLOWED',
        versionLink: generateVersionUrl('bs006'),
        remark: generateTestUrl('bs006'),
        allowedMrUrls: [mrUrl],
      })

      // 验证：MR状态=MOUSE_RELEASE_APPROVED（无商分分支）
      await verifyMRStatus(mrId, devToken, 'MOUSE_RELEASE_APPROVED')
      const reviews = await getReviewRecords(mrId, devToken)
      expect(reviews.filter((r: any) => r.branchType === 'COMMERCIAL').length).toBe(0)

    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * BS-007: 主干准出-全部准出（REVIEW_WITH_MOUSE_ONLY）
   *
   * 操作：主干评审结论为REVIEW_WITH_MOUSE_ONLY，architect创建准出记录（全部准出）
   * 预期：
   * - MRRecord.reviewStatus = MOUSE_RELEASE_APPROVED 主干小白鼠准出通过
   * - 无商分ReviewRecord（REVIEW_WITH_MOUSE_ONLY不触发商分评审）
   */
  test('BS-007: 主干准出-全部准出（REVIEW_WITH_MOUSE_ONLY）', async () => {
    const { mrId, mrUrl, testuserToken, devToken } =
      await prepareMRToMouseOnlyReleaseApproved()

    try {
      // 验证：MR状态=MOUSE_RELEASE_APPROVED
      await verifyMRStatus(mrId, devToken, 'MOUSE_RELEASE_APPROVED')
      // 验证：无商分ReviewRecord
      const reviews = await getReviewRecords(mrId, devToken)
      expect(reviews.filter((r: any) => r.branchType === 'COMMERCIAL').length).toBe(0)

    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })
})
