import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { TestResultType, ModuleType, IssueType, CoverageType } from '../../../generated/prisma/index.js';

type TestSuiteType = 'SYSCALL' | 'PROCFS' | 'SYSFS' | 'LDK';

// 批量处理配置
interface BatchConfig {
  batchSize: number;      // 每批次处理的最大记录数
  timeout: number;        // 批量操作超时时间(毫秒)
  maxRetries: number;     // 失败后的最大重试次数
}

// 默认批量处理配置
const DEFAULT_BATCH_CONFIG: BatchConfig = {
  batchSize: parseInt(process.env.BATCH_SIZE || '500', 10),
  timeout: parseInt(process.env.BATCH_TIMEOUT || '30000', 10),
  maxRetries: parseInt(process.env.BATCH_MAX_RETRIES || '0', 10),
};

@Injectable()
export class CompatTestReportService {
  private readonly logger = new Logger(CompatTestReportService.name);
  private readonly batchConfig: BatchConfig;

  constructor(private readonly prisma: PrismaService) {
    // 初始化批量处理配置
    this.batchConfig = { ...DEFAULT_BATCH_CONFIG };
    
    // 验证配置值
    if (this.batchConfig.batchSize <= 0 || this.batchConfig.batchSize > 1000) {
      this.logger.warn(`Invalid batch size ${this.batchConfig.batchSize}, using default 500`);
      this.batchConfig.batchSize = 500;
    }
    if (this.batchConfig.timeout <= 0 || this.batchConfig.timeout > 60000) {
      this.logger.warn(`Invalid timeout ${this.batchConfig.timeout}, using default 30000`);
      this.batchConfig.timeout = 30000;
    }
    if (this.batchConfig.maxRetries < 0 || this.batchConfig.maxRetries > 3) {
      this.logger.warn(`Invalid max retries ${this.batchConfig.maxRetries}, using default 0`);
      this.batchConfig.maxRetries = 0;
    }
    
    this.logger.log(`Batch config initialized: ${JSON.stringify(this.batchConfig)}`);
  }

  private testSuiteToString(suite: TestSuiteType): string {
    const mapping: Record<TestSuiteType, string> = {
      SYSCALL: 'syscall',
      PROCFS: 'procfs',
      SYSFS: 'sysfs',
      LDK: 'ldk',
    };
    return mapping[suite] || suite;
  }

  private resultToTestResultType(result: string): TestResultType {
    if (result === 'SUCCESS' || result === 'PASS') return TestResultType.PASS;
    if (result === 'FAILED' || result === 'FAIL') return TestResultType.FAIL;
    if (result === 'TIMEOUT') return TestResultType.TIMEOUT;
    if (result === 'NOT_EXECUTED') return TestResultType.UNEXECUTED;
    return TestResultType.UNEXECUTED;
  }

  private stringToIssueType(value: string | undefined): IssueType | undefined {
    if (!value) return undefined;
    const upper = value.toUpperCase();
    if (upper === 'TESTCASE') return IssueType.TESTCASE;
    if (upper === 'VERSION') return IssueType.VERSION;
    if (upper === 'ENVIRONMENT') return IssueType.ENVIRONMENT;
    return undefined;
  }

