# 项目结构说明

## 目录结构

```
kernel_dev_for_fun/
├── backend/                 # 后端代码目录
│   ├── src/               # NestJS源代码
│   │   ├── auth/          # 认证模块
│   │   ├── users/         # 用户管理模块
│   │   ├── projects/      # 项目管理模块
│   │   ├── branches/      # 分支管理模块
│   │   ├── mr/           # MR记录模块
│   │   ├── reviews/       # 评审管理模块
│   │   ├── approvals/     # 审批管理模块
│   │   ├── builds/        # 构建任务模块
│   │   ├── tests/         # 测试结果模块
│   │   ├── prisma/       # Prisma数据库服务
│   │   ├── redis/         # Redis缓存服务
│   │   ├── app.module.ts  # 应用主模块
│   │   └── main.ts       # 应用入口
│   ├── prisma/           # Prisma配置和迁移文件
│   │   ├── schema.prisma  # 数据库模式定义
│   │   └── migrations/   # 数据库迁移文件
│   ├── generated/         # Prisma生成的客户端
│   ├── scripts/           # 脚本文件
│   │   └── reset-db.sh   # 数据库重置脚本
│   ├── test/             # 测试脚本
│   │   ├── test-auth.sh   # 认证测试脚本
│   │   ├── test-api.sh    # API测试脚本
│   │   ├── check-test-user.ts  # 检查测试用户
│   │   └── test-projects.ts    # 项目测试脚本
│   ├── package.json       # 后端依赖配置
│   ├── tsconfig.json      # TypeScript配置
│   ├── nest-cli.json      # NestJS CLI配置
│   └── .env              # 环境变量配置
├── frontend/              # 前端代码目录
│   ├── src/              # React源代码
│   │   ├── components/    # React组件
│   │   ├── services/      # API服务
│   │   ├── contexts/      # React Context
│   │   ├── pages/        # 页面组件
│   │   └── App.tsx      # 应用主组件
│   ├── package.json       # 前端依赖配置
│   ├── vite.config.ts     # Vite配置
│   └── tsconfig.json      # TypeScript配置
├── docs/                 # 项目文档目录
│   ├── PROJECT_STRUCTURE.md  # 项目结构说明
│   ├── ARCHITECTURE.md     # 架构设计文档
│   ├── API.md            # API接口文档
│   └── DEPLOYMENT.md      # 部署文档
├── package.json          # 根目录依赖配置
├── README.md            # 项目说明文档
└── DEVELOPMENT_PLAN.md   # 开发计划文档
```

## 后端技术栈

- **框架**: NestJS
- **语言**: TypeScript
- **数据库**: PostgreSQL
- **ORM**: Prisma
- **缓存**: Redis
- **认证**: JWT (JSON Web Tokens)
- **密码加密**: bcryptjs

## 前端技术栈

- **框架**: React
- **语言**: TypeScript
- **构建工具**: Vite
- **UI库**: Ant Design
- **HTTP客户端**: Axios
- **状态管理**: React Context API

## 模块说明

### 认证模块 (auth)
- 用户登录
- 用户注册
- JWT令牌生成和验证
- 用户信息获取

### 用户管理模块 (users)
- 用户CRUD操作
- 用户列表查询
- 用户详情查询

### 项目管理模块 (projects)
- 项目CRUD操作
- 项目成员管理
- 用户项目查询

### 分支管理模块 (branches)
- 分支CRUD操作
- 分支状态管理

### MR记录模块 (mr)
- MR记录CRUD操作
- MR状态管理
- MR评审流程

### 评审管理模块 (reviews)
- 评审记录CRUD操作
- 评审状态管理

### 审批管理模块 (approvals)
- 审批记录CRUD操作
- 审批状态管理

### 构建任务模块 (builds)
- 构建任务CRUD操作
- 构建状态管理

### 测试结果模块 (tests)
- 测试结果CRUD操作
- 测试状态管理
