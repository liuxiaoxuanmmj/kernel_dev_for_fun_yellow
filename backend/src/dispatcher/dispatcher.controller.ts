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
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);
import { DispatcherService } from './dispatcher.service';
import { TestcaseService } from './testcase.service';
import { TaskStatusService } from './task-status.service';
import { CustomTaskSenderService } from './custom-task-sender.service';
import { CallbackService } from './callback.service';
import { DeviceService } from './device.service';
import { DeviceStatusService } from './device-status.service';
import { StatisticsService } from './statistics.service';
import { DevicePoolService } from './device-pool.service';
import { ExternalServiceClient } from './external-service.client';
import { DeviceSyncService } from './device-sync.service';
import { DataSyncService } from './data-sync.service';
import { DevicesService } from '../devices/devices.service';
import { CreateTestcaseDto } from './dto/create-testcase.dto';
import { UpdateTestcaseDto } from './dto/update-testcase.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { PrismaService } from '../prisma/prisma.service';

@Controller('dispatcher')
export class DispatcherController {
  private readonly logger = new Logger(DispatcherController.name);
  constructor(
    private readonly dispatcherService: DispatcherService,
    private readonly testcaseService: TestcaseService,
    private readonly taskStatusService: TaskStatusService,
    private readonly customTaskSenderService: CustomTaskSenderService,
    private readonly callbackService: CallbackService,
    private readonly deviceService: DeviceService,
    private readonly deviceStatusService: DeviceStatusService,
    private readonly statisticsService: StatisticsService,
    private readonly devicePoolService: DevicePoolService,
    private readonly externalServiceClient: ExternalServiceClient,
    private readonly deviceSyncService: DeviceSyncService,
    private readonly dataSyncService: DataSyncService,
    private readonly devicesService: DevicesService,
    private readonly prisma: PrismaService,
  ) {}

  @Get('prefixes-list')
  @Get('prefixes-list/')
  async getTestcasePrefixes(@Query('filter') filter?: string) {
    return this.testcaseService.getPrefixes(filter);
  }

  @Get('testcases')
  async getTestcases(
    @Query('skip') skip?: number,
    @Query('take') take?: number,
    @Query('page') page?: number,
    @Query('page_size') pageSize?: number,
    @Query('testType') testType?: string,
    @Query('test_type') test_type?: string,
  ) {
    const testTypeParam = testType || test_type;
    const where = testTypeParam ? { testType: testTypeParam } : {};
    
    let skipNum = skip;
    let takeNum = take;
    
    if (page && pageSize) {
      skipNum = (page - 1) * pageSize;
      takeNum = pageSize;
    } else if (!skip && !take) {
      takeNum = 1000;
    }
    
    const result = await this.testcaseService.findAll({ skip: skipNum, take: takeNum, where });
    return {
      test_cases: result.testcases.map((tc: any) => ({
        id: tc.id,
        name: tc.name,
        suite_name: tc.suiteName || '',
        test_type: tc.testType || '',
        command: tc.command || '',
        description: tc.description || '',
        created_by: tc.createdBy || '',
        created_at: tc.createdAt?.toISOString() || '',
      })),
      total: result.total,
    };
  }

  @Post('testcases')
  async createTestcase(@Body() data: CreateTestcaseDto) {
    return this.testcaseService.create(data);
  }

  @Get('testcases/suites')
  async getTestcaseSuites(@Query('prefix') prefix: string) {
    return this.testcaseService.getSuitesByPrefix(prefix);
  }

  @Get('testcases/cases')
  async getTestcaseCases(@Query('suite') suite: string) {
    return this.testcaseService.getCasesBySuite(suite);
  }

  @Get('testcases/id-by-name')
  async getTestcaseIdByName(
    @Query('name') name: string,
    @Query('suiteName') suiteName: string,
    @Query('prefix') prefix: string,
  ) {
    return this.testcaseService.getTestcaseIdByName(name, suiteName, prefix);
  }

  @Post('testcases/batch-ids')
  async getCasesByScopes(@Body() body: { scopes: { type: string; prefix?: string; suite?: string; caseId?: string }[] }) {
    return this.testcaseService.getCasesByScopes(body.scopes || []);
  }

  @Post('testcases/update-prefixes')
  async updateAllPrefixes() {
    return this.testcaseService.updateAllPrefixes();
  }

  @Post('testcases/validate-list')
  async validateTestcaseList(@Body() body: { testcase_names: string[] }) {
    return this.testcaseService.validateTestcaseList(body.testcase_names || []);
  }

  @Put('testcases/update/:id')
  async updateTestcase(
    @Param('id') id: number,
    @Body() data: UpdateTestcaseDto,
  ) {
    return this.testcaseService.update(id, data);
  }

  @Delete('testcases/delete/:id')
  async deleteTestcase(@Param('id') id: number) {
    return this.testcaseService.delete(id);
  }

  @Delete('testcases/:id')
  async deleteTestcaseByPath(@Param('id') id: number) {
    return this.testcaseService.delete(id);
  }

  @Get('test-cases')
  @Get('test-cases/')
  async getTestCases(
    @Query('page') page?: number,
    @Query('page_size') pageSize?: number,
    @Query('category') category?: string,
    @Query('priority') priority?: string,
  ) {
    const pageNum = page || 1;
    const pageSizeNum = pageSize || 10;
    const skip = (pageNum - 1) * pageSizeNum;
    
    const where: any = {};
    if (priority) {
      where.priority = priority;
    }
    
    const result = await this.testcaseService.findAll({
      skip,
      take: pageSizeNum,
      where,
    });
    
    return {
      test_cases: result.testcases.map((tc: any) => ({
        test_case_id: tc.id?.toString() || tc.cidaId || '',
        test_case_name: tc.name || '',
        description: tc.description || '',
        priority: tc.priority || '',
        status: tc.status || 'active',
        category: tc.category || tc.prefix || '',
        name: tc.name || '',
        suite_name: tc.suiteName || '',
      })),
      total: result.total,
      page: pageNum,
      page_size: pageSizeNum,
    };
  }

  @Get('test-cases/:testCaseId')
  @Get('test-cases/:testCaseId/')
  async getTestCaseDetail(@Param('testCaseId') testCaseId: string) {
    const id = parseInt(testCaseId, 10);
    let testCase: any;
    
    if (!isNaN(id)) {
      testCase = await this.testcaseService.findOne(id);
    }
    
    if (!testCase) {
      testCase = await this.testcaseService.findAll({
        where: { cidaId: testCaseId },
        take: 1,
      });
      testCase = testCase.testcases?.[0];
    }
    
    if (!testCase) {
      testCase = await this.testcaseService.findAll({
        where: { name: testCaseId },
        take: 1,
      });
      testCase = testCase.testcases?.[0];
    }
    
    if (!testCase) {
      throw new Error('Test case not found');
    }
    
    return {
      test_case_id: testCase.id?.toString() || testCase.cidaId || '',
      test_case_name: testCase.name || '',
      description: testCase.description || '',
      priority: testCase.priority || '',
      status: testCase.status || 'active',
      category: testCase.category || testCase.prefix || '',
      name: testCase.name || '',
      suite_name: testCase.suiteName || '',
    };
  }