  async importReports(data: any, userEmail: string) {
    const { reports } = data;
    const importBatchId = `batch_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const batchTaskId = BigInt(Date.now());

    // 获取第一条报告的taskId和version作为批次标识
    const firstReport = reports[0];
    const batchTaskIdFromExcel = firstReport?.taskId || '';
    const batchVersion = firstReport?.version || '';

    this.logger.log(`Importing reports - firstReport: ${JSON.stringify(firstReport)}`);
    this.logger.log(`batchTaskIdFromExcel: ${batchTaskIdFromExcel}, batchVersion: ${batchVersion}`);

    // 每次导入都创建新的taskStatus，使用表格中的taskId
    const taskStatus = await this.prisma.taskStatus.create({
      data: {
        taskId: batchTaskIdFromExcel || `compat_test_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`,
        testType: 'KERNEL_FUNC_MEMORY',
        status: 'COMPLETED',
        createdBy: userEmail,
      },
    });

    this.logger.log(`Created taskStatus with taskId: ${taskStatus.taskId}`);

    const createdReports: any[] = [];
    for (const report of reports) {
      let device = await this.prisma.device.findUnique({
        where: { sn: report.deviceSn || 'COMPAT_TEST_DEFAULT' },
      });

      if (!device) {
        try {
          device = await this.prisma.device.create({
            data: {
              sn: report.deviceSn || 'COMPAT_TEST_DEFAULT',
              executor: 'compat-test-import',
              assetCode: 'COMPAT_TEST',
              deviceName: report.deviceModel || 'Compat Test Device',
              deviceModel: report.deviceModel || 'unknown',
              cpu: 'unknown',
              ram: 'unknown',
              rom: 'unknown',
            },
          });
        } catch (e) {
          device = await this.prisma.device.findUnique({
            where: { sn: report.deviceSn || 'COMPAT_TEST_DEFAULT' },
          });
        }
      }

      let testcase = await this.prisma.testCase.findFirst({
        where: { name: report.testCase, suiteName: this.testSuiteToString(report.testSuite as TestSuiteType) },
      });

      if (!testcase) {
        testcase = await this.prisma.testCase.create({
          data: {
            name: report.testCase || 'unknown',
            suiteName: this.testSuiteToString(report.testSuite as TestSuiteType),
            testType: 'KERNEL_FUNC_MEMORY',
          },
        });
      }

      try {
        const created = await this.prisma.baseTestResult.create({
          data: {
            id: BigInt(Date.now() * 1000 + Math.floor(Math.random() * 1000)),
            task: taskStatus.id,
            version: report.version || 'unknown',
            deviceType: report.deviceModel || 'unknown',
            sn: device?.sn || 'COMPAT_TEST_DEFAULT',
            testcaseId: testcase.id,
            testsuite: this.testSuiteToString(report.testSuite as TestSuiteType),
            testcase: report.testCase,
            log: report.logLink,
            result: this.resultToTestResultType(report.testResult),
            issueType: this.stringToIssueType(report.problemType),
            startTime: new Date(),
            testTime: 0,
            poweroffTimes: 0,
            module: ModuleType.COMPAT_TEST,
          },
        });
        createdReports.push(created);
      } catch (error) {
        this.logger.error(`Failed to import report: ${JSON.stringify(report)}, error: ${error}`);
      }
    }

    this.logger.log(`Imported ${createdReports.length} reports with batch ID: ${importBatchId}`);
    return { success: true, data: { importBatchId, count: createdReports.length, successCount: createdReports.length } };
  }

  private isSyscall(testsuite: string): boolean {
    const lower = testsuite.toLowerCase();
    return lower.includes('syscall');
  }

  private isProcSys(testsuite: string): boolean {
    const lower = testsuite.toLowerCase();
    // 排除syscall，只匹配procfs、sysfs、proc、sys（但不包括syscall）
    if (lower.includes('syscall')) return false;
    return lower.includes('procfs') || lower.includes('sysfs') || 
           lower.includes('proc') || lower.includes('sys');
  }

  private isLdk(testsuite: string): boolean {
    const lower = testsuite.toLowerCase();
    return lower.includes('ldk');
  }

  private isPassed(result: TestResultType | string | null): boolean {
    if (!result) return false;
    return result === TestResultType.PASS || result === 'PASS';
  }

  async getSyscallStatistics() {
    const reports = await this.prisma.baseTestResult.findMany({
      where: { module: ModuleType.COMPAT_TEST },
    });

    const syscallReports = reports.filter(r => this.isSyscall(r.testsuite));
    const total = syscallReports.length;
    const passed = syscallReports.filter(r => this.isPassed(r.result!)).length;
    const failed = total - passed;

    const failureReasonsMap = new Map<string, number>();
    syscallReports.forEach(r => {
      if (!this.isPassed(r.result!) && r.issueType) {
        const count = failureReasonsMap.get(String(r.issueType)) || 0;
        failureReasonsMap.set(String(r.issueType), count + 1);
      }
    });
    const failureReasons = Array.from(failureReasonsMap.entries()).map(([name, value]) => ({ name, value }));

    return {
      total,
      passed,
      success: passed,
      failed,
      passRate: total > 0 ? Math.round((passed / total) * 100) : 0,
      failureReasons,
    };
  }

  async getProcSysStatistics() {
    const reports = await this.prisma.baseTestResult.findMany({
      where: { module: ModuleType.COMPAT_TEST },
    });

    const procSysReports = reports.filter(r => this.isProcSys(r.testsuite));
    const total = procSysReports.length;
    const passed = procSysReports.filter(r => this.isPassed(r.result!)).length;
    const failed = total - passed;

    const failureReasonsMap = new Map<string, number>();
    procSysReports.forEach(r => {
      if (!this.isPassed(r.result!) && r.issueType) {
        const count = failureReasonsMap.get(String(r.issueType)) || 0;
        failureReasonsMap.set(String(r.issueType), count + 1);
      }
    });
    const failureReasons = Array.from(failureReasonsMap.entries()).map(([name, value]) => ({ name, value }));

    return {
      total,
      passed,
      success: passed,
      failed,
      passRate: total > 0 ? Math.round((passed / total) * 100) : 0,
      failureReasons,
    };
  }

  async getLdkStatistics() {
    const reports = await this.prisma.baseTestResult.findMany({
      where: { module: ModuleType.COMPAT_TEST },
    });

    const ldkReports = reports.filter(r => this.isLdk(r.testsuite));
    const total = ldkReports.length;
    const passed = ldkReports.filter(r => this.isPassed(r.result!)).length;
    const failed = total - passed;

    const failureReasonsMap = new Map<string, number>();
    ldkReports.forEach(r => {
      if (!this.isPassed(r.result!) && r.issueType) {
        const count = failureReasonsMap.get(String(r.issueType)) || 0;
        failureReasonsMap.set(String(r.issueType), count + 1);
      }
    });
    const failureReasons = Array.from(failureReasonsMap.entries()).map(([name, value]) => ({ name, value }));

    return {
      total,
      passed,
      success: passed,
      failed,
      passRate: total > 0 ? Math.round((passed / total) * 100) : 0,
      failureReasons,
    };
  }

  async getAllStatistics() {
    const [syscall, procSys, ldk] = await Promise.all([
      this.getSyscallStatistics(),
      this.getProcSysStatistics(),
      this.getLdkStatistics(),
    ]);

    return { syscall, procSys, ldk };
  }

  async getStatisticsByBatch(batchId: string) {
    // 根据batchId（task字段的值）过滤数据
    const reports = await this.prisma.baseTestResult.findMany({
      where: { 
        module: ModuleType.COMPAT_TEST,
        task: BigInt(batchId),
      },
    });

    const total = reports.length;
    const passed = reports.filter(r => this.isPassed(r.result!)).length;
    const failed = total - passed;

    const syscallReports = reports.filter(r => this.isSyscall(r.testsuite));
    const procSysReports = reports.filter(r => this.isProcSys(r.testsuite));
    const ldkReports = reports.filter(r => this.isLdk(r.testsuite));

    const getFailureReasons = (reportList: typeof reports) => {
      const failureReasonsMap = new Map<string, number>();
      reportList.forEach(r => {
        if (!this.isPassed(r.result!) && r.issueType) {
          const count = failureReasonsMap.get(String(r.issueType)) || 0;
          failureReasonsMap.set(String(r.issueType), count + 1);
        }
      });
      return Array.from(failureReasonsMap.entries()).map(([name, value]) => ({ name, value }));
    };

    const syscallPassed = syscallReports.filter(r => this.isPassed(r.result!)).length;
    const procSysPassed = procSysReports.filter(r => this.isPassed(r.result!)).length;
    const ldkPassed = ldkReports.filter(r => this.isPassed(r.result!)).length;

    return {
      total,
      passed,
      success: passed,
      failed,
      passRate: total > 0 ? Math.round((passed / total) * 100) : 0,
      syscall: {
        total: syscallReports.length,
        passed: syscallPassed,
        success: syscallPassed,
        failed: syscallReports.filter(r => !this.isPassed(r.result!)).length,
        passRate: syscallReports.length > 0 ? Math.round((syscallPassed / syscallReports.length) * 100) : 0,
        failureReasons: getFailureReasons(syscallReports),
      },
      procSys: {
        total: procSysReports.length,
        passed: procSysPassed,
        success: procSysPassed,
        failed: procSysReports.filter(r => !this.isPassed(r.result!)).length,
        passRate: procSysReports.length > 0 ? Math.round((procSysPassed / procSysReports.length) * 100) : 0,
        failureReasons: getFailureReasons(procSysReports),
      },
      ldk: {
        total: ldkReports.length,
        passed: ldkPassed,
        success: ldkPassed,
        failed: ldkReports.filter(r => !this.isPassed(r.result!)).length,
        passRate: ldkReports.length > 0 ? Math.round((ldkPassed / ldkReports.length) * 100) : 0,
        failureReasons: getFailureReasons(ldkReports),
      },
    };
  }

  async getImportBatches() {
    const reports = await this.prisma.baseTestResult.findMany({
      where: { module: ModuleType.COMPAT_TEST },
      orderBy: { startTime: 'desc' },
      include: {
        job: {
          select: {
            taskId: true,
          },
        },
      },
    });

    const batchMap = new Map<string, { count: number; firstImport: Date; lastImport: Date; version: string; taskId: string }>();
    reports.forEach(r => {
      const batchId = String(r.task);
      const existing = batchMap.get(batchId);
      if (existing) {
        existing.count++;
        if (r.startTime! < existing.firstImport) existing.firstImport = r.startTime!;
        if (r.startTime! > existing.lastImport) existing.lastImport = r.startTime!;
      } else {
        batchMap.set(batchId, {
          count: 1,
          firstImport: r.startTime!,
          lastImport: r.startTime!,
          version: r.version,
          taskId: r.job?.taskId || '',
        });
      }
    });

    return Array.from(batchMap.entries()).map(([batchId, data]) => ({
      batchId,
      count: data.count,
      firstImport: data.firstImport,
      lastImport: data.lastImport,
      version: data.version,
      taskId: data.taskId,
    }));
  }

  async getReportsByBatchId(batchId: string) {
    return this.prisma.baseTestResult.findMany({
      where: { 
        task: BigInt(batchId),
        module: ModuleType.COMPAT_TEST,
      },
      orderBy: { startTime: 'desc' },
    });
  }

  async deleteBatch(batchId: string) {
    const result = await this.prisma.baseTestResult.deleteMany({
      where: { 
        task: BigInt(batchId),
        module: ModuleType.COMPAT_TEST,
      },
    });
    return { success: true, deletedCount: result.count };
  }

  async getLatestSyscallCoverage() {
    const latestStats = await this.prisma.compatCoverage.findFirst({
      where: {
        coverageType: CoverageType.SYSCALL,
        totalCount: { not: null },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!latestStats) {
      return {
        totalSyscalls: 0,
        coveredSyscalls: 0,
        coverageRate: 0,
        importBatchId: null,
        createdAt: null,
      };
    }

    return {
      totalSyscalls: latestStats.totalCount,
      coveredSyscalls: latestStats.coveredCount,
      coverageRate: latestStats.coverageRate,
      importBatchId: latestStats.importBatchId,
      createdAt: latestStats.createdAt,
    };
  }

  async getLatestProcSysCoverage() {
    const latestStats = await this.prisma.compatCoverage.findFirst({
      where: {
        coverageType: CoverageType.PROCSYS,
        totalCount: { not: null },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!latestStats) {
      return {
        totalPaths: 0,
        coveredPaths: 0,
        coverageRate: 0,
        importBatchId: null,
        createdAt: null,
      };
    }

    return {
      totalPaths: latestStats.totalCount,
      coveredPaths: latestStats.coveredCount,
      coverageRate: latestStats.coverageRate,
      importBatchId: latestStats.importBatchId,
      createdAt: latestStats.createdAt,
    };
  }

  async getLatestLdkCoverage() {
    const latestStats = await this.prisma.compatCoverage.findFirst({
      where: {
        coverageType: CoverageType.LDK,
        totalCount: { not: null },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!latestStats) {
      return {
        totalKapis: 0,
        coveredKapis: 0,
        coverageRate: 0,
        importBatchId: null,
        createdAt: null,
      };
    }

    return {
      totalKapis: latestStats.totalCount,
      coveredKapis: latestStats.coveredCount,
      coverageRate: latestStats.coverageRate,
      importBatchId: latestStats.importBatchId,
      createdAt: latestStats.createdAt,
    };
  }

  async getSyscallCoverageHistory(days: number) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const stats = await this.prisma.compatCoverage.findMany({
      where: {
        coverageType: CoverageType.SYSCALL,
        totalCount: { not: null },
        createdAt: { gte: startDate },
      },
      orderBy: { createdAt: 'asc' },
    });

    return stats.map((s, index) => ({
      date: s.createdAt.toISOString().slice(0, 16).replace('T', ' '),
      coverageRate: s.coverageRate,
      totalSyscalls: s.totalCount,
      coveredSyscalls: s.coveredCount,
      batchIndex: index + 1,
    }));
  }

  async getProcSysCoverageHistory(days: number) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const stats = await this.prisma.compatCoverage.findMany({
      where: {
        coverageType: CoverageType.PROCSYS,
        totalCount: { not: null },
        createdAt: { gte: startDate },
      },
      orderBy: { createdAt: 'asc' },
    });

    return stats.map((s, index) => ({
      date: s.createdAt.toISOString().slice(0, 16).replace('T', ' '),
      coverageRate: s.coverageRate,
      totalPaths: s.totalCount,
      coveredPaths: s.coveredCount,
      batchIndex: index + 1,
    }));
  }

  async getLdkCoverageHistory(days: number) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const stats = await this.prisma.compatCoverage.findMany({
      where: {
        coverageType: CoverageType.LDK,
        totalCount: { not: null },
        createdAt: { gte: startDate },
      },
      orderBy: { createdAt: 'asc' },
    });

    return stats.map((s, index) => ({
      date: s.createdAt.toISOString().slice(0, 16).replace('T', ' '),
      coverageRate: s.coverageRate,
      totalKapis: s.totalCount,
      coveredKapis: s.coveredCount,
      batchIndex: index + 1,
    }));
  }

  async importSyscallCoverage(data: any, userEmail: string) {
    const { data: items } = data;
    const importBatchId = `batch_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const startTime = Date.now();

    // 数据验证
    if (!items || !Array.isArray(items)) {
      this.logger.error('Invalid data format: items is not an array');
      return {
        success: false,
        message: 'Invalid data format: items must be an array',
      };
    }

    if (items.length === 0) {
      this.logger.error('No data to import');
      return {
        success: false,
        message: 'No data to import',
      };
    }

    // 验证数据项格式
    const invalidItems = items.filter(item => 
      !item || 
      typeof item.syscallName !== 'string' || 
      typeof item.parameter !== 'string' ||
      typeof item.isCovered !== 'boolean'
    );
    
    if (invalidItems.length > 0) {
      this.logger.error(`Found ${invalidItems.length} invalid items`);
      this.logger.debug('Sample invalid items:', invalidItems.slice(0, 3));
      return {
        success: false,
        message: `Found ${invalidItems.length} invalid items. Each item must have syscallName (string), parameter (string), and isCovered (boolean)`,
      };
    }

    let totalSyscalls = 0;
    let coveredSyscalls = 0;
    let successCount = 0;
    let failedCount = 0;
    const errors: any[] = [];

    // 计算批次数量
    const totalBatches = Math.ceil(items.length / this.batchConfig.batchSize);
    this.logger.log(`Starting syscall coverage import: ${items.length} records, ${totalBatches} batches, batch size: ${this.batchConfig.batchSize}`);

    // 分批处理数据
    for (let i = 0; i < items.length; i += this.batchConfig.batchSize) {
      const batchNumber = Math.floor(i / this.batchConfig.batchSize) + 1;
      const batch = items.slice(i, i + this.batchConfig.batchSize);
      
      try {
        // 准备批量插入数据
        const batchData = batch.map(item => ({
          coverageType: CoverageType.SYSCALL,
          syscallName: item.syscallName,
          parameter: item.parameter,
          parameterOption: item.parameterOption || null,
          isCovered: item.isCovered,
          importBatchId,
          importedBy: userEmail,
        }));

        // 使用createMany批量插入
        const result = await this.prisma.compatCoverage.createMany({
          data: batchData,
          skipDuplicates: true,
        });

        successCount += result.count;
        totalSyscalls += batch.length;
        coveredSyscalls += batch.filter(item => item.isCovered).length;

        // 记录进度日志
        const elapsed = Date.now() - startTime;
        this.logger.log(`Batch ${batchNumber}/${totalBatches} completed: ${result.count} records inserted, elapsed: ${elapsed}ms`);
      } catch (error) {
        failedCount += batch.length;
        const errorMsg = `Batch ${batchNumber}/${totalBatches} failed: ${error}`;
        this.logger.error(errorMsg);
        errors.push({
          batch: batchNumber,
          error: String(error),
          count: batch.length,
        });
      }
    }

    // 创建统计记录
    const previousStats = await this.prisma.compatCoverage.findFirst({
      where: {
        coverageType: CoverageType.SYSCALL,
        totalCount: { not: null },
      },
      orderBy: { createdAt: 'desc' },
    });

    const coverageRate = totalSyscalls > 0 ? coveredSyscalls / totalSyscalls : 0;
    const previousCoverage = previousStats?.coverageRate || null;
    const coverageChange = previousCoverage !== null ? coverageRate - previousCoverage : null;
    const duration = Date.now() - startTime;

    await this.prisma.compatCoverage.create({
      data: {
        coverageType: CoverageType.SYSCALL,
        importBatchId,
        totalCount: totalSyscalls,
        coveredCount: coveredSyscalls,
        coverageRate,
        previousCoverage,
        coverageChange,
        importedBy: userEmail,
        duration,
      },
    });

    this.logger.log(`Syscall coverage import completed: ${successCount} success, ${failedCount} failed, duration: ${duration}ms`);

    // 返回结果
    if (failedCount > 0) {
      return {
        success: false,
        data: {
          importBatchId,
          count: successCount,
          failedCount,
          coverageRate,
          duration,
          errors,
        },
        message: `Import partially failed: ${successCount} success, ${failedCount} failed`,
      };
    }

    return {
      success: true,
      data: {
        importBatchId,
        count: successCount,
        coverageRate,
        duration,
      },
    };
  }

