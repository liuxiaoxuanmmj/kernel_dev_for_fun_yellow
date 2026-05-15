const express = require('express');
const cors = require('cors');
const crypto = require('crypto');

const app = express();
const PORT = 3456;

// 中间件
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// 存储授权码和token
const authCodes = new Map();
const accessTokens = new Map();

// 授权端点
app.get('/authorize', (req, res) => {
  const { response_type, client_id, redirect_uri, scope, state } = req.query;

  console.log('Authorization request:', { response_type, client_id, redirect_uri, scope, state });

  // 生成授权码
  const code = crypto.randomBytes(16).toString('hex');
  authCodes.set(code, {
    client_id,
    redirect_uri,
    scope,
    expires_at: Date.now() + 60000 // 1分钟过期
  });

  // 重定向回客户端
  const redirectUrl = `${redirect_uri}?code=${code}&state=${state || ''}`;
  console.log('Redirecting to:', redirectUrl);
  res.redirect(redirectUrl);
});

// Token端点
app.post('/token', (req, res) => {
  const { grant_type, code, redirect_uri, client_id, client_secret } = req.body;

  console.log('Token request:', { grant_type, code, redirect_uri, client_id });

  // 验证授权码
  const authCode = authCodes.get(code);
  if (!authCode) {
    return res.status(400).json({ error: 'invalid_grant', error_description: 'Invalid authorization code' });
  }

  // 检查授权码是否过期
  if (Date.now() > authCode.expires_at) {
    authCodes.delete(code);
    return res.status(400).json({ error: 'invalid_grant', error_description: 'Authorization code expired' });
  }

  // 验证client_id和redirect_uri
  if (authCode.client_id !== client_id || authCode.redirect_uri !== redirect_uri) {
    return res.status(400).json({ error: 'invalid_client', error_description: 'Client mismatch' });
  }

  // 删除已使用的授权码
  authCodes.delete(code);

  // 生成access token
  const accessToken = crypto.randomBytes(32).toString('hex');
  const refreshToken = crypto.randomBytes(32).toString('hex');

  accessTokens.set(accessToken, {
    client_id,
    scope: authCode.scope,
    expires_at: Date.now() + 3600000 // 1小时过期
  });

  // 返回token
  const response = {
    access_token: accessToken,
    token_type: 'Bearer',
    expires_in: 3600,
    refresh_token: refreshToken,
    scope: authCode.scope
  };

  console.log('Token response:', response);
  res.json(response);
});

// 用户信息端点 - POST 方式（华为 OAuth 兼容）
app.post('/userinfo', (req, res) => {
  console.log('=== POST /userinfo endpoint called ===');
  console.log('Request body:', req.body);

  // 华为 OAuth 将 access_token 放在请求体中
  const { access_token, client_id } = req.body;

  // 也支持标准的 Authorization header 方式
  const authHeader = req.headers.authorization;
  let accessToken = access_token;

  if (!accessToken && authHeader && authHeader.startsWith('Bearer ')) {
    accessToken = authHeader.substring(7);
  }

  if (!accessToken) {
    return res.status(401).json({ error: 'invalid_token', error_description: 'Missing or invalid authorization header' });
  }

  const tokenInfo = accessTokens.get(accessToken);

  if (!tokenInfo) {
    return res.status(401).json({ error: 'invalid_token', error_description: 'Invalid access token' });
  }

  // 检查token是否过期
  if (Date.now() > tokenInfo.expires_at) {
    accessTokens.delete(accessToken);
    return res.status(401).json({ error: 'invalid_token', error_description: 'Access token expired' });
  }

  // 返回用户信息 - 管理员权限
  const userInfo = {
    uid: 'mMOCK_ADMIN_001',
    employeeNumber: 'MOCK_ADMIN_001',
    displayNameCn: 'Mock_管理员',
    email: 'mock-admin@example.com',
    role: 'ADMINISTRATOR'
  };

  console.log('Userinfo response (POST):', userInfo);
  res.json(userInfo);
});

