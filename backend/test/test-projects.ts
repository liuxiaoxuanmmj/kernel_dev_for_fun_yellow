import { PrismaClient } from './generated/prisma';

const prisma = new PrismaClient();

async function main() {
  console.log('查询项目数据...');
  
  try {
    const projects = await prisma.project.findMany();
    console.log('✓ 查询成功！');
    console.log(`找到 ${projects.length} 个项目`);
    
    projects.forEach((project, index) => {
      console.log(`  ${index + 1}. ${project.name} (ID: ${project.id})`);
    });
  } catch (error) {
    console.error('❌ 查询失败！');
    console.error(error);
  }
  
  await prisma.$disconnect();
}

main().catch(console.error);
