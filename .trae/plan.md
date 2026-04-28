# 数据分析页签开发计划

## 1. 需求概述

在文件分析页面中增加一个"数据分析"页签，用于对上传的 SQLite 数据库文件进行深度分析，生成可视化报表。

## 2. 数据库分析

### 2.1 数据库结构

基于 `/home/gxn/linux.db` 数据库分析，该数据库用于记录 Linux 内核源码目录的文件信息：

**files 表结构**：
| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER | 主键 |
| filename | TEXT | 文件名 |
| file_path | TEXT | 文件路径 |
| file_type | TEXT | 文件类型 (regular/directory) |
| file_extension | TEXT | 文件扩展名 |
| magic_type | TEXT | Magic 类型 |
| file_category | TEXT | 文件分类 |
| file_size | INTEGER | 文件大小 (bytes) |
| disk_usage | INTEGER | 磁盘占用 (bytes) |
| extent_count | INTEGER | 扩展块数量 |
| avg_extent_size | REAL | 平均扩展块大小 |
| fragmentation_score | REAL | 碎片化分数 |
| file_hash | TEXT | 文件哈希 |
| mtime | INTEGER | 修改时间 |
| atime | INTEGER | 访问时间 |
| mode | TEXT | 权限模式 |
| uid | INTEGER | 用户ID |
| gid | INTEGER | 组ID |
| nlink | INTEGER | 硬链接数 |

**数据规模**：99,996 条记录，总大小约 4.23 GB

### 2.2 可分析维度

1. **文件类型分布** - regular vs directory
2. **文件扩展名分布** - Top 20 扩展名统计
3. **文件分类分布** - text/other/special/media_image/document/binary
4. **文件大小分析** - 最小/最大/平均/总计
5. **目录深度分布** - 文件所在目录层级统计
6. **磁盘使用分析** - 实际大小 vs 磁盘占用
7. **大文件排行** - Top 10 最大文件
8. **碎片化分析** - 无碎片/低碎片/中碎片/高碎片

## 3. 技术方案

### 3.1 后端 API 设计

#### 新增接口

```
POST /api/file-analysis/:id/analyze
```

**功能**：对指定数据库进行深度分析，生成分析报表

**请求参数**：
```json
{
  "analysisTypes": ["fileType", "extension", "category", "size", "depth", "disk", "largeFiles", "fragmentation"]
}
```

**响应**：
```json
{
  "overview": {
    "totalFiles": 99996,
    "totalSize": 4540242317,
    "totalDiskUsage": 4764164096,
    "avgFileSize": 45404.24,
    "maxFileSize": 2517836942,
    "minFileSize": 0
  },
  "fileTypeDistribution": [
    { "type": "regular", "count": 93817 },
    { "type": "directory", "count": 6179 }
  ],
  "extensionDistribution": [
    { "extension": ".c", "count": 36788 },
    { "extension": ".h", "count": 26711 }
  ],
  "categoryDistribution": [...],
  "sizeDistribution": [...],
  "depthDistribution": [...],
  "diskAnalysis": {...},
  "largeFiles": [...],
  "fragmentationDistribution": [...]
}
```

### 3.2 前端页面设计

#### 页面布局

```
┌─────────────────────────────────────────────────────────────┐
│  数据分析                                                    │
├─────────────────────────────────────────────────────────────┤
│  选择数据库: [下拉选择器]  [开始分析]                         │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────┐   │
│  │  概览统计                                            │   │
│  │  总文件数 | 总大小 | 磁盘占用 | 平均大小              │   │
│  └─────────────────────────────────────────────────────┘   │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────────┐  ┌──────────────────┐                │
│  │ 文件类型分布     │  │ 文件扩展名分布   │                │
│  │ (饼图)           │  │ (柱状图)         │                │
│  └──────────────────┘  └──────────────────┘                │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────────┐  ┌──────────────────┐                │
│  │ 文件分类分布     │  │ 目录深度分布     │                │
│  │ (饼图)           │  │ (柱状图)         │                │
│  └──────────────────┘  └──────────────────┘                │
├─────────────────────────────────────────────────────────────┤
│  ┌──────────────────┐  ┌──────────────────┐                │
│  │ 磁盘使用分析     │  │ 碎片化分布       │                │
│  │ (柱状图)         │  │ (饼图)           │                │
│  └──────────────────┘  └──────────────────┘                │
├─────────────────────────────────────────────────────────────┤
│  ┌─────────────────────────────────────────────────────┐   │
│  │  大文件排行 (表格)                                   │   │
│  └─────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

### 3.3 组件设计

#### 新增组件

1. **DataAnalysisTab.tsx** - 数据分析页签主组件
2. **AnalysisOverview.tsx** - 概览统计卡片
3. **AnalysisCharts.tsx** - 图表展示组件
4. **LargeFilesTable.tsx** - 大文件排行表格

### 3.4 后端服务设计

#### 分析服务方法

```typescript
// file-analysis.service.ts

