/**
 * 准出版本服务
 *
 * 核心业务逻辑：
 * 1. 创建准出版本
 *    - 前置校验：所有MR必须处于 MOUSE_REVIEW_APPROVED 或 REVIEW_WITH_MOUSE_ONLY 状态
 *    - 主干准出：
 *      * 仅 MOUSE_REVIEW_APPROVED 状态的MR创建商分评审
 *      * REVIEW_WITH_MOUSE_ONLY 状态的MR不创建商分评审
 *      * 商分评审创建规则：无评审或评审被拒绝时创建新评审，已有待评审或通过评审时跳过
 *    - 商分准出：更新MR状态，创建ApprovalRecord
 * 2. 查询准出版本列表和详情
 * 3. MR状态实时计算（多版本冲突处理）
 */
import { Injectable, BadRequestException, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateExportVersionDto } from './dto/create-export-version.dto.js';
import {
  ExportStatus,
  BranchType,
  ReviewStatus,
} from '../../generated/prisma/index.js';

@Injectable()
export class ExportVersionService {
  constructor(private prisma: PrismaService) {}

  /**
   * 判断是否为商分准出
   *
   * 通过branchType判断准出类型：
   * - COMMERCIAL: 商分准出
   * - 其他: 主干准出
   */
  private isCommercialExport(branchType: BranchType): boolean {
    return branchType === BranchType.COMMERCIAL;
  }

  /**
   * 创建准出版本
   *
   * 主要流程：
   * 1. 校验MR链接
   * 2. 前置校验：所有MR必须处于 MOUSE_REVIEW_APPROVED 或 REVIEW_WITH_MOUSE_ONLY 状态
   * 3. 创建ExportVersion记录
   * 4. 创建ExportVersionMRRecord关联
   * 5. 根据准出类型执行状态流转
   * 6. 返回完整数据
   *
   * @param dto 创建参数
   * @param reviewerEmail 评审人邮箱
   * @returns 创建的准出版本详情
   */
  async create(dto: CreateExportVersionDto, reviewerEmail: string) {
    const {
      branchType,
      exportStatus,
      versionLink,
      remark,
      reviewComments,
      allowedMrUrls: rawAllowedMrUrls = [],
      rejectedMrUrls: rawRejectedMrUrls = [],
    } = dto;

    // 【修复】对输入的 MR URL 列表去重，防止重复 MR 触发数据库唯一约束冲突
    const allowedMrUrls = [...new Set(rawAllowedMrUrls)];
    const rejectedMrUrls = [...new Set(rawRejectedMrUrls)];

    // 1. 校验至少有一个MR
    const allMrUrls = [...new Set([...allowedMrUrls, ...rejectedMrUrls])];
    if (allMrUrls.length === 0) {
      throw new BadRequestException('请至少输入一个MR的链接');
    }

    // 【新增】部分准出时，校验允许和拒绝列表不能包含相同的 MR
    if (exportStatus === ExportStatus.PARTIAL_ALLOWED) {
      const duplicatedUrls = allowedMrUrls.filter((url) => rejectedMrUrls.includes(url));
      if (duplicatedUrls.length > 0) {
        throw new BadRequestException(
          `MR ${duplicatedUrls.join(', ')} 在允许和拒绝列表中重复，需要用户确认`,
        );
      }
    }

    // 2. 通过MR链接匹配对应的MR记录
    const mrRecords = await this.findMRsByUrls(allMrUrls);

    // 检查是否有未找到的MR
    const foundUrls = new Set(mrRecords.map((mr) => mr.mrUrl));
    const notFoundUrls = allMrUrls.filter((url) => !foundUrls.has(url));
    if (notFoundUrls.length > 0) {
      throw new BadRequestException(
        `以下MR链接未找到对应的记录：${notFoundUrls.join(', ')}`,
      );
    }

    // 3. 【新增】前置校验：根据准出类型校验MR状态
    await this.validateMRReviewStatus(mrRecords, branchType);

    // 4. 创建ExportVersion记录
    const exportVersion = await this.prisma.exportVersion.create({
      data: {
        branchType,
        exportStatus,
        versionLink,
        remark,
        reviewComments:
          exportStatus !== ExportStatus.ALL_ALLOWED ? reviewComments : null,
        reviewedBy: reviewerEmail,
        reviewedAt: new Date(),
      },
    });

    // 5. 创建ExportVersionMRRecord关联
    const mrRelations = allMrUrls.map((url) => {
      const mr = mrRecords.find((m) => m.mrUrl === url)!;
      const isAllowed = allowedMrUrls.includes(url);
      return {
        exportVersionId: exportVersion.id,
        mrRecordId: mr.id,
        allowExport: isAllowed,
      };
    });

    await this.prisma.exportVersionMRRecord.createMany({
      data: mrRelations,
    });

    // 6. 根据准出类型执行状态流转
    if (this.isCommercialExport(branchType)) {
      // 商分准出
      await this.handleCommercialExport(
        mrRecords,
        allowedMrUrls,
        rejectedMrUrls,
        exportStatus,
      );
    } else {
      // 主干准出
      await this.handleMainExport(
        mrRecords,
        allowedMrUrls,
        rejectedMrUrls,
        exportStatus,
      );
    }

    // 7. 返回完整数据
    return this.findOne(exportVersion.id);
  }

