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
import { ReviewsService } from './reviews.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { Public } from '../auth/decorators/public.decorator.js';
import { ReviewConclusionDto } from './dto/review-conclusion.dto.js';

@Controller('reviews')
@UseGuards(JwtAuthGuard)
export class ReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Post()
  create(
    @Body()
    createReviewDto: {
      mrRecordId: string;
      branchId: string;
      branchType: string;
      reviewerIds?: string[];
      status?: string;
      reviewTime?: string;
      content?: string;
    },
  ) {
    return this.reviewsService.create({
      ...createReviewDto,
      mrRecordId: BigInt(createReviewDto.mrRecordId),
      branchId: BigInt(createReviewDto.branchId),
      reviewTime: createReviewDto.reviewTime
        ? new Date(createReviewDto.reviewTime)
        : undefined,
    });
  }

  // ========== 主干评审专用接口（必须放在 @Get(':id') 之前，避免被当作 ID 解析） ==========

  /**
   * 获取主干评审列表（mainbranch-reviews 页面专用）
   * 按 MR 维度聚合，每个 MR 只返回 HIONE_MAIN 分支下最新的一条 ReviewRecord
   * 
   * [2026-04-08] 移除项目筛选功能：删除 projectIds 参数
   */
  @Get('main-branch')
  findMainBranchReviews(
    @Query('mrRecordId') mrRecordId?: string,
    @Query('mrRecordIds') mrRecordIds?: string,
    @Query('status') status?: string,
    @Query('mrType') mrType?: string,
    @Query('impactFactors') impactFactors?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    // [2026-04-08] 移除项目筛选功能：删除 projectIds 参数
    @Query('mrTypes') mrTypes?: string,
    @Query('reviewStatuses') reviewStatuses?: string,
    @Query('createdByIds') createdByIds?: string,
    @Query('branchIds') branchIds?: string,
    @Query('reviewerIds') reviewerIds?: string,
    @Query('reviewTimeStart') reviewTimeStart?: string,
    @Query('reviewTimeEnd') reviewTimeEnd?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    // 新增：排序字段和排序方向
    @Query('sortField') sortField?: string,
    @Query('sortOrder') sortOrder?: string,
  ) {
    return this.reviewsService.findMainBranchReviews({
      mrRecordId: mrRecordId ? BigInt(mrRecordId) : undefined,
      mrRecordIds: mrRecordIds ? mrRecordIds.split(',').map((id) => BigInt(id.trim())) : undefined,
      // 修复：将逗号分隔的状态字符串拆分为数组，支持多选过滤
      status: status ? status.split(',') : undefined,
      mrType,
      impactFactors: impactFactors ? impactFactors.split(',') : undefined,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      // [2026-04-08] 移除项目筛选功能：删除 projectIds 参数
      mrTypes: mrTypes ? mrTypes.split(',') : undefined,
      reviewStatuses: reviewStatuses ? reviewStatuses.split(',') : undefined,
      createdByIds: createdByIds ? createdByIds.split(',') : undefined,
      branchIds: branchIds ? branchIds.split(',').map((id) => Number(id.trim())) : undefined,
      reviewerIds: reviewerIds ? reviewerIds.split(',') : undefined,
      reviewTimeStart: reviewTimeStart ? new Date(reviewTimeStart) : undefined,
      reviewTimeEnd: reviewTimeEnd ? new Date(reviewTimeEnd) : undefined,
      page: page ? parseInt(page, 10) : undefined,
      pageSize: pageSize ? parseInt(pageSize, 10) : undefined,
      // 新增：传递排序参数
      sortField,
      sortOrder,
    });
  }

  /**
   * 导出主干评审列表（mainbranch-reviews 页面专用）
   * 按 MR 维度聚合，返回每个 MR 在 HIONE_MAIN 分支下最新的评审记录
   * 后端只负责查询并返回完整 JSON 数组，由前端组装 Excel，避免阻塞服务
   *
   * [2026-04-15] 新增导出接口
   */
  @Get('main-branch/export')
  exportMainBranchReviews(
    @Query('mrRecordId') mrRecordId?: string,
    @Query('mrRecordIds') mrRecordIds?: string,
    @Query('status') status?: string,
    @Query('mrType') mrType?: string,
    @Query('impactFactors') impactFactors?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('mrTypes') mrTypes?: string,
    @Query('reviewStatuses') reviewStatuses?: string,
    @Query('createdByIds') createdByIds?: string,
    @Query('branchIds') branchIds?: string,
    @Query('reviewerIds') reviewerIds?: string,
    @Query('reviewTimeStart') reviewTimeStart?: string,
    @Query('reviewTimeEnd') reviewTimeEnd?: string,
    @Query('sortField') sortField?: string,
    @Query('sortOrder') sortOrder?: string,
  ) {
    return this.reviewsService.exportMainBranchReviews({
      mrRecordId: mrRecordId ? BigInt(mrRecordId) : undefined,
      mrRecordIds: mrRecordIds ? mrRecordIds.split(',').map((id) => BigInt(id.trim())) : undefined,
      status: status ? status.split(',') : undefined,
      mrType,
      impactFactors: impactFactors ? impactFactors.split(',') : undefined,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      mrTypes: mrTypes ? mrTypes.split(',') : undefined,
      reviewStatuses: reviewStatuses ? reviewStatuses.split(',') : undefined,
      createdByIds: createdByIds ? createdByIds.split(',') : undefined,
      branchIds: branchIds ? branchIds.split(',').map((id) => Number(id.trim())) : undefined,
      reviewerIds: reviewerIds ? reviewerIds.split(',') : undefined,
      reviewTimeStart: reviewTimeStart ? new Date(reviewTimeStart) : undefined,
      reviewTimeEnd: reviewTimeEnd ? new Date(reviewTimeEnd) : undefined,
      sortField,
      sortOrder,
    });
  }

  /**
   * 获取指定 MR 在 HIONE_MAIN 分支下的历史评审记录
   * 默认返回除最新记录外的所有历史记录
   * 传入 includeLatest=true 时返回所有主干评审记录（包含最新）
   */
  @Get('main-branch/history/:mrRecordId')
  getMainBranchReviewHistory(
    @Param('mrRecordId') mrRecordId: string,
    @Query('includeLatest') includeLatest?: string,
  ) {
    return this.reviewsService.getMainBranchReviewHistory(
      BigInt(mrRecordId),
      includeLatest === 'true',
    );
  }

  /**
   * 获取当前处于有效期内的"仅带小白鼠"主干评审的 change_id 列表
   *
   * 供外部系统调用，无需认证。
   * 返回仍在带入有效期内的 MR 的 change_id 字符串数组。
   *
   * 有效期计算与页面 reviewTime 筛选逻辑保持一致：
   * reviewTime::date + (mouseDays - 1) >= 当前日期
   */
  @Public()
  @Get('main-branch/active-mouse-only')
  findActiveMouseOnlyChangeIds() {
    return this.reviewsService.findActiveMouseOnlyChangeIds();
  }

  @Get('mr/:mrRecordId')
  getReviewsByMR(@Param('mrRecordId') mrRecordId: string) {
    return this.reviewsService.getReviewsByMR(BigInt(mrRecordId));
  }

  @Get('branch-type/:branchType')
  getReviewsByBranchType(@Param('branchType') branchType: string) {
    return this.reviewsService.getReviewsByBranchType(branchType);
  }

  @Get('reviewer/:reviewerId')
  getReviewsByReviewer(@Param('reviewerId') reviewerId: string) {
    return this.reviewsService.getReviewsByReviewer(reviewerId);
  }

  @Get('status/:status')
  getReviewsByStatus(@Param('status') status: string) {
    return this.reviewsService.getReviewsByStatus(status);
  }

  // ========== 商分评审专用接口（必须放在 @Get(':id') 之前，避免被当作 ID 解析） ==========

  /**
   * 获取商分评审列表（commercial-reviews 页面专用）
   * 按 (MR, 分支) 维度聚合，每个 (MR, 分支) 组合只返回最新的一条 ReviewRecord
   * 
   * [2026-04-08] 移除项目筛选功能：删除 projectIds 参数
   */
  @Get('commercial-reviews')
  findCommercialReviews(
    @Query('mrRecordId') mrRecordId?: string,
    @Query('mrRecordIds') mrRecordIds?: string,
    @Query('status') status?: string,
    @Query('mrType') mrType?: string,
    @Query('impactFactors') impactFactors?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    // [2026-04-08] 移除项目筛选功能：删除 projectIds 参数
    @Query('mrTypes') mrTypes?: string,
    @Query('reviewStatuses') reviewStatuses?: string,
    @Query('createdByIds') createdByIds?: string,
    @Query('branchIds') branchIds?: string,
    @Query('reviewerIds') reviewerIds?: string,
    @Query('reviewTimeStart') reviewTimeStart?: string,
    @Query('reviewTimeEnd') reviewTimeEnd?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('sortField') sortField?: string,
    @Query('sortOrder') sortOrder?: string,
  ) {
    return this.reviewsService.findCommercialReviews({
      mrRecordId: mrRecordId ? BigInt(mrRecordId) : undefined,
      mrRecordIds: mrRecordIds ? mrRecordIds.split(',').map((id) => BigInt(id.trim())) : undefined,
      status: status ? status.split(',') : undefined,
      mrType,
      impactFactors: impactFactors ? impactFactors.split(',') : undefined,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      // [2026-04-08] 移除项目筛选功能：删除 projectIds 参数
      mrTypes: mrTypes ? mrTypes.split(',') : undefined,
      reviewStatuses: reviewStatuses ? reviewStatuses.split(',') : undefined,
      createdByIds: createdByIds ? createdByIds.split(',') : undefined,
      branchIds: branchIds ? branchIds.split(',').map((id) => Number(id.trim())) : undefined,
      reviewerIds: reviewerIds ? reviewerIds.split(',') : undefined,
      reviewTimeStart: reviewTimeStart ? new Date(reviewTimeStart) : undefined,
      reviewTimeEnd: reviewTimeEnd ? new Date(reviewTimeEnd) : undefined,
      page: page ? parseInt(page, 10) : undefined,
      pageSize: pageSize ? parseInt(pageSize, 10) : undefined,
      sortField,
      sortOrder,
    });
  }

  /**
   * 获取指定 MR + 分支的商分评审历史记录
   * 返回除最新记录外的所有历史记录，按创建时间倒序排列
   */
  @Get('commercial-reviews/history')
  getCommercialReviewHistory(
    @Query('mrRecordId') mrRecordId: string,
    @Query('branchId') branchId: string,
  ) {
    return this.reviewsService.getCommercialReviewHistory(
      BigInt(mrRecordId),
      BigInt(branchId),
    );
  }

  /**
   * 导出商分评审列表（commercial-reviews 页面专用）
   * 按 (MR, 分支) 维度聚合，返回每个组合下最新的评审记录
   * 后端只负责查询并返回完整 JSON 数组，由前端组装 Excel，避免阻塞服务
   *
   * [2026-05-15] 新增导出接口
   */
  @Get('commercial-reviews/export')
  exportCommercialReviews(
    @Query('mrRecordId') mrRecordId?: string,
    @Query('mrRecordIds') mrRecordIds?: string,
    @Query('status') status?: string,
    @Query('mrType') mrType?: string,
    @Query('impactFactors') impactFactors?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('mrTypes') mrTypes?: string,
    @Query('reviewStatuses') reviewStatuses?: string,
    @Query('createdByIds') createdByIds?: string,
    @Query('branchIds') branchIds?: string,
    @Query('reviewerIds') reviewerIds?: string,
    @Query('reviewTimeStart') reviewTimeStart?: string,
    @Query('reviewTimeEnd') reviewTimeEnd?: string,
    @Query('sortField') sortField?: string,
    @Query('sortOrder') sortOrder?: string,
  ) {
    return this.reviewsService.exportCommercialReviews({
      mrRecordId: mrRecordId ? BigInt(mrRecordId) : undefined,
      mrRecordIds: mrRecordIds ? mrRecordIds.split(',').map((id) => BigInt(id.trim())) : undefined,
      status: status ? status.split(',') : undefined,
      mrType,
      impactFactors: impactFactors ? impactFactors.split(',') : undefined,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      mrTypes: mrTypes ? mrTypes.split(',') : undefined,
      reviewStatuses: reviewStatuses ? reviewStatuses.split(',') : undefined,
      createdByIds: createdByIds ? createdByIds.split(',') : undefined,
      branchIds: branchIds ? branchIds.split(',').map((id) => Number(id.trim())) : undefined,
      reviewerIds: reviewerIds ? reviewerIds.split(',') : undefined,
      reviewTimeStart: reviewTimeStart ? new Date(reviewTimeStart) : undefined,
      reviewTimeEnd: reviewTimeEnd ? new Date(reviewTimeEnd) : undefined,
      sortField,
      sortOrder,
    });
  }

  // ========== 参数路由（必须放在最后，避免覆盖具体路由） ==========

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.reviewsService.findOne(BigInt(id));
  }

  @Put(':id')
  update(
    @Param('id') id: string,
    @Body()
    updateReviewDto: {
      mrRecordId?: string;
      branchType?: string;
      reviewerIds?: string[];
      status?: string;
      reviewTime?: string;
      content?: string;
    },
  ) {
    return this.reviewsService.update(BigInt(id), {
      ...updateReviewDto,
      mrRecordId: updateReviewDto.mrRecordId
        ? BigInt(updateReviewDto.mrRecordId)
        : undefined,
      reviewTime: updateReviewDto.reviewTime
        ? new Date(updateReviewDto.reviewTime)
        : undefined,
    });
  }

  @Put(':id/status')
  updateStatus(@Param('id') id: string, @Body() body: { status: string }) {
    return this.reviewsService.updateStatus(BigInt(id), body.status);
  }

  @Put(':id/reviewers')
  assignReviewers(
    @Param('id') id: string,
    @Body() body: { reviewerIds: string[] },
  ) {
    return this.reviewsService.assignReviewers(BigInt(id), body.reviewerIds);
  }

  @Post(':id/reviewers')
  addReviewer(
    @Param('id') id: string,
    @Body() body: { reviewerId: string },
  ) {
    return this.reviewsService.addReviewer(BigInt(id), body.reviewerId);
  }

  @Delete(':id/reviewers/:reviewerId')
  removeReviewer(
    @Param('id') id: string,
    @Param('reviewerId') reviewerId: string,
  ) {
    return this.reviewsService.removeReviewer(BigInt(id), reviewerId);
  }

  /**
   * [2026-04-17] 首次评审：针对待评审（PENDING）记录提交评审结论
   * 前端根据按钮类型调用，后端刚性校验记录状态必须是 PENDING
   */
  @Put(':id/review')
  review(
    @Param('id') id: string,
    @Body() body: ReviewConclusionDto,
    @Request() req,
  ) {
    return this.reviewsService.review(BigInt(id), body, req.user.userId);
  }

  /**
   * [2026-04-17] 修改结论：针对已评审（非 PENDING）记录修改评审结论
   * 前端根据按钮类型调用，后端刚性校验记录状态必须不是 PENDING
   */
  @Put(':id/modify-conclusion')
  modifyConclusion(
    @Param('id') id: string,
    @Body() body: ReviewConclusionDto,
    @Request() req,
  ) {
    return this.reviewsService.modifyConclusion(BigInt(id), body, req.user.userId);
  }

  /**
   * 撤回评审
   * 将评审记录状态重置为 PENDING，并清空评审时间和评审意见
   * 同时同步更新关联 MR 记录的 reviewStatus 为 PENDING
   */
  @Put(':id/withdraw')
  withdrawReview(@Param('id') id: string, @Request() req) {
    return this.reviewsService.withdrawReview(BigInt(id), req.user.userId);
  }

  /**
   * [2026-04-20] 转他人评审
   * 将当前评审人的评审权转移给另一个用户
   * 旧记录更新为转移标记，新建一条待评审记录给新评审人
   */
  @Put(':id/transfer')
  transferReview(
    @Param('id') id: string,
    @Body() body: { newReviewerId: string },
    @Request() req,
  ) {
    return this.reviewsService.transferReview(
      BigInt(id),
      body.newReviewerId,
      req.user.userId,
    );
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.reviewsService.remove(BigInt(id));
  }

  // ========== 商分评审相关接口（除了上面已定义的 commercial-reviews） ==========

  /**
   * 获取MR的所有商分评审
   * 只返回MR.reviewStatus = 'COMMERCIAL_PENDING'的评审
   */
  @Get('commercial/mr/:mrRecordId')
  getCommercialReviewsByMR(@Param('mrRecordId') mrRecordId: string) {
    return this.reviewsService.getCommercialReviewsByMR(BigInt(mrRecordId));
  }

  /**
   * 手动创建商分评审
   */
  @Post('commercial')
  createCommercialReview(
    @Body()
    body: {
      mrRecordId: string;
      reviewerIds: string[];
    },
  ) {
    return this.reviewsService.createCommercialReview({
      mrRecordId: BigInt(body.mrRecordId),
      reviewerIds: body.reviewerIds,
    });
  }
}
