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
   * 支持按 MR、结果、时间范围、关键词、项目、MR 状态、创建人筛选，默认按创建时间倒序。
   *
   * @param params - 查询参数
   * @returns 分页结果 { data, total, page, pageSize }
   */
  async findPatchsetChecks(params: {
    page?: number;
    pageSize?: number;
    mrRecordId?: bigint;
    mrRecordIds?: bigint[];
    success?: boolean;
    startDate?: Date;
    endDate?: Date;
    keyword?: string;
    projectIds?: bigint[];
    reviewStatuses?: string[];
    createdByIds?: string[];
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
      mrRecordIds,
      success,
      startDate,
      endDate,
      keyword,
      projectIds,
      reviewStatuses,
      createdByIds,
      sortField,
      sortOrder,
    } = params;

    // 构建 where 条件
    const where: any = {};

    if (mrRecordId !== undefined) {
      where.mrRecordId = mrRecordId;
    } else if (mrRecordIds !== undefined && mrRecordIds.length > 0) {
      where.mrRecordId = { in: mrRecordIds };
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

    // MR 关联字段统一合并到 where.MRRecord，避免覆盖
    const mrRecordWhere: any = {};

    // 关键词模糊匹配 MR 描述
    if (keyword && keyword.trim()) {
      mrRecordWhere.description = {
        contains: keyword.trim(),
        mode: 'insensitive',
      };
    }

    if (projectIds !== undefined && projectIds.length > 0) {
      mrRecordWhere.projectId = { in: projectIds };
    }

    if (reviewStatuses !== undefined && reviewStatuses.length > 0) {
      mrRecordWhere.reviewStatus = { in: reviewStatuses };
    }

    if (createdByIds !== undefined && createdByIds.length > 0) {
      mrRecordWhere.createdBy = { in: createdByIds };
    }

    if (Object.keys(mrRecordWhere).length > 0) {
      where.MRRecord = mrRecordWhere;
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
    const jenkinsUrl = process.env.JENKINS_PATCHSET_CHECK_URL;
    const jenkinsUser = process.env.JENKINS_PATCHSET_CHECK_USER;
    const jenkinsToken = process.env.JENKINS_PATCHSET_CHECK_USER_TOKEN;
    const jenkinsBranch = process.env.JENKINS_PATCHSET_CHECK_BRANCH;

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
   * 处理 Jenkins 构建结果回调
   *
   * 职责（单一职责原则 SRP）：接收 Jenkins 构建任务执行结果，对 BuildTask 做 upsert。
   * 查找策略：① qualityservice_id → ② job_url → ③ 新建。
   *
   * @param dto - Jenkins 上报的构建结果
   * @returns 操作结果 { action: 'created' | 'updated', buildTaskId }
   */
  async handleBuildResult(dto: {
    status: string;
    remark: string | null;
    branch: string;
    change_id: string[];
    qualityservice_id: string;
    job_url: string;
    product: string | null;
  }): Promise<{ action: 'created' | 'updated'; buildTaskId: string }> {
    // 1. 参数基础校验
    this.validateBuildResultDto(dto);

    // 2. 定位目标 BuildTask（按优先级逐级查找）
    const buildTask = await this.resolveBuildTask(dto);

    const isTerminal = ['SUCCESS', 'FAILED', 'TERMINATED'].includes(dto.status);
    const finishedAt = isTerminal ? new Date() : null;

    if (buildTask) {
      // 3. 更新现有 BuildTask
      await this.updateBuildTask(buildTask.id, dto, finishedAt);
      await this.syncMRRecords(buildTask.id, dto.change_id);

      this.logger.log(
        `Jenkins 构建结果已更新：BuildTask=${buildTask.id}, status=${dto.status}, jobUrl=${dto.job_url}`,
      );

      return { action: 'updated', buildTaskId: String(buildTask.id) };
    } else {
      // 4. 新建 BuildTask
      const newTask = await this.createBuildTask(dto, finishedAt);
      await this.syncMRRecords(newTask.id, dto.change_id);

      this.logger.log(
        `Jenkins 构建结果已创建：BuildTask=${newTask.id}, status=${dto.status}, jobUrl=${dto.job_url}`,
      );

      return { action: 'created', buildTaskId: String(newTask.id) };
    }
  }

  // ==================== 私有方法（职责拆分，符合 SRP）====================

  /**
   * 校验 Jenkins 构建结果 DTO
   *
   * @param dto - 请求体
   * @throws BadRequestException - 校验失败时抛出
   */
  private validateBuildResultDto(dto: {
    status: string;
    remark: string | null;
    branch: string;
    change_id: string[];
    qualityservice_id: string;
    job_url: string;
    product: string | null;
  }): void {
    const validStatuses = ['PENDING', 'BUILDING', 'SUCCESS', 'FAILED', 'TERMINATED'];
    if (!validStatuses.includes(dto.status)) {
      throw new BadRequestException(
        `status 必须为 ${validStatuses.join('、')} 之一`,
      );
    }

    if (!dto.branch || dto.branch.trim() === '') {
      throw new BadRequestException('branch 不能为空');
    }

    if (!Array.isArray(dto.change_id) || dto.change_id.length === 0) {
      throw new BadRequestException('change_id 必须为长度 >= 1 的字符串数组');
    }

    for (const cid of dto.change_id) {
      if (!cid || cid.trim() === '') {
        throw new BadRequestException('change_id 数组元素不能为空字符串');
      }
    }

    if (!dto.job_url || dto.job_url.trim() === '') {
      throw new BadRequestException('job_url 不能为空');
    }

    if (dto.qualityservice_id === undefined || dto.qualityservice_id === null) {
      throw new BadRequestException('qualityservice_id 必须存在于请求体中');
    }

    if (dto.remark === undefined || dto.remark === null) {
      throw new BadRequestException('remark 必须存在于请求体中');
    }

    if (dto.product === undefined || dto.product === null) {
      throw new BadRequestException('product 必须存在于请求体中');
    }
  }

  /**
   * 解析目标 BuildTask（查找策略：qualityservice_id → job_url）
   *
   * @param dto - 请求体
   * @returns 查到的 BuildTask，未命中返回 null
   */
  private async resolveBuildTask(dto: {
    qualityservice_id: string;
    job_url: string;
  }): Promise<any | null> {
    // 优先级 ①：qualityservice_id 为非空字符串时，按 id 精确查找
    if (dto.qualityservice_id && dto.qualityservice_id.trim() !== '') {
      const task = await this.prisma.buildTask.findUnique({
        where: { id: BigInt(dto.qualityservice_id) },
      });
      if (task) {
        return task;
      }
      // 未命中不抛 404，降级到 job_url 搜索
    }

    // 优先级 ②：按 job_url 查找
    if (dto.job_url) {
      const task = await this.prisma.buildTask.findFirst({
        where: { jenkinsTaskUrl: dto.job_url },
      });
      if (task) {
        return task;
      }
    }

    return null;
  }

  /**
   * 更新现有 BuildTask
   *
   * @param id - BuildTask ID
   * @param dto - 请求体
   * @param finishedAt - 构建完成时间
   */
  private async updateBuildTask(
    id: bigint,
    dto: {
      status: string;
      job_url: string;
      product: string | null;
      remark: string | null;
    },
    finishedAt: Date | null,
  ): Promise<void> {
    await this.prisma.buildTask.update({
      where: { id },
      data: {
        status: dto.status as any,
        jenkinsTaskUrl: dto.job_url,
        buildUrl: dto.product || null,
        remark: dto.remark || null,
        finishedAt,
      },
    });
  }

  /**
   * 新建 BuildTask
   *
   * @param dto - 请求体
   * @param finishedAt - 构建完成时间
   * @returns 新建的 BuildTask
   * @throws NotFoundException - branch 不存在或 change_id 找不到对应 MR 时抛出
   */
  private async createBuildTask(
    dto: {
      status: string;
      branch: string;
      job_url: string;
      product: string | null;
      remark: string | null;
    },
    finishedAt: Date | null,
  ): Promise<any> {
    const reviewBranch = await this.prisma.reviewBranch.findFirst({
      where: { branchName: dto.branch },
    });
    if (!reviewBranch) {
      throw new NotFoundException(`branchName 为 "${dto.branch}" 的分支不存在`);
    }

    return this.prisma.buildTask.create({
      data: {
        status: dto.status as any,
        branchId: reviewBranch.id,
        jenkinsTaskUrl: dto.job_url,
        buildUrl: dto.product || null,
        remark: dto.remark || null,
        finishedAt,
      },
    });
  }

  /**
   * 同步 BuildTask 与 MRRecord 的关联关系
   *
   * 以 change_id 查到的 MRRecord 集合为准，对中间表做增量同步：
   * - 已关联但不在新集合中的 → 删除
   * - 新集合中未关联的 → 新增
   *
   * @param buildTaskId - BuildTask ID
   * @param changeIds - change_id 数组
   */
  private async syncMRRecords(
    buildTaskId: bigint,
    changeIds: string[],
  ): Promise<void> {
    // 通过 mrUrl 查找所有对应的 MRRecord
    const mrRecords = await Promise.all(
      changeIds.map((cid) =>
        this.prisma.mRRecord.findFirst({
          where: {
            mrUrl: { endsWith: `change_id=${cid}` },
          },
        }),
      ),
    );

    const validMRs = mrRecords.filter(Boolean);
    if (validMRs.length !== changeIds.length) {
      const missing = changeIds.filter(
        (_, i) => !mrRecords[i],
      );
      throw new NotFoundException(
        `部分 change_id 找不到对应 MR：${missing.join(', ')}`,
      );
    }

    const mrIds = validMRs.map((mr) => mr!.id);

    // 查询当前已关联的 MRRecord
    const existingLinks = await this.prisma.buildTaskMRRecord.findMany({
      where: { buildTaskId },
    });
    const existingMrIds = existingLinks.map((link) => link.mrRecordId);

    // 差集：需要删除的（已关联但不在新集合中）
    const toRemove = existingMrIds.filter(
      (id) => !mrIds.includes(id),
    );
    if (toRemove.length > 0) {
      await this.prisma.buildTaskMRRecord.deleteMany({
        where: {
          buildTaskId,
          mrRecordId: { in: toRemove },
        },
      });
    }

    // 差集：需要新增的（新集合中未关联的）
    const toAdd = mrIds.filter(
      (id) => !existingMrIds.includes(id),
    );
    if (toAdd.length > 0) {
      await this.prisma.buildTaskMRRecord.createMany({
        data: toAdd.map((mrRecordId) => ({
          buildTaskId,
          mrRecordId,
        })),
        skipDuplicates: true,
      });
    }
  }

  /**
   * 触发主干小白鼠构建（XBS Build）
   *
   * 在 BuildTask 创建成功后调用，向 Jenkins 提交构建请求。
   * 按项目名区分 change_id 和 changeid_ldk6.6 两个字段：
   * - 项目名为 "LKD6.6专项" 的 MR → changeid_ldk6.6
   * - 其他项目 → changeid
   *
   * @param buildTask - 已创建的 BuildTask（需携带 mrRecords.MRRecord.Project）
   * @throws BadRequestException - Jenkins 配置不完整或调用失败
   */
  async triggerXbsBuild(buildTask: any): Promise<void> {
    const jenkinsUrl = process.env.JENKINS_XBS_BUILD_URL;
    const jenkinsUser = process.env.JENKINS_XBS_BUILD_USER;
    const jenkinsToken = process.env.JENKINS_XBS_BUILD_USER_TOKEN;

    if (!jenkinsUrl || !jenkinsUser || !jenkinsToken) {
      throw new BadRequestException(
        'Jenkins XBS 构建配置不完整，请检查 .env 中的 JENKINS_XBS_BUILD_* 配置',
      );
    }

    // 重新查询 BuildTask 以确保 MR 关联及 Project 被完整加载
    const buildTaskWithMRs = await this.prisma.buildTask.findUnique({
      where: { id: buildTask.id },
      include: {
        mrRecords: {
          include: {
            MRRecord: {
              include: {
                Project: true,
              },
            },
          },
        },
      },
    });

    const mrRecords =
      buildTaskWithMRs?.mrRecords
        ?.map((link: any) => link.MRRecord)
        .filter(Boolean) || [];

    const normalChangeIds: string[] = [];
    const lkdChangeIds: string[] = [];

    for (const mr of mrRecords) {
      const changeId = this.extractChangeIdFromMrUrl(mr.mrUrl);
      if (!changeId) {
        this.logger.warn(
          `无法从 MR=${mr.id} 的 mrUrl 中提取 change_id，已跳过`,
        );
        continue;
      }
      const projectName = mr.Project?.name;
      this.logger.log(
        `MR=${mr.id}, project=${projectName || 'null'}, changeId=${changeId}`,
      );
      if (projectName === 'LDK6.6专项') {
        lkdChangeIds.push(changeId);
      } else {
        normalChangeIds.push(changeId);
      }
    }

    const auth = Buffer.from(`${jenkinsUser}:${jenkinsToken}`).toString(
      'base64',
    );

    const params = new URLSearchParams();
    params.append('qualityservice_id', String(buildTask.id));
    params.append('changeid', normalChangeIds.join(' '));
    params.append('changeid_ldk6.6', lkdChangeIds.join(' '));

    this.logger.log(
      `正在调用 Jenkins XBS 构建：BuildTask=${buildTask.id}, normal=${normalChangeIds.length}, lkd=${lkdChangeIds.length}, url=${jenkinsUrl}`,
    );

    try {
      const response = await axios.post(jenkinsUrl, params.toString(), {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
          Authorization: `Basic ${auth}`,
        },
        timeout: 30000,
      });

      this.logger.log(
        `Jenkins XBS 构建调用成功：BuildTask=${buildTask.id}, status=${response.status}`,
      );
    } catch (error: any) {
      this.logger.error(
        `Jenkins XBS 构建调用失败：BuildTask=${buildTask.id}, error=${error.message}`,
      );
      throw new BadRequestException(
        `调用 Jenkins 触发主干小白鼠构建失败：${error.message}`,
      );
    }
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