  /**
   * 评审状态中文映射表
   */
  private readonly reviewStatusChineseMap: Record<string, string> = {
    PENDING: '待评审',
    MOUSE_REVIEW_APPROVED: '小白鼠评审通过',
    MOUSE_REVIEW_REJECTED: '小白鼠评审拒绝',
    REVIEW_WITH_MOUSE_ONLY: '评审仅带小白鼠',
    MOUSE_WAIT_RELEASE: '主干小白鼠待准出',
    MOUSE_RELEASE_REJECTED: '主干小白鼠准出拒绝',
    MOUSE_RELEASE_APPROVED: '主干小白鼠准出通过',
    MOUSE_RELEASE_PARTIAL_APPROVED: '主干小白鼠准出部分通过',
    COMMERCIAL_PENDING: '商分待评审',
    COMMERCIAL_REVIEW_APPROVED: '商分评审通过',
    COMMERCIAL_REVIEW_REJECTED: '商分评审拒绝',
    COMMERCIAL_REVIEW_PARTIAL_APPROVED: '商分评审部分通过',
    COMMERCIAL_MOUSE_WAIT_RELEASE: '商分小白鼠待准出',
    COMMERCIAL_MOUSE_RELEASE_REJECTED: '商分小白鼠准出拒绝',
    COMMERCIAL_MOUSE_RELEASE_APPROVED: '商分小白鼠准出通过',
    COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED: '商分小白鼠部分准出通过',
    ARCHIVED: '已归档',
  };

  /**
   * 获取评审状态的中文描述
   * @param status 评审状态英文值
   * @returns 中文描述
   */
  private getChineseStatus(status: string): string {
    return this.reviewStatusChineseMap[status] || status;
  }

