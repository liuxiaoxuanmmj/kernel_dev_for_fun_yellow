import {
  Controller,
  Get,
  Post,
  Put,
  Patch,
  Delete,
  Body,
  Param,
  Query,
  UseGuards,
  Request,
} from '@nestjs/common';
import { BuildsService } from './builds.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { FeatureProtected } from '../features/decorators/feature-protected.decorator.js';
import { UpdateBuildRemarkDto } from './dto/update-build-remark.dto.js';

@Controller('builds')
@UseGuards(JwtAuthGuard)
export class BuildsController {
  constructor(private readonly buildsService: BuildsService) {}

  @Post()
  @FeatureProtected({
    key: 'build:create',
    label: '主干小白鼠构建',
    description: '创建主干小白鼠构建任务',
  })
  create(
    @Body()
    createBuildDto: {
      mrRecordIds?: string[];
    },
    @Request() req,
  ) {
    const mrRecordIds = createBuildDto.mrRecordIds
      ? createBuildDto.mrRecordIds.map((id) => BigInt(id))
      : [];

    return this.buildsService.create({
      mrRecordIds,
      createdBy: req.user.userId,
    });
  }

  /**
   * 重试构建
   * 从已有构建记录中提取 MR 列表重新触发构建
   */
  @Post('retry')
  @FeatureProtected({
    key: 'build:retry',
    label: '重试构建',
    description: '对失败的构建任务进行重试',
  })
  retry(
    @Body()
    retryBuildDto: {
      mrRecordIds?: string[];
    },
    @Request() req,
  ) {
    const mrRecordIds = retryBuildDto.mrRecordIds
      ? retryBuildDto.mrRecordIds.map((id) => BigInt(id))
      : [];

    return this.buildsService.create({
      mrRecordIds,
      createdBy: req.user.userId,
    });
  }

  @Get()
  findAll(
    @Query('mrRecordId') mrRecordId?: string,
    @Query('branchId') branchId?: string,
    @Query('status') status?: string,
    @Query('createdBy') createdBy?: string,
    @Query('remark') remark?: string,
    @Query('buildUrl') buildUrl?: string,
    @Query('createdAtStart') createdAtStart?: string,
    @Query('createdAtEnd') createdAtEnd?: string,
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
  ) {
    return this.buildsService.findAll({
      mrRecordId: mrRecordId ? BigInt(mrRecordId) : undefined,
      branchId: branchId ? BigInt(branchId) : undefined,
      status,
      createdBy,
      remark,
      buildUrl,
      createdAtStart: createdAtStart ? new Date(createdAtStart) : undefined,
      createdAtEnd: createdAtEnd ? new Date(createdAtEnd) : undefined,
      page: page ? parseInt(page, 10) : 1,
      pageSize: pageSize ? parseInt(pageSize, 10) : 10,
    });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.buildsService.findOne(BigInt(id));
  }

  @Get('mr/:mrRecordId')
  getBuildsByMR(@Param('mrRecordId') mrRecordId: string) {
    return this.buildsService.getBuildsByMR(BigInt(mrRecordId));
  }

  @Get('user/:createdBy')
  getBuildsByUser(@Param('createdBy') createdBy: string) {
    return this.buildsService.getBuildsByUser(createdBy);
  }

  @Get('status/:status')
  getBuildsByStatus(@Param('status') status: string) {
    return this.buildsService.getBuildsByStatus(status);
  }

  @Put(':id')
  update(
    @Param('id') id: string,
    @Body()
    updateBuildDto: {
      branchId?: string;
      status?: string;
      buildUrl?: string;
      jenkinsTaskUrl?: string;
      remark?: string;
    },
  ) {
    return this.buildsService.update(BigInt(id), {
      ...updateBuildDto,
      branchId: updateBuildDto.branchId ? BigInt(updateBuildDto.branchId) : undefined,
    });
  }

  /**
   * 更新构建备注
   *
   * 采用独立 PATCH 路由，遵循接口隔离原则（ISP）与单一职责原则（SRP）：
   * 仅接受 remark 字段，从协议层面杜绝修改其他属性的可能。
   * 权限控制：build:edit 功能点，由 FeatureGuard 自动拦截。
   */
  @Patch(':id/remark')
  @FeatureProtected({
    key: 'build:edit',
    label: '编辑构建备注',
    description: '编辑构建任务的备注信息',
  })
  updateRemark(
    @Param('id') id: string,
    @Body() dto: UpdateBuildRemarkDto,
  ) {
    return this.buildsService.updateRemark(BigInt(id), dto.remark);
  }

  @Put(':id/status')
  updateStatus(@Param('id') id: string, @Body() body: { status: string }) {
    return this.buildsService.updateStatus(BigInt(id), body.status);
  }

  @Put(':id/start')
  startBuild(@Param('id') id: string) {
    return this.buildsService.startBuild(BigInt(id));
  }

  @Put(':id/complete')
  completeBuild(@Param('id') id: string, @Body() body: { buildUrl: string }) {
    return this.buildsService.completeBuild(BigInt(id), body.buildUrl);
  }

  @Put(':id/fail')
  failBuild(@Param('id') id: string, @Body() body: { buildUrl?: string }) {
    return this.buildsService.failBuild(BigInt(id), body.buildUrl);
  }

  @Post(':buildTaskId/mrs/:mrRecordId')
  addMRToBuild(
    @Param('buildTaskId') buildTaskId: string,
    @Param('mrRecordId') mrRecordId: string,
  ) {
    return this.buildsService.addMRToBuild(
      BigInt(buildTaskId),
      BigInt(mrRecordId),
    );
  }

  @Delete(':buildTaskId/mrs/:mrRecordId')
  removeMRFromBuild(
    @Param('buildTaskId') buildTaskId: string,
    @Param('mrRecordId') mrRecordId: string,
  ) {
    return this.buildsService.removeMRFromBuild(
      BigInt(buildTaskId),
      BigInt(mrRecordId),
    );
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.buildsService.remove(BigInt(id));
  }
}
