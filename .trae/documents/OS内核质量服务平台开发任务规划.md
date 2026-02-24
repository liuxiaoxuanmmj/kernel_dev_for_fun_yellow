## 📋 任务规划

基于当前项目状态和开发计划，我将按优先级分阶段完成以下任务：

### 阶段1：完善核心业务API（高优先级）

#### 1.1 分支管理模块

* 创建 `src/branches/branches.module.ts`

* 创建 `src/branches/branches.controller.ts`（CRUD + PM Owner管理）

* 创建 `src/branches/branches.service.ts`

* 在 `app.module.ts` 中注册BranchesModule

#### 1.2 MR管理模块

* 创建 `src/mr/mr.module.ts`

* 创建 `src/mr/mr.controller.ts`（CRUD + 状态流转 + 查询过滤）

* 创建 `src/mr/mr.service.ts`

* 在 `app.module.ts` 中注册MRModule

#### 1.3 评审管理模块

* 创建 `src/reviews/reviews.module.ts`

* 创建 `src/reviews/reviews.controller.ts`（评审单创建、评审意见提交、状态管理）

* 创建 `src/reviews/reviews.service.ts`

* 在 `app.module.ts` 中注册ReviewsModule

#### 1.4 审批记录模块

* 创建 `src/approvals/approvals.module.ts`

* 创建 `src/approvals/approvals.controller.ts`（审批流程、多级审批）

* 创建 `src/approvals/approvals.service.ts`

* 在 `app.module.ts` 中注册ApprovalsModule

#### 1.5 构建任务模块

* 创建 `src/builds/builds.module.ts`

* 创建 `src/builds/builds.controller.ts`（构建任务管理）

* 创建 `src/builds/builds.service.ts`

* 在 `app.module.ts` 中注册BuildsModule

#### 1.6 测试结果模块

* 创建 `src/tests/tests.module.ts`

* 创建 `src/tests/tests.controller.ts`（测试结果管理）

* 创建 `src/tests/tests.service.ts`

* 在 `app.module.ts` 中注册TestsModule

### 阶段2：测试用例开发（中优先级）

#### 2.1 单元测试

* 为所有Service层编写单元测试

* 为所有Controller层编写单元测试

#### 2.2 集成测试

* 编写API集成测试

* 测试数据库操作

#### 2.3 端到端测试

* 编写完整的业务流程E2E测试

### 阶段3：代码质量与文档（中优先级）

#### 3.1 代码规范

* 运行 `npm run lint` 检查代码规范

* 运行 `npm run format` 格式化代码

#### 3.2 API文档

* 使用Swagger生成API文档

* 添加API接口注释

### 阶段4：Git提交（每个阶段完成后）

#### 4.1 提交规范

* 每完成一个模块，创建一个commit

* Commit message格式：`feat: 添加XXX模块功能`

* 提交后push到远程仓库

### 阶段5：数据库更新（如需要）

#### 5.1 数据库迁移

* 如果schema有变更，运行 `npx prisma migrate dev`

* 更新seed.ts

* 运行 `bash scripts/reset-db.sh`

## 🎯 执行顺序

1. **分支管理模块** → 2. **MR管理模块** → 3. **评审管理模块** → 4. **审批记录模块** → 5. **构建任务模块** → 6. **测试结果模块** → 7. **测试用例** → 8. **代码质量检查** → 9. **Git提交**

## ⚠️ 注意事项

* 所有操作将通过WSL在Ubuntu 22.04环境中执行

* 遵循项目规则：不修改prisma schema（除非必要）

* 每个模块完成后进行测试验证

* 遵循代码规范和最佳实践

