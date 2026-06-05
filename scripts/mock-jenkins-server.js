/**
 * 模拟 Jenkins 构建触发服务 (Mock Jenkins Build Trigger Service)
 *
 * 该服务用于模拟 Jenkins 远程触发构建的接口。业务系统可以像调用真实 Jenkins 一样
 * 向本服务发送构建触发请求，本服务会将请求中的认证信息和参数暂存到内存中，
 * 并通过一个简单的 Web 页面展示出来，方便开发调试阶段查看"触发"的构建内容。
 *
 * 端口: 3458
 */

const express = require('express');
const cors = require('cors');
const multer = require('multer');

const app = express();
const PORT = 3458;
const MAX_STORED_REQUESTS = 10; // 最多保留最近10条请求记录

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
const upload = multer(); // 用于解析 multipart/form-data（纯文本字段）

// 内存存储：请求记录列表，按时间顺序排列（旧的在前面，新的在后面）
const requests = [];
const releaseBuildRequests = [];

/**
 * 接收构建触发请求的 API 接口
 *
 * 请求方式: POST
 * 请求路径: /build
 * 认证方式: HTTP Basic Auth (Authorization: Basic base64(user:token))
 * 请求体(form-urlencoded):
 *   - branch   string  分支名称
 *   - changeId string  变更ID
 *
 * 成功响应: { success: true, message: 'Build trigger received' }
 */
app.post('/patchset-check', (req, res) => {
  // 从 Authorization 头中解析 Basic Auth 的 USER 和 TOKEN
  const authHeader = req.headers.authorization || '';
  let user = '';
  let token = '';

  if (authHeader.startsWith('Basic ')) {
    const base64Credentials = authHeader.slice('Basic '.length);
    const credentials = Buffer.from(base64Credentials, 'base64').toString('utf-8');
    const [u, ...t] = credentials.split(':');
    user = u || '';
    token = t.join(':') || ''; // TOKEN 中可能包含冒号，需保留
  }

  // 从请求体中读取参数
  const { branch, changeid, project } = req.body;

  const record = {
    id: Date.now(), // 用时间戳作为简单唯一ID
    user,
    token,
    branch: branch || '',
    changeId: changeid || '', // 注意：form 字段名是 changeid，但我们存储为 changeId
    project: project || '',
    receivedAt: new Date().toLocaleString('zh-CN'),
  };

  // 存入内存数组
  requests.push(record);

  // 超过上限时，移除最旧的记录（数组头部）
  if (requests.length > MAX_STORED_REQUESTS) {
    requests.shift();
  }

  console.log(`[${new Date().toISOString()}] Build trigger received: user="${user}", branch="${branch || ''}", changeId="${changeid || ''}", project="${project || ''}"`);

  res.json({
    success: true,
    message: 'Build trigger received',
    id: record.id,
  });
});

/**
 * 模拟触发版本构建的 API 接口
 *
 * 请求方式: POST
 * 请求路径: /trigger-release-build
 * 认证方式: HTTP Basic Auth (Authorization: Basic base64(user:token))
 * 请求体(form-urlencoded):
 *   - qualityservice_id    string  质量服务ID
 *   - change_id            string  变更ID
 *   - changeid_ldk6.6      string  ldk6.6变更ID
 *
 * 成功响应: { success: true, message: 'Release build trigger received' }
 */
app.post('/version-build', upload.none(), (req, res) => {
  const record = {
    id: Date.now(),
    headers: { ...req.headers },
    body: { ...req.body },
    receivedAt: new Date().toLocaleString('zh-CN'),
  };

  // 删除敏感头信息
  delete record.headers.cookie;

  releaseBuildRequests.push(record);

  if (releaseBuildRequests.length > MAX_STORED_REQUESTS) {
    releaseBuildRequests.shift();
  }

  console.log(`[${new Date().toISOString()}] Release build trigger received:`);
  console.log('  Headers:', JSON.stringify(record.headers, null, 2));
  console.log('  Body:', JSON.stringify(record.body, null, 2));

  res.json({
    success: true,
    message: 'Release build trigger received',
    id: record.id,
  });
});

/**
 * 查看构建触发记录的 Web 页面
 *
 * 请求方式: GET
 * 请求路径: /
 * 功能: 展示内存中暂存的所有请求记录（最多10条），按时间倒序排列（新的在最上面）
 */
