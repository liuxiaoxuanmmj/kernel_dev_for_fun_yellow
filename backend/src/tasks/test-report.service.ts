import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

const TEST_TYPE_CATEGORY_MAP: Record<string, string> = {
  // 功能测试 - 内核功能
  KERNEL_FUNC_MEMORY: 'FUNCTION',
  KERNEL_FUNC_STORAGE: 'FUNCTION',
  KERNEL_FUNC_NETWORK: 'FUNCTION',
  KERNEL_FUNC_DRIVER: 'FUNCTION',
  KERNEL_FUNC_SCHEDULE: 'FUNCTION',
  KERNEL_FUNC_POWER: 'FUNCTION',
  KERNEL_FUNC_DFX: 'FUNCTION',
  KERNEL_FUNC_SECURITY: 'FUNCTION',
  KERNEL_FUNC_MICROKERNEL: 'FUNCTION',
  // 功能测试 - 整机功能
  SYSTEM_FUNC_GENERAL: 'FUNCTION',
  // 性能测试 - 微观性能
  MICRO_PERF_HMBENCHMARK: 'PERFORMANCE',
  MICRO_PERF_MUSL_BENCHMARK: 'PERFORMANCE',
  MICRO_PERF_LMBENCH: 'PERFORMANCE',
  MICRO_PERF_NETPERF: 'PERFORMANCE',
  MICRO_PERF_FIO: 'PERFORMANCE',
  MICRO_PERF_FS_MARK: 'PERFORMANCE',
  MICRO_PERF_IOZONE: 'PERFORMANCE',
  MICRO_PERF_IPERF: 'PERFORMANCE',
  MICRO_PERF_LIBMICRO: 'PERFORMANCE',
  MICRO_PERF_SYSBENCH: 'PERFORMANCE',
  MICRO_PERF_RT_TESTS: 'PERFORMANCE',
  MICRO_PERF_MIMALLOC_BENCH: 'PERFORMANCE',
  MICRO_PERF_LIBC_BENCH: 'PERFORMANCE',
  MICRO_PERF_VIRTUALIZATION: 'PERFORMANCE',
  // 性能测试 - 整机性能
  SYSTEM_PERF_STORAGE_AGING: 'PERFORMANCE',
  SYSTEM_PERF_LONG_RELOAD: 'PERFORMANCE',
  SYSTEM_PERF_DYNAMIC: 'PERFORMANCE',
  SYSTEM_PERF_STATIC: 'PERFORMANCE',
  SYSTEM_PERF_MEMORY_NOISE: 'PERFORMANCE',
  SYSTEM_PERF_LOAD_REDUCTION: 'PERFORMANCE',
  SYSTEM_PERF_POWER_DYNAMIC: 'PERFORMANCE',
  // 稳定性测试 - 内核压测
  KERNEL_STABILITY_STORAGE: 'STABILITY',
  KERNEL_STABILITY_WHITEBOX: 'STABILITY',
  KERNEL_STABILITY_MEMORY: 'STABILITY',
  KERNEL_STABILITY_NETWORK: 'STABILITY',
  KERNEL_STABILITY_DRIVER: 'STABILITY',
  KERNEL_STABILITY_SCHEDULE: 'STABILITY',
  KERNEL_STABILITY_FILESYSTEM: 'STABILITY',
  // 稳定性测试 - 整机压测
  SYSTEM_STABILITY_KINGKONG: 'STABILITY',
  SYSTEM_STABILITY_MTBF: 'STABILITY',
  SYSTEM_STABILITY_REBOOT: 'STABILITY',
  SYSTEM_STABILITY_SLEEP_WAKE: 'STABILITY',
  // 兼容性测试 - 开源兼容
  COMPAT_OPEN_SOURCE_XTS: 'COMPATIBILITY',
  COMPAT_OPEN_SOURCE_LIBC_TEST: 'COMPATIBILITY',
  COMPAT_OPEN_SOURCE_VTS_LTP: 'COMPATIBILITY',
  // 兼容性测试 - HM-KCTS
  HMKCTS_MEMORY: 'COMPATIBILITY',
  HMKCTS_STORAGE: 'COMPATIBILITY',
  HMKCTS_NETWORK: 'COMPATIBILITY',
  HMKCTS_DRIVER: 'COMPATIBILITY',
  HMKCTS_SCHEDULE: 'COMPATIBILITY',
  HMKCTS_POWER: 'COMPATIBILITY',
  HMKCTS_DFX: 'COMPATIBILITY',
  HMKCTS_SECURITY: 'COMPATIBILITY',
  HMKCTS_MICROKERNEL: 'COMPATIBILITY',
  // 兼容性测试 - 应用兼容性
  APP_COMPAT_DONGHU: 'COMPATIBILITY',
  // 可靠性测试
  RHONGMENG_GENERAL: 'RELIABILITY',
  // 安全测试 - syzkaller
  SYZKALLER_HM_FUZZ_TEST: 'SECURITY',
  SYZKALLER_HM_SYZKALLER: 'SECURITY',
  // 安全测试 - 其他
  DT_FUZZ_GENERAL: 'SECURITY',
  TRINITY_GENERAL: 'SECURITY',
  COCCINELLE_GENERAL: 'SECURITY',
};

