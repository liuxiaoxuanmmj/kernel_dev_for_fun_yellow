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
  BadRequestException,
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
      plannedCommercialReviewDate: string;
      plannedMainReviewDate: string;
    },
    @Request() req,
  ) {
    // 校验日期字段
    const validateDate = (dateStr: string | undefined, fieldName: string): Date => {
      if (!dateStr || dateStr.trim() === '') {
        throw new BadRequestException(`${fieldName} 是必填字段，请提供有效的日期`);
      }
      const date = new Date(dateStr);
      if (isNaN(date.getTime())) {
        throw new BadRequestException(`${fieldName} 格式无效，请提供有效的日期格式`);
      }
      return date;
    };

    const plannedCommercialReviewDate = validateDate(
      createMRDto.plannedCommercialReviewDate,
      'plannedCommercialReviewDate（计划商用评审日期）',
    );
    const plannedMainReviewDate = validateDate(
      createMRDto.plannedMainReviewDate,
      'plannedMainReviewDate（计划主线评审日期）',
    );

    // 将 string[] 转换为 number[]
    const problemTagIds = createMRDto.problemTagIds
      ? createMRDto.problemTagIds.map((id) => Number(id))
      : undefined;

    return this.mrService.create({
      ...createMRDto,
      projectId: BigInt(createMRDto.projectId),
      problemTagIds,
      plannedCommercialReviewDate,
      plannedMainReviewDate,
      createdBy: req.user.userId,
    });
  }

  @Get()
  findAll(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('createdBy') createdBy?: string,
    @Query('createdByIds') createdByIds?: string,
    @Query('projectId') projectId?: string,
    @Query('projectIds') projectIds?: string,
    @Query('reviewStatus') reviewStatus?: string,
    @Query('reviewStatuses') reviewStatuses?: string,
    @Query('branchId') branchId?: string,
    @Query('branchIds') branchIds?: string,
    @Query('mrType') mrType?: string,
    @Query('mrTypes') mrTypes?: string,
    @Query('problemTagIds') problemTagIds?: string,
    @Query('problemTagKeyword') problemTagKeyword?: string,
    @Query('impactFactor') impactFactor?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('commercialStartDate') commercialStartDate?: string,
    @Query('commercialEndDate') commercialEndDate?: string,
    @Query('mainStartDate') mainStartDate?: string,
    @Query('mainEndDate') mainEndDate?: string,
    @Query('plannedMainReviewDateStart') plannedMainReviewDateStart?: string,
    @Query('plannedMainReviewDateEnd') plannedMainReviewDateEnd?: string,
    @Query('plannedCommercialReviewDateStart') plannedCommercialReviewDateStart?: string,
    @Query('plannedCommercialReviewDateEnd') plannedCommercialReviewDateEnd?: string,
    @Query('createdAtStart') createdAtStart?: string,
    @Query('createdAtEnd') createdAtEnd?: string,
    @Query('keyword') keyword?: string,
    @Query('description') description?: string,
    @Query('arOrDtsNumber') arOrDtsNumber?: string,
    @Query('excludeWithCommercialReview') excludeWithCommercialReview?: string,
  ) {
    // 支持逗号分隔的多个标签ID
    const parsedProblemTagIds = problemTagIds
      ? problemTagIds.split(',').map((id) => Number(id.trim()))
      : undefined;

    return this.mrService.findAll({
      page: page ? parseInt(page, 10) : undefined,
      pageSize: pageSize ? parseInt(pageSize, 10) : undefined,
      createdBy,
      createdByIds: createdByIds ? createdByIds.split(',') : undefined,
      projectId: projectId ? BigInt(projectId) : undefined,
      projectIds: projectIds ? projectIds.split(',').map((id) => Number(id.trim())) : undefined,
      reviewStatus,
      reviewStatuses: reviewStatuses ? reviewStatuses.split(',') : undefined,
      branchId: branchId ? BigInt(branchId) : undefined,
      branchIds: branchIds ? branchIds.split(',').map((id) => Number(id.trim())) : undefined,
      mrType,
      mrTypes: mrTypes ? mrTypes.split(',') : undefined,
      problemTagIds: parsedProblemTagIds,
      problemTagKeyword,
      impactFactor,
      startDate: startDate ? new Date(startDate) : undefined,
      endDate: endDate ? new Date(endDate) : undefined,
      commercialStartDate: commercialStartDate
        ? new Date(commercialStartDate)
        : undefined,
      commercialEndDate: commercialEndDate
        ? new Date(commercialEndDate)
        : undefined,
      mainStartDate: mainStartDate ? new Date(mainStartDate) : undefined,
      mainEndDate: mainEndDate ? new Date(mainEndDate) : undefined,
      plannedMainReviewDateStart: plannedMainReviewDateStart ? new Date(plannedMainReviewDateStart) : undefined,
      plannedMainReviewDateEnd: plannedMainReviewDateEnd ? new Date(plannedMainReviewDateEnd) : undefined,
      plannedCommercialReviewDateStart: plannedCommercialReviewDateStart ? new Date(plannedCommercialReviewDateStart) : undefined,
      plannedCommercialReviewDateEnd: plannedCommercialReviewDateEnd ? new Date(plannedCommercialReviewDateEnd) : undefined,
      createdAtStart: createdAtStart ? new Date(createdAtStart) : undefined,
      createdAtEnd: createdAtEnd ? new Date(createdAtEnd) : undefined,
      keyword,
      description,
      arOrDtsNumber,
      excludeWithCommercialReview: excludeWithCommercialReview === 'true',
    });
  }

  /**
   * 获取可用于主干小白鼠构建的 MR 列表
   *
   * 返回固定带入和可选两类 MR，供前端构建页面展示。
   * 注意：必须放在 @Get(':id') 之前，避免被动态路由拦截。
   */
  @Get('build-available')
  findBuildAvailableMRs(
    @Query('keyword') keyword?: string,
  ) {
    return this.mrService.findBuildAvailableMRs(keyword);
  }

  /**
   * 获取 MR URL 校验配置
   *
   * 供前端动态获取 URL 校验规则，实现前后端配置同步。
   * 注意：必须放在 @Get(':id') 之前，避免被动态路由拦截。
   */
  @Get('url-config')
  getUrlConfig() {
    return this.mrService.getUrlConfig();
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
      plannedCommercialReviewDate?: string | null;
      plannedMainReviewDate?: string | null;
      reviewStatus?: string;
    },
    @Request() req,
  ) {
    // 将 string[] 转换为 number[]
    const problemTagIds = updateMRDto.problemTagIds
      ? updateMRDto.problemTagIds.map((id) => Number(id))
      : undefined;

    return this.mrService.update(
      BigInt(id),
      {
        ...updateMRDto,
        projectId: updateMRDto.projectId
          ? BigInt(updateMRDto.projectId)
          : undefined,
        problemTagIds,
        plannedCommercialReviewDate: updateMRDto.plannedCommercialReviewDate
          ? new Date(updateMRDto.plannedCommercialReviewDate)
          : undefined,
        plannedMainReviewDate: updateMRDto.plannedMainReviewDate
          ? new Date(updateMRDto.plannedMainReviewDate)
          : undefined,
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
