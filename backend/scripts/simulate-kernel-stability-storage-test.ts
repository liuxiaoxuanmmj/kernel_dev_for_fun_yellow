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
      name: '元数据一致性-属性校验',
      suiteName: 'kernel-stability-storage/metadata/properties',
      description: '测试文件元数据属性一致性',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '元数据一致性-权限验证',
      suiteName: 'kernel-stability-storage/metadata/permissions',
      description: '测试文件权限一致性',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '元数据一致性-时间戳',
      suiteName: 'kernel-stability-storage/metadata/timestamps',
      description: '测试文件时间戳一致性',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '数据完整性-写入读取',
      suiteName: 'kernel-stability-storage/data-integrity/write-read',
      description: '测试数据写入读取一致性',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '数据完整性-校验和',
      suiteName: 'kernel-stability-storage/data-integrity/checksum',
      description: '测试数据校验和一致性',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '数据完整性-损坏检测',
      suiteName: 'kernel-stability-storage/data-integrity/corruption',
      description: '测试数据损坏检测',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '文件系统-fsck一致性',
      suiteName: 'kernel-stability-storage/filesystem/fsck',
      description: '测试文件系统fsck一致性',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '文件系统-日志恢复',
      suiteName: 'kernel-stability-storage/filesystem/journal',
      description: '测试文件系统日志恢复',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '文件系统-挂载卸载',
      suiteName: 'kernel-stability-storage/filesystem/mount',
      description: '测试文件系统挂载卸载',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '压力测试-大文件写入',
      suiteName: 'kernel-stability-storage/stress/large-file',
      description: '大文件写入压力测试',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '压力测试-并发写入',
      suiteName: 'kernel-stability-storage/stress/concurrent-write',
      description: '并发写入压力测试',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '压力测试-随机IO',
      suiteName: 'kernel-stability-storage/stress/random-io',
      description: '随机IO压力测试',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '压力测试-连续写入',
      suiteName: 'kernel-stability-storage/stress/sequential-write',
      description: '连续写入压力测试',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '异常掉电-强制断电',
      suiteName: 'kernel-stability-storage/recovery/power-loss',
      description: '异常掉电测试',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '异常掉电-系统崩溃',
      suiteName: 'kernel-stability-storage/recovery/crash',
      description: '系统崩溃恢复测试',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '异常掉电-IO中断',
      suiteName: 'kernel-stability-storage/recovery/io-interrupt',
      description: 'IO中断测试',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '长时间运行-24小时',
      suiteName: 'kernel-stability-storage/longevity/24h',
      description: '24小时长时间运行测试',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '长时间运行-7天',
      suiteName: 'kernel-stability-storage/longevity/7d',
      description: '7天长时间运行测试',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '长时间运行-高负载',
      suiteName: 'kernel-stability-storage/longevity/high-load',
      description: '高负载长时间运行测试',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '多设备-主从同步',
      suiteName: 'kernel-stability-storage/multi-device/master-slave',
      description: '主从设备同步测试',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '多设备-集群一致性',
      suiteName: 'kernel-stability-storage/multi-device/cluster',
      description: '集群一致性测试',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '多设备-故障切换',
      suiteName: 'kernel-stability-storage/multi-device/failover',
      description: '故障切换测试',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '恢复测试-数据回滚',
      suiteName: 'kernel-stability-storage/recovery/rollback',
      description: '数据回滚恢复测试',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '恢复测试-快照恢复',
      suiteName: 'kernel-stability-storage/recovery/snapshot',
      description: '快照恢复测试',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '边界条件-磁盘满',
      suiteName: 'kernel-stability-storage/boundary/disk-full',
      description: '磁盘满边界条件测试',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '边界条件-文件数量上限',
      suiteName: 'kernel-stability-storage/boundary/file-count',
      description: '文件数量上限测试',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '边界条件-文件大小限制',
      suiteName: 'kernel-stability-storage/boundary/file-size',
      description: '文件大小限制测试',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '边界条件-路径深度',
      suiteName: 'kernel-stability-storage/boundary/path-depth',
      description: '路径深度限制测试',
      testType: 'KERNEL_STABILITY_STORAGE' as any,
    },
    {
      name: '边界条件-特殊字符',
      suiteName: 'kernel-stability-storage/boundary/special-chars',
      description: '特殊字符文件名测试',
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
          prefix: tc.suiteName.split('/')[0],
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
    { result: TestResultType.PASS, issueType: null, conclusion: '测试通过' },
    { result: TestResultType.FAIL, issueType: IssueType.FSCK, conclusion: '文件系统日志损坏' },
    { result: TestResultType.PASS, issueType: null, conclusion: '测试通过' },
    { result: TestResultType.FAIL, issueType: IssueType.PANIC, conclusion: '内核panic: out of memory' },
    { result: TestResultType.PASS, issueType: null, conclusion: '测试通过' },
    { result: TestResultType.PASS, issueType: null, conclusion: '测试通过' },
    { result: TestResultType.FAIL, issueType: IssueType.CONSISTENCY, conclusion: '长时间运行后数据校验失败' },
    { result: TestResultType.PASS, issueType: null, conclusion: '测试通过' },
    { result: TestResultType.FAIL, issueType: IssueType.PANIC, conclusion: '高负载下内核崩溃' },
    { result: TestResultType.PASS, issueType: null, conclusion: '测试通过' },
    { result: TestResultType.FAIL, issueType: IssueType.FSCK, conclusion: '主从同步文件系统不一致' },
    { result: TestResultType.PASS, issueType: null, conclusion: '测试通过' },
    { result: TestResultType.PASS, issueType: null, conclusion: '测试通过' },
    { result: TestResultType.FAIL, issueType: IssueType.CONSISTENCY, conclusion: '快照恢复后数据丢失' },
    { result: TestResultType.PASS, issueType: null, conclusion: '测试通过' },
    { result: TestResultType.FAIL, issueType: IssueType.PANIC, conclusion: '磁盘满导致系统panic' },
    { result: TestResultType.FAIL, issueType: IssueType.CONSISTENCY, conclusion: '文件数量超限导致元数据损坏' },
    { result: TestResultType.FAIL, issueType: IssueType.FSCK, conclusion: '文件大小超限导致文件系统错误' },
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
