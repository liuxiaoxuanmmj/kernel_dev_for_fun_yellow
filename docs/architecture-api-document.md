# 系统架构接口文档

## 1. 架构概述

### 1.1 系统组件

| 组件 | 描述 | 技术栈 |
|------|------|--------|
| 前端 | 用户界面，任务下发、设备管理 | React + Ant Design |
| 后端 | API服务，数据库操作，消息转发 | NestJS + Prisma |
| Master | 设备管理 + 任务调度（外部服务） | Python |
| Worker | 任务执行（外部服务） | Python |
| Client | 设备转发代理（外部服务） | Python |
| Kafka | 消息队列 | Kafka |
| Redis | 设备状态缓存 | Redis |
| PostgreSQL | 持久化存储 | PostgreSQL |
| Supertest | 底层功能测试平台（外部服务） | - |

### 1.2 通信协议

| 通信路径 | 协议 | 用途 |
|----------|------|------|
| 前端 ↔ 后端 | HTTP REST | API调用 |
| 后端 ↔ Master | HTTP REST | 任务提交、设备池查询 |
| Master → Worker | Kafka (Topic: master-worker) | 任务下发 |
| Worker → Master | Kafka (Topic: worker-master) | 状态更新 |
| Worker ↔ Client | WebSocket | 设备操作 |
| Master → Supertest | HTTP REST | CIDA任务提交 |

---

## 2. 前端 → 后端 API

### 2.1 任务相关接口

#### 2.1.1 提交任务

**接口**: `POST /dispatcher/run/task`

**请求体**:
```json
{
  "device_id": "device_001",
  "device_sn": "ABC123...",
  "device_ip": "10.x.x.x",
  "test_cases": ["suite/case1", "suite/case2"],
  "test_type": "CIDA|CONSIST|LONG_RUN|...",
  "is_remote": true,
  "device_type": "local|remote",
  "flash_options": {
    "enable_flash": true,
    "image_url": "http://..."
  },
  "run_duration": 3600
}
```

**device_type 说明**:
| 值 | 说明 | 执行位置 |
|------|------|----------|
| `local` | 本地设备任务，在部署了Client的设备上执行 | Client所在设备 |
| `remote` | 远程设备任务，在Worker部署的位置执行 | Worker所在服务器 |

**响应** (立即返回):
```json
{
  "success": true,
  "task_id": 123456,
  "message": "任务已创建，正在后台执行"
}
```

#### 2.1.2 获取任务状态

**接口**: `GET /dispatcher/tasks/:task_id/status`

**响应**:
```json
{
  "status": "CREATED|PENDING|RUNNING|COMPLETED|FAILED|CANCELLED"
}
```

#### 2.1.3 获取任务详情

**接口**: `GET /dispatcher/tasks/:task_id`

**响应**:
```json
{
  "id": 123456,
  "taskId": "task_123456",
  "status": "RUNNING",
  "testType": "CIDA",
  "testCases": ["suite/case1"],
  "isLocal": false,
  "progress": 50,
  "currentTest": "suite/case1",
  "supertestTaskId": "st_001",
  "logLink": "http://...",
  "createdAt": "2024-01-01T00:00:00Z"
}
```

#### 2.1.4 获取任务列表

**接口**: `GET /dispatcher/tasks`

**查询参数**:
- `skip`: 分页偏移
- `take`: 每页数量
- `status`: 状态过滤

#### 2.1.5 取消任务

**接口**: `POST /dispatcher/tasks/:task_id/cancel`

#### 2.1.6 暂停/继续任务

**接口**: 
- `POST /dispatcher/tasks/:task_id/pause`
- `POST /dispatcher/tasks/:task_id/resume`

### 2.2 设备池相关接口

#### 2.2.1 获取设备池统计

**接口**: `GET /dispatcher/device-pool`

**响应**:
```json
{
  "device_pools": [
    {
      "device_model": "Mate60",
      "total_count": 10,
      "available_count": 5,
      "busy_count": 3,
      "offline_count": 2,
      "error_count": 0
    }
  ],
  "total_devices": 10,
  "total_available": 5
}
```

#### 2.2.2 获取指定型号设备详情

**接口**: `GET /dispatcher/device-pool/:model`

