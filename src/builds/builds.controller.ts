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
import { BuildsService } from './builds.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('builds')
@UseGuards(JwtAuthGuard)
export class BuildsController {
  constructor(private readonly buildsService: BuildsService) {}

  @Post()
  create(
    @Body()
    createBuildDto: {
      mrRecordId: string;
      buildType: string;
      createdBy: string;
    },
  ) {
    return this.buildsService.create({
      ...createBuildDto,
      mrRecordId: BigInt(createBuildDto.mrRecordId),
    });
  }

  @Get()
  findAll(
    @Query('mrRecordId') mrRecordId?: string,
    @Query('buildType') buildType?: string,
    @Query('status') status?: string,
    @Query('createdBy') createdBy?: string,
  ) {
    return this.buildsService.findAll({
      mrRecordId: mrRecordId ? BigInt(mrRecordId) : undefined,
      buildType,
      status,
      createdBy,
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
      buildType?: string;
      status?: string;
      buildUrl?: string;
    },
  ) {
    return this.buildsService.update(BigInt(id), updateBuildDto);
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

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.buildsService.remove(BigInt(id));
  }
}
