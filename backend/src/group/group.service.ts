import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateGroupDto } from './dto/create-group.dto.js';
import { UpdateGroupDto } from './dto/update-group.dto.js';
import { QueryGroupDto } from './dto/query-group.dto.js';
import { AddMembersDto } from './dto/add-members.dto.js';
import { SearchUsersDto } from './dto/search-users.dto.js';

@Injectable()
export class GroupService {
  constructor(private prisma: PrismaService) {}

  async create(createGroupDto: CreateGroupDto, currentUser: any) {
    if (
      currentUser.role !== 'ADMINISTRATOR' &&
      currentUser.role !== 'XM' &&
      currentUser.role !== 'PL'
    ) {
      throw new ForbiddenException(
        '只有ADMINISTRATOR、XM或PL角色可以创建责任组',
      );
    }

    const existingGroup = await this.prisma.group.findUnique({
      where: { name: createGroupDto.name },
    });

    if (existingGroup) {
      throw new ConflictException('责任组名称已存在');
    }

    if (createGroupDto.plId) {
      const plUser = await this.prisma.user.findUnique({
        where: { email: createGroupDto.plId },
      });

      if (!plUser) {
        throw new NotFoundException('指定的PL用户不存在');
      }

      if (plUser.role !== 'PL') {
        throw new BadRequestException('指定的用户角色不是PL');
      }
    }

    if (createGroupDto.seId) {
      const seUser = await this.prisma.user.findUnique({
        where: { email: createGroupDto.seId },
      });

      if (!seUser) {
        throw new NotFoundException('指定的SE用户不存在');
      }

      if (seUser.role !== 'SE') {
        throw new BadRequestException('指定的用户角色不是SE');
      }
    }

    if (createGroupDto.xmteamId) {
      const xmteam = await this.prisma.xMTeam.findUnique({
        where: { id: BigInt(createGroupDto.xmteamId) },
      });

      if (!xmteam) {
        throw new NotFoundException('指定的XM团队不存在');
      }
    }

    const group = await this.prisma.group.create({
      data: {
        name: createGroupDto.name,
        plId: createGroupDto.plId,
        seId: createGroupDto.seId,
        xmteamId: createGroupDto.xmteamId
          ? BigInt(createGroupDto.xmteamId)
          : null,
        description: createGroupDto.description,
        members: createGroupDto.memberIds
          ? {
              connect: createGroupDto.memberIds.map((email) => ({ email })),
            }
          : undefined,
      },
      include: {
        pl: {
          select: {
            id: true,
            username: true,
            displayName: true,
            email: true,
          },
        },
        se: {
          select: {
            id: true,
            username: true,
            displayName: true,
            email: true,
          },
        },
        xmteam: {
          select: {
            id: true,
            name: true,
            xmId: true,
          },
        },
        members: {
          select: {
            id: true,
            username: true,
            displayName: true,
            email: true,
            role: true,
          },
        },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: currentUser.userId,
        action: 'CREATE_GROUP',
        details: `创建责任组: ${group.name}`,
      },
    });

    return this.formatGroup(group);
  }

