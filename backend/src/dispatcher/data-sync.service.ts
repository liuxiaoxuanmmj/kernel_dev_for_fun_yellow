import { Injectable, Logger, forwardRef, Inject } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TaskStatusService, TaskSyncData } from './task-status.service';

export interface MasterTaskData {
  taskId?: string | number;
  status?: string;
  progress?: number;
  message?: string;
  currentTest?: any;
  testServices?: any;
  
  deviceInfo?: {
    deviceSn?: string;
    deviceId?: string;
    deviceIp?: string;
    deviceModel?: string;
    deviceName?: string;
    ohosVersion?: string;
    internalVersion?: string;
    executor?: string;
    batteryLevel?: number;
    status?: string;
  };
  
  device?: {
    deviceSn?: string;
    deviceId?: string;
    deviceIp?: string;
    deviceModel?: string;
    deviceName?: string;
    ohosVersion?: string;
    internalVersion?: string;
    executor?: string;
    batteryLevel?: number;
    status?: string;
  };
  
  logLinks?: Record<string, string>;
  reportLinks?: Record<string, string>;
  logLink?: string;
  
  result?: {
    passed?: number;
    failed?: number;
    skipped?: number;
    total?: number;
    duration?: number;
    testCaseResults?: any[];
    [key: string]: any;
  };
  
  testResults?: any;
  
  submittedAt?: string;
  startedAt?: string;
  completedAt?: string;
  supertestTaskId?: string;
  testCaseCount?: number;
  testCases?: any[];
}

@Injectable()
export class DataSyncService {
  private readonly logger = new Logger(DataSyncService.name);

  constructor(
    private readonly prisma: PrismaService,
    @Inject(forwardRef(() => TaskStatusService))
    private readonly taskStatusService: TaskStatusService,
  ) {}

  private formatPullTime(createdAt: string | Date): string {
    let date: Date;
    if (typeof createdAt === 'string') {
      date = new Date(createdAt);
    } else {
      date = createdAt;
    }

    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    const hours = String(date.getHours()).padStart(2, '0');
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const seconds = String(date.getSeconds()).padStart(2, '0');

    return `${year}${month}${day}${hours}${minutes}${seconds}`;
  }

