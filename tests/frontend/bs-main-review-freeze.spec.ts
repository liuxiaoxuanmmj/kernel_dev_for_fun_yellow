/**
 * E2E 测试: 主干评审冻结 + MR 编辑权限补齐
 *
 * 核心业务规则（[2026-04-23] 新增）：
 * - MR 进入商分终态/准出/归档后，主干评审不允许修改结论和撤回
 * - 校验顺序：先看 MR 全流程状态，再看 ReviewRecord 自身状态
 * - COMMERCIAL_PENDING（商分待评审）不冻结主干评审，允许修改结论
 * - MOUSE_RELEASE_APPROVED（主干准出通过）不冻结主干评审，允许修改结论
 *
 * 测试集 A：修改结论 - 冻结状态拦截
 * - A1: 商分评审通过
 * - A2: 商分评审部分通过
 * - A3: 商分评审拒绝
 * - A4: 商分小白鼠准出通过（代表所有 COMMERCIAL_MOUSE* 状态）
 *
 * 测试集 B：撤回评审 - 冻结状态拦截
 * - B1: 商分评审通过时撤回被拦截
 * - B2: 绕过前端直接调接口（撤回）
 *
 * 测试集 C：正常操作未被误拦截
 * - C1: 主干评审通过但未进入商分
 * - C2: 主干评审拒绝后修改结论
 * - C3: 主干评审通过后撤回
 * - C4: 主干评审拒绝后撤回
 * - C5: 主干准出通过（MOUSE_RELEASE_APPROVED）
 * - C6: 商分待评审（COMMERCIAL_PENDING）
 *
 * 测试集 D：边界与健壮性
 * - D1: 待评审状态不能修改结论
 * - D2: 非评审人尝试修改结论
 * - D3: 非评审人尝试撤回
 * - D4: 基于旧记录修改结论（并发场景）
 * - D5: 基于旧记录撤回（并发场景）
 * - D6: 主干准出通过修改结论无副作用
 * - D7: 前端按钮显示一致性（冻结状态隐藏操作按钮）
 *
 * 测试集 E：MR 编辑权限补齐
 * - E1: 商分小白鼠准出通过时禁止编辑
 * - E2: 商分小白鼠准出拒绝时禁止编辑
 * - E3: 商分小白鼠准出部分通过时禁止编辑
 * - E4: 绕过前端直接调接口（编辑 MR）
 * - E5: 主干准出通过时受限编辑生效
 * - E6: 商分待评审时受限编辑生效
 *
 * 注意：
 * - COMMERCIAL_MOUSE_WAIT_RELEASE 目前无法从正常业务流程产生，不测
 * - ARCHIVED 状态未实际使用，不测
 * - 所有 API 驱动测试均串行执行，避免数据冲突
 */

import { test, expect, Page } from '@playwright/test'
import { USERS, pageLogin, BASE_URL } from './helpers/login.js'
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
  prepareMRToMainReviewApproved,
  prepareMRToMainReleaseApprovedNoCommercial,
  prepareMRToApproval,
  prepareMRToMouseOnlyReleaseApproved,
  modifyConclusionViaAPI,
  withdrawReviewViaAPI,
  updateMRViaAPI,
  getMRDetail,
  getSortedCommercialBranches,
  mockJenkinsCallback,
} from './helpers/api-helper.js'

// ==================== 辅助函数 ====================

/**
 * [2026-04-23] 验证 API 调用被预期拦截
 *
 * @param apiCall 返回 Promise 的 API 调用
 * @param expectedMessage 错误响应中应包含的文案
 */
async function expectApiRejected(
  apiCall: () => Promise<any>,
  expectedMessage: string,
): Promise<void> {
  let caught = false
  let errorMessage = ''
  try {
    await apiCall()
  } catch (e: any) {
    caught = true
    errorMessage = e.message || ''
  }
  expect(caught).toBe(true)
  expect(errorMessage).toContain(expectedMessage)
}

/**
 * [2026-04-23] 获取指定 MR 的主干评审记录（最新一条）
 */
async function getMainReview(mrId: string, token: string): Promise<any> {
  const reviews = await getReviewRecords(mrId, token)
  const mainReviews = reviews.filter((r: any) => r.branchType === 'HIONE_MAIN')
  if (mainReviews.length === 0) throw new Error('找不到主干评审记录')
  // 按 createdAt 降序取最新一条
  return mainReviews.sort((a: any, b: any) => Number(new Date(b.createdAt)) - Number(new Date(a.createdAt)))[0]
}

/**
 * [2026-04-23] 生成唯一 MR 描述
 */
function genDesc(prefix: string): string {
  return `E2E-${prefix}-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`
}

