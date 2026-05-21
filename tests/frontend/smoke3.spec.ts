import { test, expect } from '@playwright/test'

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
