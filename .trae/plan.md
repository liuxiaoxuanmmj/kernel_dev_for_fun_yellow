# 空间维度分析 - 文件扩展名全量展示修改计划

## 需求描述
空间维度页面中的文件扩展名分析相关的饼状图和柱状图，当前只展示15种扩展名，需要移除数量限制，改为全量展示。

## 实现方案

### 修改后端服务
**文件**: `backend/src/file-analysis/file-analysis.service.ts`

修改 `getExtensionCapacityDistribution` 方法：
- 移除 SQL 查询中的 `LIMIT 15` 限制
- 保留按容量降序排列

### 修改内容
```sql
-- 修改前
SELECT ... FROM files GROUP BY file_extension ORDER BY size DESC LIMIT 15

-- 修改后
SELECT ... FROM files GROUP BY file_extension ORDER BY size DESC
```

## 修改文件清单

| 序号 | 文件路径 | 修改内容 |
|-----|---------|---------|
| 1 | `backend/src/file-analysis/file-analysis.service.ts` | 移除 `getExtensionCapacityDistribution` 方法中的 `LIMIT 15` |

## 测试计划
1. 重启后端服务
2. 验证文件扩展名分析展示所有扩展名

## 预估影响
- 后端：查询结果可能增大，但对于一般文件系统影响不大
- 前端：图表可能显示更多数据项，饼图图例需要滚动查看