  @Post('cida/sync')
  async syncFromCIDA() {
    return this.testcaseService.syncFromCIDA();
  }

  @Get('tasks')
  async getTasks(
    @Query('skip') skip?: number,
    @Query('take') take?: number,
    @Query('status') status?: string,
  ) {
    this.logger.log(`[getTasks] 查询任务列表, skip: ${skip}, take: ${take}, status: ${status}`);
    const where = status ? { status } : {};
    const result = await this.taskStatusService.getTasks({ skip, take, where });
    this.logger.log(`[getTasks] 查询结果: 共 ${result.total} 条任务`);
    return result;
  }

  @Post('tasks')
  async createTask(@Body() data: any) {
    this.logger.log(`[createTask] 创建任务, data: ${JSON.stringify(data)}`);
    
    if (!data.taskId && !data.task_id) {
      data.taskId = `temp_${Date.now()}_${process.pid}_${Math.floor(Math.random() * 1000000)}`;
    }
    
    const result = await this.taskStatusService.create(data);
    this.logger.log(`[createTask] 任务创建成功, id: ${result.id}`);

    // 为每个测试用例创建对应的 BaseTestResult 记录
    const testCases = data.testCases || data.test_cases || [];
    const testType = data.testType || data.test_type || '';
    
    // 查询最新的 BaseTestResult id
    let nextId = BigInt(Date.now() * 1000);
    try {
      const lastResult = await this.prisma.baseTestResult.findFirst({
        orderBy: { id: 'desc' },
      });
      if (lastResult) {
        nextId = lastResult.id + BigInt(1);
        this.logger.log(`[createTask] 最新 BaseTestResult id: ${lastResult.id}, 下一个 id: ${nextId}`);
      }
    } catch (error) {
      this.logger.error(`[createTask] 查询最新 BaseTestResult id 失败: ${error.message}`);
    }
    
    // 处理测试用例 - 支持多种格式
    let casesToCreate: string[] = [];
    
    if (testCases && Array.isArray(testCases) && testCases.length > 0) {
      // 前端传了测试用例列表
      casesToCreate = testCases;
      this.logger.log(`[createTask] 从前端获取到 ${casesToCreate.length} 个测试用例`);
    } else if (testType.startsWith('KERNEL_STABILITY')) {
      // 一致性压测任务，如果没有测试用例，创建一个默认的
      casesToCreate = ['STABILITY_TEST/CONSISTENCY_CHECK'];
      this.logger.log(`[createTask] 一致性压测任务无测试用例，使用默认用例`);
    }
    
    this.logger.log(`[createTask] 为任务 ${result.id} 创建 ${casesToCreate.length} 个 BaseTestResult 记录`);
    
    // 确保设备SN存在于Device表中
    let deviceSnToUse = data.deviceSn || data.device_sn;
    
    if (!deviceSnToUse) {
      // 如果没有设备SN，生成一个临时SN
      deviceSnToUse = `TEMP_${result.id}_${Date.now()}`;
      this.logger.warn(`[createTask] 设备SN为空，使用临时SN: ${deviceSnToUse}`);
    }
    
    // 检查Device表中是否存在该SN
    const existingDevice = await this.prisma.device.findUnique({
      where: { sn: deviceSnToUse },
    });
    
    if (!existingDevice) {
      // 如果设备不存在，创建一条新记录
      this.logger.warn(`[createTask] 设备SN ${deviceSnToUse} 不存在于Device表，尝试创建`);
      try {
        await this.prisma.device.create({
          data: {
            sn: deviceSnToUse,
            deviceModel: data.deviceModel || data.device_model || null,
            deviceName: (data.deviceModel || data.device_model) ? `Device_${data.deviceModel || data.device_model}_${result.id}` : `TempDevice_${result.id}`,
            executor: null,
            assetCode: deviceSnToUse,
            cpu: null,
            ram: null,
            rom: null,
            status: 'NORMAL',
          },
        });
        this.logger.log(`[createTask] 创建设备成功: ${deviceSnToUse}`);
      } catch (error) {
        this.logger.error(`[createTask] 创建设备失败: ${error.message}`);
        this.logger.warn(`[createTask] 无法创建 BaseTestResult 记录，因为设备创建失败`);
        return result;
      }
    } else {
      this.logger.log(`[createTask] 设备SN ${deviceSnToUse} 已存在于Device表`);
    }
    
    for (const testCase of casesToCreate) {
      // 解析测试用例格式：suite_name/case_name
      const parts = testCase.split('/');
      const caseName = parts.pop() || testCase;
      const suiteName = parts.join('/') || 'UNKNOWN';
      
      // 从测试用例表查询 testcaseId
      let testcaseId = BigInt(0);
      try {
        const foundTestCase = await this.prisma.testCase.findFirst({
          where: {
            name: caseName,
            suiteName: suiteName,
          },
        });
        if (foundTestCase) {
          testcaseId = foundTestCase.id;
          this.logger.log(`[createTask] 找到测试用例: ${suiteName}/${caseName}, id: ${testcaseId}`);
        } else {
          // 如果测试用例不存在，尝试创建一个
          this.logger.warn(`[createTask] 测试用例不存在: ${suiteName}/${caseName}，尝试创建`);
          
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
          this.logger.log(`[createTask] 创建测试用例成功: ${suiteName}/${caseName}, id=${testcaseId}`);
        }
      } catch (error) {
        this.logger.error(`[createTask] 查询或创建测试用例失败: ${suiteName}/${caseName}, error: ${error.message}`);
        // 如果无法创建测试用例，跳过这个测试用例
        continue;
      }
      
      try {
          const moduleValue: 'LONGSTRESS' | 'COMPAT_TEST' = testType.startsWith('KERNEL_STABILITY') ? 'LONGSTRESS' : 'COMPAT_TEST';
          const baseTestResultData: any = {
            id: nextId,
            task: result.id,
            version: data.version || 'unknown',
            deviceType: data.deviceModel || data.device_model || 'unknown',
            sn: deviceSnToUse,
            testcaseId: testcaseId,
            testsuite: suiteName,
            testcase: caseName,
            log: null,
            startTime: new Date(),
            testTime: 0,
            poweroffTimes: 0,
            result: null, // 初始状态为 null，待测试完成后更新
            conclusion: null,
            issueType: null,
            dts: null,
            module: moduleValue,
          };
          
          this.logger.log(`[createTask] 准备创建 BaseTestResult: ${JSON.stringify(baseTestResultData, null, 2)}`);
          
          await this.prisma.baseTestResult.create({
            data: baseTestResultData,
          });
        this.logger.log(`[createTask] 创建 BaseTestResult 成功: id=${nextId}, task=${result.id}, case=${suiteName}/${caseName}`);
        nextId = nextId + BigInt(1);
      } catch (error) {
        this.logger.error(`[createTask] 创建 BaseTestResult 失败, testCase: ${testCase}, error: ${error.message}`);
      }
    }
    
    this.logger.log(`[createTask] BaseTestResult 记录创建完成，共 ${casesToCreate.length} 条`);
    
    return result;
  }

