/**
 * E2E 测试: 审批分支场景
 *
 * 3个用例：
 * - BS-016: 审批-架构师拒绝
 * - BS-017: 审批-Owner拒绝
 * - BS-018: 审批-架构师通过后Owner拒绝
 *
 * 核心业务规则：
 * - 任一方拒绝 → ApprovalRecord.status = REJECTED 已拒绝（立即生效）
 * - 单方通过 → ApprovalRecord.status = PENDING 待审批（等待另一方）
 * - 双方通过 → ApprovalRecord.status = APPROVED 已批准
 * - 审批不影响 MRRecord 和 ReviewRecord 的状态
 *
 * 健壮性设计：
 * - 验证时指定 approvalId，避免验证到其他审批记录
 * - 优先选择包含 branchowner@example.com 的审批记录，确保 Owner 可以操作
 */

import { test, expect } from '@playwright/test'
import { USERS } from './helpers/login.js'
import {
  setupTestEnvironment,
  apiLogin,
  approveViaAPI,
  verifyMRStatus,
  verifyApprovalStatus,
  prepareMRToApproval,
  deleteMR,
} from './helpers/api-helper.js'

// 串行执行：避免并发时排班创建冲突导致偶发失败
test.describe.configure({ mode: 'serial' })

test.describe('审批分支场景', () => {
  let mrId: string
  let token: string

  test.beforeEach(async ({}, testInfo) => {
    testInfo.setTimeout(60000)
    await setupTestEnvironment()
    token = await apiLogin(USERS.testuser.email, USERS.testuser.password)
  })

  test.afterEach(async () => {
    if (mrId) await deleteMR(mrId, token)
  })

  /**
   * BS-016: 审批-架构师拒绝
   *
   * 操作：architect选择"拒绝"
   * 预期：
   * - MRRecord.reviewStatus = COMMERCIAL_MOUSE_RELEASE_APPROVED 商分小白鼠准出通过（审批不影响MR状态）
   * - ApprovalRecord.status = REJECTED 已拒绝
   */
  test('BS-016: 审批-架构师拒绝', async () => {
    const { mrId: _mrId, approvalId, devToken } = await prepareMRToApproval()
    mrId = _mrId

    const archToken = await apiLogin(USERS.architect.email, USERS.architect.password)

    await verifyMRStatus(mrId, devToken, 'COMMERCIAL_MOUSE_RELEASE_APPROVED')
    await verifyApprovalStatus(mrId, devToken, 'PENDING', approvalId)

    await approveViaAPI(approvalId, archToken, false, 'E2E测试-架构师拒绝')

    await verifyMRStatus(mrId, devToken, 'COMMERCIAL_MOUSE_RELEASE_APPROVED')
    await verifyApprovalStatus(mrId, devToken, 'REJECTED', approvalId)
  })

  /**
   * BS-017: 审批-Owner拒绝
   *
   * 操作：branchowner选择"拒绝"
   * 预期：
   * - MRRecord.reviewStatus = COMMERCIAL_MOUSE_RELEASE_APPROVED（审批不影响MR状态）
   * - ApprovalRecord.status = REJECTED 已拒绝
   */
  test('BS-017: 审批-Owner拒绝', async () => {
    const { mrId: _mrId, approvalId, devToken } = await prepareMRToApproval()
    mrId = _mrId

    const ownerToken = await apiLogin(USERS.branchowner.email, USERS.branchowner.password)

    await approveViaAPI(approvalId, ownerToken, false, 'E2E测试-Owner拒绝')

    await verifyMRStatus(mrId, devToken, 'COMMERCIAL_MOUSE_RELEASE_APPROVED')
    await verifyApprovalStatus(mrId, devToken, 'REJECTED', approvalId)
  })

  /**
   * BS-018: 审批-架构师通过后Owner拒绝
   *
   * 操作：architect通过 → branchowner拒绝
   * 预期：
   * - architect通过后：MR状态不变，ApprovalRecord=PENDING（单方通过仍PENDING）
   * - branchowner拒绝后：MR状态不变，ApprovalRecord=REJECTED（任一方拒绝立即整体拒绝）
   */
  test('BS-018: 审批-架构师通过后Owner拒绝', async () => {
    const { mrId: _mrId, approvalId, devToken } = await prepareMRToApproval()
    mrId = _mrId

    const archToken = await apiLogin(USERS.architect.email, USERS.architect.password)
    const ownerToken = await apiLogin(USERS.branchowner.email, USERS.branchowner.password)

    await approveViaAPI(approvalId, archToken, true, 'E2E测试-架构师通过')

    await verifyMRStatus(mrId, devToken, 'COMMERCIAL_MOUSE_RELEASE_APPROVED')
    await verifyApprovalStatus(mrId, devToken, 'PENDING', approvalId)

    await approveViaAPI(approvalId, ownerToken, false, 'E2E测试-Owner拒绝')

    await verifyMRStatus(mrId, devToken, 'COMMERCIAL_MOUSE_RELEASE_APPROVED')
    await verifyApprovalStatus(mrId, devToken, 'REJECTED', approvalId)
  })
})
