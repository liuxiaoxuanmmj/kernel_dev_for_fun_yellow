# 生产环境部署问题修复指南

## 问题分析

### 1. 413 Request Entity Too Large
**原因**: Nginx 默认限制上传文件大小为 1MB

**解决方案**: 修改 Nginx 配置

```nginx
# 编辑 Nginx 配置文件
sudo vim /etc/nginx/nginx.conf

# 在 http 块中添加（或修改）
http {
    # 设置最大上传文件大小为 200MB
    client_max_body_size 200M;
    
    # 其他配置...
}

# 或者在 server 块中添加
server {
    client_max_body_size 200M;
    
    location /api {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        
        # 超时设置（大文件上传需要更长时间）
        proxy_connect_timeout 300;
        proxy_send_timeout 300;
        proxy_read_timeout 300;
    }
}

# 重启 Nginx
sudo nginx -t  # 测试配置
sudo systemctl restart nginx
```

### 2. 502 Bad Gateway
**原因**: 后端服务未启动或无法连接

**排查步骤**:

```bash
# 1. 检查后端服务是否运行
ps aux | grep node

# 2. 检查端口是否监听
netstat -tlnp | grep 3000
# 或
ss -tlnp | grep 3000

# 3. 检查后端日志
tail -100 /path/to/backend/backend.log

# 4. 手动启动后端服务
cd /path/to/backend
npm run start:prod

# 5. 检查防火墙
sudo ufw status
sudo ufw allow 3000
```

### 3. 后端服务启动脚本

创建 systemd 服务文件：

```bash
sudo vim /etc/systemd/system/kernel-quality-backend.service
```

内容：
```ini
[Unit]
Description=Kernel Quality Service Platform Backend
After=network.target

[Service]
Type=simple
User=your_username
WorkingDirectory=/path/to/kernel_dev_for_fun/backend
ExecStart=/usr/bin/node dist/main.js
Restart=always
RestartSec=10
StandardOutput=append:/path/to/kernel_dev_for_fun/backend/backend.log
StandardError=append:/path/to/kernel_dev_for_fun/backend/backend.log
Environment=NODE_ENV=production

[Install]
WantedBy=multi-user.target
```

启动服务：
```bash
sudo systemctl daemon-reload
sudo systemctl enable kernel-quality-backend
sudo systemctl start kernel-quality-backend
sudo systemctl status kernel-quality-backend
```

## 完整 Nginx 配置示例

```nginx
upstream backend {
    server 127.0.0.1:3000;
    keepalive 64;
}

upstream frontend {
    server 127.0.0.1:3001;
    keepalive 64;
}

server {
    listen 80;
    server_name kernel.qualityservice.rnd.huawei.com;

    # 最大上传文件大小 200MB
    client_max_body_size 200M;
    
    # 超时设置
    client_body_timeout 300s;
    proxy_connect_timeout 300s;
    proxy_send_timeout 300s;
    proxy_read_timeout 300s;

    # API 代理
    location /api {
        proxy_pass http://backend;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Connection "";
    }

    # 上传文件静态访问
    location /uploads {
        alias /path/to/kernel_dev_for_fun/backend/uploads;
        expires 1d;
        add_header Cache-Control "public, immutable";
    }

    # 前端代理
    location / {
        proxy_pass http://frontend;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection "upgrade";
    }
}
```

## 快速修复命令

```bash
# 1. 修改 Nginx 配置（添加 client_max_body_size 200M）
sudo sed -i '/http {/a\    client_max_body_size 200M;' /etc/nginx/nginx.conf

# 2. 测试并重启 Nginx
sudo nginx -t && sudo systemctl restart nginx

# 3. 检查后端服务
cd /home/gxn/kernel_dev_for_fun
./manage.sh restart

# 4. 查看日志
tail -f backend/backend.log
```

## 文件大小限制配置汇总

| 配置位置 | 大小限制 | 说明 |
|----------|----------|------|
| Nginx | 200MB | `client_max_body_size 200M` |
| NestJS Controller | 200MB | `FileInterceptor` 的 `limits.fileSize` |
| UploadService | 200MB | `maxFileSize` 属性 |
| 前端提示 | 200MB | 用户界面显示 |
