import { PrismaClient, TestResultType, ModuleType, TaskStatusEnum, TaskSource, DeviceStatus, IssueType, Role } from '../generated/prisma/index.js';

const prisma = new PrismaClient();

async function main() {
  console.log('=== 开始模拟内核压测-存储一致性测试数据 ===\n');

  // 1. 创建或获取设备
  console.log('步骤1: 创建或获取测试设备');
  let device = await prisma.device.findUnique({
    where: { sn: 'STORAGE_TEST_001' }
  });

  if (!device) {
    device = await prisma.device.create({
      data: {
        sn: 'STORAGE_TEST_001',
        executor: '192.168.1.100',
        status: DeviceStatus.NORMAL,
        assetCode: 'STORAGE_TEST_001',
        deviceName: '存储一致性测试设备',
        deviceModel: 'Model-A',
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

  // 2. 创建测试用例（包含更多测试场景）
  console.log('\n步骤2: 创建测试用例');
  const testCases = [
    {
      name: '存储一致性压测-元数据一致性',
      suiteName: 'kernel-stability-storage',
      description: '测试元数据一致性',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '存储一致性压测-数据完整性',
      suiteName: 'kernel-stability-storage',
      description: '测试数据完整性',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '存储一致性压测-文件系统fsck',
      suiteName: 'kernel-stability-storage',
      description: '测试文件系统fsck一致性',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '存储一致性压测-压力测试',
      suiteName: 'kernel-stability-storage',
      description: '压力测试',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '存储一致性压测-并发写入',
      suiteName: 'kernel-stability-storage',
      description: '并发写入测试',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '存储一致性压测-异常掉电',
      suiteName: 'kernel-stability-storage',
      description: '异常掉电测试',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '存储一致性压测-长时间运行',
      suiteName: 'kernel-stability-storage',
      description: '长时间运行测试',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '存储一致性压测-多设备测试',
      suiteName: 'kernel-stability-storage',
      description: '多设备测试',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '存储一致性压测-恢复测试',
      suiteName: 'kernel-stability-storage',
      description: '恢复测试',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '存储一致性压测-边界条件',
      suiteName: 'kernel-stability-storage',
      description: '边界条件测试',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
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
  const taskId = `kernel_stability_storage_${Date.now()}`;
  
  // 初始化testServices
  const testServices = {
    'KERNEL_STABILITY_STORAGE': {
      status: 'EXECUTING',
      passed: 0,
      failed: 0,
      total: testCases.length,
      level1: '稳定性测试',
      level2: 'KERNEL_STABILITY_STORAGE'
    }
  };

  const taskStatus = await prisma.taskStatus.create({
    data: {
      taskId: taskId,
      taskName: '内核压测-存储一致性测试',
      status: TaskStatusEnum.RUNNING,
      testType: 'KERNEL_STABILITY_STORAGE' as any,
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
  console.log('   testServices:', JSON.stringify(testServices, null, 2));

  // 5. 模拟测试执行并创建测试结果（包含 PANIC/FSCK/CONSISTENCY 问题）
  console.log('\n步骤5: 模拟测试执行并创建测试结果');
  const testResults: any[] = [];
  const now = new Date();
  
  // 预定义测试结果，包含多种问题类型
  const predefinedResults = [
    { result: TestResultType.PASS, issueType: null, conclusion: '测试通过' },
    { result: TestResultType.PASS, issueType: null, conclusion: '测试通过' },
    { result: TestResultType.FAIL, issueType: IssueType.PANIC, conclusion: '内核panic: kernel panic - not syncing: VFS: Unable to mount root fs' },
    { result: TestResultType.FAIL, issueType: IssueType.FSCK, conclusion: '文件系统损坏: fsck.ext4: Filesystem corruption detected' },
    { result: TestResultType.FAIL, issueType: IssueType.CONSISTENCY, conclusion: '数据不一致: 文件内容与预期不符' },
    { result: TestResultType.FAIL, issueType: IssueType.PANIC, conclusion: '内核panic: Unable to handle kernel NULL pointer dereference' },
    { result: TestResultType.FAIL, issueType: IssueType.FSCK, conclusion: '文件系统错误: Inode bitmap differences detected' },
    { result: TestResultType.PASS, issueType: null, conclusion: '测试通过' },
    { result: TestResultType.FAIL, issueType: IssueType.CONSISTENCY, conclusion: '恢复后数据不一致: 部分文件丢失' },
    { result: TestResultType.PASS, issueType: null, conclusion: '测试通过' },
  ];
  
  for (let i = 0; i < createdTestCases.length; i++) {
    const testCase = createdTestCases[i];
    const startTime = new Date(now.getTime() + i * 60000); // 每个测试间隔1分钟
    const testTime = Math.floor(Math.random() * 300) + 60; // 60-360秒
    
    // 使用预定义的测试结果
    const predefined = predefinedResults[i];
    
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
        result: predefined.result,
        conclusion: predefined.conclusion,
        issueType: predefined.issueType,
        module: ModuleType.LONGSTRESS,
      }
    });
    
    testResults.push(testResult);
    console.log(`✅ 创建测试结果 ${i + 1}/${createdTestCases.length}:`);
    console.log(`   用例: ${testCase.name}`);
    console.log(`   结果: ${predefined.result}`);
    console.log(`   问题类型: ${predefined.issueType || '无'}`);
    console.log(`   耗时: ${testTime}秒`);
  }

  // 6. 更新任务状态和testServices
  console.log('\n步骤6: 更新任务状态和testServices');
  const passedCount = testResults.filter(r => r.result === TestResultType.PASS).length;
  const failedCount = testResults.filter(r => r.result === TestResultType.FAIL).length;

  // 计算总测试时长
  const totalTestTime = testResults.reduce((sum, r) => sum + r.testTime, 0);
  
  const updatedTestServices = {
    'KERNEL_STABILITY_STORAGE': {
      status: 'FINISHED',
      passed: passedCount,
      failed: failedCount,
      total: testCases.length,
      level1: '稳定性测试',
      level2: 'KERNEL_STABILITY_STORAGE'
    }
  };

  const updatedTaskStatus = await prisma.taskStatus.update({
    where: { id: taskStatus.id },
    data: {
      currentDuration: BigInt(totalTestTime),
      status: TaskStatusEnum.COMPLETED,
      testServices: updatedTestServices,
      completedAt: new Date(),
    }
  });
  
  console.log('✅ 更新任务状态为COMPLETED');
  console.log('   testServices:', JSON.stringify(updatedTestServices, null, 2));

  // 7. 统计问题数量
  console.log('\n步骤7: 统计问题数量');
  const panicCount = testResults.filter(r => r.issueType === IssueType.PANIC).length;
  const fsckCount = testResults.filter(r => r.issueType === IssueType.FSCK).length;
  const consistencyCount = testResults.filter(r => r.issueType === IssueType.CONSISTENCY).length;
  
  console.log(`   PANIC 数量: ${panicCount}`);
  console.log(`   FSCK 数量: ${fsckCount}`);
  console.log(`   CONSISTENCY 数量: ${consistencyCount}`);
  console.log(`   总问题数: ${panicCount + fsckCount + consistencyCount}`);

  // 8. 验证数据
  console.log('\n步骤8: 验证数据');
  
  // 查询任务
  const verifyTask = await prisma.taskStatus.findUnique({
    where: { id: taskStatus.id },
    include: {
      basetestResult: {
        include: {
          case: true,
          device: true,
        }
      }
    }
  });
  
  console.log('✅ 验证任务数据:');
  console.log('   任务ID:', verifyTask?.taskId);
  console.log('   任务状态:', verifyTask?.status);
  console.log('   测试结果数量:', verifyTask?.basetestResult.length);
  console.log('   testServices:', JSON.stringify(verifyTask?.testServices, null, 2));
  
  console.log('\n✅ 测试结果详情:');
  for (const result of verifyTask?.basetestResult || []) {
    console.log(`   - ${result.testcase}: ${result.result} (问题类型: ${result.issueType || '无'}, 设备: ${result.device?.sn})`);
  }

  console.log('\n=== 模拟完成 ===');
  console.log('总结:');
  console.log(`- 任务ID: ${taskId}`);
  console.log(`- 测试用例数: ${testCases.length}`);
  console.log(`- 通过: ${passedCount}`);
  console.log(`- 失败: ${failedCount}`);
  console.log(`- PANIC: ${panicCount}`);
  console.log(`- FSCK: ${fsckCount}`);
  console.log(`- CONSISTENCY: ${consistencyCount}`);
  console.log(`- 设备: ${device.sn}`);
}

main()
  .catch((e) => {
    console.error('❌ 错误:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
