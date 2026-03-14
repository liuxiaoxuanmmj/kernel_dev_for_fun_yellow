# 自定义测试用例 API 文档

## 概述

本文档描述了数据一致性压测自定义测试用例相关的后端API接口，供Django后端开发参考。

## 基础信息

- **基础路径**: `/api/dispatcher/testcases/`
- **认证方式**: Bearer Token (JWT)
- **内容类型**: `application/json`

---

## 接口列表

### 1. 获取自定义测试用例列表

获取指定测试类型的自定义测试用例列表。

**请求**

```http
GET /api/dispatcher/testcases/
```

**查询参数**

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| test_type | string | 否 | 测试类型，如 `hulk`。不传则返回所有类型 |

**请求示例**

```http
GET /api/dispatcher/testcases/?test_type=hulk
Authorization: Bearer <token>
```

**响应**

```json
{
  "test_cases": [
    {
      "id": 1,
      "name": "文件系统一致性压测",
      "suite_name": "filesystem",
      "test_type": "hulk",
      "command": "python test_filesystem.py",
      "description": "测试文件系统在高并发读写场景下的数据一致性",
      "created_by": "user001",
      "created_at": "2024-01-15T10:30:00Z"
    },
    {
      "id": 2,
      "name": "数据库一致性压测",
      "suite_name": "database",
      "test_type": "hulk",
      "command": "python test_database.py",
      "description": "测试数据库事务一致性",
      "created_by": "user002",
      "created_at": "2024-01-16T14:20:00Z"
    }
  ],
  "total": 2
}
```

**响应字段说明**

| 字段名 | 类型 | 说明 |
|--------|------|------|
| test_cases | array | 自定义测试用例列表 |
| test_cases[].id | integer | 用例唯一标识符 |
| test_cases[].name | string | 用例名称 |
| test_cases[].suite_name | string | 所属套件名称 |
| test_cases[].test_type | string | 测试类型 |
| test_cases[].command | string | 测试命令 |
| test_cases[].description | string | 用例描述（可选） |
| test_cases[].created_by | string | 创建人ID |
| test_cases[].created_at | string | 创建时间（ISO 8601格式） |
| total | integer | 总记录数 |

---

### 2. 创建自定义测试用例

创建一个新的自定义测试用例。

**请求**

```http
POST /api/dispatcher/testcases/
```

**请求体**

```json
{
  "name": "文件系统一致性压测",
  "suite_name": "filesystem",
  "test_type": "hulk",
  "command": "python test_filesystem.py",
  "description": "测试文件系统在高并发读写场景下的数据一致性"
}
```

**请求字段说明**

| 字段名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| name | string | 是 | 用例名称，最大长度100字符 |
| suite_name | string | 是 | 测试套件名称，最大长度50字符 |
| test_type | string | 是 | 测试类型，如 `hulk` |
| command | string | 是 | 执行命令，最大长度500字符 |
| description | string | 否 | 用例描述，最大长度500字符 |

**请求示例**

```http
POST /api/dispatcher/testcases/
Authorization: Bearer <token>
Content-Type: application/json

{
  "name": "文件系统一致性压测",
  "suite_name": "filesystem",
  "test_type": "hulk",
  "command": "python test_filesystem.py",
  "description": "测试文件系统在高并发读写场景下的数据一致性"
}
```

**响应**

```json
{
  "id": 1,
  "name": "文件系统一致性压测",
  "suite_name": "filesystem",
  "test_type": "hulk",
  "command": "python test_filesystem.py",
  "description": "测试文件系统在高并发读写场景下的数据一致性",
  "created_by": "user001",
  "created_at": "2024-01-15T10:30:00Z"
}
```

**错误响应**

| HTTP状态码 | 错误信息 | 说明 |
|------------|----------|------|
| 400 | `{"error": "用例名称不能为空"}` | 缺少必填字段 |
| 400 | `{"error": "测试命令不能为空"}` | 缺少测试命令 |
| 400 | `{"error": "用例名称已存在"}` | 用例名称重复 |
| 401 | `{"error": "未授权"}` | Token无效或过期 |

---

### 3. 删除自定义测试用例

删除指定的自定义测试用例。

**请求**

```http
DELETE /api/dispatcher/testcases/{id}/
```

**路径参数**

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| id | integer | 是 | 用例ID |

**请求示例**

```http
DELETE /api/dispatcher/testcases/1/
Authorization: Bearer <token>
```

**响应**

成功时返回 HTTP 204 No Content，无响应体。

**错误响应**

| HTTP状态码 | 错误信息 | 说明 |
|------------|----------|------|
| 404 | `{"error": "用例不存在"}` | 指定ID的用例不存在 |
| 401 | `{"error": "未授权"}` | Token无效或过期 |
| 403 | `{"error": "无权限删除此用例"}` | 非创建人尝试删除 |

---

## 数据库模型建议

### Django Model 示例

```python
from django.db import models
from django.contrib.auth import get_user_model

User = get_user_model()

class CustomTestCase(models.Model):
    """自定义测试用例模型"""
    
    name = models.CharField(max_length=100, verbose_name='用例名称')
    suite_name = models.CharField(max_length=50, verbose_name='测试套件名称')
    test_type = models.CharField(max_length=50, verbose_name='测试类型')
    command = models.CharField(max_length=500, verbose_name='执行命令')
    description = models.TextField(max_length=500, blank=True, null=True, verbose_name='用例描述')
    created_by = models.ForeignKey(
        User, 
        on_delete=models.CASCADE, 
        related_name='custom_test_cases',
        verbose_name='创建人'
    )
    created_at = models.DateTimeField(auto_now_add=True, verbose_name='创建时间')
    updated_at = models.DateTimeField(auto_now=True, verbose_name='更新时间')

    class Meta:
        db_table = 'custom_test_cases'
        verbose_name = '自定义测试用例'
        verbose_name_plural = '自定义测试用例'
        ordering = ['-created_at']
        unique_together = ['name', 'test_type']

    def __str__(self):
        return f"[{self.test_type}] {self.suite_name}/{self.name}"
```

### 数据库表结构

```sql
CREATE TABLE custom_test_cases (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    suite_name VARCHAR(50) NOT NULL,
    test_type VARCHAR(50) NOT NULL,
    command VARCHAR(500) NOT NULL,
    description TEXT,
    created_by_id VARCHAR(255) NOT NULL REFERENCES users(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT unique_name_test_type UNIQUE (name, test_type)
);

CREATE INDEX idx_custom_test_cases_test_type ON custom_test_cases(test_type);
CREATE INDEX idx_custom_test_cases_created_by ON custom_test_cases(created_by_id);
CREATE INDEX idx_custom_test_cases_created_at ON custom_test_cases(created_at);
```

---

## 前端调用示例

前端服务层代码位于 `frontend/src/services/testCases.service.ts`：

```typescript
// 获取自定义测试用例列表
const response = await testCasesService.getCustomTestCases('hulk')

// 创建自定义测试用例
const newCase = await testCasesService.createCustomTestCase({
  name: '文件系统一致性压测',
  suite_name: 'filesystem',
  test_type: 'hulk',
  command: 'python test_filesystem.py',
  description: '测试描述'
})

// 删除自定义测试用例
await testCasesService.deleteCustomTestCase(1)
```

---

## 注意事项

1. **认证**: 所有接口需要Bearer Token认证
2. **权限**: 删除操作建议限制为创建人本人或管理员
3. **唯一性**: 同一测试类型下用例名称应唯一
4. **日志**: 建议记录创建和删除操作的审计日志
