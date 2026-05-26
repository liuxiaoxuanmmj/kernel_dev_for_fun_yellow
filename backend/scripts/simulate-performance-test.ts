import { PrismaClient, TestResultType, ModuleType, TaskStatusEnum, TaskSource, DeviceStatus, Role } from '../generated/prisma/index.js';

const prisma = new PrismaClient();

async function main() {
  console.log('=== 开始模拟性能测试数据 ===\n');

  // 1. 创建或获取设备
  console.log('步骤1: 创建或获取测试设备');
  let device = await prisma.device.findUnique({
    where: { sn: 'PERF_TEST_001' }
  });

  if (!device) {
    device = await prisma.device.create({
      data: {
        sn: 'PERF_TEST_001',
        executor: '192.168.1.102',
        status: DeviceStatus.NORMAL,
        assetCode: 'PERF_TEST_001',
        deviceName: '性能测试设备',
        deviceModel: 'Model-C',
        cpu: '8核',
        ram: '16GB',
        rom: '256GB',
        batteryLevel: 100,
      }
    });
    console.log('✅ 创建新设备:', device.sn);
  } else {
    console.log('✅ 使用已存在设备:', device.sn);
  }

  // 2. 创建测试用例 - 性能测试
  console.log('\n步骤2: 创建测试用例');
  const testCases = [
    {
      name: '微观性能-HMBenchmark测试',
      suiteName: 'micro-performance',
      description: 'HMBenchmark性能基准测试',
      testType: 'MICRO_PERF_HMBENCHMARK' as any,
    },
    {
      name: '微观性能-FIO测试',
      suiteName: 'micro-performance',
      description: 'FIO性能测试',
      testType: 'MICRO_PERF_FIO' as any,
    },
    {
      name: '微观性能-lmbench测试',
      suiteName: 'micro-performance',
      description: 'lmbench性能测试',
      testType: 'MICRO_PERF_LMBENCH' as any,
    },
    {
      name: '整机性能-静态性能模型',
      suiteName: 'system-performance',
      description: '静态性能模型测试',
      testType: 'SYSTEM_PERF_STATIC' as any,
    },
  ];

  const createdTestCases: any[] = [];
  for (const tc of testCases) {
    let testCase = await prisma.testCase.findFirst({
      where: { name: tc.name, suiteName: tc.suiteName }
    });

    if (!testCase) {
      testCase = await prisma.testCase.create({
        data: {
          name: tc.name,
          suiteName: tc.suiteName,
          description: tc.description,
          testType: tc.testType,
          auto: true,
        }
      });
      console.log('✅ 创建测试用例:', tc.name);
    } else {
      console.log('✅ 使用已存在测试用例:', tc.name);
    }
    createdTestCases.push(testCase);
  }

  // 3. 创建或获取用户
  console.log('\n步骤3: 创建或获取用户');
  let user = await prisma.user.findUnique({
    where: { email: 'test@example.com' }
  });

  if (!user) {
    user = await prisma.user.create({
      data: {
        id: 'test@example.com',
        email: 'test@example.com',
        username: 'testuser',
        displayName: '测试用户',
        role: Role.TESTER,
      }
    });
    console.log('✅ 创建新用户:', user.email);
  } else {
    console.log('✅ 使用已存在用户:', user.email);
  }

  // 4. 创建任务状态
  console.log('\n步骤4: 创建任务状态');
  const taskId = `performance_test_${Date.now()}`;

  // 初始化testServices
  const testServices = {
    'MICRO_PERF_HMBENCHMARK': {
      status: 'EXECUTING',
      passed: 0,
      failed: 0,
      total: 1,
      level1: '性能测试',
      level2: 'MICRO_PERF_HMBENCHMARK'
    },
    'MICRO_PERF_FIO': {
      status: 'EXECUTING',
      passed: 0,
      failed: 0,
      total: 1,
      level1: '性能测试',
      level2: 'MICRO_PERF_FIO'
    },
    'MICRO_PERF_LMBENCH': {
      status: 'EXECUTING',
      passed: 0,
      failed: 0,
      total: 1,
      level1: '性能测试',
      level2: 'MICRO_PERF_LMBENCH'
    },
    'SYSTEM_PERF_STATIC': {
      status: 'EXECUTING',
      passed: 0,
      failed: 0,
      total: 1,
      level1: '性能测试',
      level2: 'SYSTEM_PERF_STATIC'
    }
  };

  const taskStatus = await prisma.taskStatus.create({
    data: {
      taskId: taskId,
      taskName: '性能基准测试',
      status: TaskStatusEnum.RUNNING,
      testType: 'MICRO_PERF_HMBENCHMARK' as any,
      taskSource: TaskSource.PERSONAL,
      testServices: testServices,
      deviceIdArray: [device.id],
      createdBy: 'test@example.com',
      creatorId: 'test@example.com',
      creatorName: '测试用户',
      forwarder: {
        deviceSn: device.sn,
        deviceId: device.id.toString(),
        deviceIp: device.executor,
        deviceName: device.deviceName,
        deviceModel: device.deviceModel,
        ohosVersion: device.ohosVersion,
        internalVersion: device.internalVersion,
        batteryLevel: device.batteryLevel,
        deviceStatus: device.status,
      },
    }
  });
  console.log('✅ 创建任务状态:', taskId);
  console.log('   任务ID:', taskStatus.id);

  // 5. 模拟测试执行并创建性能测试结果
  console.log('\n步骤5: 模拟测试执行并创建性能测试结果');
  const testResults: any[] = [];
  const now = new Date();

  for (let i = 0; i < createdTestCases.length; i++) {
    const testCase = createdTestCases[i];
    const startTime = new Date(now.getTime() + i * 60000);
    const testTime = Math.floor(Math.random() * 300) + 60;

    // 性能测试结果：90%通过
    const isPassed = Math.random() > 0.1;
    const result = isPassed ? TestResultType.PASS : TestResultType.FAIL;

    // 生成性能数值
    const performanceValue = Math.floor(Math.random() * 1000) + 100;

    const testResult = await prisma.performanceTestResult.create({
      data: {
        id: BigInt(Date.now()) * BigInt(1000) + BigInt(i),
        task: taskStatus.id,
        version: 'v1.0.0',
        deviceType: device.deviceModel,
        sn: device.sn,
        testcaseId: testCase.id,
        testcase: testCase.name,
        result: result,
        value: performanceValue,
        unit: 'ms',
        module: ModuleType.BENCHMARK,
      }
    });

    testResults.push({ ...testResult, testTime });
    console.log(`✅ 创建性能测试结果 ${i + 1}/${createdTestCases.length}:`);
    console.log(`   用例: ${testCase.name}`);
    console.log(`   结果: ${result}`);
    console.log(`   性能值: ${performanceValue}ms`);
    console.log(`   耗时: ${testTime}秒`);
  }

  // 6. 更新任务状态和testServices
  console.log('\n步骤6: 更新任务状态和testServices');

  const updatedTestServices: any = {};
  for (const tc of testCases) {
    const tcResult = testResults.find(r => r.testcase === tc.name);
    updatedTestServices[tc.testType] = {
      status: 'FINISHED',
      passed: tcResult && tcResult.result === TestResultType.PASS ? 1 : 0,
      failed: tcResult && tcResult.result === TestResultType.FAIL ? 1 : 0,
      total: 1,
      level1: '性能测试',
      level2: tc.testType
    };
  }

  const passedCount = testResults.filter(r => r.result === TestResultType.PASS).length;
  const failedCount = testResults.filter(r => r.result === TestResultType.FAIL).length;

  // 计算总测试时长
  const totalTestTime = testResults.reduce((sum: number, r: any) => sum + (r.testTime || 0), 0);

  const updatedTaskStatus = await prisma.taskStatus.update({
    where: { id: taskStatus.id },
    data: {
      currentDuration: BigInt(totalTestTime),
      status: TaskStatusEnum.COMPLETED,
      testServices: updatedTestServices,
      completedAt: new Date(),
    }
  });

  console.log('✅ 更新任务状态完成');
  console.log(`   通过: ${passedCount}/${testCases.length}`);
  console.log(`   失败: ${failedCount}/${testCases.length}`);

  console.log('\n=== 性能测试数据创建完成 ===');
  console.log('任务ID:', taskId);
  console.log('设备SN:', device.sn);
  console.log('测试用例数:', testCases.length);
  console.log('通过数:', passedCount);
  console.log('失败数:', failedCount);
}

main()
  .catch((e) => {
    console.error('❌ 错误:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
