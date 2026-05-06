import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import {
  TaskStatus,
  VersionType,
  TaskStatusEnum,
  TaskSource,
  Prisma,
} from '../../generated/prisma';
import { ExternalServiceClient } from '../dispatcher/external-service.client';
import { DataSyncService } from '../dispatcher/data-sync.service';

// 测试分类枚举
export enum TestCategory {
  FUNCTIONAL = 'FUNCTIONAL', // 功能
  PERFORMANCE = 'PERFORMANCE', // 性能
  STABILITY = 'STABILITY', // 稳定性
  COMPATIBILITY = 'COMPATIBILITY', // 兼容性
  RELIABILITY = 'RELIABILITY', // 可靠性
  SECURITY = 'SECURITY', // 安全
}

// 版本测试结果枚举
export enum VersionTestResult {
  SUCCESS = 'SUCCESS', // 成功
  FAILED = 'FAILED', // 失败
  RUNNING = 'RUNNING', // 执行中
  NOT_EXECUTED = 'NOT_EXECUTED', // 未执行
}

// 版本测试策略配置
const VERSION_TEST_STRATEGIES = {
  [VersionType.HMDEV]: {
    scheduleRule: 'DAILY',
    testServices: [
      { category: TestCategory.FUNCTIONAL, services: ['内存', '存储', '网络', '驱动&驱动框架', '调度', '功耗', 'DFX', '安全', '微核', '整机功能'] },
      { category: TestCategory.PERFORMANCE, services: ['hmbenchmark', 'musl-benchmark', 'lmbench', 'netperf', 'fio', 'fs-mark', 'iozone', 'iperf', 'libmicro', 'sysbench', 'rt-tests', 'mimalloc-bench-master', 'libc-bench', '虚拟化微观性能', '存储老化模型', '长时重载模型', '动态性能模型', '静态性能模型', '内存底噪模型', '降负载模型', '动态功耗模型'] },
      { category: TestCategory.COMPATIBILITY, services: ['XTS', 'libc-test', 'VTS-ltp', 'HM-KCTS-内存', 'HM-KCTS-存储', 'HM-KCTS-网络', 'HM-KCTS-驱动&驱动框架', 'HM-KCTS-调度', 'HM-KCTS-功耗', 'HM-KCTS-DFX', 'HM-KCTS-安全', 'HM-KCTS-微核', '东湖黑花闪测试'] },
    ],
  },
  [VersionType.HMCC]: {
    scheduleRule: 'DAILY',
    testServices: [
      { category: TestCategory.FUNCTIONAL, services: ['内存', '存储', '网络', '驱动&驱动框架', '调度', '功耗', 'DFX', '安全', '微核', '整机功能'] },
      { category: TestCategory.PERFORMANCE, services: ['hmbenchmark', 'musl-benchmark', 'lmbench', 'netperf', 'fio', 'fs-mark', 'iozone', 'iperf', 'libmicro', 'sysbench', 'rt-tests', 'mimalloc-bench-master', 'libc-bench', '虚拟化微观性能', '存储老化模型', '长时重载模型', '动态性能模型', '静态性能模型', '内存底噪模型', '降负载模型', '动态功耗模型'] },
      { category: TestCategory.STABILITY, services: ['存储一致性压测', '全量白盒压测', '内存专项压测', '网络专项压测', '驱动&驱动框架压测', '调度专项压测', '文件系统压测', 'kingkong', 'MTBF', '开关机', '休眠唤醒'] },
      { category: TestCategory.COMPATIBILITY, services: ['XTS', 'libc-test', 'VTS-ltp', 'HM-KCTS-内存', 'HM-KCTS-存储', 'HM-KCTS-网络', 'HM-KCTS-驱动&驱动框架', 'HM-KCTS-调度', 'HM-KCTS-功耗', 'HM-KCTS-DFX', 'HM-KCTS-安全', 'HM-KCTS-微核', '东湖黑花闪测试'] },
    ],
  },
  [VersionType.TRUNKXBS]: {
    scheduleRule: 'DAILY',
    testServices: [
      { category: TestCategory.FUNCTIONAL, services: ['内存', '存储', '网络', '驱动&驱动框架', '调度', '功耗', 'DFX', '安全', '微核', '整机功能'] },
      { category: TestCategory.PERFORMANCE, services: ['hmbenchmark', 'musl-benchmark', 'lmbench', 'netperf', 'fio', 'fs-mark', 'iozone', 'iperf', 'libmicro', 'sysbench', 'rt-tests', 'mimalloc-bench-master', 'libc-bench', '虚拟化微观性能', '存储老化模型', '长时重载模型', '动态性能模型', '静态性能模型', '内存底噪模型', '降负载模型', '动态功耗模型'] },
      { category: TestCategory.STABILITY, services: ['存储一致性压测', '全量白盒压测', '内存专项压测', '网络专项压测', '驱动&驱动框架压测', '调度专项压测', '文件系统压测', 'kingkong', 'MTBF', '开关机', '休眠唤醒'] },
      { category: TestCategory.COMPATIBILITY, services: ['XTS', 'libc-test', 'VTS-ltp', 'HM-KCTS-内存', 'HM-KCTS-存储', 'HM-KCTS-网络', 'HM-KCTS-驱动&驱动框架', 'HM-KCTS-调度', 'HM-KCTS-功耗', 'HM-KCTS-DFX', 'HM-KCTS-安全', 'HM-KCTS-微核', '东湖黑花闪测试'] },
    ],
  },
  [VersionType.XBS0830]: {
    scheduleRule: 'MON_WED_FRI',
    testServices: [
      { category: TestCategory.FUNCTIONAL, services: ['内存', '存储', '网络', '驱动&驱动框架', '调度', '功耗', 'DFX', '安全', '微核', '整机功能'] },
      { category: TestCategory.PERFORMANCE, services: ['hmbenchmark', 'musl-benchmark', 'lmbench', 'netperf', 'fio', 'fs-mark', 'iozone', 'iperf', 'libmicro', 'sysbench', 'rt-tests', 'mimalloc-bench-master', 'libc-bench', '虚拟化微观性能', '存储老化模型', '长时重载模型', '动态性能模型', '静态性能模型', '内存底噪模型', '降负载模型', '动态功耗模型'] },
      { category: TestCategory.STABILITY, services: ['存储一致性压测', '全量白盒压测', '内存专项压测', '网络专项压测', '驱动&驱动框架压测', '调度专项压测', '文件系统压测', 'kingkong', 'MTBF', '开关机', '休眠唤醒'] },
      { category: TestCategory.COMPATIBILITY, services: ['XTS', 'libc-test', 'VTS-ltp', 'HM-KCTS-内存', 'HM-KCTS-存储', 'HM-KCTS-网络', 'HM-KCTS-驱动&驱动框架', 'HM-KCTS-调度', 'HM-KCTS-功耗', 'HM-KCTS-DFX', 'HM-KCTS-安全', 'HM-KCTS-微核', '东湖黑花闪测试'] },
    ],
  },
  [VersionType.XBS0212]: {
    scheduleRule: 'MON_WED_FRI',
    testServices: [
      { category: TestCategory.FUNCTIONAL, services: ['内存', '存储', '网络', '驱动&驱动框架', '调度', '功耗', 'DFX', '安全', '微核', '整机功能'] },
      { category: TestCategory.PERFORMANCE, services: ['hmbenchmark', 'musl-benchmark', 'lmbench', 'netperf', 'fio', 'fs-mark', 'iozone', 'iperf', 'libmicro', 'sysbench', 'rt-tests', 'mimalloc-bench-master', 'libc-bench', '虚拟化微观性能', '存储老化模型', '长时重载模型', '动态性能模型', '静态性能模型', '内存底噪模型', '降负载模型', '动态功耗模型'] },
      { category: TestCategory.STABILITY, services: ['存储一致性压测', '全量白盒压测', '内存专项压测', '网络专项压测', '驱动&驱动框架压测', '调度专项压测', '文件系统压测', 'kingkong', 'MTBF', '开关机', '休眠唤醒'] },
      { category: TestCategory.COMPATIBILITY, services: ['XTS', 'libc-test', 'VTS-ltp', 'HM-KCTS-内存', 'HM-KCTS-存储', 'HM-KCTS-网络', 'HM-KCTS-驱动&驱动框架', 'HM-KCTS-调度', 'HM-KCTS-功耗', 'HM-KCTS-DFX', 'HM-KCTS-安全', 'HM-KCTS-微核', '东湖黑花闪测试'] },
    ],
  },
  [VersionType.COMMERCIAL_6_0]: {
    scheduleRule: 'WEEKLY',
    testServices: [
      { category: TestCategory.FUNCTIONAL, services: ['内存', '存储', '网络', '驱动&驱动框架', '调度', '功耗', 'DFX', '安全', '微核', '整机功能'] },
      { category: TestCategory.PERFORMANCE, services: ['hmbenchmark', 'musl-benchmark', 'lmbench', 'netperf', 'fio', 'fs-mark', 'iozone', 'iperf', 'libmicro', 'sysbench', 'rt-tests', 'mimalloc-bench-master', 'libc-bench', '虚拟化微观性能', '存储老化模型', '长时重载模型', '动态性能模型', '静态性能模型', '内存底噪模型', '降负载模型', '动态功耗模型'] },
      { category: TestCategory.STABILITY, services: ['存储一致性压测', '全量白盒压测', '内存专项压测', '网络专项压测', '驱动&驱动框架压测', '调度专项压测', '文件系统压测', 'kingkong', 'MTBF', '开关机', '休眠唤醒'] },
      { category: TestCategory.COMPATIBILITY, services: ['XTS', 'libc-test', 'VTS-ltp', 'HM-KCTS-内存', 'HM-KCTS-存储', 'HM-KCTS-网络', 'HM-KCTS-驱动&驱动框架', 'HM-KCTS-调度', 'HM-KCTS-功耗', 'HM-KCTS-DFX', 'HM-KCTS-安全', 'HM-KCTS-微核', '东湖黑花闪测试'] },
      { category: TestCategory.RELIABILITY, services: ['rHongmeng'] },
      { category: TestCategory.SECURITY, services: ['hm-fuzz-test', 'hm-syzkaller', 'dt-fuzz', 'trinity', 'coccinelle'] },
    ],
  },
  [VersionType.COMMERCIAL_6_1]: {
    scheduleRule: 'WEEKLY',
    testServices: [
      { category: TestCategory.FUNCTIONAL, services: ['内存', '存储', '网络', '驱动&驱动框架', '调度', '功耗', 'DFX', '安全', '微核', '整机功能'] },
      { category: TestCategory.PERFORMANCE, services: ['hmbenchmark', 'musl-benchmark', 'lmbench', 'netperf', 'fio', 'fs-mark', 'iozone', 'iperf', 'libmicro', 'sysbench', 'rt-tests', 'mimalloc-bench-master', 'libc-bench', '虚拟化微观性能', '存储老化模型', '长时重载模型', '动态性能模型', '静态性能模型', '内存底噪模型', '降负载模型', '动态功耗模型'] },
      { category: TestCategory.STABILITY, services: ['存储一致性压测', '全量白盒压测', '内存专项压测', '网络专项压测', '驱动&驱动框架压测', '调度专项压测', '文件系统压测', 'kingkong', 'MTBF', '开关机', '休眠唤醒'] },
      { category: TestCategory.COMPATIBILITY, services: ['XTS', 'libc-test', 'VTS-ltp', 'HM-KCTS-内存', 'HM-KCTS-存储', 'HM-KCTS-网络', 'HM-KCTS-驱动&驱动框架', 'HM-KCTS-调度', 'HM-KCTS-功耗', 'HM-KCTS-DFX', 'HM-KCTS-安全', 'HM-KCTS-微核', '东湖黑花闪测试'] },
      { category: TestCategory.RELIABILITY, services: ['rHongmeng'] },
      { category: TestCategory.SECURITY, services: ['hm-fuzz-test', 'hm-syzkaller', 'dt-fuzz', 'trinity', 'coccinelle'] },
    ],
  },
};

