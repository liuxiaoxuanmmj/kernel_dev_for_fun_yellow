import { PrismaClient } from '../../backend/generated/prisma/index.js';
import bcrypt = require('../../node_modules/bcryptjs');
import {
  TestRunner,
  TEST_USER_EMAIL,
  TEST_PASSWORD,
  TEST_USERNAME,
  TEST_ROLE
} from '../common';

async function main() {
  const runner = new TestRunner('测试用例: 数据库用户验证测试');
  
  const prisma = new PrismaClient();
  
  try {
    runner.step('创建测试用户...');
    const hashedPassword = await bcrypt.hash(TEST_PASSWORD, 10);
    
    const testUser = await prisma.user.upsert({
      where: { email: TEST_USER_EMAIL },
      update: {},
      create: {
        id: Date.now().toString(),
        username: TEST_USERNAME,
        email: TEST_USER_EMAIL,
        password: hashedPassword,
        role: TEST_ROLE,
      },
    });
    
    runner.assert(
      !!testUser,
      '步骤1通过: 测试用户创建成功！',
      '步骤1失败: 测试用户创建失败！'
    );
    
    console.log('  ID:', testUser.id);
    console.log('  用户名:', testUser.username);
    console.log('  邮箱:', testUser.email);
    console.log('  角色:', testUser.role);
    console.log('  密码哈希:', testUser.password.substring(0, 50) + '...');
    
    console.log('');
    runner.step('验证密码...');
    const isValid = await bcrypt.compare(TEST_PASSWORD, testUser.password);
    
    runner.assert(
      isValid,
      '步骤2通过: 密码验证正确！',
      '步骤2失败: 密码验证错误！'
    );
    
    await prisma.$disconnect();
    runner.finish();
  } catch (error) {
    console.error('测试执行出错:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

main();
