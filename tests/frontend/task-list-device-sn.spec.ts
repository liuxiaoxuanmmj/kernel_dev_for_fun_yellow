import { test, expect } from '@playwright/test'

test.describe('任务列表 - 设备SN号功能', () => {
  test('设备SN号显示为可点击链接', async ({ page }) => {
    await page.goto('/tasks')
    await page.waitForLoadState('networkidle')
    
    await page.waitForSelector('.ant-table', { timeout: 30000 })

    const deviceSnColumn = page.locator('th', { hasText: '设备SN' }).first()
    await expect(deviceSnColumn).toBeVisible()

    const rows = page.locator('.ant-table-row')
    await expect(rows.first()).toBeVisible()

    const deviceSnCell = page.locator('td').filter({ hasText: /^STORAGE/ }).first()
    await expect(deviceSnCell).toBeVisible()

    const deviceSnLink = deviceSnCell.locator('a')
    await expect(deviceSnLink).toHaveCSS('color', 'rgb(24, 144, 255)')
  })

  test('设备SN号悬停显示提示框', async ({ page }) => {
    await page.goto('/tasks')
    await page.waitForLoadState('networkidle')
    
    await page.waitForSelector('.ant-table-row', { timeout: 30000 })
    
    const deviceSnCell = page.locator('td').filter({ hasText: /^STORAGE/ }).first()
    const deviceSnLink = deviceSnCell.locator('a')

    await deviceSnLink.hover()

    await page.waitForTimeout(1000)

    const tooltip = page.locator('[role="tooltip"]')
    await expect(tooltip).toBeVisible({ timeout: 5000 })
  })

  test('点击设备SN号跳转到设备管理页面', async ({ page }) => {
    await page.goto('/tasks')
    await page.waitForLoadState('networkidle')
    
    await page.waitForSelector('.ant-table-row', { timeout: 30000 })
    
    const deviceSnCell = page.locator('td').filter({ hasText: /^STORAGE/ }).first()
    const deviceSnLink = deviceSnCell.locator('a')
    const deviceSnText = await deviceSnLink.textContent()

    await deviceSnLink.click()

    await page.waitForURL(/\/devices/, { timeout: 10000 })

    const urlParams = new URL(page.url()).searchParams
    expect(urlParams.get('sn')).toBe(deviceSnText)
  })

  test('设备管理页面根据URL参数筛选并高亮设备', async ({ page }) => {
    const testSn = 'STORAGE_TEST_001'
    
    await page.goto(`/devices?sn=${testSn}`)
    await page.waitForLoadState('networkidle')
    
    await page.waitForSelector('.ant-table', { timeout: 30000 })
    await page.waitForSelector('.ant-table-row', { timeout: 30000 })

    const highlightRow = page.locator('.highlight-row')
    await expect(highlightRow).toBeVisible({ timeout: 5000 })

    const highlightedSn = highlightRow.locator('td').nth(1)
    await expect(highlightedSn).toContainText(testSn)
  })
})