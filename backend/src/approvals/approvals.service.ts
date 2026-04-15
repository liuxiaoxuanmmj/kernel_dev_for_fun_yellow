import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Role } from '../../generated/prisma/index.js';

/**
 * 审批服务 - 处理商分评审通过后的多级审批流程
 * 
 * 业务流程：
 * 1. ReviewRecord 状态变为 COMMERCIAL_MOUSE_RELEASE_APPROVED 后，创建 ApprovalRecord
 * 2. 需要首席架构师（CHIEF_ARCHITECT）和分支 Owner（pmOwners之一）都审批通过
 * 3. 任一方拒绝，则整体状态变为 REJECTED
 * 4. 双方都通过，则整体状态变为 APPROVED
 */
@Injectable()
export class ApprovalsService {
  constructor(private prisma: PrismaService) {}

  /**
   * 从商分评审记录创建审批记录
   * 由 ReviewRecord 状态流转到 COMMERCIAL_MOUSE_RELEASE_APPROVED 时调用
   * 
   * @param reviewRecordId - 商分评审记录ID
   * @returns 创建的审批记录
   */
  async createFromReviewRecord(reviewRecordId: bigint) {
    // 查询评审记录及其关联信息
    const reviewRecord = await this.prisma.reviewRecord.findUnique({
      where: { id: reviewRecordId },
      include: {
        MRRecord: true,
        ReviewBranch: {
          include: {
            pmOwners: {
              include: {
                pmOwner: true,
              },
            },
          },
        },
      },
    });

    if (!reviewRecord) {
      throw new NotFoundException('Review record not found');
    }

    // 验证评审状态必须是商分准出通过
    if (reviewRecord.status !== 'COMMERCIAL_MOUSE_RELEASE_APPROVED') {
      throw new ForbiddenException(
        'Cannot create approval record: review status must be COMMERCIAL_MOUSE_RELEASE_APPROVED'
      );
    }

    // 提取分支 Owner IDs
    const branchOwnerIds = reviewRecord.ReviewBranch.pmOwners.map(
      (pmo) => pmo.pmOwnerId
    );

    // 创建审批记录
    return this.prisma.approvalRecord.create({
      data: {
        mrRecordId: reviewRecord.mrRecordId,
        reviewRecordId: reviewRecord.id,
        status: 'PENDING',
        branchOwnerIds,
      },
      include: {
        MRRecord: {
          include: {
            User: true,
          },
        },
        ReviewRecord: {
          include: {
            reviewers: {
              include: {
                reviewer: true,
              },
            },
            ReviewBranch: true,
          },
        },
      },
    });
  }

