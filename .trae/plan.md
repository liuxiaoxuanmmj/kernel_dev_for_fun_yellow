# 文件分析功能开发计划

## 1. 需求概述

在"工具箱"菜单下新增"文件分析"二级页签，实现以下功能：
- 上传 SQLite 类型的 db 文件
- 解析和分析 db 文件内容
- 记录上传人和上传数据
- 历史数据回顾查看
- 数据库分析可视化展示

## 2. 技术方案

### 2.1 数据库设计

新增 `FileAnalysis` 表，用于记录文件分析记录：

```prisma
// 文件分析记录表 - 记录上传的SQLite数据库文件分析信息
model FileAnalysis {
  id              BigInt   @id @default(autoincrement()) // 记录ID，自增主键
  fileName        String   @map("file_name") // 原始文件名
  filePath        String   @map("file_path") // 服务器存储路径
  fileSize        BigInt   @map("file_size") // 文件大小（字节）
  fileHash        String   @map("file_hash") // 文件MD5哈希值，用于去重
  tables          Json     @default("[]") // 数据库表结构信息
  tableCount      Int      @default(0) @map("table_count") // 表数量
  recordCount     BigInt   @default(0) @map("record_count") // 总记录数
  analysisResult  Json?    @map("analysis_result") // 分析结果详情
  errorMessage    String?  @map("error_message") @db.Text // 错误信息
  uploadedBy      String   @map("uploaded_by") // 上传人邮箱
  analyzedAt      DateTime? @map("analyzed_at") // 分析完成时间
  createdAt       DateTime @default(now()) @map("created_at") // 创建时间
  updatedAt       DateTime @updatedAt @map("updated_at") // 更新时间

  // 关联关系
  uploader        User     @relation(fields: [uploadedBy], references: [email], onDelete: Cascade)

  // 索引定义
  @@index([uploadedBy])
  @@index([createdAt])
  @@index([fileHash])
  @@map("file_analysis")
}
```

### 2.2 后端模块设计

创建 `FileAnalysisModule`，包含以下组件：

#### 2.2.1 Controller (file-analysis.controller.ts)
- `POST /api/file-analysis/upload` - 上传并分析SQLite文件
- `GET /api/file-analysis` - 获取文件分析记录列表
- `GET /api/file-analysis/:id` - 获取单个文件分析详情
- `GET /api/file-analysis/:id/tables` - 获取数据库表结构
- `GET /api/file-analysis/:id/table/:tableName` - 获取指定表数据
- `DELETE /api/file-analysis/:id` - 删除文件分析记录

#### 2.2.2 Service (file-analysis.service.ts)
- 文件上传处理
- SQLite数据库解析（使用 better-sqlite3）
- 表结构提取
- 数据统计
- 分析结果存储

#### 2.2.3 DTO 定义
- `UploadFileAnalysisDto` - 上传请求
- `FileAnalysisResponseDto` - 分析结果响应
- `TableStructureDto` - 表结构信息
- `QueryFileAnalysisDto` - 查询参数

### 2.3 前端页面设计

#### 2.3.1 页面结构
创建 `FileAnalysisPage` 组件，包含以下模块：

1. **文件上传区域**
   - 拖拽上传支持
   - 文件类型限制（.db, .sqlite, .sqlite3）
   - 文件大小限制显示
   - 上传进度显示

2. **历史记录列表**
   - 表格展示历史分析记录
   - 支持搜索、筛选、分页
   - 显示文件名、大小、表数量、记录数、上传人、上传时间、状态

3. **分析详情面板**
   - 数据库基本信息
   - 表结构树形展示
   - 表数据预览
   - 数据统计图表

4. **可视化展示**
   - 表大小分布饼图
   - 记录数柱状图
   - 字段类型分布图

### 2.4 技术栈

- **后端**: NestJS + Prisma + better-sqlite3
- **前端**: React + TypeScript + Ant Design + ECharts
- **文件存储**: 本地文件系统（复用现有 UploadService）

## 3. 开发任务分解

### 阶段一：数据库和后端基础（预计 2-3 小时）

#### 任务 1.1：更新 Prisma Schema
- [ ] 在 `backend/prisma/schema.prisma` 中添加 `FileAnalysis` 模型和 `FileAnalysisStatus` 枚举
- [ ] 更新 `User` 模型，添加关联关系
- [ ] 更新 `backend/prisma/seed.ts`（如需要）
- [ ] 执行数据库迁移

