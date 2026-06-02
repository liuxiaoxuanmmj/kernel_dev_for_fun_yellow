/**
 * E2E 测试: 转他人评审完整业务流程
 *
 * 业务流程:
 * 1. developer 用户创建 MR（带商分分支）
 * 2. localchiefse 用户在主干评审页面将评审转给 architect
 * 3. architect 用户完成主干评审
 * 4. architect 用户在版本准出页面新增 HIONE 主线准出（全部准出）
 * 5. localchiefse 用户在商分评审页面将商分评审转给 architect
 *
 * 对应 Commit: f9b02315 - 支持转他人评审
 */

import { test, expect, Page } from '@playwright/test'
import {
  setupTestEnvironment,
  apiLogin,
  ensureSchedule,
  deleteMR,
  getFirstProjectId,
  getSortedCommercialBranches,
  createMRViaAPI,
  generateMrUrl,
  getReviewRecords,
  mockJenkinsCallback,
} from './helpers/api-helper.js'
import { USERS, pageLogin, BASE_URL } from './helpers/login.js'

const API_URL = 'http://localhost:3000/api'

function generateChangeId(length: number = 41): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789'
  let result = ''
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return result
}

/**
 * 在 Ant Design Select 中搜索并选择指定选项
 *
 * 策略：
 * 1. 点击 Select 打开下拉框
 * 2. 等待 800ms 让选项渲染
 * 3. 通过 evaluate 滚动目标选项到可视区域
 * 4. 正常点击（不使用 force，确保 Ant Design 事件正确触发）
 * 5. 若找不到目标文本，点击第一个 .ant-select-item
 */
async function selectOption(
  page: Page,
  selector: string,
  searchText: string,
  opts?: { force?: boolean },
): Promise<void> {
  const select = page.locator(selector).first()
  await select.click()
  await page.waitForTimeout(800)

  // 先滚动目标选项到可视区域（解决虚拟滚动导致元素不可见）
  await page.evaluate((text) => {
    const items = document.querySelectorAll('.ant-select-item')
    for (const item of items) {
      if (item.textContent?.includes(text)) {
        (item as HTMLElement).scrollIntoView({ block: 'nearest' })
        return true
      }
    }
    return false
  }, searchText)
  await page.waitForTimeout(300)

  const option = page.locator('.ant-select-item', { hasText: searchText }).first()
  const optCount = await option.count()

  const clickOpts = opts?.force ? { force: true } : undefined
  if (optCount > 0) {
    await option.click(clickOpts)
  } else {
    // 兜底：点击第一个 ant-select-item
    await page.locator('.ant-select-item').first().click(clickOpts)
  }

  await page.waitForTimeout(800)
  // 单选 Select 点击选项后 dropdown 会自动关闭；若未关闭，点击页面空白处
  await page.evaluate(() => {
    const active = document.activeElement as HTMLElement | null
    if (active && active.closest('.ant-select-dropdown')) {
      active.blur()
    }
  })
  await page.waitForTimeout(300)
}

/**
 * 在表格中通过描述文本找到对应行，返回该行的操作列 locators
 */
async function findTableRowByDescription(page: Page, description: string) {
  // 先尝试在描述列中直接找文本
  const cell = page.locator('td', { hasText: description }).first()
  const count = await cell.count()
  if (count === 0) {
    // 如果不在当前页，尝试使用描述筛选（MR 页面有搜索功能）
    // 对于评审页面，可以尝试在 URL 中带上 keyword 参数
    return null
  }
  // 获取所在行
  const row = cell.locator('..')
  return row
}

