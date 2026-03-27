# 后端与Master服务通信协议文档

## 1. 概述

本文档定义了后端服务（NestJS）与Master服务（Python）之间的通信协议，包括接口定义、端口配置和消息格式。

## 2. 服务配置

### 2.1 端口配置

| 服务 | 默认端口 | 环境变量 |
|------|----------|----------|
| 后端服务 (NestJS) | 3000 | `PORT` |
| Master服务 | 8081 | `DEVICE_SERVICE_URL`, `TASK_SERVICE_URL` |

### 2.2 环境变量

```env
# Master服务地址
DEVICE_SERVICE_URL=http://localhost:8081
TASK_SERVICE_URL=http://localhost:8081

# 后端URL（用于回调）
BACKEND_URL=http://localhost:3000
```

### 2.3 通信协议

- **协议**: HTTP REST
- **数据格式**: JSON
- **超时时间**: 30秒
- **字符编码**: UTF-8

---

## 3. 后端 → Master API

### 3.1 任务相关接口

#### 3.1.1 提交任务

**请求**
```
POST {TASK_SERVICE_URL}/master/task/submit
Content-Type: application/json
```

**请求体**
```json
{
  "task_id": "task_123456",
  "callback_url": "http://localhost:3000/dispatcher/callback/result",
  "device_selection": {
    "mode": "specific",
    "device_ids": [1, 2, 3]
  },
  "test_type": "CIDA",
  "test_cases": ["suite/case1", "suite/case2"],
  "flash_options": {
    "enable": true,
    "image_url": "http://..."
  },
  "run_duration": 3600
}
```

**设备选择模式**
| mode | 说明 | 必填字段 |
|------|------|----------|
| `specific` | 指定设备 | `device_ids` |
| `pool` | 设备池选择 | `device_model` |

**响应**
```json
{
  "success": true,
  "message": "任务已接收",
  "task_id": "task_123456"
}
```

#### 3.1.2 取消任务

**请求**
```
POST {TASK_SERVICE_URL}/master/task/{task_id}/cancel
```

**响应**
```json
{
  "success": true,
  "message": "任务已取消"
}
```

#### 3.1.3 暂停任务

**请求**
```
POST {TASK_SERVICE_URL}/master/task/{task_id}/pause
```

#### 3.1.4 继续任务

**请求**
```
POST {TASK_SERVICE_URL}/master/task/{task_id}/resume
```

---

### 3.2 设备相关接口

#### 3.2.1 获取设备池

**请求**
```
GET {DEVICE_SERVICE_URL}/master/device-pool
```

**响应**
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

#### 3.2.2 获取指定型号设备详情

**请求**
```
GET {DEVICE_SERVICE_URL}/master/device-pool/{model}
```

**响应**
```json
{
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
```

#### 3.2.3 获取指定型号设备列表（分页）

**请求**
```
GET {DEVICE_SERVICE_URL}/master/device-pool/{model}/devices?status=online&skip=0&take=10
```

**查询参数**
| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| status | string | 否 | 状态过滤 |
| skip | number | 否 | 分页偏移 |
| take | number | 否 | 每页数量 |

#### 3.2.4 选择设备

**请求**
```
POST {DEVICE_SERVICE_URL}/master/device/select
Content-Type: application/json
```

**请求体**
```json
{
  "device_model": "Mate60",
  "device_id": "device_001"
}
```

**响应**
```json
{
  "success": true,
  "device": {
    "device_id": "device_001",
    "device_sn": "ABC123",
    "device_model": "Mate60",
    "status": "online"
  }
}
```

#### 3.2.5 更新设备状态

**请求**
```
POST {DEVICE_SERVICE_URL}/master/device/status
Content-Type: application/json
```

**请求体**
```json
{
  "device_sn": "ABC123",
  "status": "BUSY",
  "task_id": "task_123456"
}
```

---

### 3.3 Client注册接口

#### 3.3.1 注册Client

**请求**
```
POST {DEVICE_SERVICE_URL}/master/client/register
Content-Type: application/json
```

**请求体**
```json
{
  "client_id": "client_001",
  "ip": "10.x.x.x",
  "port": 8080,
  "devices": [
    {
      "device_sn": "ABC123",
      "device_model": "Mate60"
    }
  ]
}
```

#### 3.3.2 Client心跳

**请求**
```
POST {DEVICE_SERVICE_URL}/master/client/heartbeat
Content-Type: application/json
```

**请求体**
```json
{
  "client_id": "client_001"
}
```

#### 3.3.3 获取所有Client

**请求**
```
GET {DEVICE_SERVICE_URL}/master/clients
```

