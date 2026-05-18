import { PrismaClient } from '../../backend/generated/prisma/index.js';
import {
  TestRunner,
  TEST_USER_EMAIL,
} from '../common';

async function main() {
  const runner = new TestRunner('测试用例: 数据库论文( Paper) Schema验证测试');

  const prisma = new PrismaClient();

  try {
    runner.step('验证paper表是否存在...');
    const paperTableExists = await prisma.$queryRaw`
      SELECT EXISTS (
        SELECT FROM information_schema.tables
        WHERE table_schema = 'public'
        AND table_name = 'paper'
      ) as exists
    `;

    const paperExists = (paperTableExists as any[])[0].exists;
    runner.assert(
      paperExists,
      '步骤1验证通过: paper表存在！',
      '步骤1验证失败: paper表不存在！'
    );

    runner.step('验证paper表字段...');
    const paperColumns = await prisma.$queryRaw`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'paper'
      ORDER BY ordinal_position
    `;

    const paperColumnNames = (paperColumns as any[]).map((row: any) => row.column_name);
    console.log('  paper表字段:', paperColumnNames);

    // 验证必要字段
    const requiredFields = [
      'id',
      'paper_name',
      'conference',
      'year',
      'paper_url',
      'remark',
      'created_by',
      'created_at',
      'updated_at',
      'analyst',
      'ai_analysis_url',
      'abstract'
    ];

    for (const field of requiredFields) {
      runner.assert(
        paperColumnNames.includes(field),
        `步骤2验证通过: paper表包含${field}字段！`,
        `步骤2验证失败: paper表不包含${field}字段！`
      );
    }

    runner.step('验证papertag表是否存在...');
    const tagTableExists = await prisma.$queryRaw`
      SELECT EXISTS (
        SELECT FROM information_schema.tables
        WHERE table_schema = 'public'
        AND table_name = 'papertag'
      ) as exists
    `;

    const tagTableExistsResult = (tagTableExists as any[])[0].exists;
    runner.assert(
      tagTableExistsResult,
      '步骤3验证通过: papertag表存在！',
      '步骤3验证失败: papertag表不存在！'
    );

    runner.step('验证papertag表字段...');
    const tagColumns = await prisma.$queryRaw`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'papertag'
      ORDER BY ordinal_position
    `;

    const tagColumnNames = (tagColumns as any[]).map((row: any) => row.column_name);
    console.log('  papertag表字段:', tagColumnNames);

    // 验证标签表必要字段
    const tagRequiredFields = ['id', 'name', 'color', 'created_at', 'updated_at'];

    for (const field of tagRequiredFields) {
      runner.assert(
        tagColumnNames.includes(field),
        `步骤4验证通过: papertag表包含${field}字段！`,
        `步骤4验证失败: papertag表不包含${field}字段！`
      );
    }

    runner.step('验证paper_to_tag表是否存在...');
    const paperTagTableExists = await prisma.$queryRaw`
      SELECT EXISTS (
        SELECT FROM information_schema.tables
        WHERE table_schema = 'public'
        AND table_name = 'paper_to_tag'
      ) as exists
    `;

    const paperTagTableExistsResult = (paperTagTableExists as any[])[0].exists;
    runner.assert(
      paperTagTableExistsResult,
      '步骤5验证通过: paper_to_tag表存在！',
      '步骤5验证失败: paper_to_tag表不存在！'
    );

    runner.step('验证paper_to_tag表字段...');
    const paperTagColumns = await prisma.$queryRaw`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'paper_to_tag'
      ORDER BY ordinal_position
    `;

    const paperTagColumnNames = (paperTagColumns as any[]).map((row: any) => row.column_name);
    console.log('  paper_to_tag表字段:', paperTagColumnNames);

    // 验证关联表必要字段
    const paperTagRequiredFields = ['paper_id', 'tag_id', 'created_at'];

    for (const field of paperTagRequiredFields) {
      runner.assert(
        paperTagColumnNames.includes(field),
        `步骤6验证通过: paper_to_tag表包含${field}字段！`,
        `步骤6验证失败: paper_to_tag表不包含${field}字段！`
      );
    }

    runner.step('验证paper_to_attachment表是否存在...');
    const attachmentTableExists = await prisma.$queryRaw`
      SELECT EXISTS (
        SELECT FROM information_schema.tables
        WHERE table_schema = 'public'
        AND table_name = 'paper_to_attachment'
      ) as exists
    `;

    const attachmentTableExistsResult = (attachmentTableExists as any[])[0].exists;
    runner.assert(
      attachmentTableExistsResult,
      '步骤7验证通过: paper_to_attachment表存在！',
      '步骤7验证失败: paper_to_attachment表不存在！'
    );

    runner.step('验证paper_to_attachment表字段...');
    const attachmentColumns = await prisma.$queryRaw`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_schema = 'public'
      AND table_name = 'paper_to_attachment'
      ORDER BY ordinal_position
    `;

    const attachmentColumnNames = (attachmentColumns as any[]).map((row: any) => row.column_name);
    console.log('  paper_to_attachment表字段:', attachmentColumnNames);

    // 验证附件表必要字段
    const attachmentRequiredFields = ['id', 'paper_id', 'attachment_path', 'attachment_name', 'created_at'];

    for (const field of attachmentRequiredFields) {
      runner.assert(
        attachmentColumnNames.includes(field),
        `步骤8验证通过: paper_to_attachment表包含${field}字段！`,
        `步骤8验证失败: paper_to_attachment表不包含${field}字段！`
      );
    }

    runner.step('验证papertag表的name字段唯一性...');
    const tagNameUniqueIndex = await prisma.$queryRaw`
      SELECT EXISTS (
        SELECT 1 FROM pg_indexes
        WHERE tablename = 'papertag'
        AND indexname = 'papertag_name_key'
      ) as exists
    `;

    const tagNameUniqueIndexExists = (tagNameUniqueIndex as any[])[0].exists;
    runner.assert(
      tagNameUniqueIndexExists,
      '步骤9验证通过: papertag表的name字段有唯一索引！',
      '步骤9验证失败: papertag表的name字段没有唯一索引！'
    );

    runner.step('验证外键关系...');
    // 验证paper_to_tag表的外键
    const paperToTagForeignKeys = await prisma.$queryRaw`
      SELECT
        tc.constraint_name,
        tc.table_name,
        kcu.column_name,
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name
      FROM information_schema.table_constraints AS tc
      JOIN information_schema.key_column_usage AS kcu
        ON tc.constraint_name = kcu.constraint_name
        AND tc.table_schema = kcu.table_schema
      JOIN information_schema.constraint_column_usage AS ccu
        ON ccu.constraint_name = tc.constraint_name
        AND ccu.table_schema = tc.table_schema
      WHERE tc.constraint_type = 'FOREIGN KEY'
        AND tc.table_name = 'paper_to_tag'
    `;

    const foreignKeyCount = (paperToTagForeignKeys as any[]).length;
    console.log('  paper_to_tag表外键数量:', foreignKeyCount);

    runner.assert(
      foreignKeyCount >= 2,
      '步骤10验证通过: paper_to_tag表有至少2个外键！',
      '步骤10验证失败: paper_to_tag表外键数量不足！'
    );

    runner.step('验证索引...');
    // 验证paper表的索引
    const paperIndexes = await prisma.$queryRaw`
      SELECT indexname
      FROM pg_indexes
      WHERE tablename = 'paper'
      AND schemaname = 'public'
    `;

    const paperIndexNames = (paperIndexes as any[]).map((row: any) => row.indexname);
    console.log('  paper表索引:', paperIndexNames);

    // 验证必要的索引存在
    const requiredIndexes = [
      'paper_paper_name_idx',
      'paper_conference_idx',
      'paper_year_idx',
      'paper_created_by_idx',
      'paper_created_at_idx'
    ];

    for (const index of requiredIndexes) {
      runner.assert(
        paperIndexNames.includes(index),
        `步骤11验证通过: paper表包含${index}索引！`,
        `步骤11验证失败: paper表不包含${index}索引！`
      );
    }

    runner.step('验证paper_to_tag表的复合主键...');
    const paperToTagPrimaryKey = await prisma.$queryRaw`
      SELECT COUNT(*) as constraint_count
      FROM information_schema.table_constraints
      WHERE table_name = 'paper_to_tag'
        AND constraint_type = 'PRIMARY KEY'
    `;

    const primaryKeyCount = (paperToTagPrimaryKey as any[])[0].constraint_count;
    console.log('  paper_to_tag表主键数量:', primaryKeyCount);

    runner.assert(
      Number(primaryKeyCount) === 1,
      '步骤12验证通过: paper_to_tag表有1个主键约束！',
      '步骤12验证失败: paper_to_tag表主键约束数量不正确！'
    );

    runner.finish();
  } catch (error) {
    console.error('测试执行失败:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();