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
import { BranchesService } from './branches.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('branches')
@UseGuards(JwtAuthGuard)
export class BranchesController {
  constructor(private readonly branchesService: BranchesService) {}

  @Post()
  create(
    @Body()
    createBranchDto: {
      name: string;
      type: string;
      description?: string;
      pmOwnerId?: string;
      wikiUrl?: string;
    },
  ) {
    return this.branchesService.create(createBranchDto);
  }

  /**
   * 获取分支列表（支持分页、过滤和排序）
   * 示例：/branches?page=1&pageSize=10&statuses=ACTIVE&types=HIONE_DEV,HIONE_MAIN&sortField=createdAt&sortOrder=desc
   */
  @Get()
  findAll(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('status') status?: string,
    @Query('statuses') statuses?: string,
    @Query('type') type?: string,
    @Query('types') types?: string,
    @Query('keyword') keyword?: string,
    @Query('sortField') sortField?: string,
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
  ) {
    return this.branchesService.findAll({
      page: page ? parseInt(page, 10) : undefined,
      pageSize: pageSize ? parseInt(pageSize, 10) : undefined,
      status,
      statuses: statuses ? statuses.split(',') : undefined,
      type,
      types: types ? types.split(',') : undefined,
      keyword,
      sortField,
      sortOrder,
    });
  }

  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.branchesService.findOne(BigInt(id));
  }

  @Get('name/:name')
  findByName(@Param('name') name: string) {
    return this.branchesService.findByName(name);
  }

  @Get('type/:type')
  findByType(@Param('type') type: string) {
    return this.branchesService.findByType(type);
  }

  @Put(':id')
  update(
    @Param('id') id: string,
    @Body()
    updateBranchDto: {
      name?: string;
      type?: string;
      status?: string;
      description?: string;
      pmOwnerId?: string;
      wikiUrl?: string;
    },
  ) {
    return this.branchesService.update(BigInt(id), updateBranchDto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.branchesService.remove(BigInt(id));
  }

  @Put(':id/status')
  updateStatus(@Param('id') id: string, @Body() body: { status: string }) {
    return this.branchesService.updateStatus(BigInt(id), body.status);
  }

  @Put(':id/pm-owner')
  assignPMOwner(@Param('id') id: string, @Body() body: { pmOwnerId: string }) {
    return this.branchesService.assignPMOwner(BigInt(id), body.pmOwnerId);
  }

  @Delete(':id/pm-owner')
  removePMOwner(@Param('id') id: string) {
    return this.branchesService.removePMOwner(BigInt(id));
  }
}