  /**
   * 【修复】前置校验：根据准出类型校验MR状态
   *
   * 校验规则：
   * - 主干准出：MR的主干评审状态必须是 MOUSE_REVIEW_APPROVED 或 REVIEW_WITH_MOUSE_ONLY
   * - 商分准出：MR的商分评审状态必须是 COMMERCIAL_REVIEW_APPROVED 或 COMMERCIAL_REVIEW_PARTIAL_APPROVED
   *
   * @param mrRecords MR记录列表
   * @param branchType 准出类型（主干或商分）
   * @throws BadRequestException 当存在不符合条件的MR时抛出
   */
  private async validateMRReviewStatus(mrRecords: any[], branchType: BranchType) {
    const isCommercial = this.isCommercialExport(branchType);

    for (const mr of mrRecords) {
      if (isCommercial) {
        // 【修复】商分准出：检查MR的商分评审状态
        // [2026-04-23] 扩展有效状态，允许已准出（APPROVED/REJECTED）的MR再次参与准出，
        // 以便产生 COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED 状态（历史有通过+当前拒绝）
        const validCommercialStatuses = [
          ReviewStatus.COMMERCIAL_REVIEW_APPROVED,
          ReviewStatus.COMMERCIAL_REVIEW_PARTIAL_APPROVED,
          ReviewStatus.COMMERCIAL_MOUSE_RELEASE_APPROVED,
          ReviewStatus.COMMERCIAL_MOUSE_RELEASE_REJECTED,
          ReviewStatus.COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED,
        ] as string[];

        if (!validCommercialStatuses.includes(mr.reviewStatus)) {
          const currentStatusChinese = this.getChineseStatus(mr.reviewStatus);
          throw new BadRequestException(
            `MR ${mr.mrUrl} 的商分评审状态为"${currentStatusChinese}"，无法加入商分准出。仅允许状态为"商分评审通过"或"商分评审部分通过"的MR`
          );
        }
      } else {
        // 【保留】主干准出：检查主干评审记录状态
        const mainReview = await this.prisma.reviewRecord.findFirst({
          where: {
            mrRecordId: mr.id,
            branchType: BranchType.HIONE_MAIN,
          },
          orderBy: {
            createdAt: 'desc', // 取最新的评审记录
          },
        });

        if (!mainReview) {
          throw new BadRequestException(
            `MR ${mr.mrUrl} 没有主干评审记录，无法加入准出`
          );
        }

        // 只允许 MOUSE_REVIEW_APPROVED 或 REVIEW_WITH_MOUSE_ONLY 状态的MR
        const validStatusValues = [
          ReviewStatus.MOUSE_REVIEW_APPROVED,
          ReviewStatus.REVIEW_WITH_MOUSE_ONLY,
        ] as string[];

        if (!validStatusValues.includes(mainReview.status)) {
          const currentStatusChinese = this.getChineseStatus(mainReview.status);
          throw new BadRequestException(
            `MR ${mr.mrUrl} 的主干评审状态为"${currentStatusChinese}"，无法加入准出。仅允许状态为"小白鼠评审通过"或"评审仅带小白鼠"的MR`
          );
        }
      }
    }
  }

  /**
   * 通过MR链接查找MR记录
   *
   * 使用精确匹配查询MRRecord.mrUrl
   *
   * @param urls MR链接数组
   * @returns 匹配的MR记录列表
   */
  private async findMRsByUrls(urls: string[]) {
    return this.prisma.mRRecord.findMany({
      where: {
        mrUrl: {
          in: urls,
        },
      },
    });
  }

