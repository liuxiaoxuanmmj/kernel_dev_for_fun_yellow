# 任务下发模块后端交互数据格式规范

## 1. 概述

本文档描述任务下发模块后端（Dispatcher）与 `supertest` 和 `hdc_forwarder` 两个外部系统的交互接口和数据格式。

### 1.1 系统架构

```
┌─────────────────┐     ┌─────────────────┐     ┌─────────────────┐
│    Frontend     │────▶│   Dispatcher    │────▶│   Supertest     │
│   (前端服务)     │     │   (后端服务)     │     │  (测试平台)      │
└─────────────────┘     └─────────────────┘     └─────────────────┘
                               │
                               │
                               ▼
                        ┌─────────────────┐
                        │  HDC Forwarder  │
                        │  (远程设备代理)  │
                        └─────────────────┘
```

### 1.2 测试类型

| 测试类型 | 说明 | 交互系统 |
|---------|------|---------|
| CIDA | CIDA自动化测试 | Supertest |
| CONSIST | 数据一致性测试 | HDC Forwarder |
| LONG_RUN | 长稳测试 | HDC Forwarder |
| MICRO_PERF | 微基准性能测试 | Supertest |
| SYSTEM_FUNC | 系统功能测试 | Supertest |
| SYSTEM_STABILITY | 系统稳定性测试 | Supertest |
| SYSTEM_PERF | 系统性能测试 | Supertest |
| COMPATIBILITY | 兼容性测试 | Supertest |
| FUZZING | 模糊测试 | Supertest |
| MODULE | 模块测试 | Supertest |

---

## 2. 与 Supertest 交互

### 2.1 API 接口列表

| 接口 | 方法 | URL | 说明 |
|------|------|-----|------|
| 提交任务 | POST | `/api/controller/send` | 提交测试任务到supertest |
| 停止任务 | POST | `/api/controller/stop` | 停止正在运行的任务 |
| 暂停任务 | POST | `/api/controller/pause` | 暂停正在运行的任务 |
| 继续任务 | POST | `/api/controller/resume` | 继续已暂停的任务 |
| 状态查询 | POST | `/api/data/operation` | 查询任务状态 |

### 2.2 提交任务接口

#### 请求 URL
```
POST http://{supertestHost}:{supertestPort}/api/controller/send
```

#### 请求头
```
Content-Type: application/json
```

#### 请求数据格式

```json
{
  "config": {
    "port": 48515,
    "deploy": [
      {
        "localdevice": {
          "sn": "设备SN号",
          "ip": "设备IP地址"
        },
        "update_image": "y"
      }
    ],
    "test": {
      "testlist": {
        "selector": {
          "ulist": [
            "测试用例路径1",
            "测试用例路径2"
          ]
        }
      },
      "coderepo": {
        "branch": "代码分支名"
      }
    },
    "build": [
      {
        "channel": {
          "shared_url": "镜像下载URL"
        }
      }
    ]
  },
  "submitter": ""
}
```

#### 请求字段说明

| 字段路径 | 类型 | 必填 | 说明 |
|---------|------|------|------|
| config | object | 是 | 配置对象 |
| config.port | number | 是 | Supertest端口，本地任务默认48515，远程任务使用forwarder的supertest_port |
| config.deploy | array | 是 | 部署配置数组 |
| config.deploy[].localdevice.sn | string | 是 | 设备序列号 |
| config.deploy[].localdevice.ip | string | 是 | 设备IP地址 |
| config.deploy[].update_image | string | 否 | 是否刷机：y/n |
| config.test | object | 是 | 测试配置 |
| config.test.testlist.selector.ulist | array | 是 | 测试用例列表 |
| config.test.coderepo.branch | string | 否 | 代码分支 |
| config.build | array | 否 | 构建配置（刷机时需要） |
| config.build[].channel.shared_url | string | 否 | 镜像下载URL |
| submitter | string | 否 | 提交者（可为空） |

#### 响应数据格式

```json
{
  "msg": "supertest_task_id"
}
```

#### 响应字段说明

| 字段 | 类型 | 说明 |
|------|------|------|
| msg | string | Supertest任务ID，用于后续查询和日志链接构建 |

### 2.3 停止任务接口

#### 请求 URL
```
POST http://{supertestHost}:{supertestPort}/api/controller/stop
```

#### 请求数据格式

```json
{
  "taskId": "任务ID"
}
```