async analyzeDatabase(id: bigint): Promise<AnalysisResult> {
  // 1. 获取文件记录
  const record = await this.prisma.fileAnalysis.findUnique({ where: { id } })
  
  // 2. 打开 SQLite 数据库
  const db = new Database(filePath, { readonly: true })
  
  // 3. 执行分析查询
  const result = {
    overview: await this.getOverview(db),
    fileTypeDistribution: await this.getFileTypeDistribution(db),
    extensionDistribution: await this.getExtensionDistribution(db),
    categoryDistribution: await this.getCategoryDistribution(db),
    depthDistribution: await this.getDepthDistribution(db),
    diskAnalysis: await this.getDiskAnalysis(db),
    largeFiles: await this.getLargeFiles(db),
    fragmentationDistribution: await this.getFragmentationDistribution(db),
  }
  
  // 4. 关闭数据库
  db.close()
  
  return result
}
```

## 4. 开发任务分解

### 阶段一：后端 API 开发

#### 任务 1.1：创建分析 DTO
- [ ] 创建 `AnalysisResultDto` 定义分析结果结构
- [ ] 创建 `AnalysisQueryDto` 定义查询参数

#### 任务 1.2：实现分析服务
- [ ] 实现 `analyzeDatabase` 方法
- [ ] 实现各类分析查询方法
- [ ] 添加错误处理

#### 任务 1.3：添加 Controller 接口
- [ ] 添加 `POST /api/file-analysis/:id/analyze` 接口

### 阶段二：前端组件开发

#### 任务 2.1：创建基础组件
- [ ] 创建 `DataAnalysisTab.tsx` 主组件
- [ ] 创建 `AnalysisOverview.tsx` 概览组件
- [ ] 创建 `AnalysisCharts.tsx` 图表组件
- [ ] 创建 `LargeFilesTable.tsx` 表格组件

#### 任务 2.2：实现数据选择
- [ ] 添加数据库选择下拉框
- [ ] 添加分析按钮
- [ ] 添加加载状态

#### 任务 2.3：实现图表展示
- [ ] 文件类型分布饼图
- [ ] 文件扩展名分布柱状图
- [ ] 文件分类分布饼图
- [ ] 目录深度分布柱状图
- [ ] 磁盘使用分析柱状图
- [ ] 碎片化分布饼图

#### 任务 2.4：集成到主页面
- [ ] 在 `FileAnalysisPage.tsx` 中添加"数据分析"页签
- [ ] 连接后端 API

### 阶段三：测试和优化

#### 任务 3.1：编写测试用例
- [ ] 后端分析接口测试
- [ ] 前端组件测试

#### 任务 3.2：性能优化
- [ ] 大数据量查询优化
- [ ] 图表渲染优化

## 5. 文件清单

### 后端新增/修改文件
```
backend/src/file-analysis/
├── dto/
│   └── analysis-result.dto.ts    # 新增：分析结果 DTO
├── file-analysis.controller.ts   # 修改：添加分析接口
└── file-analysis.service.ts      # 修改：添加分析方法
```

### 前端新增/修改文件
```
frontend/src/pages/FileAnalysis/
├── FileAnalysisPage.tsx          # 修改：添加数据分析页签
└── components/
    ├── DataAnalysisTab.tsx       # 新增：数据分析页签
    ├── AnalysisOverview.tsx      # 新增：概览统计
    ├── AnalysisCharts.tsx        # 新增：分析图表
    └── LargeFilesTable.tsx       # 新增：大文件表格
frontend/src/services/
└── file-analysis.service.ts      # 修改：添加分析方法
```

## 6. 分析报表设计

### 6.1 概览统计卡片

| 指标 | 说明 |
|------|------|
| 总文件数 | 数据库中记录的文件总数 |
| 总大小 | 所有文件的实际大小总和 |
| 磁盘占用 | 所有文件的磁盘占用总和 |
| 平均大小 | 文件平均大小 |
| 最大文件 | 最大文件名称和大小 |
| 碎片化率 | (磁盘占用-实际大小)/实际大小 |

### 6.2 图表设计

#### 文件类型分布（饼图）
- regular 文件数量
- directory 文件数量

#### 文件扩展名分布（柱状图 Top 15）
- 横轴：扩展名
- 纵轴：文件数量

#### 文件分类分布（饼图）
- text/other/special/media_image/document/binary

#### 目录深度分布（柱状图）
- 横轴：目录深度
- 纵轴：文件数量

#### 磁盘使用分析（柱状图）
- 实际大小 vs 磁盘占用

#### 碎片化分布（饼图）
- 无碎片/低碎片/中碎片/高碎片

### 6.3 大文件排行表格

| 排名 | 文件名 | 大小 | 路径 |
|------|--------|------|------|
| 1 | xxx.pack | 2.4 GB | /path/to/file |
| ... | ... | ... | ... |

## 7. 注意事项

1. **性能考虑**：
   - 大数据量查询使用异步处理
   - 图表数据使用分页或限制数量
   - 缓存分析结果

2. **错误处理**：
   - 数据库文件不存在
   - 数据库格式错误
   - 查询超时

3. **用户体验**：
   - 分析进度提示
   - 图表加载动画
   - 错误友好提示

## 8. 验收标准

- [ ] 能够选择已上传的数据库文件
- [ ] 能够生成完整的分析报表
- [ ] 图表展示正确、美观
- [ ] 大文件排行表格数据准确
- [ ] 所有测试用例通过
