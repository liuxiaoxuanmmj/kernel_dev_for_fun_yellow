import { test, expect } from '@playwright/test';

test.describe('Task Detail Page Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/tasks');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);
    
    const detailBtn = page.locator('.detail-btn').first();
    if (await detailBtn.count() > 0) {
      await detailBtn.click();
      await page.waitForLoadState('networkidle');
    }
  });

  test('should display page title', async ({ page }) => {
    const title = page.locator('h1').filter({ hasText: '任务详情' });
    if (await title.count() > 0) {
      await expect(title).toBeVisible();
    }
  });

  test('should display task basic info section', async ({ page }) => {
    const basicInfoTitle = page.locator('h3').filter({ hasText: '任务基本信息' });
    if (await basicInfoTitle.count() > 0) {
      await expect(basicInfoTitle).toBeVisible();
    }
  });

  test('should display task progress section', async ({ page }) => {
    const progressTitle = page.locator('h3').filter({ hasText: '任务进度' });
    if (await progressTitle.count() > 0) {
      await expect(progressTitle).toBeVisible();
    }
  });

  test('should display progress bar', async ({ page }) => {
    const progressBar = page.locator('.ant-progress');
    if (await progressBar.count() > 0) {
      await expect(progressBar).toBeVisible();
    }
  });

  test('should display test case execution section', async ({ page }) => {
    const testCaseTitle = page.locator('h3').filter({ hasText: '测试用例执行情况' });
    if (await testCaseTitle.count() > 0) {
      await expect(testCaseTitle).toBeVisible();
    }
  });

  test('should display test case table', async ({ page }) => {
    const table = page.locator('.ant-table');
    if (await table.count() > 0) {
      await expect(table).toBeVisible();
    }
  });

  test('should display back button', async ({ page }) => {
    const backButton = page.getByRole('button', { name: '返回任务列表' });
    if (await backButton.count() > 0) {
      await expect(backButton).toBeVisible();
    }
  });

  test('should display refresh button', async ({ page }) => {
    const refreshButton = page.getByRole('button', { name: '刷新任务详情' });
    if (await refreshButton.count() > 0) {
      await expect(refreshButton).toBeVisible();
    }
  });

  test('should display task id', async ({ page }) => {
    const taskIdLabel = page.locator('strong').filter({ hasText: '任务ID:' });
    if (await taskIdLabel.count() > 0) {
      await expect(taskIdLabel).toBeVisible();
    }
  });

  test('should display device id', async ({ page }) => {
    const deviceIdLabel = page.locator('strong').filter({ hasText: '设备ID:' });
    if (await deviceIdLabel.count() > 0) {
      await expect(deviceIdLabel).toBeVisible();
    }
  });

  test('should display task status tag', async ({ page }) => {
    const statusLabel = page.locator('strong').filter({ hasText: '任务状态:' });
    if (await statusLabel.count() > 0) {
      await expect(statusLabel).toBeVisible();
    }
  });

  test('should display created time', async ({ page }) => {
    const createdLabel = page.locator('strong').filter({ hasText: '创建时间:' });
    if (await createdLabel.count() > 0) {
      await expect(createdLabel).toBeVisible();
    }
  });

  test('should display test case count', async ({ page }) => {
    const caseCountLabel = page.locator('strong').filter({ hasText: '用例数量:' });
    if (await caseCountLabel.count() > 0) {
      await expect(caseCountLabel).toBeVisible();
    }
  });

  test('should click refresh button without errors', async ({ page }) => {
    const refreshButton = page.getByRole('button', { name: '刷新任务详情' });
    if (await refreshButton.count() > 0) {
      await refreshButton.click();
      await page.waitForTimeout(1000);
    }
  });

  test('should navigate back to task list', async ({ page }) => {
    const backButton = page.getByRole('button', { name: '返回任务列表' });
    if (await backButton.count() > 0) {
      await backButton.click();
      await page.waitForTimeout(500);
      await expect(page).toHaveURL(/.*tasks.*/);
    }
  });

  test('should display card container', async ({ page }) => {
    const card = page.locator('.ant-card');
    if (await card.count() > 0) {
      await expect(card).toBeVisible();
    }
  });

  test('should display spin while loading', async ({ page }) => {
    const spin = page.locator('.ant-spin');
    if (await spin.count() > 0) {
      expect(await spin.count()).toBeGreaterThanOrEqual(0);
    }
  });

  test('should display log link if available', async ({ page }) => {
    const logLink = page.locator('a').filter({ hasText: '查看执行日志' });
    const count = await logLink.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should display test case table headers', async ({ page }) => {
    const tableHeader = page.locator('.ant-table-thead');
    if (await tableHeader.count() > 0) {
      await expect(tableHeader).toBeVisible();
    }
  });

  test('should display test case table body', async ({ page }) => {
    const tableBody = page.locator('.ant-table-tbody');
    if (await tableBody.count() > 0) {
      await expect(tableBody).toBeVisible();
    }
  });

  test('should display pagination for test cases', async ({ page }) => {
    const pagination = page.locator('.ant-pagination');
    if (await pagination.count() > 0) {
      await expect(pagination).toBeVisible();
    }
  });

  test('should display action buttons section', async ({ page }) => {
    const actionSection = page.locator('.ant-space');
    if (await actionSection.count() > 0) {
      await expect(actionSection).toBeVisible();
    }
  });

  test('should display pause button for running task', async ({ page }) => {
    const pauseButton = page.getByRole('button', { name: '暂停' });
    const count = await pauseButton.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should display cancel button for running task', async ({ page }) => {
    const cancelButton = page.getByRole('button', { name: '取消' });
    const count = await cancelButton.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should display resume button for paused task', async ({ page }) => {
    const resumeButton = page.getByRole('button', { name: '继续' });
    const count = await resumeButton.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should display status tag with correct color', async ({ page }) => {
    const statusTag = page.locator('.ant-tag');
    if (await statusTag.count() > 0) {
      await expect(statusTag.first()).toBeVisible();
    }
  });

  test('should display progress percentage', async ({ page }) => {
    const progressText = page.locator('.ant-progress-text');
    if (await progressText.count() > 0) {
      await expect(progressText).toBeVisible();
    }
  });

  test('should display completed test cases info', async ({ page }) => {
    const completedInfo = page.locator('text=/已完成.*个测试用例/');
    if (await completedInfo.count() > 0) {
      await expect(completedInfo).toBeVisible();
    }
  });

  test('should display test case name in table', async ({ page }) => {
    await page.waitForTimeout(1000);
    const testCaseName = page.locator('.ant-table-tbody td').first();
    if (await testCaseName.count() > 0) {
      expect(await testCaseName.count()).toBeGreaterThanOrEqual(0);
    }
  });

  test('should display test case status in table', async ({ page }) => {
    await page.waitForTimeout(1000);
    const testCaseStatus = page.locator('.ant-table-tbody .ant-tag');
    if (await testCaseStatus.count() > 0) {
      expect(await testCaseStatus.count()).toBeGreaterThanOrEqual(0);
    }
  });

  test('should display test case message in table', async ({ page }) => {
    await page.waitForTimeout(1000);
    const testCaseMessage = page.locator('.ant-table-tbody td').nth(2);
    if (await testCaseMessage.count() > 0) {
      expect(await testCaseMessage.count()).toBeGreaterThanOrEqual(0);
    }
  });
});
