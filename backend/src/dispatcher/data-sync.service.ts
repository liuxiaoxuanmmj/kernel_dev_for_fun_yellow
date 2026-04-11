import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { mapMasterStatusToDb } from './status-mapper';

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

  constructor(private readonly prisma: PrismaService) {}

  async syncTaskDataFromMaster(taskId: number, masterData: MasterTaskData): Promise<any> {
    this.logger.log(`[syncTaskDataFromMaster] ========== 开始同步任务数据 ==========`);
    this.logger.log(`[syncTaskDataFromMaster] taskId: ${taskId}`);
    this.logger.log(`[syncTaskDataFromMaster] Master返回原始数据: ${JSON.stringify(masterData, null, 2)}`);

    if (!masterData) {
      this.logger.warn(`[syncTaskDataFromMaster] masterData为空, 跳过同步`);
      return null;
    }

    const existingTask = await this.prisma.taskStatus.findUnique({
      where: { id: taskId },
    });

    if (!existingTask) {
      this.logger.warn(`[syncTaskDataFromMaster] 任务不存在, taskId: ${taskId}`);
      return null;
    }

    this.logger.log(`[syncTaskDataFromMaster] 现有任务数据:`);
    this.logger.log(`[syncTaskDataFromMaster] - status: ${existingTask.status}`);
    this.logger.log(`[syncTaskDataFromMaster] - forwarder: ${JSON.stringify(existingTask.forwarder)}`);
    this.logger.log(`[syncTaskDataFromMaster] - testResults: ${JSON.stringify(existingTask.testResults)}`);

    const updateData: any = {};

    const rawStatus = (masterData as any).status || (masterData as any).task_status || (masterData as any).taskStatus;
    if (rawStatus) {
      const dbStatus = mapMasterStatusToDb(rawStatus);
      updateData.status = dbStatus;
      this.logger.log(`[syncTaskDataFromMaster] 状态转换: ${rawStatus} -> ${dbStatus}`);
    }

    const rawProgress = (masterData as any).progress || (masterData as any).task_progress || (masterData as any).taskProgress;
    if (rawProgress !== undefined) {
      updateData.progress = rawProgress;
      this.logger.log(`[syncTaskDataFromMaster] 进度: ${rawProgress}`);
    }

    const rawMessage = (masterData as any).message || (masterData as any).task_message || (masterData as any).taskMessage;
    if (rawMessage !== undefined) {
      updateData.message = rawMessage;
      this.logger.log(`[syncTaskDataFromMaster] 消息: ${rawMessage}`);
    }

    const rawCurrentTest = (masterData as any).currentTest || (masterData as any).current_test || (masterData as any).currentTestCase;
    if (rawCurrentTest !== undefined) {
      updateData.currentTest = rawCurrentTest;
      this.logger.log(`[syncTaskDataFromMaster] 当前测试: ${JSON.stringify(rawCurrentTest)}`);
    }

    const rawTestServices = (masterData as any).testServices || (masterData as any).test_services || (masterData as any).services;
    if (rawTestServices !== undefined) {
      updateData.testServices = rawTestServices;
      this.logger.log(`[syncTaskDataFromMaster] 测试服务: ${JSON.stringify(rawTestServices)}`);
    }

    const rawSubmittedAt = (masterData as any).submittedAt || (masterData as any).submitted_at || (masterData as any).startedAt || (masterData as any).started_at || (masterData as any).start_time;
    if (rawSubmittedAt) {
      updateData.submittedAt = rawSubmittedAt;
      this.logger.log(`[syncTaskDataFromMaster] 提交时间: ${rawSubmittedAt}`);
    }

    const args = (masterData as any).args || {};
    this.logger.log(`[syncTaskDataFromMaster] 解析args字段: ${JSON.stringify(args)}`);

    const deviceInfo = (masterData as any).deviceInfo || (masterData as any).device_info || (masterData as any).device || {};
    this.logger.log(`[syncTaskDataFromMaster] 解析设备信息(deviceInfo/device/device_info): ${JSON.stringify(deviceInfo)}`);
    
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
    
    this.logger.log(`[syncTaskDataFromMaster] 直接字段设备信息(含args): ${JSON.stringify(directDeviceFields)}`);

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
    
    this.logger.log(`[syncTaskDataFromMaster] 合并后设备信息: ${JSON.stringify(mergedDeviceInfo)}`);

    if (mergedDeviceInfo.deviceSn || mergedDeviceInfo.deviceId || mergedDeviceInfo.deviceIp || mergedDeviceInfo.deviceModel) {
      const existingForwarder = (existingTask.forwarder as any) || {};
      const newForwarder = {
        ...existingForwarder,
      };

      if (mergedDeviceInfo.deviceSn) newForwarder.deviceSn = mergedDeviceInfo.deviceSn;
      if (mergedDeviceInfo.deviceId) newForwarder.deviceId = mergedDeviceInfo.deviceId;
      if (mergedDeviceInfo.deviceIp) newForwarder.deviceIp = mergedDeviceInfo.deviceIp;
      if (mergedDeviceInfo.deviceName) newForwarder.deviceName = mergedDeviceInfo.deviceName;
      if (mergedDeviceInfo.deviceModel) newForwarder.deviceModel = mergedDeviceInfo.deviceModel;
      if (mergedDeviceInfo.ohosVersion) newForwarder.ohosVersion = mergedDeviceInfo.ohosVersion;
      if (mergedDeviceInfo.internalVersion) newForwarder.internalVersion = mergedDeviceInfo.internalVersion;
      if (mergedDeviceInfo.batteryLevel !== undefined) newForwarder.batteryLevel = mergedDeviceInfo.batteryLevel;
      if (mergedDeviceInfo.status) newForwarder.deviceStatus = mergedDeviceInfo.status;

      updateData.forwarder = newForwarder;
      this.logger.log(`[syncTaskDataFromMaster] 更新forwarder: ${JSON.stringify(newForwarder)}`);
    }

    const resultData = (masterData as any).result || (masterData as any).testResults || (masterData as any).test_results || (masterData as any).results;
    this.logger.log(`[syncTaskDataFromMaster] 解析测试结果(result/testResults/test_results): ${JSON.stringify(resultData)}`);
    
    if (resultData) {
      const existingResults = (existingTask.testResults as any) || {};
      const newResults = {
        ...existingResults,
      };

      if (resultData.passed !== undefined) newResults.passed = resultData.passed;
      if (resultData.failed !== undefined) newResults.failed = resultData.failed;
      if (resultData.skipped !== undefined) newResults.skipped = resultData.skipped;
      if (resultData.total !== undefined) newResults.total = resultData.total;
      if (resultData.duration !== undefined) newResults.duration = resultData.duration;
      if (resultData.testCaseResults) newResults.testCaseResults = resultData.testCaseResults;

      updateData.testResults = newResults;
      this.logger.log(`[syncTaskDataFromMaster] 更新testResults: ${JSON.stringify(newResults)}`);
    }

    const rawTestCaseCount = (masterData as any).testCaseCount || (masterData as any).test_case_count || (masterData as any).case_count || args.test_case_count || args.case_count;
    if (rawTestCaseCount !== undefined) {
      const existingResults = (existingTask.testResults as any) || {};
      updateData.testResults = {
        ...existingResults,
        total: rawTestCaseCount,
      };
      this.logger.log(`[syncTaskDataFromMaster] 用例数量: ${rawTestCaseCount}`);
    }

    const rawTestCases = (masterData as any).testCases || (masterData as any).test_cases || (masterData as any).cases || args.test_cases || args.cases;
    if (rawTestCases !== undefined) {
      const existingResults = updateData.testResults || (existingTask.testResults as any) || {};
      updateData.testResults = {
        ...existingResults,
        testCases: rawTestCases,
      };
      this.logger.log(`[syncTaskDataFromMaster] 测试用例: ${JSON.stringify(rawTestCases).substring(0, 200)}...`);
    }

    const rawLogLinks = (masterData as any).logLinks || (masterData as any).log_links || (masterData as any).logs || args.log_links || args.logs;
    if (rawLogLinks) {
      updateData.tasklogLinks = rawLogLinks;
      this.logger.log(`[syncTaskDataFromMaster] 日志链接: ${JSON.stringify(rawLogLinks)}`);
    }

    const rawLogLink = (masterData as any).logLink || (masterData as any).log_link || (masterData as any).log_url || args.log_link || args.log_url;
    if (rawLogLink) {
      updateData.logLink = rawLogLink;
      this.logger.log(`[syncTaskDataFromMaster] 单个日志链接: ${rawLogLink}`);
    }

    const dbStatus = updateData.status || existingTask.status;
    if (['COMPLETED', 'FAILED', 'CANCELLED', 'ERROR'].includes(dbStatus)) {
      this.logger.log(`[syncTaskDataFromMaster] 任务结束状态, 同步完成数据`);
      
      const rawCompletedAt = (masterData as any).completedAt || (masterData as any).completed_at || (masterData as any).end_time || (masterData as any).finish_time;
      updateData.completedAt = rawCompletedAt ? new Date(rawCompletedAt) : new Date();

      const rawReportLinks = (masterData as any).reportLinks || (masterData as any).report_links || (masterData as any).reports || args.report_links || args.reports;
      if (rawReportLinks) {
        updateData.taskreportLinks = rawReportLinks;
        this.logger.log(`[syncTaskDataFromMaster] 报告链接: ${JSON.stringify(rawReportLinks)}`);
      }

      const rawSupertestTaskId = (masterData as any).supertestTaskId || (masterData as any).supertest_task_id;
      if (rawSupertestTaskId) {
        updateData.supertestTaskId = rawSupertestTaskId;
      }
    }

    this.logger.log(`[syncTaskDataFromMaster] 最终更新数据: ${JSON.stringify(updateData, null, 2)}`);

    if (Object.keys(updateData).length === 0) {
      this.logger.log(`[syncTaskDataFromMaster] 没有需要更新的数据`);
      return existingTask;
    }

    try {
      const result = await this.prisma.taskStatus.update({
        where: { id: taskId },
        data: updateData,
      });
      this.logger.log(`[syncTaskDataFromMaster] 任务数据同步成功, taskId: ${taskId}`);
      return result;
    } catch (error) {
      this.logger.error(`[syncTaskDataFromMaster] 同步失败, taskId: ${taskId}, error: ${error.message}`);
      return null;
    }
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

      const updateData: any = {};
      if (deviceInfo.deviceModel) updateData.deviceModel = deviceInfo.deviceModel;
      if (deviceInfo.deviceName) updateData.deviceName = deviceInfo.deviceName;
      if (deviceInfo.ohosVersion) updateData.ohosVersion = deviceInfo.ohosVersion;
      if (deviceInfo.internalVersion) updateData.internalVersion = deviceInfo.internalVersion;
      if (deviceInfo.executor) updateData.executor = deviceInfo.executor;
      if (deviceInfo.batteryLevel !== undefined) updateData.batteryLevel = deviceInfo.batteryLevel;
      if (deviceInfo.status) updateData.status = deviceInfo.status;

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

  formatTaskForResponse(task: any): any {
    this.logger.log(`[formatTaskForResponse] 格式化任务响应数据`);

    const forwarder = (task.forwarder as any) || {};
    const testResults = (task.testResults as any) || {};

    this.logger.log(`[formatTaskForResponse] forwarder: ${JSON.stringify(forwarder)}`);
    this.logger.log(`[formatTaskForResponse] testResults: ${JSON.stringify(testResults)}`);
    this.logger.log(`[formatTaskForResponse] tasklogLinks: ${JSON.stringify(task.tasklogLinks)}`);
    this.logger.log(`[formatTaskForResponse] logLink: ${task.logLink}`);

    const logLinks = task.tasklogLinks || (task.logLink ? { main: task.logLink } : null);

    return {
      ...task,
      task_id: task.id,
      taskId: task.taskId,
      taskName: task.taskName,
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
      currentDuration: task.currentDuration,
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
    };
  }
}
