const { PrismaClient } = require('../generated/prisma');

const prisma = new PrismaClient();

async function seedBranches() {
  try {
    // 初始化默认分支
    const branches = [
      { name: 'HIONE_MAIN', type: 'HIONE', status: 'ACTIVE' },
      { name: 'COMMERCIAL_0903', type: 'COMMERCIAL', status: 'ACTIVE' },
      { name: 'COMMERCIAL_0510', type: 'COMMERCIAL', status: 'ACTIVE' },
      { name: 'COMMERCIAL_1214', type: 'COMMERCIAL', status: 'ACTIVE' },
      { name: 'COMMERCIAL_0830', type: 'COMMERCIAL', status: 'ACTIVE' },
      { name: 'HIONE_DEV', type: 'HIONE', status: 'ACTIVE' }
    ];

    console.log('开始初始化分支数据...');
    
    // 检查是否已存在分支数据
    const existingBranches = await prisma.reviewBranch.findMany();
    if (existingBranches.length > 0) {
      console.log('分支数据已存在，跳过初始化');
      return;
    }

    // 创建分支
    await prisma.reviewBranch.createMany({
      data: branches
    });

    console.log('分支数据初始化完成！');
    console.log('已创建的分支：', branches.map(b => b.name).join(', '));
  } catch (error) {
    console.error('初始化分支数据时出错：', error);
  } finally {
    await prisma.$disconnect();
  }
}

seedBranches();
