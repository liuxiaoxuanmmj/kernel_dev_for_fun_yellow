import {
  Controller,
  Post,
  Get,
  Body,
  Param,
  Query,
  Request,
  BadRequestException,
  NotFoundException,
  UseGuards,
} from '@nestjs/common';
import { JenkinsService } from './jenkins.service.js';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard.js';

/**
 * Jenkins 回调控制器
 *
 * 提供接收 Jenkins 补丁集校验结果的接口，以及补丁集校验记录的查询接口。
 * 当前回调接口暂不鉴权（后续如需可补充 Token/IP 白名单）。
 *
 * 设计原则：
 * - 依赖倒置原则（DIP）：Controller 依赖 JenkinsService 抽象，而非具体实现
 * - 开闭原则（OCP）：回调接口契约不变，内部实现可独立演进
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
   * 3. 创建 PatchsetCheckRecord 记录（success = true/false）
   *
   * @param body - Jenkins 上传的校验结果
   * @returns { success: true, mrId: string }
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
    };
  }

  /**
   * 手动重试触发指定 MR 的补丁集校验
   *
   * 权限控制：ADMINISTRATOR 可重试任意 MR，其他用户只能重试自己创建的 MR。
   * 触发参数与主干评审通过时的自动触发完全一致。
   *
   * @param mrId - MR 记录 ID
   * @param req - JWT 解析后的用户对象
   * @returns { success: true }
   */
  @UseGuards(JwtAuthGuard)
  @Post('patchset-checks/:mrId/retry')
  async retryPatchsetCheck(
    @Param('mrId') mrId: string,
    @Request() req: any,
  ) {
    await this.jenkinsService.retryPatchsetCheck(
      BigInt(mrId),
      req.user.userId,
      req.user.role,
    );

    return {
      success: true,
    };
  }

  /**
   * 查询补丁集校验记录列表（分页）
   *
   * 支持按 MR、结果、时间范围、关键词筛选，默认按创建时间倒序。
   *
   * @param page - 页码，默认 1
   * @param pageSize - 每页条数，默认 20
   * @param mrRecordId - 按 MR ID 精确过滤（兼容旧版单选）
   * @param mrRecordIds - 按 MR ID 多选过滤，逗号分隔
   * @param success - 按结果过滤："true" / "false"
   * @param startDate - 创建时间起始（ISO 日期）
   * @param endDate - 创建时间截止（ISO 日期）
   * @param keyword - 按 MR 描述模糊搜索
   * @param projectIds - 按所属项目过滤，逗号分隔
   * @param reviewStatuses - 按 MR 评审状态过滤，逗号分隔
   * @param createdByIds - 按 MR 创建人过滤，逗号分隔
   * @param sortField - 排序字段
   * @param sortOrder - 排序方向：asc / desc
   * @returns 分页结果 { data, total, page, pageSize }
   */
  @Get('patchset-checks')
  async findPatchsetChecks(
    @Query('page') page?: string,
    @Query('pageSize') pageSize?: string,
    @Query('mrRecordId') mrRecordId?: string,
    @Query('mrRecordIds') mrRecordIds?: string,
    @Query('success') success?: string,
    @Query('startDate') startDate?: string,
    @Query('endDate') endDate?: string,
    @Query('keyword') keyword?: string,
    @Query('projectIds') projectIds?: string,
    @Query('reviewStatuses') reviewStatuses?: string,
    @Query('createdByIds') createdByIds?: string,
    @Query('sortField') sortField?: string,
    @Query('sortOrder') sortOrder?: string,
  ) {
    // 解析分页参数
    const parsedPage = page ? parseInt(page, 10) : 1;
    const parsedPageSize = pageSize ? parseInt(pageSize, 10) : 20;

    // 解析 success 参数（字符串转 Boolean）
    let parsedSuccess: boolean | undefined;
    if (success !== undefined) {
      if (success === 'true') {
        parsedSuccess = true;
      } else if (success === 'false') {
        parsedSuccess = false;
      }
      // 其他值忽略，不加入筛选条件
    }

    // 解析 mrRecordId
    let parsedMrRecordId: bigint | undefined;
    if (mrRecordId) {
      parsedMrRecordId = BigInt(mrRecordId);
    }

    // 解析逗号分隔的 ID 列表
    const parseBigIntList = (value?: string): bigint[] | undefined => {
      if (!value || value.trim() === '') return undefined;
      return value
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean)
        .map((v) => BigInt(v));
    };

    const parseStringList = (value?: string): string[] | undefined => {
      if (!value || value.trim() === '') return undefined;
      return value
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean);
    };

    // 解析日期参数
    let parsedStartDate: Date | undefined;
    let parsedEndDate: Date | undefined;
    if (startDate) {
      parsedStartDate = new Date(startDate);
    }
    if (endDate) {
      parsedEndDate = new Date(endDate);
    }

    return this.jenkinsService.findPatchsetChecks({
      page: parsedPage,
      pageSize: parsedPageSize,
      mrRecordId: parsedMrRecordId,
      mrRecordIds: parseBigIntList(mrRecordIds),
      success: parsedSuccess,
      startDate: parsedStartDate,
      endDate: parsedEndDate,
      keyword: keyword,
      projectIds: parseBigIntList(projectIds),
      reviewStatuses: parseStringList(reviewStatuses),
      createdByIds: parseStringList(createdByIds),
      sortField,
      sortOrder,
    });
  }

  /**
   * 查询指定 MR 的所有补丁集校验记录（不分页）
   *
   * 按创建时间倒序返回。
   *
   * @param mrId - MR 记录 ID
   * @returns 补丁集校验记录列表
   */
  @Get('patchset-checks/mr/:mrId')
  async findPatchsetChecksByMR(
    @Param('mrId') mrId: string,
  ) {
    return this.jenkinsService.findPatchsetChecksByMR(BigInt(mrId));
  }

  /**
   * 接收 Jenkins 构建任务执行结果
   *
   * 对 BuildTask 做 upsert：
   * - 存在则更新（按 qualityservice_id 或 job_url 查找）
   * - 不存在则新建
   *
   * 请求体格式：
   * {
   *   "status": "SUCCESS",
   *   "remark": "",
   *   "branch": "hione_main",
   *   "change_id": ["12345"],
   *   "qualityservice_id": "",
   *   "job_url": "https://jenkins/...",
   *   "product": "https://build/..."
   * }
   *
   * @param body - Jenkins 上报的构建结果
   * @returns { success: true, action: 'created' | 'updated', buildTaskId: string }
   */
  @Post('build-result')
  async handleBuildResult(
    @Body()
    body: {
      status: string;
      remark: string | null;
      branch: string;
      change_id: string[];
      qualityservice_id: string;
      job_url: string;
      product: string | null;
    },
  ) {
    const result = await this.jenkinsService.handleBuildResult(body);

    return {
      success: true,
      ...result,
    };
  }
}
