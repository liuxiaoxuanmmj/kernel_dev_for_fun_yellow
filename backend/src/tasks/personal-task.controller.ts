import {
  Controller,
  Get,
  Post,
  Body,
  Patch,
  Param,
  Delete,
  Query,
  UseGuards,
  HttpCode,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { PersonalTaskService } from './personal-task.service';
import { LogReaderService } from './log-reader.service';
import {
  TaskStatusEnum,
  TaskSource,
} from '../../generated/prisma';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { mapDbStatusToServiceStatus } from '../dispatcher/status-mapper';

@Controller('personal-tasks')
@UseGuards(JwtAuthGuard)
export class PersonalTaskController {
  private readonly logger = new Logger(PersonalTaskController.name);

  constructor(
    private readonly personalTaskService: PersonalTaskService,
    private readonly logReaderService: LogReaderService,
  ) {}

  private transformTestServicesStatus(testServices: Record<string, any> | null | undefined): Record<string, any> | null {
    if (!testServices) return null;
    
    const transformed: Record<string, any> = {};
    for (const [key, value] of Object.entries(testServices)) {
      if (Array.isArray(value)) {
        transformed[key] = value.map((status: string) => mapDbStatusToServiceStatus(status));
      } else if (typeof value === 'object' && value !== null) {
        transformed[key] = {
          ...value,
          status: mapDbStatusToServiceStatus(value.status || 'NOT_EXECUTED'),
        };
      } else {
        transformed[key] = value;
      }
    }
    return transformed;
  }

  private transformTask(task: any): any {
    return {
      ...task,
      testServices: this.transformTestServicesStatus(task.testServices),
    };
  }

  // 获取个人任务列表
  @Get()
  async findAll(@Query() query: any) {
    const page = parseInt(query.page) || 1;
    const pageSize = parseInt(query.pageSize) || 10;
    const skip = (page - 1) * pageSize;

    const where: any = {};

    if (query.creatorId) {
      where.creatorId = query.creatorId;
    }

    if (query.status) {
      if (query.status === 'FAILED') {
        where.status = { in: ['FAILED', 'ERROR'] };
      } else {
        where.status = query.status;
      }
    }

    if (query.startDate || query.endDate) {
      where.createdAt = {};
      if (query.startDate) {
        where.createdAt.gte = new Date(query.startDate);
      }
      if (query.endDate) {
        where.createdAt.lte = new Date(query.endDate);
      }
    }

    if (query.search) {
      where.OR = [
        { taskName: { contains: query.search } },
        { taskId: { contains: query.search } },
        { creatorName: { contains: query.search } },
      ];
    }

    const orderBy: any = { createdAt: query.orderBy === 'asc' ? 'asc' : 'desc' };

    const result = await this.personalTaskService.findAll({
      skip,
      take: pageSize,
      where,
      orderBy,
    });

    return {
      tasks: result.tasks.map((task: any) => this.transformTask(task)),
      total: result.total,
      page,
      pageSize,
    };
  }

  // 获取统计信息
  @Get('statistics/summary')
  async getStatistics(@Query('creatorId') creatorId?: string) {
    return this.personalTaskService.getStatistics(creatorId);
  }

  // 读取指定日志文件
  @Get('logs/read')
  async readLogFile(
    @Query('path') logPath: string,
    @Query('lines') lines?: string,
    @Query('offset') offset?: string,
  ) {
    this.logger.log(`[readLogFile] 收到日志读取请求, path: ${logPath}, lines: ${lines}, offset: ${offset}`);

    if (!logPath) {
      this.logger.warn('[readLogFile] 缺少path参数');
      return { error: 'Log path is required', statusCode: HttpStatus.BAD_REQUEST };
    }

    const result = await this.logReaderService.tailLogFile(logPath, {
      lines: lines ? parseInt(lines) : 500,
    });

    this.logger.log(`[readLogFile] 读取结果: success=${result.success}, totalLines=${result.totalLines}, error=${result.error || 'none'}`);
    return result;
  }

  // 获取个人任务详情
  @Get(':taskId')
  async findOne(@Param('taskId') taskId: string) {
    this.logger.log(`[findOne] 查询任务详情, taskId: ${taskId}`);
    const task = await this.personalTaskService.findOne(taskId);
    if (!task) {
      this.logger.warn(`[findOne] 任务不存在, taskId: ${taskId}`);
      return { error: 'Task not found', statusCode: HttpStatus.NOT_FOUND };
    }
    this.logger.log(`[findOne] 任务返回数据, logLinks: ${JSON.stringify(task.logLinks)}`);
    this.logger.log(`[findOne] 任务返回数据, status: ${task.status}, testType: ${task.testType}`);
    return this.transformTask(task);
  }

  // 读取任务日志
  @Get(':taskId/logs')
  async readTaskLog(
    @Param('taskId') taskId: string,
    @Query('serviceName') serviceName: string,
    @Query('lines') lines?: string,
    @Query('offset') offset?: string,
  ) {
    const task = await this.personalTaskService.findOne(taskId);
    if (!task) {
      return { error: 'Task not found', statusCode: HttpStatus.NOT_FOUND };
    }

    const logLinks = task.logLinks;
    if (!logLinks) {
      return { error: 'No log links found', statusCode: HttpStatus.NOT_FOUND };
    }

    const logPath = serviceName ? logLinks[serviceName] : Object.values(logLinks)[0];
    if (!logPath) {
      return { error: `No log link found for service: ${serviceName}`, statusCode: HttpStatus.NOT_FOUND };
    }

    return this.logReaderService.tailLogFile(logPath, {
      lines: lines ? parseInt(lines) : 500,
    });
  }

  // 创建个人任务
  @Post()
  async create(@Body() createDto: {
    taskName: string;
    creatorId: string;
    creatorName?: string;
    taskSource?: TaskSource;
    testServices: Record<string, any>;
  }) {
    return this.personalTaskService.create(createDto);
  }

  // 更新个人任务状态
  @Patch(':taskId/status')
  async updateStatus(
    @Param('taskId') taskId: string,
    @Body('status') status: TaskStatusEnum,
  ) {
    return this.personalTaskService.updateStatus(taskId, status);
  }

  // 更新测试服务项状态
  @Patch(':taskId/test-services')
  async updateTestServices(
    @Param('taskId') taskId: string,
    @Body('testServices') testServices: Record<string, any>,
  ) {
    return this.personalTaskService.updateTestServices(taskId, testServices);
  }

  // 更新执行时长
  @Patch(':taskId/duration')
  async updateDuration(
    @Param('taskId') taskId: string,
    @Body('duration') duration: number,
  ) {
    return this.personalTaskService.updateDuration(taskId, duration);
  }

  // 更新日志和报告链接
  @Patch(':taskId/links')
  async updateLinks(
    @Param('taskId') taskId: string,
    @Body() body: {
      logLinks?: Record<string, string>;
      reportLinks?: Record<string, string>;
    },
  ) {
    return this.personalTaskService.updateLinks(
      taskId,
      body.logLinks,
      body.reportLinks,
    );
  }

  // 删除个人任务
  @Delete(':taskId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(@Param('taskId') taskId: string) {
    await this.personalTaskService.delete(taskId);
  }
}
