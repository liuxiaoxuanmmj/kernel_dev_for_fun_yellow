import { PrismaClient } from './generated/prisma';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  console.log('检查测试用户...');
  
  const testUser = await prisma.user.findUnique({
    where: { id: 'TEST001' },
  });
  
  if (!testUser) {
    console.log('❌ 测试用户不存在！');
    return;
  }
  
  console.log('✓ 找到测试用户：');
  console.log('  ID:', testUser.id);
  console.log('  用户名:', testUser.username);
  console.log('  邮箱:', testUser.email);
  console.log('  角色:', testUser.role);
  console.log('  密码哈希:', testUser.password.substring(0, 50) + '...');
  
  const isValid = await bcrypt.compare('test123456', testUser.password);
  console.log('  密码验证:', isValid ? '✓ 正确' : '❌ 错误');
  
  await prisma.$disconnect();
}

main().catch(console.error);