  /**
   * 查询所有审批记录（带详细关联数据）
   * 用于前端表格展示，支持分页和筛选
   * 
   * @param page - 页码（从1开始）
   * @param pageSize - 每页条数
   * @param filters - 筛选条件
   * @returns 审批记录列表和总数
   */
  /**
   * 查询审批记录列表（支持分页和多条件筛选）
   * 
   * [2026-04-08] 移除项目筛选功能：删除 projectIds 参数
   * 
   * 【新增】筛选功能说明：
   * 所有筛选条件均通过 Prisma 的 where 子句实现，支持多条件组合。
   * 涉及关联表的筛选使用嵌套 where 条件（MRRecord/ReviewRecord）。
   * 
   * @param page - 页码（从1开始）
   * @param pageSize - 每页条数
   * @param filters - 筛选条件对象
   * @returns 审批记录列表和总数
   */
  async findAllWithDetails(
    page: number = 1,
    pageSize: number = 10,
    filters?: {
      status?: string[];           // 审批状态筛选（PENDING/APPROVED/REJECTED）
      mrRecordIds?: string[];      // MR记录ID筛选
      // [2026-04-08] 移除项目筛选功能：删除 projectIds 参数
      createdByIds?: string[];     // 创建人筛选（通过MRRecord关联）
      branchIds?: string[];        // 分支筛选（通过ReviewRecord关联）
      reviewerIds?: string[];      // 评审人筛选（通过ReviewRecord.reviewers关联）
      architectIds?: string[];     // 首席架构师筛选（architectApproverId字段）
      ownerIds?: string[];         // 分支Owner筛选（ownerApproverId字段）
      startDate?: string;          // 开始日期（YYYY-MM-DD格式）
      endDate?: string;            // 结束日期（YYYY-MM-DD格式）
    },
    sortParams?: {
      sortField?: string;          // 排序字段
      sortOrder?: string;          // 排序方向 (asc/desc)
    }
  ) {
    const skip = (page - 1) * pageSize;

    /**
     * 【新增】构建 Prisma 筛选条件
     * 根据传入的 filters 动态构建 where 对象
     */
    const where: any = {};

    // 1. 审批状态筛选 - 直接匹配 ApprovalRecord.status 字段
    if (filters?.status && filters.status.length > 0) {
      where.status = { in: filters.status };
    }

    // 2. MR记录ID筛选 - 直接匹配 ApprovalRecord.mrRecordId 字段
    if (filters?.mrRecordIds && filters.mrRecordIds.length > 0) {
      where.mrRecordId = {
        in: filters.mrRecordIds.map(id => BigInt(id)),
      };
    }

    // [2026-04-08] 移除项目筛选功能：删除 projectIds 筛选逻辑

    // 3. 创建人筛选 - 通过 MRRecord 关联表筛选
    // ApprovalRecord -> MRRecord -> createdBy
    if (filters?.createdByIds && filters.createdByIds.length > 0) {
      where.MRRecord = {
        ...where.MRRecord,
        createdBy: { in: filters.createdByIds },
      };
    }

    // 5. 分支筛选 - 通过 ReviewRecord 关联表筛选
    // ApprovalRecord -> ReviewRecord -> branchId
    if (filters?.branchIds && filters.branchIds.length > 0) {
      where.ReviewRecord = {
        ...where.ReviewRecord,
        branchId: { in: filters.branchIds },
      };
    }

    // 6. 评审人筛选 - 通过 ReviewRecord.reviewers 多对多关联筛选
    // ApprovalRecord -> ReviewRecord -> reviewers -> reviewerId
    if (filters?.reviewerIds && filters.reviewerIds.length > 0) {
      where.ReviewRecord = {
        ...where.ReviewRecord,
        reviewers: {
          some: {
            reviewerId: { in: filters.reviewerIds },
          },
        },
      };
    }

    // 7. 首席架构师筛选 - 直接匹配 ApprovalRecord.architectApproverId 字段
    if (filters?.architectIds && filters.architectIds.length > 0) {
      where.architectApproverId = {
        in: filters.architectIds.map(id => id.toLowerCase()),
      };
    }

    // 8. 分支Owner筛选 - 直接匹配 ApprovalRecord.ownerApproverId 字段
    if (filters?.ownerIds && filters.ownerIds.length > 0) {
      where.ownerApproverId = {
        in: filters.ownerIds,
      };
    }

    // 9. 日期范围筛选 - 直接匹配 ApprovalRecord.createdAt 字段
    // 使用 gte（大于等于）和 lte（小于等于）进行范围查询
    if (filters?.startDate || filters?.endDate) {
      where.createdAt = {};
      if (filters.startDate) {
        where.createdAt.gte = new Date(filters.startDate);
      }
      if (filters.endDate) {
        where.createdAt.lte = new Date(filters.endDate);
      }
    }

    // 构建排序条件
    const orderBy: any = {}
    if (sortParams?.sortField) {
      // 用户通过表头指定了排序字段，优先按用户选择排序
      orderBy[sortParams.sortField] = sortParams.sortOrder === 'asc' ? 'asc' : 'desc'
    } else {
      // 【默认排序】用户未指定排序字段时，按主键 id 降序排列（后创建的放前面）
      orderBy.id = 'desc'
    }

    const [list, total] = await Promise.all([
      this.prisma.approvalRecord.findMany({
        where,
        skip,
        take: pageSize,
        include: {
          MRRecord: {
            include: {
              User: true,
            },
          },
          ReviewRecord: {
            include: {
              reviewers: {
                include: {
                  reviewer: true,
                },
              },
              ReviewBranch: true,
            },
          },
          ArchitectUser: true,
          OwnerUser: true,
        },
        orderBy,
      }),
      this.prisma.approvalRecord.count({ where }),
    ]);

    // 获取每个 reviewRecordId 对应的历史记录数量
    const reviewRecordIds = list
      .map(a => a.reviewRecordId)
      .filter((id): id is bigint => id !== null && id !== undefined);
    
    const historyCounts = await this.prisma.approvalRecord.groupBy({
      by: ['reviewRecordId'],
      where: {
        reviewRecordId: {
          in: reviewRecordIds,
        },
      },
      _count: {
        reviewRecordId: true,
      },
    });

    // 构建 reviewRecordId -> count 的映射
    const countMap = new Map<string, number>();
    for (const item of historyCounts) {
      if (item.reviewRecordId !== null) {
        countMap.set(item.reviewRecordId.toString(), item._count.reviewRecordId);
      }
    }

    // 为每个审批记录添加历史记录数量
    const listWithCount = list.map(approval => ({
      ...approval,
      historyCount: approval.reviewRecordId 
        ? (countMap.get(approval.reviewRecordId.toString()) || 0)
        : 0,
    }));
    
    return { list: listWithCount, total };
  }

