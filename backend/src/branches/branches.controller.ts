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
  UseInterceptors,
  UploadedFile,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { BranchesService } from './branches.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

/**
 * 分支管理控制器
 * 提供分支的RESTful API接口
 */
@Controller('branches')
@UseGuards(JwtAuthGuard)
export class BranchesController {
  constructor(private readonly branchesService: BranchesService) {}

  /**
   * 创建新分支
   * @param createBranchDto 分支创建参数
   * @returns 创建成功的分支对象
   */
  @Post()
  create(
    @Body()
    createBranchDto: {
      name: string;              // 分支俗称（如 HIONE_MAIN）
      type: string;              // 分支类型（HIONE_DEV/HIONE_MAIN/COMMERCIAL/INTERNAL）
      description?: string;      // 分支描述
      wikiUrl?: string;          // Wiki地址
      repoUrl?: string;          // 代码仓克隆地址（SSH或HTTPS）
      branchName?: string;       // Git代码仓中的分支名
      pmOwnerIds?: string[];     // PM Owner用户邮箱列表（多选）
    },
  ) {
    return this.branchesService.create(createBranchDto);
  }

  /**
   * 获取分支列表（支持分页、过滤和排序）
   * 示例：/branches?page=1&pageSize=10&statuses=ACTIVE&types=HIONE_DEV,HIONE_MAIN&sortField=createdAt&sortOrder=desc
   * @returns 分页后的分支列表（包含PM Owner关联信息）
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

  /**
   * 根据ID获取分支详情
   * @param id 分支ID
   * @returns 分支详情（包含PM Owner关联信息）
   */
  @Get(':id')
  findOne(@Param('id') id: string) {
    return this.branchesService.findOne(BigInt(id));
  }

  /**
   * 根据名称获取分支详情
   * @param name 分支名称
   * @returns 分支详情（包含PM Owner关联信息）
   */
  @Get('name/:name')
  findByName(@Param('name') name: string) {
    return this.branchesService.findByName(name);
  }

  /**
   * 根据类型获取分支列表
   * @param type 分支类型
   * @returns 该类型下的所有分支（包含PM Owner关联信息）
   */
  @Get('type/:type')
  findByType(@Param('type') type: string) {
    return this.branchesService.findByType(type);
  }

  /**
   * 更新分支信息
   * @param id 分支ID
   * @param updateBranchDto 要更新的字段（pmOwnerIds会替换原有列表）
   * @returns 更新后的分支（包含PM Owner关联信息）
   */
  @Put(':id')
  update(
    @Param('id') id: string,
    @Body()
    updateBranchDto: {
      name?: string;
      type?: string;
      status?: string;
      description?: string;
      wikiUrl?: string;
      repoUrl?: string;          // 代码仓克隆地址
      branchName?: string;       // Git分支名
      pmOwnerIds?: string[];     // PM Owner用户邮箱列表（多选，会替换原有列表）
    },
  ) {
    return this.branchesService.update(BigInt(id), updateBranchDto);
  }

  /**
   * 删除分支
   * @param id 分支ID
   * @returns 被删除的分支信息
   */
  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.branchesService.remove(BigInt(id));
  }

  /**
   * 更新分支状态
   * @param id 分支ID
   * @param body 包含新状态的对象
   * @returns 更新后的分支
   */
  @Put(':id/status')
  updateStatus(@Param('id') id: string, @Body() body: { status: string }) {
    return this.branchesService.updateStatus(BigInt(id), body.status);
  }

  /**
   * 获取分支统计信息
   * 返回各状态的分支数量统计（总数量、活跃数量、非活跃数量）
   * @returns 分支统计信息
   */
  @Get('stats/summary')
  getStats() {
    return this.branchesService.getStats();
  }

  /**
   * 批量导入分支
   * @param file 上传的CSV或Excel文件
   * @returns 导入结果
   */
  @Post('import')
  @UseInterceptors(
    FileInterceptor('file', {
      limits: {
        fileSize: 100 * 1024 * 1024, // 100MB
      },
    }),
  )
  async importBranches(@UploadedFile() file: Express.Multer.File) {
    if (!file) {
      throw new Error('请选择要上传的文件');
    }
    return this.branchesService.importBranches(file);
  }
}
