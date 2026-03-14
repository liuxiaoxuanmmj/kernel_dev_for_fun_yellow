import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Param,
  Query,
  Body,
  Req,
} from '@nestjs/common';
import type { Request } from 'express';
import { DispatcherService } from './dispatcher.service';
import { TestcaseService } from './testcase.service';
import { TaskStatusService } from './task-status.service';
import { CustomTaskSenderService } from './custom-task-sender.service';
import { ForwarderService } from './forwarder.service';
import { CallbackService } from './callback.service';
import { DeviceService } from './device.service';
import { DeviceStatusService } from './device-status.service';
import { CreateTestcaseDto } from './dto/create-testcase.dto';
import { UpdateTestcaseDto } from './dto/update-testcase.dto';
import { RunTaskDto } from './dto/run-task.dto';
import { ForwarderDto, ForwarderHeartbeatDto } from './dto/forwarder.dto';
import { TaskCallbackDto } from './dto/callback.dto';

@Controller('dispatcher')
export class DispatcherController {
  constructor(
    private readonly dispatcherService: DispatcherService,
    private readonly testcaseService: TestcaseService,
    private readonly taskStatusService: TaskStatusService,
    private readonly customTaskSenderService: CustomTaskSenderService,
    private readonly forwarderService: ForwarderService,
    private readonly callbackService: CallbackService,
    private readonly deviceService: DeviceService,
    private readonly deviceStatusService: DeviceStatusService,
  ) {}

  // 获取测试用例前缀列表
  @Get('prefixes-list')
  @Get('prefixes-list/')
  async getTestcasePrefixes(@Query('filter') filter?: string) {
    return this.testcaseService.getPrefixes(filter);
  }

  // 获取测试用例列表
  @Get('testcases')
  async getTestcases(
    @Query('skip') skip?: number,
    @Query('take') take?: number,
    @Query('testType') testType?: string,
  ) {
    const where = testType ? { testType } : {};
    return this.testcaseService.findAll({ skip, take, where });
  }

  // 创建测试用例
  @Post('testcases')
  async createTestcase(@Body() data: CreateTestcaseDto) {
    return this.testcaseService.create(data);
  }

  // 获取指定前缀下的套件列表
  @Get('testcases/suites')
  async getTestcaseSuites(@Query('prefix') prefix: string) {
    return this.testcaseService.getSuitesByPrefix(prefix);
  }

  // 更新测试用例
  @Put('testcases/update/:id')
  async updateTestcase(
    @Param('id') id: number,
    @Body() data: UpdateTestcaseDto,
  ) {
    return this.testcaseService.update(id, data);
  }

  // 删除测试用例
  @Delete('testcases/delete/:id')
  async deleteTestcase(@Param('id') id: number) {
    return this.testcaseService.delete(id);
  }

  // 从CIDA同步测试用例
  @Post('cida/sync')
  async syncFromCIDA() {
    return this.testcaseService.syncFromCIDA();
  }

  // 获取任务列表
  @Get('tasks')
  async getTasks(
    @Query('skip') skip?: number,
    @Query('take') take?: number,
    @Query('status') status?: string,
  ) {
    const where = status ? { status } : {};
    return this.taskStatusService.getTasks({ skip, take, where });
  }

  // 创建任务
  @Post('tasks')
  async createTask(@Body() data: any) {
    return this.taskStatusService.create(data);
  }

  // 获取任务详情
  @Get('tasks/:task_id')
  async getTaskDetail(@Param('task_id') taskId: string) {
    return this.taskStatusService.findOne(taskId);
  }

  // 删除任务
  @Delete('tasks/:task_id')
  async deleteTask(@Param('task_id') taskId: string) {
    return this.taskStatusService.delete(taskId);
  }

  // 获取任务结果
  @Get('tasks/:task_id/result')
  async getTaskResult(@Param('task_id') taskId: string) {
    const task = await this.taskStatusService.findOne(taskId);
    if (!task) {
      return { test_cases: [], log_link: null };
    }

    return {
      test_cases: task.testCases || [],
      log_link: task.logLink,
      result: task.result,
    };
  }

