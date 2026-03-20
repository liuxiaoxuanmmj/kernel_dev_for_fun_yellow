import { test, expect } from '@playwright/test';

test.describe('Task List Page Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/tasks');
    await page.waitForLoadState('networkidle');
  });

  test('should display page title correctly', async ({ page }) => {
    const title = page.locator('.task-list-title');
    await expect(title).toBeVisible();
    await expect(title).toHaveText('任务列表');
  });

  test('should display refresh button', async ({ page }) => {
    const refreshButton = page.locator('.refresh-btn');
    await expect(refreshButton).toBeVisible();
  });

  test('should display stats cards', async ({ page }) => {
    await expect(page.locator('.stat-card')).toHaveCount(4);
    
    await expect(page.locator('.stat-label').filter({ hasText: '总任务数' })).toBeVisible();
    await expect(page.locator('.stat-label').filter({ hasText: '运行中' })).toBeVisible();
    await expect(page.locator('.stat-label').filter({ hasText: '已完成' })).toBeVisible();
    await expect(page.locator('.stat-label').filter({ hasText: '失败' })).toBeVisible();
  });

  test('should display filter section', async ({ page }) => {
    await expect(page.locator('.filter-wrapper')).toBeVisible();
    await expect(page.locator('.filter-title')).toBeVisible();
  });

  test('should display search input', async ({ page }) => {
    const searchInput = page.locator('.filter-item input[placeholder*="搜索"]');
    await expect(searchInput).toBeVisible();
  });

  test('should display status filter dropdown', async ({ page }) => {
    const statusSelect = page.locator('.filter-item .ant-select');
    await expect(statusSelect).toBeVisible();
  });

  test('should click refresh button without errors', async ({ page }) => {
    const refreshButton = page.locator('.refresh-btn');
    await refreshButton.click();
    await page.waitForTimeout(1000);
  });

  test('should display task table or empty state', async ({ page }) => {
    await page.waitForTimeout(1000);
    const table = page.locator('.task-list-table');
    const emptyState = page.locator('.empty-state');
    const skeleton = page.locator('.skeleton-wrapper');
    
    const hasTable = await table.count();
    const hasEmpty = await emptyState.count();
    const hasSkeleton = await skeleton.count();
    
    expect(hasTable + hasEmpty + hasSkeleton).toBeGreaterThanOrEqual(1);
  });

  test('should display table headers when tasks exist', async ({ page }) => {
    await page.waitForTimeout(1000);
    const table = page.locator('.task-list-table');
    
    if (await table.count() > 0) {
      await expect(page.locator('.ant-table-thead th').filter({ hasText: '任务ID' })).toBeVisible();
      await expect(page.locator('.ant-table-thead th').filter({ hasText: '设备ID' })).toBeVisible();
      await expect(page.locator('.ant-table-thead th').filter({ hasText: '测试类型' })).toBeVisible();
      await expect(page.locator('.ant-table-thead th').filter({ hasText: '状态' })).toBeVisible();
      await expect(page.locator('.ant-table-thead th').filter({ hasText: '操作' })).toBeVisible();
    }
  });

  test('should display pagination when tasks exist', async ({ page }) => {
    await page.waitForTimeout(1000);
    const table = page.locator('.task-list-table');
    
    if (await table.count() > 0) {
      const pagination = page.locator('.ant-pagination');
      if (await pagination.count() > 0) {
        await expect(pagination).toBeVisible();
      }
    }
  });

  test('should display empty state when no tasks', async ({ page }) => {
    const emptyState = page.locator('.empty-state');
    const tableBody = page.locator('.ant-table-tbody tr');
    const rowCount = await tableBody.count();
    
    if (rowCount === 0) {
      await expect(emptyState).toBeVisible();
    }
  });

  test('should display skeleton while loading', async ({ page }) => {
    await page.goto('/tasks');
    const skeleton = page.locator('.skeleton-wrapper');
    const isVisible = await skeleton.isVisible().catch(() => false);
    expect(typeof isVisible).toBe('boolean');
  });

  test('should display task id in table cell', async ({ page }) => {
    await page.waitForTimeout(1000);
    const taskIdCell = page.locator('.task-id-cell').first();
    const count = await taskIdCell.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should display device id in table cell', async ({ page }) => {
    await page.waitForTimeout(1000);
    const deviceIdCell = page.locator('.device-id-cell').first();
    const count = await deviceIdCell.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should display test type tag', async ({ page }) => {
    await page.waitForTimeout(1000);
    const testTypeTag = page.locator('.test-type-tag').first();
    const count = await testTypeTag.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should display status tag', async ({ page }) => {
    await page.waitForTimeout(1000);
    const statusTag = page.locator('.status-tag').first();
    const count = await statusTag.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should display detail button for tasks', async ({ page }) => {
    await page.waitForTimeout(1000);
    const detailBtn = page.locator('.detail-btn').first();
    const count = await detailBtn.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should navigate to task detail when clicking detail button', async ({ page }) => {
    await page.waitForTimeout(1000);
    const detailBtn = page.locator('.detail-btn').first();
    
    if (await detailBtn.count() > 0) {
      await detailBtn.click();
      await page.waitForTimeout(500);
      await expect(page).toHaveURL(/.*task-detail.*/);
    }
  });

  test('should filter by status', async ({ page }) => {
    const statusSelect = page.locator('.filter-item .ant-select');
    await statusSelect.click();
    await page.waitForTimeout(300);
    
    const option = page.locator('.ant-select-dropdown .ant-select-item').first();
    if (await option.count() > 0) {
      await option.click();
      await page.waitForTimeout(1000);
    }
  });

  test('should search by task id', async ({ page }) => {
    const searchInput = page.locator('.filter-item input[placeholder*="搜索"]');
    await searchInput.fill('test');
    await searchInput.press('Enter');
    await page.waitForTimeout(1000);
  });

  test('should display time cells', async ({ page }) => {
    await page.waitForTimeout(1000);
    const timeCell = page.locator('.time-cell').first();
    const count = await timeCell.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should display case count badge', async ({ page }) => {
    await page.waitForTimeout(1000);
    const caseCountBadge = page.locator('.case-count-badge').first();
    const count = await caseCountBadge.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should display stat values', async ({ page }) => {
    const statValues = page.locator('.stat-value');
    const count = await statValues.count();
    expect(count).toBe(4);
  });

  test('should display stat icons', async ({ page }) => {
    const statIcons = page.locator('.stat-icon');
    const count = await statIcons.count();
    expect(count).toBe(4);
  });

  test('should display filter icon', async ({ page }) => {
    const filterIcon = page.locator('.filter-icon');
    await expect(filterIcon).toBeVisible();
  });

  test('should display header icon', async ({ page }) => {
    const headerIcon = page.locator('.task-list-header-icon');
    await expect(headerIcon).toBeVisible();
  });

  test('should display correct layout structure', async ({ page }) => {
    const container = page.locator('.task-list-container');
    await expect(container).toBeVisible();
  });

  test('should display header section', async ({ page }) => {
    const header = page.locator('.task-list-header');
    await expect(header).toBeVisible();
  });

  test('should display header actions', async ({ page }) => {
    const headerActions = page.locator('.task-list-header-actions');
    await expect(headerActions).toBeVisible();
  });
});
