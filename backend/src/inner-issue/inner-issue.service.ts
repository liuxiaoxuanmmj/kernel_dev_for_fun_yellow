import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class InnerIssueService {
  constructor(private prisma: PrismaService) {}

  async queryInnerIssues(params: {
    page?: number;
    pageSize?: number;
    task?: string;
    version?: string;
    deviceType?: string;
    sn?: string;
    result?: string;
    issueType?: string;
    testsuite?: string;
    testcase?: string;
  }) {
    const {
      page = 1,
      pageSize = 20,
      task,
      version,
      deviceType,
      sn,
      result,
      issueType,
      testsuite,
      testcase,
    } = params;

    const where: any = {};

    if (task) {
      where.task = BigInt(task);
    }

    if (version) {
      where.version = {
        contains: version,
      };
    }

    if (deviceType) {
      where.deviceType = {
        contains: deviceType,
      };
    }

    if (sn) {
      where.sn = {
        contains: sn,
      };
    }

    if (result) {
      where.result = result;
    }

    if (issueType) {
      where.issueType = issueType;
    }

    if (testsuite) {
      where.testsuite = {
        contains: testsuite,
      };
    }

    if (testcase) {
      where.testcase = {
        contains: testcase,
      };
    }

    const skip = (page - 1) * pageSize;

    const [data, total] = await Promise.all([
      this.prisma.baseTestResult.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: {
          id: 'desc',
        },
        include: {
          innerIssueTrackings: {
            orderBy: {
              createdAt: 'desc',
            },
          },
        },
      }),
      this.prisma.baseTestResult.count({ where }),
    ]);

    const formattedData = data.map((item) => ({
      id: item.id.toString(),
      task: item.task?.toString() || null,
      version: item.version,
      deviceType: item.deviceType,
      sn: item.sn,
      testcaseId: item.testcaseId.toString(),
      testsuite: item.testsuite,
      testcase: item.testcase,
      log: item.log,
      startTime: item.startTime,
      testTime: item.testTime,
      poweroffTimes: item.poweroffTimes,
      result: item.result,
      conclusion: item.conclusion,
      issueType: item.issueType,
      dts: item.dts,
      module: item.module,
      innerIssueTrackings: item.innerIssueTrackings.map((tracking) => ({
        id: tracking.id.toString(),
        handlerName: tracking.handlerName,
        expectedTime: tracking.expectedTime,
        relatedUrl: tracking.relatedUrl,
        issueAbstract: tracking.issueAbstract,
        status: tracking.status,
        remark: tracking.remark,
      })),
    }));

    return {
      data: formattedData,
      total,
      page,
      pageSize,
    };
  }

  async getById(id: string) {
    const result = await this.prisma.baseTestResult.findUnique({
      where: {
        id: BigInt(id),
      },
      include: {
        innerIssueTrackings: {
          orderBy: {
            createdAt: 'desc',
          },
        },
      },
    });

    if (!result) {
      return null;
    }

    return {
      id: result.id.toString(),
      task: result.task?.toString() || null,
      version: result.version,
      deviceType: result.deviceType,
      sn: result.sn,
      testcaseId: result.testcaseId.toString(),
      testsuite: result.testsuite,
      testcase: result.testcase,
      log: result.log,
      startTime: result.startTime,
      testTime: result.testTime,
      poweroffTimes: result.poweroffTimes,
      result: result.result,
      conclusion: result.conclusion,
      issueType: result.issueType,
      dts: result.dts,
      module: result.module,
      innerIssueTrackings: result.innerIssueTrackings.map((tracking) => ({
        id: tracking.id.toString(),
        handlerName: tracking.handlerName,
        expectedTime: tracking.expectedTime,
        relatedUrl: tracking.relatedUrl,
        issueAbstract: tracking.issueAbstract,
        status: tracking.status,
        remark: tracking.remark,
      })),
    };
  }

  async getVersions() {
    const results = await this.prisma.baseTestResult.findMany({
      select: {
        version: true,
      },
      distinct: ['version'],
      orderBy: {
        version: 'desc',
      },
    });
    return results.map((r) => r.version);
  }

  async getDeviceTypes() {
    const results = await this.prisma.baseTestResult.findMany({
      select: {
        deviceType: true,
      },
      distinct: ['deviceType'],
      orderBy: {
        deviceType: 'asc',
      },
    });
    return results.map((r) => r.deviceType);
  }

  async getResults() {
    const results = await this.prisma.baseTestResult.findMany({
      select: {
        result: true,
      },
      distinct: ['result'],
      where: {
        result: {
          not: null,
        },
      },
    });
    return results.map((r) => r.result).filter(Boolean);
  }

  async getIssueTypes() {
    const results = await this.prisma.baseTestResult.findMany({
      select: {
        issueType: true,
      },
      distinct: ['issueType'],
      where: {
        issueType: {
          not: null,
        },
      },
    });
    return results.map((r) => r.issueType).filter(Boolean);
  }

  async getTestsuites() {
    const results = await this.prisma.baseTestResult.findMany({
      select: {
        testsuite: true,
      },
      distinct: ['testsuite'],
      orderBy: {
        testsuite: 'asc',
      },
    });
    return results.map((r) => r.testsuite);
  }

  async getModules() {
    const results = await this.prisma.baseTestResult.findMany({
      select: {
        module: true,
      },
      distinct: ['module'],
    });
    return results.map((r) => r.module);
  }

  async createInnerIssue(data: any, createdBy: string) {
    let testcaseRecord = await this.prisma.testCase.findFirst({
      where: { name: data.testcase || '手动录入' },
    });
    if (!testcaseRecord) {
      testcaseRecord = await this.prisma.testCase.create({
        data: {
          name: data.testcase || '手动录入',
          suiteName: data.testsuite || '手动录入',
        },
      });
    }

    let deviceRecord = await this.prisma.device.findFirst({
      where: { sn: data.sn || '' },
    });
    if (!deviceRecord) {
      deviceRecord = await this.prisma.device.create({
        data: {
          sn: data.sn || '',
          executor: data.executor || '',
          assetCode: '',
          deviceName: '',
          deviceModel: '',
          cpu: '',
          ram: '',
          rom: '',
          status: 'NORMAL',
        },
      });
    } else if (data.executor && deviceRecord.executor !== data.executor) {
      deviceRecord = await this.prisma.device.update({
        where: { sn: data.sn },
        data: {
          executor: data.executor,
        },
      });
    }

    const maxIdResult = await this.prisma.baseTestResult.findFirst({
      orderBy: { id: 'desc' },
      select: { id: true },
    });
    const nextId = maxIdResult ? maxIdResult.id + BigInt(1) : BigInt(1);

    const baseTestResult = await this.prisma.baseTestResult.create({
      data: {
        id: nextId,
        version: data.version || 'unknown',
        deviceType: data.deviceType || 'unknown',
        sn: data.sn || 'MANUAL_ENTRY',
        testcaseId: testcaseRecord.id,
        testsuite: data.testsuite || '手动录入',
        testcase: data.testcase || '手动录入',
        log: data.log || null,
        startTime: new Date(),
        testTime: 0,
        poweroffTimes: 0,
        result: (data.result as any) || 'FAIL',
        issueType: (data.issueType as any) || null,
        module: (data.module as any) || 'FUNCTION',
      },
    });

    const tracking = await this.prisma.innerIssueTracking.create({
      data: {
        baseTestResultId: baseTestResult.id,
        issueAbstract: data.issueAbstract || null,
        handlerName: data.handlerName || null,
        expectedTime: data.expectedTime ? new Date(data.expectedTime) : null,
        relatedUrl: data.relatedUrl || null,
        status: 'PENDING',
        remark: data.remark || null,
      },
    });

    return {
      id: baseTestResult.id.toString(),
      task: baseTestResult.task?.toString() || null,
      version: baseTestResult.version,
      deviceType: baseTestResult.deviceType,
      sn: baseTestResult.sn,
      testcaseId: baseTestResult.testcaseId.toString(),
      testsuite: baseTestResult.testsuite,
      testcase: baseTestResult.testcase,
      log: baseTestResult.log,
      result: baseTestResult.result,
      issueType: baseTestResult.issueType,
      module: baseTestResult.module,
      innerIssueTrackings: [{
        id: tracking.id.toString(),
        handlerName: tracking.handlerName,
        expectedTime: tracking.expectedTime,
        relatedUrl: tracking.relatedUrl,
        issueAbstract: tracking.issueAbstract,
        status: tracking.status,
        remark: tracking.remark,
      }],
    };
  }
}