const CATEGORY_REPORT_FORMAT: Record<string, string> = {
  FUNCTION: '功能测试报告',
  PERFORMANCE: '性能测试报告',
  STABILITY: '稳定性测试报告',
  COMPATIBILITY: '兼容性测试报告',
  RELIABILITY: '可靠性测试报告',
  SECURITY: '安全测试报告',
};

const CATEGORY_QUALITY_DIMENSIONS: Record<string, string[]> = {
  FUNCTION: ['functional'],
  PERFORMANCE: ['performance'],
  STABILITY: ['stability'],
  COMPATIBILITY: ['compatibility'],
  RELIABILITY: ['reliability'],
  SECURITY: ['security'],
};

const ALL_QUALITY_DIMENSIONS = ['functional', 'performance', 'stability', 'compatibility', 'security', 'reliability'];

const TEST_TYPE_NAMES: Record<string, string> = {
  // 功能测试 - 内核功能
  KERNEL_FUNC_MEMORY: '内核功能-内存',
  KERNEL_FUNC_STORAGE: '内核功能-存储',
  KERNEL_FUNC_NETWORK: '内核功能-网络',
  KERNEL_FUNC_DRIVER: '内核功能-驱动&驱动框架',
  KERNEL_FUNC_SCHEDULE: '内核功能-调度',
  KERNEL_FUNC_POWER: '内核功能-功耗',
  KERNEL_FUNC_DFX: '内核功能-DFX',
  KERNEL_FUNC_SECURITY: '内核功能-安全',
  KERNEL_FUNC_MICROKERNEL: '内核功能-微核',
  // 功能测试 - 整机功能
  SYSTEM_FUNC_GENERAL: '整机功能',
  // 性能测试 - 微观性能
  MICRO_PERF_HMBENCHMARK: '微观性能-hmbenchmark',
  MICRO_PERF_MUSL_BENCHMARK: '微观性能-musl-benchmark',
  MICRO_PERF_LMBENCH: '微观性能-lmbench',
  MICRO_PERF_NETPERF: '微观性能-netperf',
  MICRO_PERF_FIO: '微观性能-fio',
  MICRO_PERF_FS_MARK: '微观性能-fs-mark',
  MICRO_PERF_IOZONE: '微观性能-iozone',
  MICRO_PERF_IPERF: '微观性能-iperf',
  MICRO_PERF_LIBMICRO: '微观性能-libmicro',
  MICRO_PERF_SYSBENCH: '微观性能-sysbench',
  MICRO_PERF_RT_TESTS: '微观性能-rt-tests',
  MICRO_PERF_MIMALLOC_BENCH: '微观性能-mimalloc-bench',
  MICRO_PERF_LIBC_BENCH: '微观性能-libc-bench',
  MICRO_PERF_VIRTUALIZATION: '微观性能-虚拟化',
  // 性能测试 - 整机性能
  SYSTEM_PERF_STORAGE_AGING: '整机性能-存储老化模型',
  SYSTEM_PERF_LONG_RELOAD: '整机性能-长时重载模型',
  SYSTEM_PERF_DYNAMIC: '整机性能-动态性能模型',
  SYSTEM_PERF_STATIC: '整机性能-静态性能模型',
  SYSTEM_PERF_MEMORY_NOISE: '整机性能-内存底噪模型',
  SYSTEM_PERF_LOAD_REDUCTION: '整机性能-降负载模型',
  SYSTEM_PERF_POWER_DYNAMIC: '整机性能-动态功耗模型',
  // 稳定性测试 - 内核压测
  KERNEL_STABILITY_STORAGE: '内核压测-存储一致性压测',
  KERNEL_STABILITY_WHITEBOX: '内核压测-全量白盒压测',
  KERNEL_STABILITY_MEMORY: '内核压测-内存专项压测',
  KERNEL_STABILITY_NETWORK: '内核压测-网络专项压测',
  KERNEL_STABILITY_DRIVER: '内核压测-驱动&驱动框架压测',
  KERNEL_STABILITY_SCHEDULE: '内核压测-调度专项压测',
  KERNEL_STABILITY_FILESYSTEM: '内核压测-文件系统压测',
  // 稳定性测试 - 整机压测
  SYSTEM_STABILITY_KINGKONG: '整机压测-kingkong',
  SYSTEM_STABILITY_MTBF: '整机压测-MTBF',
  SYSTEM_STABILITY_REBOOT: '整机压测-开关机',
  SYSTEM_STABILITY_SLEEP_WAKE: '整机压测-休眠唤醒',
  // 兼容性测试 - 开源兼容
  COMPAT_OPEN_SOURCE_XTS: '开源兼容-XTS',
  COMPAT_OPEN_SOURCE_LIBC_TEST: '开源兼容-libc-test',
  COMPAT_OPEN_SOURCE_VTS_LTP: '开源兼容-VTS-ltp',
  // 兼容性测试 - HM-KCTS
  HMKCTS_MEMORY: 'HM-KCTS-内存',
  HMKCTS_STORAGE: 'HM-KCTS-存储',
  HMKCTS_NETWORK: 'HM-KCTS-网络',
  HMKCTS_DRIVER: 'HM-KCTS-驱动&驱动框架',
  HMKCTS_SCHEDULE: 'HM-KCTS-调度',
  HMKCTS_POWER: 'HM-KCTS-功耗',
  HMKCTS_DFX: 'HM-KCTS-DFX',
  HMKCTS_SECURITY: 'HM-KCTS-安全',
  HMKCTS_MICROKERNEL: 'HM-KCTS-微核',
  // 兼容性测试 - 应用兼容性
  APP_COMPAT_DONGHU: '应用兼容性-东湖黑花闪测试',
  // 可靠性测试
  RHONGMENG_GENERAL: 'rHongmeng',
  // 安全测试 - syzkaller
  SYZKALLER_HM_FUZZ_TEST: 'syzkaller-hm-fuzz-test',
  SYZKALLER_HM_SYZKALLER: 'syzkaller-hm-syzkaller',
  // 安全测试 - 其他
  DT_FUZZ_GENERAL: 'dt-fuzz',
  TRINITY_GENERAL: 'trinity',
  COCCINELLE_GENERAL: 'coccinelle',
};