#### 响应数据格式

```json
{
  "success": true,
  "message": "Task stopped"
}
```

### 2.4 暂停任务接口

#### 请求 URL
```
POST http://{supertestHost}:{supertestPort}/api/controller/pause
```

#### 请求数据格式

```json
{
  "taskId": "任务ID"
}
```

### 2.5 继续任务接口

#### 请求 URL
```
POST http://{supertestHost}:{supertestPort}/api/controller/resume
```

#### 请求数据格式

```json
{
  "taskId": "任务ID"
}
```

### 2.6 状态查询接口

#### 请求 URL
```
POST http://{supertestHost}:{supertestPort}/api/data/operation
```

#### 请求数据格式

```json
{
  "method": "search",
  "target": ["status"],
  "table": ["job"],
  "condition": ["config=supertest_task_id"]
}
```

#### 响应数据格式

```json
{
  "msg": [
    {
      "status": "Running"
    }
  ]
}
```

#### 状态映射

| Supertest状态 | Dispatcher状态 |
|--------------|----------------|
| Running | RUNNING |
| Abort | FAILED |
| Finished | COMPLETED |

### 2.7 日志访问

#### 日志URL格式
```
http://{logHost}/robot/{supertestTaskId}/0/log
```

#### 参数说明

| 参数 | 说明 |
|------|------|
| logHost | 本地任务使用环境变量SUPERTEST_LOG_HOST，远程任务使用设备IP |
| supertestTaskId | Supertest返回的任务ID |

---

## 3. 与 HDC Forwarder 交互

### 3.1 API 接口列表

| 接口 | 方法 | URL | 说明 |
|------|------|-----|------|
| 刷机接口 | POST | `/api/v1/flash` | 执行设备刷机操作 |
| 压测任务 | POST | `/api/v1/stress/run` | 提交压测/一致性测试任务 |

### 3.2 刷机接口

#### 请求 URL
```
POST http://{forwarderHost}:{forwarderPort}/api/v1/flash
```

#### 请求头
```
Content-Type: application/json
```

#### 请求数据格式

```json
{
  "device_sn": "设备序列号",
  "device_ip": "设备IP地址",
  "image_url": "镜像下载URL",
  "task_id": "任务ID"
}
```

#### 请求字段说明

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| device_sn | string | 是 | 设备序列号 |
| device_ip | string | 是 | 设备IP地址 |
| image_url | string | 是 | 镜像下载URL |
| task_id | string | 是 | 任务ID，用于追踪 |

#### 响应数据格式

```json
{
  "success": true,
  "message": "Flash completed successfully"
}
```

#### 响应字段说明

| 字段 | 类型 | 说明 |
|------|------|------|
| success | boolean | 是否成功 |
| message | string | 结果消息 |

### 3.3 压测任务接口（CONSIST测试）

#### 请求 URL
```
POST http://{deviceIp}:8080/api/v1/stress/run
```

#### 请求头
```
Content-Type: application/json
```

#### 请求数据格式

```json
{
  "task_id": "任务ID",
  "device_sn": "设备序列号",
  "device_ip": "设备IP地址",
  "commands": [
    "cd /data/device_test/测试用例路径 && git pull && python main.py 设备SN"
  ],
  "command_args": {
    "run_duration": 3600
  }
}
```

#### 请求字段说明

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| task_id | string | 是 | 任务ID |
| device_sn | string | 是 | 设备序列号 |
| device_ip | string | 是 | 设备IP地址 |
| commands | array | 是 | 要执行的命令列表 |
| command_args | object | 否 | 命令参数 |
| command_args.run_duration | number | 否 | 运行时长（秒） |

#### 响应数据格式

```json
{
  "success": true,
  "message": "Task submitted successfully",
  "task_id": "任务ID"
}
```

### 3.4 日志访问

#### 日志URL格式
```
http://{deviceIp}:8080/logs/{taskId}.log
```

---

## 4. Forwarder 注册与心跳

### 4.1 Forwarder 注册

#### 请求 URL
```
POST /dispatcher/forwarder/register
```

#### 请求数据格式

```json
{
  "forwarder_id": "forwarder_唯一标识",
  "name": "Forwarder名称",
  "host": "Forwarder主机地址",
  "port": 8080,
  "supertest_port": 48515,
  "callback_url": "回调URL",
  "devices": [
    {
      "device_id": "device_唯一标识",
      "device_name": "设备名称",
      "device_sn": "设备序列号",
      "ip_address": "设备IP地址",
      "status": "online",
      "device_model": "设备型号",
      "device_version": "设备版本",
      "capabilities": ["能力1", "能力2"]
    }
  ]
}
```

