# OAuth2.0 部署指南

## 1. 部署前准备

### 1.1 环境要求

- Node.js >= 18.0.0
- PostgreSQL >= 13.0
- Nginx (可选，用于反向代理)
- OAuth 服务器（GitLab、Keycloak 等）

### 1.2 配置检查清单

- [ ] OAuth 服务器已配置并可用
- [ ] OAuth 应用已创建，获取 Client ID 和 Client Secret
- [ ] 数据库已创建并配置
- [ ] HTTPS 证书已准备（生产环境）
- [ ] 域名已解析到服务器

## 2. 后端部署

### 2.1 安装依赖

```bash
cd backend
npm install --production
```

### 2.2 配置环境变量

创建 `.env` 文件：

```env
# 数据库配置
DATABASE_URL=postgresql://user:password@host:5432/dbname?sslmode=require

# JWT 配置
JWT_SECRET=your-strong-random-secret-key-at-least-32-characters
JWT_EXPIRATION=7d

# OAuth2.0 配置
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

# CORS 配置
CORS_ORIGINS=https://your-app.com

# 其他配置
NODE_ENV=production
PORT=3000
```

### 2.3 数据库迁移

```bash
# 生成 Prisma Client
npx prisma generate

# 运行数据库迁移
npx prisma migrate deploy
```

### 2.4 构建应用

```bash
npm run build
```

### 2.5 启动应用

#### 使用 PM2（推荐）

```bash
# 安装 PM2
npm install -g pm2

# 启动应用
pm2 start dist/main.js --name "backend"

# 保存 PM2 配置
pm2 save

# 设置开机自启
pm2 startup
```

#### 使用 Systemd

创建服务文件 `/etc/systemd/system/backend.service`：

```ini
[Unit]
Description=Backend API Server
After=network.target

[Service]
Type=simple
User=www-data
WorkingDirectory=/path/to/backend
ExecStart=/usr/bin/node dist/main.js
Restart=on-failure
RestartSec=10
StandardOutput=syslog
StandardError=syslog
SyslogIdentifier=backend
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

启动服务：

```bash
sudo systemctl daemon-reload
sudo systemctl start backend
sudo systemctl enable backend
```

## 3. 前端部署

### 3.1 配置环境变量

创建 `.env` 文件：

```env
VITE_API_URL_PROD=/api
VITE_OAUTH_ENABLED=true
```

### 3.2 构建应用

```bash
cd frontend
npm install --production
npm run build
```

### 3.3 部署静态文件

将 `dist` 目录部署到 Web 服务器：

#### Nginx 配置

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

    # API 代理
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

## 4. OAuth 服务器配置

### 4.1 GitLab OAuth 配置

1. 登录 GitLab
2. 进入 Settings > Applications
3. 创建新应用：
   - Name: OS内核质量服务平台
   - Redirect URI: `https://your-app.com/api/auth/oauth/callback`
   - Scopes: `api`, `read_user`
4. 保存 Client ID 和 Client Secret

### 4.2 Keycloak 配置

1. 登录 Keycloak 管理控制台
2. 创建新 Client：
   - Client ID: your-client-id
   - Client Protocol: openid-connect
   - Access Type: confidential
   - Redirect URIs: `https://your-app.com/api/auth/oauth/callback`
   - Web Origins: `https://your-app.com`
3. 在 Credentials 标签页获取 Client Secret

## 5. 数据库配置

### 5.1 创建数据库

```sql
CREATE DATABASE kernel_quality_db;
CREATE USER app_user WITH PASSWORD 'strong_password';
GRANT ALL PRIVILEGES ON DATABASE kernel_quality_db TO app_user;
```

### 5.2 配置 SSL

创建 SSL 证书：

```bash
# 生成自签名证书（仅用于测试）
openssl req -new -x509 -days 365 -nodes -text -out server.crt -keyout server.key

# 生产环境使用 Let's Encrypt
certbot certonly --standalone -d your-app.com
```

配置 PostgreSQL SSL：

编辑 `postgresql.conf`：
```
ssl = on
ssl_cert_file = '/path/to/server.crt'
ssl_key_file = '/path/to/server.key'
```

## 6. 监控和日志

### 6.1 日志配置

创建日志目录：

```bash
mkdir -p /var/log/app
chown www-data:www-data /var/log/app
```

