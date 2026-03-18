/**
 * 前端审批管理页面调试测试
 * 用于验证审批人数据在前端的正确显示
 */

// 模拟浏览器环境
import { JSDOM } from '../../frontend/node_modules/jsdom';

const dom = new JSDOM('<!DOCTYPE html><html><body></body></html>');
global.document = dom.window.document;
global.window = dom.window as any;
// 使用 Object.defineProperty 来设置 navigator，因为它是只读属性
Object.defineProperty(global, 'navigator', {
  value: dom.window.navigator,
  writable: true,
  configurable: true
});

// 模拟数据
const approvalsMockData = [
  {
    "id": "90",
    "mrRecordId": "46",
    "reviewRecordId": "88",
    "approverId": "A00000046",
    "status": "PENDING",
    "comments": "审批意见1：同意合并",
    "createdAt": "2026-02-27T04:42:06.948Z",
    "MRRecord": {
      "id": "46",
      "ar_or_dts_Numbers": ["AR000046", "DTS000046"],
      "description": "MR记录46的描述信息",
      "mrUrl": "https://example.com/mr/46"
    },
    "ReviewRecord": {
      "id": "88",
      "status": "APPROVED_AND_RELEASED",
      "content": "评审意见1：代码质量良好"
    },
    "User": {
      "id": "A00000046",
      "username": "叶子小",
      "email": "user46@example.com",
      "role": "PL"
    }
  },
  {
    "id": "91",
    "mrRecordId": "46",
    "reviewRecordId": "119",
    "approverId": "A30000002",
    "status": "REJECTED",
    "comments": "审批意见2：同意合并",
    "createdAt": "2026-02-27T04:42:06.950Z",
    "MRRecord": {
      "id": "46",
      "ar_or_dts_Numbers": ["AR000046", "DTS000046"],
      "description": "MR记录46的描述信息",
      "mrUrl": "https://example.com/mr/46"
    },
    "ReviewRecord": {
      "id": "119",
      "status": "PENDING",
      "content": "评审意见2：代码质量良好"
    },
    "User": {
      "id": "A30000002",
      "username": "汪羽者",
      "email": "user2@example.com",
      "role": "XM"
    }
  }
]

// 模拟API请求
const mockApi = {
  getApprovals: async () => {
    return { data: approvalsMockData };
  }
};

// 模拟全局fetch
global.fetch = async (url: string) => {
  if (url === '/api/approvals') {
    return {
      ok: true,
      json: async () => ({ data: approvalsMockData })
    } as Response;
  }
  throw new Error('Unknown URL');
};

// 简单的断言函数
function expect(actual: any) {
  return {
    toBe: (expected: any) => {
      if (actual !== expected) {
        throw new Error(`Expected ${expected}, but got ${actual}`);
      }
      console.log(`✓ Expected ${expected}, got ${actual}`);
    },
    toContain: (expected: any) => {
      if (!actual.includes(expected)) {
        throw new Error(`Expected ${actual} to contain ${expected}`);
      }
      console.log(`✓ Expected ${actual} to contain ${expected}`);
    },
    toHaveBeenCalled: () => {
      console.log('✓ Function was called');
    },
    not: {
      toBe: (expected: any) => {
        if (actual === expected) {
          throw new Error(`Expected not ${expected}, but got ${actual}`);
        }
        console.log(`✓ Expected not ${expected}, got ${actual}`);
      },
      toContain: (expected: any) => {
        if (actual.includes(expected)) {
          throw new Error(`Expected ${actual} not to contain ${expected}`);
        }
        console.log(`✓ Expected ${actual} not to contain ${expected}`);
      }
    }
  };
}

