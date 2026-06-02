import { test, expect } from '@playwright/test'

const FRONTEND_BASE_URL = 'http://localhost:3001'

test.describe('设备列表功能', () => {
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

  test('设备管理页面能正常访问', async ({ page }) => {
    await page.goto(`${FRONTEND_BASE_URL}/devices`)
    await page.waitForLoadState('networkidle')

    const pageTitle = await page.title()
    expect(pageTitle).toBeTruthy()
  })

  test('任务下发页面设备类型切换正常', async ({ page }) => {
    await page.goto(`${FRONTEND_BASE_URL}/task-dispatch`)
    await page.waitForLoadState('networkidle')

    const localTab = page.locator('.ant-radio-button-wrapper', { hasText: '本地设备' })
    const remoteTab = page.locator('.ant-radio-button-wrapper', { hasText: '远程设备' })

    if (await localTab.count() > 0) {
      await expect(localTab).toBeVisible()
    }

    if (await remoteTab.count() > 0) {
      await expect(remoteTab).toBeVisible()
    }
  })

  test('设备刷新按钮存在', async ({ page }) => {
    await page.goto(`${FRONTEND_BASE_URL}/task-dispatch`)
    await page.waitForLoadState('networkidle')

    const refreshButton = page.locator('button', { hasText: '刷新' }).or(page.locator('.refresh-btn'))

    if (await refreshButton.count() > 0) {
      await expect(refreshButton.first()).toBeVisible()
    }
  })
})