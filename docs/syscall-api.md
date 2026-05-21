# Syscall 详情 API 接口文档

> **基础路径**: `/api/syscall-detail`
> **服务端口**: `3000`（后端默认端口）
> **认证方式**: 当前接口无需认证（未配置 `JwtAuthGuard`）
> **数据格式**: `application/json`
> **ID 类型**: 所有 ID 字段均为 `BigInt`，请求时以字符串形式传递

---

## 目录

- [1. 数据模型](#1-数据模型)
  - [1.1 SyscallDetail（系统调用详情）](#11-syscalldetail系统调用详情)
  - [1.2 SyscallSupport（系统调用支持度）](#12-syscallsupport系统调用支持度)
  - [1.3 SyscallCustomField（自定义字段定义）](#13-syscallcustomfield自定义字段定义)
  - [1.4 SyscallCustomFieldValue（自定义字段值）](#14-syscallcustomfieldvalue自定义字段值)
  - [1.5 SupportLevel 枚举](#15-supportlevel-枚举)
- [2. 系统调用详情接口](#2-系统调用详情接口)
  - [2.1 查询所有系统调用详情](#21-查询所有系统调用详情)
  - [2.2 按 ID 查询系统调用详情](#22-按-id-查询系统调用详情)
  - [2.3 按系统调用名查询](#23-按系统调用名查询)
  - [2.4 创建系统调用详情](#24-创建系统调用详情)
  - [2.5 更新系统调用详情](#25-更新系统调用详情)
  - [2.6 删除系统调用详情](#26-删除系统调用详情)
  - [2.7 批量更新系统调用详情](#27-批量更新系统调用详情)
  - [2.8 批量删除系统调用详情](#28-批量删除系统调用详情)
  - [2.9 获取统计数据](#29-获取统计数据)
  - [2.10 Excel 导入](#210-excel-导入)
- [3. 系统调用支持度接口](#3-系统调用支持度接口)
  - [3.1 创建/更新支持度记录](#31-创建更新支持度记录)
  - [3.2 更新支持度记录](#32-更新支持度记录)
  - [3.3 删除支持度记录](#33-删除支持度记录)
  - [3.4 批量更新支持度](#34-批量更新支持度)
  - [3.5 获取所有版本列表](#35-获取所有版本列表)
  - [3.6 获取所有架构列表](#36-获取所有架构列表)
  - [3.7 版本间支持度对比](#37-版本间支持度对比)
- [4. 自定义字段接口](#4-自定义字段接口)
  - [4.1 获取所有自定义字段](#41-获取所有自定义字段)
  - [4.2 创建自定义字段](#42-创建自定义字段)
  - [4.3 更新自定义字段](#43-更新自定义字段)
  - [4.4 删除自定义字段](#44-删除自定义字段)
  - [4.5 Upsert 自定义字段值](#45-upsert-自定义字段值)
  - [4.6 批量 Upsert 自定义字段值](#46-批量-upsert-自定义字段值)
  - [4.7 删除自定义字段值](#47-删除自定义字段值)
- [5. 错误码说明](#5-错误码说明)

---

## 1. 数据模型

### 1.1 SyscallDetail（系统调用详情）

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `id` | BigInt | 自动生成 | 主键，自增 |
| `module` | String | ✅ | 所属模块 |
| `syscallId` | String? | ❌ | 系统调用号 |
| `syscallName` | String | ✅ | 系统调用名称 |
| `parameter` | String | ✅ | 参数 |
| `parameterDesc` | String? | ❌ | 参数说明 |
| `parameterOption` | String? | ❌ | 参数选项 |
| `moduleOwner` | String? | ❌ | 模块负责人 |
| `updatedBy` | String? | ❌ | 最后更新人 |
| `testCases` | String[] | ❌ | 测试用例列表，默认 `[]` |
| `createdAt` | DateTime | 自动生成 | 创建时间 |
| `updatedAt` | DateTime | 自动更新 | 更新时间 |

### 1.2 SyscallSupport（系统调用支持度）

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `id` | BigInt | 自动生成 | 主键，自增 |
| `syscallDetailId` | BigInt | ✅ | 关联的 SyscallDetail ID |
| `version` | String | ✅ | 内核版本 |
| `architecture` | String | ✅ | CPU 架构 |
| `isSupported` | Boolean? | ❌ | 是否支持 |
| `supportLevel` | SupportLevel? | ❌ | 支持程度 |
| `differenceDesc` | String? | ❌ | 差异描述 |
| `remark` | String? | ❌ | 备注 |
| `updatedBy` | String? | ❌ | 最后更新人 |
| `createdAt` | DateTime | 自动生成 | 创建时间 |
| `updatedAt` | DateTime | 自动更新 | 更新时间 |

> **唯一约束**: `(syscallDetailId, version, architecture)` — 同一系统调用在同一版本同一架构下只能有一条支持度记录。

### 1.3 SyscallCustomField（自定义字段定义）

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `id` | BigInt | 自动生成 | 主键，自增 |
| `fieldName` | String | ✅ | 字段标识名，唯一约束，最大100字符 |
| `fieldLabel` | String | ✅ | 字段显示标签，最大100字符 |
| `createdBy` | String? | ❌ | 创建人 |
| `createdAt` | DateTime | 自动生成 | 创建时间 |
| `updatedAt` | DateTime | 自动更新 | 更新时间 |

> **唯一约束**: `fieldName` — 字段标识名全局唯一。

### 1.4 SyscallCustomFieldValue（自定义字段值）

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `id` | BigInt | 自动生成 | 主键，自增 |
| `syscallDetailId` | BigInt | ✅ | 关联的 SyscallDetail ID |
| `fieldId` | BigInt | ✅ | 关联的 SyscallCustomField ID |
| `version` | String | ✅ | 内核版本 |
| `architecture` | String | ✅ | CPU 架构 |
| `value` | String | ❌ | 字段值，默认空字符串 |
| `updatedBy` | String? | ❌ | 最后更新人 |
| `createdAt` | DateTime | 自动生成 | 创建时间 |
| `updatedAt` | DateTime | 自动更新 | 更新时间 |

> **唯一约束**: `(syscallDetailId, fieldId, version, architecture)` — 同一系统调用的同一扩展字段在同一版本同一架构下只能有一条值记录。
>
> **设计说明**: 自定义字段值通过自身携带的 `version` 和 `architecture` 字段与版本、架构直接关联，与 `SyscallSupport` 的设计模式一致。同一扩展字段在不同版本+架构下可以有不同值。

### 1.5 SupportLevel 枚举

| 值 | 说明 |
|----|------|
| `CONSISTENT` | 与 Linux 一致 |
| `DIFFERENT` | 与 Linux 有差异 |
| `UNSUPPORTED` | 不支持 |

---

## 2. 系统调用详情接口

### 2.1 查询所有系统调用详情

获取所有系统调用详情列表，可按版本和架构过滤关联的支持度数据。

**请求**

```
GET /api/syscall-detail
```

**查询参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `version` | String | ❌ | 内核版本，与 `architecture` 同时传入时返回关联的支持度数据 |
| `architecture` | String | ❌ | CPU 架构，与 `version` 同时传入时返回关联的支持度数据 |

**示例**

```bash
# 查询所有系统调用详情（不含支持度数据）
curl http://localhost:3000/api/syscall-detail

# 查询指定版本和架构的系统调用详情（含支持度数据）
curl "http://localhost:3000/api/syscall-detail?version=5.10&architecture=aarch64"
```

**响应示例**

```json
[
  {
    "id": "1",
    "module": "文件系统",
    "syscallId": "2",
    "syscallName": "open",
    "parameter": "pathname",
    "parameterDesc": "文件路径",
    "parameterOption": "字符串指针",
    "moduleOwner": "zhangsan",
    "updatedBy": null,
    "testCases": ["test_open_001", "test_open_002"],
    "createdAt": "2026-01-15T08:00:00.000Z",
    "updatedAt": "2026-01-15T08:00:00.000Z",
    "syscallSupport": [
      {
        "id": "1",
        "syscallDetailId": "1",
        "version": "5.10",
        "architecture": "aarch64",
        "isSupported": true,
        "supportLevel": "CONSISTENT",
        "differenceDesc": null,
        "remark": null,
        "updatedBy": "admin",
        "createdAt": "2026-01-15T08:00:00.000Z",
        "updatedAt": "2026-01-15T08:00:00.000Z"
      }
    ],
    "customFieldValues": [
      {
        "id": "1",
        "syscallDetailId": "1",
        "fieldId": "1",
        "version": "5.10",
        "architecture": "aarch64",
        "value": "Sprint A",
        "updatedBy": "admin",
        "createdAt": "2026-01-15T08:00:00.000Z",
        "updatedAt": "2026-01-15T08:00:00.000Z",
        "field": {
          "id": "1",
          "fieldName": "dev_rhythm",
          "fieldLabel": "开发节奏"
        }
      }
    ]
  }
]
```

> **说明**: 仅当 `version` 和 `architecture` 同时传入时，响应中才包含 `syscallSupport` 和 `customFieldValues` 字段，且 `customFieldValues` 会按版本和架构过滤。结果按 `module` → `syscallName` → `parameter` 升序排列。

---

### 2.2 按 ID 查询系统调用详情

根据 ID 获取单条系统调用详情，始终包含关联的所有支持度记录。

**请求**

```
GET /api/syscall-detail/:id
```

**路径参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `id` | String | ✅ | 系统调用详情 ID |

**示例**

```bash
curl http://localhost:3000/api/syscall-detail/1
```

**响应示例**

```json
{
  "id": "1",
  "module": "文件系统",
  "syscallId": "2",
  "syscallName": "open",
  "parameter": "pathname",
  "parameterDesc": "文件路径",
  "parameterOption": "字符串指针",
  "moduleOwner": "zhangsan",
  "updatedBy": null,
  "testCases": ["test_open_001"],
  "createdAt": "2026-01-15T08:00:00.000Z",
  "updatedAt": "2026-01-15T08:00:00.000Z",
  "syscallSupport": [
    {
      "id": "1",
      "syscallDetailId": "1",
      "version": "5.10",
      "architecture": "aarch64",
      "isSupported": true,
      "supportLevel": "CONSISTENT",
      "differenceDesc": null,
      "remark": null,
      "updatedBy": "admin",
      "createdAt": "2026-01-15T08:00:00.000Z",
      "updatedAt": "2026-01-15T08:00:00.000Z"
    },
    {
      "id": "2",
      "syscallDetailId": "1",
      "version": "5.10",
      "architecture": "x86_64",
      "isSupported": true,
      "supportLevel": "CONSISTENT",
      "differenceDesc": null,
      "remark": null,
      "updatedBy": "admin",
      "createdAt": "2026-01-15T08:00:00.000Z",
      "updatedAt": "2026-01-15T08:00:00.000Z"
    }
  ]
}
```

---

### 2.3 按系统调用名查询

根据系统调用名称查询所有匹配的详情记录。

**请求**

```
GET /api/syscall-detail/by-name/:syscallName
```

**路径参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `syscallName` | String | ✅ | 系统调用名称 |

**示例**

```bash
curl http://localhost:3000/api/syscall-detail/by-name/open
```

**响应示例**

```json
[
  {
    "id": "1",
    "module": "文件系统",
    "syscallId": "2",
    "syscallName": "open",
    "parameter": "pathname",
    "parameterDesc": "文件路径",
    "parameterOption": "字符串指针",
    "moduleOwner": "zhangsan",
    "updatedBy": null,
    "testCases": ["test_open_001"],
    "createdAt": "2026-01-15T08:00:00.000Z",
    "updatedAt": "2026-01-15T08:00:00.000Z"
  },
  {
    "id": "2",
    "module": "文件系统",
    "syscallId": "2",
    "syscallName": "open",
    "parameter": "flags",
    "parameterDesc": "打开标志",
    "parameterOption": "O_RDONLY | O_WRONLY | O_RDWR",
    "moduleOwner": "zhangsan",
    "updatedBy": null,
    "testCases": [],
    "createdAt": "2026-01-15T08:00:00.000Z",
    "updatedAt": "2026-01-15T08:00:00.000Z"
  }
]
```

> **说明**: 同一系统调用名可能有多个参数组合，结果按 `parameter` 升序排列。此接口不返回关联的支持度数据。

---

### 2.4 创建系统调用详情

创建一条新的系统调用详情记录。

**请求**

```
POST /api/syscall-detail
Content-Type: application/json
```

**请求体**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `module` | String | ✅ | 所属模块 |
| `syscallId` | String | ❌ | 系统调用号 |
| `syscallName` | String | ✅ | 系统调用名称 |
| `parameter` | String | ✅ | 参数 |
| `parameterDesc` | String | ❌ | 参数说明 |
| `parameterOption` | String | ❌ | 参数选项 |
| `moduleOwner` | String | ❌ | 模块负责人 |

**示例**

```bash
curl -X POST http://localhost:3000/api/syscall-detail \
  -H "Content-Type: application/json" \
  -d '{
    "module": "文件系统",
    "syscallId": "2",
    "syscallName": "open",
    "parameter": "pathname",
    "parameterDesc": "要打开的文件路径",
    "parameterOption": "字符串指针",
    "moduleOwner": "zhangsan"
  }'
```

**响应示例**

```json
{
  "id": "100",
  "module": "文件系统",
  "syscallId": "2",
  "syscallName": "open",
  "parameter": "pathname",
  "parameterDesc": "要打开的文件路径",
  "parameterOption": "字符串指针",
  "moduleOwner": "zhangsan",
  "updatedBy": null,
  "testCases": [],
  "createdAt": "2026-05-15T08:00:00.000Z",
  "updatedAt": "2026-05-15T08:00:00.000Z"
}
```

---

### 2.5 更新系统调用详情

根据 ID 更新系统调用详情，仅传入的字段会被更新。

**请求**

```
PUT /api/syscall-detail/:id
Content-Type: application/json
```

**路径参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `id` | String | ✅ | 系统调用详情 ID |

**请求体**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `module` | String | ❌ | 所属模块 |
| `syscallId` | String | ❌ | 系统调用号 |
| `syscallName` | String | ❌ | 系统调用名称 |
| `parameter` | String | ❌ | 参数 |
| `parameterDesc` | String | ❌ | 参数说明 |
| `parameterOption` | String | ❌ | 参数选项 |
| `moduleOwner` | String | ❌ | 模块负责人 |
| `testCases` | String[] | ❌ | 测试用例列表 |
| `updatedBy` | String | ❌ | 更新人 |

**示例**

```bash
# 更新模块负责人和测试用例
curl -X PUT http://localhost:3000/api/syscall-detail/100 \
  -H "Content-Type: application/json" \
  -d '{
    "moduleOwner": "lisi",
    "testCases": ["test_open_basic", "test_open_error"],
    "updatedBy": "admin"
  }'
```

**响应示例**

```json
{
  "id": "100",
  "module": "文件系统",
  "syscallId": "2",
  "syscallName": "open",
  "parameter": "pathname",
  "parameterDesc": "要打开的文件路径",
  "parameterOption": "字符串指针",
  "moduleOwner": "lisi",
  "updatedBy": "admin",
  "testCases": ["test_open_basic", "test_open_error"],
  "createdAt": "2026-05-15T08:00:00.000Z",
  "updatedAt": "2026-05-15T09:30:00.000Z"
}
```

---

### 2.6 删除系统调用详情

根据 ID 删除系统调用详情。由于配置了级联删除（`onDelete: Cascade`），关联的支持度记录会一并删除。

**请求**

```
DELETE /api/syscall-detail/:id
```

**路径参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `id` | String | ✅ | 系统调用详情 ID |

**示例**

```bash
curl -X DELETE http://localhost:3000/api/syscall-detail/100
```

**响应示例**

```json
{
  "id": "100",
  "module": "文件系统",
  "syscallId": "2",
  "syscallName": "open",
  "parameter": "pathname",
  "parameterDesc": "要打开的文件路径",
  "parameterOption": "字符串指针",
  "moduleOwner": "lisi",
  "updatedBy": "admin",
  "testCases": ["test_open_basic", "test_open_error"],
  "createdAt": "2026-05-15T08:00:00.000Z",
  "updatedAt": "2026-05-15T09:30:00.000Z"
}
```

---

### 2.7 批量更新系统调用详情

批量更新多条系统调用详情记录的模块、模块负责人等字段。

**请求**

```
POST /api/syscall-detail/batch-update
Content-Type: application/json
```

**请求体**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `syscallDetailIds` | String[] | ✅ | 要更新的详情 ID 列表 |
| `module` | String | ❌ | 统一设置的模块名 |
| `moduleOwner` | String | ❌ | 统一设置的模块负责人 |
| `updatedBy` | String | ❌ | 更新人 |

**示例**

```bash
curl -X POST http://localhost:3000/api/syscall-detail/batch-update \
  -H "Content-Type: application/json" \
  -d '{
    "syscallDetailIds": ["1", "2", "3"],
    "module": "内存管理",
    "moduleOwner": "wangwu",
    "updatedBy": "admin"
  }'
```

**响应示例**

```json
{
  "updatedCount": 3
}
```

---

### 2.8 批量删除系统调用详情

批量删除多条系统调用详情记录，关联的支持度记录会一并删除。

**请求**

```
POST /api/syscall-detail/batch-delete
Content-Type: application/json
```

**请求体**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `syscallDetailIds` | String[] | ✅ | 要删除的详情 ID 列表 |

**示例**

```bash
curl -X POST http://localhost:3000/api/syscall-detail/batch-delete \
  -H "Content-Type: application/json" \
  -d '{
    "syscallDetailIds": ["1", "2", "3"]
  }'
```

**响应示例**

```json
{
  "deletedCount": 3
}
```

---

### 2.9 获取统计数据

获取系统调用的统计信息，包括总数、各支持程度数量、按模块分组统计等。

**请求**

```
GET /api/syscall-detail/statistics
```

**查询参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `version` | String | ❌ | 内核版本，与 `architecture` 同时传入时统计该版本架构下的支持度数据 |
| `architecture` | String | ❌ | CPU 架构，与 `version` 同时传入时统计该版本架构下的支持度数据 |

**示例**

```bash
# 获取全局统计
curl http://localhost:3000/api/syscall-detail/statistics

# 获取指定版本架构的统计
curl "http://localhost:3000/api/syscall-detail/statistics?version=5.10&architecture=aarch64"
```

**响应示例**

```json
{
  "totalCount": 350,
  "consistentCount": 200,
  "differentCount": 80,
  "unsupportedCount": 30,
  "notSupportedCount": 40,
  "moduleStatistics": [
    { "name": "文件系统", "value": 85 },
    { "name": "内存管理", "value": 72 },
    { "name": "网络", "value": 65 },
    { "name": "进程管理", "value": 58 },
    { "name": "设备驱动", "value": 45 },
    { "name": "未分类", "value": 25 }
  ]
}
```

> **字段说明**:
> - `totalCount`: 系统调用详情总条数
> - `consistentCount`: 支持程度为"一致"的记录数
> - `differentCount`: 支持程度为"差异"的记录数
> - `unsupportedCount`: 支持程度为"不支持"的记录数
> - `notSupportedCount`: 无支持度记录的数量（`totalCount` - 有支持度记录的数量）
> - `moduleStatistics`: 按模块分组的统计，`name` 为模块名，`value` 为该模块下的系统调用数量

---

### 2.10 Excel 导入

通过上传 Excel 文件批量导入系统调用详情和支持度数据。导入逻辑为 upsert 模式：如果 `syscallName` + `parameter` + `parameterOption` 组合已存在则更新，否则新建。

**请求**

```
POST /api/syscall-detail/import
Content-Type: multipart/form-data
```

**表单字段**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `file` | File | ✅ | Excel 文件（.xlsx / .xls） |
| `version` | String | ✅ | 内核版本 |
| `architecture` | String | ✅ | CPU 架构 |
| `updatedBy` | String | ❌ | 更新人，默认 `admin` |

**Excel 列名映射（支持中英文）**

| 中文名 | 英文名 | 必填 | 说明 |
|--------|--------|------|------|
| 模块 | module | ✅ | 所属模块 |
| 系统调用 | syscall / syscallName | ✅ | 系统调用名称 |
| 参数 | parameter | ✅ | 参数 |
| 系统调用号 | syscallId / syscall_id | ❌ | 系统调用号 |
| 参数说明 | parameterDesc | ❌ | 参数说明 |
| 参数选项 | parameterOption | ❌ | 参数选项 |
| 模块Owner | moduleOwner / 负责人 | ❌ | 模块负责人 |
| 测试用例 | testCases | ❌ | 测试用例，多个用换行分隔 |
| 是否支持 | isSupported | ❌ | 是/否/yes/no/true/false/1/0 |
| 支持程度 | supportLevel | ❌ | 与linux一致/与linux有差异/不支持 |
| 差异描述 | differenceDesc | ❌ | 差异描述 |
| 备注 | remark | ❌ | 备注 |

> **自定义字段列**: Excel 中还可以包含自定义字段列，列名使用自定义字段的 `fieldLabel`（显示标签）。导入时系统会自动匹配同名的自定义字段定义，并将值与导入时指定的 `version` 和 `architecture` 关联存储。空值的自定义字段列不会创建记录。

**示例**

```bash
curl -X POST http://localhost:3000/api/syscall-detail/import \
  -F "file=@syscall_data.xlsx" \
  -F "version=5.10" \
  -F "architecture=aarch64" \
  -F "updatedBy=admin"
```

**响应示例**

```json
{
  "imported": 150,
  "skipped": 3,
  "updated": 20,
  "skippedRows": [
    {
      "rowNumber": 5,
      "reason": "模块为空；系统调用为空",
      "data": {
        "module": "",
        "syscallName": "",
        "parameter": "flags",
        "syscallId": "",
        "moduleOwner": ""
      }
    }
  ]
}
```

> **字段说明**:
> - `imported`: 成功导入的记录数（含新建和更新）
> - `skipped`: 跳过的记录数（必填字段为空或导入异常）
> - `updated`: 支持度记录更新的数量
> - `skippedRows`: 跳过记录的详细信息

---

## 3. 系统调用支持度接口

### 3.1 创建/更新支持度记录

创建或更新一条支持度记录。如果 `(syscallDetailId, version, architecture)` 组合已存在则更新，否则新建（upsert 语义）。

**请求**

```
POST /api/syscall-detail/support
Content-Type: application/json
```

**请求体**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `syscallDetailId` | String | ✅ | 关联的系统调用详情 ID |
| `version` | String | ✅ | 内核版本 |
| `architecture` | String | ✅ | CPU 架构 |
| `isSupported` | Boolean | ❌ | 是否支持 |
| `supportLevel` | String | ❌ | 支持程度：`CONSISTENT` / `DIFFERENT` / `UNSUPPORTED` |
| `differenceDesc` | String | ❌ | 差异描述 |
| `remark` | String | ❌ | 备注 |
| `updatedBy` | String | ❌ | 更新人 |

**示例**

```bash
# 新增支持度记录
curl -X POST http://localhost:3000/api/syscall-detail/support \
  -H "Content-Type: application/json" \
  -d '{
    "syscallDetailId": "1",
    "version": "5.10",
    "architecture": "aarch64",
    "isSupported": true,
    "supportLevel": "CONSISTENT",
    "differenceDesc": null,
    "remark": "已验证通过",
    "updatedBy": "admin"
  }'
```

**响应示例**

```json
{
  "id": "1",
  "syscallDetailId": "1",
  "version": "5.10",
  "architecture": "aarch64",
  "isSupported": true,
  "supportLevel": "CONSISTENT",
  "differenceDesc": null,
  "remark": "已验证通过",
  "updatedBy": "admin",
  "createdAt": "2026-05-15T08:00:00.000Z",
  "updatedAt": "2026-05-15T08:00:00.000Z"
}
```

---

### 3.2 更新支持度记录

根据联合唯一键 `(syscallDetailId, version, architecture)` 更新已有的支持度记录。记录必须已存在，否则返回 404。

**请求**

```
PUT /api/syscall-detail/support
Content-Type: application/json
```

**请求体**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `syscallDetailId` | String | ✅ | 关联的系统调用详情 ID |
| `version` | String | ✅ | 内核版本 |
| `architecture` | String | ✅ | CPU 架构 |
| `isSupported` | Boolean | ❌ | 是否支持 |
| `supportLevel` | String | ❌ | 支持程度：`CONSISTENT` / `DIFFERENT` / `UNSUPPORTED` |
| `differenceDesc` | String | ❌ | 差异描述 |
| `remark` | String | ❌ | 备注 |
| `updatedBy` | String | ❌ | 更新人 |

**示例**

```bash
# 将支持程度从"一致"改为"有差异"
curl -X PUT http://localhost:3000/api/syscall-detail/support \
  -H "Content-Type: application/json" \
  -d '{
    "syscallDetailId": "1",
    "version": "5.10",
    "architecture": "aarch64",
    "isSupported": true,
    "supportLevel": "DIFFERENT",
    "differenceDesc": "返回值类型不一致：Linux 返回 int，openEuler 返回 long",
    "updatedBy": "zhangsan"
  }'
```

**响应示例**

```json
{
  "id": "1",
  "syscallDetailId": "1",
  "version": "5.10",
  "architecture": "aarch64",
  "isSupported": true,
  "supportLevel": "DIFFERENT",
  "differenceDesc": "返回值类型不一致：Linux 返回 int，openEuler 返回 long",
  "remark": "已验证通过",
  "updatedBy": "zhangsan",
  "createdAt": "2026-05-15T08:00:00.000Z",
  "updatedAt": "2026-05-15T10:00:00.000Z"
}
```

---

### 3.3 删除支持度记录

根据联合唯一键删除支持度记录。

**请求**

```
DELETE /api/syscall-detail/support
Content-Type: application/json
```

**请求体**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `syscallDetailId` | String | ✅ | 关联的系统调用详情 ID |
| `version` | String | ✅ | 内核版本 |
| `architecture` | String | ✅ | CPU 架构 |

**示例**

```bash
curl -X DELETE http://localhost:3000/api/syscall-detail/support \
  -H "Content-Type: application/json" \
  -d '{
    "syscallDetailId": "1",
    "version": "5.10",
    "architecture": "aarch64"
  }'
```

**响应示例**

```json
{
  "id": "1",
  "syscallDetailId": "1",
  "version": "5.10",
  "architecture": "aarch64",
  "isSupported": true,
  "supportLevel": "DIFFERENT",
  "differenceDesc": "返回值类型不一致",
  "remark": "已验证通过",
  "updatedBy": "zhangsan",
  "createdAt": "2026-05-15T08:00:00.000Z",
  "updatedAt": "2026-05-15T10:00:00.000Z"
}
```

---

### 3.4 批量更新支持度

批量更新多条系统调用的支持度记录。对于每条记录，如果该 `(id, version, architecture)` 组合的支持度记录已存在则更新，否则新建。

**请求**

```
POST /api/syscall-detail/support/batch-update
Content-Type: application/json
```

**请求体**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `syscallDetailIds` | String[] | ✅ | 要更新的系统调用详情 ID 列表 |
| `version` | String | ✅ | 内核版本 |
| `architecture` | String | ✅ | CPU 架构 |
| `isSupported` | Boolean | ❌ | 是否支持 |
| `supportLevel` | String | ❌ | 支持程度：`CONSISTENT` / `DIFFERENT` / `UNSUPPORTED` |
| `differenceDesc` | String | ❌ | 差异描述 |
| `remark` | String | ❌ | 备注 |
| `updatedBy` | String | ❌ | 更新人 |

**示例**

```bash
# 批量将多个系统调用在 5.10/aarch64 下的支持程度标记为"一致"
curl -X POST http://localhost:3000/api/syscall-detail/support/batch-update \
  -H "Content-Type: application/json" \
  -d '{
    "syscallDetailIds": ["1", "2", "3", "5", "8"],
    "version": "5.10",
    "architecture": "aarch64",
    "isSupported": true,
    "supportLevel": "CONSISTENT",
    "updatedBy": "admin"
  }'
```

**响应示例**

```json
{
  "results": [
    { "id": "1", "success": true },
    { "id": "2", "success": true },
    { "id": "3", "success": true },
    { "id": "5", "success": true },
    { "id": "8", "success": false, "error": "Record to update not found." }
  ]
}
```

---

### 3.5 获取所有版本列表

获取数据库中所有去重的内核版本列表。

**请求**

```
GET /api/syscall-detail/support/versions
```

**示例**

```bash
curl http://localhost:3000/api/syscall-detail/support/versions
```

**响应示例**

```json
["5.10", "5.15", "6.6"]
```

---

### 3.6 获取所有架构列表

获取数据库中所有去重的 CPU 架构列表。

**请求**

```
GET /api/syscall-detail/support/architectures
```

**示例**

```bash
curl http://localhost:3000/api/syscall-detail/support/architectures
```

**响应示例**

```json
["aarch64", "x86_64"]
```

---

### 3.7 版本间支持度对比

对比两个内核版本在同一架构下的系统调用支持度变化情况。

**请求**

```
GET /api/syscall-detail/support/comparison
```

**查询参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `baseVersion` | String | ✅ | 基准版本 |
| `targetVersion` | String | ✅ | 目标版本 |
| `architecture` | String | ✅ | CPU 架构 |

**示例**

```bash
# 对比 5.10 和 6.6 版本在 aarch64 架构下的支持度变化
curl "http://localhost:3000/api/syscall-detail/support/comparison?baseVersion=5.10&targetVersion=6.6&architecture=aarch64"
```

**响应示例**

```json
{
  "totalCount": 350,
  "baseVersion": "5.10",
  "targetVersion": "6.6",
  "architecture": "aarch64",
  "baseStats": {
    "consistent": 200,
    "different": 80,
    "unsupported": 30
  },
  "targetStats": {
    "consistent": 250,
    "different": 50,
    "unsupported": 20
  },
  "diff": {
    "improved": 45,
    "regressed": 10,
    "same": 295
  },
  "details": [
    {
      "syscallDetailId": "1",
      "baseLevel": "DIFFERENT",
      "targetLevel": "CONSISTENT",
      "change": "improved"
    },
    {
      "syscallDetailId": "2",
      "baseLevel": "CONSISTENT",
      "targetLevel": "UNSUPPORTED",
      "change": "regressed"
    },
    {
      "syscallDetailId": "3",
      "baseLevel": "CONSISTENT",
      "targetLevel": "CONSISTENT",
      "change": "same"
    }
  ]
}
```

> **变化判定规则**（支持程度优先级：`UNSUPPORTED` < `DIFFERENT` < `CONSISTENT`）:
> - **improved**: 目标版本的支持程度高于基准版本
> - **regressed**: 目标版本的支持程度低于基准版本
> - **same**: 两个版本的支持程度相同
> - 若某个版本无支持度记录，则视为 `UNSUPPORTED`

---

## 4. 自定义字段接口

自定义字段采用 EAV（Entity-Attribute-Value）模式，允许用户动态扩展系统调用详情的属性，无需修改数据库结构。

### 4.1 获取所有自定义字段

获取所有自定义字段定义列表。

**请求**

```
GET /api/syscall-detail/custom-fields
```

**示例**

```bash
curl http://localhost:3000/api/syscall-detail/custom-fields
```

**响应示例**

```json
[
  {
    "id": "1",
    "fieldName": "dev_rhythm",
    "fieldLabel": "开发节奏",
    "createdBy": "admin",
    "createdAt": "2026-05-20T08:00:00.000Z",
    "updatedAt": "2026-05-20T08:00:00.000Z"
  },
  {
    "id": "2",
    "fieldName": "priority",
    "fieldLabel": "优先级",
    "createdBy": "admin",
    "createdAt": "2026-05-20T08:00:00.000Z",
    "updatedAt": "2026-05-20T08:00:00.000Z"
  }
]
```

---

### 4.2 创建自定义字段

创建一个新的自定义字段定义。

**请求**

```
POST /api/syscall-detail/custom-fields
Content-Type: application/json
```

**请求体**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `fieldName` | String | ✅ | 字段标识名，全局唯一，最大100字符 |
| `fieldLabel` | String | ✅ | 字段显示标签，最大100字符 |
| `createdBy` | String | ❌ | 创建人 |

**示例**

```bash
curl -X POST http://localhost:3000/api/syscall-detail/custom-fields \
  -H "Content-Type: application/json" \
  -d '{
    "fieldName": "dev_rhythm",
    "fieldLabel": "开发节奏",
    "createdBy": "admin"
  }'
```

**响应示例**

```json
{
  "id": "1",
  "fieldName": "dev_rhythm",
  "fieldLabel": "开发节奏",
  "createdBy": "admin",
  "createdAt": "2026-05-20T08:00:00.000Z",
  "updatedAt": "2026-05-20T08:00:00.000Z"
}
```

> **错误场景**: 如果 `fieldName` 已存在，返回 `409 Conflict`。

---

### 4.3 更新自定义字段

根据 ID 更新自定义字段的显示标签。

**请求**

```
PUT /api/syscall-detail/custom-fields/:id
Content-Type: application/json
```

**路径参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `id` | String | ✅ | 自定义字段 ID |

**请求体**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `fieldLabel` | String | ❌ | 新的显示标签 |

**示例**

```bash
curl -X PUT http://localhost:3000/api/syscall-detail/custom-fields/1 \
  -H "Content-Type: application/json" \
  -d '{
    "fieldLabel": "开发节奏(更新)"
  }'
```

**响应示例**

```json
{
  "id": "1",
  "fieldName": "dev_rhythm",
  "fieldLabel": "开发节奏(更新)",
  "createdBy": "admin",
  "createdAt": "2026-05-20T08:00:00.000Z",
  "updatedAt": "2026-05-20T09:00:00.000Z"
}
```

---

### 4.4 删除自定义字段

根据 ID 删除自定义字段。由于配置了级联删除（`onDelete: Cascade`），关联的自定义字段值会一并删除。

**请求**

```
DELETE /api/syscall-detail/custom-fields/:id
```

**路径参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `id` | String | ✅ | 自定义字段 ID |

**示例**

```bash
curl -X DELETE http://localhost:3000/api/syscall-detail/custom-fields/1
```

**响应示例**

```json
{
  "id": "1",
  "fieldName": "dev_rhythm",
  "fieldLabel": "开发节奏(更新)",
  "createdBy": "admin",
  "createdAt": "2026-05-20T08:00:00.000Z",
  "updatedAt": "2026-05-20T09:00:00.000Z"
}
```

---

### 4.5 Upsert 自定义字段值

创建或更新一条自定义字段值。如果 `(syscallDetailId, fieldId, version, architecture)` 组合已存在则更新，否则新建（upsert 语义）。

**请求**

```
POST /api/syscall-detail/custom-field-values
Content-Type: application/json
```

**请求体**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `syscallDetailId` | String | ✅ | 关联的系统调用详情 ID |
| `fieldId` | String | ✅ | 关联的自定义字段 ID |
| `version` | String | ✅ | 内核版本 |
| `architecture` | String | ✅ | CPU 架构 |
| `value` | String | ✅ | 字段值 |
| `updatedBy` | String | ❌ | 更新人 |

**示例**

```bash
curl -X POST http://localhost:3000/api/syscall-detail/custom-field-values \
  -H "Content-Type: application/json" \
  -d '{
    "syscallDetailId": "1",
    "fieldId": "1",
    "version": "6.6",
    "architecture": "aarch64",
    "value": "Sprint A",
    "updatedBy": "admin"
  }'
```

**响应示例**

```json
{
  "id": "1",
  "syscallDetailId": "1",
  "fieldId": "1",
  "version": "6.6",
  "architecture": "aarch64",
  "value": "Sprint A",
  "updatedBy": "admin",
  "createdAt": "2026-05-20T08:00:00.000Z",
  "updatedAt": "2026-05-20T08:00:00.000Z",
  "field": {
    "id": "1",
    "fieldName": "dev_rhythm",
    "fieldLabel": "开发节奏"
  }
}
```

> **说明**: 同一扩展字段在不同版本+架构下可以有不同值。例如 `6.6/aarch64` 下值为 "Sprint A"，`5.10/aarch64` 下值可以为 "Sprint B"。

---

### 4.6 批量 Upsert 自定义字段值

批量创建或更新多条自定义字段值。

**请求**

```
POST /api/syscall-detail/custom-field-values/batch
Content-Type: application/json
```

**请求体**

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `items` | Array | ✅ | 自定义字段值数组，每项格式同 4.5 |

**示例**

```bash
curl -X POST http://localhost:3000/api/syscall-detail/custom-field-values/batch \
  -H "Content-Type: application/json" \
  -d '{
    "items": [
      {
        "syscallDetailId": "1",
        "fieldId": "1",
        "version": "6.6",
        "architecture": "aarch64",
        "value": "Sprint A",
        "updatedBy": "admin"
      },
      {
        "syscallDetailId": "1",
        "fieldId": "2",
        "version": "6.6",
        "architecture": "aarch64",
        "value": "P1",
        "updatedBy": "admin"
      }
    ]
  }'
```

**响应示例**

```json
[
  {
    "id": "1",
    "syscallDetailId": "1",
    "fieldId": "1",
    "version": "6.6",
    "architecture": "aarch64",
    "value": "Sprint A",
    "updatedBy": "admin",
    "createdAt": "2026-05-20T08:00:00.000Z",
    "updatedAt": "2026-05-20T08:00:00.000Z"
  },
  {
    "id": "2",
    "syscallDetailId": "1",
    "fieldId": "2",
    "version": "6.6",
    "architecture": "aarch64",
    "value": "P1",
    "updatedBy": "admin",
    "createdAt": "2026-05-20T08:00:00.000Z",
    "updatedAt": "2026-05-20T08:00:00.000Z"
  }
]
```

---

### 4.7 删除自定义字段值

根据 ID 删除单条自定义字段值。

**请求**

```
DELETE /api/syscall-detail/custom-field-values/:id
```

**路径参数**

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| `id` | String | ✅ | 自定义字段值 ID |

**示例**

```bash
curl -X DELETE http://localhost:3000/api/syscall-detail/custom-field-values/1
```

**响应示例**

```json
{
  "id": "1",
  "syscallDetailId": "1",
  "fieldId": "1",
  "version": "6.6",
  "architecture": "aarch64",
  "value": "Sprint A",
  "updatedBy": "admin",
  "createdAt": "2026-05-20T08:00:00.000Z",
  "updatedAt": "2026-05-20T08:00:00.000Z"
}
```

---

## 5. 错误码说明

| HTTP 状态码 | 说明 |
|-------------|------|
| `200` | 请求成功 |
| `201` | 创建成功 |
| `400` | 请求参数错误（缺少必填字段等） |
| `404` | 资源不存在（ID 对应的记录未找到） |
| `409` | 唯一约束冲突（支持度记录已存在） |
| `500` | 服务器内部错误 |

**常见错误场景**:

| 场景 | 状态码 | 说明 |
|------|--------|------|
| 创建详情时缺少 `module`/`syscallName`/`parameter` | `400` | 必填字段校验失败 |
| 更新不存在的详情 ID | `404` | `SyscallDetail` 记录未找到 |
| 更新不存在的支持度记录（PUT） | `404` | `(syscallDetailId, version, architecture)` 组合不存在 |
| 创建已存在的支持度记录（POST，非 upsert） | `409` | 唯一约束冲突 |
| Excel 导入时未上传文件 | `200` | 返回 `{ "error": "请上传文件" }` |