#### 任务 1.2：创建后端模块
- [ ] 创建 `backend/src/file-analysis/` 目录
- [ ] 创建 `file-analysis.module.ts`
- [ ] 创建 `file-analysis.controller.ts`
- [ ] 创建 `file-analysis.service.ts`
- [ ] 创建 DTO 文件
- [ ] 在 `app.module.ts` 中注册模块

#### 任务 1.3：实现文件上传和分析逻辑
- [ ] 安装 better-sqlite3 依赖
- [ ] 实现文件上传处理
- [ ] 实现 SQLite 数据库解析
- [ ] 实现表结构提取
- [ ] 实现数据统计
- [ ] 实现错误处理

### 阶段二：前端页面开发（预计 3-4 小时）

#### 任务 2.1：创建前端组件
- [ ] 创建 `frontend/src/pages/FileAnalysis/` 目录
- [ ] 创建 `FileAnalysisPage.tsx` 主页面组件
- [ ] 创建 `FileUploadSection.tsx` 上传组件
- [ ] 创建 `HistoryListSection.tsx` 历史记录组件
- [ ] 创建 `AnalysisDetailSection.tsx` 详情展示组件
- [ ] 创建 `VisualizationSection.tsx` 可视化组件

#### 任务 2.2：创建前端服务
- [ ] 创建 `frontend/src/services/file-analysis.service.ts`
- [ ] 实现 API 调用方法

#### 任务 2.3：路由和菜单配置
- [ ] 在 `MainLayout.tsx` 的 `menuItems` 中添加"文件分析"菜单项
- [ ] 在 `App.tsx` 中添加路由配置

### 阶段三：测试和优化（预计 1-2 小时）

#### 任务 3.1：编写测试用例
- [ ] 创建后端单元测试
- [ ] 创建 API 集成测试
- [ ] 创建前端组件测试

#### 任务 3.2：功能验证
- [ ] 测试文件上传功能
- [ ] 测试数据库解析功能
- [ ] 测试历史记录查询
- [ ] 测试可视化展示
- [ ] 测试错误处理

#### 任务 3.3：代码优化
- [ ] 性能优化
- [ ] 代码审查
- [ ] 文档更新

## 4. 文件清单

### 后端新增文件
```
backend/src/file-analysis/
├── file-analysis.module.ts
├── file-analysis.controller.ts
├── file-analysis.service.ts
├── dto/
│   ├── upload-file-analysis.dto.ts
│   ├── file-analysis-response.dto.ts
│   ├── table-structure.dto.ts
│   └── query-file-analysis.dto.ts
└── interfaces/
    └── sqlite-analysis.interface.ts
```

### 前端新增文件
```
frontend/src/
├── pages/
│   └── FileAnalysis/
│       ├── index.ts
│       ├── FileAnalysisPage.tsx
│       ├── components/
│       │   ├── FileUploadSection.tsx
│       │   ├── HistoryListSection.tsx
│       │   ├── AnalysisDetailSection.tsx
│       │   └── VisualizationSection.tsx
│       └── types.ts
├── services/
│   └── file-analysis.service.ts
└── types/
    └── file-analysis.ts
```

### 修改文件
```
backend/prisma/schema.prisma          # 添加 FileAnalysis 模型
backend/src/app.module.ts             # 注册 FileAnalysisModule
frontend/src/App.tsx                  # 添加路由
frontend/src/components/Layout/MainLayout.tsx  # 添加菜单项
```

## 5. 注意事项

1. **文件大小限制**: SQLite 文件可能较大，需要合理设置上传限制
2. **安全性**: 
   - 验证上传文件是否为有效的 SQLite 数据库
   - 防止 SQL 注入
   - 限制可访问的表和数据
3. **性能优化**:
   - 大文件上传使用流式处理
   - 数据分析使用异步处理
   - 前端分页加载
4. **错误处理**:
   - 文件格式错误
   - 数据库损坏
   - 权限问题

## 6. 验收标准

- [ ] 能够成功上传 SQLite 数据库文件
- [ ] 能够正确解析数据库表结构
- [ ] 能够展示数据库基本信息
- [ ] 能够预览表数据
- [ ] 历史记录能够正确显示和查询
- [ ] 可视化图表正确展示
- [ ] 错误处理完善
- [ ] 所有测试用例通过
