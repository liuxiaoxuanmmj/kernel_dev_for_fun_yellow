/**
 * E2E 测试: 主干小白鼠准出分支场景
 *
 * 4个用例：
 * - BS-003: 部分准出（有商分分支）→ COMMERCIAL_PENDING（PARTIAL_ALLOWED也创建商分ReviewRecord）
 * - BS-004: 全部拒绝 → MOUSE_RELEASE_REJECTED，无商分ReviewRecord
 * - BS-005: 一个MR被多个准出记录关联
 * - BS-007: 全部准出（REVIEW_WITH_MOUSE_ONLY）→ 与APPROVED同等，创建商分ReviewRecord
 *
 * 核心业务规则：
 * - PARTIAL_ALLOWED + MR在准出列表 + 主干评审MOUSE_REVIEW_APPROVED → 创建商分ReviewRecord
 * - ALL_REJECTED → MR状态=MOUSE_RELEASE_REJECTED，不创建商分ReviewRecord
 * - [2026-05-27] REVIEW_WITH_MOUSE_ONLY + ALL_ALLOWED + 有商分分支 → 创建商分ReviewRecord，MR状态=COMMERCIAL_PENDING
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
  test.beforeEach(async ({}, testInfo) => {
    testInfo.setTimeout(60000)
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
   * BS-007: 主干准出-全部准出（REVIEW_WITH_MOUSE_ONLY）
   *
   * 操作：主干评审结论为REVIEW_WITH_MOUSE_ONLY，architect创建准出记录（全部准出）
   * 预期：
   * - [2026-05-27] MR有关联商分分支时，自动创建商分ReviewRecord
   * - MR状态=COMMERCIAL_PENDING（有商分分支）或 MOUSE_RELEASE_APPROVED（无商分分支）
   */
  test('BS-007: 主干准出-全部准出（REVIEW_WITH_MOUSE_ONLY）', async () => {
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
