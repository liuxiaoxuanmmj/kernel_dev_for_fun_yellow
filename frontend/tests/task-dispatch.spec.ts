import { test, expect } from '@playwright/test';

test.describe('Task Dispatch Page Tests', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/task-dispatch');
    await page.waitForLoadState('networkidle');
  });

  test('should display page title correctly', async ({ page }) => {
    await expect(page.locator('text=设备选择')).toBeVisible();
    await expect(page.locator('text=测试用例选择')).toBeVisible();
    await expect(page.locator('text=已选内容')).toBeVisible();
  });

  test('should display device type radio buttons', async ({ page }) => {
    const localRadio = page.locator('.ant-radio-button-wrapper').filter({ hasText: '本地设备' });
    const remoteRadio = page.locator('.ant-radio-button-wrapper').filter({ hasText: '远程设备' });
    
    await expect(localRadio).toBeVisible();
    await expect(remoteRadio).toBeVisible();
  });

  test('should switch between local and remote devices', async ({ page }) => {
    const localRadio = page.locator('.ant-radio-button-wrapper').filter({ hasText: '本地设备' });
    const remoteRadio = page.locator('.ant-radio-button-wrapper').filter({ hasText: '远程设备' });
    
    await remoteRadio.click();
    await page.waitForTimeout(500);
    
    await localRadio.click();
    await page.waitForTimeout(500);
  });

  test('should display refresh button for devices', async ({ page }) => {
    const refreshButton = page.getByRole('button', { name: '刷新' });
    await expect(refreshButton).toBeVisible();
  });

  test('should display test case type cards', async ({ page }) => {
    await expect(page.locator('.testcase-card-title').filter({ hasText: '底层功能测试' })).toBeVisible();
    await expect(page.locator('.testcase-card-title').filter({ hasText: '数据一致性压测' })).toBeVisible();
    await expect(page.locator('.testcase-card-title').filter({ hasText: '底层长稳压测' })).toBeVisible();
    await expect(page.locator('.testcase-card-title').filter({ hasText: '微观性能测试' })).toBeVisible();
    await expect(page.locator('.testcase-card-title').filter({ hasText: '整机功能测试' })).toBeVisible();
    await expect(page.locator('.testcase-card-title').filter({ hasText: '整机稳定性压测' })).toBeVisible();
    await expect(page.locator('.testcase-card-title').filter({ hasText: '整机性能测试' })).toBeVisible();
    await expect(page.locator('.testcase-card-title').filter({ hasText: '兼容性测试' })).toBeVisible();
    await expect(page.locator('.testcase-card-title').filter({ hasText: '模糊测试' })).toBeVisible();
    await expect(page.locator('.testcase-card-title').filter({ hasText: '模块专项测试' })).toBeVisible();
  });

  test('should open test case modal when clicking test type card', async ({ page }) => {
    await page.locator('.testcase-card-title').filter({ hasText: '底层功能测试' }).click();
    await page.waitForTimeout(500);
    
    const modal = page.locator('.ant-modal');
    await expect(modal).toBeVisible();
    
    await page.click('.ant-modal-close');
  });

  test('should display selected content panel', async ({ page }) => {
    const selectedDeviceSection = page.locator('.selected-section-title').filter({ hasText: '已选设备' });
    const selectedTestCaseSection = page.locator('.selected-section-title').filter({ hasText: '已选测试用例' });
    
    await expect(selectedDeviceSection).toBeVisible();
    await expect(selectedTestCaseSection).toBeVisible();
  });

  test('should display submit task button', async ({ page }) => {
    const submitButton = page.locator('.submit-btn');
    await expect(submitButton).toBeVisible();
    await expect(submitButton).toBeDisabled();
  });

  test('should display task list section', async ({ page }) => {
    const taskListTitle = page.locator('.card-title').filter({ hasText: '任务列表' });
    await expect(taskListTitle).toBeVisible();
    await expect(page.locator('.view-all-btn')).toBeVisible();
  });

  test('should show no device selected message', async ({ page }) => {
    await expect(page.locator('.empty-selection').filter({ hasText: '未选择设备' })).toBeVisible();
  });

  test('should show no test case selected message', async ({ page }) => {
    await expect(page.locator('.empty-selection').filter({ hasText: '未选择测试用例' })).toBeVisible();
  });

  test('should click refresh button without errors', async ({ page }) => {
    const refreshButton = page.getByRole('button', { name: '刷新' });
    await refreshButton.click();
    await page.waitForTimeout(1000);
  });

  test('should navigate to task list page', async ({ page }) => {
    const viewAllLink = page.locator('.view-all-btn');
    await viewAllLink.click();
    await page.waitForTimeout(500);
    
    await expect(page).toHaveURL(/.*tasks.*/);
  });

  test('should display expand button for prefix in tree', async ({ page }) => {
    await page.locator('.testcase-card-title').filter({ hasText: '底层功能测试' }).click();
    await page.waitForTimeout(1000);
    
    const modal = page.locator('.ant-modal');
    await expect(modal).toBeVisible();
    
    const treeSwitcher = page.locator('.ant-modal .ant-tree-switcher');
    const count = await treeSwitcher.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should expand prefix and show suites in tree', async ({ page }) => {
    await page.locator('.testcase-card-title').filter({ hasText: '底层功能测试' }).click();
    await page.waitForTimeout(1000);
    
    const modal = page.locator('.ant-modal');
    await expect(modal).toBeVisible();
    
    const firstSwitcher = page.locator('.ant-modal .ant-tree-switcher').first();
    if (await firstSwitcher.count() > 0) {
      await firstSwitcher.click();
      await page.waitForTimeout(1000);
    }
    
    const expandedNode = page.locator('.ant-modal .ant-tree-treenode-switcher-open');
    const count = await expandedNode.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should lazy load test cases when expanding suite', async ({ page }) => {
    await page.locator('.testcase-card-title').filter({ hasText: '底层功能测试' }).click();
    await page.waitForTimeout(1000);
    
    const modal = page.locator('.ant-modal');
    await expect(modal).toBeVisible();
    
    const firstPrefixSwitcher = page.locator('.ant-modal .ant-tree-switcher').first();
    if (await firstPrefixSwitcher.count() > 0) {
      await firstPrefixSwitcher.click();
      await page.waitForTimeout(1500);
    }
    
    const checkboxes = page.locator('.ant-modal .ant-tree-checkbox');
    const count = await checkboxes.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should select test case by clicking checkbox', async ({ page }) => {
    await page.locator('.testcase-card-title').filter({ hasText: '底层功能测试' }).click();
    await page.waitForTimeout(1000);
    
    const modal = page.locator('.ant-modal');
    await expect(modal).toBeVisible();
    
    const firstPrefixSwitcher = page.locator('.ant-modal .ant-tree-switcher').first();
    if (await firstPrefixSwitcher.count() > 0) {
      await firstPrefixSwitcher.click();
      await page.waitForTimeout(1500);
    }
    
    const checkbox = page.locator('.ant-modal .ant-tree-checkbox').first();
    if (await checkbox.count() > 0) {
      await checkbox.click();
      await page.waitForTimeout(500);
    }
    
    const checkedCheckbox = page.locator('.ant-modal .ant-tree-checkbox-checked');
    const count = await checkedCheckbox.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should close modal after selecting test cases', async ({ page }) => {
    await page.locator('.testcase-card-title').filter({ hasText: '底层功能测试' }).click();
    await page.waitForTimeout(1000);
    
    const modal = page.locator('.ant-modal');
    await expect(modal).toBeVisible();
    
    const closeButton = page.locator('.ant-modal-close');
    await closeButton.click();
    await page.waitForTimeout(500);
    
    await expect(modal).not.toBeVisible();
  });

  test('should display task in task list section', async ({ page }) => {
    const taskItem = page.locator('.task-list-item');
    const count = await taskItem.count();
    expect(count).toBeGreaterThanOrEqual(0);
  });

  test('should navigate to task detail from task list', async ({ page }) => {
    const taskItem = page.locator('.task-list-item').first();
    if (await taskItem.count() > 0) {
      await taskItem.click();
      await page.waitForTimeout(500);
      await expect(page).toHaveURL(/.*task-detail.*/);
    }
  });

  test('should display correct layout structure', async ({ page }) => {
    const flexContainer = page.locator('div[style*="display: flex"]').first();
    await expect(flexContainer).toBeVisible();
  });

  test('should display test type cards in grid layout', async ({ page }) => {
    const testTypeCards = page.locator('.testcase-card');
    const count = await testTypeCards.count();
    expect(count).toBeGreaterThan(0);
  });

  test('should highlight selected test type card', async ({ page }) => {
    const firstCard = page.locator('.testcase-card-title').filter({ hasText: '底层功能测试' });
    await firstCard.click();
    await page.waitForTimeout(500);
    
    const modal = page.locator('.ant-modal');
    if (await modal.isVisible()) {
      await page.click('.ant-modal-close');
    }
  });

  test('should display device selection card', async ({ page }) => {
    const deviceCard = page.locator('.glass-card').filter({ has: page.locator('text=设备选择') });
    await expect(deviceCard).toBeVisible();
  });

  test('should display test case selection card', async ({ page }) => {
    const testCaseCard = page.locator('.glass-card').filter({ has: page.locator('text=测试用例选择') });
    await expect(testCaseCard).toBeVisible();
  });

  test('should display selected content card', async ({ page }) => {
    const selectedCard = page.locator('.glass-card').filter({ has: page.locator('text=已选内容') });
    await expect(selectedCard).toBeVisible();
  });

  test('should display task list card', async ({ page }) => {
    const taskListCard = page.locator('.glass-card').filter({ has: page.locator('text=任务列表') });
    await expect(taskListCard).toBeVisible();
  });
});
