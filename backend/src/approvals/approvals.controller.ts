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
import { ApprovalsService } from './approvals.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('approvals')
@UseGuards(JwtAuthGuard)
export class ApprovalsController {
  constructor(private readonly approvalsService: ApprovalsService) {}

  @Post()
  create(
    @Body()
    createApprovalDto: {
      mrRecordId: string;
      reviewRecordId?: string;
      approverId: string;
      status?: string;
      comments?: string;
    },
  ) {
    return this.approvalsService.create({
      ...createApprovalDto,
      mrRecordId: BigInt(createApprovalDto.mrRecordId),
      reviewRecordId: createApprovalDto.reviewRecordId
        ? BigInt(createApprovalDto.reviewRecordId)
        : undefined,
    });
  }

  @Get()
  findAll(
    @Query('mrRecordId') mrRecordId?: string,
    @Query('reviewRecordId') reviewRecordId?: string,
    @Query('approverId') approverId?: string,
    @Query('status') status?: string,
  ) {
    return this.approvalsService.findAll({
      mrRecordId: mrRecordId ? BigInt(mrRecordId) : undefined,
      reviewRecordId: reviewRecordId ? BigInt(reviewRecordId) : undefined,
      approverId,
      status,
    });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.approvalsService.findOne(BigInt(id));
  }

  @Get('mr/:mrRecordId')
  getApprovalsByMR(@Param('mrRecordId') mrRecordId: string) {
    return this.approvalsService.getApprovalsByMR(BigInt(mrRecordId));
  }

  @Get('approver/:approverId')
  getApprovalsByReviewer(@Param('approverId') approverId: string) {
    return this.approvalsService.getApprovalsByReviewer(approverId);
  }

  @Get('status/:status')
  getApprovalsByStatus(@Param('status') status: string) {
    return this.approvalsService.getApprovalsByStatus(status);
  }

  @Put(':id')
  update(
    @Param('id') id: string,
    @Body()
    updateApprovalDto: {
      mrRecordId?: string;
      reviewRecordId?: string;
      approverId?: string;
      status?: string;
      comments?: string;
    },
  ) {
    return this.approvalsService.update(BigInt(id), {
      ...updateApprovalDto,
      mrRecordId: updateApprovalDto.mrRecordId
        ? BigInt(updateApprovalDto.mrRecordId)
        : undefined,
      reviewRecordId: updateApprovalDto.reviewRecordId
        ? BigInt(updateApprovalDto.reviewRecordId)
        : undefined,
    });
  }

  @Put(':id/status')
  updateStatus(@Param('id') id: string, @Body() body: { status: string }) {
    return this.approvalsService.updateStatus(BigInt(id), body.status);
  }

  @Put(':id/approve')
  approve(@Param('id') id: string, @Body() body: { comments?: string }) {
    return this.approvalsService.approve(BigInt(id), body.comments);
  }

  @Put(':id/reject')
  reject(@Param('id') id: string, @Body() body: { comments?: string }) {
    return this.approvalsService.reject(BigInt(id), body.comments);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.approvalsService.remove(BigInt(id));
  }
}
