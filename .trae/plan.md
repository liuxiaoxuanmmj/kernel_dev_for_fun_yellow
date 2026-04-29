# 文件分析页面多维分析功能实现计划

## 一、需求概述

在文件分析页面的数据分析tab中，增加新的子tab页签，将分析结果按照不同维度进行分开展示：
- 数量维度
- 空间维度
- 应用维度
- 碎片情况

## 二、技术方案

### 2.1 前端架构调整

#### 2.1.1 组件结构调整
```
DataAnalysisTab.tsx (主组件)
├── 概览统计 (保留现有)
└── 分析维度Tab (新增)
    ├── QuantityDimensionTab.tsx (数量维度)
    ├── SpaceDimensionTab.tsx (空间维度)
    ├── ApplicationDimensionTab.tsx (应用维度)
    └── FragmentationDimensionTab.tsx (碎片情况)
```

#### 2.1.2 图表组件封装
创建通用的图表组件：
- `PieWithBarChart.tsx` - 左侧饼状图 + 右侧柱状图（带累计分布曲线）
- `BarChartWithPercentage.tsx` - 柱状图（带百分比显示）
- `LargeFileTable.tsx` - 大文件排行表格

### 2.2 后端API扩展

#### 2.2.1 新增分析接口

**接口一：扩展现有的 `/file-analysis/:id/analyze` 接口**
返回基础的多维分析数据：

```typescript
interface EnhancedAnalysisResult {
  // 现有字段保留
  overview: Overview;
  fileTypeDistribution: DistributionItem[];
  extensionDistribution: DistributionItem[];
  categoryDistribution: DistributionItem[];
  sizeDistribution: DistributionItem[];
  depthDistribution: DistributionItem[];
  diskAnalysis: DiskAnalysis;
  largeFiles: LargeFile[];
  fragmentationDistribution: DistributionItem[];
  
  // 新增字段
  quantityDimension: {
    fileTypeCount: DistributionItem[];      // 文件类型数量分布
    extensionCount: DistributionItem[];      // 扩展名数量分布
    categoryCount: DistributionItem[];       // 文件分类数量分布
    depthCount: DistributionItem[];          // 目录深度数量分布
  };
  
  spaceDimension: {
    sizeRangeCount: SizeRangeDistribution[];  // 不同文件大小的数量分布
    sizeRangeCapacity: SizeRangeDistribution[]; // 不同文件大小的累加容量分布
    largeFilesTop20: LargeFileWithOwner[];    // 大文件排行Top20
  };
  
  fragmentationDimension: {
    extentsCountDistribution: DistributionItem[]; // 碎片化extents数量分布
  };
}
```

**接口二：新增 `/file-analysis/:id/analyze-by-keywords` 接口**
基于关键词的应用维度分析：

```typescript
// 请求
interface AnalyzeByKeywordsRequest {
  keywords: string[];  // 关键词数组，支持多个关键词
}

// 响应
interface ApplicationAnalysisResult {
  matchedFiles: number;           // 匹配到的文件数量
  matchedSize: number;            // 匹配到的文件总大小
  uidCountDistribution: UIDDistribution[];   // uid维度数量分布
  uidCapacityDistribution: UIDDistribution[]; // uid维度容量分布
  gidCountDistribution: GIDDistribution[];    // gid维度数量分布
  gidCapacityDistribution: GIDDistribution[]; // gid维度容量分布
  matchedFilesList: MatchedFile[]; // 匹配的文件列表（分页）
}

interface MatchedFile {
  filename: string;
  filePath: string;
  fileSize: number;
  uid?: number;
  gid?: number;
  file_type: string;
  file_extension: string;
}
```

#### 2.2.2 数据库查询优化
- 为files表添加必要的索引（uid, gid, file_size等）
- 优化SQL查询性能，避免全表扫描

### 2.3 具体实现细节

#### 2.3.1 数量维度 (QuantityDimensionTab)

