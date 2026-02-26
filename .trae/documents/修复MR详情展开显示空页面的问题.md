## 修复MR详情展开显示空页面的问题

### 问题分析
- 用户点击MR数量按钮时，预期展开行显示MR详情列表
- 但实际显示空页面
- 原因：在 `fetchProjects` 中只获取了MR数量，没有将MR数据存储到 `projectMRs` 状态中
- `expandedRowRender` 依赖 `projectMRs` 状态来渲染MR详情，但该状态为空

### 解决方案
修改 `fetchProjects` 函数：
1. 在获取MR数据时，将完整的MR数据存储到 `projectMRs` 状态中
2. 同时计算MR数量并添加到项目数据中
3. 这样既解决了MR数量显示问题，也解决了MR详情展开问题

### 实施步骤
1. 修改 `fetchProjects` 函数中的循环逻辑
2. 将获取的MR数据存储到 `projectMRs` 状态中
3. 从MR数据中获取数量并添加到项目数据中
4. 测试修复后的功能：点击MR数量按钮，应该能正确展开并显示MR详情列表