@Injectable()
export class VersionTaskService {
  private readonly logger = new Logger(VersionTaskService.name);
  
  constructor(
    private readonly prisma: PrismaService,
    private readonly externalServiceClient: ExternalServiceClient,
    private readonly dataSyncService: DataSyncService,
  ) {}

  // 获取版本任务列表
  async findAll(params: {
    skip?: number;
    take?: number;
    where?: Prisma.TaskStatusWhereInput;
    orderBy?: Prisma.TaskStatusOrderByWithRelationInput;
  }): Promise<{ tasks: TaskStatus[]; total: number }> {
    // 添加条件筛选版本任务
    const versionTaskWhere = {
      ...params.where,
      taskSource: TaskSource.VERSION,
    };
    
    const [tasks, total] = await Promise.all([
      this.prisma.taskStatus.findMany({
        skip: params.skip,
        take: params.take,
        where: versionTaskWhere,
        orderBy: params.orderBy || { scheduleDate: 'desc' },
      }),
      this.prisma.taskStatus.count({ where: versionTaskWhere }),
    ]);

    const runningStatuses = ['CREATED', 'PENDING', 'QUEUED', 'SCHEDULED', 'RUNNING'];
    const runningTasks = tasks.filter(t => runningStatuses.includes(t.status));
    
    if (runningTasks.length > 0) {
      this.logger.log(`[findAll] 发现 ${runningTasks.length} 个运行中任务，开始从 Master 同步状态`);
      
      for (const task of runningTasks) {
        try {
          const masterData = await this.externalServiceClient.getTaskStatusFromMaster(Number(task.id));
          if (masterData) {
            await this.dataSyncService.syncTaskDataFromMaster(Number(task.id), masterData);
          }
        } catch (error) {
          this.logger.warn(`[findAll] 同步任务 ${task.id} 状态失败: ${error.message}`);
        }
      }
      
      const updatedTasks = await this.prisma.taskStatus.findMany({
        skip: params.skip,
        take: params.take,
        where: versionTaskWhere,
        orderBy: params.orderBy || { scheduleDate: 'desc' },
      });
      
      return { tasks: updatedTasks, total };
    }

    return { tasks, total };
  }

