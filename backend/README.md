# OS内核质量服务平台 - 后端

## 技术栈

- NestJS 10
- TypeScript
- PostgreSQL
- Prisma
- Redis
- JWT

## 项目结构

```
backend/
├── src/
│   ├── auth/                 # 认证模块
│   │   ├── guards/           # 认证守卫
│   │   ├── strategies/       # 认证策略
│   │   ├── auth.controller.ts
│   │   ├── auth.service.ts
│   │   └── auth.module.ts
│   ├── users/                # 用户模块
│   │   ├── users.controller.ts
│   │   ├── users.service.ts
│   │   └── users.module.ts
│   ├── projects/             # 项目模块
│   │   ├── projects.controller.ts
│   │   ├── projects.service.ts
│   │   └── projects.module.ts
│   ├── branches/             # 分支模块
│   │   ├── branches.controller.ts
│   │   ├── branches.service.ts
│   │   └── branches.module.ts
│   ├── mr/                   # MR模块
│   │   ├── mr.controller.ts
│   │   ├── mr.service.ts
│   │   └── mr.module.ts
│   ├── reviews/              # 评审模块
│   │   ├── reviews.controller.ts
│   │   ├── reviews.service.ts
│   │   └── reviews.module.ts
│   ├── approvals/            # 审批模块
│   │   ├── approvals.controller.ts
│   │   ├── approvals.service.ts
│   │   └── approvals.module.ts
│   ├── builds/               # 构建模块
│   │   ├── builds.controller.ts
│   │   ├── builds.service.ts
│   │   └── builds.module.ts
│   ├── tests/                # 测试模块
│   │   ├── tests.controller.ts
│   │   ├── tests.service.ts
│   │   └── tests.module.ts
│   ├── redis/                # Redis模块
│   │   ├── redis.service.ts
│   │   └── redis.module.ts
│   ├── prisma/               # Prisma模块
│   │   ├── prisma.service.ts
│   │   └── prisma.module.ts
│   ├── common/               # 公共模块
│   │   └── http-exception.filter.ts
│   ├── app.controller.ts
│   ├── app.service.ts
│   ├── app.module.ts
│   └── main.ts
├── prisma/                   # Prisma配置
│   ├── schema.prisma
│   ├── seed.ts
│   └── migrations/
├── generated/                # 生成的文件
├── dist/                     # 构建输出
├── package.json
├── tsconfig.json
├── tsconfig.build.json
├── nest-cli.json
├── env.example
└── .env
```

## 安装依赖

```bash
npm install
```

## 开发模式运行

```bash
npm run start:dev
```

后端将在 http://localhost:3000 运行

## 生产构建

```bash
npm run build
npm run start:prod
```

## 功能特性

- ✅ 用户认证（登录/登出）
- ✅ JWT认证机制
- ✅ 项目管理
- ✅ 分支管理
- ✅ MR管理
- ✅ 评审管理
- ✅ 审批管理
- ✅ 构建管理
- ✅ 测试管理
- ✅ Redis缓存
- ✅ PostgreSQL数据库
- ✅ Prisma ORM
- ✅ TypeScript类型安全

## API配置

后端API接口文档请参考 [API接口文档](../docs/API.md)

## 环境变量

在 `.env` 文件中配置：

```env
# 数据库连接信息
DATABASE_URL="postgresql://admin:password@localhost:5432/example_db"

# Redis连接信息
REDIS_URL="redis://localhost:6379"

# JWT密钥
JWT_SECRET="your-secret-key"
JWT_EXPIRATION_TIME="3600s"

# 服务器配置
PORT=3000
NODE_ENV=development
```

## 数据库初始化

```bash
# 生成Prisma客户端
npx prisma generate

# 执行数据库迁移
npx prisma migrate dev

# 填充测试数据
npx prisma db seed

# 或者使用一键式脚本
../scripts/reset-db.sh
```

## 测试

```bash
# 运行测试
npm run test

# 运行测试并生成覆盖率报告
npm run test:cov
```

测试用例目录 `src/**/*.spec.ts`

## 下一步开发

- [ ] 完善API文档
- [ ] 增加更多测试用例
- [ ] 优化数据库查询性能
- [ ] 增加日志系统
- [ ] 实现CI/CD流程

## 贡献

欢迎提交Issue和Pull Request！

## 许可证

MIT License