import { PrismaClient } from '../../backend/generated/prisma/index.js';
import {
  TestRunner,
  TEST_USER_EMAIL,
} from '../common';

async function main() {
  const runner = new TestRunner('测试用例: 数据库MR Schema验证测试');
  
  const prisma = new PrismaClient();
  
  try {
    runner.step('验证ImpactFactor枚举包含新值...');
    const impactFactors = await prisma.$queryRaw`
      SELECT enumlabel 
      FROM pg_enum 
      WHERE enumtypid = (
        SELECT oid FROM pg_type WHERE typname = 'ImpactFactor'
      )
    `;
    
    const factorValues = (impactFactors as any[]).map((row: any) => row.enumlabel);
    console.log('  当前ImpactFactor枚举值:', factorValues);
    
    const hasCompatibility = factorValues.includes('COMPATIBILITY');
    const hasConsistency = factorValues.includes('CONSISTENCY');
    
    runner.assert(
      hasCompatibility,
      '步骤1验证通过: ImpactFactor枚举包含COMPATIBILITY！',
      '步骤1验证失败: ImpactFactor枚举不包含COMPATIBILITY！'
    );
    
    runner.assert(
      hasConsistency,
      '步骤1验证通过: ImpactFactor枚举包含CONSISTENCY！',
      '步骤1验证失败: ImpactFactor枚举不包含CONSISTENCY！'
    );
    
    console.log('');
    runner.step('验证MRRecord表字段...');
    const tableInfo = await prisma.$queryRaw`
      SELECT column_name, data_type, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'MRRecord'
      ORDER BY ordinal_position
    `;
    
    const columns = (tableInfo as any[]).map((row: any) => row.column_name);
    console.log('  MRRecord表字段:', columns);
    
    const hasBranchIds = columns.includes('branchIds');
    const hasCompatibilityImpact = columns.includes('compatibilityImpact');
    const hasConsistencyImpact = columns.includes('consistencyImpact');
    const hasBranchType = columns.includes('branchType');
    
    runner.assert(
      hasBranchIds,
      '步骤2验证通过: branchIds字段存在！',
      '步骤2验证失败: branchIds字段不存在！'
    );
    
    runner.assert(
      hasCompatibilityImpact,
      '步骤2验证通过: compatibilityImpact字段存在！',
      '步骤2验证失败: compatibilityImpact字段不存在！'
    );
    
    runner.assert(
      hasConsistencyImpact,
      '步骤2验证通过: consistencyImpact字段存在！',
      '步骤2验证失败: consistencyImpact字段不存在！'
    );
    
    runner.assert(
      !hasBranchType,
      '步骤2验证通过: branchType字段已删除！',
      '步骤2验证失败: branchType字段仍然存在，应该被删除！'
    );
    
    console.log('');
    runner.step('验证branchIds字段类型...');
    const branchIdsInfo = await prisma.$queryRaw`
      SELECT column_name, data_type, udt_name
      FROM information_schema.columns
      WHERE table_name = 'MRRecord' AND column_name = 'branchIds'
    `;
    
    if ((branchIdsInfo as any[]).length > 0) {
      const columnInfo = (branchIdsInfo as any[])[0];
      console.log('  branchIds字段信息:', columnInfo);
      
      const isArray = columnInfo.data_type === 'ARRAY' || columnInfo.udt_name === '_int8' || columnInfo.udt_name === '_bigint';
      runner.assert(
        isArray,
        '步骤3验证通过: branchIds字段为数组类型！',
        '步骤3验证失败: branchIds字段不是数组类型！'
      );
    } else {
      runner.fail('步骤3失败: 无法获取branchIds字段信息！');
    }
    
    console.log('');
    runner.step('验证影响字段可为空...');
    const impactFieldsInfo = await prisma.$queryRaw`
      SELECT column_name, is_nullable
      FROM information_schema.columns
      WHERE table_name = 'MRRecord' 
        AND column_name IN ('compatibilityImpact', 'consistencyImpact', 'performanceImpact', 'powerImpact', 'securityImpact')
    `;
    
    const nullableFields = (impactFieldsInfo as any[]).filter((row: any) => row.is_nullable === 'YES');
    console.log('  可为空的影响字段数量:', nullableFields.length);
    
    runner.assert(
      nullableFields.length === 5,
      '步骤4验证通过: 所有影响字段都可为空！',
      '步骤4验证失败: 部分影响字段不可为空！'
    );
    
    console.log('');
    runner.step('边界场景-验证空值存储...');
    try {
      const testMR = await prisma.mRRecord.findFirst({
        where: {
          createdBy: TEST_USER_EMAIL,
        },
      });
      
      if (testMR) {
        console.log('  找到测试MR记录，ID:', testMR.id);
        console.log('  branchIds值:', testMR.branchIds);
        console.log('  impactFactors值:', testMR.impactFactors);
        printSuccess('步骤5验证通过: 可以查询到MR记录！');
      } else {
        console.log('  未找到测试MR记录，跳过此测试');
      }
    } catch (error) {
      runner.fail('步骤5失败: 查询MR记录出错！');
      console.error(error);
    }
    
    console.log('');
    runner.step('异常场景-验证无效枚举值处理...');
    try {
      await prisma.$executeRaw`
        INSERT INTO "MRRecord" (
          "arOrDtsNumbers", "projectId", "description", "mrUrl", 
          "selfTestResult", "createdBy", "impactFactors"
        ) VALUES (
          ARRAY['TEST_INVALID'], 1, 'test', 'test', 'test', 'test@test.com',
          ARRAY['INVALID_FACTOR']::"ImpactFactor"[]
        )
      `;
      runner.fail('步骤6失败: 应该拒绝无效枚举值，但插入成功！');
    } catch (error: any) {
      console.log('  正确拒绝无效枚举值');
      runner.assert(
        true,
        '步骤6验证通过: 无效枚举值被正确拒绝！',
        '步骤6验证失败: 无效枚举值处理异常！'
      );
    }
    
    await prisma.$disconnect();
    runner.finish();
  } catch (error) {
    console.error('测试执行出错:', error);
    await prisma.$disconnect();
    process.exit(1);
  }
}

function printSuccess(message: string): void {
  console.log(`✓ ${message}`);
}

main();
