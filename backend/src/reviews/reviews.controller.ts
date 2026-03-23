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

  @Get()
  findAll(
    @Query('mrRecordId') mrRecordId?: string,
    @Query('branchType') branchType?: string,
    @Query('reviewerId') reviewerId?: string,
    @Query('status') status?: string,
    @Query('mrType') mrType?: string,
    @Query('problemType') problemType?: string,
    @Query('impactFactor') impactFactor?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.reviewsService.findAll({
      mrRecordId: mrRecordId ? BigInt(mrRecordId) : undefined,
      branchType,
      reviewerId,
      status,
      mrType,
      problemType,
      impactFactor,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      page: page ? parseInt(page, 10) : undefined,
      pageSize: pageSize ? parseInt(pageSize, 10) : undefined,
    });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.reviewsService.findOne(BigInt(id));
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

  @Put(':id/submit')
  submitReview(
    @Param('id') id: string,
    @Body() body: { status: string; content?: string },
    @Request() req,
  ) {
    return this.reviewsService.submitReview(BigInt(id), body, req.user.userId);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.reviewsService.remove(BigInt(id));
  }

  // ========== 商分评审相关接口 ==========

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