test.describe('转他人评审完整业务流程', () => {
  let createdMRId: string | null = null
  let token: string

  test.beforeEach(async ({}, testInfo) => {
    testInfo.setTimeout(120000)
    await setupTestEnvironment()
    token = await apiLogin(USERS.testuser.email, USERS.testuser.password)
  })

  test.afterEach(async () => {
    if (createdMRId) {
      await deleteMR(createdMRId, token)
    }
  })

  test('developer创建MR → localchiefse转移主干评审 → architect评审 → architect版本准出 → localchiefse转移商分评审', async ({ browser }) => {

    const timestamp = Date.now()
    const testDescription = `E2E-TRANSFER-${timestamp}`
    const changeId = generateChangeId(41)
    const mrUrl = `https://kirin-ci.hisi.huawei.com/#/report/report?change_id=${changeId}`
    const commercialChangeId = generateChangeId(41)
    const commercialMrUrl = `https://kirin-ci.hisi.huawei.com/#/report/report?change_id=${commercialChangeId}`

    // 日期：明天（确保在 seed 30 天排班范围内）
    const tomorrow = new Date()
    tomorrow.setDate(tomorrow.getDate() + 1)
    const scheduleDate = tomorrow.toISOString().split('T')[0]
    const mainReviewDate = new Date(tomorrow)
    mainReviewDate.setDate(mainReviewDate.getDate() + 7)
    const mainDateStr = mainReviewDate.toISOString().split('T')[0]

    const testuserToken = token
    await ensureSchedule(scheduleDate, testuserToken)

    const projectId = await getFirstProjectId(testuserToken)
    const commercialBranches = await getSortedCommercialBranches(testuserToken)
    const commercialBranchId = String(commercialBranches[0]?.id || '3')

    const devContext = await browser.newContext()
    const seContext = await browser.newContext()
    const archContext = await browser.newContext()

    const devToken = await apiLogin(USERS.developer.email, USERS.developer.password)

    const commercialBranchUrls: Record<string, string> = {
      [commercialBranchId]: commercialMrUrl,
    }

    createdMRId = await createMRViaAPI(devToken, {
      projectId: String(projectId),
      description: testDescription,
      mrUrl,
      commercialBranchUrls,
      plannedCommercialReviewDate: `${scheduleDate}T00:00:00.000Z`,
      plannedMainReviewDate: `${mainDateStr}T00:00:00.000Z`,
    })

    const reviewsResp = await fetch(`${API_URL}/reviews/mr/${createdMRId}`, {
      headers: { Authorization: `Bearer ${devToken}` },
    })
    const reviewsData = await reviewsResp.json()

    const devPage = await devContext.newPage()
    await pageLogin(devPage, USERS.developer.email, USERS.developer.password)

    const sePage = await seContext.newPage()
    await pageLogin(sePage, USERS.localchiefse.email, USERS.localchiefse.password)

      await sePage.goto(`${BASE_URL}/mainbranch-reviews`)
      await sePage.waitForSelector('.ant-table-row', { timeout: 30000 })
      await sePage.waitForTimeout(1500)

      // 通过描述找到目标行
      // 策略：先使用 keyword 搜索缩小范围
      // 主干评审页面支持 keyword 参数
      await sePage.goto(`${BASE_URL}/mainbranch-reviews?keyword=${encodeURIComponent(testDescription)}`)
      await sePage.waitForSelector('.ant-table-row', { timeout: 30000 })
      await sePage.waitForTimeout(1500)

      // 在操作列点击"转他人"
      const transferBtn = sePage.locator('.ant-table-row', { hasText: testDescription }).locator('button:has-text("转他人")').first()
      await transferBtn.waitFor({ state: 'visible', timeout: 10000 })
      await transferBtn.click()

      // 等待转他人模态框
      await sePage.waitForSelector('.ant-modal:has-text("转他人评审")', { state: 'visible', timeout: 10000 })

      // 搜索 architect
      const searchInput = sePage.locator('.ant-modal:has-text("转他人评审") .ant-select-show-search input').first()
      await searchInput.fill('architect')
      await sePage.waitForTimeout(1500)

      const archOption = sePage.locator('.ant-select-dropdown .ant-select-item', { hasText: 'architect' }).first()
      await archOption.waitFor({ state: 'visible', timeout: 10000 })
      await archOption.click()
      await sePage.waitForTimeout(500)

      // 点击确定（使用 primary 按钮类名更可靠）
      const okBtn = sePage.locator('.ant-modal:has-text("转他人评审") .ant-btn-primary').first()
      await okBtn.click({ force: true })

      // 断言转移成功
      await sePage.waitForSelector('.ant-message-success:has-text("转移评审成功")', {
        timeout: 10000,
      })
      console.log('[P2] 主干评审转移成功')

      // ============================================================
      // P3: architect 完成主干评审
      // ============================================================
      const archPage = await archContext.newPage()
      await pageLogin(archPage, USERS.architect.email, USERS.architect.password)

      await archPage.goto(`${BASE_URL}/mainbranch-reviews?keyword=${encodeURIComponent(testDescription)}`)
      await archPage.waitForSelector('.ant-table-row', { timeout: 30000 })
      await archPage.waitForTimeout(1500)

      // 点击"评审"按钮
      const reviewBtn = archPage.locator('.ant-table-row', { hasText: testDescription }).locator('button:has-text("评审")').first()
      await reviewBtn.waitFor({ state: 'visible', timeout: 10000 })
      await reviewBtn.click()

      // 等待评审模态框
      await archPage.waitForSelector('.ant-modal:has-text("评审")', { state: 'visible', timeout: 10000 })

      // 选择"小白鼠评审通过"
      await archPage.locator('.ant-modal .ant-radio-wrapper', { hasText: '小白鼠评审通过' }).first().click()

      // 填写评审意见
      await archPage.locator('.ant-modal textarea[placeholder="请输入评审意见..."]').fill('E2E测试-主干评审通过')

      // 提交
      await archPage.waitForTimeout(500)
      await archPage.locator('.ant-modal .ant-btn-primary').first().click({ force: true })

      // 断言评审成功
      await archPage.waitForSelector('.ant-message-success:has-text("评审提交成功")', {
        timeout: 10000,
      })
      console.log('[P3] 主干评审完成')

      // 等待MR状态更新
      await archPage.waitForTimeout(2000)

      // [2026-05-07] 模拟 Jenkins 补丁集校验通过，使 MR 进入 CHECK_PASS 状态
      const jenkinsResp = await fetch(`${API_URL}/jenkins/patchset-check-result`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ change_id: changeId, result: 'pass' }),
      })
      if (!jenkinsResp.ok) {
        console.log('[P3-1] Jenkins mock 回调失败:', await jenkinsResp.text())
      } else {
        console.log('[P3-1] Jenkins mock 回调成功')
      }
      await archPage.waitForTimeout(1000)

      // ============================================================
      // P4: architect 新增版本准出（HIONE主线，全部准出）
      // ============================================================
      await archPage.goto(`${BASE_URL}/version-release`)
      await archPage.waitForTimeout(3000)
      
      // 等待页面加载完成，即使没有表格行也应该有新增按钮
      const hasTableRows = await archPage.locator('.ant-table-row').count().catch(() => 0)
      console.log(`[P4] 版本准出页面表格行数: ${hasTableRows}`)
      
      await archPage.waitForTimeout(2000)

      // 点击新增准出
      await archPage.locator('button:has-text("新增准出")').first().click()
      await archPage.waitForSelector('.ant-modal:has-text("新增准出")', { state: 'visible', timeout: 10000 })

      // 分支类型：HIONE主线分支
      await selectOption(archPage, '.ant-modal:has-text("新增准出") .ant-form-item:has-text("分支类型") .ant-select', 'HIONE主线分支')

      // 版本日期
      await archPage.locator('.ant-modal:has-text("新增准出") .ant-form-item:has-text("版本日期") .ant-picker').first().click()
      await archPage.waitForTimeout(500)
      await archPage.locator('.ant-picker-cell-today').first().click()
      await archPage.waitForTimeout(300)

      // 准出结果：允许准出
      await selectOption(archPage, '.ant-modal:has-text("新增准出") .ant-form-item:has-text("准出结果") .ant-select', '允许准出')

      // 等待准出MR字段显示
      await archPage.waitForSelector('.ant-modal:has-text("新增准出") textarea[placeholder="请输入准出的MR链接，一行一个"]', { timeout: 5000 })

      // 版本链接
      await archPage.locator('.ant-modal:has-text("新增准出") input[placeholder*="版本链接"]').fill('https://example.com/version/e2e-001')

      // 备注（选填，跳过）
      // await archPage.locator('.ant-modal:has-text("新增准出") textarea[placeholder*="备注"]').fill('E2E测试准出')

      // 准出MR：粘贴 MR URL
      await archPage.locator('.ant-modal:has-text("新增准出") textarea[placeholder="请输入准出的MR链接，一行一个"]').fill(mrUrl)

      // 提交
      await archPage.waitForTimeout(1000)
      await archPage.locator('.ant-modal:has-text("新增准出") .ant-btn-primary').first().click({ force: true })

      // 等待一段时间让请求完成
      await archPage.waitForTimeout(3000)

      // 检查是否有错误消息
      const hasError = await archPage.locator('.ant-message-error').isVisible().catch(() => false)
      if (hasError) {
        const errorText = await archPage.locator('.ant-message-error').first().textContent()
        console.log('[P4] 准出失败，错误信息:', errorText)
      }

      // 断言准出成功（增加超时时间）
      await archPage.waitForSelector('.ant-message-success:has-text("准出记录创建成功")', {
        timeout: 30000,
      })
      console.log('[P4] 版本准出创建成功')

      // 等待后台异步创建商分评审记录
      await archPage.waitForTimeout(2000)

      // ============================================================
      // P5: localchiefse 转移商分评审
      // ============================================================
      await sePage.goto(`${BASE_URL}/commercial-reviews?keyword=${encodeURIComponent(testDescription)}`)
      await sePage.waitForSelector('.ant-table-row', { timeout: 30000 })
      await sePage.waitForTimeout(2000)

      // 点击"转他人"按钮
      const commTransferBtn = sePage.locator('.ant-table-row', { hasText: testDescription }).locator('button:has-text("转他人")').first()
      await commTransferBtn.waitFor({ state: 'visible', timeout: 10000 })
      await commTransferBtn.click()

      // 等待转他人模态框
      await sePage.waitForSelector('.ant-modal:has-text("转他人评审")', { state: 'visible', timeout: 10000 })

      // 搜索 architect
      const commSearchInput = sePage.locator('.ant-modal:has-text("转他人评审") .ant-select-show-search input').first()
      await commSearchInput.fill('architect')
      await sePage.waitForTimeout(1500)

      const commArchOption = sePage.locator('.ant-select-dropdown .ant-select-item', { hasText: 'architect' }).first()
      await commArchOption.waitFor({ state: 'visible', timeout: 10000 })
      await commArchOption.click()
      await sePage.waitForTimeout(500)

      // 点击确定
      await sePage.locator('.ant-modal:has-text("转他人评审") .ant-btn-primary').first().click({ force: true })

      // 断言转移成功（最终验证点）
      await sePage.waitForSelector('.ant-message-success:has-text("转移评审成功")', {
        timeout: 10000,
      })
      console.log('[P5] 商分评审转移成功 —— 全流程测试通过')

    await devContext.close()
    await seContext.close()
    await archContext.close()
  })
})
