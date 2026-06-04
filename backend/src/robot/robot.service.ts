import { Injectable, Logger } from '@nestjs/common';
import { TaskStatusService } from '../dispatcher/task-status.service.js';
import { ExternalServiceClient, TaskSubmitRequest } from '../dispatcher/external-service.client.js';
import { PrismaService } from '../prisma/prisma.service.js';

export interface RobotTaskDto {
  taskType: string;
  version: string;
  deviceList: string[];
  deviceType: 'local' | 'remote';
  deviceModel?: string;  // 设备型号，如 HED-AL00
  deviceIp?: string;     // 设备实际连接 IP
  longestTime?: number;  // 测试时长（小时），默认 12
  imageResourceUrl?: string;
  sourcePath?: string;
  displayPath?: string;
  notFlash?: boolean;
  isUserImage?: boolean;
  monitorList?: string[];
  testcaseId?: number;   // 测试用例 ID（用于写入 BaseTestResult）
}

export interface RobotTaskResponse {
  success: boolean;
  message: string;
  jobId?: string;
  task_id?: string;  // 数据库任务ID，用于前端查询
}

export interface FuncTestDto {
  taskType: 'SYSTEM_FUNC_GENERAL';
  version: string;
  versionSystem: 'ohos' | 'hongmeng';
  buildType: 'debug' | 'release';
  versionBranch: 'hmcc' | 'hmdev';
  coderepoUrl: string;
  coderepoBranch: string;
  ulistMode: 'all' | 'url' | 'custom';
  ulistUrl?: string;
  ulistCustomCases?: string[];
  backlist?: string[];
  imageResourceUrl?: string;
  notFlash: boolean;
  longestTime: number;
  deviceList: string[];
  deviceType: 'local' | 'remote';
  deviceModel?: string;
  deviceIp?: string;     // 设备实际连接 IP
  testcaseId?: number;
}

export interface FuncTaskResponse {
  success: boolean;
  message: string;
  task_id?: string;
  invalid_cases?: string[];
}

@Injectable()
export class RobotService {
  private readonly logger = new Logger(RobotService.name);

  /**
   * 根据 testType 前缀推断一级分类（level1）。
   *
   * Robot 服务仅处理以下类型（参见 isRobotTestType）：
   *   - SYSTEM_STABILITY_*  → 稳定性测试
   *   - KERNEL_STABILITY_*  → 稳定性测试（当前仅 MEMORY）
   *   - SYSTEM_FUNC_GENERAL → 功能测试
   *
   * 若后续新增 Robot 类型，需在此方法补充对应前缀判断。
   */
  private getLevel1FromTestType(testType: string): string {
    if (testType.startsWith('SYSTEM_STABILITY_') || testType.startsWith('KERNEL_STABILITY_')) {
      return '稳定性测试';
    }
    if (testType === 'SYSTEM_FUNC_GENERAL') {
      return '功能测试';
    }
    return '功能测试';
  }

  constructor(
    private readonly taskStatusService: TaskStatusService,
    private readonly externalServiceClient: ExternalServiceClient,
    private readonly prisma: PrismaService,
  ) {}

