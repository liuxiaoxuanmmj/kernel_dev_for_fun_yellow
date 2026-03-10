import { Controller, Get, Post, Param, Query, Body } from '@nestjs/common';
import { DispatcherService } from './dispatcher.service';

@Controller('dispatcher')
export class DispatcherController {
  constructor(private readonly dispatcherService: DispatcherService) {}

  // 获取远程设备列表
  @Get('forwarder')
  getForwarders() {
    return this.dispatcherService.getForwarders();
  }

  // 获取本地设备列表
  @Post('devices/local')
  getLocalDevices() {
    return this.dispatcherService.getLocalDevices();
  }

  // 获取测试用例前缀
  @Get('testcases/prefixes')
  getTestcasePrefixes(@Query('filter') filter?: string) {
    return this.dispatcherService.getTestcasePrefixes(filter);
  }

  // 获取指定前缀下的套件
  @Get('testcases/suites')
  getTestcaseSuites(@Query('prefix') prefix: string) {
    return this.dispatcherService.getTestcaseSuites(prefix);
  }

  // 提交任务
  @Post('run/task')
  submitTask(
    @Body()
    taskData: {
      device_id: string;
      device_sn: string;
      device_ip: string;
      test_cases: string[];
      test_type: string;
      is_remote: boolean;
      flash_options?: {
        enable_flash: boolean;
        image_url: string;
      };
    },
  ) {
    return this.dispatcherService.submitTask(taskData);
  }

  // 获取任务列表
  @Get('tasks')
  getTasks() {
    return this.dispatcherService.getTasks();
  }

  // 获取任务详情
  @Get('tasks/:task_id')
  getTaskDetail(@Param('task_id') taskId: string) {
    return this.dispatcherService.getTaskDetail(taskId);
  }

  // 获取任务状态
  @Get('tasks/:task_id/status')
  getTaskStatus(@Param('task_id') taskId: string) {
    return this.dispatcherService.getTaskStatus(taskId);
  }

  // 获取任务结果
  @Get('tasks/:task_id/result')
  getTaskResult(@Param('task_id') taskId: string) {
    return this.dispatcherService.getTaskResult(taskId);
  }

  // 获取任务测试用例状态
  @Get('tasks/:task_id/testcases')
  getTaskTestCases(@Param('task_id') taskId: string) {
    return this.dispatcherService.getTaskTestCases(taskId);
  }
}
