import { test, expect } from '@playwright/test'

const FRONTEND_BASE_URL = 'http://localhost:3001'

test.describe('菜单导航功能', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto(`${FRONTEND_BASE_URL}/login`, { timeout: 30000 })
    await page.waitForLoadState('domcontentloaded')

    const passwordTab = page.locator('.ant-tabs-tab', { hasText: '密码登录' })
    await passwordTab.waitFor({ state: 'visible', timeout: 10000 })
    await passwordTab.click()

    await page.waitForFunction(() => {
      const inputs = document.querySelectorAll('input')
      for (const input of inputs) {
        if (input.placeholder === '邮箱') return true
      }
      return false
    }, { timeout: 30000 })

    await page.locator('input[placeholder="邮箱"]').first().fill('testuser@example.com')
    await page.locator('input[placeholder="密码"]').first().fill('test123456')
    await page.locator('button[type="submit"]').first().click()

    await page.waitForURL(`${FRONTEND_BASE_URL}/dashboard`, { timeout: 30000 })
  })

  test('测试管理菜单能正常展开，显示设备管理、用例管理、测试看板', async ({ page }) => {
    const testManagementMenu = page.locator('.menu-item', { hasText: '测试管理' })
    await expect(testManagementMenu).toBeVisible()
    await testManagementMenu.click()

    const deviceManagementSubMenu = page.locator('.sub-menu-item', { hasText: '设备管理' })
    await expect(deviceManagementSubMenu).toBeVisible()

    const testCaseManagementSubMenu = page.locator('.sub-menu-item', { hasText: '用例管理' })
    await expect(testCaseManagementSubMenu).toBeVisible()

    const testBoardSubMenu = page.locator('.sub-menu-item', { hasText: '测试看板' })
    await expect(testBoardSubMenu).toBeVisible()
  })

  test('测试服务菜单能展开并正确导航到任务下发页面', async ({ page }) => {
    const testServiceMenu = page.locator('.menu-item', { hasText: '测试服务' })
    await expect(testServiceMenu).toBeVisible()
    await testServiceMenu.click()

    const taskDispatchMenu = page.locator('.sub-menu-item', { hasText: '任务下发' })
    await expect(taskDispatchMenu).toBeVisible()
    await taskDispatchMenu.click()

    await page.waitForURL('**/task-dispatch')
    await expect(page).toHaveURL(/task-dispatch/)
  })

  test('带有子菜单的父菜单项点击时展开而非导航', async ({ page }) => {
    const initialUrl = page.url()

    const testServiceMenu = page.locator('.menu-item', { hasText: '测试服务' })
    await testServiceMenu.click()

    await page.waitForTimeout(500)

    expect(page.url()).toBe(initialUrl)
  })
})