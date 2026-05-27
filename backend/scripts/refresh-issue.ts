#!/usr/bin/env node
/**
 * 刷新单个问题单数据的脚本
 *
 * 使用方法:
 *   npm run refresh-issue
 *   或
 *   node scripts/refresh-issue.ts
 *
 * 功能说明:
 *   1. 调用DTS_API_SEARCH_BY_NO_URL接口获取指定问题单最新数据
 *   2. 更新数据库中的status、assigneeId、assigneeName、plId、xmId字段
 *   3. plId和xmId从User表关联获取
 *
 * 配置:
 *   在下方 ISSUE_NUMBER 变量设置要刷新的问题单号
 */

import { Logger } from '@nestjs/common';
import { PrismaService } from '../src/prisma/prisma.service';
import { ConfigService } from '@nestjs/config';
import axios from 'axios';
import * as https from 'node:https';
import * as dotenv from 'dotenv';
import * as path from 'path';

dotenv.config({ path: path.resolve(__dirname, '../.env') });

const logger = new Logger('RefreshIssueScript');

const ISSUE_NUMBER = 'TS0024';

async function main() {
  const prisma = new PrismaService();
  const configService = new ConfigService();

  const dtsApiUrl = configService.get<string>('DTS_API_SEARCH_BY_NO_URL');
  const headersStr = configService.get<string>('DTS_API_HEADERS') || '{}';

  if (!dtsApiUrl) {
    logger.error('DTS_API_SEARCH_BY_NO_URL未配置');
    process.exit(1);
  }

  let dtsApiHeaders: Record<string, string>;
  try {
    dtsApiHeaders = JSON.parse(headersStr);
  } catch (error) {
    dtsApiHeaders = {};
  }

  logger.log(`开始刷新问题单: ${ISSUE_NUMBER}`);

  const httpsAgent = new https.Agent({ rejectUnauthorized: false });

  try {
    const response = await axios({
      method: 'POST',
      url: dtsApiUrl,
      headers: {
        'Content-Type': 'application/json',
        'Accept': '*/*',
        ...dtsApiHeaders,
      },
      data: {
        dtsNoList: [ISSUE_NUMBER],
        fields: [],
      },
      httpsAgent,
      timeout: 30000,
      proxy: false,
    });

    if (typeof response.data === 'string') {
      response.data = JSON.parse(response.data);
    }

    const result = response.data?.result?.[0];
    if (!result) {
      logger.error('DTS返回数据为空');
      process.exit(1);
    }

    logger.log('DTS返回数据:');
    logger.log(JSON.stringify(result, null, 2));

    const columnMapStr = configService.get<string>('DTS_COLUMN_MAP') || '{}';
    let columnMap: Record<string, string>;
    try {
      columnMap = JSON.parse(columnMapStr);
    } catch {
      columnMap = {};
    }

    const status = result[columnMap['status']] || result['status'];

    const existingUsers = await prisma.user.findMany({ select: { id: true } });
    const existingUserIds = new Set(existingUsers.map(u => u.id));

    let matchedUserId: string | null = null;

    if (result.flowLog && Array.isArray(result.flowLog)) {
      const reversedFlowLog = [...result.flowLog].reverse();
      for (const flowItem of reversedFlowLog) {
        const taskLog = flowItem.taskLog;
        if (!taskLog) continue;
        
        const pattern = /MO人员实施修改,处理人:[^,]+\s([^,]+),/;
        const match = taskLog.match(pattern);
        const matchId = match ? match[1].trim() : null;
        
        if (matchId && existingUserIds.has(matchId)) {
          matchedUserId = matchId;
          break;
        }
      }
    }

    if (!matchedUserId && result.creator) {
      const parts = result.creator.split(' ');
      if (parts.length >= 2) {
        const issueNumberFromCreator = parts[parts.length - 1];
        const existingIssue = await prisma.issue.findFirst({
          where: { issueNumber: issueNumberFromCreator },
        });
        if (existingIssue) {
          matchedUserId = issueNumberFromCreator;
        }
      }
    }

    let assigneeId: string | null = null;
    let assigneeName: string | null = null;
    let plId: string | null = null;
    let xmId: string | null = null;

    if (matchedUserId) {
      const user = await prisma.user.findUnique({
        where: { id: matchedUserId },
        include: {
          groupsAsMember: {
            include: { xmteam: true },
          },
        },
      });

      if (user) {
        assigneeId = user.id;
        assigneeName = user.displayName || user.username || null;
        logger.log(`找到用户: ${user.email}`);
        
        if (user.groupsAsMember && user.groupsAsMember.length > 0) {
          const group = user.groupsAsMember[0];
          
          plId = group.plId || null;
          if (plId) {
            const plUser = await prisma.user.findUnique({
              where: { id: plId },
            });
            if (!plUser) plId = null;
          }
          
          if (group.xmteam) {
            xmId = group.xmteam.xmId || null;
            if (xmId) {
              const xmUser = await prisma.user.findUnique({
                where: { id: xmId },
              });
              if (!xmUser) xmId = null;
            }
          }
          
          logger.log(`关联信息: plId=${plId}, xmId=${xmId}`);
        }
      } else {
        logger.warn(`用户不存在: ${matchedUserId}`);
      }
    }

    logger.log(`解析字段: status=${status}, assigneeId=${assigneeId}, assigneeName=${assigneeName}`);

    const issue = await prisma.issue.findFirst({
      where: { issueNumber: ISSUE_NUMBER },
    });

    if (!issue) {
      logger.error(`问题单 ${ISSUE_NUMBER} 不存在`);
      process.exit(1);
    }

    const updated = await prisma.issue.update({
      where: { id: issue.id },
      data: {
        status,
        assigneeId: assigneeId || null,
        assigneeName,
        plId,
        xmId,
      },
      include: {
        assignee: { select: { email: true, username: true, displayName: true } },
        pl: { select: { email: true, username: true, displayName: true } },
        xm: { select: { email: true, username: true, displayName: true } },
      },
    });

    const serializedData = JSON.parse(JSON.stringify(updated, (key, value) =>
      typeof value === 'bigint' ? value.toString() : value
    ));

    logger.log('更新成功:');
    logger.log(JSON.stringify(serializedData, null, 2));

    await prisma.$disconnect();
    process.exit(0);
  } catch (error) {
    logger.error(`刷新失败: ${error}`);
    await prisma.$disconnect();
    process.exit(1);
  }
}

main();