app.get('/', (req, res) => {
  // 倒序排列，最新的在前面
  const reversed = [...requests].reverse();
  const reversedRelease = [...releaseBuildRequests].reverse();

  const rows = reversed.map((r, index) => `
    <tr>
      <td>${index + 1}</td>
      <td>${escapeHtml(r.receivedAt)}</td>
      <td>${escapeHtml(r.user)}</td>
      <td style="font-family: monospace; word-break: break-all;">${escapeHtml(r.token)}</td>
      <td>${escapeHtml(r.branch)}</td>
      <td>${escapeHtml(r.changeId)}</td>
      <td>${escapeHtml(r.project)}</td>
    </tr>
  `).join('');

  const releaseRows = reversedRelease.map((r, index) => `
    <tr>
      <td>${index + 1}</td>
      <td>${escapeHtml(r.receivedAt)}</td>
      <td><pre style="margin:0;white-space:pre-wrap;word-break:break-all;">${escapeHtml(JSON.stringify(r.headers, null, 2))}</pre></td>
      <td><pre style="margin:0;white-space:pre-wrap;word-break:break-all;">${escapeHtml(JSON.stringify(r.body, null, 2))}</pre></td>
    </tr>
  `).join('');

  const html = `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <title>模拟 Jenkins 构建触发 - 请求记录</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; margin: 40px; background: #f5f5f5; }
    h1 { color: #333; }
    h2 { color: #333; margin-top: 0; }
    .subtitle { color: #666; margin-bottom: 20px; }
    .card { background: #fff; padding: 24px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); margin-bottom: 24px; }
    table { width: 100%; border-collapse: collapse; }
    th, td { padding: 12px 16px; text-align: left; border-bottom: 1px solid #e8e8e8; }
    th { background: #fafafa; font-weight: 600; color: #333; }
    tr:hover { background: #f0f7ff; }
    .empty { color: #999; padding: 40px; text-align: center; }
    .badge { display: inline-block; padding: 2px 8px; border-radius: 4px; background: #1890ff; color: #fff; font-size: 12px; }
    .section-title { font-size: 18px; font-weight: 600; color: #333; margin-bottom: 12px; }
    pre { background: #f6f8fa; padding: 12px; border-radius: 6px; font-size: 13px; overflow-x: auto; max-height: 400px; overflow-y: auto; }

    .tabs { display: flex; border-bottom: 1px solid #e8e8e8; margin-bottom: 20px; }
    .tab { padding: 10px 20px; cursor: pointer; border-bottom: 2px solid transparent; color: #666; font-weight: 500; }
    .tab:hover { color: #1890ff; }
    .tab.active { color: #1890ff; border-bottom-color: #1890ff; }
    .tab-content { display: none; }
    .tab-content.active { display: block; }
  </style>
</head>
<body>
  <h1>🔧 模拟 Jenkins 构建触发服务</h1>

  <div class="tabs">
    <div class="tab active" onclick="switchTab('build')">📋 Patchset 校验触发 (POST /patchset-check)</div>
    <div class="tab" onclick="switchTab('release')">📋 版本构建触发 (POST /version-build)</div>
  </div>

  <div id="tab-build" class="tab-content active">
    <div class="card">
      <div class="section-title">📋 最近接收到的Patchset 校验触发 (POST /patchset-check)</div>
      <div class="subtitle" style="margin-top:-8px;">最多保留 ${MAX_STORED_REQUESTS} 条记录</div>
      ${rows ? `
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>接收时间</th>
            <th>USER</th>
            <th>TOKEN</th>
            <th>branch</th>
            <th>changeId</th>
            <th>project</th>
          </tr>
        </thead>
        <tbody>
          ${rows}
        </tbody>
      </table>
      ` : '<div class="empty">暂无构建触发记录</div>'}
    </div>
  </div>

  <div id="tab-release" class="tab-content">
    <div class="card">
      <div class="section-title">📋 最近接收到的版本构建触发 (POST /version-build)</div>
      <div class="subtitle" style="margin-top:-8px;">最多保留 ${MAX_STORED_REQUESTS} 条记录</div>
      ${releaseRows ? `
      <table>
        <thead>
          <tr>
            <th style="width:60px;">#</th>
            <th style="width:160px;">接收时间</th>
            <th style="min-width:320px;">Headers</th>
            <th style="min-width:320px;">Body</th>
          </tr>
        </thead>
        <tbody>
          ${releaseRows}
        </tbody>
      </table>
      ` : '<div class="empty">暂无版本构建触发记录</div>'}
    </div>
  </div>

  <div style="margin-top: 8px; color: #999; font-size: 12px;">
    服务端口: ${PORT} | API 接口: POST /patchset-check (Basic Auth + form-urlencoded) | POST /version-build (Basic Auth + form-urlencoded)
  </div>

  <script>
    function switchTab(name) {
      document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
      document.querySelectorAll('.tab-content').forEach(c => c.classList.remove('active'));
      document.querySelector('.tab[onclick="switchTab(\\'' + name + '\\')"]').classList.add('active');
      document.getElementById('tab-' + name).classList.add('active');
      const hash = name === 'build' ? 'patchset-check' : 'version-build';
      if (location.hash !== '#' + hash) {
        history.replaceState(null, null, '#' + hash);
      }
    }

    function initTabFromHash() {
      const hash = location.hash.slice(1);
      if (hash === 'version-build') {
        switchTab('release');
      } else {
        switchTab('build');
      }
    }

    window.addEventListener('hashchange', initTabFromHash);
    initTabFromHash();
  </script>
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
  res.json({ status: 'ok', service: 'mock-jenkins-server', storedCount: requests.length, releaseBuildCount: releaseBuildRequests.length });
});

// 调试：打印所有请求
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// 简单的 HTML 转义，防止 XSS
function escapeHtml(str) {
  if (typeof str !== 'string') {
    str = JSON.stringify(str, null, 2);
  }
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
  console.log('✅ Mock Jenkins Build Trigger Server is running on http://localhost:' + PORT);
  console.log('');
  console.log('Endpoints:');
  console.log('  - Patchset check:       POST http://localhost:' + PORT + '/build');
  console.log('  - Version build:        POST http://localhost:' + PORT + '/trigger-release-build');
  console.log('  - View records:         GET  http://localhost:' + PORT + '/');
  console.log('  - Health check:         GET  http://localhost:' + PORT + '/health');
  console.log('');
  console.log('Example curl:');
  console.log('  curl -X POST -u ${USER}:${TOKEN} "http://localhost:' + PORT + '/build" \\');
  console.log('    -d "branch=main&changeid=12345&project=my-project"');
  console.log('');
  console.log('  curl -X POST -u ${USER}:${TOKEN} "http://localhost:' + PORT + '/trigger-release-build" \\');
  console.log('    -d "qualityservice_id=1&change_id=change_id1%20change_id2&changeid_ldk6.6=change_id3%20change_id4"');
  console.log('');
  console.log('Press Ctrl+C to stop');
});

// 处理进程信号
process.on('SIGINT', () => {
  console.log('\nShutting down Mock Jenkins Server...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\nShutting down Mock Jenkins Server...');
  process.exit(0);
});
