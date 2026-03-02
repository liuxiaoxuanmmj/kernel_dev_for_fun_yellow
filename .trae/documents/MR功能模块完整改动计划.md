# MR功能模块完整改动计划

## 1. 分支类型改为多选Select

* **修改文件**：`frontend/src/pages/MR.tsx`

* **修改内容**：
  * 将`Checkbox.Group`替换为`Select`组件
  * 设置`mode="multiple"`属性实现多选
  * 保持与现有`BRANCH_TYPE_OPTIONS`的兼容性

## 2. 数据库字段和表单调整

* **修改文件**：
  * `backend/prisma/schema.prisma`（数据库schema）
  * `frontend/src/pages/MR.tsx`（前端表单）

* **修改内容**：
  * 在`MRRecord`模型中添加`impactFactors ImpactFactor[]`字段（多选）
  * 在`MRRecord`模型中添加`securityImpact String?`字段（安全性影响，非必填）
  * 在表单中移除"是否渗透问题"字段
  * 在表单中添加"影响因素"多选Select（使用ImpactFactor枚举）
  * 实现动态显示逻辑：
    * 选择"功耗"时显示"功耗影响"输入框
    * 选择"性能"时显示"性能影响"输入框
    * 选择"安全性"时显示"安全性影响"输入框
  * 功耗影响、性能影响和安全性影响这三个输入框是非必填的
  * 更新表单提交逻辑，处理新字段
  * 更新详情模态框，显示新字段

## 3. 操作列分割线问题修复

* **修改文件**：`frontend/src/pages/MR.tsx`

* **修改内容**：
  * 检查`Space`组件的配置，确保分割线正确显示
  * 可能需要调整`Space`的`size`属性或使用其他布局方式
  * 确保删除按钮与其他按钮之间有一致的分割线

## 4. 表格滚动条问题修复

* **修改文件**：`frontend/src/pages/MR.tsx`

* **修改内容**：
  * 检查`Table`组件的`scroll`配置，确保表头和内容同步滚动
  * 可能需要调整`scroll`的`x`值或添加其他配置
  * 确保表格容器的样式正确，不会影响滚动行为

## 5. 修改MR分支类型校验逻辑

* **修改文件**：`backend/src/mr/mr.service.ts`

* **修改内容**：
  * 移除`create`方法中的分支类型互斥性校验代码
  * 移除`update`方法中的分支类型互斥性校验代码
  * 允许同时选择商业版分支和HIONE分支

## 6. MR管理表格影响因素tooltip功能

* **修改文件**：`frontend/src/pages/MR.tsx`

* **修改内容**：
  * 导入Ant Design的`Tooltip`组件
  * 修改影响因素列的渲染逻辑，为每个影响因素标签添加tooltip
  * 功耗因素显示`powerImpact`内容
  * 性能因素显示`performanceImpact`内容
  * 安全性因素显示`securityImpact`内容
  * 当对应的影响内容不存在时，显示"无详细信息"

## 7. 将影响因素字段改为非必填

* **修改文件**：
  * `frontend/src/pages/MR.tsx`
  * `backend/src/mr/mr.service.ts`

* **修改内容**：
  * 前端：移除影响因素字段的`rules`属性，使其成为非必填字段
  * 后端：更新`create`和`update`方法的参数类型，将`impactFactors`改为可选字段
  * 确保数据库操作能正确处理`impactFactors`为空的情况

## 实施步骤

1. 首先修改数据库schema，添加必要的字段
2. 然后更新前端表单，调整分支类型选择方式和字段结构，实现动态显示逻辑
3. 修复操作列的分割线问题
4. 修复表格滚动条问题
5. 修改MR分支类型校验逻辑，允许同时选择商业版分支和HIONE分支
6. 实现MR管理表格影响因素tooltip功能
7. 将影响因素字段改为非必填
8. 测试所有修改，确保功能正常
