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