  // 取消任务
  @Post('tasks/:task_id/cancel')
  async cancelTask(@Param('task_id') taskId: string) {
    return this.customTaskSenderService.stopStressTask(taskId);
  }

  // 获取任务测试用例状态
  @Get('tasks/:task_id/testcases')
  async getTaskTestCases(@Param('task_id') taskId: string) {
    const task = await this.taskStatusService.findOne(taskId);
    if (!task) {
      return { test_cases: [] };
    }

    const testCases = (task.testCases || []).map((testCase, index) => ({
      name: testCase,
      status:
        task.status === 'COMPLETED'
          ? 'passed'
          : task.status === 'FAILED'
            ? index % 2 === 0
              ? 'failed'
              : 'passed'
            : task.status === 'RUNNING'
              ? index === 0
                ? 'running'
                : 'pending'
              : 'pending',
      message:
        task.status === 'COMPLETED'
          ? '执行成功'
          : task.status === 'FAILED'
            ? index % 2 === 0
              ? '执行失败'
              : '执行成功'
            : '',
    }));

    return { test_cases: testCases };
  }

  // 获取任务状态
  @Get('tasks/:task_id/status')
  async getTaskStatus(@Param('task_id') taskId: string) {
    const task = await this.taskStatusService.findOne(taskId);
    return { status: task?.status || 'not_found' };
  }

  // 运行任务（简化接口）
  @Post('run/task')
  async runTask(@Body() taskData: RunTaskDto) {
    return this.customTaskSenderService.submitCustomTask(taskData);
  }

  // 注册forwarder
  @Post('forwarder/register')
  async registerForwarder(@Body() forwarder: ForwarderDto) {
    return this.forwarderService.register(forwarder);
  }

  // 注销forwarder
  @Delete('forwarder/register')
  async unregisterForwarder(@Body() data: { forwarder_id: string }) {
    return this.forwarderService.unregister(data.forwarder_id);
  }

  // forwarder心跳
  @Post('forwarder/heartbeat')
  async forwarderHeartbeat(@Body() data: ForwarderHeartbeatDto) {
    return this.forwarderService.heartbeat(data.forwarderId);
  }

  // 刷新设备列表
  @Put('forwarder/:forwarder_id/devices')
  async refreshDevices(
    @Param('forwarder_id') forwarderId: string,
    @Body() data: { devices: any[] },
  ) {
    return this.forwarderService.refreshDevices(forwarderId, data.devices);
  }

  // 获取所有在线forwarder
  @Get('forwarder')
  async getForwarders() {
    const forwarders = await this.forwarderService.getOnlineForwarders();
    return {
      forwarders,
      total: forwarders.length,
      online: forwarders.filter((f) => f.status === 'online').length,
    };
  }

  // 获取forwarder详情
  @Get('forwarder/:forwarder_id')
  async getForwarder(@Param('forwarder_id') forwarderId: string) {
    return this.forwarderService.getForwarder(forwarderId);
  }

  // 选择forwarder执行任务
  @Post('forwarder/select')
  async selectForwarder(@Body() criteria: any) {
    return this.forwarderService.selectForwarder(criteria);
  }

  // 获取forwarder统计
  @Get('forwarder/stats')
  async getForwarderStats() {
    return this.forwarderService.getDeviceStats();
  }

  // 接收任务结果回调
  @Post('callback/result')
  async receiveTaskResult(@Body() data: TaskCallbackDto) {
    return this.callbackService.handleTaskCallback(data.taskId, data);
  }

  // 回调健康检查
  @Get('callback/health')
  async callbackHealthCheck() {
    return { status: 'ok', message: 'Callback service is healthy' };
  }

