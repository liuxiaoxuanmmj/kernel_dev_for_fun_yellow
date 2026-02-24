# 部署文档

## 开发环境部署

### 前置要求

- Node.js >= 18.x
- PostgreSQL >= 14.x
- Redis >= 6.x
- npm >= 9.x

### 1. 克隆项目

```bash
git clone <repository-url>
cd kernel_dev_for_fun
```

### 2. 安装依赖

```bash
# 安装根目录依赖
npm install

# 安装后端依赖
cd backend && npm install && cd ..

# 安装前端依赖
cd frontend && npm install && cd ..
```

### 3. 配置环境变量

复制并编辑后端环境变量文件：

```bash
cp backend/.env.example backend/.env
```

编辑 `backend/.env` 文件：

```env
DATABASE_URL=postgresql://postgres:password@localhost:5432/kernel_quality_db?schema=public
JWT_SECRET=your-secret-key-change-in-production
JWT_EXPIRATION=7d
REDIS_HOST=localhost
REDIS_PORT=6379
REDIS_PASSWORD=
NODE_ENV=development
PORT=3000
```

### 4. 初始化数据库

```bash
cd backend

# 生成Prisma客户端
npx prisma generate

# 运行数据库迁移
npx prisma migrate dev

# 生成测试数据
npx prisma db seed
```

### 5. 启动开发服务器

```bash
# 启动后端和前端
npm run dev

# 或者分别启动
npm run dev:backend  # 后端运行在 http://localhost:3000
npm run dev:frontend # 前端运行在 http://localhost:3001
```

## 生产环境部署

### 1. 构建项目

```bash
# 构建后端和前端
npm run build

# 或者分别构建
npm run build:backend
npm run build:frontend
```

### 2. 后端部署

```bash
cd backend

# 使用PM2部署
pm2 start dist/main.js --name kernel-quality-backend

# 或者使用systemd
sudo systemctl start kernel-quality-backend
```

### 3. 前端部署

```bash
cd frontend

# 将构建后的文件部署到Nginx
cp -r dist/* /var/www/kernel-quality-frontend/

# 配置Nginx
sudo nginx -t
sudo systemctl reload nginx
```

### 4. 数据库配置

确保PostgreSQL配置正确：

```sql
-- 创建数据库
CREATE DATABASE kernel_quality_db;

-- 创建用户
CREATE USER kernel_quality_user WITH PASSWORD 'your_password';

-- 授权
GRANT ALL PRIVILEGES ON DATABASE kernel_quality_db TO kernel_quality_user;
```

### 5. Redis配置

确保Redis服务正在运行：

```bash
sudo systemctl start redis
sudo systemctl enable redis
```

## Docker部署

### 1. 构建Docker镜像

```bash
# 构建后端镜像
docker build -t kernel-quality-backend -f backend/Dockerfile .

# 构建前端镜像
docker build -t kernel-quality-frontend -f frontend/Dockerfile .
```

### 2. 使用Docker Compose

```bash
docker-compose up -d
```

## 监控和日志

### 查看后端日志

```bash
# 开发环境
cd backend && npm run start:dev

# 生产环境（PM2）
pm2 logs kernel-quality-backend

# 生产环境（systemd）
sudo journalctl -u kernel-quality-backend -f
```

### 查看前端日志

```bash
# 开发环境
cd frontend && npm run dev

# 生产环境（Nginx）
sudo tail -f /var/log/nginx/access.log
```

## 常见问题

### 1. 数据库连接失败

检查数据库是否正在运行：

```bash
sudo systemctl status postgresql
```

检查连接字符串是否正确。

### 2. Redis连接失败

检查Redis是否正在运行：

```bash
sudo systemctl status redis
```

### 3. 端口被占用

检查端口占用情况：

```bash
netstat -tulpn | grep :3000
netstat -tulpn | grep :3001
```

### 4. 权限问题

确保文件权限正确：

```bash
chmod +x backend/scripts/reset-db.sh
```

## 备份和恢复

### 数据库备份

```bash
pg_dump -U postgres kernel_quality_db > backup.sql
```

### 数据库恢复

```bash
psql -U postgres kernel_quality_db < backup.sql
```

### Redis备份

```bash
redis-cli SAVE
cp /var/lib/redis/dump.rdb backup.rdb
```

## 性能优化

### 1. 数据库优化

- 添加适当的索引
- 配置连接池大小
- 定期执行VACUUM

### 2. Redis优化

- 配置最大内存限制
- 启用持久化
- 配置过期策略

### 3. 应用优化

- 启用Gzip压缩
- 配置CDN
- 使用缓存策略
