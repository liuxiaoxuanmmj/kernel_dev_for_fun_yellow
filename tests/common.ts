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
