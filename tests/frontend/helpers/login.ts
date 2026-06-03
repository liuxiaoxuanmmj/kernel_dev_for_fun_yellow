/**
 * 登录工具函数
 *
 * 提供 API 登录和浏览器页面登录两种方式：
 * - apiLogin: 通过 API 获取 JWT token，用于数据准备和验证
 * - pageLogin: 在浏览器页面中完成登录流程，用于 E2E 前端操作
 */

import { Page } from '@playwright/test'

const BASE_URL = 'http://localhost:3001'
const API_URL = 'http://localhost:3000/api'

/**
 * 测试用户配置
 *
 * 4个核心用户覆盖 MR 全生命周期：
 * - developer: 创建MR、编辑MR
 * - localchiefse: 主干评审、商分评审、修改结论
 * - architect: 小白鼠准出、架构师审批
 * - branchowner: 分支Owner审批
 */
export const USERS = {
  developer: { email: 'developer@example.com', password: 'test123456' },
  localchiefse: { email: 'localchiefse@example.com', password: 'test123456' },
  architect: { email: 'architect@example.com', password: 'test123456' },
  branchowner: { email: 'branchowner@example.com', password: 'test123456' },
  testuser: { email: 'testuser@example.com', password: 'test123456' },
} as const

/**
 * 通过 API 登录获取 JWT token
 *
 * 用于数据准备、状态验证等不需要浏览器交互的场景
 */
export async function apiLogin(email: string, password: string, maxRetries: number = 5): Promise<string> {
  let lastError: Error | null = null
  for (let i = 0; i < maxRetries; i++) {
    try {
      const resp = await fetch(`${API_URL}/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username: email, password }),
      })
      const data = await resp.json()
      if (data.access_token) {
        return data.access_token
      }
      lastError = new Error(`API 登录失败: ${email}, 响应: ${JSON.stringify(data)}`)
    } catch (e: any) {
      lastError = e
    }
    await new Promise(resolve => setTimeout(resolve, 1000))
  }
  throw lastError || new Error(`API 登录失败: ${email}`)
}

/**
 * 在浏览器页面中登录指定用户
 *
 * 登录流程：
 * 1. 访问 /login 页面
 * 2. 切换到"密码登录"标签页（默认是OAuth登录）
 * 3. 等待邮箱输入框渲染
 * 4. 填写邮箱和密码
 * 5. 点击提交
 * 6. 等待跳转到 /dashboard
 */
export async function pageLogin(page: Page, email: string, password: string): Promise<void> {
  await page.goto(`${BASE_URL}/login`, { timeout: 30000 })
  await page.waitForLoadState('domcontentloaded')

  // 切换到"密码登录"标签页
  const passwordTab = page.locator('.ant-tabs-tab', { hasText: '密码登录' })
  await passwordTab.waitFor({ state: 'visible', timeout: 10000 })
  await passwordTab.click()

  // 等待邮箱输入框渲染完成（Ant Design Tabs 切换有动画延迟）
  await page.waitForFunction(() => {
    const inputs = document.querySelectorAll('input')
    for (const input of inputs) {
      if (input.placeholder === '邮箱') return true
    }
    return false
  }, { timeout: 30000 })

  await page.locator('input[placeholder="邮箱"]').first().fill(email)
  await page.locator('input[placeholder="密码"]').first().fill(password)
  await page.locator('button[type="submit"]').first().click()

  // 增加重试逻辑，等待跳转到dashboard或其他页面
  try {
    await page.waitForURL(`${BASE_URL}/dashboard`, { timeout: 30000 })
  } catch (e) {
    // 如果跳转到dashboard失败，检查是否已经在其他页面
    const currentUrl = page.url()
    if (currentUrl.includes('localhost:3001') && !currentUrl.includes('/login')) {
      // 已经跳转到其他页面，继续执行
      console.log(`登录成功，当前页面: ${currentUrl}`)
    } else {
      // 等待一段时间后再次检查
      await page.waitForTimeout(3000)
      const finalUrl = page.url()
      if (finalUrl.includes('/login')) {
        throw new Error(`登录失败，仍在登录页面: ${finalUrl}`)
      }
    }
  }
}

export { BASE_URL, API_URL }