  @Get('tasks/:task_id')
  @Get('tasks/:task_id/')
  async getTaskDetail(@Param('task_id') taskId: number) {
    this.logger.log(`[getTaskDetail] ========== 查询任务详情 ==========`);
    this.logger.log(`[getTaskDetail] taskId: ${taskId}`);
    
    const task = await this.taskStatusService.findOne(taskId);
    if (!task) {
      this.logger.warn(`[getTaskDetail] 任务不存在, taskId: ${taskId}`);
      return task;
    }

    this.logger.log(`[getTaskDetail] 数据库查询结果:`);
    this.logger.log(`[getTaskDetail] - status: ${task.status}`);
    this.logger.log(`[getTaskDetail] - forwarder: ${JSON.stringify(task.forwarder)}`);
    this.logger.log(`[getTaskDetail] - testResults: ${JSON.stringify(task.testResults)}`);

    const runningStatuses = ['CREATED', 'PENDING', 'QUEUED', 'SCHEDULED', 'RUNNING'];
    if (runningStatuses.includes(task.status)) {
      this.logger.log(`[getTaskDetail] 任务 ${taskId} 正在执行，查询 Master 实时状态`);
      try {
        const masterData = await this.externalServiceClient.getTaskStatusFromMaster(taskId);
        this.logger.log(`[getTaskDetail] Master返回完整数据: ${JSON.stringify(masterData, null, 2)}`);
        
        if (masterData) {
          const updatedTask = await this.dataSyncService.syncTaskDataFromMaster(taskId, masterData);
          if (updatedTask) {
            const refreshedTask = await this.taskStatusService.findOne(taskId);
            if (refreshedTask) {
              this.logger.log(`[getTaskDetail] 任务 ${taskId} 数据已同步`);
              return this.dataSyncService.formatTaskForResponse(refreshedTask);
            }
          }
        }
      } catch (error) {
        this.logger.error(`[getTaskDetail] 查询 Master 状态失败: ${error.message}`);
      }
    }

    this.logger.log(`[getTaskDetail] 查询成功, taskId: ${taskId}, status: ${task.status}`);
    return this.dataSyncService.formatTaskForResponse(task);
  }

  @Delete('tasks/:task_id')
  @Delete('tasks/:task_id/')
  async deleteTask(@Param('task_id') taskId: number) {
    this.logger.log(`[deleteTask] 删除任务, taskId: ${taskId}`);
    const result = await this.taskStatusService.delete(taskId);
    this.logger.log(`[deleteTask] 任务删除成功, taskId: ${taskId}`);
    return result;
  }

  @Get('tasks/:task_id/result')
  @Get('tasks/:task_id/result/')
  async getTaskResult(@Param('task_id') taskId: number) {
    this.logger.log(`Getting task result for taskId: ${taskId}`);
    const task = await this.taskStatusService.findOne(taskId);
    if (!task) {
      this.logger.warn(`Task not found for taskId: ${taskId}`);
      return { test_cases: [], log_link: null };
    }

    // 从 BaseTestResult 表查询测试用例数据
    const baseTestResults = await this.prisma.baseTestResult.findMany({
      where: { task: BigInt(taskId) },
      select: {
        testsuite: true,
        testcase: true,
        result: true,
        conclusion: true,
      },
    });

    // 提取测试用例列表（格式：testsuite/testcase）
    const testCasesFromBaseResult = baseTestResults.map(result => {
      return result.testsuite && result.testsuite !== 'UNKNOWN' 
        ? `${result.testsuite}/${result.testcase}` 
        : result.testcase;
    }).filter(Boolean);

    // 优先使用 BaseTestResult 中的测试用例，其次使用 task 中的测试用例
    const testCases = testCasesFromBaseResult.length > 0 
      ? testCasesFromBaseResult 
      : task.test_cases || [];

    this.logger.log(`Task result for taskId ${taskId}:`, {
      test_cases: testCases,
      log_link: task.log_link || task.logLink,
      result: task.result,
      baseTestResultCount: baseTestResults.length,
    });

    return {
      test_cases: testCases,
      log_link: task.log_link || task.logLink,
      result: task.result,
    };
  }

  @Post('tasks/:task_id/cancel')
  @Post('tasks/:task_id/cancel/')
  async cancelTask(@Param('task_id') taskIdStr: string) {
    this.logger.log(`[cancelTask] 收到取消任务请求, taskId: ${taskIdStr}`);
    
    let numericId: number;
    
    const parsedId = parseInt(taskIdStr, 10);
    if (!isNaN(parsedId)) {
      numericId = parsedId;
    } else {
      const task = await this.taskStatusService.findByTaskId(taskIdStr);
      if (!task) {
        this.logger.warn(`[cancelTask] 任务不存在, taskId: ${taskIdStr}`);
        return { success: false, message: 'Task not found' };
      }
      numericId = task.id;
    }
    
    const result = await this.customTaskSenderService.stopTask(numericId);
    this.logger.log(`[cancelTask] 取消任务结果: ${JSON.stringify(result)}`);
    return result;
  }

  @Post('tasks/:task_id/pause')
  @Post('tasks/:task_id/pause/')
  async pauseTask(@Param('task_id') taskIdStr: string) {
    this.logger.log(`[pauseTask] 收到暂停任务请求, taskId: ${taskIdStr}`);
    
    let numericId: number;
    
    const parsedId = parseInt(taskIdStr, 10);
    if (!isNaN(parsedId)) {
      numericId = parsedId;
    } else {
      const task = await this.taskStatusService.findByTaskId(taskIdStr);
      if (!task) {
        this.logger.warn(`[pauseTask] 任务不存在, taskId: ${taskIdStr}`);
        return { success: false, message: 'Task not found' };
      }
      numericId = task.id;
    }
    
    const result = await this.customTaskSenderService.pauseTask(numericId);
    this.logger.log(`[pauseTask] 暂停任务结果: ${JSON.stringify(result)}`);
    return result;
  }

  @Post('tasks/:task_id/resume')
  @Post('tasks/:task_id/resume/')
  async resumeTask(@Param('task_id') taskIdStr: string) {
    this.logger.log(`[resumeTask] 收到恢复任务请求, taskId: ${taskIdStr}`);
    
    let numericId: number;
    
    const parsedId = parseInt(taskIdStr, 10);
    if (!isNaN(parsedId)) {
      numericId = parsedId;
    } else {
      const task = await this.taskStatusService.findByTaskId(taskIdStr);
      if (!task) {
        this.logger.warn(`[resumeTask] 任务不存在, taskId: ${taskIdStr}`);
        return { success: false, message: 'Task not found' };
      }
      numericId = task.id;
    }
    
    const result = await this.customTaskSenderService.resumeTask(numericId);
    this.logger.log(`[resumeTask] 恢复任务结果: ${JSON.stringify(result)}`);
    return result;
  }

