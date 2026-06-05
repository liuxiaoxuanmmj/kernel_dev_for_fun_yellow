import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { Prisma } from '@prisma/client';

interface QueryIssueTrackingDto {
  page?: number;
  pageSize?: number;
  baseTestResultId?: string;
  status?: string;
  handlerName?: string;
}

@Injectable()
export class IssueTrackingService {
  constructor(private prisma: PrismaService) {}

  async queryIssueTracking(dto: QueryIssueTrackingDto) {
    const { page = 1, pageSize = 20, baseTestResultId, status, handlerName } = dto;

    const where: any = {};

    if (baseTestResultId) {
      where.baseTestResultId = BigInt(baseTestResultId);
    }

    if (status) {
      where.status = status;
    }

    if (handlerName) {
      where.handlerName = {
        contains: handlerName,
      };
    }

    const skip = (page - 1) * pageSize;

    const [data, total] = await Promise.all([
      this.prisma.innerIssueTracking.findMany({
        where,
        skip,
        take: pageSize,
        orderBy: {
          id: 'desc',
        },
        include: {
          baseTestResult: {
            select: {
              id: true,
              task: true,
              version: true,
              deviceType: true,
              sn: true,
              testcase: true,
              testsuite: true,
              result: true,
              issueType: true,
              dts: true,
              conclusion: true,
              module: true,
            },
          },
        },
      }),
      this.prisma.innerIssueTracking.count({ where }),
    ]);

    const formattedData = data.map((item) => ({
      id: item.id.toString(),
      baseTestResultId: item.baseTestResultId.toString(),
      handlerName: item.handlerName,
      expectedTime: item.expectedTime,
      relatedUrl: item.relatedUrl,
      issueAbstract: item.issueAbstract,
      status: item.status,
      remark: item.remark,
      baseTestResult: item.baseTestResult
        ? {
            ...item.baseTestResult,
            id: item.baseTestResult.id.toString(),
            task: item.baseTestResult.task?.toString() || null,
          }
        : null,
    }));

    return {
      data: formattedData,
      total,
      page,
      pageSize,
    };
  }

  async getAllBaseTestResults() {
    const results = await this.prisma.baseTestResult.findMany({
      orderBy: {
        id: 'desc',
      },
      take: 1000,
      select: {
        id: true,
        task: true,
        version: true,
        deviceType: true,
        sn: true,
        testcase: true,
        testsuite: true,
        result: true,
        issueType: true,
        dts: true,
        conclusion: true,
        module: true,
      },
    });

    return results.map((item) => ({
      ...item,
      id: item.id.toString(),
      task: item.task?.toString() || null,
    }));
  }

  async createIssueTracking(dto: {
    baseTestResultId: string;
    handlerName?: string;
    expectedTime?: Date;
    relatedUrl?: string;
    issueAbstract?: string;
    status?: string;
    remark?: string;
  }) {
    // 默认处理人关键词映射配置
    const handlerKeywordMap: { keywords: string[]; handlerName: string }[] = [
      {
        keywords: [
          '发现hisi_logs异常',
          '环境准备异常',
          '一般性异常',
          '设备侧异常',
          '主动退出类异常',
          '功能用例执行失败',
        ],
        handlerName: '王春福',
      },
      {
        keywords: [
          '发现fsck问题',
          '发现db一致性问题',
          '发现数据一致性问题',
        ],
        handlerName: '冯宇波',
      },
      {
        keywords: [
          '发现fsck问题(ext4)',
        ],
        handlerName: '高雷',
      },
    ];

    let finalHandlerName = dto.handlerName;

    // 检查是否需要设置默认处理人
    if (!finalHandlerName && dto.issueAbstract) {
      const issueAbstractLower = dto.issueAbstract.toLowerCase();
      
      // 将所有关键词展开并按长度从长到短排序，确保更具体的关键词优先匹配
      const allKeywordsWithHandler = handlerKeywordMap.flatMap(({ keywords, handlerName }) =>
        keywords.map(keyword => ({ keyword, handlerName }))
      ).sort((a, b) => b.keyword.length - a.keyword.length);

      for (const { keyword, handlerName } of allKeywordsWithHandler) {
        if (issueAbstractLower.includes(keyword.toLowerCase())) {
          finalHandlerName = handlerName;
          break;
        }
      }
    }

    return await this.prisma.innerIssueTracking.create({
      data: {
        baseTestResultId: BigInt(dto.baseTestResultId),
        handlerName: finalHandlerName,
        expectedTime: dto.expectedTime,
        relatedUrl: dto.relatedUrl,
        issueAbstract: dto.issueAbstract,
        status: (dto.status as any) || 'PENDING',
        remark: dto.remark,
      },
    });
  }

  async updateIssueTracking(id: string, dto: {
    handlerName?: string;
    expectedTime?: Date;
    relatedUrl?: string;
    issueAbstract?: string;
    status?: string;
    remark?: string;
  }) {
    return await this.prisma.innerIssueTracking.update({
      where: {
        id: BigInt(id),
      },
      data: {
        handlerName: dto.handlerName,
        expectedTime: dto.expectedTime,
        relatedUrl: dto.relatedUrl,
        issueAbstract: dto.issueAbstract,
        status: dto.status as any,
        remark: dto.remark,
      },
    });
  }

  async deleteIssueTracking(id: string) {
    return await this.prisma.innerIssueTracking.delete({
      where: {
        id: BigInt(id),
      },
    });
  }
}