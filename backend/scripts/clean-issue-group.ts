#!/usr/bin/env node
/**
 * 清理IssueGroup表及其关联关系的脚本
 *
 * 使用方法:
 *   npx ts-node scripts/clean-issue-group.ts
 *   或
 *   npm run clean-issue-group
 *
 * 功能说明:
 *   1. 删除IssueGroup表中所有记录
 *   2. 将Issue表中所有family字段设为null
 *
 * 注意事项:
 *   - 此操作不可逆，请谨慎使用
 *   - 建议在清理前备份数据库
 */

import { PrismaService } from '../src/prisma/prisma.service';

const prisma = new PrismaService();

async function main() {
  console.log('========================================');
  console.log('清理IssueGroup表及其关联关系');
  console.log('========================================\n');

  try {
    // 统计当前数据
    const issueGroupCount = await prisma.issueGroup.count();
    const issueWithFamilyCount = await prisma.issue.count({
      where: { family: { not: null } }
    });

    console.log('当前数据统计:');
    console.log(`  - IssueGroup表记录数: ${issueGroupCount}`);
    console.log(`  - Issue表中有family的记录数: ${issueWithFamilyCount}`);
    console.log('');

    if (issueGroupCount === 0 && issueWithFamilyCount === 0) {
      console.log('没有需要清理的数据，退出。');
      return;
    }

    console.log('开始清理...\n');

    // Step 1: 清空Issue表的family字段
    console.log('Step 1: 清空Issue表的family字段...');
    const updateResult = await prisma.issue.updateMany({
      where: { family: { not: null } },
      data: { family: null }
    });
    console.log(`  ✓ 已清空 ${updateResult.count} 条Issue记录的family字段\n`);

    // Step 2: 删除IssueGroup表所有记录
    console.log('Step 2: 删除IssueGroup表所有记录...');
    const deleteResult = await prisma.issueGroup.deleteMany({});
    console.log(`  ✓ 已删除 ${deleteResult.count} 条IssueGroup记录\n`);

    // Step 3: 重置自增序列
    if (deleteResult.count > 0) {
      console.log('Step 3: 重置IssueGroup表的自增ID序列...');
      await prisma.$executeRaw`ALTER SEQUENCE issue_group_id_seq RESTART WITH 1;`;
      console.log('  ✓ 已将自增ID重置为从1开始\n');
    }

    // 验证清理结果
    const remainingIssueGroup = await prisma.issueGroup.count();
    const remainingIssueWithFamily = await prisma.issue.count({
      where: { family: { not: null } }
    });

    console.log('清理完成!');
    console.log('----------------------------------------');
    console.log('清理后数据统计:');
    console.log(`  - IssueGroup表记录数: ${remainingIssueGroup}`);
    console.log(`  - Issue表中有family的记录数: ${remainingIssueWithFamily}`);
    console.log('========================================');

  } catch (error) {
    console.error('清理失败:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main()
  .then(() => {
    console.log('\n脚本执行完成。');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n脚本执行失败:', error);
    process.exit(1);
  });
