# 架构设计文档

## 系统架构

### 整体架构

```
┌─────────────────┐         ┌─────────────────┐         ┌─────────────────┐
│   Frontend    │         │    Backend     │         │   Database     │
│   (React)     │────────▶│   (NestJS)     │────────▶│  (PostgreSQL)  │
│   Port: 3001  │  HTTP   │  Port: 3000    │  Prisma  │  Port: 5432    │
└─────────────────┘         └─────────────────┘         └─────────────────┘
                                      │
                                      ▼
                              ┌─────────────────┐
                              │    Redis       │
                              │  Port: 6379    │
                              └─────────────────┘
```

### 前端架构

React应用采用组件化架构，使用Context API进行状态管理：

```
App
├── AuthContext (认证状态管理)
├── Layout (布局组件)
│   ├── Header (头部导航)
│   ├── Sidebar (侧边栏)
│   └── Content (内容区域)
│       ├── UserManagement (用户管理)
│       ├── ProjectManagement (项目管理)
│       ├── BranchManagement (分支管理)
│       └── MRManagement (MR管理)
└── Services (API服务层)
    ├── AuthService (认证服务)
    ├── UsersService (用户服务)
    ├── ProjectsService (项目服务)
    └── ...
```

### 后端架构

NestJS采用模块化架构，每个功能模块独立管理：

```
AppModule
├── PrismaModule (数据库服务)
├── RedisModule (缓存服务)
├── AuthModule (认证模块)
│   ├── AuthController
│   ├── AuthService
│   ├── LocalStrategy
│   ├── JwtStrategy
│   ├── LocalAuthGuard
│   └── JwtAuthGuard
├── UsersModule (用户管理模块)
│   ├── UsersController
│   └── UsersService
├── ProjectsModule (项目管理模块)
│   ├── ProjectsController
│   └── ProjectsService
└── ... (其他模块)
```

## 数据流

### 认证流程

1. 用户在前端输入用户名和密码
2. 前端调用 `POST /api/auth/login` 接口
3. 后端验证用户凭据
4. 后端生成JWT令牌
5. 前端存储JWT令牌到localStorage
6. 前端在后续请求中携带JWT令牌
7. 后端验证JWT令牌并返回受保护资源

### API请求流程

1. 前端组件调用Service方法
2. Service通过Axios发送HTTP请求
3. Axios拦截器自动添加JWT令牌到请求头
4. 后端接收请求并验证JWT令牌
5. 后端处理业务逻辑
6. 后端返回响应数据
7. 前端接收响应并更新UI

## 安全设计

### 认证机制

- **JWT认证**: 使用JSON Web Tokens进行无状态认证
- **密码加密**: 使用bcryptjs进行密码哈希加密
- **令牌过期**: JWT令牌设置7天过期时间
- **路由守卫**: 使用JwtAuthGuard保护受保护路由

### 数据安全

- **SQL注入防护**: Prisma ORM自动防止SQL注入
- **XSS防护**: React自动转义HTML内容
- **CORS配置**: 允许前端跨域访问
- **环境变量**: 敏感信息存储在.env文件中

## 性能优化

### 前端优化

- **代码分割**: 使用React.lazy进行路由级代码分割
- **组件懒加载**: 减少初始加载时间
- **Axios拦截器**: 统一处理请求和响应
- **状态管理**: 使用Context API减少prop drilling

### 后端优化

- **数据库连接池**: Prisma自动管理连接池
- **Redis缓存**: 缓存热点数据减少数据库查询
- **模块化设计**: 按需加载模块减少内存占用
- **异步处理**: 使用async/await进行异步操作

## 扩展性设计

### 水平扩展

- **无状态认证**: JWT令牌支持多实例部署
- **数据库分离**: 数据库和应用服务器分离
- **缓存集群**: Redis支持集群模式

### 垂直扩展

- **模块化架构**: 易于添加新功能模块
- **依赖注入**: NestJS依赖注入便于测试和扩展
- **中间件机制**: 支持自定义中间件