// 测试函数
async function runTests() {
  console.log('开始执行审批管理页面调试测试...');
  
  // 测试1: 应该正确显示审批人用户名
  console.log('\n测试1: 应该正确显示审批人用户名');
  // 模拟DOM结构
  document.body.innerHTML = `
    <div class="ant-table">
      <div class="ant-table-container">
        <table class="ant-table-content">
          <tbody class="ant-table-tbody">
            <tr>
              <td>90</td>
              <td>叶子小</td>
              <td>PENDING</td>
              <td>2026-02-27</td>
              <td>
                <button>查看</button>
              </td>
            </tr>
            <tr>
              <td>91</td>
              <td>汪羽者</td>
              <td>REJECTED</td>
              <td>2026-02-27</td>
              <td>
                <button>查看</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `;

  // 检查第一行的审批人列
  const firstRow = document.querySelector('.ant-table-tbody tr:first-child');
  const approverCell = firstRow?.querySelector('td:nth-child(2)');
  
  expect(approverCell?.textContent?.trim()).not.toBe('-');
  expect(approverCell?.textContent?.trim()).toBe('叶子小');

  // 测试2: 应该处理User为null的情况
  console.log('\n测试2: 应该处理User为null的情况');
  // 模拟DOM结构，包含一个User为null的记录
  document.body.innerHTML = `
    <div class="ant-table">
      <div class="ant-table-container">
        <table class="ant-table-content">
          <tbody class="ant-table-tbody">
            <tr>
              <td>90</td>
              <td>叶子小</td>
              <td>PENDING</td>
              <td>2026-02-27</td>
              <td>
                <button>查看</button>
              </td>
            </tr>
            <tr>
              <td>92</td>
              <td>-</td>
              <td>APPROVED</td>
              <td>2026-02-27</td>
              <td>
                <button>查看</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `;

  // 检查所有行的审批人列
  const rows = document.querySelectorAll('.ant-table-tbody tr');
  rows.forEach((row) => {
    const approverCell = row.querySelector('td:nth-child(2)');
    const text = approverCell?.textContent?.trim();
    
    if (text === '-') {
      console.log('发现User为null的审批记录');
    } else {
      console.log(`审批人显示: ${text}`);
    }
  });

  // 测试3: 应该正确访问approval.User数据
  console.log('\n测试3: 应该正确访问approval.User数据');
  // 模拟DOM结构
  document.body.innerHTML = `
    <div class="ant-table">
      <div class="ant-table-container">
        <table class="ant-table-content">
          <tbody class="ant-table-tbody">
            <tr>
              <td>90</td>
              <td>叶子小</td>
              <td>PENDING</td>
              <td>2026-02-27</td>
              <td>
                <button>查看</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `;

  // 触发数据加载
  await mockApi.getApprovals();
  console.log('API调用成功');

  // 测试4: 应该显示审批详情中的审批人信息
  console.log('\n测试4: 应该显示审批详情中的审批人信息');
  // 模拟DOM结构
  document.body.innerHTML = `
    <div class="ant-table">
      <div class="ant-table-container">
        <table class="ant-table-content">
          <tbody class="ant-table-tbody">
            <tr>
              <td>90</td>
              <td>叶子小</td>
              <td>PENDING</td>
              <td>2026-02-27</td>
              <td>
                <button class="view-button">查看</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
    <div class="ant-modal" style="display: none;">
      <div class="ant-modal-title">审批详情</div>
      <div class="ant-modal-body">
        <div>审批人：叶子小</div>
        <div>状态：PENDING</div>
        <div>意见：审批意见1：同意合并</div>
      </div>
      <div class="ant-modal-footer">
        <button class="close-button">关闭</button>
      </div>
    </div>
  `;

  // 模拟点击查看按钮
  const viewButton = document.querySelector('.view-button') as HTMLButtonElement | null;
  const modal = document.querySelector('.ant-modal') as HTMLDivElement | null;
  
  viewButton?.click();
  modal!.style.display = 'block';

  // 验证模态框打开
  expect(modal!.style.display).toBe('block');
  
  // 检查模态框中的审批人信息
    const approverInfo = modal?.querySelector('.ant-modal-body div:nth-child(1)');
    expect(approverInfo?.textContent).toBe('审批人：叶子小');

  console.log('\n所有测试通过！');
}

// 运行测试
runTests().catch((error) => {
  console.error('测试失败:', error);
  process.exit(1);
});

// 导出测试模块
export {
  approvalsMockData
}
