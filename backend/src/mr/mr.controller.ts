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
      arOrDtsNumbers: string[];
      projectId: string;
      description: string;
      mrUrl: string;
      branchIds: string[];
      mrTypes: string[];
      selfTestResult: string;
      problemType?: string;
      impactFactors: string[];
      performanceImpact?: string;
      powerImpact?: string;
      securityImpact?: string;
      compatibilityImpact?: string;
      consistencyImpact?: string;
      plannedReviewDate?: string;
    },
    @Request() req,
  ) {
    return this.mrService.create({
      ...createMRDto,
      projectId: BigInt(createMRDto.projectId),
      branchIds: createMRDto.branchIds
        ? createMRDto.branchIds.map(id => BigInt(id))
        : [],
      plannedReviewDate: createMRDto.plannedReviewDate
        ? new Date(createMRDto.plannedReviewDate)
        : undefined,
      createdBy: req.user.userId,
    });
  }

  @Get()
  findAll(
    @Query('createdBy') createdBy?: string,
    @Query('projectId') projectId?: string,
    @Query('reviewStatus') reviewStatus?: string,
    @Query('branchId') branchId?: string,
    @Query('mrType') mrType?: string,
    @Query('problemType') problemType?: string,
    @Query('impactFactor') impactFactor?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    return this.mrService.findAll({
      createdBy,
      projectId: projectId ? BigInt(projectId) : undefined,
      reviewStatus,
      branchId: branchId ? BigInt(branchId) : undefined,
      mrType,
      problemType,
      impactFactor,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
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
      arOrDtsNumbers?: string[];
      projectId?: string;
      description?: string;
      mrUrl?: string;
      branchIds?: string[];
      mrTypes?: string[];
      selfTestResult?: string;
      problemType?: string | null;
      impactFactors?: string[];
      performanceImpact?: string | null;
      powerImpact?: string | null;
      securityImpact?: string | null;
      compatibilityImpact?: string | null;
      consistencyImpact?: string | null;
      plannedReviewDate?: string | null;
      reviewStatus?: string;
    },
    @Request() req,
  ) {
    return this.mrService.update(
      BigInt(id),
      {
        ...updateMRDto,
        projectId: updateMRDto.projectId
          ? BigInt(updateMRDto.projectId)
          : undefined,
        branchIds: updateMRDto.branchIds
          ? updateMRDto.branchIds.map(id => BigInt(id))
          : undefined,
        plannedReviewDate: updateMRDto.plannedReviewDate
          ? new Date(updateMRDto.plannedReviewDate)
          : null,
      },
      req.user.userId,
      req.user.role,  // 传递用户角色
    );
  }

  @Put(':id/status')
  updateReviewStatus(
    @Param('id') id: string,
    @Body() body: { status: string },
  ) {
    return this.mrService.updateReviewStatus(BigInt(id), body.status);
  }

  @Delete(':id')
  remove(@Param('id') id: string, @Request() req) {
    return this.mrService.remove(BigInt(id), req.user.userId, req.user.role);
  }
}
