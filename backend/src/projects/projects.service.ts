import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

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

  async findAll() {
    return this.prisma.project.findMany({
      include: {
        owner: true,
        members: true,
      },
    });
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

    // 验证负责人工号是否存在
    if (data.ownerId) {
      const user = await this.prisma.user.findUnique({
        where: { id: data.ownerId },
      });
      if (!user) {
        throw new NotFoundException('User not found');
      }
    }

    return this.prisma.project.update({
      where: { id },
      data: {
        ...data,
      },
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

  async getUserProjects(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: {
        Projects: true,
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user.Projects;
  }
}