@Injectable()
export class TestReportService {
  private readonly logger = new Logger(TestReportService.name);

  constructor(private readonly prisma: PrismaService) {}

  async getReport(taskId: string) {
    this.logger.log(`[getReport] 开始获取测试报告, taskId: ${taskId}`);
    
    const task = await this.prisma.taskStatus.findUnique({
      where: { taskId },
      include: {
        basetestResult: {
          include: {
            case: true,
            device: true,
          },
        },
        performanceTestResult: {
          include: {
            case: true,
            device: true,
          },
        },
      },
    });

    if (!task) {
      this.logger.error(`[getReport] 任务不存在, taskId: ${taskId}`);
      return null;
    }

    this.logger.log(`[getReport] 找到任务: id=${task.id}, testType=${task.testType}, testServices=${JSON.stringify(task.testServices)}`);

    // 从testServices推断testType
    let testType = (task.testType as string) || null;
    if (!testType && task.testServices) {
      const testServices = task.testServices as any;
      const level1Set = new Set<string>();
      Object.values(testServices).forEach((service: any) => {
        if (service.level1) {
          level1Set.add(service.level1);
        }
      });
      
      // 根据level1推断testType
      const level1ToTestType: Record<string, string> = {
        '功能测试': 'KERNEL_FUNC_MEMORY',
        '性能测试': 'MICRO_PERF_HMBENCHMARK',
        '稳定性测试': 'KERNEL_STABILITY_STORAGE',
        '兼容性测试': 'COMPAT_OPEN_SOURCE_XTS',
        '安全测试': 'SYZKALLER_HM_FUZZ_TEST',
        '可靠性测试': 'RHONGMENG_GENERAL',
      };
      
      // 优先选择功能测试，如果没有则选择第一个
      if (level1Set.has('功能测试')) {
        testType = 'KERNEL_FUNC_MEMORY';
      } else if (level1Set.size > 0) {
        const firstLevel1 = Array.from(level1Set)[0];
        testType = level1ToTestType[firstLevel1] || 'KERNEL_FUNC_MEMORY';
      }
    }
    
    // 确保testType不为null
    if (!testType) {
      testType = 'KERNEL_FUNC_MEMORY';
    }
    
    const category = TEST_TYPE_CATEGORY_MAP[testType] || 'FUNCTION';
    const reportFormat = CATEGORY_REPORT_FORMAT[category] || '功能测试报告';
    
    // 根据testServices中的level1字段确定activeDimensions
    const testServices = (task.testServices as any) || {};
    const level1Set = new Set<string>();
    Object.values(testServices).forEach((service: any) => {
      if (service.level1) {
        // 将中文分类映射到英文key
        const level1Map: Record<string, string> = {
          '功能测试': 'functional',
          '性能测试': 'performance',
          '稳定性测试': 'stability',
          '兼容性测试': 'compatibility',
          '安全测试': 'security',
          '可靠性测试': 'reliability',
        };
        const dimKey = level1Map[service.level1];
        if (dimKey) {
          level1Set.add(dimKey);
        }
      }
    });
    
    // 如果testServices中有level1信息，使用它；否则使用默认的category映射
    const activeDimensions = level1Set.size > 0 
      ? Array.from(level1Set) 
      : CATEGORY_QUALITY_DIMENSIONS[category] || ['functional'];
    
    const testTypeName = TEST_TYPE_NAMES[testType] || testType;

    const forwarder = (task.forwarder as any) || {};
    const testResults = (task.testResults as any) || {};
    const reportLinks = (task.taskreportLinks as any) || {};
    const logLinks = task.tasklogLinks || (task.logLink ? { main: task.logLink } : null);

    const baseResults = this.processBaseResults(task.basetestResult || []);
    const perfResults = this.processPerformanceResults(task.performanceTestResult || []);

    // 如果forwarder中没有deviceSn，从baseResults中获取
    if (!forwarder.deviceSn && baseResults.length > 0) {
      const firstResult = baseResults[0];
      forwarder.deviceSn = firstResult.sn || '';
      forwarder.deviceName = forwarder.deviceName || '';
      forwarder.ohosVersion = forwarder.ohosVersion || '';
    }

    const testQuality = this.calculateTestQuality(testType, testServices, baseResults, perfResults);
    const qualityScore = this.calculateQualityScore(testType, testQuality, activeDimensions);
    const testDataOverview = this.buildTestDataOverview(testType, baseResults, perfResults, testServices, task);
    const testCases = this.buildTestCases(testType, baseResults, perfResults);
    const issues = this.buildIssues(baseResults, perfResults);

    let subCategory: any = null;
    try {
      subCategory = await this.prisma.testSubCategory.findUnique({
        where: { testType: testType as any },
      });
    } catch (error) {
      this.logger.warn(`[getReport] 查询testSubCategory失败: ${error.message}`);
    }

    const definedItems: string[] = subCategory ? (subCategory.items as string[]) || [] : [];
    const testItems = this.getTestItems(testType, testServices, definedItems);
    
    // 不限制testServicesByItem,返回所有测试项
    const testServicesByItem = this.getTestServicesByItem(testType, testServices, []);

    return {
      taskId: task.taskId,
      taskName: task.taskName || '',
      testType,
      testTypeName,
      category,
      reportFormat,
      activeDimensions,
      createdAt: task.createdAt?.toISOString() || '',
      creatorName: task.creatorName || '',
      taskSource: task.taskSource || 'PERSONAL',
      deviceSN: forwarder.deviceSn || '',
      deviceName: forwarder.deviceName || '',
      deviceVersion: forwarder.ohosVersion || '',
      completedAt: task.completedAt?.toISOString() || '',
      currentDuration: task.currentDuration ? Number(task.currentDuration) : null,
      logLinks,
      reportLinks,
      testQuality,
      qualityScore,
      testDataOverview,
      testCases,
      issues,
      testItems,
      testServicesByItem,
      baseResults,
      perfResults,
    };
  }

