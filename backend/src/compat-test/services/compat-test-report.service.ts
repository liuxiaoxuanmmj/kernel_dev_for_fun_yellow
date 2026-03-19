import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';
import { CompatTestSuite, CompatTestStatus } from '../../../generated/prisma/index.js';

@Injectable()
export class CompatTestReportService {
  private readonly logger = new Logger(CompatTestReportService.name);

  constructor(private readonly prisma: PrismaService) {}

  async importReports(data: any, userEmail: string) {
    const { reports } = data;
    const importBatchId = `batch_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

    const createdReports: any[] = [];
    for (const report of reports) {
      const created = await this.prisma.compatTestReport.create({
        data: {
          taskId: report.taskId || importBatchId,
          version: report.version || 'unknown',
          deviceModel: report.deviceModel || 'unknown',
          deviceSn: report.deviceSn || 'unknown',
          testSuite: report.testSuite as CompatTestSuite,
          testCase: report.testCase,
          logLink: report.logLink,
          testResult: report.testResult as CompatTestStatus,
          problemType: report.problemType,
          importBatchId,
          importedBy: userEmail,
        },
      });
      createdReports.push(created);
    }

    this.logger.log(`Imported ${createdReports.length} reports with batch ID: ${importBatchId}`);
    return { success: true, data: { importBatchId, count: createdReports.length } };
  }

  async getSyscallStatistics() {
    const reports = await this.prisma.compatTestReport.findMany({
      where: { testSuite: CompatTestSuite.SYSCALL },
    });

    const total = reports.length;
    const success = reports.filter(r => r.testResult === CompatTestStatus.SUCCESS).length;
    const failed = reports.filter(r => r.testResult === CompatTestStatus.FAILED).length;
    const timeout = reports.filter(r => r.testResult === CompatTestStatus.TIMEOUT).length;
    const notExecuted = reports.filter(r => r.testResult === CompatTestStatus.NOT_EXECUTED).length;

    const failureReasonsMap = new Map<string, number>();
    reports.forEach(r => {
      if (r.testResult !== CompatTestStatus.SUCCESS && r.problemType) {
        const count = failureReasonsMap.get(r.problemType) || 0;
        failureReasonsMap.set(r.problemType, count + 1);
      }
    });
    const failureReasons = Array.from(failureReasonsMap.entries()).map(([name, value]) => ({ name, value }));

    return {
      total,
      success,
      failed,
      passRate: total > 0 ? Math.round((success / total) * 100) : 0,
      failureReasons,
    };
  }

  async getProcSysStatistics() {
    const reports = await this.prisma.compatTestReport.findMany({
      where: { testSuite: { in: [CompatTestSuite.PROCFS, CompatTestSuite.SYSFS] } },
    });

    const total = reports.length;
    const success = reports.filter(r => r.testResult === CompatTestStatus.SUCCESS).length;
    const failed = reports.filter(r => r.testResult === CompatTestStatus.FAILED).length;
    const timeout = reports.filter(r => r.testResult === CompatTestStatus.TIMEOUT).length;
    const notExecuted = reports.filter(r => r.testResult === CompatTestStatus.NOT_EXECUTED).length;

    const failureReasonsMap = new Map<string, number>();
    reports.forEach(r => {
      if (r.testResult !== CompatTestStatus.SUCCESS && r.problemType) {
        const count = failureReasonsMap.get(r.problemType) || 0;
        failureReasonsMap.set(r.problemType, count + 1);
      }
    });
    const failureReasons = Array.from(failureReasonsMap.entries()).map(([name, value]) => ({ name, value }));

    return {
      total,
      success,
      failed,
      passRate: total > 0 ? Math.round((success / total) * 100) : 0,
      failureReasons,
    };
  }

  async getLdkStatistics() {
    const reports = await this.prisma.compatTestReport.findMany({
      where: { testSuite: CompatTestSuite.LDK },
    });

    const total = reports.length;
    const success = reports.filter(r => r.testResult === CompatTestStatus.SUCCESS).length;
    const failed = reports.filter(r => r.testResult === CompatTestStatus.FAILED).length;
    const timeout = reports.filter(r => r.testResult === CompatTestStatus.TIMEOUT).length;
    const notExecuted = reports.filter(r => r.testResult === CompatTestStatus.NOT_EXECUTED).length;

    const failureReasonsMap = new Map<string, number>();
    reports.forEach(r => {
      if (r.testResult !== CompatTestStatus.SUCCESS && r.problemType) {
        const count = failureReasonsMap.get(r.problemType) || 0;
        failureReasonsMap.set(r.problemType, count + 1);
      }
    });
    const failureReasons = Array.from(failureReasonsMap.entries()).map(([name, value]) => ({ name, value }));

    return {
      total,
      success,
      failed,
      passRate: total > 0 ? Math.round((success / total) * 100) : 0,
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
    const reports = await this.prisma.compatTestReport.findMany({
      where: { importBatchId: batchId },
    });

    const total = reports.length;
    const success = reports.filter(r => r.testResult === CompatTestStatus.SUCCESS).length;
    const failed = reports.filter(r => r.testResult === CompatTestStatus.FAILED).length;

    const syscallReports = reports.filter(r => r.testSuite === CompatTestSuite.SYSCALL);
    const procSysReports = reports.filter(r => r.testSuite === CompatTestSuite.PROCFS || r.testSuite === CompatTestSuite.SYSFS);
    const ldkReports = reports.filter(r => r.testSuite === CompatTestSuite.LDK);

    const getFailureReasons = (reportList: typeof reports) => {
      const failureReasonsMap = new Map<string, number>();
      reportList.forEach(r => {
        if (r.testResult !== CompatTestStatus.SUCCESS && r.problemType) {
          const count = failureReasonsMap.get(r.problemType) || 0;
          failureReasonsMap.set(r.problemType, count + 1);
        }
      });
      return Array.from(failureReasonsMap.entries()).map(([name, value]) => ({ name, value }));
    };

    const syscallSuccess = syscallReports.filter(r => r.testResult === CompatTestStatus.SUCCESS).length;
    const procSysSuccess = procSysReports.filter(r => r.testResult === CompatTestStatus.SUCCESS).length;
    const ldkSuccess = ldkReports.filter(r => r.testResult === CompatTestStatus.SUCCESS).length;

    return {
      total,
      success,
      failed,
      passRate: total > 0 ? Math.round((success / total) * 100) : 0,
      syscall: {
        total: syscallReports.length,
        success: syscallSuccess,
        failed: syscallReports.filter(r => r.testResult === CompatTestStatus.FAILED).length,
        passRate: syscallReports.length > 0 ? Math.round((syscallSuccess / syscallReports.length) * 100) : 0,
        failureReasons: getFailureReasons(syscallReports),
      },
      procSys: {
        total: procSysReports.length,
        success: procSysSuccess,
        failed: procSysReports.filter(r => r.testResult === CompatTestStatus.FAILED).length,
        passRate: procSysReports.length > 0 ? Math.round((procSysSuccess / procSysReports.length) * 100) : 0,
        failureReasons: getFailureReasons(procSysReports),
      },
      ldk: {
        total: ldkReports.length,
        success: ldkSuccess,
        failed: ldkReports.filter(r => r.testResult === CompatTestStatus.FAILED).length,
        passRate: ldkReports.length > 0 ? Math.round((ldkSuccess / ldkReports.length) * 100) : 0,
        failureReasons: getFailureReasons(ldkReports),
      },
    };
  }

  async getImportBatches() {
    const batches = await this.prisma.compatTestReport.groupBy({
      by: ['importBatchId'],
      _count: { id: true },
      _min: { createdAt: true },
      _max: { createdAt: true },
    });

    return batches.map(b => ({
      batchId: b.importBatchId,
      count: b._count.id,
      firstImport: b._min.createdAt,
      lastImport: b._max.createdAt,
    }));
  }

  async getReportsByBatchId(batchId: string) {
    return this.prisma.compatTestReport.findMany({
      where: { importBatchId: batchId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async deleteBatch(batchId: string) {
    const result = await this.prisma.compatTestReport.deleteMany({
      where: { importBatchId: batchId },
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
