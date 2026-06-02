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

  test('三级菜单能正常展开和折叠', async ({ page }) => {
    const testServiceMenu = page.locator('.menu-item', { hasText: '测试服务' })
    await testServiceMenu.click()

    const taskManagementSubMenu = page.locator('.sub-menu-item', { hasText: '任务管理' })
    await expect(taskManagementSubMenu).toBeVisible()

    await taskManagementSubMenu.click()

    const taskDispatchMenu = page.locator('.sub-sub-menu-item', { hasText: '任务下发' })
    await expect(taskDispatchMenu).toBeVisible()
  })

  test('三级菜单项点击能正确导航', async ({ page }) => {
    const testServiceMenu = page.locator('.menu-item', { hasText: '测试服务' })
    await testServiceMenu.click()

    const taskManagementSubMenu = page.locator('.sub-menu-item', { hasText: '任务管理' })
    await taskManagementSubMenu.click()

    const taskDispatchMenu = page.locator('.sub-sub-menu-item', { hasText: '任务下发' })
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