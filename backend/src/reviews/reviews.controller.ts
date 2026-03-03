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
      branchId?: string;
      reviewerId?: string;
      status?: string;
      reviewTime?: string;
      content?: string;
    },
  ) {
    return this.reviewsService.create({
      ...createReviewDto,
      mrRecordId: BigInt(createReviewDto.mrRecordId),
      branchId: createReviewDto.branchId
        ? BigInt(createReviewDto.branchId)
        : undefined,
      reviewTime: createReviewDto.reviewTime
        ? new Date(createReviewDto.reviewTime)
        : undefined,
    });
  }

  @Get()
  findAll(
    @Query('mrRecordId') mrRecordId?: string,
    @Query('branchId') branchId?: string,
    @Query('reviewerId') reviewerId?: string,
    @Query('status') status?: string,
    @Query('mrType') mrType?: string,
    @Query('problemType') problemType?: string,
    @Query('impactFactor') impactFactor?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.reviewsService.findAll({
      mrRecordId: mrRecordId ? BigInt(mrRecordId) : undefined,
      branchId: branchId ? BigInt(branchId) : undefined,
      reviewerId,
      status,
      mrType,
      problemType,
      impactFactor,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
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

  @Get('branch/:branchId')
  getReviewsByBranch(@Param('branchId') branchId: string) {
    return this.reviewsService.getReviewsByBranch(BigInt(branchId));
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
      branchId?: string;
      reviewerId?: string;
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
      branchId: updateReviewDto.branchId
        ? BigInt(updateReviewDto.branchId)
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

  @Put(':id/reviewer')
  assignReviewer(
    @Param('id') id: string,
    @Body() body: { reviewerId: string },
  ) {
    return this.reviewsService.assignReviewer(BigInt(id), body.reviewerId);
  }

  @Put(':id/submit')
  submitReview(
    @Param('id') id: string,
    @Body() body: { status: string; content?: string },
  ) {
    return this.reviewsService.submitReview(BigInt(id), body);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.reviewsService.remove(BigInt(id));
  }
}