  private processBaseResults(results: any[]) {
    return results.map((r) => ({
      id: r.id?.toString(),
      testcaseId: r.testcaseId?.toString(),
      testsuite: r.testsuite || '',
      testcase: r.testcase || '',
      result: r.result || null,
      conclusion: r.conclusion || '',
      issueType: r.issueType || null,
      dts: r.dts || '',
      module: r.module || '',
      log: r.log || '',
      startTime: r.startTime?.toISOString() || '',
      testTime: r.testTime || 0,
      poweroffTimes: r.poweroffTimes || 0,
      sn: r.sn || '',
      deviceType: r.deviceType || '',
      version: r.version || '',
    }));
  }

  private processPerformanceResults(results: any[]) {
    return results.map((r) => ({
      id: r.id?.toString(),
      testcaseId: r.testcaseId?.toString(),
      testcase: r.testcase || '',
      result: r.result || null,
      baselineValue: r.baselineValue || null,
      value: r.value || null,
      unit: r.unit || '',
      dts: r.dts || '',
      module: r.module || '',
      sn: r.sn || '',
      deviceType: r.deviceType || '',
      version: r.version || '',
    }));
  }

  private calculateTestQuality(
    testType: string,
    testServices: any,
    baseResults: any[],
    perfResults: any[],
  ) {
    const serviceStats = this.getServiceStats(testServices);
    const baseStats = this.getBaseResultStats(baseResults);
    const perfStats = this.getPerfResultStats(perfResults);

    const quality: any = {
      functionalPassRate: null,
      performancePassRate: null,
      stabilityIssues: 0,
      compatibilityPassRate: null,
      securityPassRate: null,
      reliabilityPassRate: null,
    };

    // 根据testServices中的level1字段计算各类型的通过率
    const level1Stats: Record<string, { passed: number; failed: number; total: number }> = {
      '功能测试': { passed: 0, failed: 0, total: 0 },
      '性能测试': { passed: 0, failed: 0, total: 0 },
      '稳定性测试': { passed: 0, failed: 0, total: 0 },
      '兼容性测试': { passed: 0, failed: 0, total: 0 },
      '安全测试': { passed: 0, failed: 0, total: 0 },
      '可靠性测试': { passed: 0, failed: 0, total: 0 },
    };

    // 统计各类型的通过/失败数
    Object.values(testServices).forEach((service: any) => {
      const level1 = service.level1;
      if (level1 && level1Stats[level1]) {
        level1Stats[level1].passed += service.passed || 0;
        level1Stats[level1].failed += service.failed || 0;
        level1Stats[level1].total += (service.passed || 0) + (service.failed || 0);
      }
    });

    // 计算各类型的通过率
    if (level1Stats['功能测试'].total > 0) {
      quality.functionalPassRate = this.calcPassRate(
        level1Stats['功能测试'].passed,
        level1Stats['功能测试'].total,
      );
    }

    if (level1Stats['性能测试'].total > 0) {
      quality.performancePassRate = this.calcPassRate(
        level1Stats['性能测试'].passed,
        level1Stats['性能测试'].total,
      );
    }

    if (level1Stats['稳定性测试'].total > 0) {
      // 稳定性问题数 = 故障总数 = PANIC数 + FSCK数 + CONSISTENCY数
      // VERSION不计入（待人工确认）
      // TESTCASE/ENVIRONMENT不计入（已确认为非稳定性问题）
      let panicCount = 0;
      let fsckFailures = 0;
      let consistencyCount = 0;
      for (const r of baseResults) {
        if (r.issueType === 'PANIC') panicCount++;
        if (r.issueType === 'FSCK') fsckFailures++;
        if (r.issueType === 'CONSISTENCY') consistencyCount++;
      }
      quality.stabilityIssues = panicCount + fsckFailures + consistencyCount;
    }

    if (level1Stats['兼容性测试'].total > 0) {
      quality.compatibilityPassRate = this.calcPassRate(
        level1Stats['兼容性测试'].passed,
        level1Stats['兼容性测试'].total,
      );
    }

    if (level1Stats['安全测试'].total > 0) {
      quality.securityPassRate = this.calcPassRate(
        level1Stats['安全测试'].passed,
        level1Stats['安全测试'].total,
      );
    }

    if (level1Stats['可靠性测试'].total > 0) {
      quality.reliabilityPassRate = this.calcPassRate(
        level1Stats['可靠性测试'].passed,
        level1Stats['可靠性测试'].total,
      );
    }

    return quality;
  }

