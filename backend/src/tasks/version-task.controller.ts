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
} from '@nestjs/common';
import { VersionTaskService } from './version-task.service';
import {
  VersionType,
  TaskStatusEnum,
} from '../../generated/prisma';
import { VersionTestResult } from './version-task.service';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { mapDbStatusToServiceStatus } from '../dispatcher/status-mapper';

@Controller('version-tasks')
@UseGuards(JwtAuthGuard)
export class VersionTaskController {
  constructor(private readonly versionTaskService: VersionTaskService) {}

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

  // 获取版本任务列表
  @Get()
  async findAll(@Query() query: any) {
    const page = parseInt(query.page) || 1;
    const pageSize = parseInt(query.pageSize) || 10;
    const skip = (page - 1) * pageSize;

    const where: any = {};

    if (query.versionType) {
      where.versionType = query.versionType;
    }

    if (query.status) {
      if (query.status === 'FAILED') {
        where.status = { in: ['FAILED', 'ERROR'] };
      } else {
        where.status = query.status;
      }
    }

    if (query.startDate || query.endDate) {
      where.scheduleDate = {};
      if (query.startDate) {
        where.scheduleDate.gte = new Date(query.startDate);
      }
      if (query.endDate) {
        where.scheduleDate.lte = new Date(query.endDate);
      }
    }

    if (query.search) {
      where.OR = [
        { versionAlias: { contains: query.search } },
        { taskId: { contains: query.search } },
      ];
    }

    const orderBy: any = { createdAt: query.orderBy === 'asc' ? 'asc' : 'desc' };

    const result = await this.versionTaskService.findAll({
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

  // 获取日历视图
  @Get('calendar')
  async getCalendarView(@Query() query: any) {
    const year = parseInt(query.year) || new Date().getFullYear();
    const month = parseInt(query.month) || new Date().getMonth();
    const versionType = query.versionType as VersionType | undefined;

    return this.versionTaskService.getCalendarView({ year, month, versionType });
  }

  // 获取统计信息
  @Get('statistics/summary')
  async getStatistics(@Query('versionType') versionType?: VersionType) {
    return this.versionTaskService.getStatistics(versionType);
  }

  // 获取测试策略
  @Get('strategies/:versionType')
  async getTestStrategy(@Param('versionType') versionType: VersionType) {
    return this.versionTaskService.getTestStrategy(versionType);
  }

  // 获取所有版本类型
  @Get('version-types/all')
  async getAllVersionTypes() {
    return this.versionTaskService.getAllVersionTypes();
  }

  // 获取单版本任务详情
  @Get(':taskId')
  async findOne(@Param('taskId') taskId: string) {
    const task = await this.versionTaskService.findOne(taskId);
    if (!task) {
      return { error: 'Task not found', statusCode: HttpStatus.NOT_FOUND };
    }
    return this.transformTask(task);
  }

  // 创建版本任务
  @Post()
  async create(@Body() createDto: {
    versionAlias: string;
    versionType: VersionType;
    scheduleDate: string;
    createdBy?: string;
  }) {
    return this.versionTaskService.create({
      versionAlias: createDto.versionAlias,
      versionType: createDto.versionType,
      scheduleDate: new Date(createDto.scheduleDate),
      createdBy: createDto.createdBy || 'system@example.com',
    });
  }

  // 更新版本任务状态
  @Patch(':taskId/status')
  async updateStatus(
    @Param('taskId') taskId: string,
    @Body('status') status: TaskStatusEnum,
  ) {
    return this.versionTaskService.updateStatus(taskId, status);
  }

  // 更新测试结果
  @Patch(':taskId/test-results')
  async updateTestResults(
    @Param('taskId') taskId: string,
    @Body('testResults') testResults: Record<string, VersionTestResult>,
  ) {
    return this.versionTaskService.updateTestResults(taskId, testResults);
  }

  // 删除版本任务
  @Delete(':taskId')
  @HttpCode(HttpStatus.NO_CONTENT)
  async delete(@Param('taskId') taskId: string) {
    await this.versionTaskService.delete(taskId);
  }
}
