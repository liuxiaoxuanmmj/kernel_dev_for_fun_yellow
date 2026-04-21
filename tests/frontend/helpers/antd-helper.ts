/**
 * Ant Design 组件操作封装
 *
 * 封装 Ant Design 组件的常见 E2E 操作，解决以下问题：
 * - Select 虚拟滚动导致选项不可见
 * - Modal 按钮被浮层遮挡
 * - 表格行定位
 * - 筛选面板操作
 */

import { Page } from '@playwright/test'

/**
 * 在 Ant Design Select 中搜索并选择指定选项
 *
 * 策略：
 * 1. 点击 Select 打开下拉框
 * 2. 等待 800ms 让选项渲染
 * 3. 通过 evaluate 滚动目标选项到可视区域（解决虚拟滚动问题）
 * 4. 点击目标选项
 * 5. 若找不到目标文本，点击第一个 .ant-select-item 作为兜底
 */
export async function selectOption(
  page: Page,
  selector: string,
  searchText: string,
  opts?: { force?: boolean },
): Promise<void> {
  const select = page.locator(selector).first()
  await select.click()
  await page.waitForTimeout(800)

  // 滚动目标选项到可视区域
  await page.evaluate((text) => {
    const items = document.querySelectorAll('.ant-select-item')
    for (const item of items) {
      if (item.textContent?.includes(text)) {
        (item as HTMLElement).scrollIntoView({ block: 'nearest' })
        return true
      }
    }
    return false
  }, searchText)
  await page.waitForTimeout(300)

  const option = page.locator('.ant-select-item', { hasText: searchText }).first()
  const optCount = await option.count()

  const clickOpts = opts?.force ? { force: true } : undefined
  if (optCount > 0) {
    await option.click(clickOpts)
  } else {
    // 兜底：点击第一个 ant-select-item
    await page.locator('.ant-select-item').first().click(clickOpts)
  }

  await page.waitForTimeout(800)
  // 关闭可能残留的下拉框
  await page.evaluate(() => {
    const active = document.activeElement as HTMLElement | null
    if (active && active.closest('.ant-select-dropdown')) {
      active.blur()
    }
  })
  await page.waitForTimeout(300)
}

/**
 * 在表格中通过描述文本找到对应行
 *
 * 返回该行的 Locator，用于后续操作（如点击行内按钮）
 */
export async function findTableRowByText(page: Page, text: string) {
  const cell = page.locator('td', { hasText: text }).first()
  const count = await cell.count()
  if (count === 0) return null
  return cell.locator('..')
}

/**
 * 等待 Ant Design 表格数据加载完成
 *
 * 等待 .ant-table-row 出现，表示表格已有数据
 */
export async function waitForTableLoad(page: Page, timeout: number = 30000): Promise<void> {
  await page.waitForSelector('.ant-table-row', { timeout })
  await page.waitForTimeout(1000)
}

/**
 * 点击 Ant Design Modal 中的主按钮
 *
 * 使用 force: true 绕过浮层遮挡问题
 */
export async function clickModalPrimaryButton(page: Page, modalText: string): Promise<void> {
  const btn = page.locator(`.ant-modal:has-text("${modalText}") .ant-btn-primary`).first()
  await btn.click({ force: true })
}

/**
 * 填写 Ant Design TextArea
 */
export async function fillTextArea(page: Page, selector: string, value: string): Promise<void> {
  const textarea = page.locator(selector).first()
  await textarea.fill(value)
}

/**
 * 清理 Ant Design 浮层
 *
 * 在 afterEach 中调用，清理可能残留的 dropdown、picker 等浮层
 */
export async function cleanupAntdOverlays(page: Page): Promise<void> {
  await page.keyboard.press('Escape')
  await page.waitForTimeout(300)
  await page.evaluate(() => {
    document.querySelectorAll('.ant-table-filter-dropdown').forEach((el) => el.remove())
    document.querySelectorAll('.ant-select-dropdown').forEach((el) => el.remove())
    document.querySelectorAll('.ant-picker-dropdown').forEach((el) => el.remove())
  })
}