/**
 * [2026-04-23] 准备 MR 到商分小白鼠准出拒绝状态（COMMERCIAL_MOUSE_RELEASE_REJECTED）
 */
async function prepareMRToCommercialMouseReleaseRejected(): Promise<{
  mrId: string
  mrUrl: string
  testuserToken: string
  devToken: string
}> {
  const { mrId, mrUrl, commercialReviewIds, testuserToken, devToken } =
    await prepareMRToCommercialPending({ commercialBranchCount: 2 })

  const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

  // 商分评审全部通过
  for (const reviewId of commercialReviewIds) {
    await reviewViaAPI(reviewId, seToken, 'COMMERCIAL_REVIEW_APPROVED', 'E2E-商分通过')
  }

  // 商分准出全部拒绝
  const archToken = await apiLogin(USERS.architect.email, USERS.architect.password)
  await createExportVersionViaAPI(archToken, {
    branchType: 'COMMERCIAL',
    exportStatus: 'ALL_REJECTED',
    versionLink: generateVersionUrl('e2e-rej'),
    remark: generateTestUrl('e2e-rej'),
    rejectedMrUrls: [mrUrl],
    reviewComments: 'E2E测试-商分准出全部拒绝',
  })

  await verifyMRStatus(mrId, devToken, 'COMMERCIAL_MOUSE_RELEASE_REJECTED')
  return { mrId, mrUrl, testuserToken, devToken }
}

/**
 * [2026-04-23] 准备 MR 到商分小白鼠准出部分通过状态（COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED）
 *
 * 策略：对同一个 MR 先后创建两次商分准出。
 * 第一次准出通过 → MR 状态变为 COMMERCIAL_MOUSE_RELEASE_APPROVED。
 * 第二次准出拒绝 → 历史有通过 + 当前拒绝 → 状态变为 COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED。
 * （后端 validateMRReviewStatus 已扩展，允许已准出的 MR 再次参与商分准出）
 */
async function prepareMRToCommercialMouseReleasePartial(): Promise<{
  mrId: string
  mrUrl: string
  testuserToken: string
  devToken: string
}> {
  const { mrId, mrUrl, testuserToken, devToken } =
    await prepareMRToCommercialPending({ commercialBranchCount: 2 })

  const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

  // 商分评审全部通过
  const reviews = await getReviewRecords(mrId, devToken)
  const commercialReviews = reviews.filter((r: any) => r.branchType === 'COMMERCIAL')
  for (const review of commercialReviews) {
    await reviewViaAPI(String(review.id), seToken, 'COMMERCIAL_REVIEW_APPROVED', 'E2E-商分通过')
  }

  const archToken = await apiLogin(USERS.architect.email, USERS.architect.password)

  // 第一次商分准出：全部通过
  await createExportVersionViaAPI(archToken, {
    branchType: 'COMMERCIAL',
    exportStatus: 'ALL_ALLOWED',
    versionLink: generateVersionUrl('e2e-partial-step1'),
    remark: generateTestUrl('e2e-partial-step1'),
    allowedMrUrls: [mrUrl],
  })
  await verifyMRStatus(mrId, devToken, 'COMMERCIAL_MOUSE_RELEASE_APPROVED')

  // 第二次商分准出：全部拒绝（同一 MR，历史有通过 + 当前拒绝 → PARTIAL_APPROVED）
  await createExportVersionViaAPI(archToken, {
    branchType: 'COMMERCIAL',
    exportStatus: 'ALL_REJECTED',
    versionLink: generateVersionUrl('e2e-partial-step2'),
    remark: generateTestUrl('e2e-partial-step2'),
    rejectedMrUrls: [mrUrl],
    reviewComments: 'E2E测试-第二次商分准出拒绝',
  })
  await verifyMRStatus(mrId, devToken, 'COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED')

  return { mrId, mrUrl, testuserToken, devToken }
}

// ==================== 测试套件 ====================

// 串行执行：避免并发时排班创建冲突导致偶发失败
test.describe.configure({ mode: 'serial' })

