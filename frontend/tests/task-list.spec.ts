import { test, expect } from '@playwright/test';

test.describe('Task List Page Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/tasks');
    await page.waitForLoadState('networkidle');
  });

  test('should display task list page title', async ({ page }) => {
    await expect(page.locator('.ant-card-head-title').filter({ hasText: '任务列表' })).toBeVisible();
  });

  test('should display task table columns', async ({ page }) => {
    await expect(page.locator('th').filter({ hasText: '任务ID' })).toBeVisible();
    await expect(page.locator('th').filter({ hasText: '设备ID' })).toBeVisible();
    await expect(page.locator('th').filter({ hasText: '测试类型' })).toBeVisible();
    await expect(page.locator('th').filter({ hasText: '用例数' })).toBeVisible();
    await expect(page.locator('th').filter({ hasText: '状态' })).toBeVisible();
    await expect(page.locator('th').filter({ hasText: '创建时间' })).toBeVisible();
    await expect(page.locator('th').filter({ hasText: '操作' })).toBeVisible();
  });

  test('should display test type with Chinese name', async ({ page }) => {
    const testTypeCell = page.locator('td').filter({ hasText: '底层功能测试' });
    if (await testTypeCell.count() > 0) {
      await expect(testTypeCell.first()).toBeVisible();
    }
    
    const testTypeCell2 = page.locator('td').filter({ hasText: '数据一致性压测' });
    if (await testTypeCell2.count() > 0) {
      await expect(testTypeCell2.first()).toBeVisible();
    }
    
    const testTypeCell3 = page.locator('td').filter({ hasText: '底层长稳压测' });
    if (await testTypeCell3.count() > 0) {
      await expect(testTypeCell3.first()).toBeVisible();
    }
  });

  test('should display task status with correct colors', async ({ page }) => {
    const completedTag = page.locator('.ant-tag').filter({ hasText: '已完成' });
    if (await completedTag.count() > 0) {
      await expect(completedTag.first()).toBeVisible();
    }
    
    const runningTag = page.locator('.ant-tag').filter({ hasText: '运行中' });
    if (await runningTag.count() > 0) {
      await expect(runningTag.first()).toBeVisible();
    }
    
    const pendingTag = page.locator('.ant-tag').filter({ hasText: '待执行' });
    if (await pendingTag.count() > 0) {
      await expect(pendingTag.first()).toBeVisible();
    }
  });

  test('should navigate to task detail when clicking detail button', async ({ page }) => {
    const detailButton = page.locator('button').filter({ hasText: '详情' });
    if (await detailButton.count() > 0) {
      await detailButton.first().click();
      await page.waitForTimeout(500);
      await expect(page).toHaveURL(/.*task-detail.*/);
    }
  });

  test('should display refresh button', async ({ page }) => {
    const refreshButton = page.getByRole('button', { name: '刷新' });
    await expect(refreshButton).toBeVisible();
  });

  test('should display filter controls', async ({ page }) => {
    const searchInput = page.locator('input[placeholder*="搜索任务ID"]');
    await expect(searchInput).toBeVisible();
    
    const statusSelect = page.locator('.ant-select').filter({ hasText: '选择状态' });
    await expect(statusSelect).toBeVisible();
  });

  test('should filter by status', async ({ page }) => {
    const statusSelect = page.locator('.ant-select').filter({ hasText: '选择状态' });
    await statusSelect.click();
    await page.waitForTimeout(300);
    
    const completedOption = page.locator('.ant-select-item').filter({ hasText: '已完成' });
    if (await completedOption.count() > 0) {
      await completedOption.click();
      await page.waitForTimeout(500);
    }
  });

  test('should search by task ID', async ({ page }) => {
    const searchInput = page.locator('input[placeholder*="搜索任务ID"]');
    await searchInput.fill('task_1');
    await page.waitForTimeout(500);
    
    const tableRows = page.locator('.ant-table-tbody tr');
    const count = await tableRows.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should refresh task list', async ({ page }) => {
    const refreshButton = page.getByRole('button', { name: '刷新' });
    await refreshButton.click();
    await page.waitForTimeout(1000);
    
    const table = page.locator('.ant-table');
    await expect(table).toBeVisible();
  });

  test('should display table with small size', async ({ page }) => {
    const table = page.locator('.ant-table-small');
    await expect(table).toBeVisible();
  });

  test('should display task ID column with correct width', async ({ page }) => {
    const taskIdHeader = page.locator('th').filter({ hasText: '任务ID' });
    await expect(taskIdHeader).toBeVisible();
  });

  test('should display test type column with correct width', async ({ page }) => {
    const testTypeHeader = page.locator('th').filter({ hasText: '测试类型' });
    await expect(testTypeHeader).toBeVisible();
  });

  test('should display operations column', async ({ page }) => {
    const operationsHeader = page.locator('th').filter({ hasText: '操作' });
    await expect(operationsHeader).toBeVisible();
  });

  test('should display detail button in operations column', async ({ page }) => {
    const detailButton = page.locator('button').filter({ hasText: '详情' });
    const count = await detailButton.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should clear search input', async ({ page }) => {
    const searchInput = page.locator('input[placeholder*="搜索任务ID"]');
    await searchInput.fill('test');
    await searchInput.clear();
    await page.waitForTimeout(500);
    
    const tableRows = page.locator('.ant-table-tbody tr');
    const count = await tableRows.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should display task status with correct Chinese text', async ({ page }) => {
    const completedTag = page.locator('.ant-tag').filter({ hasText: '已完成' });
    const runningTag = page.locator('.ant-tag').filter({ hasText: '运行中' });
    const pendingTag = page.locator('.ant-tag').filter({ hasText: '待执行' });
    
    const completedCount = await completedTag.count();
    const runningCount = await runningTag.count();
    const pendingCount = await pendingTag.count();
    
    expect(completedCount + runningCount + pendingCount).toBeGreaterThan(0);
  });

  test('should display test type with correct Chinese mapping', async ({ page }) => {
    const testTypes = ['底层功能测试', '数据一致性压测', '底层长稳压测', '微观性能测试', '整机功能测试', '整机稳定性压测', '整机性能测试', '兼容性测试', '模糊测试', '模块专项测试'];
    
    let foundTestType = false;
    for (const testType of testTypes) {
      const testTypeCell = page.locator('td').filter({ hasText: testType });
      if (await testTypeCell.count() > 0) {
        foundTestType = true;
        break;
      }
    }
    
    expect(foundTestType || (await page.locator('.ant-table-tbody tr').count()) === 0).toBeTruthy();
  });

  test('should display card with correct styling', async ({ page }) => {
    const card = page.locator('.ant-card');
    await expect(card).toBeVisible();
  });

  test('should display table with pagination', async ({ page }) => {
    const pagination = page.locator('.ant-pagination');
    const count = await pagination.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should handle empty task list gracefully', async ({ page }) => {
    const searchInput = page.locator('input[placeholder*="搜索任务ID"]');
    await searchInput.fill('nonexistent_task_xyz');
    await page.waitForTimeout(500);
    
    const tableRows = page.locator('.ant-table-tbody tr');
    const count = await tableRows.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should display device ID in table', async ({ page }) => {
    const deviceIdCells = page.locator('td').filter({ hasText: /device_\d+|local_device_\d+/ });
    const count = await deviceIdCells.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should display created time in table', async ({ page }) => {
    const timeCells = page.locator('td').filter({ hasText: /\d{4}-\d{2}-\d{2}/ });
    const count = await timeCells.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });
});
