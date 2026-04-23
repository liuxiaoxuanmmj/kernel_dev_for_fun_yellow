import { Controller, Put, Param, Body, NotFoundException, Req } from '@nestjs/common';
import { TestReportService } from './test-report.service';
import { PrismaService } from '../prisma/prisma.service';
import type { Request } from 'express';

@Controller('test-report')
export class TestReportController {
  constructor(
    private readonly testReportService: TestReportService,
    private readonly prisma: PrismaService,
  ) {}

  @Put(':taskId/issue/:issueId')
  async updateIssueType(
    @Param('taskId') taskId: string,
    @Param('issueId') issueId: string,
    @Body() body: { issueType: string; remark?: string },
    @Req() req: Request,
  ) {
    const { issueType, remark } = body;

    // 验证issueType是否有效
    const validIssueTypes = ['PANIC', 'FSCK', 'CONSISTENCY', 'TESTCASE', 'ENVIRONMENT', 'VERSION'];
    if (!validIssueTypes.includes(issueType)) {
      throw new NotFoundException(`无效的问题类型: ${issueType}`);
    }

    // 验证issueId是否为有效的数字
    let issueIdBigInt: bigint;
    try {
      issueIdBigInt = BigInt(issueId);
    } catch (error) {
      throw new NotFoundException(`无效的问题ID: ${issueId}`);
    }

    // 获取当前用户信息
    const userEmail = (req as any).user?.email || 'system';
    const timestamp = new Date().toISOString();

    // 判断是否为确认操作（改为TESTCASE或ENVIRONMENT）
    const isConfirmed = issueType === 'TESTCASE' || issueType === 'ENVIRONMENT';

    // 准备更新数据
    const updateData: any = {
      issueType: issueType as any,
    };

    // 获取原有记录
    const existingRecord = await this.prisma.baseTestResult.findUnique({
      where: { id: issueIdBigInt },
      select: { conclusion: true, issueType: true },
    });

    if (!existingRecord) {
      throw new NotFoundException(`问题记录不存在: ${issueId}`);
    }

    // 处理conclusion字段的更新
    if (remark) {
      // 如果提供了remark参数，则更新conclusion
      updateData.conclusion = remark;
    } else if (isConfirmed && !existingRecord.conclusion) {
      // 如果是确认操作且原有conclusion为空，则自动填入确认信息
      updateData.conclusion = `${userEmail}确认 ${timestamp}`;
    }

    // 更新BaseTestResult
    try {
      const result = await this.prisma.baseTestResult.update({
        where: { id: issueIdBigInt },
        data: updateData,
      });

      return {
        success: true,
        message: '问题类型更新成功',
        data: {
          id: result.id.toString(),
          issueType: result.issueType,
          confirmed: isConfirmed,
          remark: result.conclusion || '',
        },
      };
    } catch (error) {
      throw new NotFoundException(`问题记录不存在或更新失败: ${issueId}`);
    }
  }
}