  private calculateQualityScore(
    testType: string,
    testQuality: any,
    activeDimensions: string[],
  ) {
    const dimensionScores: any = {
      functional: 0,
      performance: 0,
      stability: 0,
      compatibility: 0,
      security: 0,
      reliability: 0,
    };

    if (activeDimensions.includes('functional') && testQuality.functionalPassRate !== null) {
      dimensionScores.functional = this.rateToScore(testQuality.functionalPassRate);
    }
    if (activeDimensions.includes('performance') && testQuality.performancePassRate !== null) {
      dimensionScores.performance = this.rateToScore(testQuality.performancePassRate);
    }
    if (activeDimensions.includes('stability')) {
      dimensionScores.stability = this.issueCountToScore(testQuality.stabilityIssues);
    }
    if (activeDimensions.includes('compatibility') && testQuality.compatibilityPassRate !== null) {
      dimensionScores.compatibility = this.rateToScore(testQuality.compatibilityPassRate);
    }
    if (activeDimensions.includes('security') && testQuality.securityPassRate !== null) {
      dimensionScores.security = this.rateToScore(testQuality.securityPassRate);
    }
    if (activeDimensions.includes('reliability') && testQuality.reliabilityPassRate !== null) {
      dimensionScores.reliability = this.rateToScore(testQuality.reliabilityPassRate);
    }

    const activeScores = activeDimensions.map((d) => dimensionScores[d]).filter((s) => s > 0);
    const overall = activeScores.length > 0
      ? Math.round(activeScores.reduce((a, b) => a + b, 0) / activeScores.length)
      : 0;

    return {
      overall,
      dimensions: dimensionScores,
      activeDimensions,
    };
  }

