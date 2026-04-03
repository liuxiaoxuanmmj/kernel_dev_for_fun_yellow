import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

/**
 * 分支管理服务
 * 提供分支的增删改查及PM Owner管理功能
 */
@Injectable()
export class BranchesService {
  constructor(private prisma: PrismaService) {}

  /**
   * 创建新分支
   * @param data 分支数据，包含名称、类型、描述、Wiki地址、代码仓地址、分支名及PM Owner列表
   * @returns 创建成功的分支对象（包含PM Owner关联信息）
   */
  async create(data: {
    name: string;
    type: string;
    description?: string;
    wikiUrl?: string;
    repoUrl?: string;        // 代码仓克隆地址（SSH或HTTPS）
    branchName?: string;     // Git代码仓中的分支名
    pmOwnerIds?: string[];   // PM Owner用户邮箱列表（多选）
  }) {
    // 校验所有PM Owner是否存在
    if (data.pmOwnerIds && data.pmOwnerIds.length > 0) {
      const users = await this.prisma.user.findMany({
        where: { email: { in: data.pmOwnerIds } },
        select: { email: true },
      });
      const foundEmails = users.map(u => u.email);
      const missingEmails = data.pmOwnerIds.filter(id => !foundEmails.includes(id));
      if (missingEmails.length > 0) {
        throw new BadRequestException(`指定的PM Owner不存在: ${missingEmails.join(', ')}`);
      }
    }

    // 创建分支，同时建立PM Owner关联（通过中间表）
    const branch = await this.prisma.reviewBranch.create({
      data: {
        name: data.name,
        type: data.type as any,
        description: data.description,
        wikiUrl: data.wikiUrl,
        repoUrl: data.repoUrl,         // 代码仓地址
        branchName: data.branchName,   // Git分支名
        // 创建中间表关联记录
        pmOwners: data.pmOwnerIds ? {
          create: data.pmOwnerIds.map(email => ({
            pmOwnerId: email,
          })),
        } : undefined,
      },
      include: {
        // 关联查询PM Owner信息
        pmOwners: {
          include: {
            pmOwner: {
              select: {
                email: true,
                username: true,
                displayName: true,
              },
            },
          },
        },
      },
    });

    return branch;
  }