配置日志轮转 `/etc/logrotate.d/app`：

```
/var/log/app/*.log {
    daily
    missingok
    rotate 14
    compress
    delaycompress
    notifempty
    create 0640 www-data www-data
    sharedscripts
    postrotate
        pm2 reloadLogs
    endscript
}
```

### 6.2 监控配置

#### 使用 PM2 监控

```bash
pm2 install pm2-logrotate
pm2 set pm2-logrotate:max_size 10M
pm2 set pm2-logrotate:retain 7
```

#### 使用 Prometheus + Grafana

安装 Prometheus 客户端：

```bash
npm install prom-client
```

在应用中添加指标：

```typescript
import client from 'prom-client';

const register = new client.Registry();
client.collectDefaultMetrics({ register });

// 添加自定义指标
const httpRequestDuration = new client.Histogram({
  name: 'http_request_duration_seconds',
  help: 'Duration of HTTP requests in seconds',
  labelNames: ['method', 'route', 'status_code'],
  buckets: [0.1, 0.5, 1, 1.5, 2, 5],
  registers: [register],
});

// 暴露指标端点
app.get('/metrics', async (req, res) => {
  res.set('Content-Type', register.contentType);
  res.end(await register.metrics());
});
```

## 7. 备份和恢复

### 7.1 数据库备份

创建备份脚本 `/usr/local/bin/backup-db.sh`：

```bash
#!/bin/bash
BACKUP_DIR="/var/backups/postgresql"
DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/kernel_quality_db_$DATE.sql.gz"

mkdir -p $BACKUP_DIR
pg_dump -U app_user kernel_quality_db | gzip > $BACKUP_FILE

# 保留最近 7 天的备份
find $BACKUP_DIR -name "*.sql.gz" -mtime +7 -delete
```

设置定时任务：

```bash
crontab -e
# 每天凌晨 2 点备份
0 2 * * * /usr/local/bin/backup-db.sh
```

### 7.2 数据库恢复

```bash
gunzip -c /var/backups/postgresql/kernel_quality_db_YYYYMMDD_HHMMSS.sql.gz | psql -U app_user kernel_quality_db
```

## 8. 安全加固

### 8.1 防火墙配置

```bash
# 允许 SSH
sudo ufw allow ssh

# 允许 HTTP 和 HTTPS
sudo ufw allow 80/tcp
sudo ufw allow 443/tcp

# 启用防火墙
sudo ufw enable
```

### 8.2 定期安全更新

```bash
# 自动安全更新
sudo apt install unattended-upgrades
sudo dpkg-reconfigure -plow unattended-upgrades
```

### 8.3 密钥轮换

定期轮换以下密钥：

- JWT_SECRET
- ENCRYPTION_SECRET
- OAuth Client Secret

## 9. 故障排查

### 9.1 检查服务状态

```bash
# 检查后端服务
pm2 status
pm2 logs backend

# 检查 Nginx
sudo systemctl status nginx
sudo nginx -t

# 检查数据库
sudo systemctl status postgresql
psql -U app_user -d kernel_quality_db -c "SELECT 1;"
```

### 9.2 常见问题

#### 问题1: OAuth 回调失败

检查：
- OAuth 回调 URL 配置
- 防火墙规则
- Nginx 配置

#### 问题2: 数据库连接失败

检查：
- 数据库服务状态
- 连接字符串配置
- SSL 配置

#### 问题3: Token 验证失败

检查：
- JWT_SECRET 配置
- Token 有效期
- 时钟同步

## 10. 部署检查清单

### 10.1 部署前
- [ ] 所有配置文件已更新
- [ ] 密钥已生成并配置
- [ ] 数据库已备份
- [ ] OAuth 服务器已配置

### 10.2 部署后
- [ ] 后端服务正常运行
- [ ] 前端页面可访问
- [ ] OAuth 登录功能正常
- [ ] 传统登录功能正常
- [ ] 日志正常记录
- [ ] 监控正常工作
- [ ] 备份任务已配置

### 10.3 安全检查
- [ ] HTTPS 正常工作
- [ ] 防火墙规则正确
- [ ] 敏感信息不在日志中
- [ ] 定期备份正常
- [ ] 安全更新已启用

---

**文档版本**: v1.0  
**最后更新**: 2026-03-05  
**负责人**: 运维团队
