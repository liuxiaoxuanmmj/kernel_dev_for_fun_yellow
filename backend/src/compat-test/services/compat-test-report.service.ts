import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { TestResultType, ModuleType, IssueType } from '../../../generated/prisma/index.js';

type TestSuiteType = 'SYSCALL' | 'PROCFS' | 'SYSFS' | 'LDK';

@Injectable()
export class CompatTestReportService {
  private readonly logger = new Logger(CompatTestReportService.name);

  constructor(private readonly prisma: PrismaService) {}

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

    let taskStatus = await this.prisma.taskStatus.findFirst({
      where: { testType: 'CIDA' },
      orderBy: { id: 'desc' },
    });

    if (!taskStatus) {
      taskStatus = await this.prisma.taskStatus.create({
        data: {
          taskId: batchTaskId.toString(),
          testType: 'CIDA',
          status: 'COMPLETED',
          createdBy: userEmail,
        },
      });
    }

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
            testType: 'CIDA',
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
    return lower.includes('proc') || lower.includes('sys') || 
           lower.includes('procfs') || lower.includes('sysfs');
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
    const reports = await this.prisma.baseTestResult.findMany({
      where: { module: ModuleType.COMPAT_TEST },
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
    });

    const batchMap = new Map<string, { count: number; firstImport: Date; lastImport: Date }>();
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
        });
      }
    });

    return Array.from(batchMap.entries()).map(([batchId, data]) => ({
      batchId,
      count: data.count,
      firstImport: data.firstImport,
      lastImport: data.lastImport,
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
    const latestStats = await this.prisma.syscallCoverageStats.findFirst({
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
      totalSyscalls: latestStats.totalSyscalls,
      coveredSyscalls: latestStats.coveredSyscalls,
      coverageRate: latestStats.coverageRate,
      importBatchId: latestStats.importBatchId,
      createdAt: latestStats.createdAt,
    };
  }

  async getLatestProcSysCoverage() {
    const latestStats = await this.prisma.procSysCoverageStats.findFirst({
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
      totalPaths: latestStats.totalPaths,
      coveredPaths: latestStats.coveredPaths,
      coverageRate: latestStats.coverageRate,
      importBatchId: latestStats.importBatchId,
      createdAt: latestStats.createdAt,
    };
  }

  async getLatestLdkCoverage() {
    const latestStats = await this.prisma.ldkCoverageStats.findFirst({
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
      totalKapis: latestStats.totalKapis,
      coveredKapis: latestStats.coveredKapis,
      coverageRate: latestStats.coverageRate,
      importBatchId: latestStats.importBatchId,
      createdAt: latestStats.createdAt,
    };
  }

  async getSyscallCoverageHistory(days: number) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const stats = await this.prisma.syscallCoverageStats.findMany({
      where: { createdAt: { gte: startDate } },
      orderBy: { createdAt: 'asc' },
    });

    return stats.map((s, index) => ({
      date: s.createdAt.toISOString().slice(0, 16).replace('T', ' '),
      coverageRate: s.coverageRate,
      totalSyscalls: s.totalSyscalls,
      coveredSyscalls: s.coveredSyscalls,
      batchIndex: index + 1,
    }));
  }

  async getProcSysCoverageHistory(days: number) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const stats = await this.prisma.procSysCoverageStats.findMany({
      where: { createdAt: { gte: startDate } },
      orderBy: { createdAt: 'asc' },
    });

    return stats.map((s, index) => ({
      date: s.createdAt.toISOString().slice(0, 16).replace('T', ' '),
      coverageRate: s.coverageRate,
      totalPaths: s.totalPaths,
      coveredPaths: s.coveredPaths,
      batchIndex: index + 1,
    }));
  }

  async getLdkCoverageHistory(days: number) {
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);

    const stats = await this.prisma.ldkCoverageStats.findMany({
      where: { createdAt: { gte: startDate } },
      orderBy: { createdAt: 'asc' },
    });

    return stats.map((s, index) => ({
      date: s.createdAt.toISOString().slice(0, 16).replace('T', ' '),
      coverageRate: s.coverageRate,
      totalKapis: s.totalKapis,
      coveredKapis: s.coveredKapis,
      batchIndex: index + 1,
    }));
  }

  async importSyscallCoverage(data: any, userEmail: string) {
    const { data: items } = data;
    const importBatchId = `batch_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

    let totalSyscalls = 0;
    let coveredSyscalls = 0;

    for (const item of items) {
      await this.prisma.syscallCoverage.create({
        data: {
          syscallName: item.syscallName,
          parameter: item.parameter,
          parameterOption: item.parameterOption || null,
          isCovered: item.isCovered,
          importBatchId,
          importedBy: userEmail,
        },
      });
      totalSyscalls++;
      if (item.isCovered) coveredSyscalls++;
    }

    const previousStats = await this.prisma.syscallCoverageStats.findFirst({
      orderBy: { createdAt: 'desc' },
    });

    const coverageRate = totalSyscalls > 0 ? coveredSyscalls / totalSyscalls : 0;
    const previousCoverage = previousStats?.coverageRate || null;
    const coverageChange = previousCoverage !== null ? coverageRate - previousCoverage : null;

    await this.prisma.syscallCoverageStats.create({
      data: {
        importBatchId,
        totalSyscalls,
        coveredSyscalls,
        coverageRate,
        previousCoverage,
        coverageChange,
        importedBy: userEmail,
      },
    });

    this.logger.log(`Imported ${items.length} syscall coverage records with batch ID: ${importBatchId}`);
    return { success: true, data: { importBatchId, count: items.length, coverageRate } };
  }

  async importProcSysCoverage(data: any, userEmail: string) {
    const { data: items } = data;
    const importBatchId = `batch_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

    let totalPaths = 0;
    let coveredPaths = 0;

    for (const item of items) {
      await this.prisma.procSysCoverage.create({
        data: {
          path: item.path,
          isCovered: item.isCovered,
          importBatchId,
          importedBy: userEmail,
        },
      });
      totalPaths++;
      if (item.isCovered) coveredPaths++;
    }

    const previousStats = await this.prisma.procSysCoverageStats.findFirst({
      orderBy: { createdAt: 'desc' },
    });

    const coverageRate = totalPaths > 0 ? coveredPaths / totalPaths : 0;
    const previousCoverage = previousStats?.coverageRate || null;
    const coverageChange = previousCoverage !== null ? coverageRate - previousCoverage : null;

    await this.prisma.procSysCoverageStats.create({
      data: {
        importBatchId,
        totalPaths,
        coveredPaths,
        coverageRate,
        previousCoverage,
        coverageChange,
        importedBy: userEmail,
      },
    });

    this.logger.log(`Imported ${items.length} proc/sys coverage records with batch ID: ${importBatchId}`);
    return { success: true, data: { importBatchId, count: items.length, coverageRate } };
  }

  async importLdkCoverage(data: any, userEmail: string) {
    const { data: items } = data;
    const importBatchId = `batch_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

    let totalKapis = 0;
    let coveredKapis = 0;

    for (const item of items) {
      await this.prisma.ldkCoverage.create({
        data: {
          kapi: item.kapi,
          isCovered: item.isCovered,
          importBatchId,
          importedBy: userEmail,
        },
      });
      totalKapis++;
      if (item.isCovered) coveredKapis++;
    }

    const previousStats = await this.prisma.ldkCoverageStats.findFirst({
      orderBy: { createdAt: 'desc' },
    });

    const coverageRate = totalKapis > 0 ? coveredKapis / totalKapis : 0;
    const previousCoverage = previousStats?.coverageRate || null;
    const coverageChange = previousCoverage !== null ? coverageRate - previousCoverage : null;

    await this.prisma.ldkCoverageStats.create({
      data: {
        importBatchId,
        totalKapis,
        coveredKapis,
        coverageRate,
        previousCoverage,
        coverageChange,
        importedBy: userEmail,
      },
    });

    this.logger.log(`Imported ${items.length} ldk coverage records with batch ID: ${importBatchId}`);
    return { success: true, data: { importBatchId, count: items.length, coverageRate } };
  }
}