  async syncTaskDataFromMaster(taskId: number, masterData: MasterTaskData): Promise<any> {
    this.logger.log(`[syncTaskDataFromMaster] ========== 开始同步任务数据 ==========`);
    this.logger.log(`[syncTaskDataFromMaster] taskId: ${taskId}`);
    this.logger.log(`[syncTaskDataFromMaster] Master返回原始数据: ${JSON.stringify(masterData, null, 2)}`);

    if (!masterData) {
      this.logger.warn(`[syncTaskDataFromMaster] masterData为空, 跳过同步`);
      return null;
    }

    const args = (masterData as any).args || {};
    this.logger.log(`[syncTaskDataFromMaster] 解析args字段: ${JSON.stringify(args)}`);

    const rawStatus = (masterData as any).status || (masterData as any).task_status || (masterData as any).taskStatus;
    const rawProgress = (masterData as any).progress || (masterData as any).task_progress || (masterData as any).taskProgress;
    const rawMessage = (masterData as any).message || (masterData as any).task_message || (masterData as any).taskMessage;
    const rawCurrentTest = (masterData as any).currentTest || (masterData as any).current_test || (masterData as any).currentTestCase;
    const rawTestServices = (masterData as any).testServices || (masterData as any).test_services || (masterData as any).services || args.test_services || args.services;
    const rawCreatorId = (masterData as any).creatorId || (masterData as any).creator_id || args.creator_id || args.creatorId;
    const rawCreatorName = (masterData as any).creatorName || (masterData as any).creator_name || args.creator_name || args.creatorName;
    const rawSubmittedAt = (masterData as any).submittedAt || (masterData as any).submitted_at || (masterData as any).startedAt || (masterData as any).started_at || (masterData as any).start_time;
    const rawCompletedAt = (masterData as any).completedAt || (masterData as any).completed_at || (masterData as any).end_time || (masterData as any).finish_time;
    const rawLogLinks = (masterData as any).logLinks || (masterData as any).log_links || (masterData as any).logs || args.log_links || args.logs;
    const rawLogLink = (masterData as any).logLink || (masterData as any).log_link || (masterData as any).log_url || args.log_link || args.log_url;
    const rawReportLinks = (masterData as any).reportLinks || (masterData as any).report_links || (masterData as any).reports || args.report_links || args.reports;
    const rawSupertestTaskId = (masterData as any).supertestTaskId || (masterData as any).supertest_task_id;
    const rawTestType = (masterData as any).testType || (masterData as any).test_type || args.test_type;
    const resultData = (masterData as any).result || (masterData as any).testResults || (masterData as any).test_results || (masterData as any).results;

    const deviceInfo = (masterData as any).deviceInfo || (masterData as any).device_info || (masterData as any).device || {};
    const directDeviceFields = {
      deviceSn: (masterData as any).deviceSn || (masterData as any).device_sn || args.device_sn,
      deviceId: (masterData as any).deviceId || (masterData as any).device_id || args.device_id,
      deviceIp: (masterData as any).deviceIp || (masterData as any).device_ip || args.device_ip || (masterData as any).executor || args.executor,
      deviceName: (masterData as any).deviceName || (masterData as any).device_name || args.device_name,
      deviceModel: (masterData as any).deviceModel || (masterData as any).device_model || args.device_model,
      ohosVersion: (masterData as any).ohosVersion || (masterData as any).ohos_version || (masterData as any).os_version || args.ohos_version || args.os_version,
      internalVersion: (masterData as any).internalVersion || (masterData as any).internal_version || args.internal_version,
      batteryLevel: (masterData as any).batteryLevel || (masterData as any).battery_level || args.battery_level,
    };
    const mergedDeviceInfo = {
      deviceSn: deviceInfo.deviceSn || directDeviceFields.deviceSn,
      deviceId: deviceInfo.deviceId || directDeviceFields.deviceId,
      deviceIp: deviceInfo.deviceIp || deviceInfo.executor || directDeviceFields.deviceIp,
      deviceName: deviceInfo.deviceName || directDeviceFields.deviceName,
      deviceModel: deviceInfo.deviceModel || directDeviceFields.deviceModel,
      ohosVersion: deviceInfo.ohosVersion || directDeviceFields.ohosVersion,
      internalVersion: deviceInfo.internalVersion || directDeviceFields.internalVersion,
      batteryLevel: deviceInfo.batteryLevel ?? directDeviceFields.batteryLevel,
      status: deviceInfo.status,
    };

    const syncData: TaskSyncData = {
      ...(rawStatus && { status: rawStatus }),
      ...(rawProgress !== undefined && { progress: rawProgress }),
      ...(rawMessage !== undefined && { message: rawMessage }),
      ...(rawCurrentTest !== undefined && { currentTest: rawCurrentTest }),
      ...(rawTestServices && { testServices: rawTestServices }),
      ...(rawCreatorId && { creatorId: rawCreatorId }),
      ...(rawCreatorName && { creatorName: rawCreatorName }),
      ...(rawSubmittedAt && { submittedAt: rawSubmittedAt }),
      ...(rawCompletedAt && { completedAt: rawCompletedAt }),
      ...(rawLogLinks && { logLinks: rawLogLinks }),
      ...(rawLogLink && { logLink: rawLogLink }),
      ...(rawReportLinks && { reportLinks: rawReportLinks }),
      ...(rawSupertestTaskId && { supertestTaskId: rawSupertestTaskId }),
      ...(rawTestType && { testType: rawTestType }),
      ...(resultData && { result: resultData }),
      ...(args && { args }),
      deviceInfo: mergedDeviceInfo,
    };

    const result = await this.taskStatusService.syncTaskStatus(taskId, syncData);

    if (!result) {
      return null;
    }

    const rawTestCaseCount = (masterData as any).testCaseCount || (masterData as any).test_case_count || (masterData as any).case_count || args.test_case_count || args.case_count;
    const rawTestCases = (masterData as any).testCases || (masterData as any).test_cases || (masterData as any).cases || args.test_cases || args.cases;

    if (rawTestCaseCount !== undefined || rawTestCases !== undefined) {
      const existingResults = (result.testResults as any) || {};
      const newResults: any = { ...existingResults };
      if (rawTestCaseCount !== undefined) newResults.total = rawTestCaseCount;
      if (rawTestCases !== undefined) newResults.testCases = rawTestCases;

      try {
        return await this.prisma.taskStatus.update({
          where: { id: taskId },
          data: { testResults: newResults },
        });
      } catch (error) {
        this.logger.error(`[syncTaskDataFromMaster] 更新testCases失败: ${error.message}`);
      }
    }

    return result;
  }