  async findAll(query: QueryGroupDto) {
    const page = query.page || 1;
    const pageSize = query.pageSize || 10;
    const skip = (page - 1) * pageSize;

    const where: any = {};
    if (query.active !== undefined) {
      where.active = query.active;
    }
    if (query.xmteamId !== undefined) {
      where.xmteamId = BigInt(query.xmteamId);
    }

    const [groups, total] = await Promise.all([
      this.prisma.group.findMany({
        where,
        include: {
          pl: {
            select: {
              id: true,
              username: true,
              displayName: true,
              email: true,
            },
          },
          se: {
            select: {
              id: true,
              username: true,
              displayName: true,
              email: true,
            },
          },
          xmteam: {
            select: {
              id: true,
              name: true,
              xmId: true,
            },
          },
          _count: {
            select: {
              members: true,
            },
          },
        },
        skip,
        take: pageSize,
        orderBy: {
          id: 'desc',
        },
      }),
      this.prisma.group.count({ where }),
    ]);

    return {
      data: groups.map((group) => ({
        ...this.formatGroup(group),
        memberCount:
          (group.pl ? 1 : 0) +
          (group.se ? 1 : 0) +
          (group._count?.members || 0),
      })),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async findOne(id: bigint) {
    const group = await this.prisma.group.findUnique({
      where: { id },
      include: {
        pl: {
          select: {
            id: true,
            username: true,
            displayName: true,
            email: true,
          },
        },
        se: {
          select: {
            id: true,
            username: true,
            displayName: true,
            email: true,
          },
        },
        xmteam: {
          select: {
            id: true,
            name: true,
            xmId: true,
          },
        },
        members: {
          select: {
            id: true,
            username: true,
            displayName: true,
            email: true,
            role: true,
          },
        },
      },
    });

    if (!group) {
      throw new NotFoundException('责任组不存在');
    }

    return this.formatGroup(group);
  }

  async update(id: bigint, updateGroupDto: UpdateGroupDto, currentUser: any) {
    const group = await this.prisma.group.findUnique({
      where: { id },
      include: {
        xmteam: true,
      },
    });

    if (!group) {
      throw new NotFoundException('责任组不存在');
    }

    this.checkManagePermission(group, currentUser);

    if (updateGroupDto.name && updateGroupDto.name !== group.name) {
      const existingGroup = await this.prisma.group.findUnique({
        where: { name: updateGroupDto.name },
      });

      if (existingGroup) {
        throw new ConflictException('责任组名称已存在');
      }
    }

    if (updateGroupDto.plId !== undefined && updateGroupDto.plId !== null) {
      const plUser = await this.prisma.user.findUnique({
        where: { email: updateGroupDto.plId },
      });

      if (!plUser) {
        throw new NotFoundException('指定的PL用户不存在');
      }

      if (plUser.role !== 'PL') {
        throw new BadRequestException('指定的用户角色不是PL');
      }
    }

    if (updateGroupDto.seId !== undefined && updateGroupDto.seId !== null) {
      const seUser = await this.prisma.user.findUnique({
        where: { email: updateGroupDto.seId },
      });

      if (!seUser) {
        throw new NotFoundException('指定的SE用户不存在');
      }

      if (seUser.role !== 'SE') {
        throw new BadRequestException('指定的用户角色不是SE');
      }
    }

    const updatedGroup = await this.prisma.group.update({
      where: { id },
      data: {
        name: updateGroupDto.name,
        plId: updateGroupDto.plId,
        seId: updateGroupDto.seId,
        xmteamId:
          updateGroupDto.xmteamId !== undefined
            ? BigInt(updateGroupDto.xmteamId)
            : undefined,
        active: updateGroupDto.active,
        description: updateGroupDto.description,
      },
      include: {
        pl: {
          select: {
            id: true,
            username: true,
            displayName: true,
            email: true,
          },
        },
        se: {
          select: {
            id: true,
            username: true,
            displayName: true,
            email: true,
          },
        },
        xmteam: {
          select: {
            id: true,
            name: true,
            xmId: true,
          },
        },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: currentUser.userId,
        action: 'UPDATE_GROUP',
        details: `更新责任组: ${updatedGroup.name}`,
      },
    });

    return this.formatGroup(updatedGroup);
  }

  async remove(id: bigint, currentUser: any) {
    const group = await this.prisma.group.findUnique({
      where: { id },
      include: {
        xmteam: true,
      },
    });

    if (!group) {
      throw new NotFoundException('责任组不存在');
    }

    this.checkManagePermission(group, currentUser);

    const updatedGroup = await this.prisma.group.update({
      where: { id },
      data: {
        active: false,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: currentUser.userId,
        action: 'DELETE_GROUP',
        details: `删除责任组: ${group.name}`,
      },
    });

    return this.formatGroup(updatedGroup);
  }

  async getPlUsers() {
    const plUsers = await this.prisma.user.findMany({
      where: {
        role: 'PL',
      },
      select: {
        id: true,
        username: true,
        displayName: true,
        email: true,
        groupsAsPL: {
          select: {
            id: true,
            name: true,
            active: true,
          },
        },
      },
      orderBy: {
        username: 'asc',
      },
    });

    return plUsers.map((user) => ({
      ...user,
      groups: user.groupsAsPL,
    }));
  }

  async getSeUsers() {
    const seUsers = await this.prisma.user.findMany({
      where: {
        role: 'SE',
      },
      select: {
        id: true,
        username: true,
        displayName: true,
        email: true,
        groupsAsSE: {
          select: {
            id: true,
            name: true,
            active: true,
          },
        },
      },
      orderBy: {
        username: 'asc',
      },
    });

    return seUsers.map((user) => ({
      ...user,
      groups: user.groupsAsSE,
    }));
  }

  async searchUsers(keyword: string, page: number = 1, pageSize: number = 10) {
    const skip = (page - 1) * pageSize;

    const where: any = {};
    if (keyword && keyword.trim()) {
      const searchKeyword = keyword.trim();
      where.OR = [
        { username: { contains: searchKeyword } },
        { email: { contains: searchKeyword } },
        { displayName: { contains: searchKeyword } },
      ];
    }

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          username: true,
          displayName: true,
          email: true,
          role: true,
        },
        skip,
        take: pageSize,
        orderBy: {
          username: 'asc',
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: users.map((user) => ({
        ...user,
        id: user.id.toString(),
      })),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async getMembers(id: bigint) {
    const group = await this.prisma.group.findUnique({
      where: { id },
      include: {
        pl: {
          select: {
            id: true,
            username: true,
            displayName: true,
            email: true,
            role: true,
          },
        },
        se: {
          select: {
            id: true,
            username: true,
            displayName: true,
            email: true,
            role: true,
          },
        },
        members: {
          select: {
            id: true,
            username: true,
            displayName: true,
            email: true,
            role: true,
          },
        },
      },
    });

    if (!group) {
      throw new NotFoundException('责任组不存在');
    }

    const members: any[] = [];
    if (group.pl) {
      members.push({ ...group.pl, isPL: true });
    }
    if (group.se) {
      members.push({ ...group.se, isSE: true });
    }
    members.push(...group.members.map((m) => ({ ...m, isMember: true })));

    return members;
  }

  async addMembers(id: bigint, addMembersDto: AddMembersDto, currentUser: any) {
    const group = await this.prisma.group.findUnique({
      where: { id },
      include: {
        xmteam: true,
      },
    });

    if (!group) {
      throw new NotFoundException('责任组不存在');
    }

    this.checkManagePermission(group, currentUser);

    const updatedGroup = await this.prisma.group.update({
      where: { id },
      data: {
        members: {
          connect: addMembersDto.memberIds.map((email) => ({ email })),
        },
      },
      include: {
        members: {
          select: {
            id: true,
            username: true,
            displayName: true,
            email: true,
            role: true,
          },
        },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: currentUser.userId,
        action: 'ADD_GROUP_MEMBERS',
        details: `为责任组 ${group.name} 添加成员`,
      },
    });

    return this.formatGroup(updatedGroup);
  }

  async removeMember(id: bigint, userId: string, currentUser: any) {
    const group = await this.prisma.group.findUnique({
      where: { id },
      include: {
        xmteam: true,
      },
    });

    if (!group) {
      throw new NotFoundException('责任组不存在');
    }

    this.checkManagePermission(group, currentUser);

    const updatedGroup = await this.prisma.group.update({
      where: { id },
      data: {
        members: {
          disconnect: { email: userId },
        },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: currentUser.userId,
        action: 'REMOVE_GROUP_MEMBER',
        details: `从责任组 ${group.name} 移除成员`,
      },
    });

    return this.formatGroup(updatedGroup);
  }

  /**
   * 搜索可用用户
   * 支持按工号(id)、用户名(username)、邮箱(email)搜索
   * 支持分页
   * 可选排除已在某责任组的成员
   */
  async searchAvailableUsers(query: SearchUsersDto) {
    const page = query.page || 1;
    const pageSize = query.pageSize || 10;
    const skip = (page - 1) * pageSize;

    // 构建搜索条件
    const where: any = {};

    // 如果有关键词,使用OR条件搜索
    if (query.keyword && query.keyword.trim()) {
      const keyword = query.keyword.trim();
      where.OR = [
        { id: { contains: keyword, mode: 'insensitive' } },
        { username: { contains: keyword, mode: 'insensitive' } },
        { email: { contains: keyword, mode: 'insensitive' } },
      ];
    }

    // 如果需要排除某责任组的成员
    if (query.excludeGroupId) {
      const groupId = BigInt(query.excludeGroupId);
      // 获取该责任组的所有成员(包括PL、SE和普通成员)
      const group = await this.prisma.group.findUnique({
        where: { id: groupId },
        select: {
          plId: true,
          seId: true,
          members: {
            select: {
              email: true,
            },
          },
        },
      });

      if (group) {
        // 收集需要排除的邮箱列表
        const excludeEmails: string[] = [];
        if (group.plId) excludeEmails.push(group.plId);
        if (group.seId) excludeEmails.push(group.seId);
        group.members.forEach((member) => excludeEmails.push(member.email));

        // 添加排除条件
        if (excludeEmails.length > 0) {
          where.email = { notIn: excludeEmails };
        }
      }
    }

    // 执行查询
    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          username: true,
          displayName: true,
          email: true,
          role: true,
          department: true,
        },
        skip,
        take: pageSize,
        orderBy: {
          username: 'asc',
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: users,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  private checkManagePermission(group: any, currentUser: any) {
    if (currentUser.role === 'ADMINISTRATOR') {
      return;
    }

    if (currentUser.role === 'XM') {
      if (!group.xmteam || group.xmteam.xmId !== currentUser.userId) {
        throw new ForbiddenException('XM只能管理自己团队的责任组');
      }
      return;
    }

    if (currentUser.role === 'PL') {
      if (group.plId !== currentUser.userId) {
        throw new ForbiddenException('PL只能管理自己担任PL的责任组');
      }
      return;
    }

    throw new ForbiddenException('没有权限操作此责任组');
  }

  private formatGroup(group: any) {
    return {
      ...group,
      id: group.id.toString(),
      xmteamId: group.xmteamId?.toString(),
      xmteam: group.xmteam
        ? {
            ...group.xmteam,
            id: group.xmteam.id.toString(),
          }
        : null,
    };
  }
}
