import {
  Injectable,
  NotFoundException,
  Logger,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import axios from 'axios';

/**
 * Jenkins 服务
 *
 * 负责：
 * 1. 接收 Jenkins 回调，更新 MR 补丁集校验状态
 * 2. 主动调用 Jenkins 触发补丁集校验
 *
 * 状态流转规则（补丁集校验相关）：
 * - 允许更新的前置状态：MOUSE_PATCHSET_CHECKING | MOUSE_PATCHSET_CHECK_PASS | MOUSE_PATCHSET_CHECK_FAIL
 * - 目标状态由 result 决定：pass → CHECK_PASS，fail → CHECK_FAIL
 * - 其他状态一律拒绝，防止误操作污染已归档/已撤回的 MR
 */
@Injectable()
export class JenkinsService {
  private readonly logger = new Logger(JenkinsService.name);

  /**
   * 允许接收 Jenkins 补丁集校验结果的前置状态集合。
   *
   * 设计意图：
   * - CHECKING → PASS/FAIL：正常首次回调
   * - PASS → PASS/FAIL：允许重新校验后覆盖旧结果（幂等或反向流转）
   * - FAIL → PASS/FAIL：允许重跑后修正结果
   *
   * 不在此集合中的状态（如 PENDING、ARCHIVED 等）收到回调时直接 400 拒绝，
   * 避免已撤回评审或已归档的 MR 被意外修改。
   */
  private static readonly ALLOWED_PRECHECK_STATUSES: readonly string[] = [
    'MOUSE_PATCHSET_CHECKING',
    'MOUSE_PATCHSET_CHECK_PASS',
    'MOUSE_PATCHSET_CHECK_FAIL',
  ];

  constructor(private prisma: PrismaService) {}

  /**
   * 处理 Jenkins 补丁集校验结果回调
   *
   * 前置校验：
   * 1. MR 必须存在（按 change_id 查找）
   * 2. MR 当前状态必须在 ALLOWED_PRECHECK_STATUSES 中
   *
   * @param params.changeId - MR URL 中提取的 change_id
   * @param params.result   - 校验结果：pass 或 fail
   * @param params.reason   - 失败原因（result=fail 时必填，由 Controller 前置校验）
   *
   * @returns 更新后的 MR 信息
   * @throws NotFoundException  - 找不到对应 MR
   * @throws BadRequestException - 当前状态不允许接收补丁集校验结果
   */
  async handlePatchsetCheckResult(params: {
    changeId: string;
    result: 'pass' | 'fail';
    reason?: string;
  }): Promise<{ mrId: bigint; status: string }> {
    const { changeId, result, reason } = params;

    // 通过 change_id 查找 MRRecord
    // mrUrl 格式：https://kirin-ci.hisi.huawei.com/#/report/report?change_id=xxx
    const mrRecord = await this.prisma.mRRecord.findFirst({
      where: {
        mrUrl: {
          endsWith: `change_id=${changeId}`,
        },
      },
    });

    if (!mrRecord) {
      this.logger.warn(`找不到对应 change_id=${changeId} 的 MR`);
      throw new NotFoundException(`找不到对应 change_id=${changeId} 的 MR`);
    }

    // 前置状态校验：只允许在补丁集校验三态之间流转
    if (
      !JenkinsService.ALLOWED_PRECHECK_STATUSES.includes(mrRecord.reviewStatus)
    ) {
      this.logger.warn(
        `MR ${mrRecord.id} 当前状态为 ${mrRecord.reviewStatus}，不允许接收补丁集校验结果`,
      );
      throw new BadRequestException(
        `当前 MR 状态为 ${mrRecord.reviewStatus}，无法接收补丁集校验结果。允许的状态：${JenkinsService.ALLOWED_PRECHECK_STATUSES.join('、')}`,
      );
    }

    // 根据 result 确定目标状态
    let newStatus: string;
    let patchCheckFailReason: string | null = null;

    if (result === 'pass') {
      newStatus = 'MOUSE_PATCHSET_CHECK_PASS';
      patchCheckFailReason = null;
      this.logger.log(
        `MR ${mrRecord.id} 补丁集校验通过，状态更新为 MOUSE_PATCHSET_CHECK_PASS`,
      );
    } else {
      newStatus = 'MOUSE_PATCHSET_CHECK_FAIL';
      patchCheckFailReason = reason || null;
      this.logger.log(
        `MR ${mrRecord.id} 补丁集校验失败，状态更新为 MOUSE_PATCHSET_CHECK_FAIL，原因：${patchCheckFailReason}`,
      );
    }

    // 更新 MRRecord 状态与失败原因
    await this.prisma.mRRecord.update({
      where: { id: mrRecord.id },
      data: {
        reviewStatus: newStatus as any,
        patchCheckFailReason: patchCheckFailReason,
      },
    });

    return {
      mrId: mrRecord.id,
      status: newStatus,
    };
  }

  /**
   * 调用 Jenkins 触发补丁集校验
   *
   * 参考命令：
   * curl -X POST -u ${USER}:${TOKEN} "${JENKINS_URL}" \
   *   -d "branch={branch}&changeid=${changeId}"
   *
   * @param mrRecord - 需要触发校验的 MR 记录
   */
  async triggerPatchsetCheck(mrRecord: {
    id: bigint;
    mrUrl: string;
  }): Promise<void> {
    // 从 mrUrl 中提取 change_id
    const changeId = this.extractChangeIdFromMrUrl(mrRecord.mrUrl);
    if (!changeId) {
      throw new BadRequestException(
        `无法从 mrUrl ${mrRecord.mrUrl} 中提取 change_id`,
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

    this.logger.log(
      `正在调用 Jenkins 触发补丁集校验：MR=${mrRecord.id}, changeId=${changeId}, url=${jenkinsUrl}`,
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
   * 其中 xxx 为 41 位数字字母混合字符串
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
}