  /**
   * 根据ID查询单个审批记录（带详细关联数据）
   * 
   * @param id - 审批记录ID
   * @returns 审批记录详情
   */
  async findOneWithDetails(id: bigint) {
    const approval = await this.prisma.approvalRecord.findUnique({
      where: { id },
      include: {
        MRRecord: {
          include: {
            User: true,
          },
        },
        ReviewRecord: {
          include: {
            reviewers: {
              include: {
                reviewer: true,
              },
            },
            ReviewBranch: true,
          },
        },
        ArchitectUser: true,
        OwnerUser: true,
      },
    });

    if (!approval) {
      throw new NotFoundException('Approval record not found');
    }

    return approval;
  }

  /**
   * 审批操作（批准或拒绝）
   * 首席架构师或分支Owner调用此方法来审批
   * 
   * 状态流转规则：
   * - 拒绝：任一方拒绝，整体状态立即变为 REJECTED
   * - 通过：单方通过后状态仍为 PENDING，双方都通过后才变为 APPROVED
   * 
   * @param id - 审批记录ID
   * @param userId - 当前用户ID
   * @param userRole - 当前用户角色
   * @param data - 审批数据 { approve: boolean, comments?: string }
   * @returns 更新后的审批记录
   */
  async review(
    id: bigint,
    userId: string,
    userRole: Role,
    data: { approve: boolean; comments?: string }
  ) {
    // 查询审批记录
    const approval = await this.prisma.approvalRecord.findUnique({
      where: { id },
    });

    if (!approval) {
      throw new NotFoundException('Approval record not found');
    }

    // 已完成的审批不能再操作
    if (approval.status === 'APPROVED' || approval.status === 'REJECTED') {
      throw new ForbiddenException('This approval record has been finalized');
    }

    // 判断用户角色并执行相应审批逻辑
    const isArchitect = userRole === 'CHIEF_ARCHITECT';
    const isOwner = approval.branchOwnerIds.includes(userId);

    if (!isArchitect && !isOwner) {
      throw new ForbiddenException(
        'You do not have permission to review this record'
      );
    }

    // 构建更新数据
    const updateData: any = {};
    let newStatus: string | undefined;

    if (isArchitect) {
      // 检查架构师是否已审批
      if (approval.architectApproverId !== null) {
        throw new ForbiddenException('You have already reviewed this record');
      }

      // 更新架构师审批信息
      updateData.architectApproverId = userId;
      updateData.architectApproved = data.approve;
      updateData.architectComments = data.comments || null;
      updateData.architectReviewedAt = new Date();

      // 计算新状态
      newStatus = this.calculateStatus(
        data.approve,
        approval.ownerApproved,
        true // 架构师刚审批
      );
    } else if (isOwner) {
      // 检查Owner是否已审批
      if (approval.ownerApproverId !== null) {
        throw new ForbiddenException('You have already reviewed this record');
      }

      // 更新Owner审批信息
      updateData.ownerApproverId = userId;
      updateData.ownerApproved = data.approve;
      updateData.ownerComments = data.comments || null;
      updateData.ownerReviewedAt = new Date();

      // 计算新状态
      newStatus = this.calculateStatus(
        data.approve,
        approval.architectApproved,
        false // Owner刚审批
      );
    }

    // 更新状态
    if (newStatus) {
      updateData.status = newStatus;
    }

    // 执行更新
    return this.prisma.approvalRecord.update({
      where: { id },
      data: updateData,
      include: {
        MRRecord: {
          include: {
            User: true,
          },
        },
        ReviewRecord: {
          include: {
            reviewers: {
              include: {
                reviewer: true,
              },
            },
            ReviewBranch: true,
          },
        },
        ArchitectUser: true,
        OwnerUser: true,
      },
    });
  }

