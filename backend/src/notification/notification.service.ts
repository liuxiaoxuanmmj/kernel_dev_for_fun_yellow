/**
 * 通知服务
 *
 * 该服务用于向外部通知接口发送消息。
 * 当前对接的是本地 mock 通知服务（localhost:3457），上生产后会替换为更健壮的企业级通知服务。
 *
 * 设计原则：
 * - 发送通知是辅助功能，不应阻塞主业务流程
 * - 调用方通过 .catch() 自行处理异常，本服务失败时直接 throw
 * - fetch 携带 5 秒超时，避免极端情况下慢响应挂住 socket
 */
import { Injectable } from '@nestjs/common';

interface SendNotificationDto {
  /** 接收方标识（如群号），多个用英文逗号连接 */
  receiver: string;
  /** 通知标题，可为空 */
  title: string;
  /** 通知正文内容 */
  content: string;
}

@Injectable()
export class NotificationService {
  /** 通知接口地址，从环境变量读取并去除首尾单引号 */
  private readonly notifyUrl: string;
  /** 发送方标识，从环境变量读取并去除首尾单引号 */
  private readonly sender: string;

  constructor() {
    // 环境变量值可能带有单引号（如 .env 中 NOTIFY_URL = 'http://...'），需去除
    this.notifyUrl = (process.env.NOTIFY_URL || '').replace(/^['"]|['"]$/g, '');
    this.sender = (process.env.NOTIFY_SENDER || '').replace(/^['"]|['"]$/g, '');
  }

  /**
   * 发送通知
   *
   * 向配置的通知接口 POST 一条通知消息。
   * 本方法返回 Promise，调用方应决定是否 await。
   * 若需异步非阻塞，调用方不应 await，而是链式 .catch() 捕获异常。
   *
   * @param dto 通知参数
   * @throws 当通知接口返回非 2xx 或网络异常时抛出
   */
  async sendNotification(dto: SendNotificationDto): Promise<void> {
    // 如果通知地址未配置，直接静默跳过（避免在缺少配置的环境中报错）
    if (!this.notifyUrl) {
      console.warn('[NotificationService] NOTIFY_URL 未配置，跳过发送');
      return;
    }

    const payload = {
      sender: this.sender,
      receiver: dto.receiver,
      title: dto.title,
      content: dto.content,
    };

    // 使用 AbortSignal.timeout(5000) 确保 5 秒内无响应则自动断开，避免 socket 被长期占用
    const response = await fetch(this.notifyUrl, {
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
}
