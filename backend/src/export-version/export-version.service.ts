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
import { NotificationService } from '../notification/notification.service.js';

@Injectable()
export class ExportVersionService {
  constructor(
    private prisma: PrismaService,
    private notificationService: NotificationService,
  ) {}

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
      versionTime,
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
        versionTime: versionTime ? new Date(versionTime) : null,
        versionLink,
        remark,
        reviewComments:
          exportStatus !== ExportStatus.ALL_ALLOWED ? reviewComments : null,
        reviewedBy: reviewerEmail,
        reviewedAt: new Date(),
        buildTaskId: dto.buildTaskId ? BigInt(dto.buildTaskId) : undefined,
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

    // 7. 异步发送通知（fire-and-forget，不阻塞返回）
    this.sendExportNotification(
      exportVersion,
      mrRecords,
      allowedMrUrls,
      rejectedMrUrls,
    );

    // 8. 返回完整数据
    return this.findOne(exportVersion.id);
  }

  /**
   * 【新增】发送版本准出通知
   *
   * 当创建准出版本成功后，向涉及 MR 的创建者们所属的责任组群号发送通知。
   * 本方法设计为 fire-and-forget：由调用方不 await 直接调用，异常自行吞掉，
   * 确保不影响主流程的响应速度。
   *
   * @param exportVersion 刚创建的准出版本记录
   * @param mrRecords 本次涉及的所有 MR 记录
   * @param allowedMrUrls 准出的 MR 链接列表
   * @param rejectedMrUrls 拒绝的 MR 链接列表
   */
  private async sendExportNotification(
    exportVersion: any,
    mrRecords: any[],
    allowedMrUrls: string[],
    rejectedMrUrls: string[],
  ): Promise<void> {
    try {
      // 7.1 收集所有 MR 创建者（去重）
      const creatorEmails = [...new Set(mrRecords.map((mr) => mr.createdBy))];
      if (creatorEmails.length === 0) {
        return;
      }

      // 7.2 查询每个创建者所属的责任组（仅查 groupsAsMember）
      const creatorsWithGroups = await this.prisma.user.findMany({
        where: {
          email: { in: creatorEmails },
        },
        include: {
          groupsAsMember: true,
        },
      });

      // 7.3 建立 groupNum -> 该群包含的创建者邮箱集合 的映射
      const groupToCreators = new Map<string, Set<string>>();
      for (const user of creatorsWithGroups) {
        for (const group of user.groupsAsMember) {
          if (group.groupNum) {
            if (!groupToCreators.has(group.groupNum)) {
              groupToCreators.set(group.groupNum, new Set());
            }
            groupToCreators.get(group.groupNum)!.add(user.email);
          }
        }
      }

      if (groupToCreators.size === 0) {
        // 没有任何责任组配置了群号，打印日志便于排查后跳过通知
        console.warn(
          '[sendExportNotification] 未找到任何配置了群号的责任组，跳过通知。创建者邮箱:',
          creatorEmails.join(',')
        );
        return;
      }

      // 7.4 预计算公共头部信息
      const versionDate = exportVersion.versionTime
        ? new Date(exportVersion.versionTime).toISOString().split('T')[0]
        : '-';
      const exportTime = new Date(exportVersion.reviewedAt).toLocaleString('zh-CN');

      // 分支类型中文映射
      const branchTypeChineseMap: Record<string, string> = {
        HIONE_DEV: 'HIONE开发分支',
        HIONE_MAIN: 'HIONE主线分支',
        COMMERCIAL: '商业版分支',
        INTERNAL: '内部分支',
      };
      const branchTypeText = branchTypeChineseMap[exportVersion.branchType] || exportVersion.branchType;

      // 准出结果中文映射（允许准出 / 部分准出 / 拒绝准出）
      const exportStatusChineseMap: Record<string, string> = {
        ALL_ALLOWED: '允许准出',
        PARTIAL_ALLOWED: '部分准出',
        ALL_REJECTED: '拒绝准出',
      };
      const exportStatusText = exportStatusChineseMap[exportVersion.exportStatus] || exportVersion.exportStatus;

      // url -> mr 的快速查找表
      const mrMap = new Map(mrRecords.map((mr) => [mr.mrUrl, mr]));

      // 7.5 按 groupNum 分别组装并发送通知，每个群只收到该群成员创建的 MR
      for (const [groupNum, emails] of groupToCreators) {
        // 筛选出属于该群的准出 MR
        const groupAllowedUrls = allowedMrUrls.filter((url) => {
          const mr = mrMap.get(url);
          return mr && emails.has(mr.createdBy);
        });

        // 筛选出属于该群的拒绝 MR
        const groupRejectedUrls = rejectedMrUrls.filter((url) => {
          const mr = mrMap.get(url);
          return mr && emails.has(mr.createdBy);
        });

        // 如果该群没有任何相关 MR，跳过
        if (groupAllowedUrls.length === 0 && groupRejectedUrls.length === 0) {
          continue;
        }

        const lines: string[] = [
          '【版本准出通知】',
          `准出结果：${exportStatusText}`,
          `分支类型：${branchTypeText}`,
          `版本日期：${versionDate}`,
          `准出时间：${exportTime}`,
        ];

        if (groupAllowedUrls.length > 0) {
          lines.push('', `准出 MR（${groupAllowedUrls.length} 个）：`);
          for (const url of groupAllowedUrls) {
            const mr = mrMap.get(url);
            const username = mr?.User?.username || '-';
            const userId = mr?.User?.id || '-';
            lines.push(`- ${mr?.description || '-'}`, `  ${url}`, `  创建人：${username}(${userId})`);
          }
        }

        if (groupRejectedUrls.length > 0) {
          lines.push('', `拒绝 MR（${groupRejectedUrls.length} 个）：`);
          for (const url of groupRejectedUrls) {
            const mr = mrMap.get(url);
            const username = mr?.User?.username || '-';
            const userId = mr?.User?.id || '-';
            lines.push(`- ${mr?.description || '-'}`, `  ${url}`, `  创建人：${username}(${userId})`);
          }
        }

        const content = lines.join('\n');

        // 7.6 调用通知服务，receiver 为单个群号
        await this.notificationService.sendNotification({
          receiver: groupNum,
          title: '',
          content,
        });
      }
    } catch (err: any) {
      // 通知发送失败只打 warn 日志，绝不抛出，避免影响主流程
      console.warn('[sendExportNotification] 通知发送失败:', err.message);
    }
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
  /**
   * 【优化】前置校验：根据准出类型校验MR状态
   *
   * 优化点：
   * - 商分准出：直接内存校验（mrRecords 已包含 reviewStatus），无需查库
   * - 主干准出：批量查询所有 MR 的最新主干评审记录，避免 N+1 循环查询
   *
   * @param mrRecords MR记录列表
   * @param branchType 准出类型（主干或商分）
   * @throws BadRequestException 当存在不符合条件的MR时抛出
   */
  private async validateMRReviewStatus(mrRecords: any[], branchType: BranchType) {
    const isCommercial = this.isCommercialExport(branchType);

    if (isCommercial) {
      // 【优化】商分准出：直接内存校验，无需查库（mrRecords 已包含 reviewStatus）
      // [2026-04-23] 扩展有效状态，允许已准出（APPROVED/REJECTED）的MR再次参与准出，
      // 以便产生 COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED 状态（历史有通过+当前拒绝）
      const validCommercialStatuses = [
        ReviewStatus.COMMERCIAL_REVIEW_APPROVED,
        ReviewStatus.COMMERCIAL_REVIEW_PARTIAL_APPROVED,
        ReviewStatus.COMMERCIAL_MOUSE_RELEASE_APPROVED,
        ReviewStatus.COMMERCIAL_MOUSE_RELEASE_REJECTED,
        ReviewStatus.COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED,
      ] as string[];

      for (const mr of mrRecords) {
        if (!validCommercialStatuses.includes(mr.reviewStatus)) {
          const currentStatusChinese = this.getChineseStatus(mr.reviewStatus);
          throw new BadRequestException(
            `MR ${mr.mrUrl} 的商分评审状态为"${currentStatusChinese}"，无法加入商分准出。仅允许状态为"商分评审通过"或"商分评审部分通过"的MR`
          );
        }
      }
    } else {
      // 【优化】主干准出：批量查询所有 MR 的最新主干评审记录，避免 N+1
      const mrIds = mrRecords.map((mr) => mr.id);
      const mainReviews = await this.prisma.reviewRecord.findMany({
        where: {
          mrRecordId: { in: mrIds },
          branchType: BranchType.HIONE_MAIN,
        },
      });

      // 按 mrRecordId 取 createdAt 最新的一条
      const latestReviewMap = new Map<string, any>();
      for (const review of mainReviews) {
        const key = String(review.mrRecordId);
        const existing = latestReviewMap.get(key);
        if (!existing || review.createdAt > existing.createdAt) {
          latestReviewMap.set(key, review);
        }
      }

      // 只允许 MOUSE_REVIEW_APPROVED 或 REVIEW_WITH_MOUSE_ONLY 状态的MR
      const validStatusValues = [
        ReviewStatus.MOUSE_REVIEW_APPROVED,
        ReviewStatus.REVIEW_WITH_MOUSE_ONLY,
      ] as string[];

      for (const mr of mrRecords) {
        const mainReview = latestReviewMap.get(String(mr.id));
        if (!mainReview) {
          throw new BadRequestException(
            `MR ${mr.mrUrl} 没有主干评审记录，无法加入准出`
          );
        }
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
      include: {
        User: true,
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
    // 【优化 1】批量计算所有 MR 的新状态（替代循环中逐条调用 calculateMRMainExportStatus）
    const statusMap = await this.calculateMRMainExportStatusBatch(
      mrRecords,
      allowedMrUrls,
    );

    // 【优化 2】并行更新所有 MR 状态（替代循环中逐个 await update）
    await Promise.all(
      mrRecords.map((mr) =>
        this.prisma.mRRecord.update({
          where: { id: mr.id },
          data: { reviewStatus: statusMap.get(String(mr.id)) },
        }),
      ),
    );

    // 3. 为准出的MR创建商分评审记录
    if (
      exportStatus === ExportStatus.ALL_ALLOWED ||
      exportStatus === ExportStatus.PARTIAL_ALLOWED
    ) {
      // 【优化】批量查询所有 MR 的最新主干评审记录，用于判断是否需要创建商分评审
      const mrIds = mrRecords.map((mr) => mr.id);
      const mainReviews = await this.prisma.reviewRecord.findMany({
        where: {
          mrRecordId: { in: mrIds },
          branchType: BranchType.HIONE_MAIN,
        },
      });
      const mainReviewMap = new Map<string, any>();
      for (const review of mainReviews) {
        const key = String(review.mrRecordId);
        const existing = mainReviewMap.get(key);
        if (!existing || review.createdAt > existing.createdAt) {
          mainReviewMap.set(key, review);
        }
      }

      // 收集需要创建商分评审的 MR
      const mrsToCreateReview: any[] = [];
      for (const mr of mrRecords) {
        if (!allowedMrUrls.includes(mr.mrUrl)) continue;

        const mainReview = mainReviewMap.get(String(mr.id));
        // [2026-05-27] MOUSE_REVIEW_APPROVED 和 REVIEW_WITH_MOUSE_ONLY 均创建商分评审
        if (
          mainReview?.status !== ReviewStatus.MOUSE_REVIEW_APPROVED &&
          mainReview?.status !== ReviewStatus.REVIEW_WITH_MOUSE_ONLY
        ) {
          continue;
        }

        mrsToCreateReview.push(mr);
      }

      // 【优化 3】批量创建商分评审记录
      if (mrsToCreateReview.length > 0) {
        await this.createCommercialReviewRecordsWithCheckBatch(mrsToCreateReview);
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
   * 【优化】批量计算MR主干准出状态（结合历史准出记录）
   *
   * 将原 calculateMRMainExportStatus 的逐条查询改为批量查询，
   * 避免 N+1 问题。10 个 MR 可从约 30 次查询降到 3 次。
   *
   * @param mrRecords MR记录列表
   * @param allowedMrUrls 准出的MR链接列表
   * @returns Map<mrId, ReviewStatus> 每个MR的计算后状态
   */
  private async calculateMRMainExportStatusBatch(
    mrRecords: any[],
    allowedMrUrls: string[],
  ): Promise<Map<string, ReviewStatus>> {
    const mrIds = mrRecords.map((mr) => mr.id);

    // 【批量查询 1】一次性查出所有 MR 是否有商分待评审的 ReviewRecord
    const pendingCommercialReviews = await this.prisma.reviewRecord.findMany({
      where: {
        mrRecordId: { in: mrIds },
        branchType: BranchType.COMMERCIAL,
        status: ReviewStatus.COMMERCIAL_PENDING,
      },
    });
    const pendingSet = new Set(pendingCommercialReviews.map((r) => String(r.mrRecordId)));

    // 【批量查询 2】一次性查出所有 MR 的历史主干准出记录
    const historicalRecords = await this.prisma.exportVersionMRRecord.findMany({
      where: {
        mrRecordId: { in: mrIds },
        exportVersion: {
          branchType: {
            not: BranchType.COMMERCIAL,
          },
        },
      },
      include: {
        exportVersion: true,
      },
    });

    // 按 mrRecordId 分组历史记录
    const historicalMap = new Map<string, any[]>();
    for (const record of historicalRecords) {
      const key = String(record.mrRecordId);
      if (!historicalMap.has(key)) {
        historicalMap.set(key, []);
      }
      historicalMap.get(key)!.push(record);
    }

    // 内存计算每个 MR 的最终状态
    const results = new Map<string, ReviewStatus>();
    for (const mr of mrRecords) {
      const mrIdKey = String(mr.id);

      // [2026-04-22] 修复：MR已进入商分阶段时，主干准出不再覆盖状态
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
      if (commercialStatuses.includes(mr.reviewStatus || '')) {
        results.set(mrIdKey, mr.reviewStatus as ReviewStatus);
        continue;
      }

      // 优先级：只要有商分待评审，MR状态就应该是商分待评审
      if (pendingSet.has(mrIdKey)) {
        results.set(mrIdKey, ReviewStatus.COMMERCIAL_PENDING);
        continue;
      }

      // 按历史准出记录计算状态
      const historical = historicalMap.get(mrIdKey) || [];
      const hasHistoricalApproved = historical.some((r) => r.allowExport);
      const hasHistoricalRejected = historical.some((r) => !r.allowExport);
      const isAllowed = allowedMrUrls.includes(mr.mrUrl);

      if (isAllowed) {
        if (hasHistoricalRejected) {
          results.set(mrIdKey, ReviewStatus.MOUSE_RELEASE_PARTIAL_APPROVED);
        } else {
          results.set(mrIdKey, ReviewStatus.MOUSE_RELEASE_APPROVED);
        }
      } else {
        if (hasHistoricalApproved) {
          results.set(mrIdKey, ReviewStatus.MOUSE_RELEASE_PARTIAL_APPROVED);
        } else {
          results.set(mrIdKey, ReviewStatus.MOUSE_RELEASE_REJECTED);
        }
      }
    }

    return results;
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
   * 【优化】批量创建商分评审记录（带状态检查）
   *
   * 将原 createCommercialReviewRecordsWithCheck 的逐条查询改为批量查询，
   * 10 个 MR 可从约 20 次查询降到 4 次。
   *
   * @param mrs 需要创建商分评审的MR记录列表
   */
  private async createCommercialReviewRecordsWithCheckBatch(mrs: any[]) {
    if (mrs.length === 0) return;

    // 1. 收集所有 branchIds 和排班日期
    const allBranchIds = new Set<bigint>();
    const dateStrSet = new Set<string>();
    for (const mr of mrs) {
      for (const id of mr.branchIds || []) {
        allBranchIds.add(id);
      }
      if (mr.plannedCommercialReviewDate) {
        dateStrSet.add(mr.plannedCommercialReviewDate.toISOString().split('T')[0]);
      }
    }

    if (allBranchIds.size === 0) return;

    // 【批量查询 1】一次性查出所有相关商分分支
    const commercialBranchDetails = await this.prisma.reviewBranch.findMany({
      where: {
        id: { in: Array.from(allBranchIds) },
        type: BranchType.COMMERCIAL,
      },
    });
    const branchMap = new Map(commercialBranchDetails.map((b) => [String(b.id), b]));

    // 【批量查询 2】一次性查出所有相关排班
    const scheduleDates = Array.from(dateStrSet).map((d) => new Date(d));
    const schedules = await this.prisma.reviewSchedule.findMany({
      where: {
        scheduleDate: { in: scheduleDates },
      },
      include: {
        participants: true,
      },
    });
    const scheduleMap = new Map<string, any>();
    for (const s of schedules) {
      scheduleMap.set(s.scheduleDate.toISOString().split('T')[0], s);
    }

    // 【批量查询 3】一次性查出所有 MR 的所有商分评审记录
    const allMrIds = mrs.map((mr) => mr.id);
    const existingReviews = await this.prisma.reviewRecord.findMany({
      where: {
        mrRecordId: { in: allMrIds },
        branchType: BranchType.COMMERCIAL,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    // 按 mrRecordId + branchId 取最新的一条
    const latestReviewMap = new Map<string, any>();
    for (const review of existingReviews) {
      const key = `${String(review.mrRecordId)}_${String(review.branchId)}`;
      if (!latestReviewMap.has(key)) {
        latestReviewMap.set(key, review);
      }
    }

    // 2. 内存计算哪些需要创建新评审
    const newReviewPlans: Array<{
      mrId: bigint;
      branchId: bigint;
      reviewerEmails: string[];
    }> = [];
    const mrIdsToUpdate = new Set<bigint>();

    for (const mr of mrs) {
      const commercialBranches = (mr.branchIds || []).filter((id: bigint) =>
        branchMap.has(String(id)),
      );
      if (commercialBranches.length === 0) continue;

      const dateKey = mr.plannedCommercialReviewDate?.toISOString().split('T')[0];
      const schedule = scheduleMap.get(dateKey);
      if (!schedule) {
        throw new BadRequestException(
          `日期 ${dateKey} 没有评审排班，请联系相关人员增加排期`,
        );
      }

      // 【2026-04-29 修复】同一个 user 可能以多种 participantType 出现在排班中，
      // 导致 email 重复。去重避免 Prisma unique constraint 冲突。
      const reviewerEmails = Array.from(
        new Set<string>(schedule.participants.map((p: any) => p.userEmail)),
      );
      let hasCreatedNewReview = false;

      for (const branchId of commercialBranches) {
        const key = `${String(mr.id)}_${String(branchId)}`;
        const existingReview = latestReviewMap.get(key);
        const shouldCreate =
          !existingReview ||
          existingReview.status === ReviewStatus.COMMERCIAL_REVIEW_REJECTED;

        if (shouldCreate) {
          newReviewPlans.push({ mrId: mr.id, branchId, reviewerEmails });
          hasCreatedNewReview = true;
        }
      }

      if (hasCreatedNewReview) {
        mrIdsToUpdate.add(mr.id);
      }
    }

    // 3. 【批量创建】并行创建所有新的评审记录
    if (newReviewPlans.length > 0) {
      const createdReviews = await Promise.all(
        newReviewPlans.map(({ mrId, branchId }) =>
          this.prisma.reviewRecord.create({
            data: {
              mrRecordId: mrId,
              branchId,
              branchType: BranchType.COMMERCIAL,
              status: ReviewStatus.COMMERCIAL_PENDING,
            },
          }),
        ),
      );

      // 【批量创建】一次性创建所有评审人关联
      const reviewerRelations: any[] = [];
      for (let i = 0; i < createdReviews.length; i++) {
        const review = createdReviews[i];
        const { reviewerEmails } = newReviewPlans[i];
        for (const email of reviewerEmails) {
          reviewerRelations.push({
            reviewRecordId: review.id,
            reviewerId: email,
          });
        }
      }
      if (reviewerRelations.length > 0) {
        await this.prisma.reviewRecordReviewer.createMany({
          data: reviewerRelations,
        });
      }
    }

    // 4. 【批量更新】一次性更新所有 MR 状态为商分待评审
    if (mrIdsToUpdate.size > 0) {
      await this.prisma.mRRecord.updateMany({
        where: {
          id: { in: Array.from(mrIdsToUpdate) },
        },
        data: {
          reviewStatus: ReviewStatus.COMMERCIAL_PENDING,
        },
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
   * 【优化】批量计算MR商分准出状态（结合历史准出记录）
   *
   * 将原 calculateMRCommercialExportStatus 的逐条查询改为批量查询，
   * 避免 N+1 问题。
   *
   * @param mrRecords MR记录列表
   * @param allowedMrUrls 准出的MR链接列表
   * @returns Map<mrId, ReviewStatus> 每个MR的计算后状态
   */
  private async calculateMRCommercialExportStatusBatch(
    mrRecords: any[],
    allowedMrUrls: string[],
  ): Promise<Map<string, ReviewStatus>> {
    const mrIds = mrRecords.map((mr) => mr.id);

    // 【批量查询】一次性查出所有 MR 的历史商分准出记录
    const historicalRecords = await this.prisma.exportVersionMRRecord.findMany({
      where: {
        mrRecordId: { in: mrIds },
        exportVersion: {
          branchType: BranchType.COMMERCIAL,
        },
      },
      include: {
        exportVersion: true,
      },
    });

    // 按 mrRecordId 分组历史记录
    const historicalMap = new Map<string, any[]>();
    for (const record of historicalRecords) {
      const key = String(record.mrRecordId);
      if (!historicalMap.has(key)) {
        historicalMap.set(key, []);
      }
      historicalMap.get(key)!.push(record);
    }

    // 内存计算每个 MR 的最终状态
    const results = new Map<string, ReviewStatus>();
    for (const mr of mrRecords) {
      const key = String(mr.id);
      const historical = historicalMap.get(key) || [];
      const hasHistoricalApproved = historical.some((r) => r.allowExport);
      const hasHistoricalRejected = historical.some((r) => !r.allowExport);
      const isAllowed = allowedMrUrls.includes(mr.mrUrl);

      if (isAllowed) {
        if (hasHistoricalRejected) {
          results.set(key, ReviewStatus.COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED);
        } else {
          results.set(key, ReviewStatus.COMMERCIAL_MOUSE_RELEASE_APPROVED);
        }
      } else {
        if (hasHistoricalApproved) {
          results.set(key, ReviewStatus.COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED);
        } else {
          results.set(key, ReviewStatus.COMMERCIAL_MOUSE_RELEASE_REJECTED);
        }
      }
    }

    return results;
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
    // 【优化 1】批量计算所有 MR 的新状态
    const statusMap = await this.calculateMRCommercialExportStatusBatch(
      mrRecords,
      allowedMrUrls,
    );

    // 【优化 2】并行更新所有 MR 状态
    await Promise.all(
      mrRecords.map((mr) =>
        this.prisma.mRRecord.update({
          where: { id: mr.id },
          data: { reviewStatus: statusMap.get(String(mr.id)) },
        }),
      ),
    );

    // 【优化 3】批量创建ApprovalRecord（带存在性检查）
    if (
      exportStatus === ExportStatus.ALL_ALLOWED ||
      exportStatus === ExportStatus.PARTIAL_ALLOWED
    ) {
      const allowedMrs = mrRecords.filter((mr) =>
        allowedMrUrls.includes(mr.mrUrl),
      );
      if (allowedMrs.length > 0) {
        await this.createApprovalRecordsBatch(allowedMrs);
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
   * 【优化】批量创建审批记录
   *
   * 将原 createApprovalRecords 的逐条查询改为批量查询后批量创建，
   * 避免 N+1 问题。
   *
   * @param mrs 需要创建审批的MR记录列表
   */
  private async createApprovalRecordsBatch(mrs: any[]) {
    if (mrs.length === 0) return;

    const mrIds = mrs.map((mr) => mr.id);

    // 【批量查询 1】一次性查出所有 MR 所有已通过的商分评审记录
    const approvedCommercialReviews = await this.prisma.reviewRecord.findMany({
      where: {
        mrRecordId: { in: mrIds },
        branchType: BranchType.COMMERCIAL,
        status: ReviewStatus.COMMERCIAL_REVIEW_APPROVED,
      },
      include: {
        ReviewBranch: {
          include: {
            pmOwners: true,
          },
        },
      },
    });

    if (approvedCommercialReviews.length === 0) {
      return;
    }

    // 【批量查询 2】一次性查出所有相关已有审批记录
    const reviewRecordIds = approvedCommercialReviews.map((r) => r.id);
    const existingApprovals = await this.prisma.approvalRecord.findMany({
      where: {
        reviewRecordId: { in: reviewRecordIds },
        status: {
          in: ['PENDING', 'APPROVED'],
        },
      },
    });
    const existingApprovalSet = new Set(existingApprovals.map((a) => String(a.reviewRecordId)));

    // 内存过滤出需要创建的审批
    const newApprovals: any[] = [];
    for (const review of approvedCommercialReviews) {
      if (existingApprovalSet.has(String(review.id))) {
        continue;
      }

      const pmOwners = review.ReviewBranch?.pmOwners || [];
      const approverEmails = pmOwners.map((o: any) => o.pmOwnerId);

      newApprovals.push({
        mrRecordId: review.mrRecordId,
        reviewRecordId: review.id,
        status: 'PENDING' as any,
        branchOwnerIds: approverEmails,
      });
    }

    // 【批量创建】一次性创建所有审批记录
    if (newApprovals.length > 0) {
      await this.prisma.approvalRecord.createMany({
        data: newApprovals,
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

    // 构建排序条件（默认按版本日期降序）
    const sortField = filters?.sortField || 'versionTime';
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

  /**
   * 更新准出版本
   * 
   * @param id 准出版本ID
   * @param updateDto 更新参数
   * @returns 更新后的准出版本
   */
  async update(id: bigint, updateDto: { remark?: string }) {
    const exportVersion = await this.prisma.exportVersion.findUnique({
      where: { id },
    });

    if (!exportVersion) {
      throw new NotFoundException('准出版本不存在');
    }

    const result = await this.prisma.exportVersion.update({
      where: { id },
      data: {
        remark: updateDto.remark,
      },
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

    return result;
  }

  /**
   * 获取准出版本的测试情况
   * 
   * 查询逻辑：
   * 1. 根据exportVersionId查询ExportVersion，获取buildTaskId
   * 2. 根据buildTaskId查询TaskStatus表中constructionId等于buildTaskId的记录
   * 3. 按testType分组返回
   * 
   * @param exportVersionId 准出版本ID
   * @returns 测试情况数据（按TestType分组）
   */
  async getTestStatus(exportVersionId: string) {
    const id = BigInt(exportVersionId);
    
    const exportVersion = await this.prisma.exportVersion.findUnique({
      where: { id },
      select: { buildTaskId: true },
    });
    
    if (!exportVersion || !exportVersion.buildTaskId) {
      return {};
    }
    
    const buildTaskId = exportVersion.buildTaskId.toString();
    
    const tasks = await this.prisma.taskStatus.findMany({
      where: {
        constructionId: buildTaskId,
        testType: { not: null },
      },
      select: {
        id: true,
        taskId: true,
        taskName: true,
        status: true,
        testType: true,
      },
    });
    
    const testStatusMap: Record<string, any[]> = {};
    
    for (const task of tasks) {
      const testType = task.testType;
      if (!testType) continue;
      
      if (!testStatusMap[testType]) {
        testStatusMap[testType] = [];
      }
      
      testStatusMap[testType].push({
        id: task.id.toString(),
        taskId: task.taskId,
        taskName: task.taskName,
        status: task.status,
      });
    }
    
    return testStatusMap;
  }

  /**
   * 获取任务的测试结果数据
   * 
   * @param taskId 任务ID
   * @returns BaseTestResult数据列表
   */
  async getTaskTestResults(taskId: string) {
    const id = BigInt(taskId);
    
    const results = await this.prisma.baseTestResult.findMany({
      where: { task: id },
      select: {
        id: true,
        testsuite: true,
        testcase: true,
        result: true,
        conclusion: true,
        log: true,
      },
      orderBy: { id: 'asc' },
    });
    
    return results.map(r => ({
      id: r.id.toString(),
      testsuite: r.testsuite,
      testcase: r.testcase,
      result: r.result,
      conclusion: r.conclusion,
      log: r.log,
    }));
  }
}
