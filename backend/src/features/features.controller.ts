/**
 * @file features.controller.ts
 * @description 功能点管理控制器
 *
 * 提供功能点查询和模块分配接口，仅管理员可访问。
 *
 * @security 所有接口均挂载 JwtAuthGuard + AdminRoleGuard，
 * 确保只有系统管理员可操作功能点配置。
 */

import {
  Controller,
  Get,
  Put,
  Post,
  Param,
  Body,
  Query,
  UseGuards,
  ParseIntPipe,
} from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { AdminRoleGuard } from './guards/admin-role.guard.js';
import { FeaturesService } from './features.service.js';

/**
 * 设置功能点模块请求体
 */
interface SetModuleDto {
  moduleId: number | null;
}

@Controller('features')
@UseGuards(JwtAuthGuard, AdminRoleGuard)
export class FeaturesController {
  constructor(private readonly featuresService: FeaturesService) {}

  /**
   * 获取功能点列表（支持分页和筛选）
   * @param page 页码
   * @param pageSize 每页条数
   * @param featureKey 功能标识模糊筛选
   * @param label 显示名称模糊筛选
   * @param moduleId 按模块ID筛选
   * @param isActive 按状态筛选
   */
  @Get()
  async findAll(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('featureKey') featureKey?: string,
    @Query('label') label?: string,
    @Query('moduleId') moduleId?: string,
    @Query('isActive') isActive?: string,
  ) {
    const parsedModuleId = moduleId ? BigInt(moduleId) : undefined;
    const parsedIsActive = isActive !== undefined ? isActive === 'true' : undefined;
    const result = await this.featuresService.findAll({
      page: page ? parseInt(page, 10) : undefined,
      pageSize: pageSize ? parseInt(pageSize, 10) : undefined,
      featureKey,
      label,
      moduleId: parsedModuleId,
      isActive: parsedIsActive,
    });
    return result;
  }

  /**
   * 设置功能点的所属模块
   * @param featureKey 功能点标识
   * @param body 请求体，包含 moduleId（传 null 表示取消关联）
   */
  @Put(':featureKey/module')
  async setModule(
    @Param('featureKey') featureKey: string,
    @Body() body: SetModuleDto,
  ) {
    const moduleId = body.moduleId !== null ? BigInt(body.moduleId) : null;
    const data = await this.featuresService.setModule(featureKey, moduleId);
    return { data };
  }

  /**
   * 获取功能点统计信息
   */
  @Get('statistics')
  async getStatistics() {
    const data = await this.featuresService.getStatistics();
    return { data };
  }
}
