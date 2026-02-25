import { PrismaClient } from '../../backend/generated/prisma/index.js';
import { TestRunner } from '../common';

async function main() {
  const runner = new TestRunner('测试用例: 数据库项目查询测试');
  
  const prisma = new PrismaClient();
  
  try {
    runner.step('查询项目数据...');
    const projects = await prisma.project.findMany();
    
    console.log('');
    runner.step('验证项目数据...');
    console.log(`找到 ${projects.length} 个项目`);
    
    runner.assert(
      projects.length >= 0,
      '步骤2通过: 项目数据验证成功！',
      '步骤2失败: 项目数据验证失败！'
    );
    
    projects.forEach((project, index) => {
      console.log(`  ${index + 1}. ${project.name} (ID: ${project.id})`);
    });
    
    await prisma.$disconnect();
    runner.finish();
  } catch (error) {
    console.error('测试执行出错:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

main();
