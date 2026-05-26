import { PrismaClient, TestResultType, ModuleType, TaskStatusEnum, TaskSource, DeviceStatus, IssueType, Role } from '../generated/prisma/index.js';

const prisma = new PrismaClient();

async function main() {
  console.log('=== 开始模拟可靠性测试数据 ===\n');

  // 1. 创建或获取设备
  console.log('步骤1: 创建或获取测试设备');
  let device = await prisma.device.findUnique({
    where: { sn: 'REL_TEST_001' }
  });

  if (!device) {
    device = await prisma.device.create({
      data: {
        sn: 'REL_TEST_001',
        executor: '192.168.1.105',
        status: DeviceStatus.NORMAL,
        assetCode: 'REL_TEST_001',
        deviceName: '可靠性测试设备',
        deviceModel: 'Model-F',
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

  // 2. 创建测试用例 - 可靠性测试
  console.log('\n步骤2: 创建测试用例');
  const testCases = [
    {
      name: '鸿蒙通用可靠性测试',
      suiteName: 'reliability-general',
      description: '鸿蒙系统通用可靠性测试',
      testType: 'RHONGMENG_GENERAL' as any,
    },
    {
      name: '整机压测-MTBF',
      suiteName: 'reliability-mtbf',
      description: '平均故障间隔时间测试',
      testType: 'SYSTEM_STABILITY_MTBF' as any,
    },
    {
      name: '整机压测-开关机',
      suiteName: 'reliability-reboot',
      description: '开关机压力测试',
      testType: 'SYSTEM_STABILITY_REBOOT' as any,
    },
    {
      name: '整机压测-休眠唤醒',
      suiteName: 'reliability-sleep',
      description: '休眠唤醒压力测试',
      testType: 'SYSTEM_STABILITY_SLEEP_WAKE' as any,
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
  const taskId = `reliability_test_${Date.now()}`;

  // 初始化testServices
  const testServices = {
    'RHONGMENG_GENERAL': {
      status: 'EXECUTING',
      passed: 0,
      failed: 0,
      total: 1,
      level1: '可靠性测试',
      level2: 'RHONGMENG_GENERAL'
    },
    'SYSTEM_STABILITY_MTBF': {
      status: 'EXECUTING',
      passed: 0,
      failed: 0,
      total: 1,
      level1: '可靠性测试',
      level2: 'SYSTEM_STABILITY_MTBF'
    },
    'SYSTEM_STABILITY_REBOOT': {
      status: 'EXECUTING',
      passed: 0,
      failed: 0,
      total: 1,
      level1: '可靠性测试',
      level2: 'SYSTEM_STABILITY_REBOOT'
    },
    'SYSTEM_STABILITY_SLEEP_WAKE': {
      status: 'EXECUTING',
      passed: 0,
      failed: 0,
      total: 1,
      level1: '可靠性测试',
      level2: 'SYSTEM_STABILITY_SLEEP_WAKE'
    }
  };

  const taskStatus = await prisma.taskStatus.create({
    data: {
      taskId: taskId,
      taskName: '可靠性测试',
      status: TaskStatusEnum.RUNNING,
      testType: 'RHONGMENG_GENERAL' as any,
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

  // 5. 模拟测试执行并创建测试结果
  console.log('\n步骤5: 模拟测试执行并创建测试结果');
  const testResults: any[] = [];
  const now = new Date();

  for (let i = 0; i < createdTestCases.length; i++) {
    const testCase = createdTestCases[i];
    const startTime = new Date(now.getTime() + i * 60000);
    const testTime = Math.floor(Math.random() * 300) + 60;

    // 可靠性测试结果：85%通过
    const isPassed = Math.random() > 0.15;
    const result = isPassed ? TestResultType.PASS : TestResultType.FAIL;

    const testResult = await prisma.baseTestResult.create({
      data: {
        id: BigInt(Date.now()) * BigInt(1000) + BigInt(i),
        task: taskStatus.id,
        version: 'v1.0.0',
        deviceType: device.deviceModel,
        sn: device.sn,
        testcaseId: testCase.id,
        testsuite: testCase.suiteName,
        testcase: testCase.name,
        log: `http://log-server/logs/${taskId}/${testCase.name}.log`,
        startTime: startTime,
        testTime: testTime,
        poweroffTimes: 0,
        result: result,
        conclusion: isPassed ? '可靠性测试通过' : '发现可靠性问题',
        issueType: isPassed ? null : IssueType.VERSION,
        module: ModuleType.LONGSTRESS,
      }
    });

    testResults.push(testResult);
    console.log(`✅ 创建测试结果 ${i + 1}/${createdTestCases.length}:`);
    console.log(`   用例: ${testCase.name}`);
    console.log(`   结果: ${result}`);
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
      level1: '可靠性测试',
      level2: tc.testType
    };
  }

  const passedCount = testResults.filter(r => r.result === TestResultType.PASS).length;
  const failedCount = testResults.filter(r => r.result === TestResultType.FAIL).length;

  // 计算总测试时长
  const totalTestTime = testResults.reduce((sum, r) => sum + r.testTime, 0);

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

  console.log('\n=== 可靠性测试数据创建完成 ===');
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
