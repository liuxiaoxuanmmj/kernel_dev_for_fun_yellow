# 空间维度分析 - 文件类型汇总分析功能实现计划

## 需求描述

在空间维度分析中增加按照文件类型的汇总分析功能，分别按两个维度：

1. **file\_category\_enum** - 文件类别维度
2. **file\_extension** - 文件扩展名维度

每个维度都需要：

- 左边：饼状图展示容量占比
- 右边：柱状图展示容量分布

## 实现方案

### 一、后端修改

#### 1. 修改 DTO 定义

**文件**: `backend/src/file-analysis/dto/space-dimension.dto.ts`

新增 DTO 类：

```typescript
export class FileTypeCapacityDto {
  @ApiProperty({ description: '名称' })
  name: string

  @ApiProperty({ description: '文件数量' })
  count: number

  @ApiProperty({ description: '容量（字节）' })
  size: number
}
```

在 `SpaceDimensionDto` 中添加字段：

```typescript
@ApiProperty({ description: '文件类别容量分布', type: [FileTypeCapacityDto] })
categoryCapacity: FileTypeCapacityDto[]

@ApiProperty({ description: '文件扩展名容量分布', type: [FileTypeCapacityDto] })
extensionCapacity: FileTypeCapacityDto[]
```

#### 2. 修改后端服务

**文件**: `backend/src/file-analysis/file-analysis.service.ts`

新增两个方法：

- `getCategoryCapacityDistribution(db)` - 按文件类别(file\_category\_enum)分组统计容量
- `getExtensionCapacityDistribution(db)` - 按文件扩展名(file\_extension)分组统计容量

修改 `getSpaceDimensionAnalysis` 方法：

- 调用新方法获取数据

### 二、前端修改

#### 1. 更新类型定义

**文件**: `frontend/src/services/file-analysis.service.ts`

在 `spaceDimension` 类型中添加：

```typescript
categoryCapacity: { name: string; count: number; size: number }[]
extensionCapacity: { name: string; count: number; size: number }[]
```

#### 2. 修改组件

**文件**: `frontend/src/pages/FileAnalysis/components/SpaceDimensionTab.tsx`

新增内容：

- 新增4个图表引用：categoryPieChart, categoryBarChart, extensionPieChart, extensionBarChart
- 新增文件类别分析行：饼图+柱状图
- 新增文件扩展名分析行：饼图+柱状图

### 三、页面布局调整

现有布局：

```
Row 1: [饼图(容量占比)] [柱状图(文件大小容量分布)]
Row 2: [大文件排行Top20表格]
```

新增布局：

```
Row 1: [饼图(容量占比)] [柱状图(文件大小容量分布)]
Row 2: [饼图(文件类别容量占比)] [柱状图(文件类别容量分布)]      <- 新增
Row 3: [饼图(文件扩展名容量占比)] [柱状图(文件扩展名容量分布)]  <- 新增
Row 4: [大文件排行Top20表格]
```

## 修改文件清单

| 序号 | 文件路径                                                               | 修改内容                                                                     |
| -- | ------------------------------------------------------------------ | ------------------------------------------------------------------------ |
| 1  | `backend/src/file-analysis/dto/space-dimension.dto.ts`             | 新增 FileTypeCapacityDto，添加 categoryCapacity 和 extensionCapacity 字段        |
| 2  | `backend/src/file-analysis/file-analysis.service.ts`               | 新增 getCategoryCapacityDistribution 和 getExtensionCapacityDistribution 方法 |
| 3  | `frontend/src/services/file-analysis.service.ts`                   | 更新 spaceDimension 类型定义                                                   |
| 4  | `frontend/src/pages/FileAnalysis/components/SpaceDimensionTab.tsx` | 新增文件类别和扩展名分析图表                                                           |

## 测试计划

1. 后端单元测试：验证新方法返回数据格式正确
2. 前端功能测试：验证图表渲染正确
3. 集成测试：执行全量测试用例确保无回归

## 预估影响

- 后端：新增两个数据库查询方法，性能影响小
- 前端：新增4个图表，页面高度增加约700px
- API兼容性：向后兼容，新增字段不影响现有功能

