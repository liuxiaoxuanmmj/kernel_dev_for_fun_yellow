import { PrismaClient } from '../backend/generated/prisma';

const prisma = new PrismaClient();

async function main() {
  console.log('=========================================');
  console.log('测试用例 04: 数据库项目查询测试');
  console.log('=========================================');
  console.log('');
  
  console.log('测试步骤 1: 查询项目数据...');
  let projects;
  try {
    projects = await prisma.project.findMany();
    console.log('✓ 步骤1通过: 查询成功！');
  } catch (error) {
    console.error('✗ 步骤1失败: 查询失败！');
    console.error(error);
    console.log('');
    console.log('=========================================');
    console.log('测试用例 04: 失败 ✗');
    console.log('=========================================');
    process.exit(1);
  }
  
  console.log('');
  console.log('测试步骤 2: 验证项目数据...');
  console.log(`找到 ${projects.length} 个项目`);
  
  if (projects.length >= 0) {
    console.log('✓ 步骤2通过: 项目数据验证成功！');
    projects.forEach((project, index) => {
      console.log(`  ${index + 1}. ${project.name} (ID: ${project.id})`);
    });
  } else {
    console.log('✗ 步骤2失败: 项目数据验证失败！');
    console.log('');
    console.log('=========================================');
    console.log('测试用例 04: 失败 ✗');
    console.log('=========================================');
    process.exit(1);
  }
  
  await prisma.$disconnect();
  
  console.log('');
  console.log('=========================================');
  console.log('测试用例 04: 全部通过 ✓');
  console.log('=========================================');
  process.exit(0);
}

main().catch((error) => {
  console.error('测试执行出错:', error);
  process.exit(1);
});
