/**
 * Playwright 认证 Setup
 *
 * 用途：
 * - 在运行正式 E2E 测试前完成一次登录
 * - 将登录态（cookie + localStorage）保存到 storage state 文件
 * - 后续测试直接复用该文件，避免每个 test 都重复登录
 *
 * 前置条件：
 * 1. 后端服务运行在 http://localhost:3000
 * 2. 前端服务运行在 http://localhost:3001
 * 3. 测试用户已存在: testuser@example.com / test123456 (ADMINISTRATOR)
 */

import { test as setup } from '@playwright/test'

const BASE_URL = 'http://localhost:3001'
const AUTH_FILE = '.auth/user.json'

setup('authenticate', async ({ page }) => {
  // 1. 访问登录页
  await page.goto(`${BASE_URL}/login`, { timeout: 30000 })
  await page.waitForLoadState('domcontentloaded')

  // 2. 切换到"密码登录"标签
  const passwordTab = page.locator('.ant-tabs-tab', { hasText: '密码登录' })
  await passwordTab.waitFor({ state: 'visible', timeout: 10000 })
  await passwordTab.click()

  // 3. 等待邮箱输入框渲染完成
  await page.waitForFunction(() => {
    const inputs = document.querySelectorAll('input')
    for (const input of inputs) {
      if (input.placeholder === '邮箱') return true
    }
    return false
  }, { timeout: 30000 })

  // 4. 填写账号密码并提交
  await page.locator('input[placeholder="邮箱"]').first().fill('testuser@example.com')
  await page.locator('input[placeholder="密码"]').first().fill('test123456')
  await page.locator('button[type="submit"]').first().click()

  // 5. 等待登录成功跳转至 Dashboard
  await page.waitForURL(`${BASE_URL}/dashboard`, { timeout: 30000 })

  // 6. 保存认证状态到文件，供后续测试复用
  await page.context().storageState({ path: AUTH_FILE })
})
