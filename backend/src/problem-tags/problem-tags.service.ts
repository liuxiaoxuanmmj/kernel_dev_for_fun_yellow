import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateProblemTagDto } from './dto/create-problem-tag.dto.js';
import { UpdateProblemTagDto } from './dto/update-problem-tag.dto.js';
import { QueryProblemTagDto } from './dto/query-problem-tag.dto.js';

@Injectable()
export class ProblemTagsService {
  constructor(private prisma: PrismaService) {}

  async create(createDto: CreateProblemTagDto, currentUser: any) {
    // 检查名称是否已存在
    const existing = await this.prisma.problemTag.findUnique({
      where: { name: createDto.name },
    });

    if (existing) {
      throw new ConflictException('标签名称已存在');
    }

    const tag = await this.prisma.problemTag.create({
      data: {
        name: createDto.name,
        description: createDto.description,
      },
    });

    // 记录审计日志
    await this.prisma.auditLog.create({
      data: {
        userId: currentUser.userId,
        action: 'CREATE_PROBLEM_TAG',
        details: JSON.stringify({
          action: 'CREATE_PROBLEM_TAG',
          resource: 'ProblemTag',
          resourceId: tag.id.toString(),
          changes: null,
        }),
      },
    });

    return this.formatTag(tag);
  }

  async findAll(query: QueryProblemTagDto) {
    const page = query.page ? parseInt(query.page, 10) : 1;
    const pageSize = query.pageSize ? parseInt(query.pageSize, 10) : 10;
    const skip = (page - 1) * pageSize;

    const where: any = {};
    if (query.keyword) {
      where.name = {
        contains: query.keyword,
      };
    }

    const [tags, total] = await Promise.all([
      this.prisma.problemTag.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: {
          id: 'desc',
        },
      }),
      this.prisma.problemTag.count({ where }),
    ]);

    return {
      data: tags.map((tag) => this.formatTag(tag)),
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize),
    };
  }

  async findOne(id: bigint) {
    const tag = await this.prisma.problemTag.findUnique({
      where: { id },
    });

    if (!tag) {
      throw new NotFoundException('标签不存在');
    }

    return this.formatTag(tag);
  }

  async update(id: bigint, updateDto: UpdateProblemTagDto, currentUser: any) {
    const tag = await this.prisma.problemTag.findUnique({
      where: { id },
    });

    if (!tag) {
      throw new NotFoundException('标签不存在');
    }

    // 检查新名称是否与其他标签冲突
    if (updateDto.name !== tag.name) {
      const existing = await this.prisma.problemTag.findUnique({
        where: { name: updateDto.name },
      });

      if (existing) {
        throw new ConflictException('标签名称已存在');
      }
    }

    // 计算变更字段
    const changes: Array<{ field: string; oldValue: any; newValue: any }> = [];
    if (updateDto.name !== tag.name) {
      changes.push({
        field: 'name',
        oldValue: tag.name,
        newValue: updateDto.name,
      });
    }
    if (updateDto.description !== tag.description) {
      changes.push({
        field: 'description',
        oldValue: tag.description,
        newValue: updateDto.description,
      });
    }

    const updatedTag = await this.prisma.problemTag.update({
      where: { id },
      data: {
        name: updateDto.name,
        description: updateDto.description,
      },
    });

    // 记录审计日志
    await this.prisma.auditLog.create({
      data: {
        userId: currentUser.userId,
        action: 'UPDATE_PROBLEM_TAG',
        details: JSON.stringify({
          action: 'UPDATE_PROBLEM_TAG',
          resource: 'ProblemTag',
          resourceId: updatedTag.id.toString(),
          changes,
        }),
      },
    });

    return this.formatTag(updatedTag);
  }

  async remove(id: bigint, currentUser: any) {
    const tag = await this.prisma.problemTag.findUnique({
      where: { id },
    });

    if (!tag) {
      throw new NotFoundException('标签不存在');
    }

    // 检查该标签是否被任何 MR 关联
    const mrsWithTag = await this.prisma.mRRecord.findMany({
      where: {
        problemTagIds: {
          has: id,
        },
      },
    });

    if (mrsWithTag.length > 0) {
      throw new ConflictException('标签已被评审关联，禁止删除');
    }

    await this.prisma.problemTag.delete({
      where: { id },
    });

    // 记录审计日志
    await this.prisma.auditLog.create({
      data: {
        userId: currentUser.userId,
        action: 'DELETE_PROBLEM_TAG',
        details: JSON.stringify({
          action: 'DELETE_PROBLEM_TAG',
          resource: 'ProblemTag',
          resourceId: id.toString(),
          changes: [
            { field: 'name', oldValue: tag.name, newValue: null },
            { field: 'description', oldValue: tag.description, newValue: null },
          ],
        }),
      },
    });

    return { success: true };
  }

  private formatTag(tag: any) {
    return {
      ...tag,
      id: tag.id.toString(),
    };
  }
}