  async importProcSysCoverage(data: any, userEmail: string) {
    const { data: items } = data;
    const importBatchId = `batch_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const startTime = Date.now();

    let totalPaths = 0;
    let coveredPaths = 0;
    let successCount = 0;
    let failedCount = 0;
    const errors: any[] = [];

    // 计算批次数量
    const totalBatches = Math.ceil(items.length / this.batchConfig.batchSize);
    this.logger.log(`Starting proc/sys coverage import: ${items.length} records, ${totalBatches} batches, batch size: ${this.batchConfig.batchSize}`);

    // 分批处理数据
    for (let i = 0; i < items.length; i += this.batchConfig.batchSize) {
      const batchNumber = Math.floor(i / this.batchConfig.batchSize) + 1;
      const batch = items.slice(i, i + this.batchConfig.batchSize);
      
      try {
        // 准备批量插入数据
        const batchData = batch.map(item => ({
          coverageType: CoverageType.PROCSYS,
          path: item.path,
          isCovered: item.isCovered,
          importBatchId,
          importedBy: userEmail,
        }));

        // 使用createMany批量插入
        const result = await this.prisma.compatCoverage.createMany({
          data: batchData,
          skipDuplicates: true,
        });

        successCount += result.count;
        totalPaths += batch.length;
        coveredPaths += batch.filter(item => item.isCovered).length;

        // 记录进度日志
        const elapsed = Date.now() - startTime;
        this.logger.log(`Batch ${batchNumber}/${totalBatches} completed: ${result.count} records inserted, elapsed: ${elapsed}ms`);
      } catch (error) {
        failedCount += batch.length;
        const errorMsg = `Batch ${batchNumber}/${totalBatches} failed: ${error}`;
        this.logger.error(errorMsg);
        errors.push({
          batch: batchNumber,
          error: String(error),
          count: batch.length,
        });
      }
    }

    // 创建统计记录
    const previousStats = await this.prisma.compatCoverage.findFirst({
      where: {
        coverageType: CoverageType.PROCSYS,
        totalCount: { not: null },
      },
      orderBy: { createdAt: 'desc' },
    });

    const coverageRate = totalPaths > 0 ? coveredPaths / totalPaths : 0;
    const previousCoverage = previousStats?.coverageRate || null;
    const coverageChange = previousCoverage !== null ? coverageRate - previousCoverage : null;
    const duration = Date.now() - startTime;

    await this.prisma.compatCoverage.create({
      data: {
        coverageType: CoverageType.PROCSYS,
        importBatchId,
        totalCount: totalPaths,
        coveredCount: coveredPaths,
        coverageRate,
        previousCoverage,
        coverageChange,
        importedBy: userEmail,
        duration,
      },
    });

    this.logger.log(`Proc/sys coverage import completed: ${successCount} success, ${failedCount} failed, duration: ${duration}ms`);

    // 返回结果
    if (failedCount > 0) {
      return {
        success: false,
        data: {
          importBatchId,
          count: successCount,
          failedCount,
          coverageRate,
          duration,
          errors,
        },
        message: `Import partially failed: ${successCount} success, ${failedCount} failed`,
      };
    }

    return {
      success: true,
      data: {
        importBatchId,
        count: successCount,
        coverageRate,
        duration,
      },
    };
  }

  async importLdkCoverage(data: any, userEmail: string) {
    const { data: items } = data;
    const importBatchId = `batch_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
    const startTime = Date.now();

    let totalKapis = 0;
    let coveredKapis = 0;
    let successCount = 0;
    let failedCount = 0;
    const errors: any[] = [];

    // 计算批次数量
    const totalBatches = Math.ceil(items.length / this.batchConfig.batchSize);
    this.logger.log(`Starting ldk coverage import: ${items.length} records, ${totalBatches} batches, batch size: ${this.batchConfig.batchSize}`);

    // 分批处理数据
    for (let i = 0; i < items.length; i += this.batchConfig.batchSize) {
      const batchNumber = Math.floor(i / this.batchConfig.batchSize) + 1;
      const batch = items.slice(i, i + this.batchConfig.batchSize);
      
      try {
        // 准备批量插入数据
        const batchData = batch.map(item => ({
          coverageType: CoverageType.LDK,
          kapi: item.kapi,
          isCovered: item.isCovered,
          importBatchId,
          importedBy: userEmail,
        }));

        // 使用createMany批量插入
        const result = await this.prisma.compatCoverage.createMany({
          data: batchData,
          skipDuplicates: true,
        });

        successCount += result.count;
        totalKapis += batch.length;
        coveredKapis += batch.filter(item => item.isCovered).length;

        // 记录进度日志
        const elapsed = Date.now() - startTime;
        this.logger.log(`Batch ${batchNumber}/${totalBatches} completed: ${result.count} records inserted, elapsed: ${elapsed}ms`);
      } catch (error) {
        failedCount += batch.length;
        const errorMsg = `Batch ${batchNumber}/${totalBatches} failed: ${error}`;
        this.logger.error(errorMsg);
        errors.push({
          batch: batchNumber,
          error: String(error),
          count: batch.length,
        });
      }
    }

    // 创建统计记录
    const previousStats = await this.prisma.compatCoverage.findFirst({
      where: {
        coverageType: CoverageType.LDK,
        totalCount: { not: null },
      },
      orderBy: { createdAt: 'desc' },
    });

    const coverageRate = totalKapis > 0 ? coveredKapis / totalKapis : 0;
    const previousCoverage = previousStats?.coverageRate || null;
    const coverageChange = previousCoverage !== null ? coverageRate - previousCoverage : null;
    const duration = Date.now() - startTime;

    await this.prisma.compatCoverage.create({
      data: {
        coverageType: CoverageType.LDK,
        importBatchId,
        totalCount: totalKapis,
        coveredCount: coveredKapis,
        coverageRate,
        previousCoverage,
        coverageChange,
        importedBy: userEmail,
        duration,
      },
    });

    this.logger.log(`Ldk coverage import completed: ${successCount} success, ${failedCount} failed, duration: ${duration}ms`);

    // 返回结果
    if (failedCount > 0) {
      return {
        success: false,
        data: {
          importBatchId,
          count: successCount,
          failedCount,
          coverageRate,
          duration,
          errors,
        },
        message: `Import partially failed: ${successCount} success, ${failedCount} failed`,
      };
    }

    return {
      success: true,
      data: {
        importBatchId,
        count: successCount,
        coverageRate,
        duration,
      },
    };
  }
}
