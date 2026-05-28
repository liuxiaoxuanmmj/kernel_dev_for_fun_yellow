/**
 * E2E 测试: REVIEW_WITH_MOUSE_ONLY 状态下 MR 编辑行为
 *
 * 3个用例：
 * - BS-030: 白名单字段编辑成功（plannedCommercialReviewDate + otherMrUrls）
 * - BS-031: 非白名单字段编辑被拦截（description 等返回403）
 * - BS-032: 新增商分分支自动创建商分评审
 *
 * [2026-05-27] REVIEW_WITH_MOUSE_ONLY 与 MOUSE_REVIEW_APPROVED 同等对待：
 * - 允许受限编辑（白名单字段）
 * - 新增商分分支时自动创建商分评审
 *
 * 数据隔离设计：
 * - 每个用例独立创建MR，使用 generateUniqueId() 确保唯一性
 * - 使用独立排班日期，避免并发冲突
 * - 用例结束后自动删除MR
 */

import { test, expect } from '@playwright/test'
import { USERS } from './helpers/login.js'
import {
  apiLogin,
  deleteMR,
  getReviewRecords,
  verifyMRStatus,
  getFirstProjectId,
  getSortedCommercialBranches,
  createMRViaAPI,
  reviewViaAPI,
  generateMrUrl,
  ensureSchedule,
  updateMRViaAPI,
  getMRDetail,
} from './helpers/api-helper.js'

function generateUniqueId(): string {
  return `${Date.now()}-${Math.random().toString(36).substring(2, 8)}`
}

// 串行执行：避免并发时排班创建冲突导致偶发失败
// 注意：不同spec文件之间可并发，本文件内串行
 test.describe.configure({ mode: 'serial' })

