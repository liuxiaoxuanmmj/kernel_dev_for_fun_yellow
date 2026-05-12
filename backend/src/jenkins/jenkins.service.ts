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
 * 职责分离（单一职责原则）：
 * - 接收 Jenkins 回调结果（handlePatchsetCheckResult）
 * - 主动触发 Jenkins 构建（triggerPatchsetCheck）
 *
 * 当前策略：回调接口保留但暂时空转，不修改任何 MR 数据，
 * 仅记录日志，为后续接入 Jenkins 结果处理预留扩展点（开闭原则）。
 */
@Injectable()
export class JenkinsService {
  private readonly logger = new Logger(JenkinsService.name);

  constructor(private prisma: PrismaService) {}

  /**
   * 处理 Jenkins 补丁集校验结果回调
   *
   * 当前实现为空转模式：
   * - 保留接口契约，外部 Mock Jenkins 或真实 Jenkins 均可正常调用
   * - 仅校验 MR 存在性并记录日志，不修改 MR 状态
   *
   * 后续如需启用状态流转，可在此方法内补充状态机逻辑，
   * 无需改动 Controller 层（开闭原则）。
   *
   * @param params.changeId - MR URL 中提取的 change_id
   * @param params.result   - 校验结果：pass 或 fail
   * @param params.reason   - 失败原因（result=fail 时由 Controller 前置校验）
   *
   * @returns 命中的 MR 信息
   * @throws NotFoundException - 找不到对应 MR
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

    // 空转：记录日志，不修改任何数据
    this.logger.log(
      `收到 Jenkins 补丁集校验结果（当前空转不处理）：MR=${mrRecord.id}, changeId=${changeId}, result=${result}, reason=${reason || 'N/A'}`,
    );

    return {
      mrId: mrRecord.id,
      status: mrRecord.reviewStatus,
    };
  }

  /**
   * 调用 Jenkins 触发补丁集校验
   *
   * 参考命令：
   * curl -X POST -u ${USER}:${TOKEN} "${JENKINS_URL}" \
   *   -d "branch={branch}&changeid=${changeId}"
   *
   * @param mrRecord - 需要触发校验的 MR 记录（仅依赖 id 与 mrUrl，符合接口隔离原则）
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
}