**展示内容：**
1. 文件类型数量分布
   - 左侧：饼状图展示各类型占比
   - 右侧：柱状图展示数量，带累计分布曲线
   
2. 扩展名数量分布
   - 左侧：饼状图展示Top10扩展名
   - 右侧：柱状图展示数量，带累计分布曲线
   
3. 文件分类数量分布
   - 左侧：饼状图展示各分类占比
   - 右侧：柱状图展示数量，带累计分布曲线
   
4. 目录深度数量分布
   - 左侧：饼状图展示各深度占比
   - 右侧：柱状图展示数量，带累计分布曲线

**技术实现：**
- 使用ECharts实现饼状图和柱状图
- 柱状图叠加折线图实现累计分布曲线
- 响应式布局，支持不同屏幕尺寸

#### 2.3.2 空间维度 (SpaceDimensionTab)

**文件大小划分：**
```
1K, 2K, 3K, 4K, 8K, 16K, 32K, 64K, 128K, 256K, 512K, 
1M, 2M, 4M, 8M, 11M, 128M, 256M, 512M, 1G, 8G, 8G+
```

**展示内容：**
1. 不同文件大小的数量分布
   - 左侧：饼状图展示各大小范围占比
   - 右侧：柱状图展示数量，带累计分布曲线
   
2. 不同文件大小的累加容量分布
   - 左侧：饼状图展示各大小范围容量占比
   - 右侧：柱状图展示容量，带累计分布曲线
   
3. 大文件排行Top20
   - 表格展示：排名、文件名、大小、路径、UID、GID

**技术实现：**
- 后端SQL查询按大小范围分组统计
- 前端使用ECharts双Y轴图表
- 表格使用Ant Design Table组件

#### 2.3.3 应用维度 (ApplicationDimensionTab)

**核心功能：基于路径关键词的动态应用分析**

用户可以输入关键词，系统自动匹配文件路径，对匹配到的文件进行统计分析。

**展示内容：**
1. 应用搜索区域
   - 输入框：用户输入关键词（支持多个关键词，用逗号分隔）
   - 搜索按钮：触发路径模糊匹配
   - 匹配结果统计：显示匹配到的文件数量和总大小
   
2. UID维度数量分布（基于匹配结果）
   - 柱状图展示各UID的文件数量
   - 柱状图上显示百分比占比
   
3. UID维度容量分布（基于匹配结果）
   - 柱状图展示各UID的文件总容量
   - 柱状图上显示百分比占比
   
4. GID维度数量分布（基于匹配结果）
   - 柱状图展示各GID的文件数量
   - 柱状图上显示百分比占比
   
5. GID维度容量分布（基于匹配结果）
   - 柱状图展示各GID的文件总容量
   - 柱状图上显示百分比占比

6. 匹配文件列表
   - 表格展示匹配到的文件详情
   - 支持分页、排序、筛选

**技术实现：**
- 后端新增API：`POST /file-analysis/:id/analyze-by-keywords`
- 请求参数：`{ keywords: string[] }` （关键词数组）
- SQL查询：使用 `LIKE` 或 `REGEXP` 进行路径模糊匹配
- 前端使用ECharts柱状图，带百分比标签
- 支持实时搜索和结果更新

**示例场景：**
- 输入关键词 "nginx" → 匹配所有路径包含nginx的文件
- 输入关键词 "mysql, database" → 匹配路径包含mysql或database的文件
- 输入关键词 "/home/app1" → 匹配/home/app1目录下的所有文件

#### 2.3.4 碎片情况 (FragmentationDimensionTab)

**展示内容：**
1. 碎片化extents数量分布
   - 左侧：饼状图展示各extents数量范围的占比
   - 右侧：柱状图展示文件数量，带累计分布曲线

**技术实现：**
- 后端SQL查询extents数量分布
- 前端使用ECharts组合图表

## 三、实现步骤

### 阶段一：后端API扩展（预计2-3小时）

