# Nginx 生产环境部署指南

## 概述

本项目支持使用 Nginx 作为反向代理服务器进行生产环境部署。Nginx 负责：
- 提供前端静态文件服务
- 将 API 请求代理到后端服务
- Gzip 压缩
- 安全头配置
- 静态资源缓存

## 快速开始

### 一键部署（推荐）

```bash
# 使用 Nginx 模式部署
./deploy.sh --nginx

# 跳过测试快速部署
./deploy.sh --nginx --skip-tests
```

### 手动部署

1. **安装 Nginx**
   ```bash
   sudo apt update
   sudo apt install -y nginx
   ```

2. **部署配置文件**
   ```bash
   # 复制配置文件到 Nginx 配置目录
   sudo cp nginx/nginx.conf /etc/nginx/sites-available/kernel-quality
   sudo ln -s /etc/nginx/sites-available/kernel-quality /etc/nginx/sites-enabled/kernel-quality

   # 移除默认站点
   sudo rm -f /etc/nginx/sites-enabled/default
   ```

3. **修改配置文件路径**
   编辑 `/etc/nginx/sites-available/kernel-quality`，将路径修改为实际项目路径：
   ```nginx
   root /your/actual/path/to/kernel_dev_for_fun/frontend/dist;
   ```

4. **测试并重载配置**
   ```bash
   sudo nginx -t
   sudo systemctl reload nginx
   ```

## 配置说明

### nginx/nginx.conf

主要配置项：

```nginx
# 后端服务上游
upstream backend_server {
    server 127.0.0.1:3000;
    keepalive 64;
}

# 前端静态文件
location / {
    root /path/to/frontend/dist;
    try_files $uri $uri/ /index.html;
}

# API 代理
location /api {
    proxy_pass http://backend_server;
}
```

### 端口配置

| 服务 | 默认端口 | 说明 |
|------|----------|------|
| Nginx | 80 | 对外提供服务 |
| 后端 API | 3000 | 内部服务，通过 Nginx 代理 |
| 前端（开发模式） | 8080 | 仅开发模式使用 |

## HTTPS 配置

### 使用 Let's Encrypt（推荐）

```bash
# 安装 Certbot
sudo apt install -y certbot python3-certbot-nginx

# 获取证书
sudo certbot --nginx -d your-domain.com

# 自动续期
sudo systemctl enable certbot.timer
```

### 手动配置 SSL

1. 准备 SSL 证书文件：
   - `/etc/nginx/ssl/cert.pem` - 证书文件
   - `/etc/nginx/ssl/key.pem` - 私钥文件

2. 取消 `nginx/nginx.conf` 中 HTTPS 部分的注释

3. 重载 Nginx：
   ```bash
   sudo nginx -t
   sudo systemctl reload nginx
   ```

## 常用命令

```bash
# 查看 Nginx 状态
sudo systemctl status nginx

# 启动 Nginx
sudo systemctl start nginx

# 停止 Nginx
sudo systemctl stop nginx

# 重载配置（不中断服务）
sudo systemctl reload nginx

# 测试配置文件语法
sudo nginx -t

# 查看访问日志
sudo tail -f /var/log/nginx/kernel-quality-access.log

# 查看错误日志
sudo tail -f /var/log/nginx/kernel-quality-error.log
```

## 性能优化

### 1. 启用 HTTP/2

在 HTTPS 配置中已默认启用：
```nginx
listen 443 ssl http2;
```

### 2. 调整 Worker 进程数

编辑 `/etc/nginx/nginx.conf`：
```nginx
worker_processes auto;
worker_connections 1024;
```

### 3. 启用缓存

静态资源缓存已在配置中启用：
```nginx
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
}
```

## 故障排除

### 502 Bad Gateway

**原因**：后端服务未启动或端口不正确

**解决**：
```bash
# 检查后端服务状态
./deploy.sh --status

# 重启后端服务
./deploy.sh --restart --backend-only
```

### 403 Forbidden

**原因**：文件权限问题

**解决**：
```bash
# 确保 Nginx 用户有读取权限
sudo chmod -R 755 /path/to/frontend/dist
```

### 前端页面空白

**原因**：前端未正确构建

**解决**：
```bash
# 重新构建前端
./deploy.sh --clean
./deploy.sh --nginx
```

## 安全建议

1. **修改默认 JWT 密钥**
   ```bash
   # 编辑 backend/.env
   JWT_SECRET=your-very-secure-secret-key
   ```

2. **配置防火墙**
   ```bash
   # 只开放必要端口
   sudo ufw allow 80/tcp
   sudo ufw allow 443/tcp
   sudo ufw enable
   ```

3. **定期更新系统**
   ```bash
   sudo apt update && sudo apt upgrade
   ```

4. **配置 CORS**
   编辑 `backend/.env`：
   ```
   CORS_ORIGINS=https://your-domain.com
   ```
