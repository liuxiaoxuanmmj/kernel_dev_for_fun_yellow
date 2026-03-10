import { PrismaClient } from '../../backend/generated/prisma/index.js';
import bcrypt = require('../../backend/node_modules/bcryptjs');
import {
  TestRunner,
  TEST_USER_EMAIL,
  TEST_PASSWORD
} from '../common';

async function main() {
  const runner = new TestRunner('测试用例: 数据库用户验证测试');
  
  const prisma = new PrismaClient();
  
  try {
    runner.step('查询测试用户...');
    // User主键已改为email，使用email查询
    const testUser = await prisma.user.findUnique({
      where: { email: TEST_USER_EMAIL },
    });
    
    if (!testUser) {
      runner.fail('步骤1失败: 测试用户不存在！');
      runner.finish();
      await prisma.$disconnect();
      process.exit(1);
    }
    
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
