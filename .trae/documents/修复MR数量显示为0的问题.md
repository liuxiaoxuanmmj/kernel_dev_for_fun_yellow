## 修复MR数量显示为0的问题

### 问题分析
MR数量列显示为0的原因：
1. `mrCount` 是从 `projectMRs[record.id]?.length` 获取的
2. 但是 `projectMRs` 只在用户点击MR数量按钮时才会填充数据
3. 在初始加载时，`projectMRs` 是空的，所以所有项目的MR数量都显示为0

### 解决方案
1. 在 `fetchProjects` 函数中，获取项目列表后，为每个项目获取MR数量
2. 使用后端API `mrService.getMRsByProject(projectId)` 获取每个项目的MR数量
3. 将MR数量存储在项目数据中，避免重复请求

### 实施步骤
1. 修改 `fetchProjects` 函数，在获取项目列表后，为每个项目获取MR数量
2. 更新项目数据结构，添加 `mrCount` 字段
3. 确保MR数量正确显示在表格中
4. 测试修复后的功能是否正常工作