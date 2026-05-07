import {
  Controller,
  Get,
  Put,
  Body,
  Param,
  UseGuards,
} from '@nestjs/common';
import { UserPermissionsService, UserPermissionItem } from './user-permissions.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

@Controller('user-permissions')
@UseGuards(JwtAuthGuard)
export class UserPermissionsController {
  constructor(private readonly userPermissionsService: UserPermissionsService) {}

  /**
   * 获取所有菜单项（树状结构）
   */
  @Get('menus')
  getMenuItems() {
    return this.userPermissionsService.getMenuItems();
  }

  /**
   * 获取用户权限列表
   * @param userEmail 用户邮箱
   */
  @Get(':userEmail')
  async getUserPermissions(@Param('userEmail') userEmail: string) {
    return await this.userPermissionsService.getUserPermissions(userEmail);
  }

  /**
   * 批量更新用户权限
   * @param userEmail 用户邮箱
   */
  @Put(':userEmail')
  async updateUserPermissions(
    @Param('userEmail') userEmail: string,
    @Body() body: { permissions: UserPermissionItem[] },
  ) {
    await this.userPermissionsService.updateUserPermissions(
      userEmail,
      body.permissions,
    );
    return { message: '权限更新成功' };
  }

  /**
   * 检查用户是否有某个菜单的访问权限
   */
  @Get(':userEmail/check/:menuKey')
  async checkPermission(
    @Param('userEmail') userEmail: string,
    @Param('menuKey') menuKey: string,
  ) {
    const hasAccess = await this.userPermissionsService.hasPermission(
      userEmail,
      menuKey,
    );
    return { hasAccess };
  }

  /**
   * 批量检查用户权限
   */
  @Put(':userEmail/check-batch')
  async checkPermissions(
    @Param('userEmail') userEmail: string,
    @Body() body: { menuKeys: string[] },
  ) {
    return await this.userPermissionsService.checkPermissions(
      userEmail,
      body.menuKeys,
    );
  }
}
