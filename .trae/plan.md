# 图表样式统一和功能修正计划

## 需求描述

1. **柱状图颜色统一为蓝色**：空间维度分析和应用维度分析的柱状图全部改为蓝色
2. **文件扩展名分析增加伸缩条**：空间维度的文件扩展名分析柱状图需要增加伸缩条
3. **文件大小数量分布修正**：数量维度中文件大小数量分布的饼状图和柱状图应该展示数量，而不是空间占用
4. **数量维度扩展名数量分布全量展示**：移除15个扩展名的限制
5. **扩展名相关图表增加伸缩条**：所有扩展名相关的图表横轴较长，都需要增加伸缩条

## 实现方案

### 一、空间维度分析柱状图改为蓝色

**文件**: `frontend/src/pages/FileAnalysis/components/SpaceDimensionTab.tsx`

修改 `createBarChartOption` 方法中的柱状图颜色：
```typescript
// 修改前
itemStyle: {
  color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: '#52c41a' },
    { offset: 1, color: '#95de64' },
  ]),
}

// 修改后
itemStyle: {
  color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: '#1890ff' },
    { offset: 1, color: '#69c0ff' },
  ]),
}
```

### 二、应用维度分析柱状图改为蓝色

**文件**: `frontend/src/pages/FileAnalysis/components/BarChartWithPercentage.tsx`

修改柱状图颜色从多彩改为蓝色：
```typescript
// 修改前
itemStyle: {
  color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: ['#1890ff', '#52c41a', '#faad14', '#f5222d', '#722ed1'][index % 5] },
    { offset: 1, color: ['#69c0ff', '#95de64', '#ffd666', '#ff7875', '#b37feb'][index % 5] },
  ]),
}

// 修改后
itemStyle: {
  color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
    { offset: 0, color: '#1890ff' },
    { offset: 1, color: '#69c0ff' },
  ]),
}
```

### 三、空间维度文件扩展名分析增加伸缩条

**文件**: `frontend/src/pages/FileAnalysis/components/SpaceDimensionTab.tsx`

为文件扩展名分析柱状图添加 `dataZoom` 配置，需要创建专门的配置（不能复用 createBarChartOption）。

### 四、数量维度扩展名数量分布增加伸缩条

**文件**: `frontend/src/pages/FileAnalysis/components/PieWithBarChart.tsx`

为柱状图添加 `dataZoom` 配置：
```typescript
dataZoom: [
  {
    type: 'slider',
    show: true,
    xAxisIndex: [0],
    start: 0,
    end: 100,
    bottom: 5,
    height: 20,
  },
],
```

### 五、文件大小数量分布修正

**文件**: `frontend/src/pages/FileAnalysis/components/SizeCountChart.tsx`

1. **饼状图**：从展示 `size` 改为展示 `count`
   - 数据从 `item.size` 改为 `item.count`
   - 标题从"容量占比"改为"数量占比"
   - tooltip 从"容量"改为"数量"

2. **柱状图**：从展示 `size` 改为展示 `count`
   - 数据从 `item.size` 改为 `item.count`
   - Y轴名称从"磁盘占用"改为"数量"
   - 标题从"磁盘占用分布"改为"数量分布"
   - tooltip 从"磁盘占用"改为"数量"

### 六、数量维度扩展名数量分布全量展示

**文件**: `backend/src/file-analysis/file-analysis.service.ts`

修改 `getExtensionCountDistribution` 方法，移除 `LIMIT 15`：
```sql
-- 修改前
SELECT ... FROM files GROUP BY file_extension ORDER BY count DESC LIMIT 15

-- 修改后
SELECT ... FROM files GROUP BY file_extension ORDER BY count DESC
```

## 修改文件清单

| 序号 | 文件路径 | 修改内容 |
|-----|---------|---------|
| 1 | `frontend/src/pages/FileAnalysis/components/SpaceDimensionTab.tsx` | 柱状图颜色改为蓝色；文件扩展名分析增加伸缩条 |
| 2 | `frontend/src/pages/FileAnalysis/components/BarChartWithPercentage.tsx` | 柱状图颜色改为蓝色 |
| 3 | `frontend/src/pages/FileAnalysis/components/PieWithBarChart.tsx` | 柱状图增加伸缩条 |
| 4 | `frontend/src/pages/FileAnalysis/components/SizeCountChart.tsx` | 饼状图和柱状图从展示容量改为展示数量 |
| 5 | `backend/src/file-analysis/file-analysis.service.ts` | 移除数量维度扩展名数量分布的 LIMIT 15 限制 |

## 测试计划

1. 重启前后端服务
2. 验证空间维度分析柱状图为蓝色
3. 验证应用维度分析柱状图为蓝色
4. 验证空间维度文件扩展名分析柱状图有伸缩条
5. 验证数量维度扩展名数量分布柱状图有伸缩条
6. 验证数量维度文件大小数量分布展示的是数量而非容量
7. 验证数量维度扩展名数量分布展示所有扩展名