**响应**:
```json
{
  "success": true,
  "data": {
    "device_model": "Mate60",
    "total_count": 10,
    "available_count": 5,
    "busy_count": 3,
    "offline_count": 2,
    "error_count": 0,
    "devices": [
      {
        "device_id": "device_001",
        "device_sn": "ABC123",
        "device_model": "Mate60",
        "ip_address": "10.x.x.x",
        "status": "online",
        "forwarder_id": "forwarder_001"
      }
    ]
  }
}
```

#### 2.2.3 获取指定型号设备列表（分页）

**接口**: `GET /dispatcher/device-pool/:model/devices`

**查询参数**:
- `status`: 状态过滤
- `skip`: 分页偏移
- `take`: 每页数量

### 2.3 本地设备接口

#### 2.3.1 检测本地HDC设备

**接口**: `POST /dispatcher/devices/local`

**响应**:
```json
{
  "success": true,
  "message": "本地HDC设备检测完成",
  "devices": [
    {
      "device_id": "device_xxx",
      "device_name": "ABC123",
      "device_sn": "ABC123",
      "ip_address": "127.0.0.1",
      "status": "online",
      "device_model": "Mate60"
    }
  ]
}
```

### 2.4 测试用例接口

#### 2.4.1 获取测试用例前缀列表

**接口**: `GET /dispatcher/prefixes-list`

**查询参数**:
- `filter`: 测试类型过滤 (CIDA, CONSIST, ...)

#### 2.4.2 获取测试用例列表

**接口**: `GET /dispatcher/testcases`

**查询参数**:
- `skip`: 分页偏移
- `take`: 每页数量
- `testType`: 测试类型

#### 2.4.3 获取套件列表

**接口**: `GET /dispatcher/testcases/suites?prefix=xxx`

#### 2.4.4 获取用例列表

**接口**: `GET /dispatcher/testcases/cases?suite=xxx`

#### 2.4.5 批量获取用例ID

**接口**: `POST /dispatcher/testcases/batch-ids`

**请求体**:
```json
{
  "scopes": [
    { "type": "prefix", "prefix": "xxx" },
    { "type": "suite", "prefix": "xxx", "suite": "yyy" },
    { "type": "case", "caseId": "zzz" }
  ]
}
```

#### 2.4.6 同步CIDA用例

**接口**: `POST /dispatcher/cida/sync`

### 2.5 Forwarder接口（远程设备代理）

#### 2.5.1 注册Forwarder

**接口**: `POST /dispatcher/forwarder/register`

**请求体**:
```json
{
  "forwarder_id": "forwarder_001",
  "ip": "10.x.x.x",
  "port": 8080,
  "devices": [...]
}
```

#### 2.5.2 Forwarder心跳

**接口**: `POST /dispatcher/forwarder/heartbeat`

#### 2.5.3 刷新设备列表

**接口**: `PUT /dispatcher/forwarder/:forwarder_id/devices`

#### 2.5.4 获取在线Forwarder列表

**接口**: `GET /dispatcher/forwarder`

### 2.6 回调接口

#### 2.6.1 任务结果回调（扩展版）

**接口**: `POST /dispatcher/callback/result`

**请求体**:
```json
{
  "taskId": "task_123456",
  "status": "COMPLETED",
  "progress": 100,
  "message": "任务执行完成",
  
  "deviceInfo": {
    "deviceId": "hdc:ABC123456789",
    "deviceSn": "ABC123456789",
    "deviceModel": "Mate60",
    "status": "NORMAL",
    "batteryLevel": 85,
    "ohosVersion": "OpenHarmony-5.1.0.51",
    "internalVersion": "xxx",
    "executor": "10.30.221.182"
  },
  
  "testServices": {
    "CIDA": [
      { "name": "test_service_1", "status": "FINISHED", "duration": 300 },
      { "name": "test_service_2", "status": "ERROR", "error": "超时" }
    ]
  },
  
  "logLinks": {
    "main": "http://10.30.221.182/robot/task_001/main.log",
    "error": "http://10.30.221.182/robot/task_001/error.log",
    "device": "http://10.30.221.182/robot/task_001/device.log"
  },
  
  "reportLinks": {
    "html": "http://10.30.221.182/robot/task_001/report.html",
    "junit": "http://10.30.221.182/robot/task_001/junit.xml"
  },
  
  "result": {
    "passed": 10,
    "failed": 2,
    "skipped": 1,
    "total": 13,
    "duration": 3600,
    "testCaseResults": [
      {
        "testcaseId": 1001,
        "testsuite": "suite/function",
        "testcase": "test_case_001",
        "result": "PASS",
        "startTime": "2024-01-01T10:00:00Z",
        "testTime": 120,
        "log": "http://...",
        "message": "",
        "conclusion": "",
        "issueType": "",
        "dts": ""
      }
    ]
  },
  
  "performanceResults": [
    {
      "testcaseId": 2001,
      "testcase": "performance_test_001",
      "result": "PASS",
      "value": 95.5,
      "unit": "fps",
      "dts": ""
    }
  ],
  
  "supertestTaskId": "st_001",
  "completedAt": "2024-01-01T11:00:00Z"
}
```