  // 检测本机hdc设备
  @Post('devices/local')
  async detectLocalHdcDevices(@Req() req: Request) {
    const { execSync } = require('child_process');

    // 从请求头中获取客户端IP
    const getClientIP = (request: Request): string => {
      return request.headers['x-forwarded-for'] as string ||
             request.headers['x-real-ip'] as string ||
             request.connection.remoteAddress ||
             '127.0.0.1';
    };

    const clientIP = getClientIP(req);

    // 验证客户端8710端口是否可达
    const checkPortReachable = (host: string, port: number, timeout: number = 3000): Promise<boolean> => {
      return new Promise((resolve) => {
        const net = require('net');
        const socket = new net.Socket();
        let isReachable = false;

        socket.setTimeout(timeout);

        socket.on('connect', () => {
          isReachable = true;
          socket.end();
        });

        socket.on('timeout', () => {
          socket.destroy();
        });

        socket.on('error', () => {
          socket.destroy();
        });

        socket.on('close', () => {
          resolve(isReachable);
        });

        socket.connect(port, host);
      });
    };

    try {
      // 检查端口可达性
      const isPortReachable = await checkPortReachable(clientIP, 8710);
      if (!isPortReachable) {
        return {
          success: false,
          message: `无法连接到客户端 ${clientIP}:8710 端口，请确保HDC服务已启动`,
        };
      }
      // 执行hdc命令获取设备列表
      const output = execSync(`hdc -s ${clientIP}:8710 list targets`, {
        encoding: 'utf8',
      });

      // 解析输出获取设备信息
      const devices: Array<{
        device_id: string;
        device_name: string;
        device_sn: string;
        ip_address: string;
        status: string;
        device_model: string;
      }> = [];
      const lines = output.split('\n');

      for (const line of lines) {
        if (line.trim()) {
          const parts = line.trim().split(/\s+/);
          if (parts.length >= 2) {
            const deviceId = parts[0];
            const deviceName = parts.slice(1).join(' ');
            let deviceModel = 'Unknown';

            try {
              // 获取设备型号
              const modelOutput = execSync(`hdc -s ${clientIP}:8710 -t ${deviceId} shell param get const.product.model`, {
                encoding: 'utf8',
              });
              deviceModel = modelOutput.trim();
            } catch (error) {
              console.error(`获取设备 ${deviceId} 型号失败:`, error.message);
            }

            // 注册设备到Redis
            await this.deviceService.registerDevice({
              device_id: deviceId,
              device_name: deviceName,
              device_sn: deviceId,
              ip_address: clientIP,
              status: 'online',
              isLocal: true,
            });

            devices.push({
              device_id: deviceId,
              device_name: deviceName,
              device_sn: deviceId,
              ip_address: clientIP,
              status: 'online',
              device_model: deviceModel,
            });
          }
        }
      }

      return {
        success: true,
        message: '本地HDC设备检测完成',
        devices,
      };
    } catch (error) {
      console.error('检测本地HDC设备失败:', error);
      return {
        success: false,
        message: '检测本地HDC设备失败',
        error: error.message,
      };
    }
  }

  // 获取设备运行状态
  @Get('devices/:device_id/status')
  async getDeviceStatus(@Param('device_id') deviceId: string) {
    // 获取设备信息
    const device = await this.deviceService.getDeviceById(deviceId);

    if (!device) {
      return {
        success: false,
        message: '设备不存在',
      };
    }

    // 获取设备状态
    const status = await this.deviceStatusService.getDeviceStatus(
      device.ip_address,
      device.device_sn,
    );

    return {
      success: true,
      device_id: deviceId,
      device_name: device.device_name,
      status: status.status,
      task_id: status.taskId,
    };
  }

  // 发起压测任务
  @Post('run/stress')
  async runStressTask(@Body() taskData: any) {
    // 设置测试类型为压测
    taskData.testType = 'HULK';
    // 调用自定义任务提交方法
    return this.customTaskSenderService.submitCustomTask(taskData);
  }

  // 停止压测任务
  @Post('stress/:task_id/stop')
  async stopStressTask(@Param('task_id') taskId: string) {
    return this.customTaskSenderService.stopStressTask(taskId);
  }

  // 获取压测日志
  @Get('stress/:task_id/log')
  async getStressLog(@Param('task_id') taskId: string) {
    return this.customTaskSenderService.getStressLog(taskId);
  }

  // 获取压测状态
  @Get('stress/:task_id/status')
  async getStressStatus(@Param('task_id') taskId: string) {
    return this.customTaskSenderService.getStressStatus(taskId);
  }
}