  /**
   * 处理主干准出的状态流转
   *
   * 流程：
   * 1. 更新各MR的状态（准出/拒绝），结合历史准出记录计算最终状态
   * 2. 仅 MOUSE_REVIEW_APPROVED 状态的准出MR创建商分评审
   * 3. REVIEW_WITH_MOUSE_ONLY 状态的准出MR不创建商分评审
   * 4. 商分评审创建规则：
   *    - 该商分分支无评审记录 → 创建新评审
   *    - 该商分分支有评审记录且状态为 REJECTED → 创建新评审（重新评审）
   *    - 该商分分支有评审记录且状态为 PENDING 或 APPROVED → 跳过（不创建）
   *
   * @param mrRecords 所有关联的MR记录
   * @param allowedMrUrls 准出的MR链接
   * @param rejectedMrUrls 拒绝的MR链接
   * @param exportStatus 准出结果
   */
  private async handleMainExport(
    mrRecords: any[],
    allowedMrUrls: string[],
    rejectedMrUrls: string[],
    exportStatus: ExportStatus,
  ) {
    const allowedMrIds = mrRecords
      .filter((mr) => allowedMrUrls.includes(mr.mrUrl))
      .map((mr) => mr.id);
    const rejectedMrIds = mrRecords
      .filter((mr) => rejectedMrUrls.includes(mr.mrUrl))
      .map((mr) => mr.id);

    // 1. 更新各MR的状态（结合历史准出记录计算最终状态）
    for (const mr of mrRecords) {
      const isAllowed = allowedMrUrls.includes(mr.mrUrl);
      // 【修改】结合历史记录计算MR主干准出状态
      const newStatus = await this.calculateMRMainExportStatus(mr.id, isAllowed);

      await this.prisma.mRRecord.update({
        where: { id: mr.id },
        data: { reviewStatus: newStatus },
      });
    }

    // 2. 为准出的MR创建商分评审记录（REVIEW_WITH_MOUSE_ONLY除外）
    if (
      exportStatus === ExportStatus.ALL_ALLOWED ||
      exportStatus === ExportStatus.PARTIAL_ALLOWED
    ) {
      for (const mr of mrRecords) {
        if (!allowedMrUrls.includes(mr.mrUrl)) continue;

        // 获取该MR的主干评审记录以确认状态
        const mainReview = await this.prisma.reviewRecord.findFirst({
          where: {
            mrRecordId: mr.id,
            branchType: BranchType.HIONE_MAIN,
          },
          orderBy: {
            createdAt: 'desc',
          },
        });

        // 仅 MOUSE_REVIEW_APPROVED 状态创建商分评审
        // REVIEW_WITH_MOUSE_ONLY 不创建商分评审
        if (mainReview?.status !== ReviewStatus.MOUSE_REVIEW_APPROVED) {
          continue;
        }

        // 【修改】使用新的商分评审创建逻辑
        await this.createCommercialReviewRecordsWithCheck(mr);
      }
    }
  }

  /**
   * 【新增】计算MR主干准出状态（结合历史准出记录）
   *
   * 状态计算规则：
   * - 从未准出过（当前准出是首次）：
   *   * 当前准出 → MOUSE_RELEASE_APPROVED
   *   * 当前不准出 → MOUSE_RELEASE_REJECTED
   * - 历史有准出记录：
   *   * 历史上全部准出过，当前不准出 → MOUSE_RELEASE_REJECTED
   *   * 历史上全部拒绝过，当前准出 → MOUSE_RELEASE_APPROVED
   *   * 历史上部分准出过，当前准出 → MOUSE_RELEASE_APPROVED
   *   * 历史上部分准出过，当前不准出 → MOUSE_RELEASE_PARTIAL_APPROVED
   *
   * 【优先级调整】
   * - 如果存在状态为 COMMERCIAL_PENDING 的商分ReviewRecord，则优先返回 COMMERCIAL_PENDING
   * - 这意味着只要MR还在等待商分评审，无论主干准出历史如何，都显示"商分待评审"
   * - 只有当所有商分ReviewRecord都不是 COMMERCIAL_PENDING 时，才按主干准出历史计算
   *
   * @param mrId MR记录ID
   * @param currentAllowed 当前是否准出
   * @returns 计算后的MR状态
   */
  private async calculateMRMainExportStatus(
    mrId: bigint,
    currentAllowed: boolean,
  ): Promise<ReviewStatus> {
    // [2026-04-22] 修复：MR已进入商分阶段时，主干准出不再覆盖状态
    // 先获取MR当前状态，如果已处于任何商分阶段，保持当前状态不变
    const mr = await this.prisma.mRRecord.findUnique({
      where: { id: mrId },
      select: { reviewStatus: true },
    });

    const commercialStatuses = [
      'COMMERCIAL_PENDING',
      'COMMERCIAL_REVIEW_APPROVED',
      'COMMERCIAL_REVIEW_PARTIAL_APPROVED',
      'COMMERCIAL_REVIEW_REJECTED',
      'COMMERCIAL_MOUSE_WAIT_RELEASE',
      'COMMERCIAL_MOUSE_RELEASE_APPROVED',
      'COMMERCIAL_MOUSE_RELEASE_REJECTED',
      'COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED',
    ];

    if (commercialStatuses.includes(mr?.reviewStatus || '')) {
      return mr!.reviewStatus as ReviewStatus;
    }

    // 【保留】检查是否存在商分待评审的ReviewRecord
    // 优先级：只要有商分待评审，MR状态就应该是商分待评审，不受主干准出历史影响
    const hasPendingCommercialReview = await this.prisma.reviewRecord.findFirst({
      where: {
        mrRecordId: mrId,
        branchType: BranchType.COMMERCIAL,
        status: ReviewStatus.COMMERCIAL_PENDING,
      },
    });

    // 如果存在商分待评审的ReviewRecord，优先返回商分待评审状态
    if (hasPendingCommercialReview) {
      return ReviewStatus.COMMERCIAL_PENDING;
    }

    // 查询历史所有包含此MR的准出版本记录（排除当前正在创建的）
    const historicalRecords = await this.prisma.exportVersionMRRecord.findMany({
      where: {
        mrRecordId: mrId,
        exportVersion: {
          branchType: {
            not: BranchType.COMMERCIAL, // 只考虑主干准出
          },
        },
      },
      include: {
        exportVersion: true,
      },
    });

    // 历史上是否有过准出
    const hasHistoricalApproved = historicalRecords.some((r) => r.allowExport);
    // 历史上是否有过拒绝
    const hasHistoricalRejected = historicalRecords.some((r) => !r.allowExport);

    if (currentAllowed) {
      // 当前准出
      if (hasHistoricalRejected) {
        // 历史上曾有拒绝，现在准出 → 部分准出
        return ReviewStatus.MOUSE_RELEASE_PARTIAL_APPROVED;
      } else {
        // 历史上全部准出（或无历史），现在准出 → 全部准出
        return ReviewStatus.MOUSE_RELEASE_APPROVED;
      }
    } else {
      // 当前不准出
      if (hasHistoricalApproved) {
        // 历史上曾有过准出，现在不准出 → 部分准出
        return ReviewStatus.MOUSE_RELEASE_PARTIAL_APPROVED;
      } else {
        // 历史上全部拒绝（或无历史），现在不准出 → 全部拒绝
        return ReviewStatus.MOUSE_RELEASE_REJECTED;
      }
    }
  }

