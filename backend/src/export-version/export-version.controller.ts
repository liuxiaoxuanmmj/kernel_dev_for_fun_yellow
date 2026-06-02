/**
 * 准出版本控制器
 * 
 * 提供准出版本的CRUD接口
 * - POST /api/export-versions: 创建准出版本
 * - GET /api/export-versions: 查询准出版本列表（支持分页、筛选、排序）
 * - GET /api/export-versions/:id: 查询准出版本详情
 */
import {
  Controller,
  Get,
  Post,
  Put,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ExportVersionService } from './export-version.service.js';
import { CreateExportVersionDto } from './dto/create-export-version.dto.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('export-versions')
@UseGuards(JwtAuthGuard)
export class ExportVersionController {
  constructor(private readonly exportVersionService: ExportVersionService) {}

  /**
   * 创建准出版本
   * 
   * 根据分支类型自动判断是主干准出还是商分准出
   * - 主干准出：更新MR状态，有商分分支的创建商分评审记录
   * - 商分准出：更新MR状态，创建ApprovalRecord
   * 
   * @param createDto 创建参数
   * @param req 请求对象（获取当前用户信息）
   * @returns 创建的准出版本详情
   */
  @Post()
  create(@Body() createDto: CreateExportVersionDto, @Request() req: any) {
    const reviewerEmail = req.user?.userId;
    return this.exportVersionService.create(createDto, reviewerEmail);
  }

  /**
   * 查询准出版本列表
   * 
   * 支持分页、筛选、排序
   * 
   * @param branchTypes 分支类型筛选（多选，逗号分隔）
   * @param exportStatuses 准出状态筛选（多选，逗号分隔）
   * @param reviewedBy 评审人筛选
   * @param page 页码，默认1
   * @param pageSize 每页条数，默认10
   * @param sortField 排序字段，默认createdAt
   * @param sortOrder 排序方向，默认desc
   * @returns 准出版本列表（分页）
   */
  @Get()
  findAll(
    @Query('branchTypes') branchTypes?: string | string[],
    @Query('exportStatuses') exportStatuses?: string | string[],
    @Query('reviewedBy') reviewedBy?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('sortField') sortField?: string,
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
  ) {
    // 处理数组参数
    const parsedBranchTypes = branchTypes
      ? Array.isArray(branchTypes)
        ? branchTypes
        : branchTypes.split(',')
      : undefined;

    const parsedExportStatuses = exportStatuses
      ? Array.isArray(exportStatuses)
        ? exportStatuses
        : exportStatuses.split(',')
      : undefined;

    return this.exportVersionService.findAll({
      branchTypes: parsedBranchTypes,
      exportStatuses: parsedExportStatuses,
      reviewedBy,
      page: page ? parseInt(page, 10) : 1,
      pageSize: pageSize ? parseInt(pageSize, 10) : 10,
      sortField,
      sortOrder,
    });
  }

  /**
   * 查询准出版本详情
   * 
   * @param id 准出版本ID
   * @returns 准出版本详情（包含关联的MR记录）
   */
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.exportVersionService.findOne(BigInt(id));
  }

  /**
   * 更新准出版本
   * 
   * @param id 准出版本ID
   * @param updateDto 更新参数
   * @returns 更新后的准出版本
   */
  @Put(':id')
  update(
    @Param('id') id: string,
    @Body() updateDto: { remark?: string },
  ) {
    return this.exportVersionService.update(BigInt(id), updateDto);
  }

  /**
   * 获取准出版本的测试情况
   * 
   * @param id 准出版本ID
   * @returns 测试情况数据（按TestType分组）
   */
  @Get(':id/test-status')
  getTestStatus(@Param('id') id: string) {
    return this.exportVersionService.getTestStatus(id);
  }

  /**
   * 获取任务的测试结果数据
   * 
   * @param taskId 任务ID
   * @returns BaseTestResult数据列表
   */
  @Get('task/:taskId/test-results')
  getTaskTestResults(@Param('taskId') taskId: string) {
    return this.exportVersionService.getTaskTestResults(taskId);
  }
}
