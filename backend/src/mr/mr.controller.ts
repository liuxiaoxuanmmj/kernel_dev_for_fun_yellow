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
import { MRService } from './mr.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('mr')
@UseGuards(JwtAuthGuard)
export class MRController {
  constructor(private readonly mrService: MRService) {}

  @Post()
  create(
    @Body()
    createMRDto: {
      ar_or_dts_Numbers: string[];
      projectId: string;
      description: string;
      mrUrl: string;
      mrType: string[];
      selfTestResult: string;
      problemType: string;
      impactFactors: string[];
      createdBy: string;
      plannedReviewDate?: string;
      reviewType: string;
    },
  ) {
    return this.mrService.create({
      ...createMRDto,
      projectId: BigInt(createMRDto.projectId),
      plannedReviewDate: createMRDto.plannedReviewDate
        ? new Date(createMRDto.plannedReviewDate)
        : undefined,
    });
  }

  @Get()
  findAll(
    @Query('createdBy') createdBy?: string,
    @Query('projectId') projectId?: string,
    @Query('reviewStatus') reviewStatus?: string,
    @Query('mrType') mrType?: string,
  ) {
    return this.mrService.findAll({
      createdBy,
      projectId: projectId ? BigInt(projectId) : undefined,
      reviewStatus,
      mrType,
    });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.mrService.findOne(BigInt(id));
  }

  @Get('project/:projectId')
  getMRsByProject(@Param('projectId') projectId: string) {
    return this.mrService.getMRsByProject(BigInt(projectId));
  }

  @Get('user/:userId')
  getMRsByUser(@Param('userId') userId: string) {
    return this.mrService.getMRsByUser(userId);
  }

  @Get('status/:status')
  getMRsByStatus(@Param('status') status: string) {
    return this.mrService.getMRsByStatus(status);
  }

  @Put(':id')
  update(
    @Param('id') id: string,
    @Body()
    updateMRDto: {
      ar_or_dts_Numbers?: string[];
      projectId?: string;
      description?: string;
      mrUrl?: string;
      mrType?: string[];
      selfTestResult?: string;
      problemType?: string;
      impactFactors?: string[];
      plannedReviewDate?: string;
      reviewStatus?: string;
      reviewType?: string;
    },
  ) {
    return this.mrService.update(BigInt(id), {
      ...updateMRDto,
      projectId: updateMRDto.projectId
        ? BigInt(updateMRDto.projectId)
        : undefined,
      plannedReviewDate: updateMRDto.plannedReviewDate
        ? new Date(updateMRDto.plannedReviewDate)
        : undefined,
    });
  }

  @Put(':id/status')
  updateReviewStatus(
    @Param('id') id: string,
    @Body() body: { status: string },
  ) {
    return this.mrService.updateReviewStatus(BigInt(id), body.status);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.mrService.remove(BigInt(id));
  }
}
