import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { QueryProjectDto, QueryProjectMRDto } from './dto/query-project.dto.js';

@Injectable()
export class ProjectsService {
  constructor(private prisma: PrismaService) {}

  async create(data: any) {
    return this.prisma.project.create({
      data: {
        name: data.name,
        description: data.description,
        ownerId: data.ownerId,
      },
      include: {
        owner: true,
        members: true,
      },
    });
  }

  async findAll(query: QueryProjectDto) {
    const page = query.page || 1;
    const pageSize = query.pageSize || 10;
    const skip = (page - 1) * pageSize;

    const where = query.status ? { status: query.status } : {};

    const [projects, total, inactiveProjects, activeProjects] = await Promise.all([
      this.prisma.project.findMany({
        where,
        include: {
          owner: true,
          _count: {
            select: { members: true, MRRecord: true }
          }
        },
        skip,
        take: pageSize,
        orderBy: { id: 'desc' },
      }),
      this.prisma.project.count({ where }),
      this.prisma.project.count({
        where: { status: 'INACTIVE' }
      }),
      this.prisma.project.count({
        where: { status: 'ACTIVE' }
      }),
    ]);

    return {
      data: projects.map(p => ({
        ...p,
        mrCount: p._count.MRRecord,
        memberCount: p._count.members,
      })),
      total,
      inactiveProjects,
      activeProjects,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async findOne(id: bigint) {
    const project = await this.prisma.project.findUnique({
      where: { id },
      include: {
        owner: true,
        members: true,
      },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    return project;
  }

  async update(id: bigint, data: any) {
    const project = await this.prisma.project.findUnique({ where: { id } });
    if (!project) {
      throw new NotFoundException('Project not found');
    }

    // 如果提供了ownerId，使用email查询用户（因为ownerId关联的是User的email字段）
    if (data.ownerId) {
      const user = await this.prisma.user.findUnique({
        where: { email: data.ownerId },
      });
      if (!user) {
        throw new NotFoundException('User not found');
      }
    }

    // 构建更新数据对象
    const updateData: any = {};
    if (data.name !== undefined) updateData.name = data.name;
    if (data.description !== undefined) updateData.description = data.description;
    if (data.status !== undefined) updateData.status = data.status;
    if (data.ownerId !== undefined) updateData.ownerId = data.ownerId;

    return this.prisma.project.update({
      where: { id },
      data: updateData,
      include: {
        owner: true,
        members: true,
      },
    });
  }

  async remove(id: bigint) {
    const project = await this.prisma.project.findUnique({ where: { id } });
    if (!project) {
      throw new NotFoundException('Project not found');
    }

    // 检查项目关联的MR数量
    const mrCount = await this.prisma.mRRecord.count({
      where: { projectId: id },
    });

    if (mrCount > 0) {
      throw new BadRequestException(
        `无法删除项目，该项目关联了 ${mrCount} 个MR记录，请先处理相关MR后再删除项目`
      );
    }

    return this.prisma.project.delete({
      where: { id },
    });
  }

  async addMember(projectId: bigint, userId: string) {
    return this.prisma.project.update({
      where: { id: projectId },
      data: {
        members: {
          connect: { id: userId },
        },
      },
    });
  }

  async removeMember(projectId: bigint, userId: string) {
    return this.prisma.project.update({
      where: { id: projectId },
      data: {
        members: {
          disconnect: { id: userId },
        },
      },
    });
  }

  async getMembers(projectId: bigint) {
    const project = await this.prisma.project.findUnique({
      where: { id: projectId },
      include: {
        members: {
          include: {
            groupsAsMember: {
              include: {
                pl: true,
                xmteam: {
                  include: {
                    xm: true,
                  },
                },
              },
            },
          },
        },
      },
    });

    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const membersWithDetails = await Promise.all(
      project.members.map(async (member) => {
        const mrCount = await this.prisma.mRRecord.count({
          where: {
            projectId: projectId,
            createdBy: member.email,
          },
        });

        const group = member.groupsAsMember[0];
        const pl = group?.pl;
        const xm = group?.xmteam?.xm;

        return {
          ...member,
          mrCount,
          pl: pl ? { username: pl.username, id: pl.id } : null,
          xm: xm ? { username: xm.username, id: xm.id } : null,
        };
      })
    );

    return membersWithDetails;
  }

  async getProjectMRs(projectId: bigint, query: QueryProjectMRDto) {
    const page = query.page || 1;
    const pageSize = query.pageSize || 10;
    const skip = (page - 1) * pageSize;

    const where = { projectId };
    const [mrs, total] = await Promise.all([
      this.prisma.mRRecord.findMany({
        where,
        include: { User: true, ReviewRecord: true },
        skip,
        take: pageSize,
        orderBy: { id: 'desc' },
      }),
      this.prisma.mRRecord.count({ where }),
    ]);

    const data = mrs.map(mr => ({
      ...mr,
      creator: mr.User,
    }));

    return { data, total, page, pageSize };
  }

  async getUserProjects(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        ownedProjects: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user.ownedProjects;
  }
}
