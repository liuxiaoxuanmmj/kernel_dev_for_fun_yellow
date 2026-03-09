# OAuth2.0 完整指南

## 目录

1. [概述](#1-概述)
2. [快速开始](#2-快速开始)
3. [配置说明](#3-配置说明)
4. [开发环境](#4-开发环境)
5. [生产环境部署](#5-生产环境部署)
6. [安全配置](#6-安全配置)
7. [测试指南](#7-测试指南)
8. [故障排查](#8-故障排查)
9. [常见问题](#9-常见问题)

---

## 1. 概述

### 1.1 功能特性

本项目成功集成了 OAuth2.0 内网授权登录功能，实现了企业级单点登录（SSO）。

**核心功能**：
- ✅ OAuth2.0 授权码流程登录
- ✅ 首次登录自动创建用户
- ✅ 再次登录更新用户信息
- ✅ Token 加密存储（AES-256-CBC）
- ✅ State 参数防 CSRF 攻击
- ✅ 传统登录方式保留
- ✅ 用户信息同步（displayName、avatar、department）
- ✅ 双登录方式支持（OAuth + 密码）

### 1.2 技术架构

**认证流程**：
```
用户点击"企业账号登录"
    ↓
重定向到 OAuth 授权服务器
    ↓
用户在 OAuth 服务器登录并授权
    ↓
OAuth 服务器重定向回应用（带 code 和 state）
    ↓
后端用 code 换取 access_token
    ↓
后端用 access_token 获取用户信息
    ↓
查找或创建本地用户
    ↓
生成本地 JWT Token
    ↓
重定向到前端回调页面（带 token）
    ↓
前端存储 token 并跳转到 Dashboard
```

**技术栈**：
- **后端**: NestJS, Passport, passport-oauth2, Prisma, bcrypt, crypto
- **前端**: React, React Router, Ant Design, Axios
- **数据库**: PostgreSQL
- **安全**: JWT, AES-256-CBC, State参数, HTTPS

---

## 2. 快速开始

### 2.1 环境要求

- Node.js >= 18.0.0
- PostgreSQL >= 13.0
- OAuth 服务器（GitLab、Keycloak 或 Mock 服务器）

### 2.2 安装依赖

```bash
# 后端依赖
cd backend
npm install

# 前端依赖
cd frontend
npm install
```

### 2.3 配置环境变量

#### 后端配置 (backend/.env)

```env
# 数据库配置
DATABASE_URL=postgresql://postgres:postgres@localhost:5432/kernel_quality_db

# JWT配置
JWT_SECRET=your-jwt-secret-key
JWT_EXPIRATION=7d

# OAuth配置
OAUTH_AUTHORIZATION_URL=http://localhost:3456/authorize
OAUTH_TOKEN_URL=http://localhost:3456/token
OAUTH_USER_INFO_URL=http://localhost:3456/userinfo
OAUTH_CLIENT_ID=mock-client-id
OAUTH_CLIENT_SECRET=mock-client-secret
OAUTH_CALLBACK_URL=http://localhost:3000/api/auth/oauth/callback
OAUTH_SCOPE=openid profile email

# 加密密钥
ENCRYPTION_SECRET=your-encryption-secret

# 前端URL
FRONTEND_URL=http://localhost:3001

# CORS配置
CORS_ORIGINS=http://localhost:3001

# 服务配置
PORT=3000
NODE_ENV=development
```

#### 前端配置 (frontend/.env)

```env
VITE_API_URL_DEV=http://localhost:3000/api
VITE_API_URL_PROD=/api
VITE_OAUTH_ENABLED=true
```

### 2.4 数据库迁移

```bash
cd backend
npx prisma generate
npx prisma migrate dev
```

### 2.5 启动服务

```bash
# 1. 启动Mock OAuth服务器（开发环境）
./start-mock-oauth.sh

# 2. 启动后端（新终端）
cd backend
npm run start:dev

# 3. 启动前端（新终端）
cd frontend
npm run dev
```

### 2.6 访问应用

访问 http://localhost:3001/login，点击华为Logo进行OAuth登录。

---

## 3. 配置说明

### 3.1 OAuth服务器配置

#### GitLab OAuth

```env
OAUTH_AUTHORIZATION_URL=http://gitlab.company.com/oauth/authorize
OAUTH_TOKEN_URL=http://gitlab.company.com/oauth/token
OAUTH_USER_INFO_URL=http://gitlab.company.com/api/v4/user
OAUTH_CLIENT_ID=your-gitlab-application-id
OAUTH_CLIENT_SECRET=your-gitlab-secret
OAUTH_CALLBACK_URL=http://localhost:3000/api/auth/oauth/callback
OAUTH_SCOPE=api read_user
```

**GitLab配置步骤**：
1. 登录GitLab
2. 进入 Settings > Applications
3. 创建新应用：
   - Name: OS内核质量服务平台
   - Redirect URI: `http://localhost:3000/api/auth/oauth/callback`
   - Scopes: `api`, `read_user`
4. 保存Application ID和Secret

#### Keycloak OAuth

```env
OAUTH_AUTHORIZATION_URL=http://keycloak.company.com/auth/realms/your-realm/protocol/openid-connect/auth
OAUTH_TOKEN_URL=http://keycloak.company.com/auth/realms/your-realm/protocol/openid-connect/token
OAUTH_USER_INFO_URL=http://keycloak.company.com/auth/realms/your-realm/protocol/openid-connect/userinfo
OAUTH_CLIENT_ID=your-client-id
OAUTH_CLIENT_SECRET=your-client-secret
OAUTH_CALLBACK_URL=http://localhost:3000/api/auth/oauth/callback
OAUTH_SCOPE=openid profile email
```

**Keycloak配置步骤**：
1. 登录Keycloak管理控制台
2. 创建新Client：
   - Client ID: your-client-id
   - Client Protocol: openid-connect
   - Access Type: confidential
   - Redirect URIs: `http://localhost:3000/api/auth/oauth/callback`
   - Web Origins: `http://localhost:3001`
3. 在Credentials标签页获取Client Secret

### 3.2 Session配置

OAuth使用state参数需要session支持。

**安装依赖**：
```bash
cd backend
npm install express-session @types/express-session
```

**配置Session** (backend/src/main.ts)：
```typescript
const session = require('express-session');
app.use(
  session({
    secret: process.env.JWT_SECRET || 'oauth-session-secret',
    resave: false,
    saveUninitialized: false,
    cookie: {
      maxAge: 60000 * 60 * 24, // 24小时
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
    },
  }),
);
```

### 3.3 密钥生成

```bash
# 生成JWT密钥
openssl rand -base64 32

# 生成加密密钥
openssl rand -base64 32

# 或使用Node.js
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

---

## 4. 开发环境

### 4.1 使用Mock OAuth服务器

开发环境推荐使用Mock OAuth服务器进行测试。

**启动Mock服务器**：
```bash
# 方式1: 使用启动脚本
./start-mock-oauth.sh

# 方式2: 直接运行
node mock-oauth-server.js

# 方式3: 后台运行
nohup node mock-oauth-server.js > mock-oauth.log 2>&1 &
```

**Mock服务器特性**：
- 自动批准所有授权请求
- 返回固定的模拟用户信息
- 自动生成访问令牌

**默认用户信息**：
```json
{
  "sub": "mock-user-id",
  "username": "mock-user",
  "email": "mock-user@example.com",
  "name": "Mock User"
}
```

### 4.2 端口说明

| 服务 | 端口 | 说明 |
|------|------|------|
| Mock OAuth | 3456 | OAuth模拟服务器 |
| 后端API | 3000 | NestJS后端服务 |
| 前端 | 3001 | React前端服务 |

### 4.3 开发工作流

```bash
# 完整开发流程
# 1. 启动Mock OAuth
./start-mock-oauth.sh

# 2. 等待启动完成
sleep 3

# 3. 启动后端（新终端）
cd backend && npm run start:dev

# 4. 启动前端（新终端）
cd frontend && npm run dev

# 5. 开发和测试
# 访问 http://localhost:3001
# 测试OAuth登录功能

# 6. 完成后停止服务
# Ctrl+C 停止各服务
# 或使用kill命令
lsof -ti :3456 | xargs kill -9
lsof -ti :3000 | xargs kill -9
lsof -ti :3001 | xargs kill -9
```

---

## 5. 生产环境部署

### 5.1 部署前准备

**检查清单**：
- [ ] OAuth 服务器已配置并可用
- [ ] OAuth 应用已创建，获取 Client ID 和 Client Secret
- [ ] 数据库已创建并配置
- [ ] HTTPS 证书已准备
- [ ] 域名已解析到服务器

### 5.2 后端部署

#### 5.2.1 配置环境变量

创建 `backend/.env.production`：

```env
# 数据库配置
DATABASE_URL=postgresql://user:password@host:5432/dbname?sslmode=require

# JWT配置
JWT_SECRET=your-strong-random-secret-key-at-least-32-characters
JWT_EXPIRATION=7d

# OAuth配置
OAUTH_AUTHORIZATION_URL=https://oauth.company.com/oauth/authorize
OAUTH_TOKEN_URL=https://oauth.company.com/oauth/token
OAUTH_USER_INFO_URL=https://oauth.company.com/api/userinfo
OAUTH_CLIENT_ID=your-client-id
OAUTH_CLIENT_SECRET=your-client-secret
OAUTH_CALLBACK_URL=https://your-app.com/api/auth/oauth/callback
OAUTH_SCOPE=openid profile email

# 加密密钥
ENCRYPTION_SECRET=your-256-bit-encryption-secret-key

# 前端URL
FRONTEND_URL=https://your-app.com

# CORS配置
CORS_ORIGINS=https://your-app.com

# 服务配置
NODE_ENV=production
PORT=3000
```

#### 5.2.2 构建和启动

```bash
# 安装依赖
cd backend
npm install --production

# 数据库迁移
npx prisma generate
npx prisma migrate deploy

# 构建
npm run build

# 使用PM2启动
pm2 start dist/main.js --name "backend"
pm2 save
pm2 startup
```

### 5.3 前端部署

#### 5.3.1 配置环境变量

创建 `frontend/.env.production`：

```env
VITE_API_URL_PROD=/api
VITE_OAUTH_ENABLED=true
```

#### 5.3.2 构建和部署

```bash
# 安装依赖
cd frontend
npm install --production

# 构建
npm run build

# 部署dist目录到Web服务器
```

### 5.4 Nginx配置

```nginx
server {
    listen 80;
    server_name your-app.com;
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name your-app.com;

    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    # 前端静态文件
    location / {
        root /path/to/frontend/dist;
        try_files $uri $uri/ /index.html;
    }

    # API代理
    location /api {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    # 安全头
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;
}
```

### 5.5 配置对比

| 配置项 | 开发环境 | 生产环境 |
|--------|----------|----------|
| OAuth服务器 | Mock (localhost:3456) | 真实OAuth服务器 |
| 授权URL | http://localhost:3456/authorize | https://oauth.server.com/authorize |
| Token URL | http://localhost:3456/token | https://oauth.server.com/token |
| 用户信息URL | http://localhost:3456/userinfo | https://oauth.server.com/userinfo |
| 回调URL | http://localhost:3000/api/auth/oauth/callback | https://api.domain.com/api/auth/oauth/callback |
| CORS | http://localhost:3001 | https://your-domain.com |
| 前端URL | http://localhost:3001 | https://your-domain.com |
| HTTPS | 不需要 | 必须 |
| Client ID | mock-client-id | 真实Client ID |
| Client Secret | mock-client-secret | 真实Client Secret |

---

## 6. 安全配置

### 6.1 环境变量安全

**必须修改的配置项**：
```env
# JWT密钥 - 必须使用强随机字符串
JWT_SECRET=your-strong-random-secret-key-at-least-32-characters

# 加密密钥 - 用于加密存储的OAuth Token
ENCRYPTION_SECRET=your-256-bit-encryption-secret-key-change-in-production

# OAuth客户端密钥
OAUTH_CLIENT_SECRET=your-oauth-client-secret

# 数据库连接
DATABASE_URL=postgresql://user:strong-password@host:5432/dbname
```

### 6.2 HTTPS配置

生产环境必须使用HTTPS：

```bash
# 使用Let's Encrypt
sudo certbot --nginx -d your-domain.com
```

所有OAuth相关的URL必须使用HTTPS：
```env
OAUTH_AUTHORIZATION_URL=https://oauth.company.com/oauth/authorize
OAUTH_TOKEN_URL=https://oauth.company.com/oauth/token
OAUTH_USER_INFO_URL=https://oauth.company.com/api/userinfo
OAUTH_CALLBACK_URL=https://your-app.com/api/auth/oauth/callback
FRONTEND_URL=https://your-app.com
```

### 6.3 Token安全存储

系统使用AES-256-CBC加密算法存储OAuth Token：
- **算法**: AES-256-CBC
- **密钥长度**: 256位
- **初始化向量**: 16字节

### 6.4 CSRF防护

OAuth流程使用state参数防止CSRF攻击：
1. 生成随机state值
2. 在授权请求中发送state
3. 回调时验证state参数

### 6.5 CORS配置

```env
# 只允许必要的域名
CORS_ORIGINS=https://your-domain.com,https://www.your-domain.com
```

### 6.6 数据库安全

**连接加密**：
```env
DATABASE_URL=postgresql://user:password@host:5432/db?sslmode=require
```

**最小权限原则**：
```sql
-- 创建专用用户
CREATE USER app_user WITH PASSWORD 'strong_password';

-- 授予必要权限
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_user;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_user;
```

### 6.7 安全检查清单

- [ ] 更新依赖包到最新安全版本
- [ ] 轮换JWT_SECRET和ENCRYPTION_SECRET
- [ ] 检查OAuth Token有效期设置
- [ ] 审查用户权限和角色
- [ ] 检查日志中是否有异常活动
- [ ] 验证HTTPS证书有效性
- [ ] 测试备份和恢复流程

---

## 7. 测试指南

### 7.1 功能测试

#### 测试OAuth登录流程

1. **启动服务**
```bash
cd backend && npm run start:dev
cd frontend && npm run dev
```

2. **访问登录页面**
   - 打开浏览器访问 `http://localhost:3001/login`
   - 应该看到"企业账号登录"按钮

3. **点击OAuth登录**
   - 点击"企业账号登录"按钮
   - 应该重定向到OAuth授权页面

4. **在OAuth服务器登录**
   - 输入OAuth服务器的用户名和密码
   - 授权应用访问

5. **验证回调**
   - 应该自动重定向回应用
   - URL应该是 `http://localhost:3001/auth/callback?token=xxx`
   - 应该自动跳转到Dashboard页面

6. **验证登录状态**
   - 检查localStorage中是否有token
   - 检查是否显示用户信息
   - 检查是否可以访问受保护的页面

#### 测试用户创建

首次登录测试：
1. 使用新的OAuth账号登录
2. 检查数据库是否创建了新用户：
```sql
SELECT * FROM "User" WHERE "oauthProvider" = 'internal';
```

3. 验证用户信息：
   - `username` 应该正确
   - `email` 应该正确
   - `displayName` 应该正确
   - `oauthProvider` 应该是 'internal'
   - `oauthId` 应该有值
   - `password` 应该是 NULL

### 7.2 安全测试

#### 测试CSRF防护

1. **检查state参数**
   - 在OAuth授权请求中检查是否有`state`参数
   - `state`应该是一个随机字符串

2. **测试无效state**
   - 修改回调URL中的state参数
   - 应该返回错误或拒绝登录

#### 测试Token加密

1. **检查数据库中的Token**
```sql
SELECT "accessToken", "refreshToken" FROM "User" WHERE id = 'user-id';
```

2. **验证加密**
   - `accessToken`和`refreshToken`应该是加密后的字符串
   - 不应该是明文

### 7.3 错误处理测试

#### OAuth服务器不可用

1. 停止OAuth服务器
2. 尝试OAuth登录
3. 应该显示友好的错误信息
4. 应该可以降级使用传统登录

### 7.4 测试清单

**功能测试**：
- [ ] OAuth登录成功
- [ ] 首次登录创建用户
- [ ] 再次登录更新用户信息
- [ ] 传统登录仍然可用
- [ ] 登出功能正常

**安全测试**：
- [ ] State参数验证
- [ ] Token加密存储
- [ ] Token验证正确
- [ ] HTTPS传输（生产环境）
- [ ] CORS配置正确

**错误处理测试**：
- [ ] OAuth服务器不可用
- [ ] 网络错误
- [ ] 用户信息获取失败
- [ ] Token过期处理

---

## 8. 故障排查

### 8.1 常见问题

#### 问题1: OAuth端点返回404

**症状**: 访问 `http://localhost:3000/api/auth/oauth` 返回404错误

**原因**: 后端使用旧代码或OAuth模块未加载

**解决**:
```bash
# 重启后端
lsof -ti :3000 | xargs kill -9
cd backend
npm run build
npm run start:dev
```

#### 问题2: redirect_uri_mismatch

**症状**: OAuth服务器返回"redirect_uri_mismatch"错误

**原因**: 回调URL与OAuth服务器注册的不一致

**解决**:
```bash
# 检查配置
cat backend/.env | grep OAUTH_CALLBACK_URL

# 确保与OAuth服务器注册的完全一致
# 包括协议(http/https)、域名、端口、路径
```

#### 问题3: CORS错误

**症状**: 浏览器控制台显示CORS错误

**原因**: CORS配置未包含前端域名

**解决**:
```bash
# 检查CORS配置
cat backend/.env | grep CORS_ORIGINS

# 添加前端域名
CORS_ORIGINS=https://your-domain.com,https://www.your-domain.com
```

#### 问题4: Token验证失败

**症状**: 获取token后验证失败

**原因**: 用户信息URL错误或token格式不正确

**解决**:
```bash
# 检查用户信息URL
cat backend/.env | grep OAUTH_USER_INFO_URL

# 确保URL正确
OAUTH_USER_INFO_URL=https://your-oauth-server.com/oauth/userinfo
```

#### 问题5: Session错误

**症状**: `OAuth 2.0 authentication requires session support when using state`

**原因**: 未配置express-session中间件

**解决**:
```bash
# 安装依赖
cd backend
npm install express-session @types/express-session

# 配置session（见第3.2节）
```

#### 问题6: 企业登录功能未启用

**症状**: 登录页面显示"企业登录功能未启用"

**原因**: VITE_OAUTH_ENABLED未设置为true或使用了旧的构建文件

**解决**:
```bash
# 检查环境变量
cat frontend/.env

# 确保包含
VITE_OAUTH_ENABLED=true

# 重新构建前端
cd frontend
rm -rf dist
npm run build
```

### 8.2 日志查看

**后端日志**：
```bash
# PM2日志
pm2 logs backend

# 或直接查看日志文件
tail -f backend.log

# 搜索错误
grep -i error backend.log
```

**Mock OAuth日志**：
```bash
tail -f mock-oauth.log
```

### 8.3 诊断命令

```bash
# 检查后端服务
curl http://localhost:3000/api

# 测试OAuth端点
curl -v http://localhost:3000/api/auth/oauth

# 检查Mock OAuth
curl http://localhost:3456/authorize

# 检查端口占用
lsof -i :3000
lsof -i :3456
lsof -i :3001
```

---

## 9. 常见问题

### Q1: 如何获取OAuth客户端ID和密钥？

A: 需要在OAuth服务器（如GitLab、Keycloak）中注册应用，获取客户端凭证。

### Q2: 回调URL应该是什么？

A: 回调URL格式：`http://your-domain/api/auth/oauth/callback`
- 开发环境: `http://localhost:3000/api/auth/oauth/callback`
- 生产环境: `https://your-domain.com/api/auth/oauth/callback`

### Q3: 没有OAuth服务器怎么办？

A: 可以：
1. 使用Mock OAuth服务器进行开发测试
2. 临时禁用OAuth功能，只使用密码登录
3. 部署自己的OAuth服务器（如Keycloak）

### Q4: OAuth服务器在内网怎么办？

A: 确保：
1. 后端服务器可以访问内网OAuth服务器
2. 配置正确的内网地址
3. 前端用户可以访问OAuth服务器（用于登录）

### Q5: OAuth用户可以使用密码登录吗？

A: 可以。OAuth用户可以在个人设置中设置密码，之后就可以使用两种方式登录。

### Q6: 如何切换到真实OAuth服务器？

A: 修改 `backend/.env` 中的OAuth配置，将Mock服务器地址改为真实OAuth服务器地址，然后重启后端。

### Q7: 如何禁用OAuth功能？

A: 修改 `frontend/.env`，设置 `VITE_OAUTH_ENABLED=false`，然后重新构建前端。

### Q8: Token过期了怎么办？

A: 系统会自动处理Token过期，用户需要重新登录。

---

## 附录

### A. 数据库模型

```prisma
model User {
  id            String    @id @unique
  username      String
  password      String?   // 可选，OAuth用户可能没有密码
  email         String?
  role          Role      @default(DEVELOPER)
  oauthProvider String?   // OAuth提供商
  oauthId       String?   // OAuth用户ID
  accessToken   String?   // OAuth访问令牌（加密存储）
  refreshToken  String?   // OAuth刷新令牌（加密存储）
  tokenExpiresAt DateTime? // Token过期时间
  displayName   String?   // 显示名称
  avatar        String?   // 头像URL
  department    String?   // 部门
  createdAt     DateTime  @default(now())
  updatedAt     DateTime  @updatedAt
}
```

### B. API接口

#### OAuth登录
```
GET /api/auth/oauth
```

#### OAuth回调
```
GET /api/auth/oauth/callback?code=xxx&state=xxx
```

#### 设置密码
```
POST /api/auth/set-password
Authorization: Bearer {token}
Content-Type: application/json

{
  "password": "new-password"
}
```

#### 检查是否已设置密码
```
GET /api/auth/has-password
Authorization: Bearer {token}
```

### C. 相关脚本

- `start-mock-oauth.sh` - 启动Mock OAuth服务器
- `restart-backend.sh` - 重启后端服务
- `check-oauth-config.sh` - 检查OAuth配置
- `diagnose-oauth.sh` - OAuth问题诊断

---

**文档版本**: v2.0  
**创建日期**: 2026-03-05  
**最后更新**: 2026-03-09  
**维护团队**: 开发团队