  /**
   * 【新增】创建商分评审记录（带状态检查）
   *
   * 创建规则：
   * - MR的每个商分分支独立检查
   * - 该商分分支无评审记录 → 创建新评审（COMMERCIAL_PENDING）
   * - 该商分分支有评审记录且状态为 COMMERCIAL_REVIEW_REJECTED → 创建新评审（COMMERCIAL_PENDING）
   * - 该商分分支有评审记录且状态为 COMMERCIAL_PENDING 或 COMMERCIAL_REVIEW_APPROVED → 跳过（不创建）
   * - 【新增】只要有新的商分评审创建，将MR状态更新为商分待评审（COMMERCIAL_PENDING）
   *
   * @param mr MR记录
   */
  private async createCommercialReviewRecordsWithCheck(mr: any) {
    // 获取MR的商分分支信息
    const commercialBranches = mr.branchIds || [];
    if (commercialBranches.length === 0) return;

    // 过滤出商分分支（排除HIONE_DEV和HIONE_MAIN）
    const commercialBranchDetails = await this.prisma.reviewBranch.findMany({
      where: {
        id: {
          in: commercialBranches,
        },
        type: BranchType.COMMERCIAL,
      },
    });

    if (commercialBranchDetails.length === 0) return;

    // 获取该日期的排班信息
    const schedule = await this.prisma.reviewSchedule.findFirst({
      where: {
        scheduleDate: mr.plannedCommercialReviewDate,
      },
      include: {
        participants: true,
      },
    });

    if (!schedule) {
      throw new BadRequestException(
        `日期 ${mr.plannedCommercialReviewDate.toISOString().split('T')[0]} 没有评审排班，请联系相关人员增加排期`,
      );
    }

    // 获取评审人列表
    const reviewerEmails = schedule.participants.map((p) => p.userEmail);

    // 标记是否有创建新的商分评审
    let hasCreatedNewReview = false;

    // 为每个商分分支检查并创建评审记录
    for (const branch of commercialBranchDetails) {
      // 查询该MR在该商分分支上是否已有评审记录
      const existingReview = await this.prisma.reviewRecord.findFirst({
        where: {
          mrRecordId: mr.id,
          branchId: branch.id,
          branchType: BranchType.COMMERCIAL,
        },
        orderBy: {
          createdAt: 'desc', // 取最新的评审记录
        },
      });

      // 判断是否创建新评审：无评审 或 评审被拒绝
      const shouldCreate =
        !existingReview ||
        existingReview.status === ReviewStatus.COMMERCIAL_REVIEW_REJECTED;

      if (shouldCreate) {
        // 创建新的商分评审记录
        // [2026-04-15] 修复：创建时不再自动赋值 reviewTime，评审时间应在实际评审时设置
        const reviewRecord = await this.prisma.reviewRecord.create({
          data: {
            mrRecordId: mr.id,
            branchId: branch.id,
            branchType: BranchType.COMMERCIAL,
            status: ReviewStatus.COMMERCIAL_PENDING,
          },
        });

        // 创建评审人关联
        for (const email of reviewerEmails) {
          await this.prisma.reviewRecordReviewer.create({
            data: {
              reviewRecordId: reviewRecord.id,
              reviewerId: email,
            },
          });
        }

        // 标记已创建新的商分评审
        hasCreatedNewReview = true;
      }
      // 如果已有PENDING或APPROVED状态的评审，跳过不创建
    }

    // 【新增】如果创建了新的商分评审，将MR状态更新为商分待评审
    if (hasCreatedNewReview) {
      await this.prisma.mRRecord.update({
        where: { id: mr.id },
        data: { reviewStatus: ReviewStatus.COMMERCIAL_PENDING },
      });
    }
  }