  /**
   * 计算审批状态
   * 
   * 规则：
   * - 任一方拒绝 → REJECTED
   * - 双方都通过 → APPROVED
   * - 其他情况 → PENDING
   * 
   * @param currentApproved - 当前审批人的审批结果
   * @param otherApproved - 另一方的审批结果（可能为null）
   * @param isArchitectReviewing - 是否是架构师在审批
   * @returns 新的状态
   */
  private calculateStatus(
    currentApproved: boolean,
    otherApproved: boolean | null,
    isArchitectReviewing: boolean
  ): string {
    // 任一方拒绝，整体拒绝
    if (!currentApproved) {
      return 'REJECTED';
    }

    // 当前通过了，检查另一方
    if (otherApproved === true) {
      // 另一方也已通过，整体通过
      return 'APPROVED';
    } else if (otherApproved === false) {
      // 另一方已拒绝（理论上不会走到这里，因为拒绝时就已经返回了）
      return 'REJECTED';
    } else {
      // 另一方还未审批，保持待审批
      return 'PENDING';
    }
  }

  /**
   * 获取当前用户在指定审批记录中的权限信息
   * 用于前端判断显示哪些操作按钮
   * 
   * @param approval - 审批记录
   * @param userId - 当前用户ID
   * @param userRole - 当前用户角色
   * @returns 权限对象 { asArchitect: boolean, asOwner: boolean }
   */
  getUserPermissions(
    approval: {
      architectApproverId: string | null;
      ownerApproverId: string | null;
      branchOwnerIds: string[];
      status: string;
    },
    userId: string,
    userRole: Role
  ): { asArchitect: boolean; asOwner: boolean } {
    // 已完成的审批不能再操作
    if (approval.status === 'APPROVED' || approval.status === 'REJECTED') {
      return { asArchitect: false, asOwner: false };
    }

    // 判断是否可以作为架构师审批
    const asArchitect =
      userRole === 'CHIEF_ARCHITECT' && approval.architectApproverId === null;

    // 判断是否可以作为Owner审批
    const asOwner =
      approval.branchOwnerIds.includes(userId) &&
      approval.ownerApproverId === null;

    return { asArchitect, asOwner };
  }

  /**
   * 获取指定 ReviewRecord 的所有历史审批记录
   * 用于前端展开显示同一商分评审记录的多级审批历史
   * 
   * @param reviewRecordId - 商分评审记录ID
   * @returns 该评审记录关联的所有审批记录（按时间倒序，最新的在前）
   */
  async findHistoryByReviewRecordId(reviewRecordId: bigint) {
    return this.prisma.approvalRecord.findMany({
      where: { reviewRecordId },
      include: {
        MRRecord: {
          include: {
            User: true,
          },
        },
        ReviewRecord: {
          include: {
            reviewers: {
              include: {
                reviewer: true,
              },
            },
            ReviewBranch: true,
          },
        },
        ArchitectUser: true,
        OwnerUser: true,
      },
      orderBy: {
        createdAt: 'desc', // 按时间倒序，最新的在前
      },
    });
  }

  // ==================== 以下方法保留用于兼容性 ====================

  /**
   * @deprecated 使用 createFromReviewRecord 替代
   */
  async create(data: {
    mrRecordId: bigint;
    reviewRecordId?: bigint;
    approverId?: string;
    status?: string;
    comments?: string;
  }) {
    return this.prisma.approvalRecord.create({
      data: {
        mrRecordId: data.mrRecordId,
        reviewRecordId: data.reviewRecordId ?? 0n,
        status: (data.status as any) || 'PENDING',
      },
    });
  }

  /**
   * @deprecated 使用 findAllWithDetails 替代
   */
  async findAll(filters?: {
    mrRecordId?: bigint;
    reviewRecordId?: bigint;
    status?: string;
  }) {
    const where: any = {};

    if (filters?.mrRecordId) {
      where.mrRecordId = filters.mrRecordId;
    }

    if (filters?.reviewRecordId) {
      where.reviewRecordId = filters.reviewRecordId;
    }

    if (filters?.status) {
      where.status = filters.status as any;
    }

    return this.prisma.approvalRecord.findMany({
      where,
      include: {
        MRRecord: {
          include: {
            User: true,
          },
        },
        ReviewRecord: {
          include: {
            reviewers: {
              include: {
                reviewer: true,
              },
            },
            ReviewBranch: true,
          },
        },
        ArchitectUser: true,
        OwnerUser: true,
      },
    });
  }

  /**
   * @deprecated 使用 findOneWithDetails 替代
   */
  async findOne(id: bigint) {
    return this.findOneWithDetails(id);
  }

  async remove(id: bigint) {
    const approval = await this.prisma.approvalRecord.findUnique({
      where: { id },
    });
    if (!approval) {
      throw new NotFoundException('Approval record not found');
    }

    return this.prisma.approvalRecord.delete({
      where: { id },
    });
  }
}
