import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

// 枚举值定义，用于模糊匹配搜索
const IssueTypeEnumValues = ['TESTCASE', 'VERSION', 'ENVIRONMENT', 'PANIC', 'FSCK', 'CONSISTENCY'];
const TestResultTypeEnumValues = ['PASS', 'FAIL', 'SKIP', 'TIMEOUT', 'ERROR', 'RUNNING'];
const ModuleTypeEnumValues = ['KERNEL', 'DRIVER', 'SYSTEM', 'NETWORK', 'STORAGE', 'SECURITY', 'PERFORMANCE', 'OTHER'];
const DeviceStatusEnumValues = ['NORMAL', 'FASTBOOT', 'RECOVERY', 'OFFLINE'];
const VersionTypeEnumValues = ['RELEASE', 'RC', 'BETA', 'ALPHA', 'DAILY'];
const TaskSourceEnumValues = ['PERSONAL', 'VERSION', 'AUTOMATIC', 'MANUAL'];
const TaskStatusEnumValues = ['CREATED', 'SCHEDULED', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED', 'TIMEOUT'];
const TestTypeEnumValues = ['UNIT', 'INTEGRATION', 'SYSTEM', 'PERFORMANCE', 'SECURITY', 'REGRESSION', 'SMOKE', 'SANITY'];

// 枚举字段模糊匹配辅助函数
function filterEnumValues(input: string, enumValues: string[]): string[] {
  const searchTerm = input.toUpperCase().trim();
  return enumValues.filter(value => 
    value.toUpperCase().includes(searchTerm)
  );
}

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
    handlerName?: string;
    status?: string;
    relatedUrl?: string;
    issueAbstract?: string;
    remark?: string;
    expectedTimeStart?: string;
    expectedTimeEnd?: string;
    // BaseTestResult 扩展字段搜索
    btr_startTime?: string;
    btr_testTime?: string;
    btr_poweroffTimes?: string;
    btr_result?: string;
    btr_conclusion?: string;
    btr_issueType?: string;
    btr_dts?: string;
    btr_module?: string;
    // TestCase 关联字段搜索
    tc_name?: string;
    tc_suiteName?: string;
    tc_prefix?: string;
    tc_description?: string;
    tc_cidaId?: string;
    tc_level?: string;
    tc_location?: string;
    tc_timeout?: string;
    tc_owner?: string;
    tc_auto?: string;
    tc_syncAt?: string;
    tc_testType?: string;
    tc_command?: string;
    tc_commandArgs?: string;
    // Device 关联字段搜索
    dv_executor?: string;
    dv_status?: string;
    dv_assetCode?: string;
    dv_deviceName?: string;
    dv_deviceModel?: string;
    dv_cpu?: string;
    dv_ram?: string;
    dv_rom?: string;
    dv_storageDevice?: string;
    dv_ohosVersion?: string;
    dv_internalVersion?: string;
    dv_batteryLevel?: string;
    dv_remark?: string;
    // TaskStatus 关联字段搜索
    ts_taskId?: string;
    ts_taskName?: string;
    ts_versionAlias?: string;
    ts_versionType?: string;
    ts_creatorId?: string;
    ts_creatorName?: string;
    ts_createdBy?: string;
    ts_taskSource?: string;
    ts_scheduleDate?: string;
    ts_status?: string;
    ts_message?: string;
    ts_isLocal?: string;
    ts_testType?: string;
    ts_startedAt?: string;
    ts_constructionId?: string;
    ts_flashVersion?: string;
    ts_logLink?: string;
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
      handlerName,
      status,
      relatedUrl,
      issueAbstract,
      remark,
      expectedTimeStart,
      expectedTimeEnd,
      // BaseTestResult 扩展字段
      btr_startTime,
      btr_testTime,
      btr_poweroffTimes,
      btr_result,
      btr_conclusion,
      btr_issueType,
      btr_dts,
      btr_module,
      // TestCase 关联字段
      tc_name,
      tc_suiteName,
      tc_prefix,
      tc_description,
      tc_cidaId,
      tc_level,
      tc_location,
      tc_timeout,
      tc_owner,
      tc_auto,
      tc_syncAt,
      tc_testType,
      tc_command,
      tc_commandArgs,
      // Device 关联字段
      dv_executor,
      dv_status,
      dv_assetCode,
      dv_deviceName,
      dv_deviceModel,
      dv_cpu,
      dv_ram,
      dv_rom,
      dv_storageDevice,
      dv_ohosVersion,
      dv_internalVersion,
      dv_batteryLevel,
      dv_remark,
      // TaskStatus 关联字段
      ts_taskId,
      ts_taskName,
      ts_versionAlias,
      ts_versionType,
      ts_creatorId,
      ts_creatorName,
      ts_createdBy,
      ts_taskSource,
      ts_scheduleDate,
      ts_status,
      ts_message,
      ts_isLocal,
      ts_testType,
      ts_startedAt,
      ts_constructionId,
      ts_flashVersion,
      ts_logLink,
    } = params;

    const where: any = {};

    // 强制过滤：只显示问题概述包含以下关键词之一的数据
    const allowedIssueKeywords = [
      '发现hisi_logs异常',
      '环境准备异常',
      '一般性异常',
      '设备侧异常',
      '主动退出类异常',
      '功能用例执行失败',
      '发现fsck问题',
      '发现db一致性问题',
      '发现数据一致性问题',
      '发现fsck问题(ext4)',
    ];

    // 组合过滤条件
    const innerIssueConditions: any[] = [
      // 强制过滤：问题概述必须包含允许的关键词
      {
        OR: allowedIssueKeywords.map(keyword => ({
          issueAbstract: {
            contains: keyword,
          },
        })),
      },
    ];

    // 如果有handlerName过滤，添加到条件中
    if (handlerName) {
      innerIssueConditions.push({
        handlerName: { equals: handlerName, mode: 'insensitive' },
      });
    }

    // 如果有status过滤，添加到条件中
    if (status) {
      innerIssueConditions.push({ status });
    }

    where.innerIssueTrackings = {
      some: {
        AND: innerIssueConditions,
      },
    };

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
      where.issueType = { contains: issueType };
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

    // handlerName 和 status 已在前面处理
    // 注意：relatedUrl 和 issueAbstract 的条件会被追加到 innerIssueTrackings.some.AND 中
    
    if (relatedUrl) {
      where.innerIssueTrackings = {
        ...where.innerIssueTrackings,
        some: {
          ...where.innerIssueTrackings?.some,
          relatedUrl: { contains: relatedUrl, mode: 'insensitive' },
        },
      };
    }
    
    if (issueAbstract) {
      console.log('Searching issueAbstract with:', issueAbstract);
      where.innerIssueTrackings = {
        ...where.innerIssueTrackings,
        some: {
          ...where.innerIssueTrackings?.some,
          issueAbstract: { contains: issueAbstract, mode: 'insensitive' },
        },
      };
    }
    
    if (remark) {
      where.innerIssueTrackings = {
        ...where.innerIssueTrackings,
        some: {
          ...where.innerIssueTrackings?.some,
          remark: { contains: remark, mode: 'insensitive' },
        },
      };
    }
    
    if (expectedTimeStart || expectedTimeEnd) {
      const timeConditions: any = {};
      if (expectedTimeStart) timeConditions.gte = new Date(expectedTimeStart);
      if (expectedTimeEnd) timeConditions.lte = new Date(expectedTimeEnd);
      where.innerIssueTrackings = {
        ...where.innerIssueTrackings,
        some: {
          ...where.innerIssueTrackings?.some,
          expectedTime: timeConditions,
        },
      };
    }

    // === BaseTestResult 扩展字段搜索 ===
    if (btr_startTime) {
      where.startTime = { contains: btr_startTime };
    }
    if (btr_testTime) {
      where.testTime = { contains: btr_testTime };
    }
    if (btr_poweroffTimes) {
      where.poweroffTimes = parseInt(btr_poweroffTimes) || 0;
    }
    if (btr_result) {
      const matchedResults = filterEnumValues(btr_result, TestResultTypeEnumValues);
      if (matchedResults.length > 0) {
        where.result = { in: matchedResults };
      }
    }
    if (btr_conclusion) {
      where.conclusion = { contains: btr_conclusion };
    }
    if (btr_issueType) {
      const matchedTypes = filterEnumValues(btr_issueType, IssueTypeEnumValues);
      if (matchedTypes.length > 0) {
        where.issueType = { in: matchedTypes };
      }
    }
    if (btr_dts) {
      where.dts = { contains: btr_dts };
    }
    if (btr_module) {
      const matchedModules = filterEnumValues(btr_module, ModuleTypeEnumValues);
      if (matchedModules.length > 0) {
        where.module = { in: matchedModules };
      }
    }

    // === TestCase 关联字段搜索 ===
    if (tc_name) {
      where.case = { name: { contains: tc_name, mode: 'insensitive' } };
    }
    if (tc_suiteName) {
      where.case = { ...where.case, suiteName: { contains: tc_suiteName, mode: 'insensitive' } };
    }
    if (tc_prefix) {
      where.case = { ...where.case, prefix: { contains: tc_prefix, mode: 'insensitive' } };
    }
    if (tc_description) {
      where.case = { ...where.case, description: { contains: tc_description, mode: 'insensitive' } };
    }
    if (tc_cidaId) {
      where.case = { ...where.case, cidaId: { contains: tc_cidaId, mode: 'insensitive' } };
    }
    if (tc_level) {
      where.case = { ...where.case, level: { contains: tc_level, mode: 'insensitive' } };
    }
    if (tc_location) {
      where.case = { ...where.case, location: { contains: tc_location, mode: 'insensitive' } };
    }
    if (tc_timeout) {
      where.case = { ...where.case, timeout: parseInt(tc_timeout) || 0 };
    }
    if (tc_owner) {
      where.case = { ...where.case, owner: { contains: tc_owner, mode: 'insensitive' } };
    }
    if (tc_auto) {
      where.case = { ...where.case, auto: tc_auto === 'true' };
    }
    if (tc_syncAt) {
      where.case = { ...where.case, syncAt: { contains: tc_syncAt } };
    }
    if (tc_testType) {
      where.case = { ...where.case, testType: { contains: tc_testType, mode: 'insensitive' } };
    }
    if (tc_command) {
      where.case = { ...where.case, command: { contains: tc_command, mode: 'insensitive' } };
    }
    if (tc_commandArgs) {
      where.case = { ...where.case, commandArgs: { contains: tc_commandArgs, mode: 'insensitive' } };
    }

    // === Device 关联字段搜索 ===
    if (dv_executor) {
      where.device = { executor: { contains: dv_executor, mode: 'insensitive' } };
    }
    if (dv_status) {
      const matchedStatus = filterEnumValues(dv_status, DeviceStatusEnumValues);
      if (matchedStatus.length > 0) {
        where.device = { ...where.device, status: { in: matchedStatus } };
      }
    }
    if (dv_assetCode) {
      where.device = { ...where.device, assetCode: { contains: dv_assetCode, mode: 'insensitive' } };
    }
    if (dv_deviceName) {
      where.device = { ...where.device, deviceName: { contains: dv_deviceName, mode: 'insensitive' } };
    }
    if (dv_deviceModel) {
      where.device = { ...where.device, deviceModel: { contains: dv_deviceModel, mode: 'insensitive' } };
    }
    if (dv_cpu) {
      where.device = { ...where.device, cpu: { contains: dv_cpu, mode: 'insensitive' } };
    }
    if (dv_ram) {
      where.device = { ...where.device, ram: { contains: dv_ram, mode: 'insensitive' } };
    }
    if (dv_rom) {
      where.device = { ...where.device, rom: { contains: dv_rom, mode: 'insensitive' } };
    }
    if (dv_storageDevice) {
      where.device = { ...where.device, storageDevice: { contains: dv_storageDevice, mode: 'insensitive' } };
    }
    if (dv_ohosVersion) {
      where.device = { ...where.device, ohosVersion: { contains: dv_ohosVersion, mode: 'insensitive' } };
    }
    if (dv_internalVersion) {
      where.device = { ...where.device, internalVersion: { contains: dv_internalVersion, mode: 'insensitive' } };
    }
    if (dv_batteryLevel) {
      where.device = { ...where.device, batteryLevel: parseInt(dv_batteryLevel) || 0 };
    }
    if (dv_remark) {
      where.device = { ...where.device, remark: { contains: dv_remark, mode: 'insensitive' } };
    }

    // === TaskStatus 关联字段搜索 ===
    if (ts_taskId) {
      where.job = { taskId: { contains: ts_taskId, mode: 'insensitive' } };
    }
    if (ts_taskName) {
      where.job = { ...where.job, taskName: { contains: ts_taskName, mode: 'insensitive' } };
    }
    if (ts_versionAlias) {
      where.job = { ...where.job, versionAlias: { contains: ts_versionAlias, mode: 'insensitive' } };
    }
    if (ts_versionType) {
      const matchedVersionTypes = filterEnumValues(ts_versionType, VersionTypeEnumValues);
      if (matchedVersionTypes.length > 0) {
        where.job = { ...where.job, versionType: { in: matchedVersionTypes } };
      }
    }
    if (ts_creatorId) {
      where.job = { ...where.job, creatorId: { contains: ts_creatorId, mode: 'insensitive' } };
    }
    if (ts_creatorName) {
      where.job = { ...where.job, creatorName: { contains: ts_creatorName, mode: 'insensitive' } };
    }
    if (ts_createdBy) {
      where.job = { ...where.job, createdBy: { contains: ts_createdBy, mode: 'insensitive' } };
    }
    if (ts_taskSource) {
      const matchedTaskSources = filterEnumValues(ts_taskSource, TaskSourceEnumValues);
      if (matchedTaskSources.length > 0) {
        where.job = { ...where.job, taskSource: { in: matchedTaskSources } };
      }
    }
    if (ts_scheduleDate) {
      where.job = { ...where.job, scheduleDate: { contains: ts_scheduleDate } };
    }
    if (ts_status) {
      const matchedStatus = filterEnumValues(ts_status, TaskStatusEnumValues);
      if (matchedStatus.length > 0) {
        where.job = { ...where.job, status: { in: matchedStatus } };
      }
    }
    if (ts_message) {
      where.job = { ...where.job, message: { contains: ts_message, mode: 'insensitive' } };
    }
    if (ts_isLocal) {
      where.job = { ...where.job, isLocal: ts_isLocal === 'true' };
    }
    if (ts_testType) {
      const matchedTestTypes = filterEnumValues(ts_testType, TestTypeEnumValues);
      if (matchedTestTypes.length > 0) {
        where.job = { ...where.job, testType: { in: matchedTestTypes } };
      }
    }
    if (ts_startedAt) {
      where.job = { ...where.job, startedAt: { contains: ts_startedAt } };
    }
    if (ts_constructionId) {
      where.job = { ...where.job, constructionId: { contains: ts_constructionId, mode: 'insensitive' } };
    }
    if (ts_flashVersion) {
      where.job = { ...where.job, flashVersion: { contains: ts_flashVersion, mode: 'insensitive' } };
    }
    if (ts_logLink) {
      where.job = { ...where.job, logLink: { contains: ts_logLink, mode: 'insensitive' } };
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
          job: true,
          device: true,
          case: true,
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
        createdAt: tracking.createdAt,
        updatedAt: tracking.updatedAt,
      })),
      // TestCase 关联数据
      testCase: item.case ? {
        name: item.case.name,
        suiteName: item.case.suiteName,
        prefix: item.case.prefix,
        description: item.case.description,
        cidaId: item.case.cidaId,
        level: item.case.level,
        location: item.case.location,
        timeout: item.case.timeout,
        owner: item.case.owner,
        auto: item.case.auto,
        testType: item.case.testType,
        command: item.case.command,
        commandArgs: item.case.commandArgs,
      } : null,
      // Device 关联数据
      deviceInfo: item.device ? {
        executor: item.device.executor,
        status: item.device.status,
        assetCode: item.device.assetCode,
        deviceName: item.device.deviceName,
        deviceModel: item.device.deviceModel,
        cpu: item.device.cpu,
        ram: item.device.ram,
        rom: item.device.rom,
        storageDevice: item.device.storageDevice,
        ohosVersion: item.device.ohosVersion,
        internalVersion: item.device.internalVersion,
        batteryLevel: item.device.batteryLevel,
      } : null,
      // TaskStatus 关联数据
      taskInfo: item.job ? {
        taskId: item.job.taskId,
        taskName: item.job.taskName,
        versionAlias: item.job.versionAlias,
        versionType: item.job.versionType,
        creatorName: item.job.creatorName,
        taskSource: item.job.taskSource,
        status: item.job.status,
        message: item.job.message,
        isLocal: item.job.isLocal,
        testType: item.job.testType,
      } : null,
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
        version: data.version || '',
        deviceType: data.deviceType || '',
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

    // 默认处理人关键词映射配置
    const handlerKeywordMap: { keywords: string[]; handlerName: string }[] = [
      {
        keywords: [
          '发现hisi_logs异常',
          '环境准备异常',
          '一般性异常',
          '设备侧异常',
          '主动退出类异常',
          '功能用例执行失败',
        ],
        handlerName: '王春福',
      },
      {
        keywords: [
          '发现fsck问题',
          '发现db一致性问题',
          '发现数据一致性问题',
        ],
        handlerName: '冯宇波',
      },
      {
        keywords: [
          '发现fsck问题(ext4)',
        ],
        handlerName: '高雷',
      },
    ];

    let finalHandlerName = data.handlerName;

    // 检查是否需要设置默认处理人
    if (!finalHandlerName && data.issueAbstract) {
      const issueAbstractLower = data.issueAbstract.toLowerCase();
      
      // 将所有关键词展开并按长度从长到短排序，确保更具体的关键词优先匹配
      const allKeywordsWithHandler = handlerKeywordMap.flatMap(({ keywords, handlerName }) =>
        keywords.map(keyword => ({ keyword, handlerName }))
      ).sort((a, b) => b.keyword.length - a.keyword.length);

      for (const { keyword, handlerName } of allKeywordsWithHandler) {
        if (issueAbstractLower.includes(keyword.toLowerCase())) {
          finalHandlerName = handlerName;
          break;
        }
      }
    }

    const tracking = await this.prisma.innerIssueTracking.create({
      data: {
        baseTestResultId: baseTestResult.id,
        issueAbstract: data.issueAbstract || null,
        handlerName: finalHandlerName || null,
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

  async batchUpdate(body: {
    ids: string[];
    handlerName?: string;
    status?: string;
    remark?: string;
    expectedTime?: string;
    relatedUrl?: string;
    updatedBy?: string;
  }) {
    const { ids, handlerName, status, remark, expectedTime, relatedUrl } = body;
    
    const updateData: any = {};
    if (handlerName !== undefined) updateData.handlerName = handlerName;
    if (status !== undefined) {
      // 将前端状态映射到数据库状态（仅支持 PENDING 和 PROCESSED）
      if (status === 'PROCESSED') {
        updateData.status = 'PROCESSED';
      } else {
        updateData.status = 'PENDING';
      }
    }
    if (remark !== undefined) updateData.remark = remark;
    if (expectedTime !== undefined) updateData.expectedTime = expectedTime ? new Date(expectedTime) : null;
    if (relatedUrl !== undefined) updateData.relatedUrl = relatedUrl;

    if (Object.keys(updateData).length === 0) {
      return { updatedCount: 0 };
    }

    const bigIntIds = ids.map(id => BigInt(id));

    const updatedCount = await this.prisma.$transaction(async (tx) => {
      for (const id of bigIntIds) {
        const existingTracking = await tx.innerIssueTracking.findFirst({
          where: { baseTestResultId: id },
          orderBy: { createdAt: 'desc' },
        });

        if (existingTracking) {
          await tx.innerIssueTracking.update({
            where: { id: existingTracking.id },
            data: updateData,
          });
        } else {
          await tx.innerIssueTracking.create({
            data: {
              baseTestResultId: id,
              ...updateData,
              status: updateData.status || 'PENDING',
            },
          });
        }
      }
      return bigIntIds.length;
    });

    return { updatedCount };
  }
}