#### 3.3.4 获取Client详情

**请求**
```
GET {DEVICE_SERVICE_URL}/master/client/{client_id}
```

#### 3.3.5 更新Client设备列表

**请求**
```
PUT {DEVICE_SERVICE_URL}/master/client/{client_id}/devices
Content-Type: application/json
```

**请求体**
```json
{
  "devices": [
    {
      "device_sn": "ABC123",
      "device_model": "Mate60"
    }
  ]
}
```

---

## 4. Master → 后端 回调接口

### 4.1 任务结果回调

**请求**
```
POST {BACKEND_URL}/dispatcher/callback/result
Content-Type: application/json
```

**请求体**
```json
{
  "taskId": 123456,
  "status": "COMPLETED",
  "progress": 100,
  "result": {
    "passed": 10,
    "failed": 2,
    "testCaseStatuses": [
      {
        "name": "suite/case1",
        "status": "passed"
      },
      {
        "name": "suite/case2",
        "status": "failed",
        "error": "错误信息"
      }
    ]
  },
  "log": "执行日志...",
  "supertestTaskId": "st_001"
}
```

**响应**
```json
{
  "success": true,
  "message": "回调处理成功"
}
```

---

## 5. 健康检查

### 5.1 Master服务健康检查

**请求**
```
GET {DEVICE_SERVICE_URL}/health
GET {TASK_SERVICE_URL}/health
```

**响应**
```json
{
  "status": "ok",
  "timestamp": "2024-01-01T00:00:00Z"
}
```

---

## 6. 错误处理

### 6.1 错误响应格式

```json
{
  "success": false,
  "error": {
    "code": "DEVICE_NOT_FOUND",
    "message": "设备不存在",
    "details": {}
  }
}
```

### 6.2 错误码

| 错误码 | 说明 |
|--------|------|
| `DEVICE_NOT_FOUND` | 设备不存在 |
| `DEVICE_BUSY` | 设备忙碌 |
| `DEVICE_OFFLINE` | 设备离线 |
| `TASK_NOT_FOUND` | 任务不存在 |
| `INVALID_REQUEST` | 请求参数无效 |
| `SERVICE_UNAVAILABLE` | 服务不可用 |

---

## 7. 代码实现

### 7.1 ExternalServiceClient

后端通过 `ExternalServiceClient` 类与Master服务通信：

```typescript
// backend/src/dispatcher/external-service.client.ts

@Injectable()
export class ExternalServiceClient {
  private deviceServiceClient: AxiosInstance | null = null;
  private taskServiceClient: AxiosInstance | null = null;

  constructor() {
    const deviceServiceUrl = process.env.DEVICE_SERVICE_URL;
    const taskServiceUrl = process.env.TASK_SERVICE_URL;

    if (deviceServiceUrl) {
      this.deviceServiceClient = axios.create({
        baseURL: deviceServiceUrl,
        timeout: 30000,
        headers: { 'Content-Type': 'application/json' },
      });
    }

    if (taskServiceUrl) {
      this.taskServiceClient = axios.create({
        baseURL: taskServiceUrl,
        timeout: 30000,
        headers: { 'Content-Type': 'application/json' },
      });
    }
  }

  async submitTaskToMaster(taskData: TaskSubmitRequest): Promise<any> {
    return this.taskServiceClient.post('/master/task/submit', taskData);
  }

  async getDevicePoolFromMaster(): Promise<any> {
    return this.deviceServiceClient.get('/master/device-pool');
  }

  async selectDeviceFromMaster(request: DeviceSelectRequest): Promise<DeviceSelectResponse> {
    return this.deviceServiceClient.post('/master/device/select', request);
  }
}
```

### 7.2 使用示例

```typescript
// 提交任务
const result = await this.externalServiceClient.submitTaskToMaster({
  task_id: 'task_123456',
  callback_url: 'http://localhost:3000/dispatcher/callback/result',
  device_selection: {
    mode: 'pool',
    device_model: 'Mate60',
  },
  test_type: 'CIDA',
  test_cases: ['suite/case1'],
});

// 获取设备池
const devicePool = await this.externalServiceClient.getDevicePoolFromMaster();

// 选择设备
const device = await this.externalServiceClient.selectDeviceFromMaster({
  device_model: 'Mate60',
});
```

---

## 8. 注意事项

1. **超时处理**: 所有请求默认超时时间为30秒
2. **重试机制**: 建议对关键操作实现重试逻辑
3. **日志记录**: 所有请求和响应都应记录日志
4. **错误处理**: 需要处理网络异常和服务不可用情况
5. **安全认证**: 生产环境应添加认证机制（如API Key或JWT）