#### 响应数据格式

```json
{
  "forwarder_id": "forwarder_唯一标识",
  "name": "Forwarder名称",
  "host": "Forwarder主机地址",
  "port": 8080,
  "supertest_port": 48515,
  "callback_url": "回调URL",
  "status": "online",
  "registered_at": "2024-01-01T00:00:00.000Z",
  "last_heartbeat": "2024-01-01T00:00:00.000Z"
}
```

### 4.2 Forwarder 心跳

#### 请求 URL
```
POST /dispatcher/forwarder/heartbeat
```

#### 请求数据格式

```json
{
  "forwarderId": "forwarder_唯一标识"
}
```

或

```json
{
  "forwarder_id": "forwarder_唯一标识"
}
```

---

## 5. 任务提交接口

### 5.1 运行任务

#### 请求 URL
```
POST /dispatcher/run/task
```

#### 请求数据格式（支持camelCase和snake_case）

```json
{
  "deviceId": "设备ID",
  "deviceSn": "设备序列号",
  "deviceIp": "设备IP地址",
  "testCases": ["测试用例1", "测试用例2"],
  "testType": "CIDA",
  "isRemote": false,
  "flashOptions": {
    "enableFlash": true,
    "imageUrl": "镜像URL",
    "hmTestBranch": "代码分支"
  },
  "runDuration": 3600,
  "commandArgs": ["额外参数"]
}
```

或 snake_case 格式：

```json
{
  "device_id": "设备ID",
  "device_sn": "设备序列号",
  "device_ip": "设备IP地址",
  "test_cases": ["测试用例1", "测试用例2"],
  "test_type": "CIDA",
  "is_remote": false,
  "flash_options": {
    "enable_flash": true,
    "image_url": "镜像URL",
    "hm_test_branch": "代码分支"
  },
  "run_duration": 3600,
  "command_args": ["额外参数"]
}
```

#### 请求字段说明

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| deviceId / device_id | string | 是 | 设备唯一标识 |
| deviceSn / device_sn | string | 是 | 设备序列号 |
| deviceIp / device_ip | string | 是 | 设备IP地址 |
| testCases / test_cases | array | 是 | 测试用例列表 |
| testType / test_type | string | 是 | 测试类型（见1.2节） |
| isRemote / is_remote | boolean | 是 | 是否远程任务 |
| flashOptions / flash_options | object | 否 | 刷机选项 |
| flashOptions.enableFlash | boolean | 否 | 是否启用刷机 |
| flashOptions.imageUrl | string | 刷机时必填 | 镜像下载URL |
| flashOptions.hmTestBranch | string | 否 | 代码分支 |
| runDuration / run_duration | number | 否 | 运行时长（秒），默认3600 |
| commandArgs / command_args | array | 否 | 额外命令参数 |

#### 响应数据格式

```json
{
  "success": true,
  "message": "Task submitted successfully",
  "task_id": "task_时间戳"
}
```

---

## 6. 任务回调接口

### 6.1 任务结果回调

#### 请求 URL
```
POST /dispatcher/callback/result
```

#### 请求数据格式

```json
{
  "taskId": "任务ID",
  "status": "COMPLETED",
  "progress": 100,
  "message": "任务执行完成",
  "currentTest": "当前执行的测试用例",
  "result": "执行结果",
  "logLink": "日志链接"
}
```

#### 字段说明

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| taskId | string | 是 | 任务ID |
| status | string | 是 | 任务状态 |
| progress | number | 否 | 进度百分比（0-100） |
| message | string | 否 | 状态消息 |
| currentTest | string | 否 | 当前执行的测试用例 |
| result | string | 否 | 执行结果 |
| logLink | string | 否 | 日志链接 |

---

## 7. 任务状态定义

### 7.1 状态枚举

| 状态 | 说明 |
|------|------|
| PENDING | 等待执行 |
| FLASHING | 正在刷机 |
| RUNNING | 正在执行 |
| PAUSED | 已暂停 |
| COMPLETED | 执行完成 |
| FAILED | 执行失败 |
| CANCELLED | 已取消 |
| ERROR | 执行错误 |

### 7.2 状态流转

