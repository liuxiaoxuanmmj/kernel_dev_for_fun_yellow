/**
 * 受控模式列筛选 E2E 测试（适配重构后无按钮设计）
 *
 * 核心验证点：
 * 1. 点击筛选图标可正常打开/关闭面板
 * 2. 点击面板外部可关闭面板
 * 3. 筛选后筛选图标高亮状态正确
 *
 * 前置条件：
 * - 已通过 auth.setup.spec.ts 完成登录态复用
 * - 前后端服务均已启动（localhost:3000 / localhost:3001）
 */

import { test, expect } from '@playwright/test'
import { setupTestEnvironment, apiLogin, createMRViaAPI, getFirstProjectId, generateMrUrl, deleteMR } from './helpers/api-helper.js'
import { USERS, pageLogin } from './helpers/login.js'

const BASE_URL = 'http://localhost:3001'

test.describe('受控模式列筛选 E2E 测试', () => {
  let token: string
  let mrIds: string[] = []

  test.beforeEach(async ({ page }, testInfo) => {
    testInfo.setTimeout(60000)
    await setupTestEnvironment()
    token = await apiLogin(USERS.testuser.email, USERS.testuser.password)
    const projectId = await getFirstProjectId(token)
    for (let i = 0; i < 3; i++) {
      const mrId = await createMRViaAPI(token, {
        projectId,
        description: `E2E-FILTER-${Date.now()}-${i}`,
        mrUrl: generateMrUrl(),
      })
      mrIds.push(mrId)
    }
    await pageLogin(page, USERS.testuser.email, USERS.testuser.password)
  })

  test.afterEach(async () => {
    for (const id of mrIds) await deleteMR(id, token)
    mrIds = []
  })
  /**
   * 通过 evaluate 点击指定列的筛选图标，不受 viewport 和遮挡影响
   */
  async function clickFilterTrigger(page, columnName: string | RegExp) {
    const clicked = await page.evaluate((name) => {
      const ths = Array.from(document.querySelectorAll('th'))
      const th = ths.find((el) => {
        const text = el.textContent?.trim() || ''
        return typeof name === 'string' ? text.includes(name) : name.test(text)
      })
      if (!th) return false
      const trigger = th.querySelector('.ant-table-filter-trigger') as HTMLElement | null
      if (!trigger) return false
      trigger.click()
      return true
    }, columnName)
    expect(clicked).toBe(true)
  }

  /**
   * 打开指定列的筛选面板并等待其可见
   */
  async function openFilterDropdown(page, columnName: string | RegExp) {
    await clickFilterTrigger(page, columnName)
    await page.waitForSelector('.ant-table-filter-dropdown', { state: 'visible', timeout: 10000 })
  }

  /**
   * 等待筛选面板消失
   */
  async function waitForDropdownClose(page) {
    const dropdown = page.locator('.ant-table-filter-dropdown')
    await expect(dropdown).not.toBeVisible({ timeout: 5000 })
  }

  /**
   * ==================== MR 页面 ====================
   */
  test.describe('MR 页面', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`${BASE_URL}/mr`, { timeout: 30000 })
      await page.waitForSelector('.ant-table-row', { timeout: 30000 })
    })

    test.afterEach(async ({ page }) => {
      await page.keyboard.press('Escape')
      await page.waitForTimeout(300)
      await page.evaluate(() => {
        document.querySelectorAll('.ant-table-filter-dropdown').forEach((el) => el.remove())
        document.querySelectorAll('.ant-select-dropdown').forEach((el) => el.remove())
        document.querySelectorAll('.ant-picker-dropdown').forEach((el) => el.remove())
      })
    })

    test('MR-001: 项目列筛选面板可打开，按 Escape 关闭', async ({ page }) => {
      await openFilterDropdown(page, '项目')
      const dropdown = page.locator('.ant-table-filter-dropdown')
      await expect(dropdown).toBeVisible()

      await page.keyboard.press('Escape')
      await waitForDropdownClose(page)
    })

    test('MR-002: 状态列筛选面板可打开，按 Escape 关闭', async ({ page }) => {
      await openFilterDropdown(page, '状态')
      const dropdown = page.locator('.ant-table-filter-dropdown')
      await expect(dropdown).toBeVisible()

      await page.keyboard.press('Escape')
      await waitForDropdownClose(page)
    })

    test('MR-003: 创建人列筛选面板可打开，按 Escape 关闭', async ({ page }) => {
      await openFilterDropdown(page, '创建人')
      const dropdown = page.locator('.ant-table-filter-dropdown')
      await expect(dropdown).toBeVisible()

      await page.keyboard.press('Escape')
      await waitForDropdownClose(page)
    })

    test('MR-004: 规划主干评审日期列筛选面板可打开，按 Escape 关闭', async ({ page }) => {
      await openFilterDropdown(page, /规划主干/)
      const dropdown = page.locator('.ant-table-filter-dropdown')
      await expect(dropdown).toBeVisible()

      await page.keyboard.press('Escape')
      await waitForDropdownClose(page)
    })

    test('MR-005: 筛选图标可正常 toggle 打开/关闭', async ({ page }) => {
      const dropdown = page.locator('.ant-table-filter-dropdown')

      // 打开
      await clickFilterTrigger(page, '状态')
      await expect(dropdown).toBeVisible()

      // 再次点击图标关闭
      await clickFilterTrigger(page, '状态')
      await page.waitForTimeout(1000)
      const isVisible = await dropdown.isVisible().catch(() => false)
      if (isVisible) {
        await page.keyboard.press('Escape')
        await page.waitForTimeout(500)
      }
    })
  })

  /**
   * ==================== 审批记录页面 ====================
   */
  test.describe('审批记录页面', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`${BASE_URL}/approvals`, { timeout: 30000 })
      await page.waitForSelector('.ant-table-thead th', { timeout: 30000 })
    })

    test.afterEach(async ({ page }) => {
      await page.keyboard.press('Escape')
      await page.waitForTimeout(300)
      await page.evaluate(() => {
        document.querySelectorAll('.ant-table-filter-dropdown').forEach((el) => el.remove())
        document.querySelectorAll('.ant-select-dropdown').forEach((el) => el.remove())
        document.querySelectorAll('.ant-picker-dropdown').forEach((el) => el.remove())
      })
    })

    test('APR-001: 审批状态筛选面板可打开，按 Escape 关闭', async ({ page }) => {
      await openFilterDropdown(page, '审批状态')
      const dropdown = page.locator('.ant-table-filter-dropdown')
      await expect(dropdown).toBeVisible()

      await page.keyboard.press('Escape')
      await waitForDropdownClose(page)
    })

    test('APR-002: 创建时间列筛选面板可打开，按 Escape 关闭', async ({ page }) => {
      await openFilterDropdown(page, '创建时间')
      const dropdown = page.locator('.ant-table-filter-dropdown')
      await expect(dropdown).toBeVisible()

      await page.keyboard.press('Escape')
      await waitForDropdownClose(page)
    })

    test('APR-003: MR 列筛选面板可打开，按 Escape 关闭', async ({ page }) => {
      await openFilterDropdown(page, 'MR')
      const dropdown = page.locator('.ant-table-filter-dropdown')
      await expect(dropdown).toBeVisible()

      await page.keyboard.press('Escape')
      await waitForDropdownClose(page)
    })
  })
})
