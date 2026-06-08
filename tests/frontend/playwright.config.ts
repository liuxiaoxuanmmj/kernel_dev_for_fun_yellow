import { defineConfig, devices } from '@playwright/test'
import { join } from 'node:path'
import { existsSync } from 'node:fs'

// 确保 Chromium 能找到共享库
const chromeLibDir = '/tmp/chrome-libs'
if (existsSync(chromeLibDir)) {
  process.env.LD_LIBRARY_PATH = `${chromeLibDir}:${process.env.LD_LIBRARY_PATH || ''}`
}

export default defineConfig({
  testDir: '.',
  timeout: 30 * 1000,
  expect: {
    timeout: 5000
  },
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 1 : 4,
  reporter: 'list',
  use: {
    actionTimeout: 0,
    baseURL: 'http://localhost:3001',
    trace: 'on-first-retry',
    // 使用 Playwright 自带的浏览器
    launchOptions: {
      args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage'],
    },
  },
  projects: [
    // Setup project: 执行登录并保存 storage state
    {
      name: 'setup',
      testMatch: /auth\.setup\.spec\.ts/,
    },
    // 主测试项目: 复用 setup 生成的认证状态，并排除 setup 文件本身
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        storageState: '.auth/user.json',
      },
      dependencies: ['setup'],
      testIgnore: /auth\.setup\.spec\.ts/,
    },
  ],
})
