## 优化MR详情列表展示

### 当前状态分析
从浏览器中看到的MR详情已经显示了以下信息：
- ✅ MR描述（description）- 作为链接显示
- ✅ 单号（arOrDtsNumbers）- 显示
- ✅ MR类型（mrType）- 显示
- ✅ MR状态（reviewStatus）- 显示
- ✅ 创建时间（createdAt）- 显示（需要删除）
- ✅ 创建时长（daysAgo）- 显示（需要优化为精确到小数点1位）
- ❌ 创建人（createdBy）- 需要添加（显示创建人姓名(工号)）
- ❌ 分页功能 - 需要添加
- ❌ 按创建时长降序排序 - 需要优化

### 需要优化的内容

1. **删除创建时间显示**
   - 删除：`<div>创建时间: {new Date(mr.createdAt).toLocaleString()}</div>`

2. **优化创建时长计算**
   - 当前使用整数天数：`Math.floor(diffTime / (1000 * 60 * 60 * 24))`
   - 改为精确到小数点1位：`(diffTime / (1000 * 60 * 60 * 24)).toFixed(1)`
   - 显示：`创建时长: X.X天前`

3. **添加创建人信息显示**
   - 从 `mr.creator?.username` 或 `mr.createdBy` 获取创建人信息
   - 显示：`创建人: {username} ({id})`

4. **添加分页功能**
   - 使用 Ant Design 的 `Pagination` 组件
   - 每页显示10条记录
   - 添加分页状态管理（currentPage, pageSize）

5. **优化排序逻辑**
   - 展示时按照创建时间进行降序排序（最新的在前）
   - 当前在 fetchProjects 中按创建时间排序，但需要在展开时也排序

### 实施步骤

1. 修改 expandedRowRender 函数
   - 删除创建时间显示代码
   - 优化创建时长计算，精确到小数点1位
   - 添加创建人信息显示（姓名(工号)）
   - 添加分页状态和逻辑
   - 添加排序逻辑，按创建时间降序

2. 使用 Ant Design 组件
   - 添加 Pagination 组件
   - 配置分页参数（pageSize: 10, showSizeChanger: true）
   - 实现分页切换功能

3. 测试验证
   - 启动前端服务
   - 浏览器测试MR详情展示
   - 验证所有字段正确显示
   - 验证分页功能正常工作
   - 验证排序功能正常工作

4. 提交代码变更
   - 提交优化后的代码
   - 更新相关文档