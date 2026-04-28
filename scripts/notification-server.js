/**
 * 模拟通知服务 (Mock Notification Service)
 *
 * 该服务用于模拟一个真实的通知推送服务。业务系统可以像调用真实通知接口一样
 * 向本服务发送通知请求，本服务会将通知内容暂存到内存中，并通过一个简单的
 * Web 页面展示出来，方便开发调试阶段查看"发送"的通知内容。
 *
 * 由于实际环境可能无法接入真实的短信/邮件/企业微信等通知渠道，该服务提供了一种
 * 零成本的通知内容验证方式。
 *
 * 端口: 3457
 */

const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 3457;
const MAX_STORED_NOTIFICATIONS = 10; // 最多保留最近10条通知

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 内存存储：通知列表，按时间顺序排列（旧的在前面，新的在后面）
const notifications = [];

/**
 * 接收通知的 API 接口
 *
 * 请求方式: POST
 * 请求路径: /notify
 * 请求体(JSON):
 *   - sender   string  发送方标识
 *   - receiver string  接收方标识
 *   - title    string  通知标题
 *   - content  string  通知正文内容
 *
 * 成功响应: { success: true, message: 'Notification received', id: <number> }
 */
app.post('/notify', (req, res) => {
  const { sender, receiver, title, content } = req.body;

  // 参数校验
  if (typeof sender !== 'string' || typeof receiver !== 'string' ||
      typeof title !== 'string' || typeof content !== 'string') {
    return res.status(400).json({
      success: false,
      message: 'Invalid parameters. All fields (sender, receiver, title, content) must be strings.',
    });
  }

  const notification = {
    id: Date.now(), // 用时间戳作为简单唯一ID
    sender,
    receiver,
    title,
    content,
    receivedAt: new Date().toLocaleString('zh-CN'),
  };

  // 存入内存数组
  notifications.push(notification);

  // 超过上限时，移除最旧的通知（数组头部）
  if (notifications.length > MAX_STORED_NOTIFICATIONS) {
    notifications.shift();
  }

  console.log(`[${new Date().toISOString()}] Notification received: "${title}" from ${sender} to ${receiver}`);

  res.json({
    success: true,
    message: 'Notification received',
    id: notification.id,
  });
});

/**
 * 查看通知的 Web 页面
 *
 * 请求方式: GET
 * 请求路径: /
 * 功能: 展示内存中暂存的所有通知记录（最多10条），按时间倒序排列（新的在最上面）
 */
app.get('/', (req, res) => {
  // 倒序排列，最新的在前面
  const reversed = [...notifications].reverse();

  const rows = reversed.map((n, index) => `
    <tr>
      <td>${index + 1}</td>
      <td>${escapeHtml(n.receivedAt)}</td>
      <td>${escapeHtml(n.sender)}</td>
      <td>${escapeHtml(n.receiver)}</td>
      <td>${escapeHtml(n.title)}</td>
      <td style="max-width: 400px; word-break: break-all;">${escapeHtml(n.content)}</td>
    </tr>
  `).join('');

  const html = `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <title>模拟通知服务 - 通知记录</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; margin: 40px; background: #f5f5f5; }
    h1 { color: #333; }
    .subtitle { color: #666; margin-bottom: 20px; }
    table { width: 100%; border-collapse: collapse; background: #fff; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
    th, td { padding: 12px 16px; text-align: left; border-bottom: 1px solid #e8e8e8; }
    th { background: #fafafa; font-weight: 600; color: #333; }
    tr:hover { background: #f0f7ff; }
    .empty { color: #999; padding: 40px; text-align: center; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 4px; background: #1890ff; color: #fff; font-size: 12px; }
  </style>
</head>
<body>
  <h1>📬 模拟通知服务</h1>
  <div class="subtitle">本页面展示最近接收到的通知内容（最多保留 ${MAX_STORED_NOTIFICATIONS} 条）<span class="badge">调试专用</span></div>
  ${rows ? `
  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>接收时间</th>
        <th>发送方</th>
        <th>接收方</th>
        <th>标题</th>
        <th>内容</th>
      </tr>
    </thead>
    <tbody>
      ${rows}
    </tbody>
  </table>
  ` : '<div class="empty">暂无通知记录</div>'}
  <div style="margin-top: 20px; color: #999; font-size: 12px;">
    服务端口: ${PORT} | API 接口: POST /notify
  </div>
</body>
</html>
  `;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(html);
});

/**
 * 健康检查接口
 *
 * 请求方式: GET
 * 请求路径: /health
 */
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'notification-server', storedCount: notifications.length });
});

// 调试：打印所有请求
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// 简单的 HTML 转义，防止 XSS
function escapeHtml(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// 启动服务器
app.listen(PORT, () => {
  console.log('');
  console.log('✅ Mock Notification Server is running on http://localhost:' + PORT);
  console.log('');
  console.log('Endpoints:');
  console.log('  - Receive notification: POST http://localhost:' + PORT + '/notify');
  console.log('  - View notifications:   GET  http://localhost:' + PORT + '/');
  console.log('  - Health check:         GET  http://localhost:' + PORT + '/health');
  console.log('');
  console.log('Example curl:');
  console.log(`  curl -X POST http://localhost:${PORT}/notify \\`);
  console.log(`    -H "Content-Type: application/json" \\`);
  console.log(`    -d '{"sender":"system","receiver":"user01","title":"Build Success","content":"Your build has completed."}'`);
  console.log('');
  console.log('Press Ctrl+C to stop');
});

// 处理进程信号
process.on('SIGINT', () => {
  console.log('\nShutting down Notification Server...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\nShutting down Notification Server...');
  process.exit(0);
});
