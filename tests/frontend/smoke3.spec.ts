import { test, expect } from '@playwright/test'

test('smoke: status filter with escape', async ({ page }) => {
  await page.goto('http://localhost:3001/mr')
  await page.waitForSelector('.ant-table-row', { timeout: 30000 })
  
  const statusTh = page.locator('th', { hasText: '状态' }).first()
  await statusTh.locator('.ant-table-filter-trigger').click()
  await page.waitForSelector('.ant-table-filter-dropdown', { state: 'visible', timeout: 10000 })
  
  const dropdown = page.locator('.ant-table-filter-dropdown')
  
  await dropdown.locator('.ant-select').click()
  await page.waitForSelector('.ant-select-dropdown', { state: 'visible', timeout: 5000 })
  await page.locator('.ant-select-dropdown .ant-select-item').first().click()
  
  await page.keyboard.press('Escape')
  await page.waitForTimeout(500)
  
  // 检查 Select dropdown 是否已关闭
  const selectDropdownCount = await page.locator('.ant-select-dropdown').count()
  console.log('SELECT DROPDOWN COUNT:', selectDropdownCount)
  
  await dropdown.locator('button').nth(1).click({ force: true })
  await page.waitForTimeout(2000)
  const visible = await dropdown.isVisible().catch(() => false)
  console.log('FILTER DROPDOWN VISIBLE:', visible)
})
