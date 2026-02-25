import { PrismaClient } from '../backend/generated/prisma';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('=========================================');
  console.log('测试用例 03: 数据库用户验证测试');
  console.log('=========================================');
  console.log('');
  
  console.log('测试步骤 1: 查询测试用户...');
  const testUser = await prisma.user.findUnique({
    where: { id: 'TEST001' },
  });
  
  if (!testUser) {
    console.log('✗ 步骤1失败: 测试用户不存在！');
    console.log('');
    console.log('=========================================');
    console.log('测试用例 03: 失败 ✗');
    console.log('=========================================');
    process.exit(1);
  }
  
  console.log('✓ 步骤1通过: 找到测试用户！');
  console.log('  ID:', testUser.id);
  console.log('  用户名:', testUser.username);
  console.log('  邮箱:', testUser.email);
  console.log('  角色:', testUser.role);
  console.log('  密码哈希:', testUser.password.substring(0, 50) + '...');
  
  console.log('');
  console.log('测试步骤 2: 验证密码...');
  const isValid = await bcrypt.compare('test123456', testUser.password);
  
  if (isValid) {
    console.log('✓ 步骤2通过: 密码验证正确！');
  } else {
    console.log('✗ 步骤2失败: 密码验证错误！');
    console.log('');
    console.log('=========================================');
    console.log('测试用例 03: 失败 ✗');
    console.log('=========================================');
    process.exit(1);
  }
  
  await prisma.$disconnect();
  
  console.log('');
  console.log('=========================================');
  console.log('测试用例 03: 全部通过 ✓');
  console.log('=========================================');
  process.exit(0);
}

main().catch((error) => {
  console.error('测试执行出错:', error);
  process.exit(1);
});