test.describe('主干评审冻结 + MR 编辑权限补齐', () => {
  test.use({ timeout: 60000 })

  // ---------- 测试集 A：修改结论 - 冻结状态拦截 ----------

  /**
   * A1: 商分评审通过时，主干评审修改结论被拦截
   *
   * 前置：MR 状态 = COMMERCIAL_REVIEW_APPROVED
   * 操作：评审人尝试修改主干结论为拒绝
   * 预期：后端返回 409 Conflict，提示已进入后续流程，MR 状态和评审记录不变
   */
  test('A1: 商分评审通过时，主干评审修改结论被拦截', async () => {
    const { mrId, commercialReviewIds, testuserToken, devToken } =
      await prepareMRToCommercialPending({ commercialBranchCount: 2 })
    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    try {
      // 商分评审全部通过
      for (const reviewId of commercialReviewIds) {
        await reviewViaAPI(reviewId, seToken, 'COMMERCIAL_REVIEW_APPROVED', 'E2E-商分通过')
      }
      await verifyMRStatus(mrId, devToken, 'COMMERCIAL_REVIEW_APPROVED')

      // 主干评审尝试修改结论
      const mainReview = await getMainReview(mrId, devToken)
      await expectApiRejected(
        () => modifyConclusionViaAPI(String(mainReview.id), seToken, 'MOUSE_REVIEW_REJECTED', 'E2E-尝试修改'),
        '当前MR已进入后续流程或补丁集校验中，主干评审结论不允许修改',
      )

      // 验证数据未变
      await verifyMRStatus(mrId, devToken, 'COMMERCIAL_REVIEW_APPROVED')
      await verifyReviewRecords(mrId, devToken, {
        branchType: 'HIONE_MAIN',
        expectedCount: 1,
        expectedLatestStatus: 'MOUSE_REVIEW_APPROVED',
      })
    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * A2: 商分评审部分通过时，主干评审修改结论被拦截
   *
   * 前置：MR 状态 = COMMERCIAL_REVIEW_PARTIAL_APPROVED（1个通过1个拒绝）
   * 预期：修改结论被拦截
   */
  test('A2: 商分评审部分通过时，主干评审修改结论被拦截', async () => {
    const { mrId, commercialReviewIds, testuserToken, devToken } =
      await prepareMRToCommercialPending({ commercialBranchCount: 2 })
    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    try {
      // 第一个通过，第二个拒绝
      await reviewViaAPI(commercialReviewIds[0], seToken, 'COMMERCIAL_REVIEW_APPROVED', 'E2E-商分通过')
      await reviewViaAPI(commercialReviewIds[1], seToken, 'COMMERCIAL_REVIEW_REJECTED', 'E2E-商分拒绝')
      await verifyMRStatus(mrId, devToken, 'COMMERCIAL_REVIEW_PARTIAL_APPROVED')

      const mainReview = await getMainReview(mrId, devToken)
      await expectApiRejected(
        () => modifyConclusionViaAPI(String(mainReview.id), seToken, 'MOUSE_REVIEW_REJECTED', 'E2E-尝试修改'),
        '当前MR已进入后续流程或补丁集校验中，主干评审结论不允许修改',
      )
    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * A3: 商分评审拒绝时，主干评审修改结论被拦截
   *
   * 前置：MR 状态 = COMMERCIAL_REVIEW_REJECTED
   * 预期：修改结论被拦截
   */
  test('A3: 商分评审拒绝时，主干评审修改结论被拦截', async () => {
    const { mrId, commercialReviewIds, testuserToken, devToken } =
      await prepareMRToCommercialPending({ commercialBranchCount: 2 })
    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    try {
      for (const reviewId of commercialReviewIds) {
        await reviewViaAPI(reviewId, seToken, 'COMMERCIAL_REVIEW_REJECTED', 'E2E-商分拒绝')
      }
      await verifyMRStatus(mrId, devToken, 'COMMERCIAL_REVIEW_REJECTED')

      const mainReview = await getMainReview(mrId, devToken)
      await expectApiRejected(
        () => modifyConclusionViaAPI(String(mainReview.id), seToken, 'MOUSE_REVIEW_REJECTED', 'E2E-尝试修改'),
        '当前MR已进入后续流程或补丁集校验中，主干评审结论不允许修改',
      )
    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * A4: 商分小白鼠准出通过时，主干评审修改结论被拦截
   *
   * 前置：MR 状态 = COMMERCIAL_MOUSE_RELEASE_APPROVED（代表所有 COMMERCIAL_MOUSE_* 冻结状态）
   * 预期：修改结论被拦截
   *
   * 注：COMMERCIAL_MOUSE_WAIT_RELEASE 目前无法从正常业务流程产生，代码层面已覆盖
   */
  test('A4: 商分小白鼠准出通过时，主干评审修改结论被拦截', async () => {
    const { mrId, testuserToken, devToken } = await prepareMRToApproval()
    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    try {
      await verifyMRStatus(mrId, devToken, 'COMMERCIAL_MOUSE_RELEASE_APPROVED')

      const mainReview = await getMainReview(mrId, devToken)
      await expectApiRejected(
        () => modifyConclusionViaAPI(String(mainReview.id), seToken, 'MOUSE_REVIEW_REJECTED', 'E2E-尝试修改'),
        '当前MR已进入后续流程或补丁集校验中，主干评审结论不允许修改',
      )
    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  // ---------- 测试集 B：撤回评审 - 冻结状态拦截 ----------

  /**
   * B1: 商分评审通过时，主干评审撤回被拦截
   *
   * 前置：MR 状态 = COMMERCIAL_REVIEW_APPROVED
   * 操作：评审人尝试撤回主干评审
   * 预期：后端返回 409 Conflict，提示已进入后续流程
   */
  test('B1: 商分评审通过时，主干评审撤回被拦截', async () => {
    const { mrId, commercialReviewIds, testuserToken, devToken } =
      await prepareMRToCommercialPending({ commercialBranchCount: 2 })
    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    try {
      for (const reviewId of commercialReviewIds) {
        await reviewViaAPI(reviewId, seToken, 'COMMERCIAL_REVIEW_APPROVED', 'E2E-商分通过')
      }
      await verifyMRStatus(mrId, devToken, 'COMMERCIAL_REVIEW_APPROVED')

      const mainReview = await getMainReview(mrId, devToken)
      await expectApiRejected(
        () => withdrawReviewViaAPI(String(mainReview.id), seToken),
        '当前MR已进入后续流程，主干评审不允许撤回',
      )
    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * B2: 绕过前端直接调接口（撤回）
   *
   * 前置：MR 状态 = COMMERCIAL_REVIEW_REJECTED
   * 操作：绕过前端页面，直接调用撤回评审 API
   * 预期：后端刚性校验拦截，返回 409
   */
  test('B2: 绕过前端直接调接口-撤回被拦截', async () => {
    const { mrId, commercialReviewIds, testuserToken, devToken } =
      await prepareMRToCommercialPending({ commercialBranchCount: 2 })
    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    try {
      for (const reviewId of commercialReviewIds) {
        await reviewViaAPI(reviewId, seToken, 'COMMERCIAL_REVIEW_REJECTED', 'E2E-商分拒绝')
      }
      await verifyMRStatus(mrId, devToken, 'COMMERCIAL_REVIEW_REJECTED')

      const mainReview = await getMainReview(mrId, devToken)
      await expectApiRejected(
        () => withdrawReviewViaAPI(String(mainReview.id), seToken),
        '当前MR已进入后续流程，主干评审不允许撤回',
      )
    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  // ---------- 测试集 C：正常操作未被误拦截 ----------

  /**
   * C1: 主干评审通过但未进入商分，修改结论成功
   *
   * 前置：MR 无商分分支，主干评审 = MOUSE_REVIEW_APPROVED
   * 操作：修改结论为拒绝
   * 预期：成功，MR 状态更新，新建评审记录
   */
  test('C1: 主干评审通过但未进入商分，修改结论成功', async () => {
    const { mrId, mainReviewId, testuserToken, devToken } =
      await prepareMRToMainReviewApproved({ commercialBranchCount: 0 })
    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    try {
      await modifyConclusionViaAPI(mainReviewId, seToken, 'MOUSE_REVIEW_REJECTED', 'E2E-修改结论')
      await verifyMRStatus(mrId, devToken, 'MOUSE_REVIEW_REJECTED')
      await verifyReviewRecords(mrId, devToken, {
        branchType: 'HIONE_MAIN',
        expectedCount: 2,
        expectedLatestStatus: 'MOUSE_REVIEW_REJECTED',
      })
    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * C2: 主干评审拒绝后，修改结论成功
   *
   * 前置：主干评审 = MOUSE_REVIEW_REJECTED
   * 操作：修改结论为仅带小白鼠
   * 预期：成功，MR 状态更新
   */
  test('C2: 主干评审拒绝后，修改结论成功', async () => {
    const { mrId, mrUrl, mainReviewId, testuserToken, devToken } =
      await prepareMRToMainReviewApproved({ commercialBranchCount: 0 })
    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    try {
      // 先改为拒绝
      await modifyConclusionViaAPI(mainReviewId, seToken, 'MOUSE_REVIEW_REJECTED', 'E2E-改为拒绝')
      await verifyMRStatus(mrId, devToken, 'MOUSE_REVIEW_REJECTED')

      // 再改为仅带小白鼠（基于最新记录）
      const mainReview = await getMainReview(mrId, devToken)
      await modifyConclusionViaAPI(String(mainReview.id), seToken, 'REVIEW_WITH_MOUSE_ONLY', 'E2E-改为仅带小白鼠')

      // [2026-05-07] 模拟 Jenkins 补丁集校验通过
      await mockJenkinsCallback(mrUrl, 'pass')
      await verifyMRStatus(mrId, devToken, 'MOUSE_PATCHSET_CHECK_PASS')
    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * C3: 主干评审通过后，撤回成功
   *
   * 前置：主干评审 = MOUSE_REVIEW_APPROVED
   * 预期：撤回成功，MR 状态回退为 PENDING，产生 3 条主干记录
   */
  test('C3: 主干评审通过后，撤回成功', async () => {
    const { mrId, mainReviewId, testuserToken, devToken } =
      await prepareMRToMainReviewApproved({ commercialBranchCount: 0 })
    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    try {
      await withdrawReviewViaAPI(mainReviewId, seToken)
      await verifyMRStatus(mrId, devToken, 'PENDING')

      const reviews = await getReviewRecords(mrId, devToken)
      const mainReviews = reviews.filter((r: any) => r.branchType === 'HIONE_MAIN')
      expect(mainReviews.length).toBe(3) // 原APPROVED + 撤回标记REJECTED + 新PENDING
      expect(mainReviews.sort((a: any, b: any) => Number(new Date(b.createdAt)) - Number(new Date(a.createdAt)))[0].status).toBe('PENDING')
    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * C4: 主干评审拒绝后，撤回成功
   *
   * 前置：主干评审 = MOUSE_REVIEW_REJECTED
   * 预期：撤回成功，MR 状态回退为 PENDING
   */
  test('C4: 主干评审拒绝后，撤回成功', async () => {
    const { mrId, mainReviewId, testuserToken, devToken } =
      await prepareMRToMainReviewApproved({ commercialBranchCount: 0 })
    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    try {
      // 先改为拒绝
      await modifyConclusionViaAPI(mainReviewId, seToken, 'MOUSE_REVIEW_REJECTED', 'E2E-改为拒绝')

      // 再撤回（基于最新记录）
      const mainReview = await getMainReview(mrId, devToken)
      await withdrawReviewViaAPI(String(mainReview.id), seToken)
      await verifyMRStatus(mrId, devToken, 'PENDING')
    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * C5: 主干准出通过（MOUSE_RELEASE_APPROVED）时，修改结论成功
   *
   * 前置：无商分分支，主干准出通过
   * 预期：修改结论成功，不影响其他数据
   */
  test('C5: 主干准出通过时，修改结论成功', async () => {
    const { mrId, testuserToken, devToken } = await prepareMRToMainReleaseApprovedNoCommercial()
    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    try {
      await verifyMRStatus(mrId, devToken, 'MOUSE_RELEASE_APPROVED')
      // [2026-04-23] prepareMRToMainReleaseApprovedNoCommercial 不返回 mainReviewId，需动态获取
      const mainReview = await getMainReview(mrId, devToken)
      await modifyConclusionViaAPI(String(mainReview.id), seToken, 'MOUSE_REVIEW_REJECTED', 'E2E-修改结论')
      await verifyMRStatus(mrId, devToken, 'MOUSE_REVIEW_REJECTED')
    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * C6: 商分待评审（COMMERCIAL_PENDING）时，修改结论成功
   *
   * 前置：有商分分支，主干评审通过，商分评审已创建
   * 操作：修改主干结论为拒绝
   * 预期：成功，MR 状态更新，所有商分评审自动被拒绝
   */
  test('C6: 商分待评审时，修改结论成功', async () => {
    const { mrId, commercialBranchIds, testuserToken, devToken } =
      await prepareMRToCommercialPending({ commercialBranchCount: 2 })
    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    try {
      await verifyMRStatus(mrId, devToken, 'COMMERCIAL_PENDING')

      const mainReview = await getMainReview(mrId, devToken)
      await modifyConclusionViaAPI(String(mainReview.id), seToken, 'MOUSE_REVIEW_REJECTED', 'E2E-修改结论')
      await verifyMRStatus(mrId, devToken, 'MOUSE_REVIEW_REJECTED')

      // 验证商分评审被自动拒绝
      const reviews = await getReviewRecords(mrId, devToken)
      for (const branchId of commercialBranchIds) {
        const commercialRecords = reviews.filter(
          (r: any) => r.branchType === 'COMMERCIAL' && String(r.branchId) === branchId,
        )
        const latest = commercialRecords.sort((a: any, b: any) => Number(new Date(b.createdAt)) - Number(new Date(a.createdAt)))[0]
        expect(latest.status).toBe('COMMERCIAL_REVIEW_REJECTED')
      }
    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  // ---------- 测试集 D：边界与健壮性 ----------

  /**
   * D1: 待评审状态不能修改结论
   *
   * 前置：主干评审 = PENDING
   * 预期：被拦截，提示仍为待评审状态
   */
  test('D1: 待评审状态不能修改结论', async () => {
    const testuserToken = await apiLogin(USERS.testuser.email, USERS.testuser.password)
    const devToken = await apiLogin(USERS.developer.email, USERS.developer.password)
    const projectId = await getFirstProjectId(devToken)

    const mrUrl = generateMrUrl()
    const mrId = await createMRViaAPI(devToken, {
      projectId,
      description: genDesc('D1'),
      mrUrl,
      plannedMainReviewDate: `${new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]}T00:00:00.000Z`,
    })

    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    try {
      const mainReview = await getMainReview(mrId, devToken)
      await expectApiRejected(
        () => modifyConclusionViaAPI(String(mainReview.id), seToken, 'MOUSE_REVIEW_REJECTED', 'E2E-尝试修改'),
        '当前评审记录仍为待评审状态',
      )
    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * D2: 非评审人尝试修改结论
   *
   * 前置：主干评审 = MOUSE_REVIEW_APPROVED，当前用户不是评审人
   * 预期：权限校验拦截（403）
   */
  test('D2: 非评审人尝试修改结论被拦截', async () => {
    const { mrId, mainReviewId, testuserToken, devToken } =
      await prepareMRToMainReviewApproved({ commercialBranchCount: 0 })

    try {
      // developer 不是主干评审人（评审人是 localchiefse）
      const devToken2 = await apiLogin(USERS.developer.email, USERS.developer.password)
      await expectApiRejected(
        () => modifyConclusionViaAPI(mainReviewId, devToken2, 'MOUSE_REVIEW_REJECTED', 'E2E-越权修改'),
        '只有评审人才能修改结论',
      )
    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * D3: 非评审人尝试撤回被拦截
   *
   * 前置：主干评审 = MOUSE_REVIEW_APPROVED
   * 预期：权限校验拦截（403）
   */
  test('D3: 非评审人尝试撤回被拦截', async () => {
    const { mrId, mainReviewId, testuserToken, devToken } =
      await prepareMRToMainReviewApproved({ commercialBranchCount: 0 })

    try {
      const devToken2 = await apiLogin(USERS.developer.email, USERS.developer.password)
      await expectApiRejected(
        () => withdrawReviewViaAPI(mainReviewId, devToken2),
        '只有评审人才能撤回评审',
      )
    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * D4: 基于旧记录修改结论（并发/二次修改场景）
   *
   * 前置：主干评审 = MOUSE_REVIEW_APPROVED
   * 步骤：
   *   1. 第一次修改结论成功（创建新记录，旧记录 ID 失效）
   *   2. 使用旧的 reviewId 再次修改
   * 预期：第二次被拦截，提示不是最新记录
   */
  test('D4: 基于旧记录修改结论被拦截', async () => {
    const { mrId, mainReviewId, testuserToken, devToken } =
      await prepareMRToMainReviewApproved({ commercialBranchCount: 0 })
    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    try {
      // 第一次修改成功（创建了新记录，mainReviewId 对应的记录已不是最新）
      await modifyConclusionViaAPI(mainReviewId, seToken, 'MOUSE_REVIEW_REJECTED', 'E2E-第一次修改')

      // 使用旧的 mainReviewId 再次修改
      await expectApiRejected(
        () => modifyConclusionViaAPI(mainReviewId, seToken, 'REVIEW_WITH_MOUSE_ONLY', 'E2E-基于旧记录修改'),
        '评审记录已变更，请刷新页面后重试',
      )
    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * D5: 基于旧记录撤回被拦截
   *
   * 前置：主干评审 = MOUSE_REVIEW_APPROVED
   * 步骤：
   *   1. 先撤回成功（创建了新的 PENDING 记录，旧记录 ID 失效）
   *   2. 使用旧的 reviewId 再次撤回
   * 预期：第二次被拦截
   */
  test('D5: 基于旧记录撤回被拦截', async () => {
    const { mrId, mainReviewId, testuserToken, devToken } =
      await prepareMRToMainReviewApproved({ commercialBranchCount: 0 })
    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    try {
      // 第一次撤回成功
      await withdrawReviewViaAPI(mainReviewId, seToken)

      // 使用旧的 mainReviewId 再次撤回
      await expectApiRejected(
        () => withdrawReviewViaAPI(mainReviewId, seToken),
        '评审记录已变更，请刷新页面后重试',
      )
    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * D6: 主干准出通过状态下修改结论，不影响非关联数据
   *
   * 前置：无商分分支，主干准出通过
   * 操作：修改主干结论为拒绝
   * 预期：仅 MR 状态和主干评审记录变更，无其他副作用
   */
  test('D6: 主干准出通过修改结论无副作用', async () => {
    const { mrId, testuserToken, devToken } = await prepareMRToMainReleaseApprovedNoCommercial()
    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    try {
      const reviewsBefore = await getReviewRecords(mrId, devToken)
      const commercialCountBefore = reviewsBefore.filter((r: any) => r.branchType === 'COMMERCIAL').length

      // [2026-04-23] prepareMRToMainReleaseApprovedNoCommercial 不返回 mainReviewId，需动态获取
      const mainReview = await getMainReview(mrId, devToken)
      await modifyConclusionViaAPI(String(mainReview.id), seToken, 'MOUSE_REVIEW_REJECTED', 'E2E-修改结论')

      // 验证无商分评审记录被创建/修改
      const reviewsAfter = await getReviewRecords(mrId, devToken)
      const commercialCountAfter = reviewsAfter.filter((r: any) => r.branchType === 'COMMERCIAL').length
      expect(commercialCountAfter).toBe(commercialCountBefore)
    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * D7: 前端按钮显示一致性 - 冻结状态隐藏操作按钮
   *
   * 前置：MR 状态 = COMMERCIAL_REVIEW_APPROVED
   * 操作：登录主干评审页面，找到对应评审行的操作列
   * 预期：
   *   - "修改结论"按钮不存在
   *   - 点击评审人打开弹窗后，"撤回评审"按钮不存在
   */
  test('D7: 前端按钮显示一致性-冻结状态隐藏操作按钮', async ({ page }) => {
    const { mrId, commercialReviewIds, testuserToken, devToken } =
      await prepareMRToCommercialPending({ commercialBranchCount: 2 })
    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    try {
      // 商分评审全部通过，使 MR 进入冻结状态
      for (const reviewId of commercialReviewIds) {
        await reviewViaAPI(reviewId, seToken, 'COMMERCIAL_REVIEW_APPROVED', 'E2E-商分通过')
      }

      // 登录页面
      await pageLogin(page, USERS.localchiefse.email, USERS.localchiefse.password)

      // 查找包含 MR 描述的行
      const mrDetail = await getMRDetail(mrId, devToken)
      const mrData = mrDetail.data || mrDetail
      const description = mrData.description || ''

      // [2026-04-23] 访问主干评审页面
      await page.goto(`${BASE_URL}/mainbranch-reviews`)
      await page.waitForSelector('.ant-table-row', { timeout: 30000 })
      await page.waitForTimeout(1500)

      // [2026-04-23] 表格中 MR 描述超过 30 字符会被截断，使用前缀匹配查找行
      const descPrefix = description.slice(0, 25)
      const row = page.locator('.ant-table-row').filter({ hasText: descPrefix })
      await row.waitFor({ timeout: 10000 })

      // 验证该行操作列没有"修改结论"按钮
      const modifyBtn = row.locator('button', { hasText: '修改结论' })
      await expect(modifyBtn).toHaveCount(0)

      // 点击"查看"按钮打开弹窗
      const viewBtn = row.locator('button', { hasText: '查看' })
      await viewBtn.click()

      // 等待弹窗出现
      await page.locator('.main-branch-modal').waitFor({ timeout: 5000 })

      // 验证弹窗中没有"撤回评审"按钮
      const withdrawBtn = page.locator('.main-branch-modal button', { hasText: '撤回评审' })
      await expect(withdrawBtn).toHaveCount(0)
    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  // ---------- 测试集 E：MR 编辑权限补齐 ----------

  /**
   * E1: 商分小白鼠准出通过时，禁止编辑 MR
   *
   * 前置：MR 状态 = COMMERCIAL_MOUSE_RELEASE_APPROVED
   * 预期：编辑 MR 被拦截
   */
  test('E1: 商分小白鼠准出通过时，禁止编辑MR', async () => {
    const { mrId, testuserToken, devToken } = await prepareMRToApproval()

    try {
      await verifyMRStatus(mrId, devToken, 'COMMERCIAL_MOUSE_RELEASE_APPROVED')
      await expectApiRejected(
        () => updateMRViaAPI(mrId, devToken, { description: 'E2E-尝试编辑' }),
        '当前MR已进入后续流程或补丁集校验中，禁止编辑',
      )
    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * E2: 商分小白鼠准出拒绝时，禁止编辑 MR
   *
   * 前置：MR 状态 = COMMERCIAL_MOUSE_RELEASE_REJECTED
   * 预期：编辑 MR 被拦截
   */
  test('E2: 商分小白鼠准出拒绝时，禁止编辑MR', async () => {
    const { mrId, testuserToken, devToken } = await prepareMRToCommercialMouseReleaseRejected()

    try {
      await verifyMRStatus(mrId, devToken, 'COMMERCIAL_MOUSE_RELEASE_REJECTED')
      await expectApiRejected(
        () => updateMRViaAPI(mrId, devToken, { description: 'E2E-尝试编辑' }),
        '当前MR已进入后续流程或补丁集校验中，禁止编辑',
      )
    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * E3: 商分小白鼠准出部分通过时，禁止编辑 MR
   *
   * 前置：MR 状态 = COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED
   * 预期：编辑 MR 被拦截
   */
  test('E3: 商分小白鼠准出部分通过时，禁止编辑MR', async () => {
    const { mrId, testuserToken, devToken } = await prepareMRToCommercialMouseReleasePartial()

    try {
      await verifyMRStatus(mrId, devToken, 'COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED')
      await expectApiRejected(
        () => updateMRViaAPI(mrId, devToken, { description: 'E2E-尝试编辑' }),
        '当前MR已进入后续流程或补丁集校验中，禁止编辑',
      )
    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * E4: 绕过前端直接调接口（编辑 MR）
   *
   * 前置：MR 状态 = COMMERCIAL_MOUSE_RELEASE_APPROVED
   * 操作：绕过前端页面，直接调用更新 MR API
   * 预期：后端刚性校验拦截
   */
  test('E4: 绕过前端直接调接口-编辑MR被拦截', async () => {
    const { mrId, testuserToken, devToken } = await prepareMRToApproval()

    try {
      await verifyMRStatus(mrId, devToken, 'COMMERCIAL_MOUSE_RELEASE_APPROVED')
      await expectApiRejected(
        () => updateMRViaAPI(mrId, devToken, { description: 'E2E-绕过前端编辑' }),
        '当前MR已进入后续流程或补丁集校验中，禁止编辑',
      )
    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * E5: 主干准出通过时，受限编辑仍然生效
   *
   * 前置：MR 状态 = MOUSE_RELEASE_APPROVED（无商分分支）
   * 操作：尝试修改 MR 描述（不允许），修改 plannedCommercialReviewDate（允许）
   * 预期：描述修改被拒，日期修改成功
   */
  test('E5: 主干准出通过时，受限编辑生效', async () => {
    const { mrId, testuserToken, devToken } = await prepareMRToMainReleaseApprovedNoCommercial()

    try {
      // 尝试修改不允许的字段（mrUrl / description）
      await expectApiRejected(
        () => updateMRViaAPI(mrId, devToken, { description: 'E2E-尝试修改描述' }),
        '当前MR处于受限编辑状态',
      )

      // 修改允许的字段（plannedCommercialReviewDate）
      const newDate = `${new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]}T00:00:00.000Z`
      await updateMRViaAPI(mrId, devToken, { plannedCommercialReviewDate: newDate })

      // 验证修改成功
      const detail = await getMRDetail(mrId, devToken)
      const data = detail.data || detail
      expect(data.plannedCommercialReviewDate).toBe(newDate)
    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * E6: 商分待评审时，受限编辑仍然生效
   *
   * 前置：MR 状态 = COMMERCIAL_PENDING
   * 操作：尝试修改 MR 描述（不允许），修改 otherMrUrls（允许）
   * 预期：描述修改被拒，otherMrUrls 修改成功
   */
  test('E6: 商分待评审时，受限编辑生效', async () => {
    const { mrId, testuserToken, devToken } = await prepareMRToCommercialPending({ commercialBranchCount: 2 })

    try {
      // 尝试修改不允许的字段
      await expectApiRejected(
        () => updateMRViaAPI(mrId, devToken, { description: 'E2E-尝试修改描述' }),
        '当前MR处于受限编辑状态',
      )

      // 修改允许的字段（otherMrUrls，需保留原有日期字段）
      const mrDetail = await getMRDetail(mrId, devToken)
      const mrData = mrDetail.data || mrDetail

      const commercialBranches = await getSortedCommercialBranches(devToken)
      const newBranch = commercialBranches[commercialBranches.length - 1]
      const newOtherMrUrls: Record<string, string> = {}
      newOtherMrUrls[String(newBranch.id)] = generateMrUrl()

      const updateData: Record<string, any> = { otherMrUrls: newOtherMrUrls }
      if (mrData.plannedCommercialReviewDate) {
        updateData.plannedCommercialReviewDate = mrData.plannedCommercialReviewDate
      }

      await updateMRViaAPI(mrId, devToken, updateData)

      // 验证修改成功
      const detail = await getMRDetail(mrId, devToken)
      const data = detail.data || detail
      expect(Object.keys(data.otherMrUrls || {}).length).toBeGreaterThan(0)
    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })
})