#### 任务1.1：扩展DTO定义
1. 创建新的DTO文件：
   - `quantity-dimension.dto.ts` - 数量维度数据结构
   - `space-dimension.dto.ts` - 空间维度数据结构
   - `fragmentation-dimension.dto.ts` - 碎片情况数据结构
   - `application-analysis.dto.ts` - 应用维度分析数据结构

2. 更新 `AnalysisResultDto` 包含新的维度数据

#### 任务1.2：实现数量维度分析方法
在 `file-analysis.service.ts` 中添加：
- `getQuantityDimensionAnalysis()` - 数量维度总入口
- `getFileTypeCountDistribution()` - 文件类型数量分布
- `getExtensionCountDistribution()` - 扩展名数量分布
- `getCategoryCountDistribution()` - 文件分类数量分布
- `getDepthCountDistribution()` - 目录深度数量分布

#### 任务1.3：实现空间维度分析方法
在 `file-analysis.service.ts` 中添加：
- `getSpaceDimensionAnalysis()` - 空间维度总入口
- `getSizeRangeCountDistribution()` - 文件大小范围数量分布
- `getSizeRangeCapacityDistribution()` - 文件大小范围容量分布
- `getLargeFilesTop20()` - 大文件排行Top20

#### 任务1.4：实现碎片情况分析方法
在 `file-analysis.service.ts` 中添加：
- `getFragmentationDimensionAnalysis()` - 碎片情况总入口
- `getExtentsCountDistribution()` - extents数量分布

#### 任务1.5：实现应用维度关键词搜索API
1. 新增Controller方法：
   - `POST /file-analysis/:id/analyze-by-keywords`
   
2. 新增Service方法：
   - `analyzeByKeywords()` - 关键词搜索主方法
   - `buildKeywordSearchQuery()` - 构建SQL查询
   - `getUIDDistributionByKeywords()` - UID分布统计
   - `getGIDDistributionByKeywords()` - GID分布统计

#### 任务1.6：测试API
- 使用Postman或curl测试各个API端点
- 验证返回数据格式和正确性

### 阶段二：前端组件开发（预计3-4小时）

#### 任务2.1：创建通用图表组件
1. `PieWithBarChart.tsx` - 左侧饼状图 + 右侧柱状图（带累计分布曲线）
   - Props: `pieData`, `barData`, `title`, `height`
   - 支持响应式布局
   - 支持tooltip交互

2. `BarChartWithPercentage.tsx` - 柱状图（带百分比显示）
   - Props: `data`, `title`, `height`
   - 自动计算百分比
   - 支持Top N显示

3. `LargeFileTable.tsx` - 大文件排行表格
   - Props: `data`, `loading`
   - 支持排序、分页
   - 显示UID和GID

#### 任务2.2：创建数量维度组件
`QuantityDimensionTab.tsx`
- Props: `data` (数量维度数据)
- 展示4个图表组合：
  1. 文件类型数量分布
  2. 扩展名数量分布
  3. 文件分类数量分布
  4. 目录深度数量分布
- 使用 `PieWithBarChart` 组件

#### 任务2.3：创建空间维度组件
`SpaceDimensionTab.tsx`
- Props: `data` (空间维度数据)
- 展示：
  1. 文件大小数量分布（饼状图+柱状图）
  2. 文件大小容量分布（饼状图+柱状图）
  3. 大文件排行Top20（表格）
- 使用 `PieWithBarChart` 和 `LargeFileTable` 组件

#### 任务2.4：创建应用维度组件
`ApplicationDimensionTab.tsx`
- Props: `recordId` (文件分析记录ID)
- 功能：
  1. 关键词输入框和搜索按钮
  2. 匹配结果统计
  3. UID/GID分布图表（4个）
  4. 匹配文件列表表格
- 使用 `BarChartWithPercentage` 组件
- 实现关键词搜索逻辑

#### 任务2.5：创建碎片情况组件
`FragmentationDimensionTab.tsx`
- Props: `data` (碎片情况数据)
- 展示：
  1. extents数量分布（饼状图+柱状图）