  /**
   * 【修复】计算MR商分准出状态（结合历史准出记录）
   *
   * 状态计算规则：
   * - 从未准出过（当前准出是首次）：
   *   * 当前准出 → COMMERCIAL_MOUSE_RELEASE_APPROVED
   *   * 当前不准出 → COMMERCIAL_MOUSE_RELEASE_REJECTED
   * - 历史有准出记录：
   *   * 历史上全部准出过，当前不准出 → COMMERCIAL_MOUSE_RELEASE_REJECTED
   *   * 历史上全部拒绝过，当前准出 → COMMERCIAL_MOUSE_RELEASE_APPROVED
   *   * 历史上部分准出过，当前准出 → COMMERCIAL_MOUSE_RELEASE_APPROVED
   *   * 历史上部分准出过，当前不准出 → COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED
   *
   * @param mrId MR记录ID
   * @param currentAllowed 当前是否准出
   * @returns 计算后的MR状态
   */
  private async calculateMRCommercialExportStatus(
    mrId: bigint,
    currentAllowed: boolean,
  ): Promise<ReviewStatus> {
    // 查询历史所有包含此MR的商分准出版本记录（排除当前正在创建的）
    const historicalRecords = await this.prisma.exportVersionMRRecord.findMany({
      where: {
        mrRecordId: mrId,
        exportVersion: {
          branchType: BranchType.COMMERCIAL, // 只考虑商分准出
        },
      },
      include: {
        exportVersion: true,
      },
    });

    // 历史上是否有过准出
    const hasHistoricalApproved = historicalRecords.some((r) => r.allowExport);
    // 历史上是否有过拒绝
    const hasHistoricalRejected = historicalRecords.some((r) => !r.allowExport);

    if (currentAllowed) {
      // 当前准出
      if (hasHistoricalRejected) {
        // 历史上曾有拒绝，现在准出 → 部分准出
        return ReviewStatus.COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED;
      } else {
        // 历史上全部准出（或无历史），现在准出 → 全部准出
        return ReviewStatus.COMMERCIAL_MOUSE_RELEASE_APPROVED;
      }
    } else {
      // 当前不准出
      if (hasHistoricalApproved) {
        // 历史上曾有过准出，现在不准出 → 部分准出
        return ReviewStatus.COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED;
      } else {
        // 历史上全部拒绝（或无历史），现在不准出 → 全部拒绝
        return ReviewStatus.COMMERCIAL_MOUSE_RELEASE_REJECTED;
      }
    }
  }