  async syncDeviceData(deviceInfo: any): Promise<boolean> {
    this.logger.log(`[syncDeviceData] 同步设备数据: ${JSON.stringify(deviceInfo)}`);

    if (!deviceInfo || !deviceInfo.deviceSn) {
      this.logger.warn(`[syncDeviceData] 设备信息无效, 跳过同步`);
      return false;
    }

    try {
      const existingDevice = await this.prisma.device.findUnique({
        where: { sn: deviceInfo.deviceSn },
      });

      const incoming: Record<string, any> = {};
      if (deviceInfo.deviceModel) incoming.deviceModel = deviceInfo.deviceModel;
      if (deviceInfo.deviceName) incoming.deviceName = deviceInfo.deviceName;
      if (deviceInfo.ohosVersion) incoming.ohosVersion = deviceInfo.ohosVersion;
      if (deviceInfo.internalVersion) incoming.internalVersion = deviceInfo.internalVersion;
      if (deviceInfo.executor) incoming.executor = deviceInfo.executor;
      const batteryLevel = typeof deviceInfo.batteryLevel === 'number' && deviceInfo.batteryLevel >= 0 && deviceInfo.batteryLevel <= 100 
        ? deviceInfo.batteryLevel 
        : 50;
      if (deviceInfo.batteryLevel !== undefined) incoming.batteryLevel = batteryLevel;
      if (deviceInfo.status) incoming.status = deviceInfo.status;

      const isAbnormal = (v: any): boolean => {
        if (v === null || v === undefined || v === '') return true;
        if (typeof v === 'string') {
          const l = v.toLowerCase();
          if (l === 'unknown' || l === 'device not found' || l.startsWith('/bin/sh') || l.startsWith('/bin/bash')) return true;
          if (/get parameter.*fail!\s*errnum is/i.test(v)) return true;
        }
        return false;
      };

      const BASE_FIELDS = ['deviceModel', 'deviceName', 'cpu', 'ram', 'rom', 'storageDevice', 'assetCode'];
      const DYNAMIC_FIELDS = ['executor', 'status', 'ohosVersion', 'internalVersion', 'batteryLevel'];

      let updateData: Record<string, any> = {};
      if (existingDevice) {
        for (const f of BASE_FIELDS) {
          if (incoming[f] !== undefined && isAbnormal(existingDevice[f]) && !isAbnormal(incoming[f])) {
            updateData[f] = incoming[f];
          }
        }
        for (const f of DYNAMIC_FIELDS) {
          if (incoming[f] !== undefined && !isAbnormal(incoming[f])) {
            updateData[f] = incoming[f];
          }
        }
      } else {
        updateData = incoming;
      }

      if (existingDevice) {
        await this.prisma.device.update({
          where: { sn: deviceInfo.deviceSn },
          data: updateData,
        });
        this.logger.log(`[syncDeviceData] 设备更新成功, sn: ${deviceInfo.deviceSn}`);
      } else {
        await this.prisma.device.create({
          data: {
            sn: deviceInfo.deviceSn,
            executor: deviceInfo.executor || '',
            assetCode: deviceInfo.deviceSn,
            deviceName: deviceInfo.deviceName || 'Unknown',
            deviceModel: deviceInfo.deviceModel || 'Unknown',
            cpu: 'Unknown',
            ram: 'Unknown',
            rom: 'Unknown',
            ...updateData,
          },
        });
        this.logger.log(`[syncDeviceData] 设备创建成功, sn: ${deviceInfo.deviceSn}`);
      }

      return true;
    } catch (error) {
      this.logger.error(`[syncDeviceData] 同步失败, sn: ${deviceInfo.deviceSn}, error: ${error.message}`);
      return false;
    }
  }

