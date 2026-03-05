# OAuth2.0 安全配置指南

## 1. 环境变量安全配置

### 1.1 必须修改的配置项

在生产环境中，以下配置项必须修改为安全的值：

```env
# JWT 密钥 - 必须使用强随机字符串
JWT_SECRET=your-strong-random-secret-key-at-least-32-characters

# 加密密钥 - 用于加密存储的 OAuth Token
ENCRYPTION_SECRET=your-256-bit-encryption-secret-key-change-in-production

# OAuth 客户端密钥
OAUTH_CLIENT_SECRET=your-oauth-client-secret

# 数据库连接
DATABASE_URL=postgresql://user:strong-password@host:5432/dbname
```

### 1.2 密钥生成方法

#### 生成 JWT_SECRET
```bash
# 方法1: 使用 openssl
openssl rand -base64 32

# 方法2: 使用 node
node -e "console.log(require('crypto').randomBytes(32).toString('base64'))"
```

#### 生成 ENCRYPTION_SECRET
```bash
# 生成 256 位密钥
openssl rand -base64 32
```

## 2. HTTPS 配置

### 2.1 生产环境必须使用 HTTPS

所有 OAuth 相关的 URL 必须使用 HTTPS：

```env
OAUTH_AUTHORIZATION_URL=https://oauth.company.com/oauth/authorize
OAUTH_TOKEN_URL=https://oauth.company.com/oauth/token
OAUTH_USER_INFO_URL=https://oauth.company.com/api/userinfo
OAUTH_CALLBACK_URL=https://your-app.com/api/auth/oauth/callback
FRONTEND_URL=https://your-app.com
```

### 2.2 Nginx HTTPS 配置示例

```nginx
server {
    listen 443 ssl http2;
    server_name your-app.com;

    ssl_certificate /path/to/cert.pem;
    ssl_certificate_key /path/to/key.pem;
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers HIGH:!aNULL:!MD5;

    location /api {
        proxy_pass http://localhost:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

## 3. Token 安全存储

### 3.1 Token 加密

系统使用 AES-256-CBC 加密算法存储 OAuth Token：

- **算法**: AES-256-CBC
- **密钥长度**: 256 位
- **初始化向量**: 16 字节

### 3.2 Token 有效期

- **JWT Token**: 7 天（可在 .env 中配置）
- **OAuth Access Token**: 根据 OAuth 服务器设置
- **OAuth Refresh Token**: 根据 OAuth 服务器设置

## 4. CSRF 防护

### 4.1 State 参数

OAuth 流程使用 state 参数防止 CSRF 攻击：

1. 生成随机 state 值
2. 在授权请求中发送 state
3. 回调时验证 state 参数

### 4.2 验证流程

```typescript
// 生成 state
const state = crypto.randomBytes(16).toString('hex');

// 验证 state（在回调时）
if (receivedState !== expectedState) {
  throw new Error('Invalid state parameter');
}
```

## 5. CORS 配置

### 5.1 允许的域名

在 `.env` 中配置允许的前端域名：

```env
CORS_ORIGINS=https://your-app.com,https://www.your-app.com
```

### 5.2 后端 CORS 配置

```typescript
app.enableCors({
  origin: process.env.CORS_ORIGINS.split(','),
  credentials: true,
  methods: 'GET,HEAD,PUT,PATCH,POST,DELETE',
  allowedHeaders: 'Content-Type,Authorization',
});
```

## 6. 日志安全

### 6.1 敏感信息过滤

日志中不应包含以下信息：

- 用户密码
- OAuth Token
- JWT Token
- 加密密钥

### 6.2 日志配置

```typescript
// 错误日志示例
console.error('OAuth authentication failed', {
  error: error.message,
  userId: user?.id, // 只记录用户ID，不记录敏感信息
});
```

## 7. 数据库安全

### 7.1 连接加密

PostgreSQL 连接应使用 SSL：

```env
DATABASE_URL=postgresql://user:password@host:5432/db?sslmode=require
```

### 7.2 最小权限原则

数据库用户应只具有必要的权限：

```sql
-- 创建专用用户
CREATE USER app_user WITH PASSWORD 'strong_password';

-- 授予必要权限
GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO app_user;
GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO app_user;
```

## 8. 监控和告警

### 8.1 安全事件监控

应监控以下事件：

- 登录失败次数
- OAuth 认证失败
- Token 验证失败
- 异常 IP 登录

### 8.2 日志记录

```typescript
// 记录登录事件
await auditLog.create({
  userId: user.id,
  action: 'LOGIN',
  method: 'OAUTH',
  ipAddress: req.ip,
  userAgent: req.headers['user-agent'],
  timestamp: new Date(),
});
```

## 9. 定期安全检查

### 9.1 检查清单

- [ ] 更新依赖包到最新安全版本
- [ ] 轮换 JWT_SECRET 和 ENCRYPTION_SECRET
- [ ] 检查 OAuth Token 有效期设置
- [ ] 审查用户权限和角色
- [ ] 检查日志中是否有异常活动
- [ ] 验证 HTTPS 证书有效性
- [ ] 测试备份和恢复流程

### 9.2 安全更新

定期执行：

```bash
# 检查过期的依赖
npm outdated

# 检查安全漏洞
npm audit

# 修复安全漏洞
npm audit fix
```

## 10. 应急响应

### 10.1 Token 泄露

如果 Token 泄露，立即执行：

1. 强制用户重新登录
2. 撤销泄露的 Token
3. 更新 ENCRYPTION_SECRET
4. 通知相关用户

### 10.2 账户被盗

如果发现账户被盗：

1. 立即锁定账户
2. 撤销所有 Token
3. 重置用户密码
4. 通知用户和安全团队

## 11. 合规性

### 11.1 数据保护

- 遵守 GDPR、CCPA 等数据保护法规
- 用户数据加密存储
- 提供数据删除功能

### 11.2 审计日志

保留以下审计日志至少 90 天：

- 用户登录/登出
- 权限变更
- 敏感操作
- 系统配置变更

---

**文档版本**: v1.0  
**最后更新**: 2026-03-05  
**负责人**: 安全团队