**响应**:
```json
{
  "success": true,
  "message": "回调处理成功",
  "data": {
    "taskId": 123456,
    "status": "COMPLETED",
    "deviceUpdated": true,
    "resultsCreated": 13,
    "performanceResultsCreated": 1
  }
}
```

#### 2.6.2 设备状态回调

**接口**: `POST /dispatcher/callback/device`

**请求体**:
```json
{
  "deviceSn": "ABC123456789",
  "deviceModel": "Mate60",
  "status": "BUSY",
  "taskId": "task_123456",
  "batteryLevel": 80,
  "ohosVersion": "OpenHarmony-5.1.0.51",
  "internalVersion": "xxx",
  "executor": "10.30.221.182",
  "message": "设备正在执行任务"
}
```

**响应**:
```json
{
  "success": true,
  "message": "设备状态更新成功",
  "data": {
    "deviceSn": "ABC123456789",
    "status": "BUSY",
    "taskId": "task_123456"
  }
}
```

#### 2.6.3 任务进度回调

**接口**: `POST /dispatcher/callback/progress`

**请求体**:
```json
{
  "taskId": "task_123456",
  "progress": 50,
  "currentTest": {
    "suite": "suite/function",
    "case": "test_case_005",
    "status": "RUNNING"
  },
  "message": "正在执行测试用例 test_case_005",
  "testServices": {
    "CIDA": [
      { "name": "test_service_1", "status": "FINISHED", "progress": 100 },
      { "name": "test_service_2", "status": "EXECUTING", "progress": 50 }
    ]
  }
}
```

**响应**:
```json
{
  "success": true,
  "message": "进度更新成功"
}
```

---

## 3. 后端 → Master API

### 3.1 任务提交

**接口**: `POST /master/task/submit`

**请求体**:
```json
{
  "task_id": "task_123456",
  "callback_url": "http://backend/dispatcher/callback/result",
  "device_selection": {
    "mode": "specific|pool",
    "device_ids": [1, 2, 3],
    "device_model": "Mate60"
  },
  "test_type": "CIDA|CONSIST|...",
  "test_cases": ["suite/case1"],
  "flash_options": {
    "enable": true,
    "image_url": "http://..."
  },
  "run_duration": 3600,
  "is_remote": true,
  "device_type": "local|remote",
  "device_ip": "10.x.x.x"
}
```

**重要说明**:
- `is_remote` 字段用于标识设备类型，必须明确传递
- `true`: 远程设备，Master将任务调度到远程Worker执行
- `false`: 本地设备，Master将任务调度到Client所在设备执行
- `device_type` 字段明确标识任务执行类型
- `local`: 本地任务，在部署了Client的设备上执行
- `remote`: 远程任务，在Worker部署的位置执行
- `device_ip` 字段用于本地设备，由于本地设备不再由Client注册到设备池，Master需要通过IP地址直接访问本地设备

### 3.2 设备池查询

**接口**: `GET /master/device-pool`

### 3.3 设备状态更新通知

**接口**: `POST /master/device/status`

**请求体**:
```json
{
  "device_sn": "ABC123",
  "status": "BUSY|NORMAL",
  "task_id": "task_xxx"
}
```

---

## 4. Kafka消息格式

### 4.1 Topic: master-worker (Master → Worker 任务下发)

```json
{
  "action": "task_submit",
  "task_id": "task_123456",
  "test_type": "CIDA|CONSIST|...",
  "test_cases": ["suite/case1", ...],
  "devices": [
    {
      "sn": "ABC123",
      "device_model": "Mate60",
      "client_id": "client_001"
    }
  ],
  "flash_options": {...},
  "run_duration": 3600,
  "device_type": "local|remote"
}
```