  /**
   * 提交 Robot 压测任务
   * @param dto 任务参数
   * @param currentUser 当前登录用户信息
   *
   * 流程:
   * 1. 创建 TaskStatus 记录（status=CREATED）
   * 2. 调用 Master /master/task/submit 接口，由 Master 分发到 Worker 执行
   * 3. Worker 负责：锁定设备 → 选择 port → 生成 YAML → Client send → 回填/释放
   */
  async submitTask(dto: RobotTaskDto, currentUser?: any): Promise<RobotTaskResponse> {
    let dbTaskId: number = 0;

    this.logger.log(`[submitTask] 接收到任务请求, deviceType: ${dto.deviceType}, deviceList: ${JSON.stringify(dto.deviceList)}`);

    try {
      // ========== 1. 判断是否为 Robot 相关用例 ==========
      if (!this.isRobotTestType(dto.taskType)) {
        return {
          success: false,
          message: `测试类型 ${dto.taskType} 不是 Robot 相关用例`,
        };
      }

      // ========== 2. 准备任务记录所需的信息 ==========
      const clientIp = dto.deviceIp || 'unknown';
      const userId = currentUser?.userId || currentUser?.email || 'unknown';
      const userName = currentUser?.username || currentUser?.displayName || userId;
      const creatorId = `${userId}_${clientIp}`;
      const creatorName = userName;
      const testType = dto.taskType;

      // ========== 3. 创建任务记录（status=CREATED）获取数据库 ID ==========
      const tempTaskId = `robot_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
      const createResult = await this.taskStatusService.create({
        taskId: tempTaskId,
        status: 'CREATED',
        testType: testType,
        isLocal: dto.deviceType === 'local',
        createdBy: userId,
        creatorId: creatorId,
        creatorName: creatorName,
        taskName: `${dto.taskType} 压测 - ${dto.version}`,
        submittedAt: new Date(),
        testServices: {
          [testType]: {
            status: 'PENDING',
            passed: 0,
            failed: 0,
            level1: this.getLevel1FromTestType(testType),
            level2: testType,
          }
        },
      });

      dbTaskId = Number(createResult.id);
      this.logger.log(`[submitTask] 任务记录创建成功, dbTaskId=${dbTaskId}, tempTaskId=${tempTaskId}`);

      // ========== 4. 更新任务的其他字段 ==========
      // 从 deviceList 提取设备SN（格式如 "hdc:68Q0123327000068"，SN 为冒号后部分）
      const deviceSnList = dto.deviceList
        .map(d => d.includes(':') ? d.split(':').pop() : d)
        .filter(Boolean);
      const primaryDeviceSn = deviceSnList[0] || null;

      // deviceIp：前端传入的设备实际连接 IP
      const deviceIp = dto.deviceIp || null;

      // deviceId：查询 Device 表中对应 SN 的记录 ID
      let deviceId: number | null = null;
      if (primaryDeviceSn) {
        const existingDevice = await this.prisma.device.findUnique({ where: { sn: primaryDeviceSn } });
        if (existingDevice) {
          deviceId = Number(existingDevice.id);
        }
      }

      await this.taskStatusService.update(dbTaskId, {
        flashVersion: dto.imageResourceUrl || null,
        forwarder: {
          deviceSn: primaryDeviceSn,
          deviceId: deviceId,
          deviceIp: deviceIp,
          deviceModel: dto.deviceModel || null,
        },
        currentTest: {
          subType: dto.taskType,
          version: dto.version,
          monitorList: dto.monitorList || [],
          deviceList: dto.deviceList,
          runDuration: dto.longestTime,
          notFlash: dto.notFlash,
          imageResourceUrl: dto.imageResourceUrl,
        },
      });

      // ========== 5. 构建 Master 请求并发送 ==========
      const callbackUrl = `${process.env.BACKEND_URL || 'http://localhost:3000'}/api/dispatcher/callback/result`;

      // 构建 robot_config，透传给 Worker
      const robotConfig = {
        taskType: dto.taskType,
        version: dto.version,
        deviceList: dto.deviceList,
        deviceType: dto.deviceType,
        deviceModel: dto.deviceModel || 'HED-AL00',
        longestTime: dto.longestTime || 12,
        imageResourceUrl: dto.imageResourceUrl,
        notFlash: dto.notFlash,
        isUserImage: dto.isUserImage,
        monitorList: dto.monitorList,
        testcaseId: dto.testcaseId,  // 传递用例 ID
      };

      // deviceList 中的值是 Master 侧的设备标识（如 "hdc:68Q0123327000068"），
      // 直接传给 Master 的 device_selection.device_ids
      const masterRequest: TaskSubmitRequest = {
        task_id: tempTaskId,
        callback_url: callbackUrl,
        device_selection: {
          mode: 'specific',
          device_ids: dto.deviceList,
        },
        test_type: 'ROBOT',
        test_cases: [],
        test_commands: [],
        run_duration: (dto.longestTime || 12) * 3600,
        device_type: dto.deviceType,
        device_ip: dto.deviceIp || undefined,
        device_sn: primaryDeviceSn || undefined,
        robot_config: robotConfig,
      };

      this.logger.log(`[submitTask] 发送任务到 Master: tempTaskId=${tempTaskId}, test_type=ROBOT, device_ip=${dto.deviceIp || 'N/A'}, device_sn=${primaryDeviceSn || 'N/A'}`);

      const masterResult = await this.externalServiceClient.submitTaskToMaster(masterRequest);

      this.logger.log(`[submitTask] Master 返回: ${JSON.stringify(masterResult)}`);

      // ========== 6. 更新任务状态为 PENDING（等待 Worker 执行） ==========
      await this.taskStatusService.update(dbTaskId, {
        status: 'PENDING',
        message: '任务已提交到 Master，等待 Worker 执行',
      });

      return {
        success: true,
        message: '任务提交成功，等待 Worker 执行',
        task_id: dbTaskId.toString(),
      };
    } catch (error: any) {
      this.logger.error(`[submitTask] 任务提交异常: ${error.message}`, error.stack);

      // 如果任务记录已创建但发生异常，更新状态为 ERROR
      if (dbTaskId) {
        try {
          await this.taskStatusService.update(dbTaskId, {
            status: 'ERROR',
            message: `任务提交异常: ${error.message}`,
          });
        } catch (rollbackError: any) {
          this.logger.error(`[submitTask] 回滚失败: ${rollbackError.message}`);
        }
      }

      return {
        success: false,
        message: `任务提交异常: ${error.message}`,
      };
    }
  }

  /**
   * 判断是否为 Robot 相关测试类型
   */
  private isRobotTestType(taskType: string): boolean {
    // 整机稳定性压测类型使用 Robot
    if (taskType.startsWith('SYSTEM_STABILITY_')) {
      return true;
    }
    // 只有 KERNEL_STABILITY_MEMORY 使用 Robot，其他 KERNEL_STABILITY_ 开头的不是
    if (taskType === 'KERNEL_STABILITY_MEMORY') {
      return true;
    }
    // 整机功能测试使用 Robot
    if (taskType === 'SYSTEM_FUNC_GENERAL') {
      return true;
    }
    return false;
  }

  /**
   * 提交整机功能测试任务
   * @param dto 功能测试配置参数
   * @param currentUser 当前登录用户信息
   */
  async submitFuncTask(dto: FuncTestDto, currentUser?: any): Promise<FuncTaskResponse> {
    let dbTaskId: number = 0;

    this.logger.log(`[submitFuncTask] 接收到功能测试请求, version: ${dto.version}, versionSystem: ${dto.versionSystem}`);

    try {
      const clientIp = dto.deviceIp || 'unknown';
      const userId = currentUser?.userId || currentUser?.email || 'unknown';
      const userName = currentUser?.username || currentUser?.displayName || userId;
      const creatorId = `${userId}_${clientIp}`;
      const creatorName = userName;

      // ========== 1. 创建任务记录 ==========
      const effectiveTestType = dto.taskType || 'SYSTEM_FUNC_GENERAL';
      const tempTaskId = `func_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
      const createResult = await this.taskStatusService.create({
        taskId: tempTaskId,
        status: 'CREATED',
        testType: effectiveTestType,
        isLocal: dto.deviceType === 'local',
        createdBy: userId,
        creatorId: creatorId,
        creatorName: creatorName,
        taskName: `功能测试 - ${effectiveTestType} - ${dto.version}`,
        submittedAt: new Date(),
        testServices: {
          [effectiveTestType]: {
            status: 'PENDING',
            passed: 0,
            failed: 0,
            level1: '功能测试',
            level2: 'SYSTEM_FUNC_GENERAL',
          }
        },
      });

      dbTaskId = Number(createResult.id);
      this.logger.log(`[submitFuncTask] 任务记录创建成功, dbTaskId=${dbTaskId}`);

      // ========== 2. 更新任务的其他字段 ==========
      const funcDeviceSnList = dto.deviceList
        .map(d => d.includes(':') ? d.split(':').pop() : d)
        .filter(Boolean);
      const funcPrimaryDeviceSn = funcDeviceSnList[0] || null;

      const funcDeviceIp = dto.deviceIp || null;

      let funcDeviceId: number | null = null;
      if (funcPrimaryDeviceSn) {
        const existingDevice = await this.prisma.device.findUnique({ where: { sn: funcPrimaryDeviceSn } });
        if (existingDevice) {
          funcDeviceId = Number(existingDevice.id);
        }
      }

      await this.taskStatusService.update(dbTaskId, {
        flashVersion: dto.imageResourceUrl || null,
        forwarder: {
          deviceSn: funcPrimaryDeviceSn,
          deviceId: funcDeviceId,
          deviceIp: funcDeviceIp,
          deviceModel: dto.deviceModel || null,
        },
        currentTest: {
          subType: effectiveTestType,
          version: dto.version,
          versionSystem: dto.versionSystem,
          buildType: dto.buildType,
          versionBranch: dto.versionBranch,
          ulistMode: dto.ulistMode,
          ulistUrl: dto.ulistUrl,
          ulistCustomCases: dto.ulistCustomCases,
          backlist: dto.backlist,
          coderepoUrl: dto.coderepoUrl,
          coderepoBranch: dto.coderepoBranch,
          deviceList: dto.deviceList,
          runDuration: dto.longestTime,
          notFlash: dto.notFlash,
          imageResourceUrl: dto.imageResourceUrl,
        },
      });

      // ========== 3. 构建 Master 请求并发送 ==========
      const callbackUrl = `${process.env.BACKEND_URL || 'http://localhost:3000'}/api/dispatcher/callback/result`;

      const funcConfig = {
        taskType: dto.taskType,
        version: dto.version,
        versionSystem: dto.versionSystem,
        buildType: dto.buildType,
        versionBranch: dto.versionBranch,
        coderepoUrl: dto.coderepoUrl,
        coderepoBranch: dto.coderepoBranch,
        ulistMode: dto.ulistMode,
        ulistUrl: dto.ulistUrl,
        ulistCustomCases: dto.ulistCustomCases,
        backlist: dto.backlist,
        deviceList: dto.deviceList,
        deviceType: dto.deviceType,
        deviceModel: dto.deviceModel || 'HED-AL00',
        longestTime: dto.longestTime || 12,
        imageResourceUrl: dto.imageResourceUrl,
        notFlash: dto.notFlash,
        testcaseId: dto.testcaseId,
      };

      const masterRequest: TaskSubmitRequest = {
        task_id: tempTaskId,
        callback_url: callbackUrl,
        device_selection: {
          mode: 'specific',
          device_ids: dto.deviceList,
        },
        test_type: 'ROBOT_FUNC',
        test_cases: [],
        test_commands: [],
        run_duration: (dto.longestTime || 12) * 3600,
        device_type: dto.deviceType,
        device_ip: dto.deviceIp || undefined,
        device_sn: funcPrimaryDeviceSn || undefined,
        robot_config: funcConfig,
      };

      this.logger.log(`[submitFuncTask] 发送功能测试任务到 Master: tempTaskId=${tempTaskId}, device_ip=${dto.deviceIp || 'N/A'}, device_sn=${funcPrimaryDeviceSn || 'N/A'}`);

      const masterResult = await this.externalServiceClient.submitTaskToMaster(masterRequest);

      this.logger.log(`[submitFuncTask] Master 返回: ${JSON.stringify(masterResult)}`);

      // ========== 4. 更新任务状态为 PENDING ==========
      await this.taskStatusService.update(dbTaskId, {
        status: 'PENDING',
        message: '功能测试任务已提交到 Master，等待 Worker 执行',
      });

      return {
        success: true,
        message: '功能测试任务提交成功，等待 Worker 执行',
        task_id: dbTaskId.toString(),
      };
    } catch (error: any) {
      this.logger.error(`[submitFuncTask] 任务提交异常: ${error.message}`, error.stack);

      if (dbTaskId) {
        try {
          await this.taskStatusService.update(dbTaskId, {
            status: 'ERROR',
            message: `功能测试任务提交异常: ${error.message}`,
          });
        } catch (rollbackError: any) {
          this.logger.error(`[submitFuncTask] 回滚失败: ${rollbackError.message}`);
        }
      }

      return {
        success: false,
        message: `功能测试任务提交异常: ${error.message}`,
      };
    }
  }
}
