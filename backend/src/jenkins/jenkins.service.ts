import {
  Injectable,
  NotFoundException,
  Logger,
  BadRequestException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { NotificationService } from '../notification/notification.service.js';
import axios from 'axios';

/**
 * Jenkins 服务
 *
 * 职责分离（单一职责原则 SRP）：
 * - 接收 Jenkins 回调结果，写入 PatchsetCheckRecord（handlePatchsetCheckResult）
 * - 主动触发 Jenkins 构建（triggerPatchsetCheck）
 * - 查询补丁集校验记录（findPatchsetChecks / findPatchsetChecksByMR）
 *
 * 设计原则：
 * - 补丁集校验记录与 MR 状态机完全解耦，不修改 MRRecord 的任何字段
 * - 每次 Jenkins 回调产生一条新记录（追加式），保留完整历史
 * - 开闭原则（OCP）：回调接口契约不变，内部实现可独立演进
 */
@Injectable()
export class JenkinsService {
  private readonly logger = new Logger(JenkinsService.name);

  constructor(
    private prisma: PrismaService,
    private notificationService: NotificationService,
  ) {}

  /**
   * 处理 Jenkins 补丁集校验结果回调
   *
   * 流程：
   * 1. 通过 change_id 查找 MRRecord
   * 2. 创建 PatchsetCheckRecord 记录（success = true/false）
   * 3. 返回命中的 MR ID
   *
   * 注意：本方法不修改 MRRecord 的任何字段，仅创建独立的校验记录。
   *
   * @param params.changeId - MR URL 中提取的 change_id
   * @param params.result   - 校验结果：pass 或 fail
   * @param params.reason   - 校验说明/原因（可选，无论成功失败均可携带）
   *
   * @returns 命中的 MR ID
   * @throws NotFoundException - 找不到对应 MR
   */
  async handlePatchsetCheckResult(params: {
    changeId: string;
    result: 'pass' | 'fail';
    reason?: string;
  }): Promise<{ mrId: bigint }> {
    const { changeId, result, reason } = params;

    // 通过 change_id 查找 MRRecord（携带创建人信息，用于后续通知）
    // mrUrl 格式：https://kirin-ci.hisi.huawei.com/#/report/report?change_id=xxx
    const mrRecord = await this.prisma.mRRecord.findFirst({
      where: {
        mrUrl: {
          endsWith: `change_id=${changeId}`,
        },
      },
      include: {
        User: true,
      },
    });

    if (!mrRecord) {
      this.logger.warn(`找不到对应 change_id=${changeId} 的 MR`);
      const redirectUrl = new URL('patchset-checks', process.env.FRONTEND_URL).toString();
      throw new NotFoundException(
        `找不到对应 change_id=${changeId} 的 MR，可以前往 ${redirectUrl} 重新触发`,
      );
    }

    // 将 pass/fail 映射为 Boolean
    const success = result === 'pass';

    // 创建补丁集校验记录（追加式，每次回调产生一条新记录）
    await this.prisma.patchsetCheckRecord.create({
      data: {
        mrRecordId: mrRecord.id,
        success,
        reason: reason || null,
      },
    });

    this.logger.log(
      `Jenkins 补丁集校验结果已记录：MR=${mrRecord.id}, changeId=${changeId}, success=${success}${reason ? ', reason=' + reason : ''}`,
    );

    // 异步发送通知，不阻塞主流程
    this.sendPatchsetCheckNotification(mrRecord, success, reason).catch(
      (err) => {
        this.logger.error(
          `发送补丁集校验通知失败：MR=${mrRecord.id}, error=${err.message}`,
        );
      },
    );

    return {
      mrId: mrRecord.id,
    };
  }

  /**
   * 查询补丁集校验记录列表（分页）
   *
   * 支持按 MR、结果、时间范围、关键词筛选，默认按创建时间倒序。
   *
   * @param params - 查询参数
   * @returns 分页结果 { data, total, page, pageSize }
   */
  async findPatchsetChecks(params: {
    page?: number;
    pageSize?: number;
    mrRecordId?: bigint;
    success?: boolean;
    startDate?: Date;
    endDate?: Date;
    keyword?: string;
    sortField?: string;
    sortOrder?: string;
  }): Promise<{
    data: any[];
    total: number;
    page: number;
    pageSize: number;
  }> {
    const {
      page = 1,
      pageSize = 20,
      mrRecordId,
      success,
      startDate,
      endDate,
      keyword,
      sortField,
      sortOrder,
    } = params;

    // 构建 where 条件
    const where: any = {};

    if (mrRecordId !== undefined) {
      where.mrRecordId = mrRecordId;
    }

    if (success !== undefined) {
      where.success = success;
    }

    if (startDate || endDate) {
      where.createdAt = {};
      if (startDate) {
        where.createdAt.gte = startDate;
      }
      if (endDate) {
        where.createdAt.lte = endDate;
      }
    }

    // 关键词模糊匹配 MR 描述
    if (keyword && keyword.trim()) {
      where.MRRecord = {
        description: {
          contains: keyword.trim(),
          mode: 'insensitive',
        },
      };
    }

    // 查询总数
    const total = await this.prisma.patchsetCheckRecord.count({ where });

    // 构建排序条件
    let orderBy: any = { createdAt: 'desc' };
    if (sortField === 'createdAt' && sortOrder) {
      orderBy = { createdAt: sortOrder === 'asc' ? 'asc' : 'desc' };
    }

    // 查询分页数据
    const data = await this.prisma.patchsetCheckRecord.findMany({
      where,
      orderBy,
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        MRRecord: {
          include: {
            User: true,
            Project: true,
          },
        },
      },
    });

    return {
      data,
      total,
      page,
      pageSize,
    };
  }

  /**
   * 查询指定 MR 的所有补丁集校验记录（不分页）
   *
   * 按创建时间倒序返回，用于展示单个 MR 的校验历史。
   *
   * @param mrId - MR 记录 ID
   * @returns 补丁集校验记录列表
   */
  async findPatchsetChecksByMR(mrId: bigint): Promise<any[]> {
    return this.prisma.patchsetCheckRecord.findMany({
      where: {
        mrRecordId: mrId,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });
  }

  /**
   * 重试触发指定 MR 的补丁集校验
   *
   * 权限控制：
   * - ADMINISTRATOR 可重试任意 MR
   * - 其他用户只能重试自己创建的 MR（createdBy === userId）
   *
   * 触发参数与主干评审通过时的自动触发完全一致。
   *
   * @param mrId - MR 记录 ID
   * @param userId - 当前登录用户 ID（email）
   * @param userRole - 当前登录用户角色
   * @throws NotFoundException - MR 不存在
   * @throws ForbiddenException - 无权限操作该 MR
   * @throws BadRequestException - mrUrl 为空或 Jenkins 调用失败
   */
  async retryPatchsetCheck(
    mrId: bigint,
    userId: string,
    userRole?: string,
  ): Promise<void> {
    const mrRecord = await this.prisma.mRRecord.findUnique({
      where: { id: mrId },
    });

    if (!mrRecord) {
      throw new NotFoundException(`找不到 MR=${mrId}`);
    }

    // 权限校验：ADMINISTRATOR 可操作所有，其他人只能操作自己的 MR
    if (userRole !== 'ADMINISTRATOR' && mrRecord.createdBy !== userId) {
      throw new ForbiddenException(
        'Permission denied: only ADMINISTRATOR or the creator can retry this patchset check',
      );
    }

    if (!mrRecord.mrUrl) {
      throw new BadRequestException(
        `MR=${mrId} 的 mrUrl 为空，无法提取 change_id`,
      );
    }

    // 复用现有 triggerPatchsetCheck，参数构造与主干评审通过时完全一致
    await this.triggerPatchsetCheck(mrRecord);
  }

  /**
   * 调用 Jenkins 触发补丁集校验
   *
   * 参考命令：
   * curl -X POST -u ${USER}:${TOKEN} "${JENKINS_URL}" \
   *   -d "branch={branch}&changeid=${changeId}"
   *
   * @param mrRecord - 需要触发校验的 MR 记录（仅依赖 id 与 mrUrl，符合接口隔离原则 ISP）
   */
  async triggerPatchsetCheck(mrRecord: {
    id: bigint;
    mrUrl: string;
    projectId: bigint;
  }): Promise<void> {
    // 从 mrUrl 中提取 change_id
    const changeId = this.extractChangeIdFromMrUrl(mrRecord.mrUrl);
    if (!changeId) {
      throw new BadRequestException(
        `无法从 mrUrl ${mrRecord.mrUrl} 中提取 change_id`,
      );
    }

    // 查询 MRRecord 关联的项目名称
    const project = await this.prisma.project.findUnique({
      where: { id: mrRecord.projectId },
    });
    if (!project) {
      throw new BadRequestException(
        `找不到 MR=${mrRecord.id} 关联的项目 projectId=${mrRecord.projectId}`,
      );
    }

    // 读取 Jenkins 配置
    const jenkinsUrl = process.env.JENKINS_TRIGGER_URL;
    const jenkinsUser = process.env.JENKINS_TRIGGER_USER;
    const jenkinsToken = process.env.JENKINS_TRIGGER_USER_TOKEN;
    const jenkinsBranch = process.env.JENKINS_TRIGGER_BRANCH;

    if (!jenkinsUrl || !jenkinsUser || !jenkinsToken) {
      throw new BadRequestException(
        'Jenkins 配置不完整，请检查 .env 中的 JENKINS_TRIGGER_* 配置',
      );
    }

    // 构造 Basic Auth 头
    const auth = Buffer.from(`${jenkinsUser}:${jenkinsToken}`).toString(
      'base64',
    );

    // 构造请求体（form-urlencoded）
    const params = new URLSearchParams();
    if (jenkinsBranch) {
      params.append('branch', jenkinsBranch);
    }
    params.append('changeid', changeId);
    params.append('project', project.name);

    this.logger.log(
      `正在调用 Jenkins 触发补丁集校验：MR=${mrRecord.id}, changeId=${changeId}, project=${project.name}, url=${jenkinsUrl}`,
    );

    try {
      const response = await axios.post(jenkinsUrl, params.toString(), {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Authorization: `Basic ${auth}`,
        },
        timeout: 30000, // 30 秒超时
      });

      this.logger.log(
        `Jenkins 调用成功：MR=${mrRecord.id}, status=${response.status}, data=${JSON.stringify(response.data)}`,
      );
    } catch (error: any) {
      this.logger.error(
        `Jenkins 调用失败：MR=${mrRecord.id}, error=${error.message}`,
      );
      throw new BadRequestException(
        `调用 Jenkins 触发补丁集校验失败：${error.message}`,
      );
    }
  }

  /**
   * 从 MR URL 中提取 change_id
   *
   * mrUrl 格式：https://kirin-ci.hisi.huawei.com/#/report/report?change_id=xxx
   * 其中 xxx 为数字字母混合字符串
   *
   * @param mrUrl - MR 的 URL
   * @returns change_id 字符串，解析失败返回 null
   */
  private extractChangeIdFromMrUrl(mrUrl: string): string | null {
    if (!mrUrl) {
      return null;
    }
    const match = mrUrl.match(/change_id=([a-zA-Z0-9]+)/);
    return match ? match[1] : null;
  }

  /**
   * 发送补丁集校验结果通知给 MR 创建人
   *
   * 使用创建人的 domainAccount 作为 receiver，采用 fire-and-forget 策略，
   * 失败时不影响主流程。
   *
   * @param mrRecord - MR 记录（需携带 User 关联）
   * @param success - 校验是否成功
   * @param reason - 失败原因（success=false 时）
   */
  private async sendPatchsetCheckNotification(
    mrRecord: any,
    success: boolean,
    reason?: string,
  ): Promise<void> {
    const domainAccount = mrRecord.User?.domainAccount;
    if (!domainAccount) {
      this.logger.warn(
        `MR=${mrRecord.id} 的创建人 domainAccount 为空，跳过通知`,
      );
      return;
    }

    const title = `补丁集校验结果 - ${success ? '成功' : '失败'}`;
    const redirectUrl = new URL('patchset-checks', process.env.FRONTEND_URL).toString();
    const content = `您的 MR 补丁集校验结果：\n\nMR 描述：${mrRecord.description}\nMR 链接：${mrRecord.mrUrl}\n\n校验结果：${success ? '成功' : '失败'}${reason ? '\n校验说明：' + reason : ''}${!success ? '\n可以前往 ' + redirectUrl + ' 重新触发' : ''}`;

    await this.notificationService.sendNotification({
      receiver: domainAccount,
      title,
      content,
    });

    this.logger.log(
      `补丁集校验通知已发送：MR=${mrRecord.id}, receiver=${domainAccount}, success=${success}`,
    );
  }
}