  // 获取日历视图数据
  async getCalendarView(params: {
    year: number;
    month: number;
    versionType?: VersionType;
  }): Promise<Array<{ date: string; tasks: TaskStatus[] }>> {
    const startDate = new Date(params.year, params.month, 1);
    const endDate = new Date(params.year, params.month + 1, 0);

    const where: any = {
      scheduleDate: {
        gte: startDate,
        lte: endDate,
      },
      taskSource: TaskSource.VERSION,
    };

    if (params.versionType) {
      where.versionType = params.versionType;
    }

    const tasks = await this.prisma.taskStatus.findMany({
      where,
      orderBy: { scheduleDate: 'asc' },
    });

    // 按日期分组
    const groupedTasks: Record<string, TaskStatus[]> = {};
    tasks.forEach((task) => {
      if (task.scheduleDate) {
        const dateStr = task.scheduleDate.toISOString().split('T')[0];
        if (!groupedTasks[dateStr]) {
          groupedTasks[dateStr] = [];
        }
        groupedTasks[dateStr].push(task);
      }
    });

    // 生成日期数组
    const result: Array<{ date: string; tasks: TaskStatus[] }> = [];
    for (let day = 1; day <= endDate.getDate(); day++) {
      const dateStr = `${params.year}-${String(params.month + 1).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
      result.push({
        date: dateStr,
        tasks: groupedTasks[dateStr] || [],
      });
    }

    return result;
  }

  // 获取单个版本任务
  async findOne(taskId: string): Promise<TaskStatus | null> {
    return this.prisma.taskStatus.findUnique({
      where: { taskId },
    });
  }

  // 创建版本任务
  async create(data: {
    versionAlias: string;
    versionType: VersionType;
    scheduleDate: Date;
    createdBy: string;
  }): Promise<TaskStatus> {
    const taskId = `VERSION-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    const strategy = VERSION_TEST_STRATEGIES[data.versionType];

    // 初始化测试结果
    const testResults: Record<string, VersionTestResult> = {};
    strategy.testServices.forEach((category) => {
      category.services.forEach((service) => {
        testResults[service] = VersionTestResult.NOT_EXECUTED;
      });
    });

    return this.prisma.taskStatus.create({
      data: {
        taskId,
        versionAlias: data.versionAlias,
        versionType: data.versionType,
        createdBy: data.createdBy,
        taskSource: TaskSource.VERSION,
        scheduleDate: data.scheduleDate,
        testStrategy: strategy,
        testResults,
        status: TaskStatusEnum.SCHEDULED,
      },
    });
  }

  // 更新版本任务状态
  async updateStatus(
    taskId: string,
    status: TaskStatusEnum,
  ): Promise<TaskStatus> {
    const updateData: any = { status };

    if (status === TaskStatusEnum.RUNNING) {
      updateData.startedAt = new Date();
    } else if (
      status === TaskStatusEnum.COMPLETED ||
      status === TaskStatusEnum.FAILED
    ) {
      updateData.completedAt = new Date();
    }

    return this.prisma.taskStatus.update({
      where: { taskId },
      data: updateData,
    });
  }

  // 更新测试结果
  async updateTestResults(
    taskId: string,
    testResults: Record<string, VersionTestResult>,
  ): Promise<TaskStatus> {
    return this.prisma.taskStatus.update({
      where: { taskId },
      data: { testResults },
    });
  }

  // 删除版本任务
  async delete(taskId: string): Promise<TaskStatus> {
    return this.prisma.taskStatus.delete({
      where: { taskId },
    });
  }

  // 获取版本任务统计信息
  async getStatistics(versionType?: VersionType): Promise<{
    total: number;
    scheduled: number;
    running: number;
    completed: number;
    failed: number;
    cancelled: number;
  }> {
    const where = versionType ? { versionType, taskSource: TaskSource.VERSION } : { taskSource: TaskSource.VERSION };

    const [total, scheduled, running, completed, failed, cancelled] =
      await Promise.all([
        this.prisma.taskStatus.count({ where }),
        this.prisma.taskStatus.count({
          where: { ...where, status: TaskStatusEnum.SCHEDULED },
        }),
        this.prisma.taskStatus.count({
          where: { ...where, status: TaskStatusEnum.RUNNING },
        }),
        this.prisma.taskStatus.count({
          where: { ...where, status: TaskStatusEnum.COMPLETED },
        }),
        this.prisma.taskStatus.count({
          where: { ...where, status: TaskStatusEnum.FAILED },
        }),
        this.prisma.taskStatus.count({
          where: { ...where, status: TaskStatusEnum.CANCELLED },
        }),
      ]);

    return { total, scheduled, running, completed, failed, cancelled };
  }

  // 获取测试策略
  getTestStrategy(versionType: VersionType) {
    return VERSION_TEST_STRATEGIES[versionType];
  }

  // 获取所有版本类型
  getAllVersionTypes(): VersionType[] {
    return Object.values(VersionType);
  }
}
