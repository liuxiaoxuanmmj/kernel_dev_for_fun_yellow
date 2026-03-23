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
  Logger,
} from '@nestjs/common';
import type { Request } from 'express';
import { execSync } from 'child_process';
import { DispatcherService } from './dispatcher.service';
import { TestcaseService } from './testcase.service';
import { TaskStatusService } from './task-status.service';
import { CustomTaskSenderService } from './custom-task-sender.service';
import { ForwarderService } from './forwarder.service';
import { CallbackService } from './callback.service';
import { DeviceService } from './device.service';
import { DeviceStatusService } from './device-status.service';
import { StatisticsService } from './statistics.service';
import { CreateTestcaseDto } from './dto/create-testcase.dto';
import { UpdateTestcaseDto } from './dto/update-testcase.dto';
import { TaskCallbackDto } from './dto/callback.dto';

@Controller('dispatcher')
export class DispatcherController {
  private readonly logger = new Logger(DispatcherController.name);
  constructor(
    private readonly dispatcherService: DispatcherService,
    private readonly testcaseService: TestcaseService,
    private readonly taskStatusService: TaskStatusService,
    private readonly customTaskSenderService: CustomTaskSenderService,
    private readonly forwarderService: ForwarderService,
    private readonly callbackService: CallbackService,
    private readonly deviceService: DeviceService,
    private readonly deviceStatusService: DeviceStatusService,
    private readonly statisticsService: StatisticsService,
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
    @Query('test_type') test_type?: string,
  ) {
    const testTypeParam = testType || test_type;
    const where = testTypeParam ? { testType: testTypeParam } : {};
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

  // 获取指定套件下的测试用例列表
  @Get('testcases/cases')
  async getTestcaseCases(@Query('suite') suite: string) {
    return this.testcaseService.getCasesBySuite(suite);
  }

  // 批量获取选中范围的测试用例
  @Post('testcases/batch-ids')
  async getCasesByScopes(@Body() body: { scopes: { type: string; prefix?: string; suite?: string; caseId?: string }[] }) {
    return this.testcaseService.getCasesByScopes(body.scopes || []);
  }

  // 更新所有测试用例的 prefix 字段（数据迁移用）
  @Post('testcases/update-prefixes')
  async updateAllPrefixes() {
    return this.testcaseService.updateAllPrefixes();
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

  // 删除测试用例（支持前端路径格式）
  @Delete('testcases/:id')
  async deleteTestcaseByPath(@Param('id') id: number) {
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
  @Get('tasks/:task_id/')
  async getTaskDetail(@Param('task_id') taskId: string) {
    return this.taskStatusService.findOne(taskId);
  }

  // 删除任务
  @Delete('tasks/:task_id')
  @Delete('tasks/:task_id/')
  async deleteTask(@Param('task_id') taskId: string) {
    return this.taskStatusService.delete(taskId);
  }

  // 获取任务结果
  @Get('tasks/:task_id/result')
  @Get('tasks/:task_id/result/')
  async getTaskResult(@Param('task_id') taskId: string) {
    this.logger.log(`Getting task result for taskId: ${taskId}`);
    const task = await this.taskStatusService.findOne(taskId);
    if (!task) {
      this.logger.warn(`Task not found for taskId: ${taskId}`);
      return { test_cases: [], log_link: null };
    }

    this.logger.log(`Task result for taskId ${taskId}:`, {
      test_cases: task.test_cases || [],
      log_link: task.log_link || task.logLink,
      result: task.result,
    });

    return {
      test_cases: task.test_cases || [],
      log_link: task.log_link || task.logLink,
      result: task.result,
    };
  }

  // 取消任务
  @Post('tasks/:task_id/cancel')
  @Post('tasks/:task_id/cancel/')
  async cancelTask(@Param('task_id') taskId: string) {
    return this.customTaskSenderService.stopTask(taskId);
  }

  // 暂停任务
  @Post('tasks/:task_id/pause')
  @Post('tasks/:task_id/pause/')
  async pauseTask(@Param('task_id') taskId: string) {
    return this.customTaskSenderService.pauseTask(taskId);
  }

  // 继续任务
  @Post('tasks/:task_id/resume')
  @Post('tasks/:task_id/resume/')
  async resumeTask(@Param('task_id') taskId: string) {
    return this.customTaskSenderService.resumeTask(taskId);
  }

  // 获取任务测试用例状态
  @Get('tasks/:task_id/testcases')
  @Get('tasks/:task_id/testcases/')
  async getTaskTestCases(@Param('task_id') taskId: string) {
    const task = await this.taskStatusService.findOne(taskId);
    if (!task) {
      return { test_cases: [] };
    }

    // 如果有实际的测试用例执行状态，则使用实际状态
    if (task.result && task.result.testCaseStatuses && task.result.testCaseStatuses.length > 0) {
      this.logger.log(`Using actual test case statuses from result for task ${taskId}`);
      const testCases = task.result.testCaseStatuses.map((tc: any) => ({
        name: tc.name,
        status: tc.status,
        message: tc.status === 'passed' ? '执行成功' : tc.status === 'failed' ? '执行失败' : '',
      }));
      return { test_cases: testCases };
    }

    // 否则使用默认的模拟逻辑
    this.logger.log(`Using default test case statuses for task ${taskId}`);
    const testCases = (task.test_cases || []).map((testCase, index) => ({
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
  @Get('tasks/:task_id/status/')
  async getTaskStatus(@Param('task_id') taskId: string) {
    const task = await this.taskStatusService.findOne(taskId);
    return { status: task?.status || 'not_found' };
  }

  // 运行任务（简化接口）
  @Post('run/task')
  @Post('run/task/')
  async runTask(@Body() taskData: any) {
    this.logger.log('Received runTask request with data:', JSON.stringify(taskData, null, 2));
    try {
      const testType = taskData.testType || taskData.test_type;
      const testCases = taskData.testCases || taskData.test_cases || [];
      
      let commands: string[] = [];
      
      if (testType === 'CONSIST' && testCases.length > 0) {
        this.logger.log('Fetching commands from database for CONSIST test type');
        this.logger.log('Test cases format (suite_name/name):', testCases);
        
        const orConditions = testCases.map((testCase: string) => {
          const parts = testCase.split('/');
          const name = parts.pop() || '';
          const suiteName = parts.join('/');
          return { name, suiteName };
        });
        
        this.logger.log('Parsed test cases:', JSON.stringify(orConditions, null, 2));
        
        const testCasesData = await this.testcaseService.findAll({
          where: {
            testType: testType,
            OR: orConditions
          },
          take: 1000
        });
        
        commands = testCasesData.testcases
          .filter(tc => tc.command)
          .map(tc => tc.command);
        
        this.logger.log(`Found ${commands.length} commands for ${testCases.length} test cases`);
      }
      
      const processedTaskData = {
        deviceId: taskData.deviceId || taskData.device_id,
        deviceSn: taskData.deviceSn || taskData.device_sn,
        deviceIp: taskData.deviceIp || taskData.device_ip,
        testCases: testCases,
        testType: testType,
        isRemote: taskData.isRemote || taskData.is_remote,
        flashOptions: taskData.flashOptions || taskData.flash_options,
        runDuration: taskData.runDuration || taskData.run_duration,
        commands: commands,
        getDeviceId: () => taskData.deviceId || taskData.device_id || '',
        getDeviceSn: () => taskData.deviceSn || taskData.device_sn || '',
        getDeviceIp: () => taskData.deviceIp || taskData.device_ip || '',
        getTestCases: () => testCases || [],
        getTestType: () => testType || '',
        getIsRemote: () => taskData.isRemote || taskData.is_remote || false,
        getFlashOptions: () => taskData.flashOptions || taskData.flash_options,
        getRunDuration: () => taskData.runDuration || taskData.run_duration || 3600,
        getCommands: () => commands
      };
      
      this.logger.log('Processed task data:', JSON.stringify(processedTaskData, null, 2));
      
      const result = await this.customTaskSenderService.submitCustomTask(processedTaskData);
      this.logger.log('runTask response:', JSON.stringify(result, null, 2));
      return result;
    } catch (error) {
      this.logger.error('runTask error:', error);
      throw error;
    }
  }

  // 注册forwarder
  @Post('forwarder/register')
  @Post('forwarder/register/')
  async registerForwarder(@Body() body: any) {
    // 处理嵌套在data字段中的转发器数据
    const forwarderData = body.data || body;
    return this.forwarderService.register(forwarderData);
  }

  // 注销forwarder
  @Delete('forwarder/register')
  @Delete('forwarder/register/')
  async unregisterForwarder(@Body() data: { forwarder_id: string }) {
    return this.forwarderService.unregister(data.forwarder_id);
  }

  // forwarder心跳
  @Post('forwarder/heartbeat')
  @Post('forwarder/heartbeat/')
  async forwarderHeartbeat(@Body() body: any) {
    // 处理嵌套在data字段中的心跳数据
    const heartbeatData = body.data || body;
    return this.forwarderService.heartbeat(heartbeatData.forwarderId || heartbeatData.forwarder_id);
  }

  // 刷新设备列表
  @Put('forwarder/:forwarder_id/devices')
  async refreshDevices(
    @Param('forwarder_id') forwarderId: string,
    @Body() data: { devices: any[] },
  ) {
    return this.forwarderService.refreshDevices(forwarderId, data.devices);
  }

  // 更新设备状态
  @Put('forwarder/:forwarder_id/devices/:device_id/status')
  async updateDeviceStatus(
    @Param('forwarder_id') forwarderId: string,
    @Param('device_id') deviceId: string,
    @Body() data: { status: string, error_message?: string },
  ) {
    return this.forwarderService.updateDeviceStatus(
      forwarderId,
      deviceId,
      data.status,
      data.error_message || '',
    );
  }

  // 执行设备健康检查
  @Post('forwarder/:forwarder_id/devices/:device_id/health')
  async checkDeviceHealth(
    @Param('forwarder_id') forwarderId: string,
    @Param('device_id') deviceId: string,
  ) {
    return this.forwarderService.checkDeviceHealth(forwarderId, deviceId);
  }

  // 执行 Forwarder 健康检查
  @Post('forwarder/:forwarder_id/health')
  async checkForwarderHealth(
    @Param('forwarder_id') forwarderId: string,
  ) {
    return this.forwarderService.checkForwarderHealth(forwarderId);
  }

  // 获取 Forwarder 健康状态报告
  @Get('forwarder/:forwarder_id/health')
  async getForwarderHealthReport(
    @Param('forwarder_id') forwarderId: string,
  ) {
    return this.forwarderService.getForwarderHealthReport(forwarderId);
  }

  // 执行所有 Forwarder 的健康检查
  @Post('forwarder/health/all')
  async checkAllForwardersHealth() {
    return this.forwarderService.checkAllForwardersHealth();
  }

  // 更新 Forwarder 状态
  @Put('forwarder/:forwarder_id/status')
  async updateForwarderStatus(
    @Param('forwarder_id') forwarderId: string,
    @Body() data: { status: string },
  ) {
    return this.forwarderService.updateStatus(forwarderId, data.status);
  }

  // 记录 Forwarder 性能指标
  @Post('forwarder/:forwarder_id/performance')
  async recordPerformanceMetrics(
    @Param('forwarder_id') forwarderId: string,
    @Body() metrics: any,
  ) {
    return this.forwarderService.recordPerformanceMetrics(forwarderId, metrics);
  }

  // 获取 Forwarder 性能统计
  @Get('forwarder/:forwarder_id/performance')
  async getPerformanceStats(
    @Param('forwarder_id') forwarderId: string,
    @Query('period') period: string = 'hour',
  ) {
    return this.forwarderService.getPerformanceStats(forwarderId, period);
  }

  // 检查性能告警
  @Get('forwarder/:forwarder_id/performance/alerts')
  async checkPerformanceAlerts(
    @Param('forwarder_id') forwarderId: string,
  ) {
    return this.forwarderService.checkPerformanceAlerts(forwarderId);
  }

  // 获取所有 Forwarder 的性能统计
  @Get('forwarder/performance/all')
  async getAllPerformanceStats(
    @Query('period') period: string = 'hour',
  ) {
    return this.forwarderService.getAllPerformanceStats(period);
  }

  // 获取 Forwarder 配置
  @Get('forwarder/:forwarder_id/config')
  async getForwarderConfig(
    @Param('forwarder_id') forwarderId: string,
  ) {
    return this.forwarderService.getForwarderConfig(forwarderId);
  }

  // 更新 Forwarder 配置
  @Put('forwarder/:forwarder_id/config')
  async updateForwarderConfig(
    @Param('forwarder_id') forwarderId: string,
    @Body() config: any,
  ) {
    return this.forwarderService.updateForwarderConfig(forwarderId, config);
  }

  // 获取配置历史
  @Get('forwarder/:forwarder_id/config/history')
  async getConfigHistory(
    @Param('forwarder_id') forwarderId: string,
  ) {
    return this.forwarderService.getConfigHistory(forwarderId);
  }

  // 回滚配置到指定版本
  @Post('forwarder/:forwarder_id/config/rollback')
  async rollbackConfig(
    @Param('forwarder_id') forwarderId: string,
    @Body() data: { version: number },
  ) {
    return this.forwarderService.rollbackConfig(forwarderId, data.version);
  }

  // 记录 Forwarder 日志
  @Post('forwarder/:forwarder_id/logs')
  async recordForwarderLog(
    @Param('forwarder_id') forwarderId: string,
    @Body() log: any,
  ) {
    return this.forwarderService.recordForwarderLog(forwarderId, log);
  }

  // 查询 Forwarder 日志
  @Get('forwarder/:forwarder_id/logs')
  async getForwarderLogs(
    @Param('forwarder_id') forwarderId: string,
    @Query('limit') limit: number = 50,
    @Query('offset') offset: number = 0,
    @Query('level') level?: string,
    @Query('start_time') startTime?: string,
    @Query('end_time') endTime?: string,
  ) {
    return this.forwarderService.getForwarderLogs(forwarderId, {
      limit,
      offset,
      level,
      start_time: startTime,
      end_time: endTime,
    });
  }

  // 清理 Forwarder 日志
  @Post('forwarder/:forwarder_id/logs/cleanup')
  async cleanupForwarderLogs(
    @Param('forwarder_id') forwarderId: string,
    @Body() data: { days: number } = { days: 7 },
  ) {
    return this.forwarderService.cleanupForwarderLogs(forwarderId, data.days);
  }

  // 获取 Forwarder 日志统计
  @Get('forwarder/:forwarder_id/logs/stats')
  async getLogStats(
    @Param('forwarder_id') forwarderId: string,
    @Query('period') period: string = 'day',
  ) {
    return this.forwarderService.getLogStats(forwarderId, period);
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
    this.logger.log('开始检测本地HDC设备...');

    // 从请求头中获取客户端IP
    const getClientIP = (request: Request): string => {
      return request.headers['x-forwarded-for'] as string ||
             request.headers['x-real-ip'] as string ||
             request.connection.remoteAddress ||
             '127.0.0.1';
    };

    const clientIP = getClientIP(req);
    this.logger.log(`获取到客户端IP: ${clientIP}`);

    try {
      // 执行hdc命令获取设备列表
      this.logger.log(`执行hdc命令获取设备列表: hdc -s ${clientIP}:8710 list targets`);
      const output = execSync(`hdc -s ${clientIP}:8710 list targets`, {
        encoding: 'utf8',
      });
      this.logger.debug(`hdc命令输出: ${output}`);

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
      this.logger.log(`解析到 ${lines.length} 行输出`);

      for (const line of lines) {
        const trimmedLine = line.trim();
        // 过滤空行和 [empty] 输出（[empty] 表示没有设备连接）
        // 使用 includes 匹配，防止前后有空格或其他不可见字符
        if (trimmedLine && !trimmedLine.toLowerCase().includes('[empty]')) {
          const sn = trimmedLine;
          this.logger.log(`发现设备SN: ${sn}`);
          
          // 生成device_id
          const deviceId = `device_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
          this.logger.log(`生成设备ID: ${deviceId}`);
          
          // 使用SN作为device_name
          const deviceName = sn;
          let deviceModel = 'Unknown';

          try {
            // 获取设备型号
            this.logger.debug(`获取设备 ${sn} 型号...`);
            const modelOutput = execSync(`hdc -s ${clientIP}:8710 -t ${sn} shell param get const.product.model`, {
              encoding: 'utf8',
            });
            deviceModel = modelOutput.trim();
            this.logger.log(`设备 ${sn} 型号: ${deviceModel}`);
          } catch (error) {
            this.logger.warn(`获取设备 ${sn} 型号失败:`, error.message);
          }

          devices.push({
            device_id: deviceId,
            device_name: deviceName,
            device_sn: sn,
            ip_address: clientIP,
            status: 'online',
            device_model: deviceModel,
          });
        }
      }

      this.logger.log(`本地HDC设备检测完成，共发现 ${devices.length} 个设备`);
      return {
        success: true,
        message: '本地HDC设备检测完成',
        devices,
      };
    } catch (error) {
      this.logger.error('检测本地HDC设备失败:', error);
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

  // 获取任务日志
  @Get('tasks/:task_id/log')
  @Get('tasks/:task_id/log/')
  async getTaskLog(@Param('task_id') taskId: string) {
    return this.customTaskSenderService.getTaskLog(taskId);
  }

  // 轮询任务日志
  @Get('tasks/:task_id/log/poll')
  @Get('tasks/:task_id/log/poll/')
  async pollTaskLog(@Param('task_id') taskId: string, @Query('timeout') timeout?: number) {
    return this.customTaskSenderService.pollTaskLog(taskId, timeout);
  }

  // 更新任务进度
  @Put('tasks/:task_id/progress')
  @Put('tasks/:task_id/progress/')
  async updateTaskProgress(@Param('task_id') taskId: string, @Body() data: { progress: number, currentTest: string }) {
    return this.customTaskSenderService.updateTaskProgress(taskId, data.progress, data.currentTest);
  }

  // 处理 CIDA 测试的日志分析和状态更新
  @Post('tasks/:task_id/cida/log/process')
  @Post('tasks/:task_id/cida/log/process/')
  async processCidaLog(@Param('task_id') taskId: string) {
    return this.customTaskSenderService.processCidaLog(taskId);
  }

  // 获取数据一致性测试统计信息
  @Get('tasks/:task_id/statistics')
  @Get('tasks/:task_id/statistics/')
  async getConsistStatistics(@Param('task_id') taskId: string) {
    this.logger.log(`Getting consist statistics for task: ${taskId}`);
    const statistics = await this.statisticsService.getConsistStatistics(taskId);
    if (!statistics) {
      return {
        success: false,
        message: '无法获取统计信息，请检查任务是否存在或是否为数据一致性测试类型',
      };
    }
    return {
      success: true,
      data: statistics,
    };
  }

  // 清除数据一致性统计缓存
  @Delete('tasks/:task_id/statistics/cache')
  @Delete('tasks/:task_id/statistics/cache/')
  async clearStatisticsCache(@Param('task_id') taskId: string) {
    await this.statisticsService.clearStatisticsCache(taskId);
    return {
      success: true,
      message: '缓存已清除',
    };
  }
}
