import {
  Controller,
  Post,
  Body,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { JenkinsService } from './jenkins.service.js';

/**
 * Jenkins 回调控制器
 *
 * 提供接收 Jenkins 补丁集校验结果的接口。
 * 当前暂不鉴权（后续如需可补充 Token/IP 白名单）。
 */
@Controller('jenkins')
export class JenkinsController {
  constructor(private readonly jenkinsService: JenkinsService) {}

  /**
   * 接收 Jenkins 上传的补丁集校验结果
   *
   * 请求体格式：
   * {
   *   "change_id": "I1234567890abcdef...",
   *   "result": "pass" | "fail",
   *   "reason": "xxx"   // result=fail 时必填
   * }
   *
   * 处理流程：
   * 1. 校验参数（result=fail 时 reason 必填）
   * 2. 通过 change_id 查找对应的 MRRecord
   * 3. 更新 MR 的 reviewStatus 和 patchCheckFailReason
   */
  @Post('patchset-check-result')
  async handlePatchsetCheckResult(
    @Body()
    body: {
      change_id: string;
      result: string;
      reason?: string;
    },
  ) {
    // 校验必填参数
    if (!body.change_id) {
      throw new BadRequestException('change_id 不能为空');
    }
    if (!body.result || !['pass', 'fail'].includes(body.result)) {
      throw new BadRequestException('result 必须为 pass 或 fail');
    }
    // result=fail 时 reason 必填
    if (body.result === 'fail' && (!body.reason || body.reason.trim() === '')) {
      throw new BadRequestException('校验失败时 reason 不能为空');
    }

    const result = await this.jenkinsService.handlePatchsetCheckResult({
      changeId: body.change_id,
      result: body.result as 'pass' | 'fail',
      reason: body.reason,
    });

    return {
      success: true,
      mrId: result.mrId,
      status: result.status,
    };
  }
}
