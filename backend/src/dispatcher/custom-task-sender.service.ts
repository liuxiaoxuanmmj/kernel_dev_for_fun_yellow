import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';
import { ModuleRef } from '@nestjs/core';

interface PollingTask {
  taskId: number;
  intervalId: NodeJS.Timeout;
  startTime: Date;
  timeout: number;
}

import { TaskStatusService } from './task-status.service';
import { DeviceStatusService } from './device-status.service';
import { ExternalServiceClient, TaskSubmitRequest } from './external-service.client';
import { PrismaService } from '../prisma/prisma.service';
import { DeviceStatus } from '../../generated/prisma';
import type { ForwarderService } from './forwarder.service';

@Injectable()
export class CustomTaskSenderService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CustomTaskSenderService.name);
  private pollingTasks: Map<number, PollingTask> = new Map();
  private readonly pollingInterval = 10000;
  private readonly defaultTimeout = 3600000;
  private forwarderService: ForwarderService | null = null;
  
  constructor(
    private readonly taskStatusService: TaskStatusService,
    private readonly deviceStatusService: DeviceStatusService,
    private readonly externalServiceClient: ExternalServiceClient,
    private readonly prisma: PrismaService,
    private readonly moduleRef: ModuleRef,
  ) {}

  // 根据testType获取一级分类
  private getLevel1FromTestType(testType: string): string {
    const typeToLevel1: Record<string, string> = {
      // 功能测试
      'KERNEL_FUNC_MEMORY': '功能测试',
      'KERNEL_FUNC_STORAGE': '功能测试',
      'KERNEL_FUNC_NETWORK': '功能测试',
      'KERNEL_FUNC_DRIVER': '功能测试',
      'KERNEL_FUNC_SCHEDULE': '功能测试',
      'KERNEL_FUNC_POWER': '功能测试',
      'KERNEL_FUNC_DFX': '功能测试',
      'KERNEL_FUNC_SECURITY': '功能测试',
      'KERNEL_FUNC_MICROKERNEL': '功能测试',
      'SYSTEM_FUNC_GENERAL': '功能测试',
      // 性能测试
      'MICRO_PERF_HMBENCHMARK': '性能测试',
      'MICRO_PERF_MUSL_BENCHMARK': '性能测试',
      'MICRO_PERF_LMBENCH': '性能测试',
      'MICRO_PERF_NETPERF': '性能测试',
      'MICRO_PERF_FIO': '性能测试',
      'MICRO_PERF_FS_MARK': '性能测试',
      'MICRO_PERF_IOZONE': '性能测试',
      'MICRO_PERF_IPERF': '性能测试',
      'MICRO_PERF_LIBMICRO': '性能测试',
      'MICRO_PERF_SYSBENCH': '性能测试',
      'MICRO_PERF_RT_TESTS': '性能测试',
      'MICRO_PERF_MIMALLOC_BENCH': '性能测试',
      'MICRO_PERF_LIBC_BENCH': '性能测试',
      'MICRO_PERF_VIRTUALIZATION': '性能测试',
      'SYSTEM_PERF_STORAGE_AGING': '性能测试',
      'SYSTEM_PERF_LONG_RELOAD': '性能测试',
      'SYSTEM_PERF_DYNAMIC': '性能测试',
      'SYSTEM_PERF_STATIC': '性能测试',
      'SYSTEM_PERF_MEMORY_NOISE': '性能测试',
      'SYSTEM_PERF_LOAD_REDUCTION': '性能测试',
      'SYSTEM_PERF_POWER_DYNAMIC': '性能测试',
      // 稳定性测试
      'KERNEL_STABILITY_STORAGE': '稳定性测试',
      'KERNEL_STABILITY_WHITEBOX': '稳定性测试',
      'KERNEL_STABILITY_MEMORY': '稳定性测试',
      'KERNEL_STABILITY_NETWORK': '稳定性测试',
      'KERNEL_STABILITY_DRIVER': '稳定性测试',
      'KERNEL_STABILITY_SCHEDULE': '稳定性测试',
      'KERNEL_STABILITY_FILESYSTEM': '稳定性测试',
      'SYSTEM_STABILITY_KINGKONG': '稳定性测试',
      'SYSTEM_STABILITY_MTBF': '稳定性测试',
      'SYSTEM_STABILITY_REBOOT': '稳定性测试',
      'SYSTEM_STABILITY_SLEEP_WAKE': '稳定性测试',
      // 兼容性测试
      'COMPAT_OPEN_SOURCE_XTS': '兼容性测试',
      'COMPAT_OPEN_SOURCE_LIBC_TEST': '兼容性测试',
      'COMPAT_OPEN_SOURCE_VTS_LTP': '兼容性测试',
      'HMKCTS_MEMORY': '兼容性测试',
      'HMKCTS_STORAGE': '兼容性测试',
      'HMKCTS_NETWORK': '兼容性测试',
      'HMKCTS_DRIVER': '兼容性测试',
      'HMKCTS_SCHEDULE': '兼容性测试',
      'HMKCTS_POWER': '兼容性测试',
      'HMKCTS_DFX': '兼容性测试',
      'HMKCTS_SECURITY': '兼容性测试',
      'HMKCTS_MICROKERNEL': '兼容性测试',
      'APP_COMPAT_DONGHU': '兼容性测试',
      // 可靠性测试
      'RHONGMENG_GENERAL': '可靠性测试',
      // 安全测试
      'SYZKALLER_HM_FUZZ_TEST': '安全测试',
      'SYZKALLER_HM_SYZKALLER': '安全测试',
      'DT_FUZZ_GENERAL': '安全测试',
      'TRINITY_GENERAL': '安全测试',
      'COCCINELLE_GENERAL': '安全测试',
    };
    return typeToLevel1[testType] || '功能测试';
  }

  onModuleInit() {
    this.logger.log('CustomTaskSenderService initialized');
    // 延迟获取 ForwarderService，避免循环依赖
    try {
      this.forwarderService = this.moduleRef.get('ForwarderService', { strict: false }) as ForwarderService;
      if (this.forwarderService) {
        this.logger.log('ForwarderService 初始化成功');
      } else {
        this.logger.warn('ForwarderService 未找到，将在运行时跳过相关操作');
      }
    } catch (error) {
      this.logger.warn(`ForwarderService 获取失败: ${error.message}，将在运行时跳过相关操作`);
    }
  }

  onModuleDestroy() {
    this.logger.log('CustomTaskSenderService destroying, cleaning up polling tasks');
    this.pollingTasks.forEach((task) => {
      clearInterval(task.intervalId);
    });
    this.pollingTasks.clear();
  }

  private startPolling(taskId: number) {
    this.logger.log(`[startPolling] 开始轮询任务状态, taskId: ${taskId}`);
    
    if (this.pollingTasks.has(taskId)) {
      this.logger.warn(`[startPolling] 任务已在轮询中, taskId: ${taskId}`);
      return;
    }

    this.logger.log(`[startPolling] 创建轮询定时器, taskId: ${taskId}, 轮询间隔: ${this.pollingInterval}ms, 超时: ${this.defaultTimeout}ms`);
    
    const intervalId = setInterval(async () => {
      try {
        this.logger.debug(`[polling] 轮询检查任务状态, taskId: ${taskId}`);
        const task = await this.taskStatusService.findOne(taskId);
        if (!task) {
          this.logger.warn(`[polling] 任务不存在, 停止轮询, taskId: ${taskId}`);
          this.stopPolling(taskId);
          return;
        }

        this.logger.debug(`[polling] 任务状态: ${task.status}, taskId: ${taskId}`);

        if (task.status === 'COMPLETED' || task.status === 'FAILED') {
          this.logger.log(`[polling] 任务已完成, 状态: ${task.status}, 停止轮询, taskId: ${taskId}`);
          // 任务完成时减少 worker 节点的任务数
          await this.updateWorkerNodeOnTaskStop(taskId);
          this.stopPolling(taskId);
          return;
        }

        const pollingTask = this.pollingTasks.get(taskId);
        if (pollingTask && Date.now() - pollingTask.startTime.getTime() > pollingTask.timeout) {
          this.logger.warn(`[polling] 任务轮询超时, 停止轮询, taskId: ${taskId}`);
          this.stopPolling(taskId);
          return;
        }

        const kernelFuncTypes = [
          'KERNEL_FUNC_MEMORY',
          'KERNEL_FUNC_STORAGE',
          'KERNEL_FUNC_NETWORK',
          'KERNEL_FUNC_DRIVER',
          'KERNEL_FUNC_SCHEDULE',
          'KERNEL_FUNC_POWER',
          'KERNEL_FUNC_DFX',
          'KERNEL_FUNC_SECURITY',
          'KERNEL_FUNC_MICROKERNEL'
        ];
        if (kernelFuncTypes.includes(task.test_type) && task.supertest_task_id) {
          this.logger.log(`[polling] 处理CIDA日志, taskId: ${taskId}, supertest_task_id: ${task.supertest_task_id}`);
          await this.processCidaLog(taskId);
        }
      } catch (error) {
        this.logger.error(`[polling] 轮询出错, taskId: ${taskId}, error: ${error.message}`);
      }
    }, this.pollingInterval);

    this.pollingTasks.set(taskId, {
      taskId,
      intervalId,
      startTime: new Date(),
      timeout: this.defaultTimeout,
    });
    
    this.logger.log(`[startPolling] 轮询已启动, taskId: ${taskId}, 当前轮询任务数: ${this.pollingTasks.size}`);
  }

  private stopPolling(taskId: number) {
    this.logger.log(`[stopPolling] 停止轮询, taskId: ${taskId}`);
    
    const task = this.pollingTasks.get(taskId);
    if (task) {
      clearInterval(task.intervalId);
      this.pollingTasks.delete(taskId);
      this.logger.log(`[stopPolling] 轮询已停止, taskId: ${taskId}, 剩余轮询任务数: ${this.pollingTasks.size}`);
    } else {
      this.logger.warn(`[stopPolling] 未找到轮询任务, taskId: ${taskId}`);
    }
  }

  async submitCustomTask(taskData: any): Promise<any> {
    const testType = taskData.getTestType?.() || taskData.testType || taskData.test_type;

    this.logger.log(`[submitCustomTask] ========== 开始提交任务 ==========`);
    this.logger.log(`[submitCustomTask] testType: ${testType}`);
    this.logger.log(`[submitCustomTask] 原始taskData: ${JSON.stringify(taskData, null, 2)}`);

    return this.submitTaskToMaster(taskData, testType);
  }

  private async submitTaskToMaster(taskData: any, testType: string): Promise<any> {
    this.logger.log(`[submitTaskToMaster] 开始提交任务到Master, testType: ${testType}`);
    this.logger.log(`[submitTaskToMaster] 完整的 taskData: ${JSON.stringify(taskData, null, 2)}`);
    
    try {
      const deviceSn = taskData.getDeviceSn?.() || taskData.deviceSn || taskData.device_sn;
      const deviceModel = taskData.getDeviceModel?.() || taskData.deviceModel || taskData.device_model;
      const deviceId = taskData.getDeviceId?.() || taskData.deviceId || taskData.device_id;
      const deviceIp = taskData.getDeviceIp?.() || taskData.deviceIp || taskData.device_ip;
      const workerIp = taskData.getWorkerIp?.() || taskData.workerIp || taskData.worker_ip;
      const deviceType = taskData.getDeviceType?.() ?? taskData.deviceType ?? taskData.device_type;
      const isLocal = deviceType === 'local';
      const testCases = taskData.getTestCases?.() || taskData.testCases || taskData.test_cases;
      
      this.logger.log(`[submitTaskToMaster] 提取的 testCases: ${JSON.stringify(testCases)}`);
      this.logger.log(`[submitTaskToMaster] testCases 类型: ${typeof testCases}`);
      this.logger.log(`[submitTaskToMaster] testCases 是否为数组: ${Array.isArray(testCases)}`);
      this.logger.log(`[submitTaskToMaster] testCases 长度: ${testCases?.length || 0}`);
      const commands = taskData.getCommands?.() || taskData.commands || taskData.test_commands || [];
      const flashOptions = taskData.getFlashOptions?.() || taskData.flashOptions || taskData.flash_options;
      const runDuration = taskData.getRunDuration?.() || taskData.runDuration || taskData.run_duration || 3600;
      const createdBy = taskData.getCreatedBy?.() || taskData.createdBy || taskData.created_by || 'system@example.com';
      const creatorId = taskData.creatorId || taskData.creator_id || createdBy;
      const taskSource = taskData.taskSource || taskData.task_source || 'PERSONAL';
      const testServices = taskData.testServices || taskData.test_services;
      const taskName = taskData.taskName || taskData.task_name;

      let creatorName = taskData.creatorName || taskData.creator_name;
      if (!creatorName && creatorId) {
        try {
          const user = await this.prisma.user.findUnique({
            where: { email: creatorId },
            select: { username: true, displayName: true },
          });
          creatorName = user?.displayName || user?.username || null;
          this.logger.log(`[submitTaskToMaster] 从数据库查询creatorName: ${creatorName}, creatorId: ${creatorId}`);
        } catch (error) {
          this.logger.warn(`[submitTaskToMaster] 查询用户名失败: ${error.message}`);
        }
      }

      this.logger.log(`[submitTaskToMaster] 设备信息: deviceId=${deviceId}, deviceSn=${deviceSn}, deviceModel=${deviceModel}, deviceIp=${deviceIp}, isLocal=${isLocal}, deviceType=${deviceType}`);
      this.logger.log(`[submitTaskToMaster] 前端传递的 deviceType: ${taskData.deviceType}, device_type: ${taskData.device_type}`);
      this.logger.log(`[submitTaskToMaster] 测试用例数量: ${testCases?.length || 0}`);
      this.logger.log(`[submitTaskToMaster] 测试用例: ${JSON.stringify(testCases)}`);
      this.logger.log(`[submitTaskToMaster] flashOptions: ${JSON.stringify(flashOptions)}`);
      this.logger.log(`[submitTaskToMaster] runDuration: ${runDuration}`);
      this.logger.log(`[submitTaskToMaster] createdBy: ${createdBy}`);

      this.logger.log(`[submitTaskToMaster] 步骤1: 先创建数据库记录获取唯一ID`);
      
      const tempTaskId = `temp_${Date.now()}_${process.pid}_${Math.floor(Math.random() * 1000000)}`;
      
      // 初始化testServices，确保每个测试类型都有初始状态
      const initialTestServices = testServices || {
        [testType]: {
          status: 'PENDING',
          passed: 0,
          failed: 0,
          total: testCases?.length || 0,
          level1: this.getLevel1FromTestType(testType),
          level2: testType
        }
      };
      
      const createResult = await this.taskStatusService.create({
        taskId: tempTaskId,
        status: 'PENDING',
        testType: testType,
        isLocal: isLocal,
        submittedAt: new Date(),
        deviceIdArray: [],
        createdBy: createdBy,
        ...(creatorId && { creatorId }),
        ...(creatorName && { creatorName }),
        ...(taskSource && { taskSource }),
        testServices: initialTestServices,
        ...(taskName && { taskName }),
        ...(deviceSn && { forwarder: { deviceSn, deviceModel: deviceModel || '', deviceIp: deviceIp || '' } }),
      });
      
      const createdTaskId = Number(createResult.id);
      const uniqueTaskId = `task_${createdTaskId}`;
      this.logger.log(`[submitTaskToMaster] 数据库记录创建成功, id: ${createdTaskId}, 临时taskId: ${tempTaskId}`);
      
      await this.taskStatusService.update(createdTaskId, { taskId: uniqueTaskId });
      this.logger.log(`[submitTaskToMaster] taskId更新成功: ${uniqueTaskId}`);

      // 为每个测试用例创建对应的 BaseTestResult 记录
      // 查询最新的 BaseTestResult id
      let nextId = BigInt(Date.now() * 1000);
      try {
        const lastResult = await this.prisma.baseTestResult.findFirst({
          orderBy: { id: 'desc' },
        });
        if (lastResult) {
          nextId = lastResult.id + BigInt(1);
        }
      } catch (error) {
        this.logger.error(`[submitTaskToMaster] 查询最新 BaseTestResult id 失败: ${error.message}`);
      }
      
      // 处理测试用例 - 支持多种格式
      let casesToCreate: string[] = [];
      
      if (testCases && Array.isArray(testCases) && testCases.length > 0) {
        // 前端传了测试用例列表
        casesToCreate = testCases;
        this.logger.log(`[submitTaskToMaster] 从前端获取到 ${casesToCreate.length} 个测试用例`);
      } else if (testType.startsWith('KERNEL_STABILITY')) {
        // 一致性压测任务，如果没有测试用例，创建一个默认的
        casesToCreate = ['STABILITY_TEST/CONSISTENCY_CHECK'];
        this.logger.log(`[submitTaskToMaster] 一致性压测任务无测试用例，使用默认用例`);
      }
      
      this.logger.log(`[submitTaskToMaster] 为任务 ${createdTaskId} 创建 ${casesToCreate.length} 个 BaseTestResult 记录`);
      
      // 确保设备SN存在于Device表中
      let deviceSnToUse = deviceSn;
      
      if (!deviceSnToUse) {
        // 如果没有设备SN，生成一个临时SN
        deviceSnToUse = `TEMP_${createdTaskId}_${Date.now()}`;
        this.logger.warn(`[submitTaskToMaster] 设备SN为空，使用临时SN: ${deviceSnToUse}`);
      }
      
      // 检查Device表中是否存在该SN
      const existingDevice = await this.prisma.device.findUnique({
        where: { sn: deviceSnToUse },
      });
      
      if (!existingDevice) {
        // 如果设备不存在，创建一条新记录
        this.logger.warn(`[submitTaskToMaster] 设备SN ${deviceSnToUse} 不存在于Device表，尝试创建`);
        try {
          await this.prisma.device.create({
            data: {
              sn: deviceSnToUse,
              deviceModel: deviceModel || 'Unknown',
              deviceName: deviceModel ? `Device_${deviceModel}_${createdTaskId}` : `TempDevice_${createdTaskId}`,
              executor: 'unknown',
              assetCode: deviceSnToUse,
              cpu: 'unknown',
              ram: 'unknown',
              rom: 'unknown',
              status: 'NORMAL',
            },
          });
          this.logger.log(`[submitTaskToMaster] 创建设备成功: ${deviceSnToUse}`);
        } catch (error) {
          this.logger.error(`[submitTaskToMaster] 创建设备失败: ${error.message}`);
          this.logger.warn(`[submitTaskToMaster] 无法创建 BaseTestResult 记录，因为设备创建失败`);
          return;
        }
      } else {
        this.logger.log(`[submitTaskToMaster] 设备SN ${deviceSnToUse} 已存在于Device表`);
      }
      
      for (const testCase of casesToCreate) {
        const parts = testCase.split('/');
        const caseName = parts.pop() || testCase;
        const suiteName = parts.join('/') || 'UNKNOWN';
        
        let testcaseId = BigInt(0);
        try {
          const foundTestCase = await this.prisma.testCase.findFirst({
            where: { name: caseName, suiteName: suiteName },
          });
          if (foundTestCase) {
            testcaseId = foundTestCase.id;
          } else {
            // 如果测试用例不存在，尝试创建一个
            this.logger.warn(`[submitTaskToMaster] 测试用例不存在: ${suiteName}/${caseName}，尝试创建`);
            
            // 确定有效的 testType 枚举值
            let testTypeEnumValue: string;
            if (testType.startsWith('KERNEL_STABILITY')) {
              // 对于一致性压测，使用存储一致性压测作为默认值
              testTypeEnumValue = 'KERNEL_STABILITY_STORAGE';
            } else {
              // 使用默认值
              testTypeEnumValue = 'KERNEL_FUNC_MEMORY';
            }
            
            const newTestCase = await this.prisma.testCase.create({
              data: {
                name: caseName,
                suiteName: suiteName,
                testType: testTypeEnumValue as any,
                command: '',
              },
            });
            testcaseId = newTestCase.id;
            this.logger.log(`[submitTaskToMaster] 创建测试用例成功: ${suiteName}/${caseName}, id=${testcaseId}`);
          }
        } catch (error) {
          this.logger.error(`[submitTaskToMaster] 查询或创建测试用例失败: ${suiteName}/${caseName}, error: ${error.message}`);
          // 如果无法创建测试用例，跳过这个测试用例
          continue;
        }
        
        try {
          const moduleValue: 'LONGSTRESS' | 'COMPAT_TEST' = testType.startsWith('KERNEL_STABILITY') ? 'LONGSTRESS' : 'COMPAT_TEST';
          const baseTestResultData: any = {
            id: nextId,
            task: BigInt(createdTaskId),
            version: 'unknown',
            deviceType: deviceModel || 'unknown',
            sn: deviceSnToUse,
            testcaseId: testcaseId,
            testsuite: suiteName,
            testcase: caseName,
            log: null,
            startTime: new Date(),
            testTime: 0,
            poweroffTimes: 0,
            result: null,
            conclusion: null,
            issueType: null,
            dts: null,
            module: moduleValue,
          };
          
          this.logger.log(`[submitTaskToMaster] 准备创建 BaseTestResult: ${JSON.stringify(baseTestResultData, null, 2)}`);
          
          await this.prisma.baseTestResult.create({
            data: baseTestResultData,
          });
          this.logger.log(`[submitTaskToMaster] 创建 BaseTestResult 成功: id=${nextId}, task=${createdTaskId}, case=${suiteName}/${caseName}`);
          nextId = nextId + BigInt(1);
        } catch (error) {
          this.logger.error(`[submitTaskToMaster] 创建 BaseTestResult 失败: ${testCase}, error: ${error.message}`);
        }
      }
      
      this.logger.log(`[submitTaskToMaster] BaseTestResult 记录创建完成，共 ${casesToCreate.length} 条`);

      this.logger.log(`[submitTaskToMaster] 步骤2: 构建Master请求`);

      const parsedDeviceId = deviceId ? parseInt(deviceId) : NaN;
      const isSpecificDevice = !isNaN(parsedDeviceId) && !isLocal;
      
      this.logger.log(`[submitTaskToMaster] parsedDeviceId=${parsedDeviceId}, isSpecificDevice=${isSpecificDevice}`);

      const masterRequest: TaskSubmitRequest = {
        task_id: uniqueTaskId,
        callback_url: `${process.env.BACKEND_URL || 'http://localhost:3000'}/dispatcher/callback/result`,
        device_selection: isSpecificDevice
          ? {
              mode: 'specific' as const,
              device_ids: [parsedDeviceId],
            }
          : {
              mode: 'pool' as const,
              device_model: deviceModel,
            },
        test_type: testType,
        test_cases: testCases,
        test_commands: commands,
        flash_options: flashOptions,
        run_duration: runDuration,
        is_remote: !isLocal,
        device_type: deviceType,
        ...(workerIp && { worker_ip: workerIp }),
        ...(deviceIp && { device_ip: deviceIp }),
        ...(deviceSn && { device_sn: deviceSn }),
      };

      this.logger.log(`[submitTaskToMaster] Master请求: ${JSON.stringify(masterRequest, null, 2)}`);
      this.logger.log(`[submitTaskToMaster] callback_url: ${masterRequest.callback_url}`);
      this.logger.log(`[submitTaskToMaster] device_selection: ${JSON.stringify(masterRequest.device_selection)}`);
      this.logger.log(`[submitTaskToMaster] is_remote: ${masterRequest.is_remote}`);
      this.logger.log(`[submitTaskToMaster] device_type: ${masterRequest.device_type}`);

      this.logger.log(`[submitTaskToMaster] 步骤3: 提交任务到Master`);
      const masterResponse = await this.externalServiceClient.submitTaskToMaster(masterRequest);
      this.logger.log(`[submitTaskToMaster] Master响应: ${JSON.stringify(masterResponse)}`);

      this.logger.log(`[submitTaskToMaster] 步骤4: 处理Master返回的设备信息`);
      
      const masterTaskId = masterResponse?.task_id || masterResponse?.taskId || masterResponse?.id;
      const masterDeviceId = masterResponse?.device_id || masterResponse?.deviceId;
      
      this.logger.log(`[submitTaskToMaster] Master返回的任务ID: ${masterTaskId}`);
      this.logger.log(`[submitTaskToMaster] Master返回的设备ID: ${masterDeviceId}`);
      
      // 根据worker_ip查找节点并更新设备计数、心跳和评分
      if (workerIp) {
        try {
          this.logger.log(`[submitTaskToMaster] 根据worker_ip查找节点: ${workerIp}`);
          
          const workerNode = await this.prisma.node.findFirst({
            where: { ipAddress: workerIp },
            select: { id: true, currentDeviceCount: true, maxConcurrentDevices: true }
          });
          
          if (workerNode) {
            this.logger.log(`[submitTaskToMaster] 找到worker节点: id=${workerNode.id}`);
            
            const newDeviceCount = (workerNode.currentDeviceCount || 0) + 1;
            
            await this.prisma.node.update({
              where: { id: workerNode.id },
              data: {
                currentDeviceCount: newDeviceCount,
                lastHeartbeat: new Date(), // 更新心跳时间
              },
            });
            
            this.logger.log(`[submitTaskToMaster] worker节点状态更新成功: currentDeviceCount=${newDeviceCount}`);
            
            // 计算新的负载评分（基于当前任务数）
            const maxDevices = workerNode.maxConcurrentDevices || 4;
            // 如果任务数已达最大，评分设为0，使其不会被选中
            const loadScore = newDeviceCount >= maxDevices ? 0 : Math.round(100 - (newDeviceCount / maxDevices) * 50);
            
            await this.prisma.node.update({
              where: { id: workerNode.id },
              data: { loadScore },
            });
            
            this.logger.log(`[submitTaskToMaster] worker节点负载评分更新成功: loadScore=${loadScore}`);
          } else {
            this.logger.warn(`[submitTaskToMaster] 未找到IP为 ${workerIp} 的节点`);
          }
        } catch (error) {
          this.logger.error(`[submitTaskToMaster] 更新worker节点状态失败: ${error.message}`);
        }
      }

      const deviceIdArray: bigint[] = [];
      
      // 处理Master返回的设备ID（格式：hdc:sn号）
      if (masterDeviceId) {
        this.logger.log(`[submitTaskToMaster] 处理Master设备ID: ${masterDeviceId}`);
        
        // 从masterDeviceId中提取SN号（格式：hdc:sn号）
        const extractedDeviceSn = masterDeviceId.includes(':') 
          ? masterDeviceId.split(':')[1] 
          : masterDeviceId;
        
        this.logger.log(`[submitTaskToMaster] 提取的设备SN: ${extractedDeviceSn}`);
        
        // 根据SN号在数据库中查找设备
        try {
          const device = await this.prisma.device.findFirst({
            where: { sn: extractedDeviceSn },
            select: { id: true, sn: true }
          });
          
          if (device) {
            this.logger.log(`[submitTaskToMaster] 在数据库中找到设备: id=${device.id}, sn=${device.sn}`);
            deviceIdArray.push(device.id);
            
            // 更新设备状态为"测试中"
            await this.prisma.device.update({
              where: { id: device.id },
              data: { status: 'TESTING' },
            });
            this.logger.log(`[submitTaskToMaster] 设备状态更新为测试中: id=${device.id}`);
          } else {
            this.logger.warn(`[submitTaskToMaster] 在数据库中未找到SN为 ${extractedDeviceSn} 的设备，自动创建新设备`);
            
            // 设备不存在，自动创建新设备
            try {
              const newDevice = await this.prisma.device.create({
                data: {
                  sn: extractedDeviceSn,
                  deviceModel: deviceModel || 'Unknown',
                  deviceName: deviceModel || `Device-${extractedDeviceSn}`,
                  executor: 'unknown',
                  assetCode: extractedDeviceSn,
                  cpu: 'unknown',
                  ram: 'unknown',
                  rom: 'unknown',
                  status: 'TESTING', // 新创建的设备直接设置为测试中
                },
              });
              
              this.logger.log(`[submitTaskToMaster] 设备创建成功: id=${newDevice.id}, sn=${extractedDeviceSn}`);
              deviceIdArray.push(newDevice.id);
            } catch (createError) {
              this.logger.error(`[submitTaskToMaster] 创建设备失败: ${createError.message}`);
            }
          }
        } catch (error) {
          this.logger.error(`[submitTaskToMaster] 查询设备失败: ${error.message}`);
        }
      } else if (deviceId) {
        // 如果没有masterDeviceId，使用前端传入的deviceId
        this.logger.log(`[submitTaskToMaster] 使用前端传入的设备ID: ${deviceId}`);
        
        // 尝试根据deviceId查找设备
        try {
          const deviceIdBigInt = BigInt(deviceId);
          const device = await this.prisma.device.findUnique({
            where: { id: deviceIdBigInt },
            select: { id: true }
          });
          
          if (device) {
            deviceIdArray.push(device.id);
          } else {
            this.logger.warn(`[submitTaskToMaster] 设备ID ${deviceId} 在数据库中不存在`);
          }
        } catch (error) {
          this.logger.error(`[submitTaskToMaster] 查询设备失败: ${error.message}`);
        }
      }
      
      this.logger.log(`[submitTaskToMaster] 最终设备ID数组: ${JSON.stringify(deviceIdArray)}`);

      if (deviceIdArray.length > 0) {
        await this.taskStatusService.update(createdTaskId, { deviceIdArray: deviceIdArray });
        this.logger.log(`[submitTaskToMaster] 更新设备ID数组成功`);
      }

      if (masterResponse?.worker_node) {
        const workerNode = masterResponse.worker_node;
        const workerNodeId = workerNode.id;
        
        if (workerNodeId) {
          try {
            this.logger.log(`[submitTaskToMaster] 步骤4.5: 更新worker节点状态和设备计数`);
            this.logger.log(`[submitTaskToMaster] worker节点ID: ${workerNodeId}, 名称: ${workerNode.name}`);
            
            const nodeIdBigInt = BigInt(workerNodeId);
            
            const currentNode = await this.prisma.node.findUnique({
              where: { id: nodeIdBigInt },
              select: { currentDeviceCount: true, maxConcurrentDevices: true }
            });
            
            if (currentNode) {
              const newDeviceCount = (currentNode.currentDeviceCount || 0) + 1;
              
              await this.prisma.node.update({
                where: { id: nodeIdBigInt },
                data: {
                  currentDeviceCount: newDeviceCount,
                },
              });
              
              this.logger.log(`[submitTaskToMaster] worker节点状态更新成功: currentDeviceCount=${newDeviceCount}`);
            }
          } catch (error) {
            this.logger.error(`[submitTaskToMaster] 更新worker节点状态失败: ${error.message}`);
          }
        }
      }

      // 将 workerIp 保存到任务的 forwarder 中，以便任务完成时能找到对应的 worker 节点
      if (workerIp) {
        try {
          const existingTask = await this.taskStatusService.findOne(createdTaskId);
          const existingForwarder = (existingTask?.forwarder as Record<string, any>) || {};
          await this.taskStatusService.update(createdTaskId, {
            forwarder: { ...existingForwarder, workerIp },
          });
          this.logger.log(`[submitTaskToMaster] workerIp 已保存到任务 forwarder: ${workerIp}`);
        } catch (error) {
          this.logger.warn(`[submitTaskToMaster] 保存 workerIp 到 forwarder 失败: ${error.message}`);
        }
      }

      this.logger.log(`[submitTaskToMaster] 步骤5: 启动任务轮询`);
      this.startPolling(createdTaskId);

      this.logger.log(`[submitTaskToMaster] ========== 任务提交完成 ==========`);
      this.logger.log(`[submitTaskToMaster] taskId: ${createdTaskId}, 状态: PENDING`);

      return {
        success: true,
        message: '任务已创建，正在后台执行',
        task_id: uniqueTaskId,
        master_task_id: masterTaskId,
      };
    } catch (error) {
      this.logger.error(`[submitTaskToMaster] 提交任务失败`);
      this.logger.error(`[submitTaskToMaster] 错误信息: ${error.message}`);
      this.logger.error(`[submitTaskToMaster] 错误堆栈: ${error.stack}`);

      return {
        success: false,
        message: `提交任务失败: ${error.message}`,
        task_id: null,
      };
    }
  }

  async stopTask(taskId: number): Promise<any> {
    this.logger.log(`[stopTask] 开始停止任务, taskId: ${taskId}`);
    
    const taskStatus = await this.taskStatusService.findOne(taskId);
    if (!taskStatus) {
      this.logger.warn(`[stopTask] 任务不存在, taskId: ${taskId}`);
      return { success: false, message: 'Task not found' };
    }

    this.logger.log(`[stopTask] 当前任务状态: ${taskStatus.status}`);

    // 尝试通过 forwarder service 停止任务（使用任务关联的 worker IP）
    const taskData = taskStatus.data as Record<string, any>;
    const workerIp = taskData?.workerIp || taskData?.worker_ip;
    
    if (workerIp && this.forwarderService) {
      try {
        this.logger.log(`[stopTask] 通过 forwarder service 停止任务, taskId: ${taskId}, workerIp: ${workerIp}`);
        await this.forwarderService.stopTask(workerIp, taskId);
        this.logger.log(`[stopTask] forwarder service 停止请求发送成功`);
      } catch (error) {
        this.logger.warn(`[stopTask] forwarder service 停止请求失败: ${error.message}`);
        // 继续尝试其他方式
      }
    } else if (!this.forwarderService) {
      this.logger.warn(`[stopTask] forwarder service 未初始化，跳过该停止方式`);
    }
    
    // 同时尝试通过主 task service 停止任务
    try {
      this.logger.log(`[stopTask] 发送取消请求到Master, taskId: ${taskId}`);
      const masterTaskId = String(taskId).startsWith('task_')?String(taskId):`task_${taskId}`;
      await this.externalServiceClient.forwardToTaskService('POST', `/master/task/${masterTaskId}/cancel`);
      this.logger.log(`[stopTask] Master取消请求发送成功`);
    } catch (error) {
      this.logger.warn(`[stopTask] Master取消请求失败: ${error.message}`);
    }

    // 手动停止任务时，更新 worker 节点状态
    await this.updateWorkerNodeOnTaskStop(taskId);

    this.logger.log(`[stopTask] 更新任务状态为CANCELLED`);
    await this.taskStatusService.update(taskId, {
      status: 'CANCELLED',
      completedAt: new Date(),
    });

    // 停止轮询
    this.stopPolling(taskId);

    this.logger.log(`[stopTask] 任务停止完成, taskId: ${taskId}`);
    return { success: true, message: 'Task stopped' };
  }

  /**
   * 手动停止任务时更新 worker 节点状态
   */
  private async updateWorkerNodeOnTaskStop(taskId: number) {
    this.logger.log(`[updateWorkerNodeOnTaskStop] 更新 worker 节点状态, taskId: ${taskId}`);
    
    try {
      const task = await this.taskStatusService.findOne(taskId);
      if (!task) {
        this.logger.warn(`[updateWorkerNodeOnTaskStop] 任务不存在, taskId: ${taskId}`);
        return;
      }
      
      // 从 forwarder 中获取 workerIp 和 nodeCountDecreased 标记
      const forwarder = task.forwarder as Record<string, any> || {};
      
      // 检查是否已标记节点计数已减少，避免重复减少
      if (forwarder.nodeCountDecreased) {
        this.logger.log(`[updateWorkerNodeOnTaskStop] 节点计数已减少过，跳过, taskId: ${taskId}`);
        return;
      }
      
      // 优先从 forwarder 中获取 workerIp，其次从 task 属性获取 deviceIp
      const workerIp = forwarder.workerIp || forwarder.worker_ip || task.deviceIp;
      
      // 更新设备状态为NORMAL（释放设备）
      await this.releaseDeviceOnTaskStop(taskId);
      
      if (!workerIp) {
        this.logger.warn(`[updateWorkerNodeOnTaskStop] 任务没有关联的 worker_ip, taskId: ${taskId}`);
        return;
      }
      
      const workerNode = await this.prisma.node.findFirst({
        where: { ipAddress: workerIp },
        select: { id: true, currentDeviceCount: true, maxConcurrentDevices: true }
      });
      
      if (!workerNode) {
        this.logger.warn(`[updateWorkerNodeOnTaskStop] 未找到IP为 ${workerIp} 的节点`);
        return;
      }
      
      const newDeviceCount = Math.max(0, (workerNode.currentDeviceCount || 1) - 1);
      
      await this.prisma.node.update({
        where: { id: workerNode.id },
        data: {
          currentDeviceCount: newDeviceCount,
          lastHeartbeat: new Date(),
        },
      });
      
      // 标记节点计数已减少，防止重复减少（存储在 forwarder 字段中）
      await this.taskStatusService.update(taskId, {
        forwarder: { ...forwarder, nodeCountDecreased: true },
      });
      
      this.logger.log(`[updateWorkerNodeOnTaskStop] worker节点状态更新成功: currentDeviceCount=${newDeviceCount}`);
      
      const maxDevices = workerNode.maxConcurrentDevices || 4;
      const loadScore = Math.round(100 - (newDeviceCount / maxDevices) * 50);
      
      await this.prisma.node.update({
        where: { id: workerNode.id },
        data: { loadScore },
      });
      
      this.logger.log(`[updateWorkerNodeOnTaskStop] worker节点负载评分更新成功: loadScore=${loadScore}`);
      
    } catch (error) {
      this.logger.error(`[updateWorkerNodeOnTaskStop] 更新 worker 节点状态失败: ${error.message}`);
    }
  }

  /**
   * 手动停止任务时释放设备（更新设备状态为NORMAL）
   * @param taskId 任务ID
   */
  private async releaseDeviceOnTaskStop(taskId: number) {
    this.logger.log(`[releaseDeviceOnTaskStop] 手动停止任务，释放设备, taskId: ${taskId}`);
    
    try {
      const deviceIds = await this.prisma.taskStatus.findUnique({
        where: { id: taskId },
        select: { deviceIdArray: true },
      });
      
      if (deviceIds?.deviceIdArray && deviceIds.deviceIdArray.length > 0) {
        for (const deviceId of deviceIds.deviceIdArray) {
          await this.prisma.device.update({
            where: { id: deviceId },
            data: { status: 'NORMAL' },
          });
          this.logger.log(`[releaseDeviceOnTaskStop] 设备状态已更新为NORMAL: deviceId=${deviceId}`);
        }
      }
    } catch (error) {
      this.logger.error(`[releaseDeviceOnTaskStop] 释放设备失败: ${error.message}`);
    }
  }

  async pauseTask(taskId: number): Promise<any> {
    this.logger.log(`[pauseTask] 开始暂停任务, taskId: ${taskId}`);
    
    const taskStatus = await this.taskStatusService.findOne(taskId);
    if (!taskStatus) {
      this.logger.warn(`[pauseTask] 任务不存在, taskId: ${taskId}`);
      return { success: false, message: 'Task not found' };
    }

    this.logger.log(`[pauseTask] 当前任务状态: ${taskStatus.status}`);

    if (taskStatus.status !== 'RUNNING') {
      this.logger.warn(`[pauseTask] 任务不在运行状态, 无法暂停, 当前状态: ${taskStatus.status}`);
      return { success: false, message: 'Task is not running' };
    }

    try {
      this.logger.log(`[pauseTask] 发送暂停请求到Master, taskId: ${taskId}`);
      await this.externalServiceClient.forwardToTaskService('POST', `/master/task/${taskId}/pause`);
      this.logger.log(`[pauseTask] Master暂停请求发送成功`);
    } catch (error) {
      this.logger.warn(`[pauseTask] Master暂停请求失败: ${error.message}`);
    }

    this.logger.log(`[pauseTask] 更新任务状态为PAUSED`);
    await this.taskStatusService.update(taskId, {
      status: 'PAUSED',
    });

    this.logger.log(`[pauseTask] 任务暂停完成, taskId: ${taskId}`);
    return { success: true, message: 'Task paused' };
  }

  async resumeTask(taskId: number): Promise<any> {
    this.logger.log(`[resumeTask] 开始恢复任务, taskId: ${taskId}`);
    
    const taskStatus = await this.taskStatusService.findOne(taskId);
    if (!taskStatus) {
      this.logger.warn(`[resumeTask] 任务不存在, taskId: ${taskId}`);
      return { success: false, message: 'Task not found' };
    }

    this.logger.log(`[resumeTask] 当前任务状态: ${taskStatus.status}`);

    if (taskStatus.status !== 'PAUSED') {
      this.logger.warn(`[resumeTask] 任务不在暂停状态, 无法恢复, 当前状态: ${taskStatus.status}`);
      return { success: false, message: 'Task is not paused' };
    }

    try {
      this.logger.log(`[resumeTask] 发送恢复请求到Master, taskId: ${taskId}`);
      await this.externalServiceClient.forwardToTaskService('POST', `/master/task/${taskId}/resume`);
      this.logger.log(`[resumeTask] Master恢复请求发送成功`);
    } catch (error) {
      this.logger.warn(`[resumeTask] Master恢复请求失败: ${error.message}`);
    }

    this.logger.log(`[resumeTask] 更新任务状态为RUNNING`);
    await this.taskStatusService.update(taskId, {
      status: 'RUNNING',
    });

    this.logger.log(`[resumeTask] 任务恢复完成, taskId: ${taskId}`);
    return { success: true, message: 'Task resumed' };
  }

  async getTaskLog(taskId: number): Promise<any> {
    const taskStatus = await this.taskStatusService.findOne(taskId);
    if (!taskStatus) {
      return { success: false, message: 'Task not found' };
    }

    if (taskStatus.supertestTaskId) {
      try {
        const logContent = `Supertest task ${taskStatus.supertestTaskId} log content...`;
        return {
          success: true,
          logContent,
          supertestTaskId: taskStatus.supertestTaskId,
        };
      } catch (error) {
        this.logger.error('Error getting supertest log:', error);
        return {
          success: false,
          message: 'Failed to get supertest log',
        };
      }
    }

    return {
      success: true,
      logLink: taskStatus.logLink || 'No log link available',
    };
  }

  async pollTaskLog(taskId: number, timeout: number = 3600000): Promise<any> {
    return this.getTaskLog(taskId);
  }

  async updateTaskProgress(taskId: number, progress: number, currentTest: string): Promise<any> {
    await this.taskStatusService.update(taskId, {
      progress,
      currentTest,
    });
    return { success: true };
  }

  async processCidaLog(taskId: number): Promise<any> {
    this.logger.log(`Processing CIDA log for task ${taskId}`);
    return { success: true, message: 'CIDA log processed' };
  }

  async stopStressTask(taskId: number): Promise<any> {
    return this.stopTask(taskId);
  }

  async getStressLog(taskId: number): Promise<any> {
    return this.getTaskLog(taskId);
  }

  async getStressStatus(taskId: number): Promise<any> {
    const taskStatus = await this.taskStatusService.findOne(taskId);
    if (!taskStatus) {
      return { success: false, message: 'Task not found' };
    }

    return {
      success: true,
      taskId: taskStatus.taskId,
      status: taskStatus.status,
      progress: taskStatus.progress,
      currentTest: taskStatus.currentTest,
      message: taskStatus.message,
    };
  }
}
