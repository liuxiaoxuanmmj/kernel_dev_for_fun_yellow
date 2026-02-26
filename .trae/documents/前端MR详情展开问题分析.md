## 前端MR详情展开问题分析

### 问题描述
用户点击项目列表中的MR数量按钮时，预期应该展开行显示MR详情列表，但实际显示空白页面。

### 测试结果
1. **后端API测试通过**：测试用例 `api-project-mr-count.sh` 执行成功
   - 成功获取项目列表
   - 成功获取项目的MR列表
   - MR数量验证通过
   - MR详情数据完整性验证通过

2. **前端日志分析**：
   - 前端开发服务器正常运行
   - 没有明显的JavaScript错误

### 问题分析

#### 1. 数据格式不匹配问题

**后端返回的MR数据格式**（从测试用例输出中提取）：
```json
{
  "id": "1",
  "ar_or_dts_Numbers": ["AR000001", "DTS000001"],
  "projectId": "1",
  "description": "MR记录1的描述信息",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/...",
  "mrType": ["HIONE_DEV", "COMMERCIAL"],
  "selfTestResult": "自测通过",
  "problemType": "PENETRATION",
  "impactFactors": ["SECURITY"],
  "createdBy": "A00000001",
  "createdAt": "2026-02-26T09:43:07.451Z",
  "plannedReviewDate": "2024-01-05T12:52:20.340Z",
  "reviewStatus": "PENDING",
  "reviewType": "代码评审"
}
```

**前端期望的MR数据格式**（从类型定义中提取）：
```typescript
export interface MR {
  id: string
  arOrDtsNumbers: string[]  // 驼峰命名
  projectId: string
  project?: Project
  description: string
  mrUrl: string
  mrType: BranchType[]
  selfTestResult: string
  problemType: ProblemType
  impactFactors: ImpactFactor[]
  createdBy: string
  creator?: User
  plannedReviewDate?: string
  reviewType: string
  reviewStatus: ReviewStatus
  createdAt?: string
  updatedAt?: string
}
```

**字段命名差异**：
- 后端：`ar_or_dts_Numbers` → 前端：`arOrDtsNumbers`
- 后端：`mrType` → 前端：`mrType` (相同)
- 后端：`selfTestResult` → 前端：`selfTestResult` (相同)
- 后端：`problemType` → 前端：`problemType` (相同)
- 后端：`impactFactors` → 前端：`impactFactors` (相同)

#### 2. 前端代码逻辑分析

**expandedRowRender函数**（Projects.tsx:284-341）：
```typescript
expandedRowRender: (record: Project) => {
  const mrs = projectMRs[record.id] || []
  
  if (mrs.length === 0) {
    return null  // 如果MR数量为0，返回null，显示空白页面
  }
  
  // 渲染MR详情列表
  return (
    <div>
      <div>关联MR明细 ({mrs.length}条)</div>
      <List
        dataSource={mrs}
        renderItem={(mr) => {
          // 访问mr.arOrDtsNumbers - 但后端返回的是ar_or_dts_Numbers
          return (
            <List.Item>
              <div>
                <Typography.Link href={mr.mrUrl}>{mr.description}</Typography.Link>
                <div>单号: {mr.arOrDtsNumbers.join(', ')}</div>  // 这里会报错
                <div>类型: {mr.mrType.join(', ')}</div>
                <div>状态: {mr.reviewStatus}</div>
              </div>
            </List.Item>
          )
        }}
      />
    </div>
  )
}
```

#### 3. 问题根源

1. **字段命名不一致**：后端返回`ar_or_dts_Numbers`，前端期望`arOrDtsNumbers`
2. **数据访问错误**：当访问`mr.arOrDtsNumbers`时，返回undefined
3. **渲染失败**：由于数据访问失败，导致渲染错误或显示空白页面

### 解决方案

#### 方案1：修改后端API返回字段命名（推荐）
修改后端MR相关的代码，将字段命名改为驼峰命名，与前端类型定义保持一致。

**需要修改的文件**：
- `backend/src/mr/mr.service.ts` - MR服务层
- `backend/src/mr/mr.controller.ts` - MR控制器层

**修改内容**：
- 将`ar_or_dts_Numbers`改为`arOrDtsNumbers`
- 确保所有字段命名与前端类型定义一致

#### 方案2：修改前端类型定义（不推荐）
修改前端MR类型定义，将字段命名改为下划线命名，与后端返回保持一致。

**需要修改的文件**：
- `frontend/src/types/index.ts` - 类型定义文件

**修改内容**：
- 将`arOrDtsNumbers`改为`ar_or_dts_Numbers`
- 更新所有使用该字段的代码

#### 方案3：添加数据转换层（临时方案）
在前端服务层添加数据转换逻辑，将后端返回的数据转换为前端期望的格式。

**需要修改的文件**：
- `frontend/src/services/mr.service.ts` - MR服务层

**修改内容**：
- 添加数据转换函数
- 在获取数据后进行字段映射

### 推荐实施步骤

1. **优先采用方案1**：修改后端API返回字段命名
   - 修改MR服务层，将数据库字段映射为驼峰命名
   - 修改MR控制器层，确保返回数据格式正确
   - 运行测试用例验证修改

2. **验证前端功能**：
   - 启动前端开发服务器
   - 访问项目列表页面
   - 点击MR数量按钮
   - 验证能够正确展开并显示MR详情列表

3. **更新测试用例**：
   - 更新相关测试用例，确保测试数据格式正确
   - 运行全量测试用例

4. **提交代码变更**：
   - 提交后端修改
   - 提交测试用例更新
   - 更新相关文档

### 相关文件

- `backend/src/mr/mr.service.ts` - MR服务层
- `backend/src/mr/mr.controller.ts` - MR控制器层
- `frontend/src/types/index.ts` - 前端类型定义
- `frontend/src/services/mr.service.ts` - 前端MR服务
- `frontend/src/pages/Projects.tsx` - 项目列表页面
- `tests/api/api-project-mr-count.sh` - MR数量和详情测试用例