// Token 失效端点（华为 OAuth 兼容，同时支持 logout 功能）
app.post('/revoke', (req, res) => {
  console.log('=== POST /revoke endpoint called ===');
  console.log('Query params:', req.query);

  const { client_id, client_secret, token, token_type } = req.query;

  console.log(`Revoking token - client_id: ${client_id}, token_type: ${token_type}`);

  // 验证 client_id（如果提供了的话）
  if (client_id && client_id !== 'mock-client-id') {
    return res.status(400).json({ error: 'invalid_client', error_description: 'Invalid client_id' });
  }

  // 删除指定的 token
  if (token && accessTokens.has(token)) {
    accessTokens.delete(token);
    console.log('Token revoked successfully:', token.substring(0, 20) + '...');
  }

  // 清理所有过期的授权码
  for (const [code, authCode] of authCodes.entries()) {
    if (Date.now() > authCode.expires_at) {
      authCodes.delete(code);
      console.log('Expired auth code deleted:', code.substring(0, 20) + '...');
    }
  }

  // 清理所有过期的 access token
  for (const [tokenKey, tokenInfo] of accessTokens.entries()) {
    if (Date.now() > tokenInfo.expires_at) {
      accessTokens.delete(tokenKey);
      console.log('Expired access token deleted:', tokenKey.substring(0, 20) + '...');
    }
  }

  // 返回成功响应
  const response = {
    status: 'success',
    message: 'Token revoked successfully'
  };

  console.log('Revoke response:', response);
  return res.json(response);
});

// Logout 端点（华为 OAuth 兼容）
// 请求方式: 重定向
// 请求URI: /saaslogin1/oauth2/logout?clientId=&redirect=
app.get('/logout', (req, res) => {
  console.log('=== GET /logout endpoint called ===');
  console.log('Query params:', req.query);

  // 华为 OAuth logout 参数
  const { clientId, redirect } = req.query;

  // 也支持标准的 token 和 redirect_uri 参数
  const { token, redirect_uri } = req.query;
  const authHeader = req.headers.authorization;
  let accessToken = token;

  if (!accessToken && authHeader && authHeader.startsWith('Bearer ')) {
    accessToken = authHeader.substring(7);
  }

  // 清理 access token
  if (accessToken && accessTokens.has(accessToken)) {
    accessTokens.delete(accessToken);
    console.log('Access token deleted:', accessToken.substring(0, 20) + '...');
  }

  // 清理所有过期的授权码
  for (const [code, authCode] of authCodes.entries()) {
    if (Date.now() > authCode.expires_at) {
      authCodes.delete(code);
      console.log('Expired auth code deleted:', code.substring(0, 20) + '...');
    }
  }

  // 清理所有过期的 access token
  for (const [tokenKey, tokenInfo] of accessTokens.entries()) {
    if (Date.now() > tokenInfo.expires_at) {
      accessTokens.delete(tokenKey);
      console.log('Expired access token deleted:', tokenKey.substring(0, 20) + '...');
    }
  }

  // 确定重定向地址
  // 优先使用华为 OAuth 的 redirect 参数,其次使用标准的 redirect_uri 参数
  const redirectUrl = redirect || redirect_uri;

  if (redirectUrl) {
    console.log('Redirecting to:', redirectUrl);
    return res.redirect(redirectUrl);
  }

  // 如果没有提供重定向地址,返回成功响应
  const response = {
    status: 'success',
    message: 'User logged out successfully'
  };

  console.log('Logout response:', response);
  res.json(response);
});

// 健康检查
app.get('/health', (req, res) => {
  res.json({ status: 'ok', service: 'mock-oauth-server' });
});

// 调试：打印所有请求
app.use((req, res, next) => {
  console.log(`[${new Date().toISOString()}] ${req.method} ${req.url}`);
  next();
});

// 启动服务器
app.listen(PORT, () => {
  console.log('');
  console.log('✅ Mock OAuth Server v2.0 (with POST /userinfo) is running on http://localhost:' + PORT);
  console.log('');
  console.log('Endpoints:');
  console.log('  - Authorization: http://localhost:' + PORT + '/authorize');
  console.log('  - Token:         http://localhost:' + PORT + '/token');
  console.log('  - UserInfo:      http://localhost:' + PORT + '/userinfo');
  console.log('  - Logout:        http://localhost:' + PORT + '/logout');
  console.log('  - Revoke:        http://localhost:' + PORT + '/revoke');
  console.log('  - Health:        http://localhost:' + PORT + '/health');
  console.log('');
  console.log('Test URL:');
  console.log('  http://localhost:' + PORT + '/authorize?response_type=code&client_id=mock-client-id&redirect_uri=http://localhost:3000/api/auth/oauth/callback&scope=openid%20profile%20email');
  console.log('');
  console.log('Press Ctrl+C to stop');
});

// 处理进程信号
process.on('SIGINT', () => {
  console.log('\nShutting down Mock OAuth Server...');
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\nShutting down Mock OAuth Server...');
  process.exit(0);
});