  /**
   * 【修复】处理商分准出的状态流转
   *
   * 流程：
   * 1. 【修复】更新各MR的状态（结合历史准出记录计算最终状态）
   * 2. 为准出的MR创建ApprovalRecord（带存在性检查）
   *
   * @param mrRecords 所有关联的MR记录
   * @param allowedMrUrls 准出的MR链接
   * @param rejectedMrUrls 拒绝的MR链接
   * @param exportStatus 准出结果
   */
  private async handleCommercialExport(
    mrRecords: any[],
    allowedMrUrls: string[],
    rejectedMrUrls: string[],
    exportStatus: ExportStatus,
  ) {
    // 1. 【修复】更新各MR的状态（结合历史记录计算最终状态）
    for (const mr of mrRecords) {
      const isAllowed = allowedMrUrls.includes(mr.mrUrl);
      // 【修复】使用新的计算方法，考虑历史准出记录
      const newStatus = await this.calculateMRCommercialExportStatus(
        mr.id,
        isAllowed,
      );

      await this.prisma.mRRecord.update({
        where: { id: mr.id },
        data: { reviewStatus: newStatus },
      });
    }

    // 2. 【修复】为准出的MR创建ApprovalRecord（带存在性检查）
    if (
      exportStatus === ExportStatus.ALL_ALLOWED ||
      exportStatus === ExportStatus.PARTIAL_ALLOWED
    ) {
      for (const mr of mrRecords) {
        if (!allowedMrUrls.includes(mr.mrUrl)) continue;

        await this.createApprovalRecords(mr);
      }
    }
  }

  /**
   * 【旧方法，保留兼容】创建商分评审记录
   *
   * 注意：此方法已被 createCommercialReviewRecordsWithCheck 替代
   * 保留用于可能的其他调用场景
   *
   * @param mr MR记录
   */
  private async createCommercialReviewRecords(mr: any) {
    // 获取MR的商分分支信息
    const commercialBranches = mr.branchIds || [];
    if (commercialBranches.length === 0) return;

    // 获取该日期的排班信息
    const schedule = await this.prisma.reviewSchedule.findFirst({
      where: {
        scheduleDate: mr.plannedCommercialReviewDate,
      },
      include: {
        participants: true,
      },
    });

    if (!schedule) {
      throw new BadRequestException(
        `日期 ${mr.plannedCommercialReviewDate.toISOString().split('T')[0]} 没有评审排班，请联系相关人员增加排期`,
      );
    }

    // 获取评审人列表
    const reviewerEmails = schedule.participants.map((p) => p.userEmail);

    // 为每个商分分支创建评审记录
    // [2026-04-15] 修复：创建时不再自动赋值 reviewTime，评审时间应在实际评审时设置
    for (const branchId of commercialBranches) {
      const reviewRecord = await this.prisma.reviewRecord.create({
        data: {
          mrRecordId: mr.id,
          branchId: branchId,
          branchType: BranchType.COMMERCIAL,
          status: ReviewStatus.COMMERCIAL_PENDING,
        },
      });

      // 创建评审人关联
      for (const email of reviewerEmails) {
        await this.prisma.reviewRecordReviewer.create({
          data: {
            reviewRecordId: reviewRecord.id,
            reviewerId: email,
          },
        });
      }
    }
  }

