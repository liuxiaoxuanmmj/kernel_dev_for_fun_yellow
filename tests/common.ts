import { config } from 'dotenv';
import { resolve } from 'path';

config({ path: resolve(__dirname, '../backend/.env') });

import { PrismaClient } from '../backend/generated/prisma';

export const TEST_USERNAME = 'testuser';
export const TEST_PASSWORD = 'test123456';
export const TEST_ROLE = 'ADMINISTRATOR';
// User主键已改为email，使用email作为用户标识
export const TEST_USER_EMAIL = 'testuser@example.com';

export function printHeader(title: string): void {
  console.log('=========================================');
  console.log(title);
  console.log('=========================================');
  console.log('');
}

export function printStep(step: number, description: string): void {
  console.log(`测试步骤 ${step}: ${description}`);
}

export function printSuccess(message: string): void {
  console.log(`✓ ${message}`);
}

export function printFailure(message: string): void {
  console.log(`✗ ${message}`);
}

export function printTestPassed(testName: string): void {
  console.log('');
  console.log('=========================================');
  console.log(`${testName}: 全部通过 ✓`);
  console.log('=========================================');
}

export function printTestFailed(testName: string): void {
  console.log('');
  console.log('=========================================');
  console.log(`${testName}: 失败 ✗`);
  console.log('=========================================');
}

export function printTestInfo(): void {
  console.log('测试用户信息：');
  console.log(`  用户名: ${TEST_USERNAME}`);
  console.log(`  密码: ${TEST_PASSWORD}`);
  console.log(`  角色: ${TEST_ROLE}`);
  console.log('');
}

export async function withPrisma<T>(
  callback: (prisma: PrismaClient) => Promise<T>
): Promise<T> {
  const prisma = new PrismaClient();
  try {
    return await callback(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

export class TestRunner {
  private testName: string;
  private steps: number = 0;
  private passed: boolean = true;

  constructor(testName: string) {
    this.testName = testName;
    printHeader(testName);
  }

  step(description: string): this {
    this.steps++;
    printStep(this.steps, description);
    return this;
  }

  assert(condition: boolean, successMessage: string, failureMessage: string): this {
    if (condition) {
      printSuccess(successMessage);
    } else {
      printFailure(failureMessage);
      this.passed = false;
    }
    return this;
  }

  async execute<T>(
    fn: () => Promise<T>,
    successMessage: string,
    failureMessage: string
  ): Promise<T | null> {
    try {
      const result = await fn();
      printSuccess(successMessage);
      return result;
    } catch (error) {
      printFailure(failureMessage);
      console.error(error);
      this.passed = false;
      return null;
    }
  }

  finish(): void {
    if (this.passed) {
      printTestPassed(this.testName);
      process.exit(0);
    } else {
      printTestFailed(this.testName);
      process.exit(1);
    }
  }

  fail(message: string): void {
    printFailure(message);
    this.passed = false;
  }
}

// ============================================
// 测试数据管理函数
// ============================================

const API_BASE_URL = 'http://localhost:3000/api';

// 生成唯一标识符
export function generateUniqueId(): string {
  return `test_${Date.now()}_${Math.random().toString(16).substr(2, 8)}`;
}

// 创建测试用户
export async function createTestUser(role: string = 'DEVELOPER', token?: string): Promise<{ id: string; username: string; password: string; email: string }> {
  const username = `test_${generateUniqueId()}`;
  const password = 'test123456';
  const email = `${username}@test.com`;
  
  if (!token) {
    // 使用默认测试用户登录获取token
    const loginResponse = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ username: TEST_USER_EMAIL, password: TEST_PASSWORD })
    });
    
    const loginData = await loginResponse.json();
    token = loginData.access_token;
  }
  
  // 调用 API 创建用户
  const response = await fetch(`${API_BASE_URL}/users`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ username, password, role, email })
  });
  
  const user = await response.json();
  return { id: user.id, username, password, email };
}

// 删除测试用户
export async function deleteTestUser(userId: string, token?: string): Promise<void> {
  if (!token) {
    // 使用默认测试用户登录获取token
    const loginResponse = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ username: TEST_USER_EMAIL, password: TEST_PASSWORD })
    });
    
    const loginData = await loginResponse.json();
    token = loginData.access_token;
  }
  
  await fetch(`${API_BASE_URL}/users/${userId}`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
}

// 管理测试用户生命周期
export async function withTestUser<T>(role: string, callback: (user: { id: string; username: string; password: string; email: string }, token: string) => Promise<T>, token?: string): Promise<T> {
  if (!token) {
    // 使用默认测试用户登录获取token
    const loginResponse = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({ username: TEST_USER_EMAIL, password: TEST_PASSWORD })
    });
    
    const loginData = await loginResponse.json();
    token = loginData.access_token;
  }
  
  const user = await createTestUser(role, token);
  
  try {
    return await callback(user, token!);
  } finally {
    await deleteTestUser(user.id, token);
  }
}

