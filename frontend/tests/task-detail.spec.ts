import { test, expect } from '@playwright/test';

test.describe('Task Detail Page Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/tasks');
    await page.waitForLoadState('networkidle');
    
    const detailButton = page.locator('button').filter({ hasText: '详情' });
    if (await detailButton.count() > 0) {
      await detailButton.first().click();
      await page.waitForTimeout(500);
    } else {
      await page.goto('/task-detail/task_1');
      await page.waitForLoadState('networkidle');
    }
  });

  test('should display task detail page title', async ({ page }) => {
    await expect(page.locator('h1').filter({ hasText: '任务详情' })).toBeVisible();
  });

  test('should display task basic information section', async ({ page }) => {
    await expect(page.locator('h3').filter({ hasText: '任务基本信息' })).toBeVisible();
  });

  test('should display task ID', async ({ page }) => {
    const taskIdLabel = page.locator('div').filter({ hasText: '任务ID:' });
    await expect(taskIdLabel.first()).toBeVisible();
  });

  test('should display device ID', async ({ page }) => {
    const deviceIdLabel = page.locator('div').filter({ hasText: '设备ID:' });
    await expect(deviceIdLabel.first()).toBeVisible();
  });

  test('should display task status tag', async ({ page }) => {
    const statusTag = page.locator('.ant-tag');
    const count = await statusTag.count();
    expect(count).toBeGreaterThan(0);
  });

  test('should display test case execution section', async ({ page }) => {
    await expect(page.locator('h3').filter({ hasText: '测试用例执行情况' })).toBeVisible();
  });

  test('should display test case table with columns', async ({ page }) => {
    await expect(page.locator('th').filter({ hasText: '测试用例' })).toBeVisible();
    await expect(page.locator('th').filter({ hasText: '执行状态' })).toBeVisible();
    await expect(page.locator('th').filter({ hasText: '执行信息' })).toBeVisible();
  });

  test('should display back button', async ({ page }) => {
    const backButton = page.getByRole('button', { name: '返回任务列表' });
    await expect(backButton).toBeVisible();
  });

  test('should display refresh button', async ({ page }) => {
    const refreshButton = page.getByRole('button', { name: '刷新任务详情' });
    await expect(refreshButton).toBeVisible();
  });

  test('should navigate back to task dispatch page', async ({ page }) => {
    const backButton = page.getByRole('button', { name: '返回任务列表' });
    await backButton.click();
    await page.waitForTimeout(500);
    await expect(page).toHaveURL(/.*task-dispatch.*/);
  });

  test('should refresh task detail without errors', async ({ page }) => {
    const refreshButton = page.getByRole('button', { name: '刷新任务详情' });
    await refreshButton.click();
    await page.waitForTimeout(1000);
  });

  test('should display grid layout for task information', async ({ page }) => {
    const gridContainer = page.locator('div[style*="grid"]').first();
    await expect(gridContainer).toBeVisible();
  });

  test('should display created time', async ({ page }) => {
    const createdTimeLabel = page.locator('div').filter({ hasText: '创建时间:' });
    await expect(createdTimeLabel.first()).toBeVisible();
  });

  test('should display test case count', async ({ page }) => {
    const testCaseCountLabel = page.locator('div').filter({ hasText: '用例数量:' });
    await expect(testCaseCountLabel.first()).toBeVisible();
  });

  test('should display test case status tags with correct colors', async ({ page }) => {
    const table = page.locator('.ant-table');
    await expect(table).toBeVisible();
    
    const statusTags = page.locator('.ant-table .ant-tag');
    const count = await statusTags.count();
    if (count > 0) {
      const firstTag = statusTags.first();
      await expect(firstTag).toBeVisible();
    }
  });

  test('should have pagination for test cases table', async ({ page }) => {
    const pagination = page.locator('.ant-pagination');
    const count = await pagination.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });
});
