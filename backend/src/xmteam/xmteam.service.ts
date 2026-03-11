import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateXmTeamDto } from './dto/create-xmteam.dto.js';
import { UpdateXmTeamDto } from './dto/update-xmteam.dto.js';
import { QueryXmTeamDto } from './dto/query-xmteam.dto.js';

@Injectable()
export class XmTeamService {
  constructor(private prisma: PrismaService) {}

  async create(createXmTeamDto: CreateXmTeamDto, currentUser: any) {
    if (currentUser.role !== 'ADMINISTRATOR' && currentUser.role !== 'XM') {
      throw new ForbiddenException('只有ADMINISTRATOR或XM角色可以创建XM团队');
    }

    const existingTeam = await this.prisma.xMTeam.findUnique({
      where: { name: createXmTeamDto.name },
    });

    if (existingTeam) {
      throw new ConflictException('团队名称已存在');
    }

    if (createXmTeamDto.xmId) {
      const xmUser = await this.prisma.user.findUnique({
        where: { email: createXmTeamDto.xmId },
      });

      if (!xmUser) {
        throw new NotFoundException('指定的XM用户不存在');
      }

      if (xmUser.role !== 'XM') {
        throw new BadRequestException('指定的用户角色不是XM');
      }
    }

    const team = await this.prisma.xMTeam.create({
      data: {
        name: createXmTeamDto.name,
        xmId: createXmTeamDto.xmId,
        active: createXmTeamDto.active ?? true,
        description: createXmTeamDto.description,
      },
      include: {
        xm: {
          select: {
            id: true,
            username: true,
            displayName: true,
            email: true,
          },
        },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: currentUser.userId,
        action: 'CREATE_XMTEAM',
        details: `创建XM团队: ${team.name}`,
      },
    });

    return team;
  }

  async findAll(query: QueryXmTeamDto) {
    const page = query.page || 1;
    const pageSize = query.pageSize || 10;
    const skip = (page - 1) * pageSize;

    const where: any = {};
    if (query.active !== undefined) {
      where.active = query.active;
    }

    const [teams, total] = await Promise.all([
      this.prisma.xMTeam.findMany({
        where,
        include: {
          xm: {
            select: {
              id: true,
              username: true,
              displayName: true,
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
      this.prisma.xMTeam.count({ where }),
    ]);

    return {
      data: teams,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async findOne(id: bigint) {
    const team = await this.prisma.xMTeam.findUnique({
      where: { id },
      include: {
        xm: {
          select: {
            id: true,
            username: true,
            displayName: true,
            email: true,
          },
        },
      },
    });

    if (!team) {
      throw new NotFoundException('XM团队不存在');
    }

    return team;
  }

  async update(id: bigint, updateXmTeamDto: UpdateXmTeamDto, currentUser: any) {
    const team = await this.prisma.xMTeam.findUnique({
      where: { id },
    });

    if (!team) {
      throw new NotFoundException('XM团队不存在');
    }

    if (currentUser.role === 'ADMINISTRATOR') {
      // ADMINISTRATOR can update all teams
    } else if (currentUser.role === 'XM') {
      if (team.xmId !== currentUser.userId) {
        throw new ForbiddenException('XM只能更新自己率领的团队');
      }
    } else {
      throw new ForbiddenException('只有ADMINISTRATOR或XM角色可以更新XM团队');
    }

    if (updateXmTeamDto.name && updateXmTeamDto.name !== team.name) {
      const existingTeam = await this.prisma.xMTeam.findUnique({
        where: { name: updateXmTeamDto.name },
      });

      if (existingTeam) {
        throw new ConflictException('团队名称已存在');
      }
    }

    if (updateXmTeamDto.xmId !== undefined && updateXmTeamDto.xmId !== null) {
      const xmUser = await this.prisma.user.findUnique({
        where: { email: updateXmTeamDto.xmId },
      });

      if (!xmUser) {
        throw new NotFoundException('指定的XM用户不存在');
      }

      if (xmUser.role !== 'XM') {
        throw new BadRequestException('指定的用户角色不是XM');
      }
    }

    const updatedTeam = await this.prisma.xMTeam.update({
      where: { id },
      data: {
        name: updateXmTeamDto.name,
        xmId: updateXmTeamDto.xmId,
        active: updateXmTeamDto.active,
        description: updateXmTeamDto.description,
      },
      include: {
        xm: {
          select: {
            id: true,
            username: true,
            displayName: true,
            email: true,
          },
        },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: currentUser.userId,
        action: 'UPDATE_XMTEAM',
        details: `更新XM团队: ${updatedTeam.name}`,
      },
    });

    return updatedTeam;
  }

  async remove(id: bigint, currentUser: any) {
    const team = await this.prisma.xMTeam.findUnique({
      where: { id },
    });

    if (!team) {
      throw new NotFoundException('XM团队不存在');
    }

    if (currentUser.role === 'ADMINISTRATOR') {
      // ADMINISTRATOR can delete all teams
    } else if (currentUser.role === 'XM') {
      if (team.xmId !== currentUser.userId) {
        throw new ForbiddenException('XM只能删除自己率领的团队');
      }
    } else {
      throw new ForbiddenException('只有ADMINISTRATOR或XM角色可以删除XM团队');
    }

    const updatedTeam = await this.prisma.xMTeam.update({
      where: { id },
      data: {
        active: false,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        userId: currentUser.userId,
        action: 'DELETE_XMTEAM',
        details: `删除XM团队: ${team.name}`,
      },
    });

    return updatedTeam;
  }

  async getXmUsers() {
    const xmUsers = await this.prisma.user.findMany({
      where: {
        role: 'XM',
      },
      select: {
        id: true,
        username: true,
        displayName: true,
        email: true,
        department: true,
        xmTeams: {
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

    return xmUsers.map((user) => ({
      ...user,
      teams: user.xmTeams,
    }));
  }
}