  private rateToScore(rate: number): number {
    if (rate >= 95) return 100;
    if (rate >= 90) return 90;
    if (rate >= 80) return 80;
    if (rate >= 70) return 70;
    if (rate >= 60) return 60;
    return 30;
  }

  private issueCountToScore(count: number): number {
    if (count === 0) return 100;
    if (count <= 1) return 90;
    if (count <= 3) return 80;
    if (count <= 6) return 70;
    if (count <= 10) return 60;
    return 30;
  }

  private calcPassRate(passed: number, total: number): number | null {
    if (total === 0) return null;
    return Math.round((passed / total) * 10000) / 100;
  }

  private getServiceStats(testServices: any) {
    let passed = 0;
    let failed = 0;
    let total = 0;

    if (testServices && typeof testServices === 'object') {
      for (const [, service] of Object.entries(testServices)) {
        const svc = service as any;
        if (svc && typeof svc === 'object') {
          const svcPassed = (svc.passed as number) || 0;
          const svcFailed = (svc.failed as number) || 0;
          passed += svcPassed;
          failed += svcFailed;
          total += svcPassed + svcFailed;
        }
      }
    }

    return { passed, failed, total };
  }

  private getBaseResultStats(results: any[]) {
    let passed = 0;
    let failed = 0;
    let total = results.length;

    for (const r of results) {
      if (r.result === 'PASS') passed++;
      else if (r.result === 'FAIL') failed++;
    }

    return { passed, failed, total };
  }

  private getPerfResultStats(results: any[]) {
    let passed = 0;
    let failed = 0;
    let total = results.length;

    for (const r of results) {
      if (r.result === 'PASS') passed++;
      else if (r.result === 'FAIL') failed++;
    }

    return { passed, failed, total };
  }

  private buildTestDataOverview(
    testType: string,
    baseResults: any[],
    perfResults: any[],
    testServices: any,
    task: any,
  ) {
    const category = TEST_TYPE_CATEGORY_MAP[testType] || 'FUNCTION';
    const serviceStats = this.getServiceStats(testServices);
    const baseStats = this.getBaseResultStats(baseResults);

    const duration = task.currentDuration ? Number(task.currentDuration) : 0;
    const executionDuration = Math.round((duration / 3600) * 100) / 100;

    // 故障总数计算逻辑：
    // 1. 稳定性测试：故障总数 = PANIC数 + FSCK数 + CONSISTENCY数
    // 2. VERSION不计入故障总数（待人工确认）
    // 3. TESTCASE/ENVIRONMENT不计入故障总数（已确认为非稳定性问题）
    let panicCount = 0;
    let fsckFailures = 0;
    let consistencyCount = 0;
    let powerOffCount = 0;
    let functionalFailures = 0;

    for (const r of baseResults) {
      // 统计稳定性问题类型
      if (r.issueType === 'PANIC') panicCount++;
      if (r.issueType === 'FSCK') fsckFailures++;
      if (r.issueType === 'CONSISTENCY') consistencyCount++;

      // 统计功能测试失败（FAIL/TIMEOUT）
      if (r.result === 'FAIL' || r.result === 'TIMEOUT') {
        functionalFailures++;
      }
    }

    for (const r of baseResults) {
      powerOffCount += r.poweroffTimes || 0;
    }

    // 故障总数 = PANIC数 + FSCK数 + CONSISTENCY数
    const totalFailures = panicCount + fsckFailures + consistencyCount;

    if (category === 'PERFORMANCE') {
      const perfStats = this.getPerfResultStats(perfResults);
      return {
        executionDuration,
        totalFailures: perfStats.failed,
        functionalFailures: 0,
        panicCount: 0,
        fsckFailures: 0,
        consistencyCount: 0,
        powerOffCount: 0,
        perfPassed: perfStats.passed,
        perfTotal: perfStats.total,
        perfFailed: perfStats.failed,
      };
    }

    if (category === 'STABILITY') {
      return {
        executionDuration,
        totalFailures,
        functionalFailures,
        panicCount,
        fsckFailures,
        consistencyCount,
        powerOffCount,
      };
    }

    return {
      executionDuration,
      totalFailures,
      functionalFailures,
      panicCount,
      fsckFailures,
      consistencyCount,
      powerOffCount,
    };
  }

