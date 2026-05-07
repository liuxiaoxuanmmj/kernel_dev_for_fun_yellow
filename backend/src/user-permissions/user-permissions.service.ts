import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

/**
 * 菜单项结构
 */
export interface MenuItem {
  key: string;
  label: string;
  parentKey?: string;
  sortOrder: number;
  icon?: string;
  children?: MenuItem[];
}

/**
 * 用户权限项（返回给前端）
 */
export interface UserPermissionItem {
  menuKey: string;
  hasAccess: boolean;
}

@Injectable()
export class UserPermissionsService {
  constructor(private prisma: PrismaService) {}

  /**
   * 获取所有菜单项（树状结构）- 从数据库动态获取
   */
  async getMenuItems(): Promise<MenuItem[]> {
    const menuConfigs = await this.prisma.menuConfig.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: 'asc' }],
    });

    const menuMap = new Map<string, MenuItem>();
    const rootMenus: MenuItem[] = [];

    menuConfigs.forEach(config => {
      const menuItem: MenuItem = {
        key: config.menuKey,
        label: config.label,
        parentKey: config.parentKey || undefined,
        sortOrder: config.sortOrder,
        icon: config.icon || undefined,
        children: [],
      };
      menuMap.set(config.menuKey, menuItem);
    });

    menuConfigs.forEach(config => {
      const menuItem = menuMap.get(config.menuKey)!;
      if (config.parentKey) {
        const parent = menuMap.get(config.parentKey);
        if (parent) {
          if (!parent.children) parent.children = [];
          parent.children.push(menuItem);
        }
      } else {
        rootMenus.push(menuItem);
      }
    });

    return rootMenus;
  }

  /**
   * 获取所有菜单键值（扁平化）- 从数据库动态获取
   */
  private async getAllMenuKeys(): Promise<string[]> {
    const menuConfigs = await this.prisma.menuConfig.findMany({
      where: { isActive: true },
      select: { menuKey: true },
    });
    return menuConfigs.map(m => m.menuKey);
  }

  /**
   * 获取用户权限列表（返回所有菜单的权限状态）
   * @param userEmail 用户邮箱
   */
  async getUserPermissions(userEmail: string): Promise<UserPermissionItem[]> {
    const user = await this.prisma.user.findUnique({
      where: { email: userEmail },
    });

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    const allMenuKeys = await this.getAllMenuKeys();

    const deniedMenus = await this.prisma.userDeniedMenu.findMany({
      where: { userEmail },
      select: { menuKey: true },
    });

    const deniedSet = new Set(deniedMenus.map(d => d.menuKey));

    return allMenuKeys.map(menuKey => ({
      menuKey,
      hasAccess: !deniedSet.has(menuKey),
    }));
  }

  /**
   * 批量更新用户权限（禁用或启用菜单）
   * @param userEmail 用户邮箱
   * @param permissions 权限列表
   */
  async updateUserPermissions(
    userEmail: string,
    permissions: UserPermissionItem[],
  ): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email: userEmail },
    });

    if (!user) {
      throw new NotFoundException('用户不存在');
    }

    for (const permission of permissions) {
      if (!permission.hasAccess) {
        await this.prisma.userDeniedMenu.upsert({
          where: {
            userEmail_menuKey: {
              userEmail,
              menuKey: permission.menuKey,
            },
          },
          update: {
            deniedAt: new Date(),
          },
          create: {
            userEmail,
            menuKey: permission.menuKey,
            deniedAt: new Date(),
          },
        });
      } else {
        await this.prisma.userDeniedMenu.deleteMany({
          where: {
            userEmail,
            menuKey: permission.menuKey,
          },
        });
      }
    }
  }

  /**
   * 检查用户是否有某个菜单的访问权限
   * @param userEmail 用户邮箱
   * @param menuKey 菜单键值
   */
  async hasPermission(userEmail: string, menuKey: string): Promise<boolean> {
    const denied = await this.prisma.userDeniedMenu.findUnique({
      where: {
        userEmail_menuKey: {
          userEmail,
          menuKey,
        },
      },
    });

    return !denied;
  }

  /**
   * 批量检查用户权限
   * @param userEmail 用户邮箱
   * @param menuKeys 菜单键值数组
   */
  async checkPermissions(
    userEmail: string,
    menuKeys: string[],
  ): Promise<Record<string, boolean>> {
    const deniedMenus = await this.prisma.userDeniedMenu.findMany({
      where: {
        userEmail,
        menuKey: { in: menuKeys },
      },
      select: { menuKey: true },
    });

    const deniedSet = new Set(deniedMenus.map(d => d.menuKey));

    const result: Record<string, boolean> = {};
    menuKeys.forEach(menuKey => {
      result[menuKey] = !deniedSet.has(menuKey);
    });

    return result;
  }

  /**
   * 添加新菜单配置
   * @param menuKey 菜单键值
   * @param label 菜单标签
   * @param parentKey 父菜单键值
   * @param sortOrder 排序序号
   * @param icon 图标
   */
  async addMenuConfig(
    menuKey: string,
    label: string,
    parentKey?: string,
    sortOrder: number = 0,
    icon?: string,
  ): Promise<void> {
    await this.prisma.menuConfig.create({
      data: {
        menuKey,
        label,
        parentKey,
        sortOrder,
        icon,
      },
    });
  }

  /**
   * 更新菜单配置
   * @param menuKey 菜单键值
   * @param label 菜单标签
   * @param parentKey 父菜单键值
   * @param sortOrder 排序序号
   * @param icon 图标
   * @param isActive 是否激活
   */
  async updateMenuConfig(
    menuKey: string,
    label?: string,
    parentKey?: string,
    sortOrder?: number,
    icon?: string,
    isActive?: boolean,
  ): Promise<void> {
    await this.prisma.menuConfig.update({
      where: { menuKey },
      data: {
        label,
        parentKey,
        sortOrder,
        icon,
        isActive,
      },
    });
  }

  /**
   * 禁用用户菜单
   * @param userEmail 用户邮箱
   * @param menuKey 菜单键值
   * @param deniedBy 禁用操作人
   * @param reason 禁用原因
   */
  async denyMenu(
    userEmail: string,
    menuKey: string,
    deniedBy?: string,
    reason?: string,
  ): Promise<void> {
    await this.prisma.userDeniedMenu.upsert({
      where: {
        userEmail_menuKey: {
          userEmail,
          menuKey,
        },
      },
      update: {
        deniedAt: new Date(),
        deniedBy,
        reason,
      },
      create: {
        userEmail,
        menuKey,
        deniedBy,
        reason,
      },
    });
  }

  /**
   * 启用用户菜单（移除禁用记录）
   * @param userEmail 用户邮箱
   * @param menuKey 菜单键值
   */
  async allowMenu(userEmail: string, menuKey: string): Promise<void> {
    await this.prisma.userDeniedMenu.deleteMany({
      where: {
        userEmail,
        menuKey,
      },
    });
  }
}
