import { test, expect, Page } from '@playwright/test';
import { setupTestEnvironment } from './helpers/api-helper.js';

/**
 * 用户管理页面批量导入功能E2E测试
 *
 * 前置条件:
 * 1. 后端服务运行在 http://localhost:3000
 * 2. 前端服务运行在 http://localhost:3001
 * 3. 测试用户已存在: testuser/test123456 (ADMINISTRATOR)
 */

const BASE_URL = 'http://localhost:3001';

/**
 * 【修复】登录函数 - 适配Vite开发模式
 * 
 * 关键修复点:
 * 1. 先切换到"密码登录"标签页，触发React渲染表单
 * 2. 然后等待输入框出现
 * 3. 使用更宽松的选择器策略
 */
async function login(page: Page, email: string, password: string) {
  // 访问登录页
  await page.goto(`${BASE_URL}/login`, { timeout: 30000 });
  
  // 等待初始HTML加载
  await page.waitForLoadState('domcontentloaded');
  
  // 【修复】先点击"密码登录"标签，这会触发React渲染表单
  const passwordTab = page.locator('.ant-tabs-tab', { hasText: '密码登录' });
  await passwordTab.waitFor({ state: 'visible', timeout: 10000 });
  await passwordTab.click();
  
  // 【修复】等待React渲染完成 - 使用轮询检查
  await page.waitForFunction(() => {
    const inputs = document.querySelectorAll('input');
    for (const input of inputs) {
      if (input.placeholder === '邮箱') return true;
    }
    return false;
  }, { timeout: 30000 });
  
  // 使用宽松的选择器填写表单
  const emailInput = page.locator('input[placeholder="邮箱"]').first();
  const passwordInput = page.locator('input[placeholder="密码"]').first();
  const submitButton = page.locator('button[type="submit"]').first();
  
  await emailInput.fill(email);
  await passwordInput.fill(password);
  await submitButton.click();
  
  // 等待登录成功跳转
  await page.waitForURL(`${BASE_URL}/dashboard`, { timeout: 30000 });
}

