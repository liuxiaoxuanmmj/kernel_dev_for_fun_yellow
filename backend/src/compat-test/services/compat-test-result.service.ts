import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class CompatTestResultService {
  constructor(private prisma: PrismaService) {}

  // 查询兼容性测试结果列表（带分页和关联数据）
  async queryCompatTestResults(params: {
    page?: number;
    pageSize?: number;
    syscallName?: string;
    parameter?: string;
    parameterOption?: string;
    version?: string;
    architecture?: string;
    testCaseName?: string;
    deviceSn?: string;
    actualResult?: string;
    expectResult?: string;
    assigneeId?: string;
    conclusion?: string;
  }) {
    const {
      page = 1,
      pageSize = 20,
      syscallName,
      parameter,
      parameterOption,
      version,
      architecture,
      testCaseName,
      deviceSn,
      actualResult,
      expectResult,
      assigneeId,
      conclusion,
    } = params;

    // 构建 where 条件
    const where: any = {};

    // 通过 SyscallSupport 关联查询
    if (version || architecture || syscallName || parameter || parameterOption) {
      const syscallSupportWhere: any = {};
      if (version) syscallSupportWhere.version = { contains: version };
      if (architecture) syscallSupportWhere.architecture = { contains: architecture };
      if (syscallName || parameter || parameterOption) {
        const syscallDetailWhere: any = {};
        if (syscallName) syscallDetailWhere.syscallName = { contains: syscallName };
        if (parameter) syscallDetailWhere.parameter = { contains: parameter };
        if (parameterOption) syscallDetailWhere.parameterOption = { contains: parameterOption };
        syscallSupportWhere.syscallDetail = { ...syscallDetailWhere };
      }
      where.syscallSupport = { ...syscallSupportWhere };
    }

    // 通过 TestCase 关联查询
    if (testCaseName) {
      where.testCase = { name: { contains: testCaseName } };
    }

    // 通过 Device 关联查询
    if (deviceSn) {
      where.device = { sn: { contains: deviceSn } };
    }

    // 直接字段过滤
    if (actualResult) where.actualResult = actualResult as any;
    if (expectResult) where.expectResult = expectResult as any;
    if (assigneeId) where.assigneeId = { contains: assigneeId };
    if (conclusion) where.conclusion = { contains: conclusion };

    const [data, total] = await Promise.all([
      this.prisma.compatTestResult.findMany({
        where,
        skip: (page - 1) * pageSize,
        take: pageSize,
        orderBy: { id: 'desc' },
        include: {
          syscallSupport: {
            include: {
              syscallDetail: true,
            },
          },
          testCase: true,
          device: true,
          assignee: true,
        },
      }),
      this.prisma.compatTestResult.count({ where }),
    ]);

    // 格式化数据，BigInt 转 string
    const formattedData = data.map(item => ({
      id: item.id.toString(),
      syscallSupportId: item.syscallSupportId.toString(),
      testCaseId: item.testCaseId.toString(),
      deviceId: item.deviceId.toString(),
      assigneeId: item.assigneeId,
      // SyscallSupport 信息
      version: item.syscallSupport?.version,
      architecture: item.syscallSupport?.architecture,
      isSupported: item.syscallSupport?.isSupported,
      supportLevel: item.syscallSupport?.supportLevel,
      differenceDesc: item.syscallSupport?.differenceDesc,
      // SyscallDetail 信息
      syscallName: item.syscallSupport?.syscallDetail?.syscallName,
      module: item.syscallSupport?.syscallDetail?.module,
      parameter: item.syscallSupport?.syscallDetail?.parameter,
      parameterDesc: item.syscallSupport?.syscallDetail?.parameterDesc,
      parameterOption: item.syscallSupport?.syscallDetail?.parameterOption,
      // TestCase 信息
      testCaseName: item.testCase?.name,
      // Device 信息
      deviceSn: item.device?.sn,
      deviceName: item.device?.deviceName,
      // Assignee 信息
      assigneeName: item.assignee?.username,
      // 测试结果字段
      actualResult: item.actualResult,
      expectResult: item.expectResult,
      logContent: item.logContent,
      conclusion: item.conclusion,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    }));

    return { data: formattedData, total, page, pageSize };
  }

  // 获取统计数据
  async getStatistics(params: { version?: string; architecture?: string }) {
    const { version, architecture } = params;

    const where: any = {};
    if (version || architecture) {
      const syscallSupportWhere: any = {};
      if (version) syscallSupportWhere.version = { contains: version };
      if (architecture) syscallSupportWhere.architecture = { contains: architecture };
      where.syscallSupport = { ...syscallSupportWhere };
    }

    const allData = await this.prisma.compatTestResult.findMany({
      where,
      include: {
        syscallSupport: {
          include: {
            syscallDetail: true,
          },
        },
        testCase: true,
        device: true,
        assignee: true,
      },
    });

    const totalCount = allData.length;
    const passCount = allData.filter(item => item.actualResult === 'PASS').length;
    const failCount = allData.filter(item => item.actualResult === 'FAIL').length;
    const timeoutCount = allData.filter(item => item.actualResult === 'TIMEOUT').length;
    const unexecutedCount = allData.filter(item => item.actualResult === 'UNEXECUTED').length;
    const panicCount = allData.filter(item => item.actualResult === 'PANIC').length;
    const fsckCount = allData.filter(item => item.actualResult === 'FSCK').length;
    const consistencyCount = allData.filter(item => item.actualResult === 'CONSISTENCY').length;

    // 按系统调用名统计
    const syscallStats = allData.reduce((acc: Record<string, number>, item) => {
      const name = item.syscallSupport?.syscallDetail?.syscallName || '未知';
      acc[name] = (acc[name] || 0) + 1;
      return acc;
    }, {});

    // 按模块统计
    const moduleStats = allData.reduce((acc: Record<string, number>, item) => {
      const mod = item.syscallSupport?.syscallDetail?.module || '未知';
      acc[mod] = (acc[mod] || 0) + 1;
      return acc;
    }, {});

    // 按版本统计
    const versionStats = allData.reduce((acc: Record<string, number>, item) => {
      const ver = item.syscallSupport?.version || '未知';
      acc[ver] = (acc[ver] || 0) + 1;
      return acc;
    }, {});

    // 按架构统计
    const architectureStats = allData.reduce((acc: Record<string, number>, item) => {
      const arch = item.syscallSupport?.architecture || '未知';
      acc[arch] = (acc[arch] || 0) + 1;
      return acc;
    }, {});

    // 按设备SN统计
    const deviceStats = allData.reduce((acc: Record<string, number>, item) => {
      const sn = item.device?.sn || '未知';
      acc[sn] = (acc[sn] || 0) + 1;
      return acc;
    }, {});

    // 按责任人统计
    const assigneeStats = allData.reduce((acc: Record<string, number>, item) => {
      const assignee = item.assignee?.username || item.assigneeId || '未分配';
      acc[assignee] = (acc[assignee] || 0) + 1;
      return acc;
    }, {});

    // Linux 结果统计（actualResult）
    const linuxResultStats = allData.reduce((acc: Record<string, number>, item) => {
      const result = item.actualResult || '未知';
      acc[result] = (acc[result] || 0) + 1;
      return acc;
    }, {});

    // HarmonyOS 结果统计（expectResult）
    const hongmengResultStats = allData.reduce((acc: Record<string, number>, item) => {
      const result = item.expectResult || '未知';
      acc[result] = (acc[result] || 0) + 1;
      return acc;
    }, {});

    return {
      totalCount,
      passCount,
      failCount,
      timeoutCount,
      unexecutedCount,
      panicCount,
      fsckCount,
      consistencyCount,
      passRate: totalCount > 0 ? ((passCount / totalCount) * 100).toFixed(2) + '%' : '0%',
      syscallStats,
      moduleStats,
      versionStats,
      architectureStats,
      deviceStats,
      assigneeStats,
      linuxResultStats,
      hongmengResultStats,
    };
  }

  // 获取版本列表
  async getVersions() {
    const results = await this.prisma.syscallSupport.findMany({
      select: { version: true },
      distinct: ['version'],
      orderBy: { version: 'desc' },
    });
    return results.map(r => r.version);
  }

  // 获取架构列表
  async getArchitectures() {
    const results = await this.prisma.syscallSupport.findMany({
      select: { architecture: true },
      distinct: ['architecture'],
      orderBy: { architecture: 'asc' },
    });
    return results.map(r => r.architecture);
  }

  // 获取单条记录详情
  async getById(id: string) {
    const item = await this.prisma.compatTestResult.findUnique({
      where: { id: BigInt(id) },
      include: {
        syscallSupport: {
          include: {
            syscallDetail: true,
          },
        },
        testCase: true,
        device: true,
        assignee: true,
      },
    });
    if (!item) return null;

    return {
      id: item.id.toString(),
      syscallSupportId: item.syscallSupportId.toString(),
      testCaseId: item.testCaseId.toString(),
      deviceId: item.deviceId.toString(),
      assigneeId: item.assigneeId,
      version: item.syscallSupport?.version,
      architecture: item.syscallSupport?.architecture,
      isSupported: item.syscallSupport?.isSupported,
      supportLevel: item.syscallSupport?.supportLevel,
      differenceDesc: item.syscallSupport?.differenceDesc,
      syscallName: item.syscallSupport?.syscallDetail?.syscallName,
      module: item.syscallSupport?.syscallDetail?.module,
      parameter: item.syscallSupport?.syscallDetail?.parameter,
      parameterDesc: item.syscallSupport?.syscallDetail?.parameterDesc,
      parameterOption: item.syscallSupport?.syscallDetail?.parameterOption,
      testCaseName: item.testCase?.name,
      deviceSn: item.device?.sn,
      deviceName: item.device?.deviceName,
      assigneeName: item.assignee?.username,
      actualResult: item.actualResult,
      expectResult: item.expectResult,
      logContent: item.logContent,
      conclusion: item.conclusion,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  }

  // 更新记录
  async update(id: string, data: {
    actualResult?: string;
    expectResult?: string;
    logContent?: string;
    conclusion?: string;
    assigneeId?: string;
  }) {
    const updateData: any = {};
    if (data.actualResult) updateData.actualResult = data.actualResult as any;
    if (data.expectResult) updateData.expectResult = data.expectResult as any;
    if (data.logContent !== undefined) updateData.logContent = data.logContent;
    if (data.conclusion !== undefined) updateData.conclusion = data.conclusion;
    if (data.assigneeId !== undefined) updateData.assigneeId = data.assigneeId || null;

    const item = await this.prisma.compatTestResult.update({
      where: { id: BigInt(id) },
      data: updateData,
    });
    return { id: item.id.toString() };
  }

  // 创建记录
  async create(data: {
    syscallSupportId: string;
    testCaseId: string;
    deviceId: string;
    assigneeId?: string;
    actualResult?: string;
    expectResult?: string;
    logContent?: string;
    conclusion?: string;
  }) {
    const item = await this.prisma.compatTestResult.create({
      data: {
        syscallSupportId: BigInt(data.syscallSupportId),
        testCaseId: BigInt(data.testCaseId),
        deviceId: BigInt(data.deviceId),
        assigneeId: data.assigneeId || null,
        actualResult: data.actualResult as any || null,
        expectResult: data.expectResult as any || null,
        logContent: data.logContent || null,
        conclusion: data.conclusion || null,
      },
    });
    return { id: item.id.toString() };
  }

  // 删除记录
  async delete(id: string) {
    await this.prisma.compatTestResult.delete({
      where: { id: BigInt(id) },
    });
    return { success: true };
  }
}