  @Get('tasks/:task_id/testcases')
  @Get('tasks/:task_id/testcases/')
  async getTaskTestCases(@Param('task_id') taskId: number) {
    const task = await this.taskStatusService.findOne(taskId);
    if (!task) {
      return { test_cases: [] };
    }

    if (task.result && task.result.testCaseStatuses && task.result.testCaseStatuses.length > 0) {
      this.logger.log(`Using actual test case statuses from result for task ${taskId}`);
      const testCases = task.result.testCaseStatuses.map((tc: any) => ({
        name: tc.name,
        status: tc.status,
        message: tc.status === 'passed' ? '执行成功' : tc.status === 'failed' ? '执行失败' : '',
      }));
      return { test_cases: testCases };
    }

    // 从 BaseTestResult 表查询测试用例数据（包含 testcaseId）
    const baseTestResults = await this.prisma.baseTestResult.findMany({
      where: { task: BigInt(taskId) },
      select: {
        id: true,
        testcaseId: true,
        testsuite: true,
        testcase: true,
        result: true,
        conclusion: true,
      },
    });

    if (baseTestResults && baseTestResults.length > 0) {
      this.logger.log(`Using BaseTestResult data for task ${taskId}, found ${baseTestResults.length} records`);
      
      // 提取所有 testcaseId
      const testcaseIds = baseTestResults
        .filter(record => record.testcaseId && record.testcaseId > BigInt(0))
        .map(record => record.testcaseId);
      
      // 使用 testcaseId 关联查询 TestCase 表
      let testCaseMap = new Map<bigint, any>();
      if (testcaseIds.length > 0) {
        const testCases = await this.prisma.testCase.findMany({
          where: {
            id: {
              in: testcaseIds,
            },
          },
          select: {
            id: true,
            name: true,
            suiteName: true,
          },
        });
        
        // 构建测试用例映射
        testCases.forEach(tc => {
          testCaseMap.set(tc.id, tc);
        });
        this.logger.log(`查询到 ${testCases.length} 个测试用例详情`);
      }
      
      // 整合结果
      const testCases = baseTestResults.map((record) => {
        // 尝试从 TestCase 表获取详细信息
        const testCaseDetail = record.testcaseId ? testCaseMap.get(record.testcaseId) : null;
        
        // 优先使用 TestCase 表的信息，其次使用 BaseTestResult 的信息
        const testCaseName = testCaseDetail?.name || record.testcase || '未知测试用例';
        const suiteName = testCaseDetail?.suiteName || record.testsuite || '未知测试套';
        
        return {
          id: record.id?.toString() || undefined,
          name: testCaseName,
          suiteName: suiteName,
          fullName: `${suiteName}/${testCaseName}`,
          status: record.result === 'PASS' ? 'passed' : record.result === 'FAIL' ? 'failed' : 'pending',
          message: record.conclusion || (record.result === 'PASS' ? '执行成功' : record.result === 'FAIL' ? '执行失败' : ''),
        };
      });
      
      return { test_cases: testCases };
    }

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

  @Get('tasks/:task_id/status')
  @Get('tasks/:task_id/status/')
  async getTaskStatus(@Param('task_id') taskId: number) {
    const task = await this.taskStatusService.findOne(taskId);
    return { status: task?.status || 'not_found' };
  }

  @Post('run/task')
  @Post('run/task/')
  @UseGuards(JwtAuthGuard)
  async runTask(@Body() taskData: any, @Req() req: Request) {
    this.logger.log('Received runTask request with data:', JSON.stringify(taskData, null, 2));
    
    const user = (req as any).user;
    const createdBy = taskData.created_by || taskData.createdBy || user?.email || user?.username || 'system@example.com';
    
    try {
      const testType = taskData.testType || taskData.test_type;
      const testCases = taskData.testCases || taskData.test_cases || [];
      
      this.logger.log(`[runTask] 提取的 testType: "${testType}"`);
      this.logger.log(`[runTask] 提取的 testCases: ${JSON.stringify(testCases)}`);
      this.logger.log(`[runTask] testCases 长度: ${testCases.length}`);
      
      // 新增：追踪 device_type 参数
      this.logger.log(`[runTask] 前端原始 deviceType: "${taskData.deviceType}"`);
      this.logger.log(`[runTask] 前端原始 device_type: "${taskData.device_type}"`);
      this.logger.log(`[runTask] 前端原始 isRemote: "${taskData.isRemote}"`);
      this.logger.log(`[runTask] 前端原始 is_remote: "${taskData.is_remote}"`);
      
      let commands: string[] = [];
      
      if (testType?.startsWith('KERNEL_STABILITY') && testCases.length > 0) {
        this.logger.log('Fetching commands from database for CONSIST test type');
        this.logger.log('Test cases format (suite_name/name):', testCases);
        
        const orConditions = testCases.map((testCase: string) => {
          const parts = testCase.split('/');
          const name = parts.pop() || '';
          const suiteName = parts.join('/');
          return { name, suiteName };
        });
        
        this.logger.log('Parsed test cases:', JSON.stringify(orConditions, null, 2));
        
        this.logger.log(`Querying test cases with testType: ${testType}`);
        this.logger.log(`OR conditions: ${JSON.stringify(orConditions)}`);
        
        const testCasesData = await this.testcaseService.findAll({
          where: {
            testType: testType,
            OR: orConditions
          },
          take: 1000
        });
        
        this.logger.log(`Found ${testCasesData.testcases.length} test cases in database`);
        this.logger.log(`Found test cases: ${JSON.stringify(testCasesData.testcases.map(tc => ({name: tc.name, suiteName: tc.suiteName, command: tc.command})))}`);
        
        commands = testCasesData.testcases
          .filter(tc => tc.command)
          .map(tc => tc.command);
        
        this.logger.log(`Extracted ${commands.length} commands`);
        this.logger.log(`Commands: ${JSON.stringify(commands)}`);
      }
      
      const processedTaskData = {
        deviceId: taskData.deviceId || taskData.device_id,
        deviceSn: taskData.deviceSn || taskData.device_sn,
        deviceIp: taskData.deviceIp || taskData.device_ip,
        deviceModel: taskData.deviceModel || taskData.device_model,
        testCases: testCases,
        testType: testType,
        isRemote: taskData.isRemote || taskData.is_remote,
        deviceType: taskData.deviceType || taskData.device_type,
        flashOptions: taskData.flashOptions || taskData.flash_options,
        runDuration: taskData.runDuration || taskData.run_duration,
        commands: commands,
        createdBy: createdBy,
        creatorId: taskData.creatorId || taskData.creator_id || createdBy,
        creatorName: taskData.creatorName || taskData.creator_name || user?.username || null,
        taskSource: taskData.taskSource || taskData.task_source || 'PERSONAL',
        testServices: taskData.testServices || taskData.test_services,
        taskName: taskData.taskName || taskData.task_name,
        device_type: taskData.device_type,
        is_remote: taskData.is_remote,
        getDeviceId: () => taskData.deviceId || taskData.device_id || '',
        getDeviceSn: () => taskData.deviceSn || taskData.device_sn || '',
        getDeviceIp: () => taskData.deviceIp || taskData.device_ip || '',
        getWorkerIp: () => taskData.workerIp || taskData.worker_ip || '',
        getDeviceModel: () => taskData.deviceModel || taskData.device_model || '',
        getTestCases: () => testCases || [],
        getTestType: () => testType || '',
        getIsRemote: () => taskData.isRemote || taskData.is_remote || false,
        getDeviceType: () => taskData.deviceType || taskData.device_type || (taskData.isRemote || taskData.is_remote ? 'remote' : 'local'),
        getFlashOptions: () => taskData.flashOptions || taskData.flash_options,
        getRunDuration: () => taskData.runDuration || taskData.run_duration || 3600,
        getCommands: () => commands,
        getCreatedBy: () => createdBy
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

  @Post('forwarder/register')
  @Post('forwarder/register/')
  async registerForwarder(@Body() body: any) {
    const forwarderData = body.data || body;
    this.logger.log(`[registerForwarder] 注册转发器, forwarder_id: ${forwarderData.forwarder_id || forwarderData.client_id}`);
    this.logger.log(`[registerForwarder] 转发器数据: ${JSON.stringify(forwarderData)}`);
    
    try {
      const result = await this.externalServiceClient.forwardToDeviceService('POST', '/master/client/register', forwarderData);
      this.logger.log(`[registerForwarder] 转发器注册成功`);
      return result;
    } catch (error) {
      this.logger.error(`[registerForwarder] 转发器注册失败: ${error.message}`);
      throw error;
    }
  }

  @Delete('forwarder/register')
  @Delete('forwarder/register/')
  async unregisterForwarder(@Body() data: { forwarder_id: string }) {
    this.logger.log(`[unregisterForwarder] 注销转发器, forwarder_id: ${data.forwarder_id}`);
    
    try {
      const result = await this.externalServiceClient.forwardToDeviceService('DELETE', `/master/client/${data.forwarder_id}`);
      this.logger.log(`[unregisterForwarder] 转发器注销成功, forwarder_id: ${data.forwarder_id}`);
      return result;
    } catch (error) {
      this.logger.error(`[unregisterForwarder] 转发器注销失败: ${error.message}`);
      throw error;
    }
  }

  @Post('forwarder/heartbeat')
  @Post('forwarder/heartbeat/')
  async forwarderHeartbeat(@Body() body: any) {
    const heartbeatData = body.data || body;
    this.logger.debug(`[forwarderHeartbeat] 转发器心跳, forwarder_id: ${heartbeatData.forwarder_id || heartbeatData.client_id}`);
    
    try {
      const result = await this.externalServiceClient.forwardToDeviceService('POST', '/master/client/heartbeat', heartbeatData);
      return result;
    } catch (error) {
      this.logger.error(`[forwarderHeartbeat] 心跳处理失败: ${error.message}`);
      throw error;
    }
  }

  @Put('forwarder/:forwarder_id/devices')
  async refreshDevices(
    @Param('forwarder_id') forwarderId: string,
    @Body() data: { devices: any[] },
  ) {
    return this.externalServiceClient.forwardToDeviceService('PUT', `/master/client/${forwarderId}/devices`, data);
  }

  @Put('forwarder/:forwarder_id/devices/:device_id/status')
  async updateDeviceStatus(
    @Param('forwarder_id') forwarderId: string,
    @Param('device_id') deviceId: string,
    @Body() data: { status: string, error_message?: string },
  ) {
    return this.externalServiceClient.forwardToDeviceService('PUT', `/master/client/${forwarderId}/devices/${deviceId}/status`, data);
  }

  @Get('forwarder')
  async getForwarders() {
    return this.externalServiceClient.forwardToDeviceService('GET', '/master/clients');
  }

  @Get('forwarder/:forwarder_id')
  async getForwarder(@Param('forwarder_id') forwarderId: string) {
    return this.externalServiceClient.forwardToDeviceService('GET', `/master/client/${forwarderId}`);
  }

  @Get('device-pool')
  async getDevicePool() {
    this.logger.log(`[getDevicePool] 获取设备池信息`);

    try {
      const pools = await this.externalServiceClient.getDevicePoolFromMaster();
      this.logger.log(`[getDevicePool] 设备池查询成功, 池数量: ${pools.length}`);

      const totalDevices = pools.reduce((sum, pool) => sum + pool.total_devices, 0);
      const totalAvailable = pools.reduce((sum, pool) => sum + pool.total_available, 0);

      this.logger.log(`[getDevicePool] 设备池总设备数: ${totalDevices}, 可用设备数: ${totalAvailable}`);

      try {
        this.logger.log(`[getDevicePool] 开始同步设备数据到数据库`);
        await this.syncAllDevicesToDatabase();
        this.logger.log(`[getDevicePool] 设备数据同步成功`);
      } catch (syncError) {
        this.logger.error(`[getDevicePool] 设备数据同步失败: ${syncError.message}`);
        this.logger.error(`[getDevicePool] 同步错误堆栈: ${syncError.stack}`);
      }

      return {
        device_pools: pools.flatMap(p => p.device_pools),
        total_devices: totalDevices,
        total_available: totalAvailable,
        pools: pools,
      };
    } catch (error) {
      this.logger.error(`[getDevicePool] 获取设备池失败: ${error.message}`);
      throw error;
    }
  }

  private async syncAllDevicesToDatabase(): Promise<void> {
    this.logger.log(`[syncAllDevicesToDatabase] 获取所有设备详细信息`);
    
    const allDevices = await this.externalServiceClient.getAllDevicesFromDevicePool();
    this.logger.log(`[syncAllDevicesToDatabase] 获取到 ${allDevices.length} 个设备`);

    for (const device of allDevices) {
      try {
        const deviceData = {
          device_id: device.device_sn || `hdc:${device.device_sn}`,
          device_sn: device.device_sn,
          device_model: device.device_model,
          status: device.status,
        };
        
        await this.deviceSyncService.syncDeviceFromMaster(deviceData);
      } catch (error) {
        this.logger.error(`[syncAllDevicesToDatabase] 同步设备 ${device.device_sn} 失败: ${error.message}`);
      }
    }
  }

  @Get('device-pool/:model')
  async getDevicePoolByModel(@Param('model') model: string) {
    this.logger.log(`[getDevicePoolByModel] 获取指定型号设备池, model: ${model}`);

    try {
      const masterResult = await this.externalServiceClient.forwardToDeviceService('GET', `/master/device-pool/${encodeURIComponent(model)}`);
      this.logger.log(`[getDevicePoolByModel] Master返回数据: ${JSON.stringify(masterResult)}`);
      const devices = (masterResult.devices || []).map((device: any) => ({
        device_id: device.device_id,
        device_sn: device.device_sn || device.device_id,
        device_model: device.device_model || device.model,
        device_name: device.device_name || '',
        ip_address: device.executor || '',
        status: device.status?.toLowerCase() || 'unknown',
        forwarder_id: device.forwarder_id || device.worker_id,
        executor: device.executor || '',
        worker_host: device.worker_host || '',
        asset_code: device.asset_code || '',
        cpu: device.cpu || '',
        ram: device.ram || '',
        rom: device.rom || '',
        storage_device: device.storage_device || device.storageDevice || '',
        ohos_version: device.ohos_version || device.os_version || '',
        internal_version: device.internal_version || '',
        battery_level: device.battery_level,
        remark: device.remark || '',
      }));
      // 检查每个设备是否被本地任务锁定
      const devicesWithLockStatus = await Promise.all(
        (masterResult.devices || []).map(async (device: any) => {
          const ip = device.executor || device.worker_host;
          const sn = device.device_id;
          // 检查设备是否被本地锁定
          const lockStatus = await this.deviceStatusService.getDeviceStatus(ip, sn);
          const isLocallyBusy = lockStatus.status === 'busy';

          return {
            device_id: device.device_id,
            device_sn: device.device_sn || device.device_id,
            device_model: device.device_model || device.model,
            device_name: device.device_name || '',
            ip_address: device.executor || '',
            // 如果本地已锁定，优先显示busy状态
            status: isLocallyBusy ? 'busy' : (device.status?.toLowerCase() || 'unknown'),
            forwarder_id: device.forwarder_id || device.worker_id,
          };
        })
      );

      // 统计本地锁定的设备数量
      const locallyBusyCount = devicesWithLockStatus.filter(d => d.locally_locked).length;

      const statusCounts = masterResult.status_counts || {};
      const result = {
        device_model: masterResult.model || model,
        total_count: masterResult.total || devicesWithLockStatus.length,
        // 扣除本地锁定的设备数量
        available_count: Math.max(0, (statusCounts.NORMAL || statusCounts.normal || 0) - locallyBusyCount),
        busy_count: (statusCounts.BUSY || statusCounts.busy || 0) + locallyBusyCount,
        offline_count: statusCounts.OFFLINE || statusCounts.offline || 0,
        error_count: statusCounts.ERROR || statusCounts.error || 0,
        devices: devicesWithLockStatus,
      };
      
      try {
        this.logger.log(`[getDevicePoolByModel] 开始同步设备数据到数据库`);
        const poolData = {
          total_devices: masterResult.total || devices.length,
          total_available: statusCounts.NORMAL || statusCounts.normal || 0,
          devices: masterResult.devices || [],
        };
        await this.deviceSyncService.syncDevicesFromPool(poolData);
        this.logger.log(`[getDevicePoolByModel] 设备数据同步成功`);
      } catch (syncError) {
        this.logger.error(`[getDevicePoolByModel] 设备数据同步失败: ${syncError.message}`);
        this.logger.error(`[getDevicePoolByModel] 同步错误堆栈: ${syncError.stack}`);
      }

      this.logger.log(`[getDevicePoolByModel] 转换后数据(含本地锁定状态): ${JSON.stringify(result)}`);
      return {
        success: true,
        data: result,
      };
    } catch (error) {
      this.logger.error(`[getDevicePoolByModel] 查询失败, model: ${model}, error: ${error.message}`);
      throw error;
    }
  }

  @Get('device-pool/:model/devices')
  async getDevicesByModel(
    @Param('model') model: string,
    @Query('status') status?: string,
    @Query('skip') skip?: number,
    @Query('take') take?: number,
  ) {
    const params = new URLSearchParams();
    if (status) params.append('status', status);
    if (skip !== undefined) params.append('skip', String(skip));
    if (take !== undefined) params.append('take', String(take));
    const queryString = params.toString();
    const path = `/master/device-pool/${encodeURIComponent(model)}/devices${queryString ? '?' + queryString : ''}`;
    return this.externalServiceClient.forwardToDeviceService('GET', path);
  }

  @Post('devices/check-status')
  async checkDevicesStatus(@Body() body: { device_sns: string[] }) {
    this.logger.log(`[checkDevicesStatus] 检查本地设备在设备池中的状态`);
    this.logger.log(`[checkDevicesStatus] 设备序列号: ${JSON.stringify(body.device_sns)}`);

    try {
      const poolDevices = await this.externalServiceClient.getAllDevicesFromDevicePool();
      this.logger.log(`[checkDevicesStatus] 从设备池获取到 ${poolDevices.length} 个设备`);

      const result: Record<string, { in_pool: boolean; status: string; pool_type: string }> = {};

      for (const deviceSn of body.device_sns) {
        const poolDevice = poolDevices.find(d =>
          d.device_sn === deviceSn || d.device_sn.toLowerCase() === deviceSn.toLowerCase()
        );

        if (poolDevice) {
          result[deviceSn] = {
            in_pool: true,
            status: poolDevice.status,
            pool_type: poolDevice.pool_type,
          };
        } else {
          result[deviceSn] = {
            in_pool: false,
            status: 'NOT_IN_POOL',
            pool_type: 'none',
          };
        }
      }

      this.logger.log(`[checkDevicesStatus] 检查结果: ${JSON.stringify(result)}`);
      return { success: true, device_statuses: result };
    } catch (error) {
      this.logger.error(`[checkDevicesStatus] 检查失败, error: ${error.message}`);
      throw error;
    }
  }

  @Post('test-result/base')
  async createBaseTestResult(@Body() data: any) {
    this.logger.log(`[createBaseTestResult] 接收基础测试结果数据: ${JSON.stringify(data)}`);
    
    try {
      const task = await this.taskStatusService.findByTaskId(data.task);
      if (!task) {
        this.logger.warn(`[createBaseTestResult] 任务不存在: ${data.task}`);
        return { success: false, message: 'Task not found' };
      }

      const created = await this.prisma.baseTestResult.create({
        data: {
          id: BigInt(Date.now() * 1000 + Math.floor(Math.random() * 1000)),
          task: task.id,
          version: data.version || 'unknown',
          deviceType: data.deviceType || 'unknown',
          sn: data.sn || 'UNKNOWN',
          testcaseId: BigInt(data.testcaseId || 0),
          testsuite: data.testsuite || 'UNKNOWN',
          testcase: data.testcase || 'unknown',
          log: data.log || null,
          startTime: data.startTime ? new Date(data.startTime) : new Date(),
          testTime: data.testTime || 0,
          poweroffTimes: data.poweroffTimes || 0,
          result: data.result || null,
          conclusion: data.conclusion || null,
          issueType: data.issueType || null,
          dts: data.dts || null,
          module: data.module || 'COMPAT_TEST',
        },
      });

      this.logger.log(`[createBaseTestResult] 测试结果已保存: id=${created.id}`);
      return { success: true, data: created };
    } catch (error) {
      this.logger.error(`[createBaseTestResult] 保存失败: ${error}`);
      return { success: false, message: String(error) };
    }
  }

  @Post('callback/result')
  async receiveTaskResult(@Body() data: any) {
    this.logger.log(`[receiveTaskResult] 收到任务结果回调`);
    this.logger.log(`[receiveTaskResult] taskId: ${data.taskId}`);
    this.logger.log(`[receiveTaskResult] status: ${data.status}`);
    this.logger.log(`[receiveTaskResult] progress: ${data.progress}`);
    this.logger.log(`[receiveTaskResult] message: ${data.message}`);
    this.logger.log(`[receiveTaskResult] 完整数据: ${JSON.stringify(data)}`);
    
    const result = await this.callbackService.handleTaskCallback(data.taskId, data);
    
    this.logger.log(`[receiveTaskResult] 回调处理结果: ${JSON.stringify(result)}`);
    return result;
  }

  @Post('callback/device')
  async receiveDeviceCallback(@Body() data: any) {
    this.logger.log(`[receiveDeviceCallback] 收到设备状态回调`);
    this.logger.log(`[receiveDeviceCallback] deviceSn: ${data.deviceSn}`);
    this.logger.log(`[receiveDeviceCallback] status: ${data.status}`);
    this.logger.log(`[receiveDeviceCallback] 完整数据: ${JSON.stringify(data)}`);
    
    const result = await this.callbackService.handleDeviceCallback(data);
    
    this.logger.log(`[receiveDeviceCallback] 回调处理结果: ${JSON.stringify(result)}`);
    return result;
  }

  @Post('callback/progress')
  async receiveProgressCallback(@Body() data: any) {
    this.logger.log(`[receiveProgressCallback] 收到进度回调`);
    this.logger.log(`[receiveProgressCallback] taskId: ${data.taskId}`);
    this.logger.log(`[receiveProgressCallback] progress: ${data.progress}`);
    this.logger.log(`[receiveProgressCallback] 完整数据: ${JSON.stringify(data)}`);
    
    const result = await this.callbackService.handleProgressCallback(data);
    
    this.logger.log(`[receiveProgressCallback] 回调处理结果: ${JSON.stringify(result)}`);
    return result;
  }

  @Get('callback/health')
  async callbackHealthCheck() {
    return { status: 'ok', message: 'Callback service is healthy' };
  }

  @Post('devices/local')
  async detectLocalHdcDevices(@Req() req: Request) {
    this.logger.log('开始检测本地HDC设备...');

    const getClientIP = (request: Request): string => {
      let ip = request.headers['x-forwarded-for'] as string ||
               request.headers['x-real-ip'] as string ||
               request.connection.remoteAddress ||
               '127.0.0.1';
      
      // 处理IPv6格式的本地回环地址，转换为IPv4格式
      if (ip === '::1' || ip === '::ffff:127.0.0.1' || ip.startsWith('::ffff:')) {
        if (ip.startsWith('::ffff:')) {
          return ip.slice(7); // 去掉::ffff:前缀
        }
        return '127.0.0.1';
      }
      
      return ip;
    };

    const clientIP = getClientIP(req);
    this.logger.log(`获取到客户端IP: ${clientIP}`);

    try {
      this.logger.log(`执行hdc命令获取设备列表: hdc -s ${clientIP}:8710 list targets`);
      const { stdout: output } = await execAsync(`hdc -s ${clientIP}:8710 list targets`, {
        encoding: 'utf8',
      });
      this.logger.debug(`hdc命令输出: ${output}`);

      const devices: Array<{
        device_id: string;
        device_name: string;
        device_sn: string;
        ip_address: string;
        status: string;
        device_model: string;
        cpu?: string;
        ram?: string;
        rom?: string;
        storageDevice?: string;
        ohosVersion?: string;
        internalVersion?: string;
        batteryLevel?: number;
        assetCode?: string;
      }> = [];
      const lines = output.split('\n');
      this.logger.log(`解析到 ${lines.length} 行输出`);

      const validLines = lines.filter(line => {
        const trimmedLine = line.trim();
        return trimmedLine && !trimmedLine.toLowerCase().includes('[empty]');
      });

      const deviceResults = await Promise.all(
        validLines.map(async (line) => {
          const sn = line.trim();
          this.logger.log(`发现设备SN: ${sn}`);

          const deviceId = `device_${Date.now()}_${Math.floor(Math.random() * 10000)}`;
          this.logger.log(`生成设备ID: ${deviceId}`);

          const deviceName = sn;
          let deviceModel = 'Unknown';

          try {
            this.logger.debug(`获取设备 ${sn} 型号...`);
            const { stdout: modelOutput } = await execAsync(
              `hdc -s ${clientIP}:8710 -t ${sn} shell "param get const.product.model"`,
              { encoding: 'utf8' },
            );
            deviceModel = modelOutput.trim();
            this.logger.log(`设备 ${sn} 型号: ${deviceModel}`);
          } catch (error) {
            this.logger.warn(`获取设备 ${sn} 型号失败:`, error.message);
          }

          let dbDevice: any = null;
          try {
            dbDevice = await this.prisma.device.findUnique({ where: { sn } });
          } catch {}

          const mergeBase = (dbVal: any, hdcVal: any) => {
            if (!DeviceSyncService.isAbnormalValue(dbVal)) return dbVal;
            if (!DeviceSyncService.isAbnormalValue(hdcVal)) return hdcVal;
            return dbVal;
          };
          const mergeDynamic = (dbVal: any, hdcVal: any) => {
            if (!DeviceSyncService.isAbnormalValue(hdcVal)) return hdcVal;
            if (!DeviceSyncService.isAbnormalValue(dbVal)) return dbVal;
            return hdcVal || dbVal;
          };

          return {
            device_id: deviceId,
            device_name: mergeBase(dbDevice?.deviceName, deviceName),
            device_sn: sn,
            ip_address: clientIP,
            status: 'online',
            device_model: mergeBase(dbDevice?.deviceModel, deviceModel),
            cpu: mergeBase(dbDevice?.cpu, undefined),
            ram: mergeBase(dbDevice?.ram, undefined),
            rom: mergeBase(dbDevice?.rom, undefined),
            storageDevice: mergeBase(dbDevice?.storageDevice, undefined),
            ohosVersion: mergeDynamic(dbDevice?.ohosVersion, undefined),
            internalVersion: mergeDynamic(dbDevice?.internalVersion, undefined),
            batteryLevel: mergeDynamic(dbDevice?.batteryLevel, undefined),
            assetCode: dbDevice?.assetCode || undefined,
          };
        }),
      );

      devices.push(...deviceResults);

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
      };
    }
  }

  @Post('devices/check-info')
  async checkDevicesInfo(@Body() body: { clientIp: string; deviceSns: string[] }) {
    this.logger.log(`[checkDevicesInfo] 检查设备详细信息, clientIp=${body.clientIp}, count=${body.deviceSns?.length || 0}`);

    if (!body.clientIp || !body.deviceSns || body.deviceSns.length === 0) {
      return { success: true, results: [] };
    }

    const results: Array<{ sn: string; updated: boolean; info?: Record<string, any> }> = [];

    for (const sn of body.deviceSns) {
      try {
        const info: Record<string, any> = {};

        const commands: Array<{ key: string; cmd: string }> = [
          { key: 'deviceModel', cmd: `hdc -s ${body.clientIp}:8710 -t ${sn} shell "param get const.product.model"` },
          { key: 'deviceName', cmd: `hdc -s ${body.clientIp}:8710 -t ${sn} shell "param get const.product.name"` },
          { key: 'ohosVersion', cmd: `hdc -s ${body.clientIp}:8710 -t ${sn} shell "param get const.ohos.fullname"` },
          { key: 'internalVersion', cmd: `hdc -s ${body.clientIp}:8710 -t ${sn} shell "cat /data/log/version"` },
          { key: 'cpu', cmd: `hdc -s ${body.clientIp}:8710 -t ${sn} shell "param get ohos.boot.chiptype"` },
          { key: 'ram', cmd: `hdc -s ${body.clientIp}:8710 -t ${sn} shell "param get ohos.boot.vendor.ddrsize | sed 's/ //g'"` },
          { key: 'rom', cmd: `hdc -s ${body.clientIp}:8710 -t ${sn} shell "df -k | grep -Ev 'Filesystem|external'"` },
          { key: 'storageDevice', cmd: `hdc -s ${body.clientIp}:8710 -t ${sn} shell "cat /proc/scsi/scsi | grep Model:"` },
          { key: 'batteryLevel', cmd: `hdc -s ${body.clientIp}:8710 -t ${sn} shell "cat /sys/class/power_supply/battery/capacity"` },
        ];

        for (const { key, cmd } of commands) {
          try {
            const { stdout } = await execAsync(cmd, { encoding: 'utf8', timeout: 5000 });
            const trimmed = stdout.trim();
            if (key === 'internalVersion') {
              if (trimmed && !trimmed.toLowerCase().includes('error') && trimmed !== '[empty]') {
                info[key] = trimmed.toLowerCase().includes('no such file') ? '非转测版本' : trimmed.split('\n')[0];
              }
            } else if (trimmed && !trimmed.toLowerCase().includes('error') && trimmed !== '[empty]' && !trimmed.toLowerCase().includes('no such file')) {
              if (key === 'ram') {
                const raw = trimmed.split('\n')[0].replace(/[Gg]$/, '');
                info[key] = /^\d+$/.test(raw) ? `${raw}G` : raw;
              } else if (key === 'cpu') {
                info[key] = trimmed.split('\n')[0];
              } else if (key === 'rom') {
                const lines = trimmed.split('\n').filter(l => l.trim());
                let maxKb = 0;
                for (const line of lines) {
                  const parts = line.split(/\s+/);
                  if (parts.length >= 2) {
                    const kb = parseInt(parts[1]);
                    if (!isNaN(kb) && kb > maxKb) maxKb = kb;
                  }
                }
                if (maxKb > 0) {
                  const gb = Math.round(maxKb / 1024 / 1024);
                  const normalizeRom = (g: number): string => {
                    if (g >= 80 && g <= 130) return '128G';
                    if (g > 130 && g <= 300) return '256G';
                    if (g > 300 && g <= 600) return '512G';
                    if (g >= 700 && g <= 1200) return '1T';
                    if (g >= 1500 && g <= 2000) return '2T';
                    return `${g}G`;
                  };
                  info[key] = normalizeRom(gb);
                } else {
                  info[key] = trimmed.split('\n')[0];
                }
              } else if (key === 'storageDevice') {
                const match = trimmed.match(/Model:\s*(\S+)/);
                info[key] = match ? match[1] : undefined;

              } else if (key === 'batteryLevel') {
                const val = parseInt(trimmed);
                info[key] = !isNaN(val) && val >= 0 && val <= 100 ? val : undefined;
              } else {
                info[key] = trimmed;
              }
            }
          } catch {
            // command failed, skip
          }
        }

        const safe = (v: any): string => {
          if (v === undefined || v === null) return '';
          if (typeof v === 'string' && DeviceSyncService.isAbnormalValue(v)) return '';
          if (typeof v === 'string') return v;
          return '';
        };

        const safeNum = (v: any): number => {
          if (typeof v === 'number' && !DeviceSyncService.isAbnormalValue(v)) return v;
          return 100;
        };

        await this.devicesService.upsertBySn(sn, {
          sn,
          deviceModel: safe(info.deviceModel) || 'Unknown',
          deviceName: safe(info.deviceName) || sn,
          executor: body.clientIp,
          assetCode: sn,
          cpu: safe(info.cpu),
          ram: safe(info.ram),
          rom: safe(info.rom),
          storageDevice: safe(info.storageDevice),
          ohosVersion: safe(info.ohosVersion),
          internalVersion: safe(info.internalVersion),
          batteryLevel: safeNum(info.batteryLevel),
          status: 'NORMAL',
        });
        results.push({ sn, updated: true, info });
      } catch (err) {
        this.logger.warn(`[checkDevicesInfo] 设备 ${sn} 检查失败: ${err.message}`);
        results.push({ sn, updated: false });
      }
    }

    this.logger.log(`[checkDevicesInfo] 完成, 更新=${results.filter(r => r.updated).length}/${results.length}`);
    return { success: true, results };
  }

  @Get('devices/:device_id/status')
  async getDeviceStatus(@Param('device_id') deviceId: string) {
    const device = await this.deviceService.getDeviceById(deviceId);

    if (!device) {
      return {
        success: false,
        message: '设备不存在',
      };
    }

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

  @Post('run/stress')
  async runStressTask(@Body() taskData: any) {
    this.logger.log(`[runStressTask] ========== 收到一致性压测任务请求 ==========`);
    this.logger.log(`[runStressTask] 原始 taskData: ${JSON.stringify(taskData, null, 2)}`);
    taskData.testType = 'KERNEL_STABILITY';
    this.logger.log(`[runStressTask] 设置 testType 后: ${JSON.stringify(taskData, null, 2)}`);
    const result = await this.customTaskSenderService.submitCustomTask(taskData);
    this.logger.log(`[runStressTask] 任务提交结果: ${JSON.stringify(result, null, 2)}`);
    return result;
  }

  @Post('stress/:task_id/stop')
  async stopStressTask(@Param('task_id') taskId: number) {
    return this.customTaskSenderService.stopStressTask(taskId);
  }

  @Get('stress/:task_id/log')
  async getStressLog(@Param('task_id') taskId: number) {
    return this.customTaskSenderService.getStressLog(taskId);
  }

  @Get('stress/:task_id/status')
  async getStressStatus(@Param('task_id') taskId: number) {
    return this.customTaskSenderService.getStressStatus(taskId);
  }

  @Get('tasks/:task_id/log')
  @Get('tasks/:task_id/log/')
  async getTaskLog(@Param('task_id') taskId: number) {
    return this.customTaskSenderService.getTaskLog(taskId);
  }

  @Get('tasks/:task_id/log/poll')
  @Get('tasks/:task_id/log/poll/')
  async pollTaskLog(@Param('task_id') taskId: number, @Query('timeout') timeout?: number) {
    return this.customTaskSenderService.pollTaskLog(taskId, timeout);
  }

  @Put('tasks/:task_id/progress')
  @Put('tasks/:task_id/progress/')
  async updateTaskProgress(@Param('task_id') taskId: number, @Body() data: { progress: number, currentTest: string }) {
    return this.customTaskSenderService.updateTaskProgress(taskId, data.progress, data.currentTest);
  }

  @Post('tasks/:task_id/cida/log/process')
  @Post('tasks/:task_id/cida/log/process/')
  async processCidaLog(@Param('task_id') taskId: number) {
    return this.customTaskSenderService.processCidaLog(taskId);
  }

  @Get('tasks/:task_id/statistics')
  @Get('tasks/:task_id/statistics/')
  async getConsistStatistics(@Param('task_id') taskId: number) {
    this.logger.log(`Getting consist statistics for task: ${taskId}`);
    const statistics = await this.statisticsService.getConsistStatistics(taskId);
    if (!statistics) {
      return {
        success: false,
        message: '无法获取统计信息，请检查任务是否存在或是否为内核压测测试类型',
      };
    }
    return {
      success: true,
      data: statistics,
    };
  }

  @Delete('tasks/:task_id/statistics/cache')
  @Delete('tasks/:task_id/statistics/cache/')
  async clearStatisticsCache(@Param('id') id: number) {
    await this.statisticsService.clearStatisticsCache(id);
    return {
      success: true,
      message: '缓存已清除',
    };
  }
}