// 使用事务执行测试操作
export async function withTransaction<T>(callback: (prisma: PrismaClient) => Promise<T>): Promise<T> {
  const prisma = new PrismaClient();
  
  try {
    return await prisma.$transaction(callback);
  } finally {
    await prisma.$disconnect();
  }
}

// 创建测试项目
export async function createTestProject(name: string, description: string, token: string): Promise<string> {
  const response = await fetch(`${API_BASE_URL}/projects`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    },
    body: JSON.stringify({ name, description })
  });
  
  const project = await response.json();
  return project.id;
}

// 删除测试项目
export async function deleteTestProject(projectId: string, token: string): Promise<void> {
  await fetch(`${API_BASE_URL}/projects/${projectId}`, {
    method: 'DELETE',
    headers: {
      'Authorization': `Bearer ${token}`
    }
  });
}

// 管理测试项目生命周期
export async function withTestProject<T>(name: string, description: string, token: string, callback: (projectId: string) => Promise<T>): Promise<T> {
  const projectId = await createTestProject(name, description, token);
  
  try {
    return await callback(projectId);
  } finally {
    await deleteTestProject(projectId, token);
  }
}

// ============================================
// P2: 自包含环境准备函数（与common.sh对齐）
// ============================================

/**
 * 确保测试项目存在（幂等）
 * 先查询是否存在，不存在则创建
 */
export async function ensureTestProject(token: string): Promise<string> {
  const resp = await fetch(`${API_BASE_URL}/projects`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await resp.json();
  if (data.data?.length > 0) {
    return String(data.data[0].id);
  }

  const testId = generateUniqueId();
  const createResp = await fetch(`${API_BASE_URL}/projects`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: `E2E-Test-Project-${testId}`,
      description: 'Auto-created by test',
    }),
  });

  if (createResp.ok) {
    const createData = await createResp.json();
    return String(createData.id);
  }

  // 并发冲突时重新查询
  const recheck = await fetch(`${API_BASE_URL}/projects`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const recheckData = await recheck.json();
  if (recheckData.data?.length > 0) {
    return String(recheckData.data[0].id);
  }

  throw new Error(`创建项目失败: ${createResp.status}`);
}

/**
 * 确保测试分支存在（幂等）
 * hione_main + hione_dev + hmcc + 2个COMMERCIAL
 */
export async function ensureTestBranches(token: string): Promise<void> {
  const resp = await fetch(`${API_BASE_URL}/branches?pageSize=100`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await resp.json();
  const branches = data.data || [];

  const ensureBranch = async (name: string, branchName: string, type: string, description: string, pmOwnerIds?: string[]) => {
    if (branches.some((b: any) => b.name === name || b.type === type)) return;
    const body: any = { name, branchName, type, description };
    if (pmOwnerIds) body.pmOwnerIds = pmOwnerIds;
    const createResp = await fetch(`${API_BASE_URL}/branches`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    if (!createResp.ok && createResp.status !== 409 && createResp.status !== 400) {
      const errData = await createResp.json().catch(() => ({}));
      throw new Error(`创建分支 ${name} 失败: ${JSON.stringify(errData)}`);
    }
  };

  if (!branches.some((b: any) => b.type === 'HIONE_MAIN')) {
    await ensureBranch('hione_main', 'master', 'HIONE_MAIN', 'HIONE主线分支', ['branchowner@example.com']);
  }
  if (!branches.some((b: any) => b.type === 'HIONE_DEV')) {
    await ensureBranch('hione_dev', 'develop', 'HIONE_DEV', 'HIONE开发分支');
  }
  if (!branches.some((b: any) => b.name === 'hmcc')) {
    await ensureBranch('hmcc', 'hmcc', 'INTERNAL', 'HMCC分支');
  }

  const commercialCount = branches.filter((b: any) => b.type === 'COMMERCIAL').length;
  const needed = 2 - commercialCount;
  for (let i = 1; i <= needed; i++) {
    const idx = commercialCount + i;
    await ensureBranch(`e2e_commercial_${idx}`, `release/v${idx}`, 'COMMERCIAL', `E2E测试商分分支${idx}`, ['branchowner@example.com']);
  }
}

/**
 * 确保测试XM团队存在（幂等）
 */
export async function ensureTestXmTeam(token: string): Promise<number> {
  const resp = await fetch(`${API_BASE_URL}/xmteams?pageSize=10`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await resp.json();
  if (data.data?.length > 0) {
    return data.data[0].id;
  }

  const createResp = await fetch(`${API_BASE_URL}/xmteams`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: 'E2E-Test-Team',
      description: 'Auto-created by test',
    }),
  });

  if (createResp.ok) {
    const createData = await createResp.json();
    return createData.id || createData.data?.id;
  }

  const recheck = await fetch(`${API_BASE_URL}/xmteams?pageSize=10`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const recheckData = await recheck.json();
  if (recheckData.data?.length > 0) {
    return recheckData.data[0].id;
  }

  throw new Error(`创建XM团队失败: ${createResp.status}`);
}

/**
 * 确保测试责任组存在（幂等）
 */
export async function ensureTestGroup(
  token: string,
  groupName?: string,
  plEmail?: string,
  seEmail?: string,
  localChiefSeEmail?: string,
): Promise<string> {
  const resp = await fetch(`${API_BASE_URL}/groups?pageSize=10`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const data = await resp.json();
  if (data.data?.length > 0) {
    return String(data.data[0].id);
  }

  const xmteamId = await ensureTestXmTeam(token);
  const createResp = await fetch(`${API_BASE_URL}/groups`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      name: groupName || 'E2E-Test-Group',
      plId: plEmail || 'testuser@example.com',
      seId: seEmail || 'developer@example.com',
      localChiefSeId: localChiefSeEmail || 'localchiefse@example.com',
      xmteamId,
      memberIds: [
        plEmail || 'testuser@example.com',
        seEmail || 'developer@example.com',
        localChiefSeEmail || 'localchiefse@example.com',
      ],
      description: 'Auto-created by test',
    }),
  });

  if (createResp.ok) {
    const createData = await createResp.json();
    return String(createData.id);
  }

  const recheck = await fetch(`${API_BASE_URL}/groups?pageSize=10`, {
    headers: { Authorization: `Bearer ${token}` },
  });
  const recheckData = await recheck.json();
  if (recheckData.data?.length > 0) {
    return String(recheckData.data[0].id);
  }

  throw new Error(`创建责任组失败: ${createResp.status}`);
}

