import { Injectable, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class BranchesService {
  constructor(private prisma: PrismaService) {}

  async create(data: {
    name: string;
    type: string;
    description?: string;
    pmOwnerId?: string;
    wikiUrl?: string;
  }) {
    // 如果指定了 pmOwnerId（实际上是用户邮箱），校验用户是否存在
    if (data.pmOwnerId) {
      const user = await this.prisma.user.findUnique({
        where: { email: data.pmOwnerId },  // 使用 email 查找，因为外键关联的是 User.email
      });
      if (!user) {
        throw new BadRequestException(`指定的 PM Owner (邮箱: ${data.pmOwnerId}) 不存在`);
      }
    }

    const branch = await this.prisma.reviewBranch.create({
      data: {
        name: data.name,
        type: data.type as any,
        description: data.description,
        pmOwnerId: data.pmOwnerId,
        wikiUrl: data.wikiUrl,
      },
      include: {
        User: true,
      },
    });

    // 转换字段名：User -> pmOwner
    const { User, ...rest } = branch;
    return {
      ...rest,
      pmOwner: User,
    };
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
   * @returns 分页后的分支列表数据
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

    // 关键词搜索：支持分支名称、描述、PM Owner用户名
    if (filters?.keyword && filters.keyword.trim()) {
      const keyword = filters.keyword.trim();
      where.OR = [
        { name: { contains: keyword, mode: 'insensitive' } },
        { description: { contains: keyword, mode: 'insensitive' } },
        {
          User: {
            username: { contains: keyword, mode: 'insensitive' },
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
          User: true,
        },
        orderBy,
        skip,
        take: pageSize,
      }),
    ]);

    // 转换字段名：User -> pmOwner
    const transformedData = data.map(branch => {
      const { User, ...rest } = branch;
      return {
        ...rest,
        pmOwner: User,
      };
    });

    return {
      data: transformedData,
      total,
      page,
      pageSize,
    };
  }

  async findOne(id: bigint) {
    const branch = await this.prisma.reviewBranch.findUnique({
      where: { id },
      include: {
        User: true,
      },
    });

    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    // 转换字段名：User -> pmOwner
    const { User, ...rest } = branch;
    return {
      ...rest,
      pmOwner: User,
    };
  }

  async findByName(name: string) {
    const branch = await this.prisma.reviewBranch.findUnique({
      where: { name },
      include: {
        User: true,
      },
    });

    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    // 转换字段名：User -> pmOwner
    const { User, ...rest } = branch;
    return {
      ...rest,
      pmOwner: User,
    };
  }

  async findByType(type: string) {
    const branches = await this.prisma.reviewBranch.findMany({
      where: {
        type: type as any,
      },
      include: {
        User: true,
      },
    });

    // 转换字段名：User -> pmOwner
    return branches.map(branch => {
      const { User, ...rest } = branch;
      return {
        ...rest,
        pmOwner: User,
      };
    });
  }

  async update(
    id: bigint,
    data: {
      name?: string;
      type?: string;
      status?: string;
      description?: string;
      pmOwnerId?: string;
      wikiUrl?: string;
    },
  ) {
    const branch = await this.prisma.reviewBranch.findUnique({ where: { id } });
    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    const updatedBranch = await this.prisma.reviewBranch.update({
      where: { id },
      data: {
        ...data,
        type: data.type ? (data.type as any) : undefined,
        status: data.status ? (data.status as any) : undefined,
      },
      include: {
        User: true,
      },
    });

    // 转换字段名：User -> pmOwner
    const { User, ...rest } = updatedBranch;
    return {
      ...rest,
      pmOwner: User,
    };
  }

  async remove(id: bigint) {
    const branch = await this.prisma.reviewBranch.findUnique({
      where: { id },
    });
    
    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    // 使用Prisma API查询关联的排班记录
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

    const deletedBranch = await this.prisma.reviewBranch.delete({
      where: { id },
      include: {
        User: true,
      },
    });

    // 转换字段名：User -> pmOwner
    const { User, ...rest } = deletedBranch;
    return {
      ...rest,
      pmOwner: User,
    };
  }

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
        User: true,
      },
    });

    // 转换字段名：User -> pmOwner
    const { User, ...rest } = updatedBranch;
    return {
      ...rest,
      pmOwner: User,
    };
  }

  async assignPMOwner(id: bigint, pmOwnerId: string) {
    const branch = await this.prisma.reviewBranch.findUnique({ where: { id } });
    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    const updatedBranch = await this.prisma.reviewBranch.update({
      where: { id },
      data: {
        pmOwnerId,
      },
      include: {
        User: true,
      },
    });

    // 转换字段名：User -> pmOwner
    const { User, ...rest } = updatedBranch;
    return {
      ...rest,
      pmOwner: User,
    };
  }

  async removePMOwner(id: bigint) {
    const branch = await this.prisma.reviewBranch.findUnique({ where: { id } });
    if (!branch) {
      throw new NotFoundException('Branch not found');
    }

    const updatedBranch = await this.prisma.reviewBranch.update({
      where: { id },
      data: {
        pmOwnerId: null,
      },
      include: {
        User: true,
      },
    });

    // 转换字段名：User -> pmOwner
    const { User, ...rest } = updatedBranch;
    return {
      ...rest,
      pmOwner: User,
    };
  }
}