  /**
   * 查询分支列表（支持分页、过滤和排序）
   * @param filters 过滤和分页参数
   * @param filters.status 按单个状态过滤
   * @param filters.statuses 按多个状态过滤
   * @param filters.type 按单个类型过滤
   * @param filters.types 按多个类型过滤
   * @param filters.keyword 按关键词搜索（分支名称、描述、PM Owner用户名）
   * @param filters.page 页码，默认1
   * @param filters.pageSize 每页数量，默认10
   * @param filters.sortField 排序字段，默认 'createdAt'
   * @param filters.sortOrder 排序方向，默认 'desc'
   * @returns 分页后的分支列表数据（包含PM Owner关联信息）
   */
  async findAll(filters?: {
    status?: string;
    statuses?: string[];
    type?: string;
    types?: string[];
    keyword?: string;
    page?: number;
    pageSize?: number;
    sortField?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    const where: any = {};

    // 按单个状态过滤
    if (filters?.status) {
      where.status = filters.status as any;
    }
    // 按多个状态过滤（OR关系）
    if (filters?.statuses && filters.statuses.length > 0) {
      where.status = {
        in: filters.statuses,
      };
    }

    // 按单个类型过滤
    if (filters?.type) {
      where.type = filters.type as any;
    }
    // 按多个类型过滤（OR关系）
    if (filters?.types && filters.types.length > 0) {
      where.type = {
        in: filters.types,
      };
    }

    // 关键词搜索：支持分支名称、描述、Git分支名、PM Owner用户名和邮箱
    if (filters?.keyword && filters.keyword.trim()) {
      const keyword = filters.keyword.trim();
      where.OR = [
        { name: { contains: keyword, mode: 'insensitive' } },
        { description: { contains: keyword, mode: 'insensitive' } },
        { branchName: { contains: keyword, mode: 'insensitive' } },
        {
          // 通过中间表关联搜索PM Owner用户名
          pmOwners: {
            some: {
              pmOwner: {
                username: { contains: keyword, mode: 'insensitive' },
              },
            },
          },
        },
        {
          // 通过中间表关联搜索PM Owner邮箱
          pmOwners: {
            some: {
              pmOwner: {
                email: { contains: keyword, mode: 'insensitive' },
              },
            },
          },
        },
      ];
    }

    // 分页参数处理
    const page = filters?.page || 1;
    const pageSize = filters?.pageSize || 10;
    const skip = (page - 1) * pageSize;

    // 排序参数处理
    const sortField = filters?.sortField || 'createdAt';
    const sortOrder = filters?.sortOrder || 'desc';
    
    // 构建 orderBy 对象
    const orderBy: any = {};
    orderBy[sortField] = sortOrder;

    // 并行查询总数和分页数据
    const [total, data] = await Promise.all([
      this.prisma.reviewBranch.count({ where }),
      this.prisma.reviewBranch.findMany({
        where,
        include: {
          // 关联查询PM Owner信息
          pmOwners: {
            include: {
              pmOwner: {
                select: {
                  id: true,
                  email: true,
                  username: true,
                  displayName: true,
                },
              },
            },
          },
        },
        orderBy,
        skip,
        take: pageSize,
      }),
    ]);

    return {
      data,
      total,
      page,
      pageSize,
    };
  }

  /**
   * 根据ID查询单个分支详情
   * @param id 分支ID
   * @returns 分支详情（包含PM Owner关联信息）
   * @throws NotFoundException 分支不存在时抛出
   */
  async findOne(id: bigint) {
    const branch = await this.prisma.reviewBranch.findUnique({
      where: { id },
      include: {
        // 关联查询PM Owner信息
        pmOwners: {
          include: {
            pmOwner: {
              select: {
                email: true,
                username: true,
                displayName: true,
              },
            },
          },
        },
      },
    });

    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    return branch;
  }

  /**
   * 根据分支名称查询分支
   * @param name 分支名称
   * @returns 分支详情（包含PM Owner关联信息）
   * @throws NotFoundException 分支不存在时抛出
   */
  async findByName(name: string) {
    const branch = await this.prisma.reviewBranch.findUnique({
      where: { name },
      include: {
        pmOwners: {
          include: {
            pmOwner: {
              select: {
                email: true,
                username: true,
                displayName: true,
              },
            },
          },
        },
      },
    });

    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    return branch;
  }

  /**
   * 根据分支类型查询分支列表
   * @param type 分支类型
   * @returns 该类型下的所有分支（包含PM Owner关联信息）
   */
  async findByType(type: string) {
    const branches = await this.prisma.reviewBranch.findMany({
      where: {
        type: type as any,
      },
      include: {
        pmOwners: {
          include: {
            pmOwner: {
              select: {
                email: true,
                username: true,
                displayName: true,
              },
            },
          },
        },
      },
    });

    return branches;
  }

  /**
   * 更新分支信息
   * @param id 分支ID
   * @param data 要更新的字段（包含PM Owner列表时会先删除旧关联再创建新关联）
   * @returns 更新后的分支（包含PM Owner关联信息）
   * @throws NotFoundException 分支不存在时抛出
   */
  async update(
    id: bigint,
    data: {
      name?: string;
      type?: string;
      status?: string;
      description?: string;
      wikiUrl?: string;
      repoUrl?: string;        // 代码仓克隆地址
      branchName?: string;     // Git分支名
      pmOwnerIds?: string[];   // PM Owner用户邮箱列表（多选，更新时会替换原有列表）
    },
  ) {
    const branch = await this.prisma.reviewBranch.findUnique({ where: { id } });
    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    // 如果更新了PM Owner列表，先校验所有用户是否存在
    if (data.pmOwnerIds !== undefined) {
      if (data.pmOwnerIds.length > 0) {
        const users = await this.prisma.user.findMany({
          where: { email: { in: data.pmOwnerIds } },
          select: { email: true },
        });
        const foundEmails = users.map(u => u.email);
        const missingEmails = data.pmOwnerIds.filter(email => !foundEmails.includes(email));
        if (missingEmails.length > 0) {
          throw new BadRequestException(`指定的PM Owner不存在: ${missingEmails.join(', ')}`);
        }
      }
    }

    // 使用事务确保数据一致性
    const updatedBranch = await this.prisma.$transaction(async (tx) => {
      // 如果提供了PM Owner列表，先删除旧的关联，再创建新的
      if (data.pmOwnerIds !== undefined) {
        // 删除该分支的所有PM Owner关联
        await tx.reviewBranchPMOwner.deleteMany({
          where: { branchId: id },
        });
      }

      // 更新分支信息
      const updated = await tx.reviewBranch.update({
        where: { id },
        data: {
          name: data.name,
          type: data.type ? (data.type as any) : undefined,
          status: data.status ? (data.status as any) : undefined,
          description: data.description,
          wikiUrl: data.wikiUrl,
          repoUrl: data.repoUrl,
          branchName: data.branchName,
          // 创建新的PM Owner关联
          pmOwners: data.pmOwnerIds ? {
            create: data.pmOwnerIds.map(email => ({
              pmOwnerId: email,
            })),
          } : undefined,
        },
        include: {
          pmOwners: {
            include: {
              pmOwner: {
                select: {
                  id: true,
                  email: true,
                  username: true,
                  displayName: true,
                },
              },
            },
          },
        },
      });

      return updated;
    });

    return updatedBranch;
  }

  /**
   * 删除分支
   * @param id 分支ID
   * @returns 被删除的分支信息
   * @throws NotFoundException 分支不存在时抛出
   * @throws BadRequestException 分支被排班记录关联时抛出
   */
  async remove(id: bigint) {
    const branch = await this.prisma.reviewBranch.findUnique({
      where: { id },
    });
    
    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    // 查询是否有排班记录关联了该分支
    const relatedSchedules = await this.prisma.reviewSchedule.findMany({
      where: {
        branchIds: {
          has: id,
        },
      },
      select: {
        scheduleDate: true,
      },
    });

    if (relatedSchedules.length > 0) {
      const scheduleDates = relatedSchedules
        .map((s) => {
          const date = new Date(s.scheduleDate);
          return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
        })
        .join('、');

      throw new BadRequestException(
        `该分支已被以下排班记录关联：${scheduleDates}，请先删除相关排班记录后再删除分支`,
      );
    }

    // 删除分支（中间表记录会因onDelete: Cascade自动删除）
    const deletedBranch = await this.prisma.reviewBranch.delete({
      where: { id },
      include: {
        pmOwners: {
          include: {
            pmOwner: {
              select: {
                email: true,
                username: true,
                displayName: true,
              },
            },
          },
        },
      },
    });

    return deletedBranch;
  }

  /**
   * 更新分支状态
   * @param id 分支ID
   * @param status 新状态
   * @returns 更新后的分支（包含PM Owner关联信息）
   * @throws NotFoundException 分支不存在时抛出
   */
  async updateStatus(id: bigint, status: string) {
    const branch = await this.prisma.reviewBranch.findUnique({ where: { id } });
    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    const updatedBranch = await this.prisma.reviewBranch.update({
      where: { id },
      data: {
        status: status as any,
      },
      include: {
        pmOwners: {
          include: {
            pmOwner: {
              select: {
                email: true,
                username: true,
                displayName: true,
              },
            },
          },
        },
      },
    });

    return updatedBranch;
  }

  /**
   * 获取分支统计信息
   * 按状态分组统计分支数量
   * @returns 各状态的分支数量统计
   */
  async getStats() {
    // 使用 Prisma groupBy 按状态分组统计
    const statusCounts = await this.prisma.reviewBranch.groupBy({
      by: ['status'],
      _count: {
        status: true,
      },
    });

    // 获取总数量
    const total = await this.prisma.reviewBranch.count();

    // 转换为前端需要的格式
    const stats: Record<string, number> = {};
    for (const item of statusCounts) {
      stats[item.status] = item._count.status;
    }

    return {
      total,
      active: stats['ACTIVE'] || 0,
      inactive: stats['INACTIVE'] || 0,
    };
  }
}