- 使用 `PieWithBarChart` 组件

#### 任务2.6：更新主组件
`DataAnalysisTab.tsx`
- 在概览统计下方添加新的Tab结构
- 集成4个维度组件
- 处理数据加载和错误状态
- 优化布局和样式

### 阶段三：样式和交互优化（预计1-2小时）

#### 任务3.1：响应式布局
- 使用Ant Design的Grid系统
- 确保在不同屏幕尺寸下正常显示
- 图表自适应容器大小

#### 任务3.2：图表样式美化
- 统一配色方案
- 优化tooltip样式
- 添加动画效果

#### 任务3.3：加载状态处理
- 添加骨架屏
- 优化加载动画
- 错误状态提示

#### 任务3.4：交互优化
- 图表缩放和拖拽
- 数据筛选和排序
- 导出功能（可选）

### 阶段四：测试和验证（预计1-2小时）

#### 任务4.1：单元测试
- 后端Service方法测试
- 前端组件测试

#### 任务4.2：集成测试
- API集成测试
- 前后端联调测试

#### 任务4.3：E2E测试
- 完整流程测试
- 用户交互测试

#### 任务4.4：性能测试
- 大数据量测试
- 查询性能优化
- 前端渲染性能优化

## 四、技术依赖

### 前端依赖
- `echarts` - 已安装
- `antd` - 已安装
- `react` - 已安装

### 后端依赖
- `better-sqlite3` - 已安装
- `@nestjs/common` - 已安装

## 五、数据模型分析

### 5.1 当前files表字段
根据现有代码分析，files表包含以下字段：
- `file_type` - 文件类型
- `file_extension` - 文件扩展名
- `file_category` - 文件分类
- `file_size` - 文件大小
- `disk_usage` - 磁盘占用
- `file_path` - 文件路径
- `filename` - 文件名
- `fragmentation_score` - 碎片化评分

### 5.2 需要扩展的字段
为了支持新的分析维度，需要确认files表是否包含以下字段：
- `uid` - 用户ID（用于应用维度分析）
- `gid` - 组ID（用于应用维度分析）
- `extents` - 碎片化extents数量（用于碎片情况分析）
- `app_name` 或类似字段 - 应用名称（用于特定应用分析）

### 5.3 应用维度分析方案

**方案一：基于UID/GID分析**
- 通过UID识别不同用户/应用
- 通过GID识别不同用户组/应用组
- 适用于多用户系统

**方案二：基于文件路径分析**
- 通过文件路径前缀识别应用（如 `/app1/`, `/app2/`）
- 通过目录结构分组统计
- 适用于应用部署在独立目录的场景

**方案三：基于应用标识字段**
- 如果files表包含app_name或类似字段
- 直接按应用名称分组统计
- 最直接准确的方式

**方案四：混合分析**
- 结合UID、GID、路径等多种维度
- 提供更灵活的应用识别方式

## 六、风险和注意事项

1. **性能风险**
   - 大文件数据库查询可能较慢
   - 解决方案：添加索引、优化查询、分页加载

2. **数据完整性**
   - files表可能缺少某些字段（uid, gid, extents等）
   - 解决方案：后端做字段存在性检查，前端优雅降级

3. **图表渲染性能**
   - 大量数据点可能导致渲染卡顿
   - 解决方案：数据聚合、虚拟滚动、懒加载

4. **应用识别准确性**
   - 需要明确应用的定义和识别方式
   - 解决方案：提供多种分析维度，让用户选择

## 六、验收标准

1. ✅ 四个维度tab正确显示在概览统计下方
2. ✅ 每个维度的图表正确渲染
3. ✅ 图表交互正常（tooltip、缩放等）
4. ✅ 响应式布局正常
5. ✅ 后端API返回正确数据
6. ✅ 所有测试用例通过
7. ✅ 代码符合项目规范

## 七、后续优化建议

1. 添加数据导出功能
2. 支持自定义时间范围分析
3. 添加趋势对比功能
4. 支持多数据库对比分析
