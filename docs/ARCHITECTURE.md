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

### 功能点级权限控制（Feature ACL）

系统在传统"角色权限"（`User.role`）和"菜单权限"（`MenuConfig` + `UserDeniedMenu`）之外，新增了一套**用户-功能点级别的细粒度权限控制**机制。该机制用于管控特定用户能否调用某个具体接口或操作某个具体按钮。

#### 核心设计原则

| 原则 | 说明 |
|------|------|
| **代码定义功能** | 功能点（Feature）由代码中的 `@RequireFeature` / `@FeatureProtected` 装饰器声明，应用启动时自动同步到数据库 |
| **数据库管理授权** | `UserFeature` 表记录谁被授予了哪些功能点，支持过期时间和软删除 |
| **默认拒绝** | 未在 `UserFeature` 中显式授权 = 无权限 |
| **前后端双校验** | 前端隐藏无权限的按钮，后端接口拒绝无权限的请求 |

#### 数据模型

```prisma
model Feature {
  id          BigInt   @id @default(autoincrement())
  featureKey  String   @unique     // 功能标识，如 "mr:force-delete"
  label       String                // 显示名称
  description String?
  moduleId    BigInt?               // 关联 FeedbackModuleConfig，管理员配置
  isActive    Boolean  @default(true)
}

model UserFeature {
  id          BigInt   @id @default(autoincrement())
  userEmail   String
  featureKey  String
  grantedBy   String?   // 授权人
  grantedAt   DateTime  @default(now())
  expiresAt   DateTime? // 过期时间（可选）
  isActive    Boolean   @default(true)

  @@unique([userEmail, featureKey])
}
```

#### 后端使用方式

**方式一：组合装饰器（推荐，不会漏挂 Guard）**

```typescript
import { FeatureProtected } from '../features/decorators/feature-protected.decorator';

@FeatureProtected({ key: 'mr:force-delete', label: '强制删除MR' })
@Delete(':id/force')
forceDelete(@Param('id') id: string) { ... }
```

`@FeatureProtected` 同时完成两件事：
1. 将 `mr:force-delete` 注册到全局 `FeatureRegistry`
2. 为接口挂载 `FeatureGuard` 进行权限校验

**方式二：基础装饰器 + Guard**

```typescript
import { RequireFeature } from '../features/decorators/require-feature.decorator';
import { FeatureGuard } from '../features/guards/feature.guard';

@Delete(':id/force')
@UseGuards(FeatureGuard)
@RequireFeature({ key: 'mr:force-delete', label: '强制删除MR' })
forceDelete(@Param('id') id: string) { ... }
```

#### 前端使用方式

**Hook 方式（灵活）**

```tsx
import { useUserFeatures } from '../hooks/useUserFeatures';

function MRDetail() {
  const { hasFeature, loading } = useUserFeatures();

  if (loading) return <Spin />;

  return (
    <Space>
      <Button onClick={handleEdit}>编辑</Button>
      {hasFeature('mr:force-delete') && (
        <Button danger onClick={handleForceDelete}>强制删除</Button>
      )}
    </Space>
  );
}
```

**组件方式（简洁）**

```tsx
import { FeatureGuard } from '../components/FeatureGuard';

function MRTable() {
  return (
    <Table ...>
      <FeatureGuard featureKey="mr:force-delete">
        <Column
          title="操作"
          render={(_, record) => (
            <Button danger>强制删除</Button>
          )}
        />
      </FeatureGuard>
    </Table>
  );
}
```

#### 重要安全声明

前端隐藏按钮仅用于**提升用户体验**，不能替代后端权限校验。任何敏感接口都必须在后端挂载 `FeatureGuard`，因为前端代码可被绕过，后端接口才是真正的安全边界。

#### 管理入口

功能权限管理入口位于：**意见箱后台 → 功能权限管理 Tab**

该 Tab 仅对 `ADMINISTRATOR` 角色可见，提供两项能力：
1. **功能点管理**：查看代码自动注册的功能点，为其分配所属模块（关联 `FeedbackModuleConfig`）
2. **用户授权**：选择用户，按模块分组勾选功能点，授予或撤销权限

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