/**
 * 创建测试MR（通过API）
 */
export async function createTestMR(
  token: string,
  projectId: string,
  description?: string,
  mrUrl?: string,
): Promise<string> {
  const tomorrow = new Date();
  tomorrow.setDate(tomorrow.getDate() + 1);
  const nextWeek = new Date();
  nextWeek.setDate(nextWeek.getDate() + 7);

  const body: any = {
    projectId,
    arOrDtsNumbers: [`E2E-${generateUniqueId()}`],
    description: description || `Test MR ${generateUniqueId()}`,
    mrUrl: mrUrl || `https://kirin-ci.hisi.huawei.com/#/report/report?change_id=${generateUniqueId()}`,
    selfTestResult: '自测通过',
    impactFactors: ['COMPATIBILITY'],
    mrTypes: ['BUGFIX'],
    plannedCommercialReviewDate: `${tomorrow.toISOString().split('T')[0]}T00:00:00.000Z`,
    plannedMainReviewDate: `${nextWeek.toISOString().split('T')[0]}T00:00:00.000Z`,
  };

  const resp = await fetch(`${API_BASE_URL}/mr`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });
  const data = await resp.json();
  const mrId = String(data.id || data.data?.id);
  if (!mrId || mrId === 'undefined') {
    throw new Error(`创建MR失败: ${JSON.stringify(data)}`);
  }
  return mrId;
}

/**
 * 删除测试MR（安全清理，尽力而为）
 */
export async function deleteTestMR(mrId: string, token: string): Promise<void> {
  if (!mrId) return;
  try {
    await fetch(`${API_BASE_URL}/mr/${mrId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch (e) {
    // 清理失败不影响测试结果
  }
}

/**
 * 管理测试MR生命周期（自动创建+清理）
 */
export async function withTestMR<T>(
  token: string,
  projectId: string,
  callback: (mrId: string) => Promise<T>,
): Promise<T> {
  const mrId = await createTestMR(token, projectId);
  try {
    return await callback(mrId);
  } finally {
    await deleteTestMR(mrId, token);
  }
}

/**
 * 确保测试用户存在并返回Token（与common.sh的ensure_user_and_login对齐）
 */
export async function ensureUserAndLogin(
  email: string,
  password: string,
  username: string,
  role: string,
): Promise<string> {
  // 先尝试登录
  try {
    const loginResp = await fetch(`${API_BASE_URL}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: email, password }),
    });
    const loginData = await loginResp.json();
    if (loginData.access_token) return loginData.access_token;
  } catch {}

  // 登录失败，尝试注册
  try {
    await fetch(`${API_BASE_URL}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, email, password, role }),
    });
  } catch {}

  // 注册后再登录
  const loginResp = await fetch(`${API_BASE_URL}/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ username: email, password }),
  });
  const loginData = await loginResp.json();
  return loginData.access_token;
}
