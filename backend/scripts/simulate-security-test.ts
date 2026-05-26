import { PrismaClient, TestResultType, ModuleType, TaskStatusEnum, TaskSource, DeviceStatus, IssueType, Role } from '../generated/prisma/index.js';

const prisma = new PrismaClient();

async function main() {
  console.log('=== 开始模拟安全性测试数据 ===\n');

  // 1. 创建或获取设备
  console.log('步骤1: 创建或获取测试设备');
  let device = await prisma.device.findUnique({
    where: { sn: 'SEC_TEST_001' }
  });

  if (!device) {
    device = await prisma.device.create({
      data: {
        sn: 'SEC_TEST_001',
        executor: '192.168.1.104',
        status: DeviceStatus.NORMAL,
        assetCode: 'SEC_TEST_001',
        deviceName: '安全性测试设备',
        deviceModel: 'Model-E',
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

  // 2. 创建测试用例 - 安全性测试
  console.log('\n步骤2: 创建测试用例');
  const testCases = [
    {
      name: 'Syzkaller-HM模糊测试',
      suiteName: 'security-fuzz',
      description: 'Syzkaller HM模糊测试',
      testType: 'SYZKALLER_HM_FUZZ_TEST' as any,
    },
    {
      name: 'Syzkaller-HM-Syzkaller',
      suiteName: 'security-syzkaller',
      description: 'Syzkaller测试',
      testType: 'SYZKALLER_HM_SYZKALLER' as any,
    },
    {
      name: 'dt-fuzz通用测试',
      suiteName: 'security-dtfuzz',
      description: 'dt-fuzz通用测试',
      testType: 'DT_FUZZ_GENERAL' as any,
    },
    {
      name: 'trinity通用测试',
      suiteName: 'security-trinity',
      description: 'trinity通用测试',
      testType: 'TRINITY_GENERAL' as any,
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
  const taskId = `security_test_${Date.now()}`;

  // 初始化testServices
  const testServices = {
    'SYZKALLER_HM_FUZZ_TEST': {
      status: 'EXECUTING',
      passed: 0,
      failed: 0,
      total: 1,
      level1: '安全测试',
      level2: 'SYZKALLER_HM_FUZZ_TEST'
    },
    'SYZKALLER_HM_SYZKALLER': {
      status: 'EXECUTING',
      passed: 0,
      failed: 0,
      total: 1,
      level1: '安全测试',
      level2: 'SYZKALLER_HM_SYZKALLER'
    },
    'DT_FUZZ_GENERAL': {
      status: 'EXECUTING',
      passed: 0,
      failed: 0,
      total: 1,
      level1: '安全测试',
      level2: 'DT_FUZZ_GENERAL'
    },
    'TRINITY_GENERAL': {
      status: 'EXECUTING',
      passed: 0,
      failed: 0,
      total: 1,
      level1: '安全测试',
      level2: 'TRINITY_GENERAL'
    }
  };

  const taskStatus = await prisma.taskStatus.create({
    data: {
      taskId: taskId,
      taskName: '安全性测试',
      status: TaskStatusEnum.RUNNING,
      testType: 'SYZKALLER_HM_FUZZ_TEST' as any,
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

    // 安全测试结果：80%通过
    const isPassed = Math.random() > 0.2;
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
        conclusion: isPassed ? '安全测试通过' : '发现安全漏洞',
        issueType: isPassed ? null : IssueType.VERSION,
        module: ModuleType.XTS,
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
      level1: '安全测试',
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

  console.log('\n=== 安全性测试数据创建完成 ===');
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
