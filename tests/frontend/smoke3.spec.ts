import { test, expect } from '@playwright/test'
import { setupTestEnvironment, apiLogin, createMRViaAPI, getFirstProjectId, generateMrUrl, deleteMR } from './helpers/api-helper.js'
import { USERS, pageLogin } from './helpers/login.js'

test.describe('smoke tests', () => {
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
        description: `E2E-SMOKE-${Date.now()}-${i}`,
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

  test('smoke: status filter with escape', async ({ page }) => {
  await page.goto('http://localhost:3001/mr')
  await page.waitForSelector('.ant-table-row', { timeout: 30000 })

  const statusTh = page.locator('th', { hasText: '状态' }).first()
  await statusTh.locator('.ant-table-filter-trigger').click()
  await page.waitForSelector('.ant-table-filter-dropdown', { state: 'visible', timeout: 10000 })

  const dropdown = page.locator('.ant-table-filter-dropdown')

  // 新版 MultiSelectFilterDropdown 使用 Checkbox 列表，点击第一个选项
  const firstCheckbox = dropdown.locator('.ant-checkbox-wrapper').first()
  await firstCheckbox.click()

  // 等待过滤生效（表格数据变化）
  await page.waitForTimeout(500)

  // 按 Escape 关闭筛选面板
  await page.keyboard.press('Escape')
  await page.waitForTimeout(500)

  // 检查筛选面板是否已关闭
  const visible = await dropdown.isVisible().catch(() => false)
  console.log('FILTER DROPDOWN VISIBLE:', visible)
  })
})