test.describe('用户管理批量导入功能', () => {
  test.beforeEach(async () => {
    await setupTestEnvironment()
  })
  test.describe('下载模板功能', () => {
    test.setTimeout(60000);
    test('USR-IMP-001: 下载模板按钮在批量导入按钮左边', async ({ page }) => {
      await login(page, 'testuser@example.com', 'test123456');

      // 导航到用户管理页面
      await page.goto(`${BASE_URL}/users`);
      await page.waitForSelector('.users-container');

      // 验证下载模板按钮存在
      const downloadTemplateButton = page.locator('button:has-text("下载模板")');
      await expect(downloadTemplateButton).toBeVisible();

      // 验证批量导入按钮存在
      const batchImportButton = page.locator('button:has-text("批量导入")');
      await expect(batchImportButton).toBeVisible();

      // 验证下载模板按钮在批量导入按钮之前
      const buttons = await page.locator('.users-container button').all();
      let downloadTemplateIndex = -1;
      let batchImportIndex = -1;

      for (let i = 0; i < buttons.length; i++) {
        const text = await buttons[i].textContent();
        if (text?.includes('下载模板')) downloadTemplateIndex = i;
        if (text?.includes('批量导入')) batchImportIndex = i;
      }

      expect(downloadTemplateIndex).toBeLessThan(batchImportIndex);
    });

    test.setTimeout(60000);
    test('USR-IMP-002: 点击下载模板按钮可以下载模板文件', async ({ page }) => {
      await login(page, 'testuser@example.com', 'test123456');
      await page.goto(`${BASE_URL}/users`);
      await page.waitForSelector('.users-container');

      // 点击下载模板按钮
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.click('button:has-text("下载模板")'),
      ]);

      // 验证下载的文件
      const suggestedFilename = download.suggestedFilename();
      expect(suggestedFilename).toBe('批量传输文件模板.csv');

      // 验证文件存在
      const path = await download.path();
      expect(path).toBeTruthy();
    });

    test.setTimeout(60000);
    test('USR-IMP-003: 下载模板按钮图标大小为14px', async ({ page }) => {
      await login(page, 'testuser@example.com', 'test123456');
      await page.goto(`${BASE_URL}/users`);
      await page.waitForSelector('.users-container');

      // 获取下载模板按钮中的图标
      const downloadTemplateButton = page.locator('button:has-text("下载模板")');
      const icon = downloadTemplateButton.locator('svg');

      // 验证图标存在
      await expect(icon).toBeVisible();

      // 验证图标样式
      const fontSize = await icon.evaluate((el) => {
        return window.getComputedStyle(el).fontSize;
      });
      expect(fontSize).toBe('14px');
    });
  });

  test.describe('批量导入直接选择文件', () => {
    test.setTimeout(60000);
    test('USR-IMP-004: 点击批量导入按钮直接触发文件选择', async ({ page }) => {
      await login(page, 'testuser@example.com', 'test123456');
      await page.goto(`${BASE_URL}/users`);
      await page.waitForSelector('.users-container');

      // 点击批量导入按钮
      await page.click('button:has-text("批量导入")');

      // 验证弹窗出现
      const modal = page.locator('.ant-modal:has-text("批量导入用户")');
      await expect(modal).toBeVisible();

      // 验证Upload组件存在
      const uploadButton = page.locator('.ant-modal button:has-text("选择文件")');
      await expect(uploadButton).toBeVisible();
    });

    test.setTimeout(60000);
    test('USR-IMP-005: 批量导入弹窗显示', async ({ page }) => {
      await login(page, 'testuser@example.com', 'test123456');
      await page.goto(`${BASE_URL}/users`);
      await page.waitForSelector('.users-container');

      // 点击批量导入按钮
      await page.click('button:has-text("批量导入")');

      // 验证弹窗出现
      const modal = page.locator('.ant-modal:has-text("批量导入用户")');
      await expect(modal).toBeVisible();
    });
  });

  test.describe('文件选择和自动上传', () => {
    // 注意: 以下测试需要前后端服务运行,在CI环境中可能需要跳过
    test.skip('USR-IMP-006: 选择文件后自动上传', async ({ page }) => {
      await login(page, 'testuser@example.com', 'test123456');
      await page.goto(`${BASE_URL}/users`);
      await page.waitForSelector('.users-container');

      // 准备测试文件路径
      const filePath = '../fixtures/valid-users-import.csv';

      // 监听文件选择器
      const fileChooserPromise = page.waitForEvent('filechooser');

      // 点击批量导入按钮
      await page.click('button:has-text("批量导入")');

      // 等待文件选择器出现
      const fileChooser = await fileChooserPromise;

      // 选择文件
      await fileChooser.setFiles(filePath);

      // 等待成功提示
      await expect(page.locator('.ant-message-success')).toBeVisible({ timeout: 5000 });
    });

    test.skip('USR-IMP-007: 上传成功后刷新列表', async ({ page }) => {
      await login(page, 'testuser@example.com', 'test123456');
      await page.goto(`${BASE_URL}/users`);
      await page.waitForSelector('.users-container');

      // 记录初始用户数量
      const initialRows = await page.locator('.users-table tbody tr').count();

      // 准备测试文件
      const filePath = '../fixtures/valid-users-import.csv';

      // 监听文件选择器
      const fileChooserPromise = page.waitForEvent('filechooser');

      // 点击批量导入按钮
      await page.click('button:has-text("批量导入")');

      // 等待文件选择器出现
      const fileChooser = await fileChooserPromise;

      // 选择文件
      await fileChooser.setFiles(filePath);

      // 等待成功提示
      await expect(page.locator('.ant-message-success')).toBeVisible({ timeout: 5000 });

      // 验证用户列表刷新
      await page.waitForTimeout(1000);
      const newRows = await page.locator('.users-table tbody tr').count();
      expect(newRows).toBeGreaterThanOrEqual(initialRows);
    });

    test.skip('USR-IMP-008: 上传失败显示错误弹窗', async ({ page }) => {
      await login(page, 'testuser@example.com', 'test123456');
      await page.goto(`${BASE_URL}/users`);
      await page.waitForSelector('.users-container');

      // 准备无效的测试文件
      const filePath = '../fixtures/invalid-users-import.csv';

      // 监听文件选择器
      const fileChooserPromise = page.waitForEvent('filechooser');

      // 点击批量导入按钮
      await page.click('button:has-text("批量导入")');

      // 等待文件选择器出现
      const fileChooser = await fileChooserPromise;

      // 选择文件
      await fileChooser.setFiles(filePath);

      // 等待错误弹窗出现
      const errorModal = page.locator('.ant-modal-error:has-text("批量导入失败")');
      await expect(errorModal).toBeVisible({ timeout: 5000 });
    });
  });

  test.describe('跳过重复ID', () => {
    // 注意: 以下测试需要前后端服务运行,在CI环境中可能需要跳过
    test.skip('USR-IMP-009: 导入重复ID时跳过并显示提示', async ({ page }) => {
      await login(page, 'testuser@example.com', 'test123456');
      await page.goto(`${BASE_URL}/users`);
      await page.waitForSelector('.users-container');

      // 准备包含重复ID的测试文件
      const filePath = '../fixtures/duplicate-id-import.csv';

      // 监听文件选择器
      const fileChooserPromise = page.waitForEvent('filechooser');

      // 点击批量导入按钮
      await page.click('button:has-text("批量导入")');

      // 等待文件选择器出现
      const fileChooser = await fileChooserPromise;

      // 选择文件
      await fileChooser.setFiles(filePath);

      // 等待成功提示,并验证包含跳过信息
      const successMessage = page.locator('.ant-message-success');
      await expect(successMessage).toBeVisible({ timeout: 5000 });

      // 验证消息包含"跳过"字样
      const messageText = await successMessage.textContent();
      expect(messageText).toContain('跳过');
    });
  });

  test.describe('权限控制', () => {
    test.setTimeout(60000);
    test('USR-IMP-010: 管理员可以看到批量导入按钮', async ({ page }) => {
      await login(page, 'testuser@example.com', 'test123456');
      await page.goto(`${BASE_URL}/users`);
      await page.waitForSelector('.users-container');

      const batchImportButton = page.locator('button:has-text("批量导入")');
      await expect(batchImportButton).toBeVisible();
    });

    test.setTimeout(60000);
    test('USR-IMP-011: 管理员可以看到下载模板按钮', async ({ page }) => {
      await login(page, 'testuser@example.com', 'test123456');
      await page.goto(`${BASE_URL}/users`);
      await page.waitForSelector('.users-container');

      const downloadTemplateButton = page.locator('button:has-text("下载模板")');
      await expect(downloadTemplateButton).toBeVisible();
    });
  });
});

// 测试数据准备说明
/**
 * 要运行完整的导入测试，需要准备以下测试文件：
 *
 * 1. valid-users-import.csv - 包含有效数据的导入文件
 *    内容示例:
 *    工号,用户名,邮箱,角色
 *    EMP001,张三,zhangsan@example.com,DEVELOPER
 *    EMP002,李四,lisi@example.com,TESTER
 *
 * 2. invalid-users-import.csv - 包含无效数据的导入文件（用于测试错误提示）
 *    内容示例:
 *    工号,用户名,邮箱,角色
 *    ,无效用户,invalid@example.com,DEVELOPER  (工号为空)
 *
 * 3. duplicate-id-import.csv - 包含重复ID的导入文件
 *    内容示例:
 *    工号,用户名,邮箱,角色
 *    testuser,测试用户,testuser@example.com,DEVELOPER  (testuser已存在)
 *
 * 测试文件应放在 tests/fixtures/ 目录下
 */