  async formatTaskForResponse(task: any, includeTestCase: boolean = false): Promise<any> {
    this.logger.log(`[formatTaskForResponse] 格式化任务响应数据, includeTestCase: ${includeTestCase}`);

    const forwarder = (task.forwarder as any) || {};
    const testResults = (task.testResults as any) || {};

    this.logger.log(`[formatTaskForResponse] forwarder: ${JSON.stringify(forwarder)}`);
    this.logger.log(`[formatTaskForResponse] testResults: ${JSON.stringify(testResults)}`);
    this.logger.log(`[formatTaskForResponse] tasklogLinks: ${JSON.stringify(task.tasklogLinks)}`);
    this.logger.log(`[formatTaskForResponse] logLink: ${task.logLink}`);
    this.logger.log(`[formatTaskForResponse] testType: ${task.testType}`);

    let logLinks = task.tasklogLinks || (task.logLink ? { main: task.logLink } : null);

    if (!logLinks && forwarder.deviceSn && task.createdAt) {
      const pullTime = this.formatPullTime(task.createdAt);
      const logBasePath = `/shared2/device_test_log/log/${forwarder.deviceSn}/${pullTime}`;
      logLinks = {
        main: `file://${logBasePath}/main.log`,
      };
      this.logger.log(`[formatTaskForResponse] 构建运行中日志链接: ${JSON.stringify(logLinks)}`);
    }

    if (logLinks) {
      const fixedLogLinks: Record<string, string> = {};
      for (const [key, value] of Object.entries(logLinks)) {
        const pathValue = String(value);
        if (pathValue && !pathValue.startsWith('http://') && !pathValue.startsWith('https://') && !pathValue.startsWith('file://')) {
          fixedLogLinks[key] = `file://${pathValue}`;
        } else {
          fixedLogLinks[key] = pathValue;
        }
      }
      logLinks = fixedLogLinks;
    }

    let testCaseInfo: { name: string; suiteName: string; startTime: Date } | null = null;
    if (includeTestCase && task.id) {
      try {
        // 直接从 BaseTestResult 表查询测试用例信息
        const baseTestResult = await this.prisma.baseTestResult.findFirst({
          where: { task: BigInt(task.id) },
          select: {
            testcase: true,
            testsuite: true,
            startTime: true,
          },
        });
        if (baseTestResult) {
          testCaseInfo = {
            name: baseTestResult.testcase,
            suiteName: baseTestResult.testsuite,
            startTime: baseTestResult.startTime,
          };
          this.logger.log(`[formatTaskForResponse] 从数据库获取到测试用例信息: ${JSON.stringify(testCaseInfo)}`);
        }
      } catch (error) {
        this.logger.error(`[formatTaskForResponse] 获取测试用例信息失败: ${error.message}`);
      }
    }

    let currentDuration = task.currentDuration;
    
    // 如果 currentDuration 不存在，动态计算
    if (currentDuration === null || currentDuration === undefined) {
      if (task.submittedAt) {
        const submittedTime = new Date(task.submittedAt).getTime();
        const endTime = task.completedAt ? new Date(task.completedAt).getTime() : Date.now();
        currentDuration = BigInt(Math.floor((endTime - submittedTime) / 1000));
      } else {
        currentDuration = null;
      }
    }

    return {
      ...task,
      task_id: task.id,
      taskId: task.taskId,
      taskName: task.taskName,
      creatorId: task.creatorId,
      creatorName: task.creatorName,
      taskSource: task.taskSource,
      testType: task.testType,
      status: task.status,
      message: task.message,
      progress: task.progress,
      testServices: task.testServices,
      currentTest: task.currentTest,
      logLinks: logLinks,
      reportLinks: task.taskreportLinks,
      log_links: logLinks,
      createdAt: task.createdAt,
      created_at: task.createdAt,
      submittedAt: task.submittedAt,
      completedAt: task.completedAt,
      completed_at: task.completedAt,
      currentDuration: currentDuration,
      deviceSn: forwarder.deviceSn || null,
      device_sn: forwarder.deviceSn || null,
      deviceId: forwarder.deviceId || null,
      deviceIp: forwarder.deviceIp || null,
      device_ip: forwarder.deviceIp || null,
      deviceName: forwarder.deviceName || null,
      deviceModel: forwarder.deviceModel || null,
      ohosVersion: forwarder.ohosVersion || null,
      internalVersion: forwarder.internalVersion || null,
      batteryLevel: forwarder.batteryLevel || null,
      deviceStatus: forwarder.deviceStatus || null,
      forwarder: forwarder,
      testCaseCount: testResults.total || null,
      testCases: testResults.testCases || null,
      test_cases: testResults.testCases || null,
      testResults: testResults,
      result: testResults,
      testCase: testCaseInfo,
    };
  }
}