test.describe('REVIEW_WITH_MOUSE_ONLY 状态下 MR 编辑行为', () => {
  test.beforeEach(async ({}, testInfo) => {
    testInfo.setTimeout(60000)
  })

  /**
   * BS-030: REVIEW_WITH_MOUSE_ONLY 状态下白名单字段编辑成功
   *
   * 前置：MR主干评审=REVIEW_WITH_MOUSE_ONLY
   * 操作：编辑MR，仅提交 plannedCommercialReviewDate 和 otherMrUrls
   * 预期：HTTP 200，字段更新成功
   */
  test('BS-030: REVIEW_WITH_MOUSE_ONLY 状态下白名单字段编辑成功', async () => {
    const testuserToken = await apiLogin(USERS.testuser.email, USERS.testuser.password)
    const devToken = await apiLogin(USERS.developer.email, USERS.developer.password)
    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    const projectId = await getFirstProjectId(devToken)
    const commercialBranches = await getSortedCommercialBranches(devToken)
    const commercialBranchIds = commercialBranches.slice(0, 1).map((b: any) => String(b.id))

    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const nextWeek = new Date()
    nextWeek.setDate(nextWeek.getDate() + 7)
    const scheduleDate = tomorrow.toISOString().split('T')[0]

    await ensureSchedule(scheduleDate, testuserToken)

    const mrUrl = generateMrUrl()
    const commercialBranchUrls: Record<string, string> = {}
    for (const branch of commercialBranches.slice(0, 1)) {
      commercialBranchUrls[String(branch.id)] = generateMrUrl()
    }

    const mrId = await createMRViaAPI(devToken, {
      projectId,
      description: `E2E-BS030-${generateUniqueId()}`,
      mrUrl,
      commercialBranchUrls,
      plannedCommercialReviewDate: `${scheduleDate}T00:00:00.000Z`,
      plannedMainReviewDate: `${nextWeek.toISOString().split('T')[0]}T00:00:00.000Z`,
    })

    try {
      // 主干评审：仅带小白鼠
      const reviews = await getReviewRecords(mrId, devToken)
      const mainReview = reviews.find((r: any) => r.branchType === 'HIONE_MAIN')
      if (!mainReview) throw new Error('找不到主干评审记录')
      await reviewViaAPI(String(mainReview.id), seToken, 'REVIEW_WITH_MOUSE_ONLY', 'E2E-BS030')

      // 验证MR状态
      await verifyMRStatus(mrId, devToken, 'REVIEW_WITH_MOUSE_ONLY')

      // 白名单字段编辑：修改 plannedCommercialReviewDate
      const newDate = new Date()
      newDate.setDate(newDate.getDate() + 14)
      const newDateStr = newDate.toISOString().split('T')[0]

      await updateMRViaAPI(mrId, devToken, {
        plannedCommercialReviewDate: `${newDateStr}T00:00:00.000Z`,
        otherMrUrls: commercialBranchUrls,
      })

      // 验证字段已持久化
      const updatedMR = await getMRDetail(mrId, devToken)
      expect(updatedMR.plannedCommercialReviewDate).toBe(`${newDateStr}T00:00:00.000Z`)
    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * BS-031: REVIEW_WITH_MOUSE_ONLY 状态下非白名单字段编辑被拦截
   *
   * 前置：MR主干评审=REVIEW_WITH_MOUSE_ONLY
   * 操作：编辑MR，提交 description（非白名单字段）
   * 预期：HTTP 403，提示受限编辑
   */
  test('BS-031: REVIEW_WITH_MOUSE_ONLY 状态下非白名单字段编辑被拦截', async () => {
    const testuserToken = await apiLogin(USERS.testuser.email, USERS.testuser.password)
    const devToken = await apiLogin(USERS.developer.email, USERS.developer.password)
    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    const projectId = await getFirstProjectId(devToken)

    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const nextWeek = new Date()
    nextWeek.setDate(nextWeek.getDate() + 7)
    const scheduleDate = tomorrow.toISOString().split('T')[0]

    await ensureSchedule(scheduleDate, testuserToken)

    const mrUrl = generateMrUrl()
    const mrId = await createMRViaAPI(devToken, {
      projectId,
      description: `E2E-BS031-${generateUniqueId()}`,
      mrUrl,
      plannedCommercialReviewDate: `${scheduleDate}T00:00:00.000Z`,
      plannedMainReviewDate: `${nextWeek.toISOString().split('T')[0]}T00:00:00.000Z`,
    })

    try {
      // 主干评审：仅带小白鼠
      const reviews = await getReviewRecords(mrId, devToken)
      const mainReview = reviews.find((r: any) => r.branchType === 'HIONE_MAIN')
      if (!mainReview) throw new Error('找不到主干评审记录')
      await reviewViaAPI(String(mainReview.id), seToken, 'REVIEW_WITH_MOUSE_ONLY', 'E2E-BS031')

      // 非白名单字段编辑应被拦截（返回403）
      let caught = false
      let errorMessage = ''
      try {
        await updateMRViaAPI(mrId, devToken, {
          description: 'should_be_rejected',
          otherMrUrls: {},
          plannedCommercialReviewDate: `${scheduleDate}T00:00:00.000Z`,
        })
      } catch (e: any) {
        caught = true
        errorMessage = e.message || ''
      }
      expect(caught).toBe(true)
      expect(errorMessage).toContain('403')
    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })

  /**
   * BS-032: REVIEW_WITH_MOUSE_ONLY 状态下新增商分分支自动创建商分评审
   *
   * 前置：MR主干评审=REVIEW_WITH_MOUSE_ONLY，已有规划商评日期排班
   * 操作：编辑MR，在 otherMrUrls 中新增 COMMERCIAL 分支
   * 预期：自动创建 COMMERCIAL_PENDING 评审记录
   */
  test('BS-032: REVIEW_WITH_MOUSE_ONLY 状态下新增商分分支自动创建商分评审', async () => {
    const testuserToken = await apiLogin(USERS.testuser.email, USERS.testuser.password)
    const devToken = await apiLogin(USERS.developer.email, USERS.developer.password)
    const seToken = await apiLogin(USERS.localchiefse.email, USERS.localchiefse.password)

    const projectId = await getFirstProjectId(devToken)
    const commercialBranches = await getSortedCommercialBranches(devToken)
    if (commercialBranches.length < 2) {
      test.skip()
      return
    }

    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const nextWeek = new Date()
    nextWeek.setDate(nextWeek.getDate() + 7)
    const scheduleDate = tomorrow.toISOString().split('T')[0]

    await ensureSchedule(scheduleDate, testuserToken)

    const mrUrl = generateMrUrl()
    // 初始只创建1个商分分支
    const initialCommercialBranchUrls: Record<string, string> = {}
    initialCommercialBranchUrls[String(commercialBranches[0].id)] = generateMrUrl()

    const mrId = await createMRViaAPI(devToken, {
      projectId,
      description: `E2E-BS032-${generateUniqueId()}`,
      mrUrl,
      commercialBranchUrls: initialCommercialBranchUrls,
      plannedCommercialReviewDate: `${scheduleDate}T00:00:00.000Z`,
      plannedMainReviewDate: `${nextWeek.toISOString().split('T')[0]}T00:00:00.000Z`,
    })

    try {
      // 主干评审：仅带小白鼠
      const reviews = await getReviewRecords(mrId, devToken)
      const mainReview = reviews.find((r: any) => r.branchType === 'HIONE_MAIN')
      if (!mainReview) throw new Error('找不到主干评审记录')
      await reviewViaAPI(String(mainReview.id), seToken, 'REVIEW_WITH_MOUSE_ONLY', 'E2E-BS032')

      // 新增第2个商分分支
      const updatedCommercialBranchUrls = {
        ...initialCommercialBranchUrls,
        [String(commercialBranches[1].id)]: generateMrUrl(),
      }

      await updateMRViaAPI(mrId, devToken, {
        otherMrUrls: updatedCommercialBranchUrls,
        plannedCommercialReviewDate: `${scheduleDate}T00:00:00.000Z`,
      })

      // 验证：新增商分分支自动创建了商分评审
      const allReviews = await getReviewRecords(mrId, devToken)
      const newBranchReviews = allReviews.filter(
        (r: any) => r.branchType === 'COMMERCIAL' && String(r.branchId) === String(commercialBranches[1].id)
      )
      expect(newBranchReviews.length).toBeGreaterThan(0)
      const latestReview = newBranchReviews.sort((a: any, b: any) => Number(b.id) - Number(a.id))[0]
      expect(latestReview.status).toBe('COMMERCIAL_PENDING')
    } finally {
      await deleteMR(mrId, testuserToken)
    }
  })
})
