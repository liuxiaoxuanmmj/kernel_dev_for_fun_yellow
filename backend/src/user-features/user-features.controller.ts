/**
 * @file user-features.controller.ts
 * @description 用户功能授权控制器
 *
 * 提供用户功能权限的查询和配置接口。
 *
 * @security
 * - /me 接口：任何登录用户可访问（查自己的权限）
 * - 其他接口：JwtAuthGuard + AdminRoleGuard（仅管理员可操作）
 */

import {
  Controller,
  Get,
  Put,
  Post,
  Param,
  Body,
  UseGuards,
  Req,
  Query,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';
import { AdminRoleGuard } from '../features/guards/admin-role.guard.js';
import { UserFeaturesService } from './user-features.service.js';

/**
 * JWT 请求中的用户信息
 */
interface JwtUser {
  userId: string;
  username: string;
  role: string;
}

@Controller('user-features')
@UseGuards(JwtAuthGuard)
export class UserFeaturesController {
  constructor(private readonly userFeaturesService: UserFeaturesService) {}

  /**
   * 获取当前登录用户的功能权限 key 列表
   *
   * 供前端快速判断按钮显隐，只返回已授权且未过期的功能点 key。
   */
  @Get('me')
  async getMyFeatures(@Req() req: Request) {
    const user = req.user as JwtUser;
    const data = await this.userFeaturesService.findUserFeatureKeys(
      user.userId,
    );
    return { data };
  }

  /**
   * 获取用户授权列表（支持分页和筛选）
   * @param page 页码
   * @param pageSize 每页条数
   * @param userEmail 按用户邮箱模糊筛选
   * @param featureKey 按功能点标识模糊筛选
   * @param isActive 按状态筛选
   */
  @Get()
  @UseGuards(AdminRoleGuard)
  async findAll(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('userEmail') userEmail?: string,
    @Query('featureKey') featureKey?: string,
    @Query('isActive') isActive?: string,
  ) {
    const parsedIsActive = isActive !== undefined ? isActive === 'true' : undefined;
    const result = await this.userFeaturesService.findAll({
      page: page ? parseInt(page, 10) : undefined,
      pageSize: pageSize ? parseInt(pageSize, 10) : undefined,
      userEmail,
      featureKey,
      isActive: parsedIsActive,
    });
    return result;
  }

  /**
   * 获取某用户的完整授权详情
   * @param userEmail 目标用户邮箱
   */
  @Get(':userEmail')
  @UseGuards(AdminRoleGuard)
  async getUserPermissions(@Param('userEmail') userEmail: string) {
    const data = await this.userFeaturesService.findUserPermissions(userEmail);
    return { data };
  }

  /**
   * 批量更新用户功能授权
   * @param userEmail 目标用户邮箱
   * @param body 权限列表
   * @param req 请求对象（取授权人信息）
   */
  @Put(':userEmail')
  @UseGuards(AdminRoleGuard)
  async updateUserPermissions(
    @Param('userEmail') userEmail: string,
    @Body() body: { permissions: { featureKey: string; isActive: boolean }[] },
    @Req() req: Request,
  ) {
    const operator = (req.user as JwtUser).userId;
    await this.userFeaturesService.updateUserPermissions(
      userEmail,
      body.permissions,
      operator,
    );
    return { message: '权限更新成功' };
  }

  /**
   * 授予单个功能权限
   * @param userEmail 目标用户邮箱
   * @param body 功能点标识
   */
  @Post(':userEmail/grant')
  @UseGuards(AdminRoleGuard)
  async grantFeature(
    @Param('userEmail') userEmail: string,
    @Body() body: { featureKey: string },
    @Req() req: Request,
  ) {
    const operator = (req.user as JwtUser).userId;
    await this.userFeaturesService.grantFeature(
      userEmail,
      body.featureKey,
      operator,
    );
    return { message: '授权成功' };
  }

  /**
   * 撤销单个功能权限
   * @param userEmail 目标用户邮箱
   * @param body 功能点标识
   */
  @Post(':userEmail/revoke')
  @UseGuards(AdminRoleGuard)
  async revokeFeature(
    @Param('userEmail') userEmail: string,
    @Body() body: { featureKey: string },
  ) {
    await this.userFeaturesService.revokeFeature(userEmail, body.featureKey);
    return { message: '撤销成功' };
  }
}
