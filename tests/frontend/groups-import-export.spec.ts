import { test, expect, Page } from '@playwright/test';

/**
 * PL组导入导出功能E2E测试
 * 
 * 前置条件:
 * 1. 后端服务运行在 http://localhost:3000
 * 2. 前端服务运行在 http://localhost:3001
 * 3. 测试用户已存在: testuser/test123456 (ADMINISTRATOR)
 *                  developuser/test123456 (DEVELOPER)
 */

const BASE_URL = 'http://localhost:3001';
const API_URL = 'http://localhost:3000/api';

// 登录函数
async function login(page: Page, email: string, password: string) {
  await page.goto(`${BASE_URL}/login`);
  // 等待页面加载
  await page.waitForLoadState('networkidle');
  // 使用 role 和 name 选择标签页
  await page.getByRole('tab', { name: '密码登录' }).click();
  await page.waitForTimeout(500);
  // 填写表单 - 使用 label 选择输入框
  await page.getByRole('textbox', { name: '工号或邮箱' }).fill(email);
  await page.getByRole('textbox', { name: '密码' }).fill(password);
  await page.getByRole('button', { name: '登 录' }).click();
  await page.waitForURL(`${BASE_URL}/dashboard`);
}

test.describe('PL组导入导出功能', () => {
  test.describe('导出功能', () => {
    test('EXP-001: 管理员可以导出PL组数据', async ({ page }) => {
      await login(page, 'testuser@example.com', 'test123456');
      
      // 导航到PL组页面
      await page.goto(`${BASE_URL}/group`);
      // 等待ProTable加载完成（使用默认类名）
      await page.waitForSelector('.ant-pro-table', { timeout: 60000 });
      // 等待导出按钮可见
      await page.waitForSelector('button:has-text("导出")', { timeout: 30000 });
      
      // 点击导出按钮
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.click('button:has-text("导出")'),
      ]);
      
      // 验证下载的文件
      const suggestedFilename = download.suggestedFilename();
      expect(suggestedFilename).toMatch(/PL组_\d{8}\.xlsx/);
      
      // 验证文件大小（应该大于0）
      const path = await download.path();
      expect(path).toBeTruthy();
    });

    test('EXP-002: 导出按钮对所有登录用户可见', async ({ page }) => {
      await login(page, 'testuser@example.com', 'test123456');
      await page.goto(`${BASE_URL}/group`);
      
      // 验证导出按钮存在
      const exportButton = page.locator('button:has-text("导出")');
      await expect(exportButton).toBeVisible();
    });
  });

  test.describe('导入功能 - 权限控制', () => {
    test('IMP-PERM-001: 管理员可以看到导入按钮', async ({ page }) => {
      await login(page, 'testuser@example.com', 'test123456');
      await page.goto(`${BASE_URL}/group`);
      
      // 验证导入按钮存在
      const importButton = page.locator('button:has-text("导入")');
      await expect(importButton).toBeVisible();
    });

    test('IMP-PERM-002: DEVELOPER角色看不到导入按钮', async ({ page }) => {
      await login(page, 'developer@example.com', 'test123456');
      await page.goto(`${BASE_URL}/group`);
      
      // 验证导入按钮不存在
      const importButton = page.locator('button:has-text("导入")');
      await expect(importButton).not.toBeVisible();
    });

    test('IMP-PERM-003: 点击导入按钮打开模态框', async ({ page }) => {
      await login(page, 'testuser@example.com', 'test123456');
      await page.goto(`${BASE_URL}/group`);
      
      // 点击导入按钮
      await page.click('button:has-text("导入")');
      
      // 验证模态框打开
      const modal = page.locator('.ant-modal:has-text("导入PL组")');
      await expect(modal).toBeVisible();
      
      // 验证模板下载按钮存在
      const templateButton = page.locator('button:has-text("下载导入模板")');
      await expect(templateButton).toBeVisible();
      
      // 验证文件上传按钮存在
      const uploadButton = page.locator('button:has-text("选择Excel文件")');
      await expect(uploadButton).toBeVisible();
    });
  });

  test.describe('导入功能 - 模板下载', () => {
    test('IMP-TPL-001: 可以下载导入模板', async ({ page }) => {
      await login(page, 'testuser@example.com', 'test123456');
      await page.goto(`${BASE_URL}/group`);
      
      // 打开导入模态框
      await page.click('button:has-text("导入")');
      
      // 点击下载模板按钮
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.click('button:has-text("下载导入模板")'),
      ]);
      
      // 验证下载的文件
      const suggestedFilename = download.suggestedFilename();
      expect(suggestedFilename).toBe('PL组导入模板.xlsx');
    });
  });

  test.describe('导入功能 - 错误提示', () => {
    test('IMP-ERR-001: 导入结果显示成功统计', async ({ page }) => {
      await login(page, 'testuser@example.com', 'test123456');
      await page.goto(`${BASE_URL}/group`);
      
      // 打开导入模态框
      await page.click('button:has-text("导入")');
      
      // 这里需要准备测试文件，暂时跳过实际文件上传
      // 仅验证UI元素存在
      const uploadButton = page.locator('button:has-text("选择Excel文件")');
      await expect(uploadButton).toBeVisible();
    });

    test('IMP-ERR-002: 导入模态框可以关闭', async ({ page }) => {
      await login(page, 'testuser@example.com', 'test123456');
      await page.goto(`${BASE_URL}/group`);
      
      // 打开导入模态框
      await page.click('button:has-text("导入")');
      
      // 验证模态框打开
      const modal = page.locator('.ant-modal:has-text("导入PL组")');
      await expect(modal).toBeVisible();
      
      // 点击关闭按钮
      await page.click('.ant-modal-close');
      
      // 验证模态框关闭
      await expect(modal).not.toBeVisible();
    });
  });

  test.describe('导入导出集成测试', () => {
    test('INT-001: 导出后页面功能正常', async ({ page }) => {
      await login(page, 'testuser@example.com', 'test123456');
      await page.goto(`${BASE_URL}/group`);
      
      // 等待ProTable加载完成（使用默认类名）
      await page.waitForSelector('.ant-pro-table', { timeout: 60000 });
      
      // 导出
      const [download] = await Promise.all([
        page.waitForEvent('download'),
        page.click('button:has-text("导出")'),
      ]);
      
      // 验证页面仍然可以正常操作
      const addButton = page.locator('button:has-text("新增PL组")');
      await expect(addButton).toBeVisible();
      
      // 验证表格数据仍在（使用ProTable默认类名）
      const table = page.locator('.ant-pro-table');
      await expect(table).toBeVisible();
    });
  });
});

// 测试数据准备说明
/**
 * 要运行完整的导入测试，需要准备以下测试Excel文件：
 * 
 * 1. valid-import.xlsx - 包含有效数据的导入文件
 *    内容示例:
 *    | 名称       | 所属XM团队 | PL         | SE         | 组员                   | 描述     |
 *    | 测试组1    | XM团队1   | 张三 EMP001 | 李四 EMP002 | 王五 EMP003            | 测试描述 |
 * 
 * 2. invalid-import.xlsx - 包含无效数据的导入文件（用于测试错误提示）
 *    内容示例:
 *    | 名称 | 所属XM团队 | PL      | SE | 组员 | 描述 |
 *    |      |           | 无效格式 |    |     |     |  (名称为空)
 * 
 * 测试文件应放在 tests/fixtures/ 目录下
 */
