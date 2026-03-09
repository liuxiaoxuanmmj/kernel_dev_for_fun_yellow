# Mock OAuth服务器使用指南

## 目录

1. [概述](#1-概述)
2. [快速开始](#2-快速开始)
3. [配置说明](#3-配置说明)
4. [使用方法](#4-使用方法)
5. [测试验证](#5-测试验证)
6. [故障排查](#6-故障排查)
7. [生产环境切换](#7-生产环境切换)

---

## 1. 概述

### 1.1 什么是Mock OAuth服务器

Mock OAuth服务器是一个用于开发和测试的模拟OAuth2.0服务器，它模拟真实OAuth服务器的行为，但不需要真实的用户认证系统。

### 1.2 为什么使用Mock OAuth服务器

- **开发便利**: 无需配置真实的OAuth服务器即可开发OAuth功能
- **快速测试**: 自动批准授权请求，加快测试流程
- **独立开发**: 不依赖外部OAuth服务，可离线开发
- **安全隔离**: 开发环境不暴露真实用户数据

### 1.3 Mock服务器特性

- ✅ **自动批准**: 所有授权请求自动批准
- ✅ **默认用户**: 返回固定的模拟用户信息
- ✅ **Token生成**: 自动生成访问令牌
- ✅ **完整流程**: 支持完整的OAuth2.0授权码流程

---

## 2. 快速开始

### 2.1 安装依赖

Mock OAuth服务器使用 `oauth2-mock-server` npm包：

```bash
# 全局安装（可选）
npm install -g oauth2-mock-server

# 或在项目中安装
npm install oauth2-mock-server --save-dev
```

### 2.2 启动Mock服务器

#### 方式1: 使用启动脚本（推荐）

```bash
./manage.sh mock
```

#### 方式2: 直接运行Node.js脚本

```bash
node mock-oauth-server.js
```

#### 方式3: 后台运行

```bash
nohup node mock-oauth-server.js > mock-oauth.log 2>&1 &
```

#### 方式4: 使用npx

```bash
npx oauth2-mock-server --port 3456
```

### 2.3 验证服务

```bash
# 测试授权端点
curl http://localhost:3456/authorize

# 应该返回HTML授权页面或重定向
```

---

## 3. 配置说明

### 3.1 后端配置

编辑 `backend/.env`：

```env
# Mock OAuth配置
OAUTH_AUTHORIZATION_URL=http://localhost:3456/authorize
OAUTH_TOKEN_URL=http://localhost:3456/token
OAUTH_USER_INFO_URL=http://localhost:3456/userinfo
OAUTH_CLIENT_ID=mock-client-id
OAUTH_CLIENT_SECRET=mock-client-secret
OAUTH_CALLBACK_URL=http://localhost:3000/api/auth/oauth/callback
OAUTH_SCOPE=base.profile
```

### 3.2 前端配置

编辑 `frontend/.env`：

```env
VITE_OAUTH_ENABLED=true
```

### 3.3 端口说明

| 服务 | 端口 | 说明 |
|------|------|------|
| Mock OAuth | 3456 | OAuth模拟服务器 |
| 后端API | 3000 | NestJS后端服务 |
| 前端 | 3001 | React前端服务 |

### 3.4 默认用户信息

Mock服务器返回固定的模拟用户信息：

```json
{
  "username": "mock-user",
  "email": "mock-user@example.com",
  "name": "Mock User"
}
```

### 3.5 OAuth参数

| 参数 | 值 | 说明 |
|------|-----|------|
| response_type | code | 授权码模式 |
| client_id | mock-client-id | 客户端ID |
| client_secret | mock-client-secret | 客户端密钥 |
| redirect_uri | http://localhost:3000/api/auth/oauth/callback | 回调地址 |
| scope | openid profile email | 权限范围 |
| authorizationURL | http://localhost:3456/authorize | 授权端点 |
| tokenURL | http://localhost:3456/token | Token端点 |
| userInfoURL | http://localhost:3456/userinfo | 用户信息端点 |

---

## 4. 使用方法

### 4.1 完整启动流程

```bash
# 1. 启动Mock OAuth
./manage.sh mock

# 2. 等待启动完成
sleep 3

# 3. 启动后端（新终端）
cd backend && npm run start:dev

# 4. 启动前端（新终端）
cd frontend && npm run dev

# 5. 访问应用
# http://localhost:3001/login
```

### 4.2 OAuth登录流程

1. 访问 http://localhost:3001/login
2. 确保看到"企业登录"页签
3. 点击华为Logo
4. 应该跳转到Mock OAuth授权页面
5. 授权后自动返回并登录成功

### 4.3 测试场景

#### 场景1: 首次OAuth登录

1. 用户点击华为Logo
2. 跳转到Mock授权页面
3. 自动批准授权
4. 返回应用，创建新用户
5. 登录成功

#### 场景2: 再次OAuth登录

1. 用户点击华为Logo
2. 跳转到Mock授权页面
3. 自动批准授权
4. 返回应用，更新用户信息
5. 登录成功

#### 场景3: OAuth用户设置密码

1. OAuth登录成功
2. 访问个人设置
3. 设置密码
4. 之后可使用密码登录

### 4.4 自动化脚本

创建 `start-all.sh`：

```bash
#!/bin/bash

# 启动Mock OAuth
./manage.sh mock
sleep 3

# 启动后端
cd backend
npm run start:dev > ../backend.log 2>&1 &
BACKEND_PID=$!
cd ..

# 启动前端
cd frontend
npm run dev > ../frontend.log 2>&1 &
FRONTEND_PID=$!
cd ..

echo "所有服务已启动"
echo "Mock OAuth PID: (check mock-oauth.log)"
echo "Backend PID: $BACKEND_PID"
echo "Frontend PID: $FRONTEND_PID"
echo ""
echo "访问: http://localhost:3001"
```

---

## 5. 测试验证

### 5.1 检查Mock服务器

```bash
# 测试授权端点
curl http://localhost:3456/authorize

# 应该返回授权页面或重定向
```

### 5.2 检查后端

```bash
# 测试OAuth端点
curl http://localhost:3000/api/auth/oauth

# 应该返回302重定向到Mock服务器
```

### 5.3 完整流程测试

```bash
# 1. Mock服务器运行
curl http://localhost:3456/authorize

# 2. 后端运行
curl http://localhost:3000/api

# 3. 前端运行
curl http://localhost:3001

# 4. 浏览器测试
# 访问 http://localhost:3001/login
# 点击华为Logo
# 应该完成OAuth流程
```

### 5.4 测试Token端点

```bash
# 测试Mock OAuth token端点
curl -X POST http://localhost:3456/token \
  -H "Content-Type: application/x-www-form-urlencoded" \
  -d "grant_type=authorization_code&code=test-code&redirect_uri=http://localhost:3000/api/auth/oauth/callback&client_id=mock-client-id&client_secret=mock-client-secret"
```

### 5.5 测试用户信息端点

```bash
# 获取Token后测试
curl http://localhost:3000/api/auth/me \
  -H "Authorization: Bearer YOUR_TOKEN"
```

---

## 6. 故障排查

### 6.1 Mock服务器启动失败

**检查端口是否被占用**：
```bash
lsof -i :3456

# 如果被占用，杀掉进程
lsof -ti :3456 | xargs kill -9
```

### 6.2 OAuth登录失败

**检查清单**：
- [ ] Mock服务器是否运行（端口3456）
- [ ] 后端是否运行（端口3000）
- [ ] 前端是否运行（端口3001）
- [ ] 后端配置是否正确
- [ ] 前端VITE_OAUTH_ENABLED是否为true

**调试步骤**：
```bash
# 1. 测试Mock服务器
curl http://localhost:3456/authorize

# 2. 测试后端OAuth端点
curl -v http://localhost:3000/api/auth/oauth

# 3. 查看后端日志
# 检查是否有错误信息

# 4. 查看浏览器控制台
# 检查网络请求
```

### 6.3 Token错误

**症状**: `Failed to obtain access token`

**原因**: Mock OAuth服务器token端点配置问题

**解决**:
```bash
# 重启Mock OAuth服务器
lsof -ti :3456 | xargs kill -9
./manage.sh mock
```

### 6.4 授权参数错误

**症状**: `Invalid redirectUri type`

**原因**: 缺少`redirect_uri`参数

**解决**: 确保URL包含所有必需参数

**正确的授权URL**：
```
http://localhost:3456/authorize?response_type=code&client_id=mock-client-id&redirect_uri=http://localhost:3000/api/auth/oauth/callback&scope=openid%20profile%20email
```

### 6.5 如何停止服务

```bash
# 停止Mock OAuth
lsof -ti :3456 | xargs kill -9

# 停止后端
lsof -ti :3000 | xargs kill -9

# 停止前端
lsof -ti :3001 | xargs kill -9

# 或使用PM2
pm2 stop all
```

### 6.6 日志查看

**Mock OAuth日志**：
```bash
# 实时查看
tail -f mock-oauth.log

# 查看最近日志
tail -50 mock-oauth.log
```

**后端日志**：
```bash
# 如果使用npm启动，日志直接输出到控制台

# 如果需要保存日志
cd backend
npm run start:dev > ../backend.log 2>&1 &
tail -f ../backend.log
```

---

## 7. 生产环境切换

### 7.1 切换到真实OAuth服务器

1. **修改后端配置** `backend/.env`：
```env
OAUTH_AUTHORIZATION_URL=http://real-oauth-server/oauth/authorize
OAUTH_TOKEN_URL=http://real-oauth-server/oauth/token
OAUTH_USER_INFO_URL=http://real-oauth-server/api/userinfo
OAUTH_CLIENT_ID=real-client-id
OAUTH_CLIENT_SECRET=real-client-secret
```

2. **重启后端**：
```bash
cd backend
npm run start:dev
```

3. **停止Mock服务器**：
```bash
lsof -ti :3456 | xargs kill -9
```

### 7.2 配置对比

| 配置项 | 开发环境（Mock） | 生产环境（真实） |
|--------|------------------|------------------|
| OAuth服务器 | localhost:3456 | 真实OAuth服务器 |
| 授权URL | http://localhost:3456/authorize | https://oauth.server.com/authorize |
| Token URL | http://localhost:3456/token | https://oauth.server.com/token |
| 用户信息URL | http://localhost:3456/userinfo | https://oauth.server.com/userinfo |
| Client ID | mock-client-id | 真实Client ID |
| Client Secret | mock-client-secret | 真实Client Secret |
| 用户认证 | 自动批准 | 真实用户认证 |

### 7.3 回滚方案

如果生产环境OAuth失败，可以临时切换回Mock模式：

```bash
# 修改配置
vim backend/.env

# 使用Mock OAuth
OAUTH_AUTHORIZATION_URL=http://localhost:3456/authorize
OAUTH_TOKEN_URL=http://localhost:3456/token
OAUTH_USER_INFO_URL=http://localhost:3456/userinfo

# 重启服务
pm2 restart backend
```

---

## 附录

### A. Mock OAuth服务器实现

`mock-oauth-server.js` 示例：

```javascript
const { OAuth2Server } = require('oauth2-mock-server');

async function startServer() {
  const server = new OAuth2Server();

  // 配置服务
  await server.issuer.keys.add({
    kty: 'RSA',
    kid: 'test-key',
    // ... RSA密钥配置
  });

  // 启动服务
  await server.start(3456, 'localhost');
  console.log('Mock OAuth server started on port 3456');
}

startServer().catch(console.error);
```

### B. 启动脚本示例

`manage.sh mock`：

```bash
#!/bin/bash

# 检查端口是否被占用
if lsof -i :3456 > /dev/null 2>&1; then
  echo "Port 3456 is already in use"
  echo "Killing existing process..."
  lsof -ti :3456 | xargs kill -9
  sleep 2
fi

# 启动Mock OAuth服务器
echo "Starting Mock OAuth server..."
nohup node mock-oauth-server.js > mock-oauth.log 2>&1 &
MOCK_PID=$!

# 等待启动
sleep 3

# 验证服务
if curl -s http://localhost:3456/authorize > /dev/null; then
  echo "Mock OAuth server started successfully (PID: $MOCK_PID)"
else
  echo "Failed to start Mock OAuth server"
  exit 1
fi
```

### C. 常用命令

```bash
# 启动Mock OAuth
./manage.sh mock

# 检查服务状态
curl http://localhost:3456/authorize

# 查看日志
tail -f mock-oauth.log

# 停止服务
lsof -ti :3456 | xargs kill -9

# 检查端口
lsof -i :3456
```

---

**文档版本**: v2.0  
**创建日期**: 2026-03-05  
**最后更新**: 2026-03-09  
**维护团队**: 开发团队
