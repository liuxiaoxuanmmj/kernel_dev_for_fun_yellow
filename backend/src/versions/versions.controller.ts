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
import { VersionsService } from './versions.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('versions')
@UseGuards(JwtAuthGuard)
export class VersionsController {
  constructor(private readonly versionsService: VersionsService) {}

  @Post()
  create(
    @Body()
    createVersionDto: {
      id: number;
      version: string;
      versionType?: string;
      coverageScope?: string;
      isActive?: boolean;
      remark?: string;
    },
  ) {
    return this.versionsService.create(createVersionDto);
  }

  @Get()
  findAll(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('isActive') isActive?: string,
    @Query('keyword') keyword?: string,
    @Query('sortField') sortField?: string,
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
  ) {
    return this.versionsService.findAll({
      page: page ? parseInt(page, 10) : undefined,
      pageSize: pageSize ? parseInt(pageSize, 10) : undefined,
      isActive: isActive === 'true' ? true : isActive === 'false' ? false : undefined,
      keyword,
      sortField,
      sortOrder,
    });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.versionsService.findOne(parseInt(id, 10));
  }

  @Put(':id')
  update(
    @Param('id') id: string,
    @Body()
    updateVersionDto: {
      version?: string;
      versionType?: string;
      coverageScope?: string;
      isActive?: boolean;
      remark?: string;
    },
  ) {
    return this.versionsService.update(parseInt(id, 10), updateVersionDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.versionsService.remove(parseInt(id, 10));
  }

  @Get('stats/summary')
  getStats() {
    return this.versionsService.getStats();
  }
}
