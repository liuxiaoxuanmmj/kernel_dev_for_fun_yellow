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
import { GroupImportResultDto, GroupImportError } from './dto/import-result.dto.js';
import * as xlsx from 'xlsx';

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

    // 校验PL用户是否存在（不再强制要求角色必须是PL）
    if (createGroupDto.plId) {
      const plUser = await this.prisma.user.findUnique({
        where: { email: createGroupDto.plId },
      });

      if (!plUser) {
        throw new NotFoundException('指定的PL用户不存在');
      }
    }

    // 校验SE用户是否存在（不再强制要求角色必须是SE）
    if (createGroupDto.seId) {
      const seUser = await this.prisma.user.findUnique({
        where: { email: createGroupDto.seId },
      });

      if (!seUser) {
        throw new NotFoundException('指定的SE用户不存在');
      }
    }

    // 校验属地SE用户是否存在（不强制校验角色是否为LOCAL_CHIEF_SE）
    if (createGroupDto.localChiefSeId) {
      const localChiefSeUser = await this.prisma.user.findUnique({
        where: { email: createGroupDto.localChiefSeId },
      });

      if (!localChiefSeUser) {
        throw new NotFoundException('指定的属地SE用户不存在');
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

    // PL和SE自动加入成员列表
    const memberEmails = new Set<string>();
    if (createGroupDto.plId) memberEmails.add(createGroupDto.plId);
    if (createGroupDto.seId) memberEmails.add(createGroupDto.seId);
    if (createGroupDto.memberIds) {
      createGroupDto.memberIds.forEach((email) => memberEmails.add(email));
    }

    const group = await this.prisma.group.create({
      data: {
        name: createGroupDto.name,
        plId: createGroupDto.plId,
        seId: createGroupDto.seId,
        localChiefSeId: createGroupDto.localChiefSeId || null,
        xmteamId: createGroupDto.xmteamId
          ? BigInt(createGroupDto.xmteamId)
          : null,
        groupNum: createGroupDto.groupNum || null,
        description: createGroupDto.description,
        members: {
          connect: Array.from(memberEmails).map((email) => ({ email })),
        },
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
        // 关联查询属地SE用户信息
        localChiefSe: {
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
    if (query.xmteamId && query.xmteamId.length > 0) {
      where.xmteamId = {
        in: query.xmteamId.map(id => BigInt(id))
      };
    }
    if (query.plId && query.plId.length > 0) {
      where.plId = {
        in: query.plId
      };
    }
    if (query.seId) {
      where.seId = query.seId;
    }
    if (query.localChiefSeId && query.localChiefSeId.length > 0) {
      where.localChiefSeId = {
        in: query.localChiefSeId
      };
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
          // 关联查询属地SE用户信息
          localChiefSe: {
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
              email: true,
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
      data: groups.map((group) => {
        // 【修改】成员个数只看groupmember中间表，不再包含PL/SE/属地SE
        // PL和SE也在groupmember中（由seed或业务逻辑保证），因此直接取members数组长度即可
        const memberCount = (group.members || []).length;

        return {
          ...this.formatGroup(group),
          memberCount,
        };
      }),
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
        // 关联查询属地SE用户信息
        localChiefSe: {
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
        members: {
          select: {
            email: true,
          },
        },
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

    // 校验PL用户是否存在（不再强制要求角色必须是PL）
    if (updateGroupDto.plId !== undefined && updateGroupDto.plId !== null && updateGroupDto.plId !== group.plId) {
      const plUser = await this.prisma.user.findUnique({
        where: { email: updateGroupDto.plId },
      });

      if (!plUser) {
        throw new NotFoundException('指定的PL用户不存在');
      }
    }

    // 校验SE用户是否存在（不再强制要求角色必须是SE）
    if (updateGroupDto.seId !== undefined && updateGroupDto.seId !== null && updateGroupDto.seId !== group.seId) {
      const seUser = await this.prisma.user.findUnique({
        where: { email: updateGroupDto.seId },
      });

      if (!seUser) {
        throw new NotFoundException('指定的SE用户不存在');
      }
    }

    // 校验属地SE用户是否存在（不强制校验角色是否为LOCAL_CHIEF_SE）
    if (updateGroupDto.localChiefSeId !== undefined && updateGroupDto.localChiefSeId !== null && updateGroupDto.localChiefSeId !== group.localChiefSeId) {
      const localChiefSeUser = await this.prisma.user.findUnique({
        where: { email: updateGroupDto.localChiefSeId },
      });

      if (!localChiefSeUser) {
        throw new NotFoundException('指定的属地SE用户不存在');
      }
    }

    // PL/SE 变更时同步成员列表
    const currentMemberEmails = new Set(group.members.map((m) => m.email));
    const newPlId = updateGroupDto.plId !== undefined ? updateGroupDto.plId : group.plId;
    const newSeId = updateGroupDto.seId !== undefined ? updateGroupDto.seId : group.seId;
    const newCoreEmails = [newPlId, newSeId].filter((e): e is string => !!e);

    let membersData: any = undefined;
    if (updateGroupDto.memberIds !== undefined) {
      // 显式指定了成员列表，完全替换（普通成员 + PL + SE 去重）
      const finalEmails = new Set<string>();
      updateGroupDto.memberIds.forEach((e) => finalEmails.add(e));
      newCoreEmails.forEach((e) => finalEmails.add(e));
      membersData = {
        set: Array.from(finalEmails).map((email) => ({ email })),
      };
    } else {
      // 未指定成员列表，只把新 PL/SE 连进来（旧的不移除）
      const toConnect = [...new Set(newCoreEmails)].filter(
        (e) => !currentMemberEmails.has(e),
      );
      membersData = {
        connect: toConnect.length > 0 ? toConnect.map((email) => ({ email })) : undefined,
      };
    }

    const updatedGroup = await this.prisma.group.update({
      where: { id },
      data: {
        name: updateGroupDto.name,
        plId: updateGroupDto.plId,
        seId: updateGroupDto.seId,
        localChiefSeId:
          updateGroupDto.localChiefSeId !== undefined
            ? updateGroupDto.localChiefSeId
            : undefined,
        xmteamId:
          updateGroupDto.xmteamId !== undefined
            ? (updateGroupDto.xmteamId === null ? null : BigInt(updateGroupDto.xmteamId))
            : undefined,
        groupNum:
          updateGroupDto.groupNum !== undefined
            ? updateGroupDto.groupNum
            : undefined,
        description: updateGroupDto.description,
        members: membersData,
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
        // 关联查询属地SE用户信息
        localChiefSe: {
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

    await this.prisma.group.delete({
      where: { id },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: currentUser.userId,
        action: 'DELETE_GROUP',
        details: `删除责任组: ${group.name}`,
      },
    });

    return { message: '删除成功' };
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

  /**
   * 搜索候选用户（用于PL/SE/属地SE字段选择）
   * 支持按工号、用户名、邮箱搜索，返回用户及其所属组信息
   * 不再限制用户角色，任何人都可以被指定为PL/SE/属地SE
   */
  async searchCandidates(keyword: string, page: number = 1, pageSize: number = 20) {
    const skip = (page - 1) * pageSize;

    // 构建搜索条件
    const where: any = {};
    if (keyword && keyword.trim()) {
      const searchKeyword = keyword.trim();
      where.OR = [
        { id: { contains: searchKeyword, mode: 'insensitive' } },
        { username: { contains: searchKeyword, mode: 'insensitive' } },
        { email: { contains: searchKeyword, mode: 'insensitive' } },
      ];
    }

    // 查询用户及其在各组中的角色信息
    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        select: {
          id: true,
          username: true,
          displayName: true,
          email: true,
          role: true,
          // 作为PL的组
          groupsAsPL: {
            select: {
              id: true,
              name: true,
            },
          },
          // 作为SE的组
          groupsAsSE: {
            select: {
              id: true,
              name: true,
            },
          },
          // 作为属地SE的组
          groupsAsLocalChiefSE: {
            select: {
              id: true,
              name: true,
            },
          },
          // 作为普通成员的组
          groupsAsMember: {
            select: {
              id: true,
              name: true,
            },
          },
        },
        skip,
        take: pageSize,
        orderBy: {
          username: 'asc',
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    // 组装返回数据，包含用户在各组中的角色信息
    const data = users.map((user) => {
      // 合并所有组信息，并标注角色
      const groups: Array<{ name: string; roleInGroup: string }> = [];

      // 作为PL的组
      user.groupsAsPL.forEach((g) => {
        groups.push({ name: g.name, roleInGroup: 'PL' });
      });

      // 作为SE的组
      user.groupsAsSE.forEach((g) => {
        groups.push({ name: g.name, roleInGroup: 'SE' });
      });

      // 作为属地SE的组
      user.groupsAsLocalChiefSE.forEach((g) => {
        groups.push({ name: g.name, roleInGroup: '属地SE' });
      });

      // 作为普通成员的组
      user.groupsAsMember.forEach((g) => {
        groups.push({ name: g.name, roleInGroup: '成员' });
      });

      return {
        email: user.email,
        username: user.username,
        id: user.id,
        role: user.role,
        groups,
      };
    });

    return {
      data,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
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
        // 关联查询属地SE用户信息，用于在成员列表中展示
        localChiefSe: {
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
    // PL和SE作为组成员展示（保留在成员列表中且不可移除）
    if (group.pl) {
      members.push({ ...group.pl, isPL: true });
    }
    if (group.se) {
      members.push({ ...group.se, isSE: true });
    }
    // 【修改】属地SE不再自动加入成员列表；属地SE是组的属性，不是组员
    // 如果属地SE同时在groupmember表中，会作为普通成员(isMember)正常展示

    // 过滤掉已在PL、SE位置的用户，避免重复
    const excludeEmails = [
      group.plId,
      group.seId,
    ].filter(Boolean);

    members.push(
      ...group.members
        .filter((m) => !excludeEmails.includes(m.email))
        .map((m) => ({ ...m, isMember: true }))
    );

    return members;
  }

  /**
   * 添加成员到责任组
   * @param id - 责任组ID
   * @param addMembersDto - 添加成员请求DTO
   * @param currentUser - 当前操作用户信息
   * @returns 更新后的责任组信息
   * @throws NotFoundException - 责任组不存在时抛出
   * @throws BadRequestException - 请求参数无效时抛出
   * @throws ForbiddenException - 用户无权限时抛出
   */
  async addMembers(id: bigint, addMembersDto: AddMembersDto, currentUser: any) {
    // 防御性检查：验证 addMembersDto 是否存在
    if (!addMembersDto) {
      throw new BadRequestException('请求体不能为空');
    }

    // 防御性检查：验证 memberIds 是否存在且为数组
    if (!addMembersDto.memberIds) {
      throw new BadRequestException('成员ID列表(memberIds)不能为空');
    }

    if (!Array.isArray(addMembersDto.memberIds)) {
      throw new BadRequestException('成员ID列表(memberIds)必须是数组格式');
    }

    // 防御性检查：验证数组不为空
    if (addMembersDto.memberIds.length === 0) {
      throw new BadRequestException('成员ID列表(memberIds)不能为空数组');
    }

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

    if (currentUser.role === 'SE') {
      if (group.seId !== currentUser.userId) {
        throw new ForbiddenException('SE只能管理自己担任SE的责任组');
      }
      return;
    }

    // 【修改】属地SE不能管理任何责任组
    // 属地SE是组的属性/负责人角色，不具备管理权限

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

  async exportExcel(query: QueryGroupDto): Promise<Buffer> {
    const where: any = {};

    const groups = await this.prisma.group.findMany({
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
        // 关联查询属地SE用户信息，用于导出Excel
        localChiefSe: {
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
      orderBy: {
        id: 'asc',
      },
    });

    const data = [
      ['名称', '所属XM团队', 'PL', 'SE', '属地SE', '组员', '描述'],
    ];

    for (const group of groups) {
      const xmteamName = group.xmteam?.name || '';
      const plDisplay = group.pl ? `${group.pl.username} ${group.pl.id}` : '';
      const seDisplay = group.se ? `${group.se.username} ${group.se.id}` : '';
      const localChiefSeDisplay = group.localChiefSe ? `${group.localChiefSe.username} ${group.localChiefSe.id}` : '';
      const membersDisplay = group.members
        .map((m) => `${m.username} ${m.id}`)
        .join('\n');

      data.push([
        group.name,
        xmteamName,
        plDisplay,
        seDisplay,
        localChiefSeDisplay,
        membersDisplay,
        group.description || '',
      ]);
    }

    const workbook = xlsx.utils.book_new();
    const worksheet = xlsx.utils.aoa_to_sheet(data);

    worksheet['!cols'] = [
      { wch: 30 },
      { wch: 25 },
      { wch: 25 },
      { wch: 25 },
      { wch: 25 },
      { wch: 40 },
      { wch: 50 },
    ];

    xlsx.utils.book_append_sheet(workbook, worksheet, 'PL组');

    return xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  }

  async downloadTemplate(): Promise<Buffer> {
    const data = [
      ['名称', '所属XM团队', 'PL', 'SE', '属地SE', '组员', '描述'],
      ['示例组1', 'XM团队1', '张三 EMP001', '李四 EMP002', '王五 EMP005', '王五 EMP003\n赵六 EMP004', '这是一个示例PL组'],
      ['示例组2', '', '', '', '', '', '只有名称必填，其他可选'],
      ['示例组3', 'XM团队2', '张三 EMP001', '', '', '', 'PL、SE和属地SE可选'],
    ];

    const workbook = xlsx.utils.book_new();
    const worksheet = xlsx.utils.aoa_to_sheet(data);

    worksheet['!cols'] = [
      { wch: 30 },
      { wch: 25 },
      { wch: 25 },
      { wch: 25 },
      { wch: 25 },
      { wch: 40 },
      { wch: 50 },
    ];

    xlsx.utils.book_append_sheet(workbook, worksheet, '导入模板');

    return xlsx.write(workbook, { type: 'buffer', bookType: 'xlsx' });
  }

  async importExcel(
    file: Express.Multer.File,
    currentUser: any,
  ): Promise<GroupImportResultDto> {
    if (
      currentUser.role !== 'ADMINISTRATOR' &&
      currentUser.role !== 'XM' &&
      currentUser.role !== 'PL'
    ) {
      throw new ForbiddenException(
        '只有ADMINISTRATOR、XM或PL角色可以导入责任组',
      );
    }

    const errors: GroupImportError[] = [];
    let successCount = 0;
    let failedCount = 0;

    try {
      const workbook = xlsx.read(file.buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      const jsonData = xlsx.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];

      if (jsonData.length < 2) {
        throw new BadRequestException('Excel文件无数据');
      }

      // 预加载所有用户、XM团队用于匹配
      const allUsers = await this.prisma.user.findMany();
      const userMap = new Map(allUsers.map((u) => [u.id, u]));
      const allXmTeams = await this.prisma.xMTeam.findMany();
      const xmTeamMap = new Map(allXmTeams.map((t) => [t.name, t]));

      const groupNameSet = new Set<string>();

      for (let i = 1; i < jsonData.length; i++) {
        const row = jsonData[i];
        if (!row || row.length === 0) {
          continue;
        }

        const rowNum = i + 1;

        try {
          const name = row[0]?.toString().trim() || '';
          const xmteamName = row[1]?.toString().trim() || '';
          const plStr = row[2]?.toString().trim() || '';
          const seStr = row[3]?.toString().trim() || '';
          const localChiefSeStr = row[4]?.toString().trim() || '';
          const membersStr = row[5]?.toString().trim() || '';
          const description = row[6]?.toString().trim() || '';

          // 验证名称
          if (!name) {
            errors.push({ row: rowNum, reason: '名称不能为空' });
            failedCount++;
            continue;
          }

          // 检查Excel内重复
          if (groupNameSet.has(name)) {
            errors.push({ row: rowNum, groupName: name, reason: 'Excel文件内责任组名称重复' });
            failedCount++;
            continue;
          }

          // 检查数据库重复
          const existingGroup = await this.prisma.group.findUnique({
            where: { name },
          });
          if (existingGroup) {
            errors.push({ row: rowNum, groupName: name, reason: '数据库中已存在该责任组名称' });
            failedCount++;
            continue;
          }

          groupNameSet.add(name);

          // 解析并验证PL
          let plId: string | null = null;
          if (plStr) {
            const plResult = this.parseUserString(plStr, userMap, null);
            if (plResult.error) {
              errors.push({ row: rowNum, groupName: name, reason: `PL${plResult.error}` });
              failedCount++;
              continue;
            }
            plId = plResult.email!;
          }

          // 解析并验证SE
          let seId: string | null = null;
          if (seStr) {
            const seResult = this.parseUserString(seStr, userMap, null);
            if (seResult.error) {
              errors.push({ row: rowNum, groupName: name, reason: `SE${seResult.error}` });
              failedCount++;
              continue;
            }
            seId = seResult.email!;
          }

          // 解析并验证属地SE（仅校验用户存在性，不强制校验角色）
          let localChiefSeId: string | null = null;
          if (localChiefSeStr) {
            const localChiefSeResult = this.parseUserString(localChiefSeStr, userMap, null);
            if (localChiefSeResult.error) {
              errors.push({ row: rowNum, groupName: name, reason: `属地SE${localChiefSeResult.error}` });
              failedCount++;
              continue;
            }
            localChiefSeId = localChiefSeResult.email!;
          }

          // 解析并验证组员
          const memberEmails: string[] = [];
          if (membersStr) {
            const memberLines = membersStr.split('\n').map(line => line.trim()).filter(Boolean);
            let memberError = false;

            for (let j = 0; j < memberLines.length; j++) {
              const memberResult = this.parseUserString(memberLines[j], userMap, null);
              if (memberResult.error) {
                errors.push({
                  row: rowNum,
                  groupName: name,
                  reason: `组员第${j + 1}行${memberResult.error}`,
                });
                memberError = true;
                break;
              }
              // 去重
              if (!memberEmails.includes(memberResult.email!)) {
                memberEmails.push(memberResult.email!);
              }
            }

            if (memberError) {
              failedCount++;
              continue;
            }
          }

          // 解析并验证XM团队
          let xmteamId: bigint | null = null;
          if (xmteamName) {
            const xmteam = xmTeamMap.get(xmteamName);
            if (!xmteam) {
              errors.push({ row: rowNum, groupName: name, reason: `XM团队"${xmteamName}"不存在` });
              failedCount++;
              continue;
            }
            xmteamId = xmteam.id;
          }

          // 创建责任组
          await this.prisma.group.create({
            data: {
              name,
              plId,
              seId,
              localChiefSeId,
              xmteamId,
              description: description || null,
              members: memberEmails.length > 0 ? {
                connect: memberEmails.map((email) => ({ email })),
              } : undefined,
            },
          });

          successCount++;
        } catch (error: any) {
          errors.push({ row: rowNum, reason: `处理失败: ${error.message}` });
          failedCount++;
        }
      }

      await this.prisma.auditLog.create({
        data: {
          userId: currentUser.userId,
          action: 'IMPORT_GROUP',
          details: `导入PL组: 成功${successCount}条, 失败${failedCount}条`,
        },
      });

      return {
        success: failedCount === 0,
        message: '导入完成',
        data: {
          total: successCount + failedCount,
          successCount,
          failedCount,
          errors,
        },
      };
    } catch (error: any) {
      throw new BadRequestException(`导入失败: ${error.message}`);
    }
  }

  private parseUserString(
    userStr: string,
    userMap: Map<string, any>,
    expectedRole: string | null,
  ): { email?: string; error?: string } {
    const parts = userStr.split(/\s+/);
    if (parts.length < 2) {
      return { error: '格式错误，应为"姓名 工号"格式（如：张三 A30000002）' };
    }

    const employeeId = parts[parts.length - 1];
    const user = userMap.get(employeeId);

    if (!user) {
      return { error: `"${userStr}"不存在（工号: ${employeeId}）` };
    }

    if (expectedRole && user.role !== expectedRole) {
      return { error: `"${userStr}"角色不是${expectedRole}` };
    }

    return { email: user.email };
  }
}
