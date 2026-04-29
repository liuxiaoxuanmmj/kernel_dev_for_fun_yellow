# 文件分析删除功能开发计划

## 1. 需求概述

在文件上传页面的历史记录表格中，为管理员用户增加删除按钮：
- 删除数据库对应记录
- 删除归档的源文件
- 只对管理员可见
- API 只有管理员权限能访问

## 2. 技术方案

### 2.1 权限判断方式

根据项目现有实现：
- **后端**: `req.user.role !== 'ADMINISTRATOR'` 判断管理员权限
- **前端**: `currentUser?.role === 'ADMINISTRATOR'` 条件渲染

### 2.2 后端实现

#### 2.2.1 添加删除 API

在 `FileAnalysisController` 中添加删除接口：

```typescript
@Delete(':id')
@ApiOperation({ summary: '删除文件分析记录（仅管理员）' })
@ApiParam({ name: 'id', description: '记录ID' })
async remove(@Param('id', ParseIntPipe) id: number, @Req() req: any) {
  // 权限检查：只有管理员可以删除
  if (req.user?.role !== 'ADMINISTRATOR') {
    throw new ForbiddenException('只有系统管理员可以删除文件分析记录')
  }
  return this.fileAnalysisService.remove(BigInt(id))
}
```

#### 2.2.2 恢复删除服务方法

在 `FileAnalysisService` 中恢复并完善 `remove` 方法：

```typescript
async remove(id: bigint) {
  const record = await this.prisma.fileAnalysis.findUnique({
    where: { id },
  })

  if (!record) {
    throw new NotFoundException('文件分析记录不存在')
  }

  // 删除归档的源文件
  this.uploadService.deleteFile(record.filePath)

  // 删除数据库记录
  await this.prisma.fileAnalysis.delete({
    where: { id },
  })

  return { message: '删除成功' }
}
```

### 2.3 前端实现

#### 2.3.1 添加删除服务方法

在 `file-analysis.service.ts` 中添加删除方法：

```typescript
async delete(id: string): Promise<{ message: string }> {
  const response = await api.delete<{ message: string }>(`/file-analysis/${id}`)
  return response.data
}
```

#### 2.3.2 修改表格操作列

在 `FileAnalysisPage.tsx` 中：
1. 引入 `useAuth` hook
2. 在操作列条件渲染删除按钮
3. 添加删除确认和调用逻辑

```typescript
const { user: currentUser } = useAuth()

// 操作列
{
  title: '操作',
  key: 'action',
  width: '10%',
  align: 'center' as const,
  render: (_: any, record: FileAnalysisRecord) => (
    <Space>
      <Button type="link" icon={<EyeOutlined />} onClick={() => handleViewDetail(record)}>
        查看
      </Button>
      {currentUser?.role === 'ADMINISTRATOR' && (
        <Popconfirm
          title="确定删除此记录吗？"
          description="删除后将同时删除归档的源文件，此操作不可恢复"
          onConfirm={() => handleDelete(record.id)}
        >
          <Button type="link" danger icon={<DeleteOutlined />}>
            删除
          </Button>
        </Popconfirm>
      )}
    </Space>
  ),
}
```

## 3. 开发任务分解

### 阶段一：后端开发

#### 任务 1.1：修改 Controller
- [ ] 导入 `Delete`、`ForbiddenException` 装饰器
- [ ] 添加删除接口 `DELETE /api/file-analysis/:id`
- [ ] 添加管理员权限检查

#### 任务 1.2：修改 Service
- [ ] 恢复 `remove` 方法
- [ ] 确保删除数据库记录前先删除源文件
- [ ] 添加错误处理

### 阶段二：前端开发

#### 任务 2.1：修改服务层
- [ ] 在 `file-analysis.service.ts` 中添加 `delete` 方法

#### 任务 2.2：修改页面组件
- [ ] 引入 `useAuth` hook
- [ ] 引入 `DeleteOutlined` 图标
- [ ] 引入 `Popconfirm`、`Space` 组件
- [ ] 添加 `handleDelete` 处理函数
- [ ] 修改操作列，条件渲染删除按钮

### 阶段三：测试

#### 任务 3.1：更新测试用例
- [ ] 更新 `test-file-analysis.sh` 添加删除测试
- [ ] 测试管理员删除功能
- [ ] 测试非管理员无权限删除

## 4. 文件清单

### 后端修改文件
```
backend/src/file-analysis/
├── file-analysis.controller.ts   # 添加删除接口
└── file-analysis.service.ts     # 恢复 remove 方法
```

### 前端修改文件
```
frontend/src/
├── services/
│   └── file-analysis.service.ts  # 添加 delete 方法
└── pages/FileAnalysis/
    └── FileAnalysisPage.tsx      # 添加删除按钮和逻辑
```

### 测试修改文件
```
tests/
└── test-file-analysis.sh         # 添加删除测试用例
```

## 5. API 设计

### 删除接口

```
DELETE /api/file-analysis/:id
```

**权限**: 仅管理员 (ADMINISTRATOR)

**请求头**:
```
Authorization: Bearer <token>
```

**响应**:
```json
{
  "message": "删除成功"
}
```

**错误响应**:
- `403 Forbidden`: 非管理员无权限
- `404 Not Found`: 记录不存在

## 6. 注意事项

1. **权限一致性**: 确保前后端使用相同的角色判断值 `'ADMINISTRATOR'`
2. **删除顺序**: 先删除源文件，再删除数据库记录
3. **错误处理**: 文件删除失败时仍需删除数据库记录
4. **用户确认**: 前端删除前需要二次确认
5. **日志记录**: 记录删除操作日志

## 7. 验收标准

- [ ] 管理员用户可以看到删除按钮
- [ ] 非管理员用户看不到删除按钮
- [ ] 管理员可以成功删除记录和源文件
- [ ] 非管理员调用删除 API 返回 403 错误
- [ ] 删除前有二次确认提示
- [ ] 所有测试用例通过