  private buildTestCases(testType: string, baseResults: any[], perfResults: any[]) {
    const cases: any[] = [];
    const category = TEST_TYPE_CATEGORY_MAP[testType] || 'FUNCTION';

    for (const r of baseResults) {
      // 根据测试类型统一设置模块
      let module = r.module || '';
      if (category === 'PERFORMANCE') {
        module = 'BENCHMARK';
      }

      cases.push({
        id: r.id,
        name: r.testcase || r.testsuite,
        status: r.result === 'PASS' ? 'PASS' : r.result === 'FAIL' ? 'FAIL' : r.result === 'SKIP' ? 'SKIP' : 'TIMEOUT',
        duration: r.testTime || 0,
        module,
        timestamp: r.startTime || '',
        testsuite: r.testsuite || '',
        log: r.log || '',
        issueType: r.issueType || '',
        dts: r.dts || '',
      });
    }

    for (const r of perfResults) {
      // 根据测试类型统一设置模块
      let module = r.module || '';
      if (category === 'PERFORMANCE') {
        module = 'BENCHMARK';
      }

      cases.push({
        id: r.id,
        name: r.testcase,
        status: r.result === 'PASS' ? 'PASS' : r.result === 'FAIL' ? 'FAIL' : 'SKIP',
        duration: 0,
        module,
        timestamp: '',
        testsuite: '',
        log: '',
        baselineValue: r.baselineValue || null,
        value: r.value || null,
        unit: r.unit || '',
        dts: r.dts || '',
      });
    }

    return cases;
  }

  private buildIssues(baseResults: any[], perfResults: any[]) {
    this.logger.log(`[buildIssues] 处理 ${baseResults.length} 个基础测试结果, ${perfResults.length} 个性能测试结果`);
    
    // 处理基础测试结果
    const baseIssues = baseResults
      .filter((r) => {
        // 稳定性测试：有issueType（PANIC/FSCK/CONSISTENCY/VERSION等）
        // 其他测试：result为FAIL或TIMEOUT
        return r.issueType || r.result === 'FAIL' || r.result === 'TIMEOUT';
      })
      .map((r) => {
        this.logger.log(`[buildIssues] 处理基础测试结果: id=${r.id}, sn=${r.sn}, issueType=${r.issueType}`);
        return {
          id: r.id,
          deviceSN: r.sn,
          issueType: r.issueType || 'VERSION', // 默认为VERSION（待确认）
          description: r.conclusion || r.testcase || '',
          logLink: r.log || '',
          module: r.module || '',
          dts: r.dts || '',
          confirmed: r.issueType === 'TESTCASE' || r.issueType === 'ENVIRONMENT', // TESTCASE或ENVIRONMENT为已确认
          responsibleDomain: r.module || '',
          owner: '',
          remark: r.conclusion || '',
        };
      });

    // 处理性能测试结果
    const perfIssues = perfResults
      .filter((r) => {
        // 性能测试：result为FAIL或TIMEOUT
        return r.result === 'FAIL' || r.result === 'TIMEOUT';
      })
      .map((r) => {
        this.logger.log(`[buildIssues] 处理性能测试结果: id=${r.id}, sn=${r.sn}, result=${r.result}`);
        return {
          id: r.id,
          deviceSN: r.sn,
          issueType: 'VERSION', // 性能测试失败默认为VERSION（待确认）
          description: r.testcase || '',
          logLink: r.log || '',
          module: r.module || '',
          dts: r.dts || '',
          confirmed: false,
          responsibleDomain: r.module || '',
          owner: '',
          remark: '',
        };
      });

    const allIssues = [...baseIssues, ...perfIssues];
    this.logger.log(`[buildIssues] 生成了 ${allIssues.length} 个问题 (基础: ${baseIssues.length}, 性能: ${perfIssues.length})`);
    return allIssues;
  }

