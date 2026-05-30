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

const app = express();
const PORT = 3458;
const MAX_STORED_REQUESTS = 10; // 最多保留最近10条请求记录

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 内存存储：请求记录列表，按时间顺序排列（旧的在前面，新的在后面）
const requests = [];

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
app.post('/build', (req, res) => {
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
 * 查看构建触发记录的 Web 页面
 *
 * 请求方式: GET
 * 请求路径: /
 * 功能: 展示内存中暂存的所有请求记录（最多10条），按时间倒序排列（新的在最上面）
 */
app.get('/', (req, res) => {
  // 倒序排列，最新的在前面
  const reversed = [...requests].reverse();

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
    .form-group { margin-bottom: 16px; }
    label { display: block; font-weight: 600; color: #333; margin-bottom: 6px; }
    input[type="text"], select { width: 100%; padding: 8px 12px; border: 1px solid #d9d9d9; border-radius: 4px; font-size: 14px; box-sizing: border-box; }
    input[type="text"]:focus, select:focus { outline: none; border-color: #1890ff; }
    button { background: #1890ff; color: #fff; border: none; padding: 8px 20px; border-radius: 4px; font-size: 14px; cursor: pointer; }
    button:hover { background: #40a9ff; }
    button:disabled { background: #bfbfbf; cursor: not-allowed; }
    .result { margin-top: 16px; padding: 10px 14px; border-radius: 4px; font-size: 14px; display: none; }
    .result.success { background: #f6ffed; border: 1px solid #b7eb8f; color: #389e0d; display: block; }
    .result.error { background: #fff2f0; border: 1px solid #ffccc7; color: #cf1322; display: block; }
    .note { margin-top: 16px; padding: 10px; background: #f6ffed; border-left: 4px solid #52c41a; color: #333; font-size: 13px; }
    .note code { background: #f0f0f0; padding: 2px 6px; border-radius: 3px; font-family: monospace; }
    .section-title { font-size: 18px; font-weight: 600; color: #333; margin-bottom: 12px; }
    .flex { display: flex; gap: 24px; }
    .flex > .card { flex: 1; margin-bottom: 0; }
    @media (max-width: 900px) { .flex { flex-direction: column; } .flex > .card { margin-bottom: 24px; } }
  </style>
</head>
<body>
  <h1>🔧 模拟 Jenkins 构建触发服务</h1>

  <div class="flex">
    <!-- 左侧：回调表单 -->
    <div class="card" style="flex: 0 0 420px;">
      <h2>📝 模拟回调</h2>
      <div class="subtitle" style="margin-top:-8px;">填写 change_id 和校验结果，模拟 Jenkins 向本平台上传结果</div>

      <div class="form-group">
        <label for="changeId">change_id</label>
        <input type="text" id="changeId" placeholder="例如: I1234567890abcdef1234567890abcdef123456789">
      </div>

      <div class="form-group">
        <label for="result">校验结果</label>
        <select id="result" onchange="toggleReasonRequired()">
          <option value="pass">pass（通过）</option>
          <option value="fail">fail（失败）</option>
        </select>
      </div>

      <div class="form-group">
        <label for="reason">失败原因 <span id="reasonRequiredTag" style="color:#999;font-size:12px;">（失败时必填）</span></label>
        <textarea id="reason" rows="3" placeholder="校验失败时，请填写失败原因"></textarea>
      </div>

      <button id="submitBtn" onclick="submitCallback()">提交回调</button>

      <div id="resultBox" class="result"></div>

      <div class="note">
        <strong>说明：</strong>点击提交后，会向 <code>POST /api/jenkins/patchset-check-result</code> 发送 JSON 请求，内容格式为 <code>{change_id, result, reason}</code>（result=fail 时 reason 必填）。
      </div>
    </div>

    <!-- 右侧：触发记录 -->
    <div class="card">
      <div class="section-title">📋 最近接收到的构建触发请求</div>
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

  <div style="margin-top: 8px; color: #999; font-size: 12px;">
    服务端口: ${PORT} | API 接口: POST /build (Basic Auth + form-urlencoded)
  </div>

  <script>
    function toggleReasonRequired() {
      const result = document.getElementById('result').value;
      const reasonLabel = document.querySelector('label[for="reason"]');
      const reasonTag = document.getElementById('reasonRequiredTag');
      if (result === 'fail') {
        reasonTag.style.color = '#cf1322';
        reasonTag.textContent = '（必填）';
      } else {
        reasonTag.style.color = '#999';
        reasonTag.textContent = '（失败时必填）';
      }
    }

    async function submitCallback() {
      const changeId = document.getElementById('changeId').value.trim();
      const result = document.getElementById('result').value;
      const reason = document.getElementById('reason').value.trim();
      const btn = document.getElementById('submitBtn');
      const resultBox = document.getElementById('resultBox');

      if (!changeId) {
        resultBox.className = 'result error';
        resultBox.textContent = '请输入 change_id';
        return;
      }
      if (result === 'fail' && !reason) {
        resultBox.className = 'result error';
        resultBox.textContent = '校验失败时，失败原因（reason）不能为空';
        return;
      }

      btn.disabled = true;
      btn.textContent = '提交中...';
      resultBox.className = 'result';
      resultBox.textContent = '';

      try {
        const payload = { change_id: changeId, result: result };
        if (reason) {
          payload.reason = reason;
        }
        const response = await fetch('http://localhost:3000/api/jenkins/patchset-check-result', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });

        const data = await response.json();

        if (response.ok) {
          resultBox.className = 'result success';
          resultBox.textContent = '回调成功：' + JSON.stringify(data, null, 2);
        } else {
          resultBox.className = 'result error';
          resultBox.textContent = '回调失败 (' + response.status + ')：' + JSON.stringify(data, null, 2);
        }
      } catch (err) {
        resultBox.className = 'result error';
        resultBox.textContent = '请求异常：' + err.message;
      } finally {
        btn.disabled = false;
        btn.textContent = '提交回调';
      }
    }
  </script>
</body>
</html>
  `;

  res.setHeader('Content-Type', 'text/html; charset=utf-8');
  res.send(html);
});

/**
 * 模拟 Jenkins 回调页面
 *
 * 提供一个表单，用于手动模拟 Jenkins 完成构建后向本平台回调结果。
 * 请求方式: GET
 * 请求路径: /callback-form
 */
app.get('/callback-form', (req, res) => {
  const html = `
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <title>模拟 Jenkins 回调 - 提交校验结果</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; margin: 40px; background: #f5f5f5; }
    .container { max-width: 600px; margin: 0 auto; background: #fff; padding: 32px; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); }
    h1 { color: #333; margin-top: 0; }
    .subtitle { color: #666; margin-bottom: 24px; }
    .form-group { margin-bottom: 20px; }
    label { display: block; font-weight: 600; color: #333; margin-bottom: 8px; }
    input[type="text"], select { width: 100%; padding: 10px 12px; border: 1px solid #d9d9d9; border-radius: 4px; font-size: 14px; box-sizing: border-box; }
    input[type="text"]:focus, select:focus { outline: none; border-color: #1890ff; }
    button { background: #1890ff; color: #fff; border: none; padding: 10px 24px; border-radius: 4px; font-size: 14px; cursor: pointer; }
    button:hover { background: #40a9ff; }
    button:disabled { background: #bfbfbf; cursor: not-allowed; }
    .result { margin-top: 20px; padding: 12px 16px; border-radius: 4px; font-size: 14px; display: none; }
    .result.success { background: #f6ffed; border: 1px solid #b7eb8f; color: #389e0d; display: block; }
    .result.error { background: #fff2f0; border: 1px solid #ffccc7; color: #cf1322; display: block; }
    .note { margin-top: 20px; padding: 12px; background: #f6ffed; border-left: 4px solid #52c41a; color: #333; font-size: 13px; }
    .note code { background: #f0f0f0; padding: 2px 6px; border-radius: 3px; font-family: monospace; }
  </style>
</head>
<body>
  <div class="container">
    <h1>🔧 模拟 Jenkins 回调</h1>
    <div class="subtitle">填写 change_id 和校验结果，模拟 Jenkins 向本平台上传结果</div>

    <div class="form-group">
      <label for="changeId">change_id</label>
      <input type="text" id="changeId" placeholder="例如: I1234567890abcdef1234567890abcdef123456789">
    </div>

    <div class="form-group">
      <label for="result">校验结果</label>
      <select id="result" onchange="toggleReasonRequired()">
        <option value="pass">pass（通过）</option>
        <option value="fail">fail（失败）</option>
      </select>
    </div>

    <div class="form-group">
      <label for="reason">失败原因 <span id="reasonRequiredTag" style="color:#999;font-size:12px;">（失败时必填）</span></label>
      <textarea id="reason" rows="3" placeholder="校验失败时，请填写失败原因" style="width:100%;padding:10px 12px;border:1px solid #d9d9d9;border-radius:4px;font-size:14px;box-sizing:border-box;"></textarea>
    </div>

    <button id="submitBtn" onclick="submitCallback()">提交回调</button>

    <div id="resultBox" class="result"></div>

    <div class="note">
      <strong>说明：</strong>点击提交后，会向 <code>POST http://localhost:3000/api/jenkins/patchset-check-result</code> 发送 JSON 请求，内容格式为 <code>{change_id, result, reason}</code>（result=fail 时 reason 必填）。
    </div>
  </div>

  <script>
    function toggleReasonRequired() {
      const result = document.getElementById('result').value;
      const reasonTag = document.getElementById('reasonRequiredTag');
      if (result === 'fail') {
        reasonTag.style.color = '#cf1322';
        reasonTag.textContent = '（必填）';
      } else {
        reasonTag.style.color = '#999';
        reasonTag.textContent = '（失败时必填）';
      }
    }

    async function submitCallback() {
      const changeId = document.getElementById('changeId').value.trim();
      const result = document.getElementById('result').value;
      const reason = document.getElementById('reason').value.trim();
      const btn = document.getElementById('submitBtn');
      const resultBox = document.getElementById('resultBox');

      if (!changeId) {
        resultBox.className = 'result error';
        resultBox.textContent = '请输入 change_id';
        return;
      }
      if (result === 'fail' && !reason) {
        resultBox.className = 'result error';
        resultBox.textContent = '校验失败时，失败原因（reason）不能为空';
        return;
      }

      btn.disabled = true;
      btn.textContent = '提交中...';
      resultBox.className = 'result';
      resultBox.textContent = '';

      try {
        const payload = { change_id: changeId, result: result };
        if (reason) {
          payload.reason = reason;
        }
        const response = await fetch('http://localhost:3000/api/jenkins/patchset-check-result', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        });

        const data = await response.json();

        if (response.ok) {
          resultBox.className = 'result success';
          resultBox.textContent = '回调成功：' + JSON.stringify(data, null, 2);
        } else {
          resultBox.className = 'result error';
          resultBox.textContent = '回调失败 (' + response.status + ')：' + JSON.stringify(data, null, 2);
        }
      } catch (err) {
        resultBox.className = 'result error';
        resultBox.textContent = '请求异常：' + err.message;
      } finally {
        btn.disabled = false;
        btn.textContent = '提交回调';
      }
    }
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
  res.json({ status: 'ok', service: 'mock-jenkins-server', storedCount: requests.length });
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
  console.log('✅ Mock Jenkins Build Trigger Server is running on http://localhost:' + PORT);
  console.log('');
  console.log('Endpoints:');
  console.log('  - Trigger build:   POST http://localhost:' + PORT + '/build');
  console.log('  - Callback form:   GET  http://localhost:' + PORT + '/callback-form');
  console.log('  - View records:    GET  http://localhost:' + PORT + '/');
  console.log('  - Health check:    GET  http://localhost:' + PORT + '/health');
  console.log('');
  console.log('Example curl:');
  console.log('  curl -X POST -u ${USER}:${TOKEN} "http://localhost:' + PORT + '/build" \\');
  console.log('    -d "branch=main&changeid=12345&project=my-project"');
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