### 4.2 Topic: worker-master (Worker → Master 状态更新)

```json
{
  "action": "status_update",
  "task_id": "task_123456",
  "status": "RUNNING|COMPLETED|FAILED",
  "progress": 50,
  "device_sn": "ABC123",
  "result": {
    "testcase": "suite/case1",
    "result": "PASS|FAIL",
    "log": "..."
  }
}
```

---

## 5. WebSocket消息格式

### 5.1 Worker → Client (设备操作)

```json
{
  "action": "execute|flash|status",
  "device_sn": "ABC123",
  "command": "hdc shell ...",
  "timeout": 30000
}
```

### 5.2 Client → Worker (设备响应)

```json
{
  "action": "response",
  "device_sn": "ABC123",
  "result": "success|fail",
  "output": "命令输出..."
}
```

---

## 6. CIDA任务特殊流程

### 6.1 Master → Supertest

**接口**: `POST /supertest/task/submit`

**请求体**:
```json
{
  "device_sn": "ABC123",
  "test_cases": ["suite/case1"],
  "test_type": "CIDA"
}
```

**响应**:
```json
{
  "supertest_task_id": "st_001"
}
```

### 6.2 设备选择逻辑

**指定设备模式**:
- 前端传入device_id
- Master检查该设备是否空闲
- 空闲：使用该设备
- 忙碌：返回错误，提示选择其他设备

**设备池模式**:
- 前端未指定device_id
- 从设备池中筛选：
  - device_model匹配
  - status=NORMAL（空闲）
- 随机选择一个设备
- 更新设备状态为BUSY

### 6.3 Redis设备状态更新

**设备占用时**:
```
device:{sn}.status = "BUSY"
device:{sn}.task_id = "task_xxx"
```

**设备释放时（任务完成）**:
```
device:{sn}.status = "NORMAL"
device:{sn}.task_id = null
```

**设备池统计更新**:
```
device:pool:{model}.available_count - 1
device:pool:{model}.busy_count + 1
```

---

## 7. 数据库表结构

### 7.1 TaskStatus

| 字段 | 类型 | 描述 |
|------|------|------|
| id | BigInt | 主键 |
| taskId | String | 任务ID |
| status | Enum | 状态：CREATED, PENDING, RUNNING, COMPLETED, FAILED, CANCELLED |
| testType | Enum | 测试类型 |
| testCases | String[] | 测试用例列表 |
| deviceIdArray | BigInt[] | 关联设备ID列表 |
| supertestTaskId | String? | Supertest任务ID（CIDA类型） |
| logLink | String? | 日志链接 |
| progress | Json? | 进度信息 |
| isLocal | Boolean | 是否本地设备 |
| forwarder | String? | Forwarder ID |
| createdAt | DateTime | 创建时间 |
| submittedAt | DateTime? | 提交时间 |
| completedAt | DateTime? | 完成时间 |

### 7.2 Device

| 字段 | 类型 | 描述 |
|------|------|------|
| id | BigInt | 主键 |
| sn | String | 设备SN（唯一） |
| executor | String | 执行器IP |
| status | Enum | 状态：NORMAL, BUSY, OFFLINE, ERROR |
| deviceModel | String | 设备型号 |
| deviceName | String | 设备名称 |
| batteryLevel | Int | 电量 |

### 7.3 TestCase

| 字段 | 类型 | 描述 |
|------|------|------|
| id | BigInt | 主键 |
| name | String | 用例名称 |
| suiteName | String | 套件名称 |
| prefix | String? | 前缀 |
| testType | Enum | 测试类型 |
| command | String? | 执行命令 |
| description | String? | 描述 |

---

## 8. 环境变量配置

| 变量名 | 描述 | 示例 |
|--------|------|------|
| DEVICE_SERVICE_URL | 设备服务URL（Master） | http://master:8080 |
| TASK_SERVICE_URL | 任务服务URL（Master） | http://master:8080 |
| SUPERTEST_HOST | Supertest平台主机 | 10.x.x.x |
| SUPERTEST_PORT | Supertest平台端口 | 9999 |
| CIDA_API_BASE_URL | CIDA API基础URL | http://cida:8080 |
| REDIS_HOST | Redis主机 | localhost |
| REDIS_PORT | Redis端口 | 6379 |
| DATABASE_URL | PostgreSQL连接URL | postgresql://... |
