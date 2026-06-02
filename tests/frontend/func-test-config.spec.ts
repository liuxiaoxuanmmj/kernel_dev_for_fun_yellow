import { test, expect } from '@playwright/test'

const FRONTEND_BASE_URL = 'http://localhost:3001'

test.describe('功能测试配置', () => {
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

  test('功能测试配置弹窗能正常打开', async ({ page }) => {
    await page.goto(`${FRONTEND_BASE_URL}/task-dispatch`)
    await page.waitForLoadState('networkidle')

    const funcTestButton = page.locator('button', { hasText: '功能测试' })
    if (await funcTestButton.count() > 0) {
      await funcTestButton.click()

      const modal = page.locator('.ant-modal', { hasText: '功能测试配置' })
      await expect(modal).toBeVisible()

      const cancelButton = page.locator('.ant-modal-footer button', { hasText: '取消' })
      await cancelButton.click()
    }
  })

  test('功能测试用例选择弹窗交互', async ({ page }) => {
    await page.goto(`${FRONTEND_BASE_URL}/task-dispatch`)
    await page.waitForLoadState('networkidle')

    const funcTestButton = page.locator('button', { hasText: '功能测试' })
    if (await funcTestButton.count() > 0) {
      await funcTestButton.click()

      await page.waitForTimeout(1000)

      const cancelButton = page.locator('.ant-modal-footer button', { hasText: '取消' })
      if (await cancelButton.count() > 0) {
        await cancelButton.click()
      } else {
        const closeButton = page.locator('.ant-modal-close')
        if (await closeButton.count() > 0) {
          await closeButton.click()
        }
      }
    }
  })

  test('功能测试模式切换按钮存在', async ({ page }) => {
    await page.goto(`${FRONTEND_BASE_URL}/task-dispatch`)
    await page.waitForLoadState('networkidle')

    const funcTestButton = page.locator('button', { hasText: '功能测试' })
    if (await funcTestButton.count() > 0) {
      await funcTestButton.click()

      await page.waitForTimeout(1000)

      const modes = ['全量', '导入', '自选']
      for (const mode of modes) {
        const modeButton = page.locator('.ant-radio-button-wrapper', { hasText: mode })
        expect(await modeButton.count()).toBeGreaterThanOrEqual(1)
      }

      const cancelButton = page.locator('.ant-modal-footer button', { hasText: '取消' })
      if (await cancelButton.count() > 0) {
        await cancelButton.click()
      }
    }
  })
})