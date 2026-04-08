import {
  Controller,
  Get,
  Post,
  Put,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { ApprovalsService } from './approvals.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import type { Role } from '../../generated/prisma/index.js';

/**
 * 审批管理控制器
 * 
 * 处理商分评审通过后的多级审批流程：
 * - 查询审批记录列表
 * - 查询单个审批记录详情
 * - 执行审批操作（批准/拒绝）
 * 
 * 权限要求：
 * - 首席架构师（CHIEF_ARCHITECT）可以审批所有记录
 * - 分支Owner（pmOwners）只能审批对应分支的记录
 */
@Controller('approvals')
@UseGuards(JwtAuthGuard)
export class ApprovalsController {
  constructor(private readonly approvalsService: ApprovalsService) {}

  /**
   * 查询所有审批记录（支持分页）
   * 
   * 返回数据包含：
   * - MR信息（描述、创建人）
   * - 商分评审信息（评审人、评审意见、分支）
   * - 架构师审批信息
   * - Owner审批信息
   * - 当前用户的审批权限
   * 
   * @param page - 页码（从1开始）
   * @param pageSize - 每页条数
   * @returns 审批记录列表和总数
   */
  /**
   * 查询审批记录列表（支持分页和多条件筛选）
   * 
   * [2026-04-08] 移除项目筛选功能：删除 projectIds 参数
   * 
   * 【新增】支持以下筛选参数：
   * - status: 审批状态（多选，逗号分隔）
   * - mrRecordIds: MR记录ID（多选，逗号分隔）
   * - createdByIds: 创建人ID（多选，逗号分隔）
   * - branchIds: 分支ID（多选，逗号分隔）
   * - reviewerIds: 商分评审人ID（多选，逗号分隔）
   * - architectIds: 首席架构师ID（多选，逗号分隔）
   * - ownerIds: 分支Owner ID（多选，逗号分隔，自动转小写）
   * - startDate/endDate: 创建时间范围（YYYY-MM-DD格式）
   */
  @Get()
  async findAll(
    @Request() req,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    // 【新增】表头筛选参数 - 支持多条件组合筛选
    @Query('status') status?: string,
    @Query('mrRecordIds') mrRecordIds?: string,
    // [2026-04-08] 移除项目筛选功能：删除 projectIds 参数
    @Query('createdByIds') createdByIds?: string,
    @Query('branchIds') branchIds?: string,
    @Query('reviewerIds') reviewerIds?: string,
    @Query('architectIds') architectIds?: string,   // 首席架构师筛选
    @Query('ownerIds') ownerIds?: string,           // 分支Owner筛选
    @Query('startDate') startDate?: string,         // 创建时间开始日期
    @Query('endDate') endDate?: string,             // 创建时间结束日期
    // 【新增】排序参数
    @Query('sortField') sortField?: string,         // 排序字段
    @Query('sortOrder') sortOrder?: string,         // 排序方向 (asc/desc)
  ) {
    const pageNum = page ? parseInt(page, 10) : 1;
    const size = pageSize ? parseInt(pageSize, 10) : 10;

    /**
     * 【新增】构建筛选条件对象
     * [2026-04-08] 移除项目筛选功能：删除 projectIds 字段
     * 将逗号分隔的字符串转换为数组，便于服务层处理
     */
    const filters = {
      status: status ? status.split(',') : undefined,
      mrRecordIds: mrRecordIds ? mrRecordIds.split(',') : undefined,
      // [2026-04-08] 移除项目筛选功能：删除 projectIds 字段
      createdByIds: createdByIds ? createdByIds.split(',') : undefined,
      branchIds: branchIds ? branchIds.split(',') : undefined,
      reviewerIds: reviewerIds ? reviewerIds.split(',') : undefined,
      architectIds: architectIds ? architectIds.split(',') : undefined,
      ownerIds: ownerIds ? ownerIds.split(',').map(id => id.toLowerCase()) : undefined,
      startDate,
      endDate,
    };
    
    const { list, total } = await this.approvalsService.findAllWithDetails(pageNum, size, filters, {
      sortField,
      sortOrder,
    });
    
    // 为每条记录添加当前用户的权限信息
    const userId = req.user.email;
    const userRole = req.user.role as Role;
    
    const approvalsWithPermission = list.map((approval) => ({
      ...approval,
      canCurrentUserReview: this.approvalsService.getUserPermissions(
        {
          architectApproverId: approval.architectApproverId,
          ownerApproverId: approval.ownerApproverId,
          branchOwnerIds: approval.branchOwnerIds,
          status: approval.status,
        },
        userId,
        userRole
      ),
    }));
    
    return {
      list: approvalsWithPermission,
      total,
      page: pageNum,
      pageSize: size,
    };
  }

  /**
   * 根据ID查询单个审批记录
   * 
   * @param id - 审批记录ID
   * @returns 审批记录详情
   */
  @Get(':id')
  async findOne(@Param('id') id: string, @Request() req) {
    const approval = await this.approvalsService.findOneWithDetails(BigInt(id));
    
    // 添加当前用户的权限信息
    const userId = req.user.email;
    const userRole = req.user.role as Role;
    
    return {
      ...approval,
      canCurrentUserReview: this.approvalsService.getUserPermissions(
        {
          architectApproverId: approval.architectApproverId,
          ownerApproverId: approval.ownerApproverId,
          branchOwnerIds: approval.branchOwnerIds,
          status: approval.status,
        },
        userId,
        userRole
      ),
    };
  }

  /**
   * 获取指定 ReviewRecord 的历史审批记录
   * 用于前端展开显示同一商分评审记录的多条审批历史
   * 
   * @param reviewRecordId - 商分评审记录ID
   * @returns 该评审记录关联的所有审批记录（按时间倒序）
   */
  @Get('history/:reviewRecordId')
  async findHistory(@Param('reviewRecordId') reviewRecordId: string, @Request() req) {
    const history = await this.approvalsService.findHistoryByReviewRecordId(BigInt(reviewRecordId));
    
    // 为每条记录添加当前用户的权限信息
    const userId = req.user.email;
    const userRole = req.user.role as Role;
    
    return history.map((approval) => ({
      ...approval,
      canCurrentUserReview: this.approvalsService.getUserPermissions(
        {
          architectApproverId: approval.architectApproverId,
          ownerApproverId: approval.ownerApproverId,
          branchOwnerIds: approval.branchOwnerIds,
          status: approval.status,
        },
        userId,
        userRole
      ),
    }));
  }

  /**
   * 审批操作（批准或拒绝）
   * 
   * 权限检查：
   * - 首席架构师可以作为架构师审批
   * - 分支Owner可以作为Owner审批
   * 
   * 状态流转：
   * - 拒绝：立即变为 REJECTED
   * - 通过：单方通过保持 PENDING，双方都通过变为 APPROVED
   * 
   * @param id - 审批记录ID
   * @param body - { approve: boolean, comments?: string }
   * @param req - 请求对象，包含当前用户信息
   * @returns 更新后的审批记录
   */
  @Put(':id/review')
  async review(
    @Param('id') id: string,
    @Body() body: { approve: boolean; comments?: string },
    @Request() req
  ) {
    const userId = req.user.email;
    const userRole = req.user.role as Role;

    return this.approvalsService.review(BigInt(id), userId, userRole, body);
  }

  /**
   * 根据MR查询审批记录
   * 
   * @param mrRecordId - MR记录ID
   * @returns 审批记录列表
   */
  @Get('mr/:mrRecordId')
  async getApprovalsByMR(@Param('mrRecordId') mrRecordId: string) {
    return this.approvalsService.findAll({
      mrRecordId: BigInt(mrRecordId),
    });
  }

  /**
   * 根据状态查询审批记录
   * 
   * @param status - 审批状态（PENDING/APPOROVED/REJECTED）
   * @returns 审批记录列表
   */
  @Get('status/:status')
  async getApprovalsByStatus(@Param('status') status: string) {
    return this.approvalsService.findAll({
      status,
    });
  }

  /**
   * 删除审批记录
   * 
   * @param id - 审批记录ID
   * @returns 删除的审批记录
   */
  @Delete(':id')
  async remove(@Param('id') id: string) {
    return this.approvalsService.remove(BigInt(id));
  }
}
