## 📋 前端页面开发规划

### 技术栈

* **框架**: React 18 + TypeScript

* **UI组件库**: Ant Design Pro 5

* **状态管理**: React Context / Redux（可选）

* **HTTP客户端**: Axios

* **路由**: React Router v6

* **构建工具**: Vite / Webpack

### 📦 项目结构规划

```
frontend/
├── src/
│   ├── components/          # 通用组件
│   │   ├── Layout/         # 布局组件
│   │   ├── Header/         # 头部组件
│   │   ├── Sidebar/        # 侧边栏组件
│   │   └── Common/         # 通用组件（表格、表单等）
│   ├── pages/              # 页面组件
│   │   ├── Login/          # 登录页面
│   │   ├── Dashboard/      # 仪表盘
│   │   ├── Users/          # 用户管理
│   │   ├── Projects/       # 项目管理
│   │   ├── Branches/       # 分支管理
│   │   ├── MR/             # MR管理
│   │   ├── Reviews/        # 评审管理
│   │   ├── Approvals/      # 审批管理
│   │   ├── Builds/         # 构建管理
│   │   └── Tests/          # 测试管理
│   ├── services/           # API服务
│   │   ├──.api.ts
│   │   ├── auth.service.ts
│   │   ├── users.service.ts
│   │   ├── projects.service.ts
│   │   ├── branches.service.ts
│   │   ├── mr.service.ts
│   │   ├── reviews.service.ts
│   │   ├── approvals.service.ts
│   │   ├── builds.service.ts
│   │   └── tests.service.ts
│   ├── hooks/              # 自定义Hooks
│   ├── utils/              # 工具函数
│   ├── types/              # TypeScript类型定义
│   ├── config/             # 配置文件
│   ├── App.tsx
│   └── main.tsx
├── public/
├── package.json
├── tsconfig.json
└── vite.config.ts
```

### 🎯 页面开发顺序

#### 阶段1：项目初始化与基础架构

1. 创建Ant Design Pro项目
2. 配置TypeScript、ESLint、Prettier
3. 配置路由系统
4. 配置Axios拦截器（请求/响应拦截）
5. 配置主题和国际化

#### 阶段2：通用组件开发

1. **布局组件**

   * 主布局（包含Header、Sidebar、Content）

   * 登录布局

2. **Header组件**

   * 用户信息显示

   * 退出登录按钮

   * 通知图标

3. **Sidebar组件**

   * 导航菜单

   * 折叠/展开功能

4. **通用组件**

   * 通用表格（支持分页、排序、筛选）

   * 通用表单

   * 状态标签组件

   * 操作按钮组件

#### 阶段3：认证页面

1. **登录页面**

   * 用户名/密码输入

   * 记住我功能

   * 登录按钮

2. **注册页面**

   * 用户信息表单

   * 注册按钮

#### 阶段4：核心业务页面

1. **仪表盘页面**

   * 统计卡片（用户数、项目数、MR数等）

   * 图表展示（MR趋势、评审状态分布）

   * 快捷入口

2. **用户管理页面**

   * 用户列表（表格）

   * 用户搜索/筛选

   * 新增用户弹窗

   * 编辑用户弹窗

   * 角色分配功能

3. **项目管理页面**

   * 项目列表（表格）

   * 项目搜索/筛选

   * 新增项目弹窗

   * 编辑项目弹窗

   * 项目成员管理

4. **分支管理页面**

   * 分支列表（表格）

   * 分支筛选（按类型、状态）

   * 新增分支弹窗

   * 编辑分支弹窗

   * PM Owner分配

5. **MR管理页面**

   * MR列表（表格）

   * MR筛选（按项目、状态、类型）

   * 新增MR弹窗

   * MR详情页面

   * MR状态流转

   * 关联评审/构建/测试

6. **评审管理页面**

   * 评审列表（表格）

   * 评审筛选（按MR、分支、状态）

   * 新增评审弹窗

   * 评审详情页面

   * 评审意见提交

7. **审批管理页面**

   * 审批列表（表格）

   * 审批筛选（按MR、状态）

   * 审批详情页面

   * 批准/拒绝操作

8. **构建管理页面**

   * 构建任务列表（表格）

   * 构建筛选（按MR、状态）

   * 新增构建任务弹窗

   * 构建详情页面

   * 构建日志查看

9. **测试管理页面**

   * 测试结果列表（表格）

   * 测试筛选（按MR、状态）

   * 新增测试任务弹窗

   * 测试详情页面

   * 测试报告查看

#### 阶段5：API服务层开发

1. 创建API基础配置
2. 实现各模块的API服务

   * auth.service.ts

   * users.service.ts

   * projects.service.ts

   * branches.service.ts

   * mr.service.ts

   * reviews.service.ts

   * approvals.service.ts

   * builds.service.ts

   * tests.service.ts

#### 阶段6：类型定义

1. 定义API响应类型
2. 定义各实体类型
3. 定义表单数据类型

### 🔧 技术要点

1. **权限控制**

   * 路由守卫

   * 按钮权限控制

   * 菜单权限控制

2. **状态管理**

   * 用户信息全局状态

   * 主题配置全局状态

3. **错误处理**

   * 统一错误提示

   * 401自动跳转登录页

   * 403/404权限提示

4. **性能优化**

   * 虚拟滚动（长列表）

   * 防抖/节流（搜索）

   * 懒加载（图片）

### 📊 预估工作量

* 阶段1：项目初始化 - 0.5天

* 阶段2：通用组件 - 1天

* 阶段3：认证页面 - 0.5天

* 阶段4：核心业务页面 - 3-4天

* 阶段5：API服务层 - 1天

* 阶段6：类型定义 - 0.5天

**总计：6.5-7.5天**

### 🎨 设计建议

1. 使用Ant Design Pro的ProTable组件
2. 使用ProForm组件处理表单
3. 使用ProLayout作为主布局
4. 统一使用Ant Design的图标和颜色
5. 响应式设计，支持移动端

