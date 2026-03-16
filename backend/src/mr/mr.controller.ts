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
      otherMrUrls?: Record<string, string>;
      mrTypes: string[];
      selfTestResult: string;
      problemTagIds?: string[];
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
    // 将 string[] 转换为 bigint[]
    const problemTagIds = createMRDto.problemTagIds
      ? createMRDto.problemTagIds.map((id) => BigInt(id))
      : undefined;

    return this.mrService.create({
      ...createMRDto,
      projectId: BigInt(createMRDto.projectId),
      problemTagIds,
      plannedReviewDate: createMRDto.plannedReviewDate
        ? new Date(createMRDto.plannedReviewDate)
        : undefined,
      createdBy: req.user.userId,
    });
  }

  @Get()
  findAll(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('createdBy') createdBy?: string,
    @Query('projectId') projectId?: string,
    @Query('reviewStatus') reviewStatus?: string,
    @Query('branchId') branchId?: string,
    @Query('mrType') mrType?: string,
    @Query('problemTagIds') problemTagIds?: string,
    @Query('problemTagKeyword') problemTagKeyword?: string,
    @Query('impactFactor') impactFactor?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
  ) {
    // 支持逗号分隔的多个标签ID
    const parsedProblemTagIds = problemTagIds
      ? problemTagIds.split(',').map((id) => BigInt(id.trim()))
      : undefined;

    return this.mrService.findAll({
      page: page ? parseInt(page, 10) : undefined,
      pageSize: pageSize ? parseInt(pageSize, 10) : undefined,
      createdBy,
      projectId: projectId ? BigInt(projectId) : undefined,
      reviewStatus,
      branchId: branchId ? BigInt(branchId) : undefined,
      mrType,
      problemTagIds: parsedProblemTagIds,
      problemTagKeyword,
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
      otherMrUrls?: Record<string, string>;
      mrTypes?: string[];
      selfTestResult?: string;
      problemTagIds?: string[];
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
    // 将 string[] 转换为 bigint[]
    const problemTagIds = updateMRDto.problemTagIds
      ? updateMRDto.problemTagIds.map((id) => BigInt(id))
      : undefined;

    return this.mrService.update(
      BigInt(id),
      {
        ...updateMRDto,
        projectId: updateMRDto.projectId
          ? BigInt(updateMRDto.projectId)
          : undefined,
        problemTagIds,
        plannedReviewDate: updateMRDto.plannedReviewDate
          ? new Date(updateMRDto.plannedReviewDate)
          : null,
      },
      req.user.userId,
      req.user.role,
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