  /**
   * 【修复】创建审批记录
   *
   * 【修复说明】：
   * - 为MR的每个商分评审通过的ReviewRecord创建ApprovalRecord
   * - 只有状态为 COMMERCIAL_REVIEW_APPROVED 的评审记录才会创建审批
   * - 如果ReviewRecord已有PENDING或APPROVED状态的ApprovalRecord，不再创建
   *
   * @param mr MR记录
   */
  private async createApprovalRecords(mr: any) {
    // 【修复】查询该MR所有已通过的商分评审记录（而非只查一条）
    const approvedCommercialReviews = await this.prisma.reviewRecord.findMany({
      where: {
        mrRecordId: mr.id,
        branchType: BranchType.COMMERCIAL,
        status: ReviewStatus.COMMERCIAL_REVIEW_APPROVED, // 【修复】只查评审通过的
      },
      include: {
        ReviewBranch: {
          include: {
            pmOwners: true,
          },
        },
      },
    });

    // 【修复】没有通过的商分评审，不创建审批记录
    if (approvedCommercialReviews.length === 0) {
      return;
    }

    // 【修复】为每个通过的商分评审创建ApprovalRecord
    for (const review of approvedCommercialReviews) {
      // 检查该ReviewRecord是否已有有效的审批记录（PENDING或APPROVED状态）
      const existingApproval = await this.prisma.approvalRecord.findFirst({
        where: {
          reviewRecordId: review.id,
          status: {
            in: ['PENDING', 'APPROVED'],
          },
        },
      });

      // 如果已有待审批或已通过的记录，跳过该分支
      if (existingApproval) {
        continue;
      }

      // 获取分支的pmOwners
      const pmOwners = review.ReviewBranch?.pmOwners || [];
      const approverEmails = pmOwners.map((o) => o.pmOwnerId);

      // 创建审批记录
      await this.prisma.approvalRecord.create({
        data: {
          mrRecordId: mr.id,
          reviewRecordId: review.id,
          status: 'PENDING' as any,
          branchOwnerIds: approverEmails,
        },
      });
    }
  }

  /**
   * 查询准出版本列表
   *
   * 支持分页、筛选、排序
   *
   * @param filters 筛选条件
   * @returns 准出版本列表（分页）
   */
  async findAll(filters?: {
    branchTypes?: string[];
    exportStatuses?: string[];
    reviewedBy?: string;
    page?: number;
    pageSize?: number;
    sortField?: string;
    sortOrder?: 'asc' | 'desc';
  }) {
    const where: any = {};

    // 支持多选分支类型
    if (filters?.branchTypes && filters.branchTypes.length > 0) {
      where.branchType = { in: filters.branchTypes };
    }

    // 支持多选准出状态
    if (filters?.exportStatuses && filters.exportStatuses.length > 0) {
      where.exportStatus = { in: filters.exportStatuses };
    }

    if (filters?.reviewedBy) {
      where.reviewedBy = filters.reviewedBy;
    }

    const page = filters?.page || 1;
    const pageSize = filters?.pageSize || 10;
    const skip = (page - 1) * pageSize;

    // 构建排序条件
    const sortField = filters?.sortField || 'createdAt';
    const sortOrder = filters?.sortOrder || 'desc';
    const orderBy: any = {};
    orderBy[sortField] = sortOrder;

    const total = await this.prisma.exportVersion.count({ where });

    const data = await this.prisma.exportVersion.findMany({
      where,
      include: {
        reviewer: true,
        mrRecords: {
          include: {
            mrRecord: {
              include: {
                User: true,
                Project: true,
              },
            },
          },
        },
      },
      orderBy,
      skip,
      take: pageSize,
    });

    return {
      data,
      total,
      page,
      pageSize,
    };
  }

  /**
   * 查询准出版本详情
   *
   * @param id 准出版本ID
   * @returns 准出版本详情
   */
  async findOne(id: bigint) {
    const result = await this.prisma.exportVersion.findUnique({
      where: { id },
      include: {
        reviewer: true,
        mrRecords: {
          include: {
            mrRecord: {
              include: {
                User: true,
                Project: true,
              },
            },
          },
        },
      },
    });

    if (!result) {
      throw new NotFoundException('准出版本不存在');
    }

    return result;
  }
}