```
PENDING ──▶ FLASHING ──▶ RUNNING ──▶ COMPLETED
   │            │           │
   │            │           ├──▶ PAUSED ──▶ RUNNING
   │            │           │
   │            └───────────┴──▶ FAILED
   │
   └──────────────────────▶ CANCELLED
```

---

## 8. 数据类型定义

### 8.1 ForwarderInfo

```typescript
interface ForwarderInfo {
  forwarder_id: string;
  name: string;
  host: string;
  port: number;
  supertest_port: number;
  callback_url: string;
  devices: DeviceInfo[];
  status: string;
  registered_at: string;
  last_heartbeat: string;
}
```

### 8.2 DeviceInfo

```typescript
interface DeviceInfo {
  device_id: string;
  device_name?: string;
  device_model?: string;
  device_sn: string;
  ip_address: string;
  status: 'online' | 'offline' | 'busy' | 'free' | 'error';
  device_version?: string;
  capabilities?: string[];
  last_health_check?: string;
  error_message?: string;
}
```

### 8.3 TaskStatus

```typescript
interface TaskStatus {
  taskId: string;
  status: string;
  testType: string;
  testCases: string[];
  deviceId: string;
  deviceSn: string;
  deviceIp: string;
  isLocal: boolean;
  supertestTaskId?: string;
  logLink?: string;
  progress: number;
  currentTest?: string;
  result?: {
    passed: number;
    failed: number;
    total: number;
    testCaseStatuses: Array<{
      name: string;
      status: string;
    }>;
  };
  submittedAt: Date;
  completedAt?: Date;
}
```

---

## 9. 环境变量配置

| 变量名 | 说明 | 默认值 |
|--------|------|--------|
| SUPERTEST_HOST | Supertest服务主机地址 | - |
| SUPERTEST_PORT | Supertest服务端口 | 9999 |
| SUPERTEST_LOG_HOST | Supertest日志服务主机地址 | 10.30.221.182 |
| LOCAL_FLASH_SERVICE_URL | 本地刷机服务URL | http://localhost:8081 |
| FLASH_TIMEOUT | 刷机超时时间（秒） | 600 |
| CIDA_API_BASE_URL | CIDA API基础URL | http://localhost:8080 |
| CIDA_API_HEADERS | CIDA API请求头 | - |
| CIDA_API_SCOPE_URL | CIDA API作用域URL | /v0/resources/scope |

---

## 10. 相关文件路径

| 文件 | 路径 | 说明 |
|------|------|------|
| Forwarder服务 | `backend/src/dispatcher/forwarder.service.ts` | Forwarder核心服务 |
| 自定义任务发送服务 | `backend/src/dispatcher/custom-task-sender.service.ts` | 任务提交处理 |
| 控制器 | `backend/src/dispatcher/dispatcher.controller.ts` | API控制器 |
| 接口定义 | `backend/src/dispatcher/interface/dispatcher.interface.ts` | TypeScript接口定义 |
| Forwarder DTO | `backend/src/dispatcher/dto/forwarder.dto.ts` | Forwarder数据传输对象 |
| 任务DTO | `backend/src/dispatcher/dto/run-task.dto.ts` | 任务数据传输对象 |
| 回调DTO | `backend/src/dispatcher/dto/callback.dto.ts` | 回调数据传输对象 |
| 任务状态服务 | `backend/src/dispatcher/task-status.service.ts` | 任务状态管理 |
| 回调服务 | `backend/src/dispatcher/callback.service.ts` | 回调处理 |
| CIDA服务 | `backend/src/dispatcher/cida.service.ts` | CIDA测试用例同步 |

---

## 11. 错误处理

### 11.1 错误响应格式

```json
{
  "success": false,
  "message": "错误描述",
  "error": "详细错误信息"
}
```

### 11.2 常见错误码

| 错误场景 | HTTP状态码 | 说明 |
|---------|-----------|------|
| Forwarder未找到 | 200 | 返回success: false |
| 无可用Forwarder | 200 | 远程任务但没有在线的Forwarder |
| 刷机失败 | 200 | 刷机操作失败 |
| Supertest请求失败 | 200 | 与Supertest通信失败 |
| 任务超时 | 200 | 任务执行超时 |

---

## 12. 版本历史

| 版本 | 日期 | 说明 |
|------|------|------|
| 1.0 | 2024-01-01 | 初始版本 |
