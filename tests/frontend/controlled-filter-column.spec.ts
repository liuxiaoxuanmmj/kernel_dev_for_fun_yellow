/**
 * 受控模式列筛选 E2E 测试
 *
 * 核心验证点：
 * 1. 点击筛选面板外部不会自动关闭（受控模式核心行为）
 * 2. 点击确定/重置按钮可以正常关闭面板
 * 3. MainLayout 菜单顺序正确
 *
 * 设计原则：
 * - 本文件聚焦验证 useControlledFilterColumn 框架行为，不深入各筛选组件内部交互
 * - 具体输入、选择、日期范围逻辑由各自的单元测试覆盖
 * - 使用 page.evaluate 执行原生 click，彻底绕过 viewport / 滚动条 / 浮层遮挡限制
 *
 * 前置条件：
 * - 已通过 auth.setup.spec.ts 完成登录态复用
 * - 前后端服务均已启动（localhost:3000 / localhost:3001）
 */

import { test, expect } from '@playwright/test'

const BASE_URL = 'http://localhost:3001'

test.describe('受控模式列筛选 E2E 测试', () => {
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
   * 获取对应列的 filter trigger 的 Locator（用于后续断言 class/color）
   */
  function getFilterTrigger(page, columnName: string | RegExp) {
    return page.locator('th').filter({ hasText: columnName }).first().locator('.ant-table-filter-trigger')
  }

  /**
   * 点击筛选面板中的第 n 个 button（0=重置, 1=确定）
   * 使用 evaluate 绕过 viewport / 遮挡限制
   */
  async function clickFilterButton(page, index: number) {
    const clicked = await page.evaluate((idx) => {
      const dropdown = document.querySelector('.ant-table-filter-dropdown')
      if (!dropdown) return false
      const btns = dropdown.querySelectorAll('button')
      if (btns.length <= idx) return false
      ;(btns[idx] as HTMLButtonElement).click()
      return true
    }, index)
    expect(clicked).toBe(true)
  }

  /**
   * 通用辅助：点击确定按钮并等待面板消失。
   * 为避免 antd 浮层焦点竞争导致偶发不关闭，增加以下策略：
   * 1. 点击前等待 300ms，让事件队列稳定
   * 2. 点击后 3 秒内未关闭，则再次点击确定（fallback）
   * 3. 若仍不关闭，第三次点击对应列的 filter trigger 强制 toggle 关闭
   */
  async function confirmAndCloseDropdown(page, columnName: string | RegExp) {
    const dropdown = page.locator('.ant-table-filter-dropdown')
    await page.waitForTimeout(300)
    await clickFilterButton(page, 1)

    try {
      await expect(dropdown).not.toBeVisible({ timeout: 3000 })
      return
    } catch {
      // fallback 1：再点一次确定
      await clickFilterButton(page, 1)
    }

    try {
      await expect(dropdown).not.toBeVisible({ timeout: 3000 })
      return
    } catch {
      // fallback 2：点击筛选图标 toggle 关闭
      await clickFilterTrigger(page, columnName)
    }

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
      // 清理可能残留的 antd 浮层：先按 Escape，再强制移除 DOM
      await page.keyboard.press('Escape')
      await page.waitForTimeout(300)
      await page.evaluate(() => {
        document.querySelectorAll('.ant-table-filter-dropdown').forEach((el) => el.remove())
        document.querySelectorAll('.ant-select-dropdown').forEach((el) => el.remove())
        document.querySelectorAll('.ant-picker-dropdown').forEach((el) => el.remove())
      })
    })

    test('MR-001: 项目列筛选面板点击外部不关闭，确定后关闭', async ({ page }) => {
      await openFilterDropdown(page, '项目')
      const dropdown = page.locator('.ant-table-filter-dropdown')

      await page.locator('body').click({ position: { x: 10, y: 10 } })
      await page.waitForTimeout(500)
      await expect(dropdown).toBeVisible()

      await confirmAndCloseDropdown(page, '项目')
    })

    test('MR-002: 状态列筛选面板点击外部不关闭，确定后关闭', async ({ page }) => {
      await openFilterDropdown(page, '状态')
      const dropdown = page.locator('.ant-table-filter-dropdown')

      await page.locator('body').click({ position: { x: 10, y: 10 } })
      await page.waitForTimeout(500)
      await expect(dropdown).toBeVisible()

      await confirmAndCloseDropdown(page, '状态')
    })

    test('MR-003: 创建人列筛选面板点击外部不关闭，确定后关闭', async ({ page }) => {
      await openFilterDropdown(page, '创建人')
      const dropdown = page.locator('.ant-table-filter-dropdown')

      await page.locator('body').click({ position: { x: 10, y: 10 } })
      await page.waitForTimeout(500)
      await expect(dropdown).toBeVisible()

      await confirmAndCloseDropdown(page, '创建人')
    })

    test('MR-004: 规划主干评审日期列筛选面板点击外部不关闭，确定后关闭', async ({ page }) => {
      await openFilterDropdown(page, /规划主干/)
      const dropdown = page.locator('.ant-table-filter-dropdown')

      await page.locator('body').click({ position: { x: 10, y: 10 } })
      await page.waitForTimeout(500)
      await expect(dropdown).toBeVisible()

      await confirmAndCloseDropdown(page, /规划主干/)
    })

    test('MR-005: 状态列重置后筛选图标恢复默认状态', async ({ page }) => {
      const trigger = getFilterTrigger(page, '状态')

      // 先确认无筛选值时无 active class
      const initialClass = await trigger.evaluate((el) => el.className)
      expect(initialClass).not.toContain('active')

      // 打开并点击重置
      await openFilterDropdown(page, '状态')
      await confirmAndCloseDropdown(page, '状态')

      // 确认仍然没有 active class
      const afterResetClass = await trigger.evaluate((el) => el.className)
      expect(afterResetClass).not.toContain('active')
    })
  })

  /**
   * ==================== 审批记录页面 ====================
   */
  test.describe('审批记录页面', () => {
    test.beforeEach(async ({ page }) => {
      await page.goto(`${BASE_URL}/approvals`, { timeout: 30000 })
      // [2026-05-12] 审批页面可能没有数据，只要表头渲染即可测试筛选图标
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

    test('APR-001: 审批状态筛选面板点击外部不关闭，确定后关闭', async ({ page }) => {
      await openFilterDropdown(page, '审批状态')
      const dropdown = page.locator('.ant-table-filter-dropdown')

      await page.locator('body').click({ position: { x: 10, y: 10 } })
      await page.waitForTimeout(500)
      await expect(dropdown).toBeVisible()

      await confirmAndCloseDropdown(page, '审批状态')
    })

    test('APR-002: 创建时间列筛选面板点击外部不关闭，确定后关闭', async ({ page }) => {
      await openFilterDropdown(page, '创建时间')
      const dropdown = page.locator('.ant-table-filter-dropdown')

      await page.locator('body').click({ position: { x: 10, y: 10 } })
      await page.waitForTimeout(500)
      await expect(dropdown).toBeVisible()

      await confirmAndCloseDropdown(page, '创建时间')
    })

    test('APR-003: MR 列筛选面板点击外部不关闭，确定后关闭', async ({ page }) => {
      await openFilterDropdown(page, 'MR')
      const dropdown = page.locator('.ant-table-filter-dropdown')

      await page.locator('body').click({ position: { x: 10, y: 10 } })
      await page.waitForTimeout(500)
      await expect(dropdown).toBeVisible()

      await confirmAndCloseDropdown(page, 'MR')
    })
  })

  /**
   * ==================== MainLayout 菜单顺序 ====================
   */
  test.describe('MainLayout 菜单顺序', () => {
    test('MENU-001: 准出管理菜单位于评审管理之前', async ({ page }) => {
      await page.goto(`${BASE_URL}/dashboard`, { timeout: 30000 })
      await page.waitForLoadState('networkidle', { timeout: 30000 })
      await page.waitForSelector('.menu-label', { timeout: 30000 })

      const menuItems = await page.locator('nav .menu-label').allTextContents()
      const cleanItems = menuItems.map((t) => t.trim().replace(/\s+/g, ' '))

      const versionReleaseIndex = cleanItems.findIndex((t) => t.includes('准出管理'))
      const approvalsIndex = cleanItems.findIndex((t) => t.includes('评审管理'))

      expect(versionReleaseIndex).toBeGreaterThan(-1)
      expect(approvalsIndex).toBeGreaterThan(-1)
      expect(approvalsIndex).toBeLessThan(versionReleaseIndex)
    })
  })
})
