import { Injectable, Logger, OnModuleInit, OnModuleDestroy } from '@nestjs/common';

// 轮询任务接口
interface PollingTask {
  taskId: string;
  intervalId: NodeJS.Timeout;
  startTime: Date;
  timeout: number; // 超时时间（毫秒）
}
import { ForwarderService } from './forwarder.service';
import { TaskStatusService } from './task-status.service';
import { DeviceStatusService } from './device-status.service';
import axios from 'axios';

@Injectable()
export class CustomTaskSenderService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(CustomTaskSenderService.name);
  private pollingTasks: Map<string, PollingTask> = new Map();
  private readonly pollingInterval = 10000; // 10秒
  private readonly defaultTimeout = 3600000; // 1小时
  
  constructor(
    private readonly forwarderService: ForwarderService,
    private readonly taskStatusService: TaskStatusService,
    private readonly deviceStatusService: DeviceStatusService,
  ) {}

  // 模块初始化时调用
  onModuleInit() {
    this.logger.log('CustomTaskSenderService initialized');
  }

  // 模块销毁时调用
  onModuleDestroy() {
    this.logger.log('CustomTaskSenderService destroying, cleaning up polling tasks');
    // 清理所有轮询任务
    this.pollingTasks.forEach((task) => {
      clearInterval(task.intervalId);
    });
    this.pollingTasks.clear();
  }

  // 开始轮询任务状态
  private startPolling(taskId: string) {
    // 检查是否已经在轮询
    if (this.pollingTasks.has(taskId)) {
      this.logger.log(`Task ${taskId} is already being polled`);
      return;
    }

    this.logger.log(`Starting polling for task ${taskId}`);
    
    const intervalId = setInterval(async () => {
      try {
        // 检查任务状态
        const task = await this.taskStatusService.findOne(taskId);
        if (!task) {
          this.logger.warn(`Task ${taskId} not found, stopping polling`);
          this.stopPolling(taskId);
          return;
        }

        // 检查任务是否已完成或失败
        if (task.status === 'COMPLETED' || task.status === 'FAILED') {
          this.logger.log(`Task ${taskId} completed with status ${task.status}, stopping polling`);
          this.stopPolling(taskId);
          return;
        }

        // 检查是否超时
        const pollingTask = this.pollingTasks.get(taskId);
        if (pollingTask && Date.now() - pollingTask.startTime.getTime() > pollingTask.timeout) {
          this.logger.warn(`Task ${taskId} polling timeout, stopping polling`);
          this.stopPolling(taskId);
          return;
        }

        // 处理 CIDA 任务的日志分析
        if (task.test_type === 'CIDA' && task.supertest_task_id) {
          this.logger.log(`Processing CIDA log for task ${taskId} during polling`);
          await this.processCidaLog(taskId);
        }
      } catch (error) {
        this.logger.error(`Error polling task ${taskId}:`, error);
      }
    }, this.pollingInterval);

    // 保存轮询任务
    this.pollingTasks.set(taskId, {
      taskId,
      intervalId,
      startTime: new Date(),
      timeout: this.defaultTimeout,
    });
  }

  // 停止轮询任务
  private stopPolling(taskId: string) {
    const task = this.pollingTasks.get(taskId);
    if (task) {
      clearInterval(task.intervalId);
      this.pollingTasks.delete(taskId);
      this.logger.log(`Stopped polling for task ${taskId}`);
    }
  }

  // 提交自定义任务
  async submitCustomTask(taskData: any): Promise<any> {
    const isRemote = taskData.getIsRemote?.() || taskData.isRemote || taskData.is_remote || false;
    
    let forwarder: any = null;
    
    if (isRemote) {
      forwarder = await this.forwarderService.selectForwarder(taskData);
      if (!forwarder) {
        return { success: false, message: 'No available forwarder found' };
      }
    }

    const taskId = `task_${Date.now()}`;

    await this.deviceStatusService.markDeviceBusy(
      taskData.getDeviceIp?.() || taskData.deviceIp || taskData.device_ip,
      taskData.getDeviceSn?.() || taskData.deviceSn || taskData.device_sn,
      taskId,
    );

    const flashOptions = taskData.getFlashOptions?.() || taskData.flashOptions || taskData.flash_options;
    const enableFlash = flashOptions?.enableFlash || flashOptions?.enable_flash || false;
    const imageUrl = flashOptions?.imageUrl || flashOptions?.image_url || '';

    const task = {
      taskId,
      device_id: taskData.getDeviceId?.() || taskData.deviceId || taskData.device_id,
      device_sn: taskData.getDeviceSn?.() || taskData.deviceSn || taskData.device_sn,
      device_ip: taskData.getDeviceIp?.() || taskData.deviceIp || taskData.device_ip,
      test_cases: taskData.getTestCases?.() || taskData.testCases || taskData.test_cases,
      test_type: taskData.getTestType?.() || taskData.testType || taskData.test_type,
      is_remote: isRemote,
      enable_flash: enableFlash,
      image_url: imageUrl,
      hm_test_branch: (flashOptions?.hmTestBranch || flashOptions?.hm_test_branch),
      run_duration: taskData.getRunDuration?.() || taskData.runDuration || taskData.run_duration,
      command_args: taskData.getCommandArgs?.() || taskData.command_args || taskData.commandArgs,
      commands: taskData.getCommands?.() || taskData.commands || [],
    };

    await this.taskStatusService.create({
      taskId,
      status: 'PENDING',
      testCases: taskData.getTestCases?.() || taskData.testCases || taskData.test_cases,
      testType: taskData.getTestType?.() || taskData.testType || taskData.test_type,
      deviceId: taskData.getDeviceId?.() || taskData.deviceId || taskData.device_id,
      deviceSn: taskData.getDeviceSn?.() || taskData.deviceSn || taskData.device_sn,
      deviceIp: taskData.getDeviceIp?.() || taskData.deviceIp || taskData.device_ip,
      isLocal: !isRemote,
      submittedAt: new Date(),
      progress: 0,
      currentTest: null,
    });

    // 如果需要刷机，先执行刷机操作
    if (enableFlash && imageUrl) {
      this.logger.log(`[${taskId}] Flash required before task execution`);
      
      await this.taskStatusService.update(taskId, {
        status: 'FLASHING',
      });
      
      const flashResult = await this.forwarderService.executeFlash({
        deviceSn: task.device_sn,
        deviceIp: task.device_ip,
        isRemote: isRemote,
        imageUrl: imageUrl,
        taskId: taskId,
        forwarderId: forwarder?.forwarder_id,
      });
      
      if (!flashResult.success) {
        this.logger.error(`[${taskId}] Flash failed: ${flashResult.message}`);
        await this.taskStatusService.update(taskId, {
          status: 'FAILED',
          error: `Flash failed: ${flashResult.message}`,
        });
        await this.deviceStatusService.markDeviceFree(
          task.device_ip,
          task.device_sn,
        );
        return { 
          success: false, 
          message: `Flash failed: ${flashResult.message}`,
          task_id: taskId,
        };
      }
      
      this.logger.log(`[${taskId}] Flash completed successfully, proceeding with task`);
    }

    let result: any;
    
    if (isRemote && forwarder) {
      result = await this.forwarderService.submitTask(
        forwarder.forwarder_id,
        task,
      );
    } else {
      result = await this.submitLocalTask(task);
    }

    if (result.success) {
      await this.taskStatusService.update(taskId, {
        status: 'RUNNING',
        ...(forwarder && { forwarder: forwarder.forwarder_id }),
      });
      
      this.monitorTaskTimeout(taskId, taskData.getRunDuration?.() || taskData.runDuration || taskData.run_duration || 3600);
      
      this.startPolling(taskId);
      
      const testType = taskData.getTestType?.() || taskData.testType || taskData.test_type;
      if (testType === 'CIDA') {
        this.logger.log(`CIDA task created, waiting for supertestTaskId from supertest platform`);
      }
    }

    return {
      success: result.success,
      message: result.message,
      task_id: taskId,
    };
  }

  private async submitLocalTask(task: any): Promise<any> {
    this.logger.log('=== Starting local task submission ===');
    this.logger.log('Task details:', JSON.stringify(task, null, 2));
    
    if (task.test_type === 'CIDA') {
      return this.processLocalCidaTask(task);
    }
    
    const result = {
      success: true,
      message: 'Local task submitted successfully',
      taskId: task.taskId,
    };
    
    this.logger.log('Local task submission completed');
    this.logger.log('Result:', JSON.stringify(result, null, 2));
    this.logger.log('=== Local task submission finished ===');
    
    return result;
  }

  private async processLocalCidaTask(task: any): Promise<any> {
    this.logger.log('Processing local CIDA test task');
    
    const { device_sn, device_ip, test_cases, enable_flash, image_url, hm_test_branch } = task;
    this.logger.log('Task parameters:');
    this.logger.log('  device_sn:', device_sn);
    this.logger.log('  device_ip:', device_ip);
    this.logger.log('  test_cases:', test_cases);
    
    this.logger.log('Reading CIDA config file for local task');
    let cidaConfig = await this.forwarderService.readCidaConfig(false);
    
    const testPort = 48515;
    this.logger.log('Using default local supertest port:', testPort);
    
    cidaConfig = { ...cidaConfig, port: testPort };
    cidaConfig = this.forwarderService.changeCidaConfig(cidaConfig, false, device_sn, device_ip, test_cases, enable_flash, image_url, hm_test_branch);
    this.logger.log('Updated config:', JSON.stringify(cidaConfig, null, 2));
    
    this.logger.log('Building supertest URL for local task');
    const supertestHost = process.env.SUPERTEST_HOST || device_ip;
    this.logger.log('Supertest host:', supertestHost);
    const supertestPort = process.env.SUPERTEST_PORT || 9999;
    this.logger.log('Using port from config:', supertestPort);
    const supertestUrl = `http://${supertestHost}:${supertestPort}/api/controller/send`;
    this.logger.log('Supertest URL:', supertestUrl);
    
    this.logger.log('Sending request to supertest');
    const supertestResponse = await this.forwarderService.sendRequestToSupertest(supertestUrl, cidaConfig);
    if (!supertestResponse) {
      return {
        success: false,
        message: 'Failed to submit task to supertest',
        taskId: task.taskId,
        status: 'failed'
      };
    }
    
    let supertestTaskId: string | null = null;
    if (supertestResponse.data.msg) {
      this.logger.log('Supertest response msg:', supertestResponse.data.msg);
      
      const taskIdMatch = supertestResponse.data.msg;
      if (taskIdMatch) {
        supertestTaskId = String(taskIdMatch);
        this.logger.log('Extracted supertest task_id:', supertestTaskId);
        
        try {
          const taskStatus = await this.taskStatusService.findOne(task.taskId);
          if (taskStatus) {
            let logLink: string | undefined;
            if (taskStatus.test_type === 'CIDA') {
              const logHost = process.env.SUPERTEST_LOG_HOST || '10.30.221.182';
              logLink = `http://${logHost}/robot/${supertestTaskId}/0/log`;
              this.logger.log('Built CIDA log URL:', logLink);
            }
            
            await this.taskStatusService.update(task.taskId, {
              supertestTaskId: supertestTaskId,
              ...(logLink && { logLink }),
            });
            this.logger.log('Saved supertest task_id and log link to database');
          } else {
            this.logger.warn('Task not found when saving supertest task_id');
          }
        } catch (error) {
          this.logger.error('Failed to save supertest task_id and log link to database:', error);
        }
      } else {
        this.logger.log('No task_id found in supertest response msg');
      }
    }
    
    const taskStatus = supertestResponse.success ? 'submitted' : 'failed';
    this.logger.log('Task status set to:', taskStatus);
    
    const result = {
      success: true,
      message: 'Local CIDA task submitted successfully',
      taskId: task.taskId,
      status: taskStatus,
      supertestTaskId,
      supertestResponse: supertestResponse.data
    };
    
    this.logger.log('Local CIDA task submission completed successfully');
    this.logger.log('Result:', JSON.stringify(result, null, 2));
    this.logger.log('=== Local task submission finished ===');
    
    return result;
  }

  // 监控任务超时
  private monitorTaskTimeout(taskId: string, duration: number) {
    // 设置超时时间（秒）
    const timeoutMs = (duration * 1000) + 300000; // 额外添加5分钟缓冲
    
    setTimeout(async () => {
      try {
        const taskStatus = await this.taskStatusService.findOne(taskId);
        if (taskStatus && ['PENDING', 'RUNNING'].includes(taskStatus.status)) {
          // 任务超时
          await this.taskStatusService.update(taskId, {
            status: 'FAILED',
            message: 'Task timeout',
            completedAt: new Date(),
          });
          
          // 标记设备空闲
          if (taskStatus.deviceIp && taskStatus.deviceSn) {
            await this.deviceStatusService.markDeviceFree(
              taskStatus.deviceIp,
              taskStatus.deviceSn,
            );
          }
        }
      } catch (error) {
        console.error('Error monitoring task timeout:', error);
      }
    }, timeoutMs);
  }

  // 轮询任务结果
  async pollTaskResult(
    taskId: string,
    timeout: number = 3600000,
  ): Promise<any> {
    const startTime = Date.now();

    while (Date.now() - startTime < timeout) {
      const taskStatus = await this.taskStatusService.findOne(taskId);
      if (!taskStatus) {
        return { success: false, message: 'Task not found' };
      }

      if (
        ['COMPLETED', 'FAILED', 'CANCELLED', 'ERROR'].includes(
          taskStatus.status,
        )
      ) {
        return {
          success: true,
          status: taskStatus.status,
          result: taskStatus.result,
          logLink: taskStatus.logLink,
        };
      }

      // 等待1秒后再次轮询
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    return { success: false, message: 'Task timeout' };
  }

  // 保存任务结果
  async saveTaskResult(taskId: string, result: any): Promise<any> {
    // 更新任务状态
    await this.taskStatusService.update(taskId, {
      status: result.status,
      result: result.result,
      logLink: result.logLink,
      completedAt: new Date(),
    });

    // 标记设备空闲
    const taskStatus = await this.taskStatusService.findOne(taskId);
    if (taskStatus && taskStatus.deviceIp && taskStatus.deviceSn) {
      await this.deviceStatusService.markDeviceFree(
        taskStatus.deviceIp,
        taskStatus.deviceSn,
      );
    }

    return { success: true, message: 'Task result saved' };
  }

  // 构建不同测试类型的命令
  buildCommand(testType: string, testCase: string): string {
    // 根据测试类型构建不同的命令
    switch (testType) {
      case 'CIDE':
        return `cide run ${testCase}`;
      case 'HULK':
        return `hulk --test ${testCase}`;
      case 'LONG_RUN':
        return `longrun --case ${testCase}`;
      case 'MICRO_PERF':
        return `microperf ${testCase}`;
      case 'SYSTEM_FUNC':
        return `system-func --test ${testCase}`;
      case 'SYSTEM_STABILITY':
        return `system-stability ${testCase}`;
      case 'SYSTEM_PERF':
        return `system-perf --test ${testCase}`;
      case 'COMPATIBILITY':
        return `compatibility --test ${testCase}`;
      case 'FUZZING':
        return `fuzzing --test ${testCase}`;
      case 'MODULE':
        return `module-test ${testCase}`;
      case 'CONSIST':
        return `consist --test ${testCase}`;
      default:
        return `test ${testCase}`;
    }
  }

  // 停止任务
  async stopTask(taskId: string): Promise<any> {
    // 获取任务状态
    const taskStatus = await this.taskStatusService.findOne(taskId);
    if (!taskStatus) {
      return { success: false, message: 'Task not found' };
    }

    // 向转发器发送停止命令
    if (taskStatus.forwarder) {
      await this.forwarderService.stopTask(taskStatus.forwarder, taskId);
    }

    // 更新任务状态
    await this.taskStatusService.update(taskId, {
      status: 'CANCELLED',
      completedAt: new Date(),
    });

    // 标记设备空闲
    if (taskStatus.deviceIp && taskStatus.deviceSn) {
      await this.deviceStatusService.markDeviceFree(
        taskStatus.deviceIp,
        taskStatus.deviceSn,
      );
    }

    return { success: true, message: 'Task stopped' };
  }

  // 暂停任务
  async pauseTask(taskId: string): Promise<any> {
    // 获取任务状态
    const taskStatus = await this.taskStatusService.findOne(taskId);
    if (!taskStatus) {
      return { success: false, message: 'Task not found' };
    }

    if (taskStatus.status !== 'RUNNING') {
      return { success: false, message: 'Task is not running' };
    }

    // 向转发器发送暂停命令
    if (taskStatus.forwarder) {
      await this.forwarderService.pauseTask(taskStatus.forwarder, taskId);
    }

    // 更新任务状态
    await this.taskStatusService.update(taskId, {
      status: 'PAUSED',
    });

    return { success: true, message: 'Task paused' };
  }

  // 继续任务
  async resumeTask(taskId: string): Promise<any> {
    // 获取任务状态
    const taskStatus = await this.taskStatusService.findOne(taskId);
    if (!taskStatus) {
      return { success: false, message: 'Task not found' };
    }

    if (taskStatus.status !== 'PAUSED') {
      return { success: false, message: 'Task is not paused' };
    }

    // 向转发器发送继续命令
    if (taskStatus.forwarder) {
      await this.forwarderService.resumeTask(taskStatus.forwarder, taskId);
    }

    // 更新任务状态
    await this.taskStatusService.update(taskId, {
      status: 'RUNNING',
    });

    return { success: true, message: 'Task resumed' };
  }

  // 停止压测任务（保持向后兼容）
  async stopStressTask(taskId: string): Promise<any> {
    return this.stopTask(taskId);
  }

  // 获取压测日志
  async getStressLog(taskId: string): Promise<any> {
    // 获取任务状态
    const taskStatus = await this.taskStatusService.findOne(taskId);
    if (!taskStatus) {
      return { success: false, message: 'Task not found' };
    }

    // 这里可以添加获取日志的逻辑
    // 例如：从转发器获取日志

    return {
      success: true,
      logLink: taskStatus.logLink || 'No log link available',
    };
  }

  // 获取压测状态
  async getStressStatus(taskId: string): Promise<any> {
    // 获取任务状态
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

  // 获取任务日志
  async getTaskLog(taskId: string): Promise<any> {
    // 获取任务状态
    const taskStatus = await this.taskStatusService.findOne(taskId);
    if (!taskStatus) {
      return { success: false, message: 'Task not found' };
    }

    // 如果有 supertestTaskId，从 supertest 获取日志
    if (taskStatus.supertestTaskId) {
      try {
        // 这里应该调用 supertest 的 API 获取日志
        // 暂时返回模拟数据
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

    // 如果没有 supertestTaskId，返回任务的 logLink
    return {
      success: true,
      logLink: taskStatus.logLink || 'No log link available',
    };
  }

  // 轮询任务日志
  async pollTaskLog(taskId: string, timeout: number = 3600000): Promise<any> {
    const startTime = Date.now();

    while (Date.now() - startTime < timeout) {
      const logResult = await this.getTaskLog(taskId);
      if (logResult.success) {
        return logResult;
      }

      // 等待1秒后再次轮询
      await new Promise((resolve) => setTimeout(resolve, 1000));
    }

    return { success: false, message: 'Log polling timeout' };
  }

  // 更新任务进度
  async updateTaskProgress(taskId: string, progress: number, currentTest: string): Promise<any> {
    // 获取任务状态
    const taskStatus = await this.taskStatusService.findOne(taskId);
    if (!taskStatus) {
      return { success: false, message: 'Task not found' };
    }

    // 更新任务进度和当前测试用例
    await this.taskStatusService.update(taskId, {
      progress,
      currentTest,
    });

    return { success: true, message: 'Task progress updated' };
  }

  // 构建 CIDA 测试类型的日志访问 URL
  buildCidaLogUrl(supertestTaskId: string, isRemote: boolean, deviceIp?: string): string {
    // 根据任务类型确定 logHost
    let logHost: string;
    if (isRemote && deviceIp) {
      // 对于远程任务，使用远程设备的 IP
      logHost = deviceIp;
    } else {
      // 对于本地任务，从配置中读取
      logHost = process.env.SUPERTEST_LOG_HOST || '10.30.221.182';
    }
    return `http://${logHost}/robot/${supertestTaskId}/0/log`;
  }

  // 分析日志内容
  async analyzeLogContent(logContent: string, testCases: string[]): Promise<{
    status: string;
    passed: number;
    failed: number;
    progress: number;
    currentTest?: string;
    testCaseStatuses?: Array<{ name: string; status: string }>;
  }> {
    // 初始化分析结果
    let status = 'RUNNING';
    let passed = 0;
    let failed = 0;
    let progress = 0;
    let currentTest: string | undefined;
    
    // 测试用例状态映射
    const testCaseStatuses = testCases.map(testCase => ({
      name: testCase,
      status: 'pending'
    }));
    
    // 简单的日志分析逻辑，根据实际日志格式进行调整
    const lines = logContent.split('\n');
    
    this.logger.log('开始分析日志内容，测试用例数量:', testCases.length);
    this.logger.log('测试用例列表:', testCases);
    
    for (const line of lines) {
      // 检测测试用例执行结果（允许前后有额外打印）
      const testCaseMatch = line.match(/.*Testcase\s+([^\s]+)\s+run\s+(Pass|Fail).*/);
      if (testCaseMatch) {
        const logTestCase = testCaseMatch[1];
        const result = testCaseMatch[2];
        
        this.logger.log('匹配到测试用例执行结果:', { logTestCase, result, line });
        
        // 查找对应的测试用例（通过匹配测试用例名称的最后一部分）
        let fullTestCase: string | undefined;
        for (const testCase of testCases) {
          const segments = testCase.split('/');
          const finalSegment = segments[segments.length - 1];
          this.logger.log('比较测试用例:', { testCase, finalSegment, logTestCase });
          if (finalSegment === logTestCase) {
            fullTestCase = testCase;
            this.logger.log('找到匹配的测试用例:', fullTestCase);
            break;
          }
        }
        
        if (fullTestCase) {
          const index = testCaseStatuses.findIndex(tc => tc.name === fullTestCase);
          if (index !== -1) {
            testCaseStatuses[index].status = result === 'Pass' ? 'passed' : 'failed';
            if (result === 'Pass') {
              passed++;
            } else {
              failed++;
            }
            this.logger.log('更新测试用例状态:', { fullTestCase, status: testCaseStatuses[index].status });
          } else {
            this.logger.warn('测试用例在状态列表中未找到:', fullTestCase);
          }
        } else {
          this.logger.warn('未找到匹配的测试用例:', logTestCase);
        }
      }
      // 检测当前执行的测试用例（允许前后有额外打印）
      else if (line.includes('RUNNING:')) {
        const match = line.match(/.*RUNNING:\s*(.+).*/);
        if (match) {
          currentTest = match[1];
        }
      }
      // 检测测试完成（允许前后有额外打印）
      else if (line.includes('Execute finished, pass:')) {
        const finishMatch = line.match(/.*Execute finished, pass:\s*(\d+),\s*fail:\s*(\d+).*/);
        if (finishMatch) {
          passed = parseInt(finishMatch[1], 10);
          failed = parseInt(finishMatch[2], 10);
          status = 'COMPLETED';
        }
      }
      // 检测测试失败（允许前后有额外打印）
      else if (line.includes('TEST FAILED')) {
        status = 'FAILED';
      }
    }

    // 计算进度
    const totalTests = testCases.length;
    if (totalTests > 0) {
      const completedTests = passed + failed;
      progress = Math.min(100, Math.round((completedTests / totalTests) * 100));
    }

    // 验证测试用例数量
    if (status === 'COMPLETED') {
      const totalExecuted = passed + failed;
      if (totalExecuted !== testCases.length) {
        this.logger.warn(`Test case count mismatch: expected ${testCases.length}, executed ${totalExecuted}`);
      }
    }

    return {
      status,
      passed,
      failed,
      progress,
      currentTest,
      testCaseStatuses,
    };
  }

  // 处理 CIDA 测试的日志分析和状态更新
  async processCidaLog(taskId: string): Promise<any> {
    this.logger.log(`Starting processCidaLog for task ${taskId}`);
    
    // 获取任务状态
    this.logger.log(`Fetching task status for task ${taskId}`);
    const taskStatus = await this.taskStatusService.findOne(taskId);
    if (!taskStatus) {
      this.logger.error(`Task ${taskId} not found`);
      return { success: false, message: 'Task not found' };
    }
    this.logger.log(`Found task ${taskId} with status ${taskStatus.status}`);

    // 检查是否为 CIDA 测试类型且有 supertestTaskId
    if (taskStatus.test_type !== 'CIDA') {
      this.logger.error(`Task ${taskId} is not a CIDA test, test_type: ${taskStatus.test_type}`);
      return { success: false, message: 'Not a CIDA test' };
    }
    if (!taskStatus.supertest_task_id) {
      this.logger.error(`Task ${taskId} has no supertest_task_id`);
      return { success: false, message: 'No supertest task ID' };
    }
    this.logger.log(`Task ${taskId} is a CIDA test with supertest_task_id: ${taskStatus.supertest_task_id}`);

    try {
      // 构建日志 URL
      this.logger.log(`Building CIDA log URL for task ${taskId}`);
      const logUrl = this.buildCidaLogUrl(
        taskStatus.supertest_task_id,
        !taskStatus.isLocal,
        taskStatus.device_ip
      );
      this.logger.log(`Built CIDA log URL: ${logUrl}`);
      
      // 更新任务的 logLink
      this.logger.log(`Updating logLink for task ${taskId}`);
      try {
        await this.taskStatusService.update(taskId, {
          logLink: logUrl,
        });
        this.logger.log(`Successfully updated logLink for task ${taskId}`);
      } catch (error) {
        this.logger.error(`Failed to update logLink for task ${taskId}:`, error);
      }

      // 构建 API URL 获取任务状态
      const supertestHost = process.env.SUPERTEST_HOST;
      if (!supertestHost) {
        this.logger.error(`SUPERTEST_HOST environment variable not set`);
        // 继续执行，使用当前状态
      }
      const supertestPort = process.env.SUPERTEST_PORT || 9999;
      const apiUrl = `http://${supertestHost}:${supertestPort}/api/data/operation`;
      this.logger.log(`API URL for status check: ${apiUrl}`);
      
      // 发送请求获取任务状态
      let status: string = taskStatus.status;
      try {
        this.logger.log(`Sending status request to API for task ${taskId}`);
        const response = await axios.post(apiUrl, {
          method: "search",
          target: ["status"],
          table: ["job"],
          condition: [`config=${taskStatus.supertest_task_id}`]
        }, {proxy: false});
        
        this.logger.log(`Received API response for task ${taskId}:`, response.data);
        
        if (response.data.msg && response.data.msg.length > 0) {
          const apiStatus = response.data.msg[0].status;
          this.logger.log(`API returned status: ${apiStatus} for task ${taskId}`);
          
          // 映射状态
          switch (apiStatus) {
            case 'Running':
              status = 'RUNNING';
              this.logger.log(`Mapped API status 'Running' to 'RUNNING' for task ${taskId}`);
              break;
            case 'Abort':
              status = 'FAILED';
              this.logger.log(`Mapped API status 'Abort' to 'FAILED' for task ${taskId}`);
              break;
            case 'Finished':
              status = 'COMPLETED';
              this.logger.log(`Mapped API status 'Finished' to 'COMPLETED' for task ${taskId}`);
              break;
            default:
              this.logger.warn(`Unknown API status '${apiStatus}' for task ${taskId}, using current status: ${taskStatus.status}`);
              status = taskStatus.status;
          }
        } else {
          this.logger.warn(`API returned no status data for task ${taskId}, using current status: ${taskStatus.status}`);
        }
      } catch (error) {
        this.logger.error(`Failed to get status from API for task ${taskId}:`, error);
        this.logger.warn(`Using current status: ${taskStatus.status}`);
      }

      // 从 logUrl 获取日志内容（仅用于测试用例结果）
      let logContent: string;
      let analysisResult: {
        status: string;
        passed: number;
        failed: number;
        progress: number;
        currentTest: string | undefined;
        testCaseStatuses: Array<{ name: string; status: string }> | undefined;
      } = {
        status,
        passed: 0,
        failed: 0,
        progress: 0,
        currentTest: undefined,
        testCaseStatuses: undefined
      };
      
      try {
        this.logger.log(`Fetching log content from ${logUrl} for task ${taskId}`);
        const response = await axios.get(logUrl, {proxy: false});
        logContent = response.data;
        this.logger.log(`Successfully fetched log content from: ${logUrl}`);
        
        // 分析日志内容获取测试用例结果
        const testCases = taskStatus.test_cases || [];
        this.logger.log(`Analyzing log content for ${testCases.length} test cases`);
        try {
          const tempResult = await this.analyzeLogContent(logContent, testCases);
          analysisResult = {
            status: status,
            passed: tempResult.passed,
            failed: tempResult.failed,
            progress: tempResult.progress,
            currentTest: tempResult.currentTest,
            testCaseStatuses: tempResult.testCaseStatuses
          };
          this.logger.log(`Log analysis completed for task ${taskId}:`, {
            passed: tempResult.passed,
            failed: tempResult.failed,
            progress: tempResult.progress
          });
        } catch (error) {
          this.logger.error(`Failed to analyze log content for task ${taskId}:`, error);
        }
      } catch (error) {
        this.logger.error(`Failed to fetch log content from ${logUrl}:`, error);
        this.logger.warn(`Using default analysis result for task ${taskId}`);
      }

      // 更新任务状态和进度
      this.logger.log(`Updating task status and progress for task ${taskId} to status: ${analysisResult.status}, progress: ${analysisResult.progress}`);
      try {
        await this.taskStatusService.update(taskId, {
          status: analysisResult.status,
          progress: analysisResult.progress,
          currentTest: analysisResult.currentTest,
          result: {
            passed: analysisResult.passed,
            failed: analysisResult.failed,
            total: analysisResult.passed + analysisResult.failed,
            testCaseStatuses: analysisResult.testCaseStatuses,
          },
        });
        this.logger.log(`Successfully updated task status for task ${taskId}`);
      } catch (error) {
        this.logger.error(`Failed to update task status for task ${taskId}:`, error);
      }

      this.logger.log(`ProcessCidaLog completed successfully for task ${taskId}`);
      return {
        success: true,
        message: 'CIDA log processed successfully',
        logUrl,
        analysisResult,
      };
    } catch (error) {
      this.logger.error(`Error processing CIDA log for task ${taskId}:`, error);
      return {
        success: false,
        message: 'Failed to process CIDA log',
        error: error.message
      };
    }
  }
}
