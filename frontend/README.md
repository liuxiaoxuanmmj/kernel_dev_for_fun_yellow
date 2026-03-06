# OS内核质量服务平台 - 前端

## 技术栈

- React 18
- TypeScript
- Vite Ant Design 6.3.0
- Ant Design 6.3.0
- React Router DOM 7.13.1
- Axios 1.13.5

## 项目结构

```
frontend/
├── src/
│   ├── components/          # 通用组件
│   │   └── Layout/         # 布局组件
│   ├── pages/              # 页面组件
│   │   ├── Login/          # 登录页面
│   │   └── Dashboard/      # 仪表盘
│   ├── contexts/           # React Context
│   │   ├── AuthContext.tsx  # 认证上下文
│   │   └── ConfigContext.tsx # 配置上下文
│   ├── App.tsx
│   └── main.tsx
├── public/
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts
```

## 安装依赖

```bash
npm install
```

## 开发模式运行

```bash
npm run dev
```

前端将在 http://localhost:3001 运行（开发模式）

## 生产构建

```bash
npm run build
```

## 功能特性

- ✅ 用户认证（登录/登出）
- ✅ 路由管理
- ✅ 响应式布局
- ✅ 仪表盘页面
- ✅ Ant Design UI组件
- ✅ TypeScript类型安全
- ✅ API代理配置

## API配置

前端通过Vite代理将 `/api` 请求转发到后端API地址

## 环境变量

在 `.env` 文件中配置：

```env.env
VITE_API_URL=http://localhost:3000
VITE_FRONTEND_URL=http://localhost:8080
```

说明：
- `VITE_API_URL`: 后端API地址（默认：http://localhost:3000）
- `VITE_FRONTEND_URL`: 前端服务地址（默认：http://localhost:8080，生产环境）

## 下一步开发

- [ ] 用户管理页面
- [ ] 项目管理页面
- [ ] 分支管理页面
- [ ] 创建评审页面
- [ ] 评审管理页面
- [ ] 审批管理页面
- [ ] 构建管理页面
- [ ] 测试管理页面
- [ ] API服务层
- [ ] 类型定义
- [ ] 权限控制

## 测试

```bash
# 运行测试
npm run test

# 运行测试并生成覆盖率报告
npm run test:cov
```

测试用例目录 `src/**/*.test.tsx`

## 贡献

欢迎提交Issue和Pull Request！

## 许可证

MIT License