  private getTestItems(testType: string, testServices: any, definedItems: string[]): string[] {
    if (!testServices || typeof testServices !== 'object') {
      return definedItems;
    }

    const serviceKeys = Object.keys(testServices);
    if (serviceKeys.length === 0) {
      return definedItems;
    }

    if (definedItems.length === 0) {
      return serviceKeys;
    }

    const filtered = definedItems.filter((item) => serviceKeys.includes(item));
    return filtered.length > 0 ? filtered : definedItems;
  }

  private getTestServicesByItem(testType: string, testServices: any, definedItems: string[]): Record<string, any> {
    if (!testServices || typeof testServices !== 'object') {
      return {};
    }

    const serviceKeys = Object.keys(testServices);
    if (serviceKeys.length === 0) {
      return {};
    }

    const result: Record<string, any> = {};

    if (definedItems.length > 0) {
      for (const item of definedItems) {
        if (testServices[item]) {
          result[item] = {
            ...testServices[item],
            itemName: item,
            name: TEST_TYPE_NAMES[item] || item,
          };
        }
      }
    } else {
      for (const key of serviceKeys) {
        result[key] = {
          ...testServices[key],
          itemName: key,
          name: TEST_TYPE_NAMES[key] || key,
        };
      }
    }

    return result;
  }

  async getTestTypes() {
    const categories = await this.prisma.testCategory.findMany({
      orderBy: { sortOrder: 'asc' },
      include: {
        subCategories: {
          orderBy: { sortOrder: 'asc' },
        },
      },
    });

    return categories.map((cat) => ({
      code: cat.code,
      name: cat.name,
      reportFormat: CATEGORY_REPORT_FORMAT[cat.code] || '功能测试报告',
      subCategories: cat.subCategories.map((sub) => ({
        testType: sub.testType,
        code: sub.code,
        name: sub.name,
        items: sub.items,
        reportFormat: CATEGORY_REPORT_FORMAT[cat.code] || '功能测试报告',
      })),
    }));
  }

  async getTestCaseHistory(testcase: string, limit: number = 20) {
    // 查询该用例的历史测试结果
    const baseResults = await this.prisma.baseTestResult.findMany({
      where: {
        testcase: testcase,
      },
      include: {
        job: {
          select: {
            taskId: true,
            taskName: true,
            createdAt: true,
            completedAt: true,
            testType: true,
          },
        },
        device: {
          select: {
            ohosVersion: true,
          },
        },
      },
      orderBy: {
        startTime: 'desc',
      },
      take: limit,
    });

    // 查询性能测试结果
    const perfResults = await this.prisma.performanceTestResult.findMany({
      where: {
        testcase: testcase,
      },
      include: {
        job: {
          select: {
            taskId: true,
            taskName: true,
            createdAt: true,
            completedAt: true,
            testType: true,
          },
        },
        device: {
          select: {
            ohosVersion: true,
          },
        },
      },
      orderBy: {
        id: 'desc',
      },
      take: limit,
    });

    // 合并并格式化结果
    const history: any[] = [];

    for (const r of baseResults) {
      history.push({
        taskId: r.job?.taskId || '',
        taskName: r.job?.taskName || '',
        testcase: r.testcase,
        result: r.result,
        testTime: r.testTime,
        ohosVersion: r.device?.ohosVersion || '',
        deviceSn: r.sn,
        createdAt: r.job?.createdAt?.toISOString() || '',
        completedAt: r.job?.completedAt?.toISOString() || '',
        testType: r.job?.testType || '',
        log: r.log || '',
        conclusion: r.conclusion || '',
      });
    }

    for (const r of perfResults) {
      history.push({
        taskId: r.job?.taskId || '',
        taskName: r.job?.taskName || '',
        testcase: r.testcase,
        result: r.result,
        testTime: 0,
        ohosVersion: r.device?.ohosVersion || '',
        deviceSn: r.sn,
        createdAt: r.job?.createdAt?.toISOString() || '',
        completedAt: r.job?.completedAt?.toISOString() || '',
        testType: r.job?.testType || '',
        log: '',
        conclusion: '',
        baselineValue: r.baselineValue || null,
        value: r.value || null,
        unit: r.unit || '',
      });
    }

    // 按时间排序
    history.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

    return history.slice(0, limit);
  }
}
