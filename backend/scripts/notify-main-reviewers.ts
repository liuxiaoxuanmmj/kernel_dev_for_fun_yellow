#!/usr/bin/env node
/**
 * 主干评审定时通知脚本
 *
 * 使用方法:
 *   npm run notify-main-reviewers
 *   或
 *   npx ts-node scripts/notify-main-reviewers.ts
 *
 * 功能说明:
 *   1. 查询数据库中所有 PENDING 状态的 HIONE_MAIN 评审记录
 *   2. 按评审人分组，汇总每人名下待评审的 MR 列表
 *   3. 过滤无域账号（domainAccount）的评审人
 *   4. 通过 NOTIFY_URL 接口逐个发送通知
 *   5. 输出执行摘要（通知人数、跳过人数、失败数）
 *
 * 定时任务配置示例（crontab）:
 *   0 9 * * * cd /path/to/backend && npm run notify-main-reviewers >> /var/log/notify-main-reviewers.log 2>&1
 *
 * 环境变量依赖（.env）:
 *   DATABASE_URL   - 数据库连接 URL
 *   NOTIFY_URL     - 通知接口地址
 *   NOTIFY_SENDER  - 通知发送方标识
 *
 * 设计原则:
 *   - 单一职责：本脚本只做"定时查询+发送通知"一件事
 *   - 不耦合业务服务：独立运行，不依赖 NestJS 启动
 *   - 容错：单条通知失败不影响其他评审人
 */

import 'dotenv/config';
import { PrismaService } from '../src/prisma/prisma.service';

/**
 * 通知接口参数
 */
interface SendNotificationDto {
  /** 接收方域账号 */
  receiver: string;
  /** 通知标题 */
  title: string;
  /** 通知正文 */
  content: string;
}

/**
 * 发送单条通知
 *
 * @param dto 通知参数
 * @param notifyUrl 通知接口地址
 * @param sender 发送方标识
 * @throws 当通知接口返回非 2xx 或网络异常时抛出
 */
async function sendNotification(
  dto: SendNotificationDto,
  notifyUrl: string,
  sender: string,
): Promise<void> {
  const payload = {
    sender,
    receiver: dto.receiver,
    title: dto.title,
    content: dto.content,
  };

  const response = await fetch(notifyUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(5000),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '未知错误');
    throw new Error(`通知接口返回 ${response.status}: ${text}`);
  }
}

/**
 * 格式化日期为中文本地字符串
 */
function formatDateTime(date: Date | string): string {
  const d = new Date(date);
  return d.toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * 格式化日期为 YYYY-MM-DD
 */
function formatDate(date: Date | string): string {
  const d = new Date(date);
  return d.toISOString().split('T')[0];
}

/**
 * 脚本主入口
 */
async function main() {
  console.log('========================================');
  console.log('主干评审定时通知脚本');
  console.log('========================================\n');

  const notifyUrl = (process.env.NOTIFY_URL || '').replace(/^['"]|['"]$/g, '');
  const sender = (process.env.NOTIFY_SENDER || '').replace(/^['"]|['"]$/g, '');

  if (!notifyUrl) {
    console.warn('[WARN] NOTIFY_URL 未配置，通知将跳过发送');
  }

  const prisma = new PrismaService();

  try {
    // 1. 查询所有待评审的 HIONE_MAIN 记录
    console.log('Step 1: 查询待主干评审记录...');
    const pendingReviews = await prisma.reviewRecord.findMany({
      where: {
        branchType: 'HIONE_MAIN',
        status: 'PENDING',
      },
      include: {
        reviewers: true,
        MRRecord: {
          include: { User: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    console.log(`  ✓ 共找到 ${pendingReviews.length} 条待主干评审记录\n`);

    if (pendingReviews.length === 0) {
      console.log('今日无待主干评审的 MR，退出。');
      return;
    }

    // 2. 按评审人 email 分组
    console.log('Step 2: 按评审人分组...');
    const reviewerMap = new Map<
      string,
      {
        email: string;
        reviews: typeof pendingReviews;
      }
    >();

    for (const review of pendingReviews) {
      for (const rr of review.reviewers) {
        const email = rr.reviewerId;
        if (!reviewerMap.has(email)) {
          reviewerMap.set(email, { email, reviews: [] });
        }
        reviewerMap.get(email)!.reviews.push(review);
      }
    }
    console.log(`  ✓ 涉及 ${reviewerMap.size} 位评审人\n`);

    // 3. 查询评审人的域账号
    console.log('Step 3: 查询评审人域账号...');
    const reviewerEmails = Array.from(reviewerMap.keys());
    const users = await prisma.user.findMany({
      where: { email: { in: reviewerEmails } },
      select: { email: true, domainAccount: true },
    });

    const domainAccountMap = new Map<string, string | null>();
    for (const u of users) {
      domainAccountMap.set(u.email, u.domainAccount);
    }
    console.log(`  ✓ 查询到 ${users.length} 位用户信息\n`);

    // 4. 逐个发送通知
    console.log('Step 4: 发送通知...\n');
    let successCount = 0;
    let skipCount = 0;
    let failCount = 0;

    for (const [email, { reviews }] of Array.from(reviewerMap.entries())) {
      const domainAccount = domainAccountMap.get(email);

      if (!domainAccount) {
        console.log(`  [SKIP] ${email} - 无域账号，跳过`);
        skipCount++;
        continue;
      }

      const title = `【主干评审通知】您有 ${reviews.length} 个MR待评审`;

      const contentLines = reviews.map((review, index) => {
        const mr = review.MRRecord;
        const creator = mr.User;
        const creatorName = creator?.displayName || creator?.username || '未知';
        const creatorInfo = `${creatorName} ${creator?.id || ''}`.trim();

        return [
          `【${index + 1}】${mr.description}`,
          `MR链接：${mr.mrUrl}`,
          `创建时间：${formatDateTime(mr.createdAt)}`,
          `规划主干评审时间：${formatDate(mr.plannedMainReviewDate)}`,
          `创建人：${creatorInfo}`,
        ].join('\n');
      });

      const content = `您当前有 ${reviews.length} 个主干MR待评审：\n\n${contentLines.join('\n\n')}`;

      if (!notifyUrl) {
        console.log(`  [SKIP] ${email} - NOTIFY_URL 未配置，跳过发送`);
        skipCount++;
        continue;
      }

      try {
        await sendNotification(
          { receiver: domainAccount, title, content },
          notifyUrl,
          sender,
        );
        console.log(`  [OK] ${email} (${domainAccount}) - ${reviews.length} 个MR`);
        successCount++;
      } catch (error: any) {
        console.error(`  [FAIL] ${email} (${domainAccount}) - ${error.message}`);
        failCount++;
      }
    }

    // 5. 输出摘要
    console.log('\n----------------------------------------');
    console.log('执行摘要:');
    console.log(`  成功通知: ${successCount} 人`);
    console.log(`  跳过 (无域账号): ${skipCount} 人`);
    console.log(`  发送失败: ${failCount} 人`);
    console.log('========================================');
  } catch (error) {
    console.error('\n脚本执行出错:', error);
    throw error;
  } finally {
    await prisma.$disconnect();
  }
}

main()
  .then(() => {
    console.log('\n脚本执行完成。');
    process.exit(0);
  })
  .catch((error) => {
    console.error('\n脚本执行失败:', error);
    process.exit(1);
  });
