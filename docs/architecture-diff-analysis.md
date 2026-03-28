# 架构设计与现有实现差异分析

## 1. 整体架构差异

### 1.1 架构设计 vs 现有实现

| 组件 | 架构设计 | 现有实现 | 差异 |
|------|----------|----------|------|
| **Master服务** | 独立的Python服务，负责设备管理和任务调度 | 后端内部实现（ForwarderService） | ⚠️ 需要迁移到外部服务 |
| **Worker服务** | 独立的Python服务，负责任务执行 | 后端内部实现（CustomTaskSenderService） | ⚠️ 需要迁移到外部服务 |
| **Client服务** | 独立的Python服务，负责设备转发 | Forwarder组件 | ⚠️ 需要迁移到外部服务 |
| **Kafka通信** | Master↔Worker通过Kafka通信 | 后端内部直接调用 | ⚠️ 需要新增Kafka集成 |
| **设备池** | 按型号聚合，不展示具体SN | 已实现DevicePoolService | ✅ 已实现 |
| **外部服务客户端** | HTTP转发到Master | ExternalServiceClient已实现 | ✅ 已实现（待配置） |

---

## 2. API接口差异

### 2.1 已实现的接口 ✅

| 接口 | 路径 | 状态 |
|------|------|------|
| 提交任务 | POST /dispatcher/run/task | ✅ 已实现 |
| 获取任务状态 | GET /dispatcher/tasks/:task_id/status | ✅ 已实现 |
| 获取任务详情 | GET /dispatcher/tasks/:task_id | ✅ 已实现 |
| 获取任务列表 | GET /dispatcher/tasks | ✅ 已实现 |
| 取消任务 | POST /dispatcher/tasks/:task_id/cancel | ✅ 已实现 |
| 暂停任务 | POST /dispatcher/tasks/:task_id/pause | ✅ 已实现 |
| 继续任务 | POST /dispatcher/tasks/:task_id/resume | ✅ 已实现 |
| 获取设备池 | GET /dispatcher/device-pool | ✅ 已实现 |
| 获取设备池详情 | GET /dispatcher/device-pool/:model | ✅ 已实现 |
| 检测本地设备 | POST /dispatcher/devices/local | ✅ 已实现 |
| Forwarder注册 | POST /dispatcher/forwarder/register | ✅ 已实现 |
| Forwarder心跳 | POST /dispatcher/forwarder/heartbeat | ✅ 已实现 |
| 任务结果回调 | POST /dispatcher/callback/result | ✅ 已实现 |

### 2.2 需要新增/修改的接口 ⚠️

| 接口 | 描述 | 优先级 |
|------|------|--------|
| POST /master/task/submit | 后端转发到Master的任务提交接口 | 🔴 高 |
| POST /master/device/select | Master设备选择接口（CIDA任务） | 🔴 高 |
| GET /master/device-pool | Master设备池查询接口 | 🟡 中 |
| POST /master/client/register | Client注册到Master | 🟡 中 |
| WebSocket状态推送 | 前端实时状态更新（可选） | 🟢 低 |

---

## 3. 通信协议差异

### 3.1 Kafka集成 ⚠️

**架构设计**:
- Master → Worker: Topic `master-worker` (任务下发)
- Worker → Master: Topic `worker-master` (状态更新)

**现有实现**:
- ❌ 未集成Kafka
- 后端直接调用Forwarder执行任务

**需要新增**:
```typescript
// Kafka生产者服务
@Injectable()
export class KafkaProducerService {
  async sendTaskToWorker(task: TaskMessage): Promise<void>
  async sendStatusToMaster(status: StatusMessage): Promise<void>
}

// Kafka消费者服务
@Injectable()
export class KafkaConsumerService {
  async consumeTaskMessages(): Promise<void>
  async consumeStatusMessages(): Promise<void>
}
```

### 3.2 WebSocket通信 ⚠️

**架构设计**:
- Worker ↔ Client: WebSocket (设备操作)

**现有实现**:
- Forwarder内部实现设备操作
- 未暴露WebSocket接口

**需要新增**:
- Worker端WebSocket服务端
- Client端WebSocket客户端

---

## 4. CIDA任务流程差异

### 4.1 架构设计的CIDA流程

```
前端 → 后端 → Master → Supertest
                  ↓
              选择设备（检查空闲/随机选择）
                  ↓
              更新设备状态为BUSY
```

### 4.2 现有实现的CIDA流程

```
前端 → 后端 → CustomTaskSenderService.processLocalCidaTask()
                  ↓
              直接调用Supertest API
                  ↓
              未检查设备空闲状态
```

### 4.3 差异分析

| 功能点 | 架构设计 | 现有实现 | 差异 |
|--------|----------|----------|------|
| 设备选择 | Master检查设备空闲 | 后端直接使用 | ⚠️ 需要迁移 |
| 设备状态更新 | 占用时标记BUSY | DeviceStatusService.markDeviceBusy | ✅ 已实现 |
| Supertest调用 | Master调用 | 后端直接调用 | ⚠️ 需要迁移 |
| 任务状态更新 | Supertest回调Master | 后端轮询Supertest | ⚠️ 需要改为回调 |

---

## 5. 设备池功能差异

### 5.1 已实现 ✅

- DevicePoolService: 按型号聚合设备统计
- API: GET /dispatcher/device-pool
- API: GET /dispatcher/device-pool/:model
- API: GET /dispatcher/device-pool/:model/devices

### 5.2 需要完善 ⚠️

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 设备池缓存更新 | 设备状态变化时实时更新Redis | 🟡 中 |
| 设备池详情展示 | 前端展示设备池卡片 | 🟡 中 |
| 设备选择弹窗 | 点击设备池后展示具体设备列表 | 🟡 中 |

---

## 6. 前端差异分析

### 6.1 已实现 ✅

- 设备类型选择（本地/远程/虚拟）
- 测试用例树形选择
- 任务提交表单
- 刷机选项配置
- 运行时长配置

### 6.2 需要完善 ⚠️

| 功能 | 描述 | 优先级 |
|------|------|--------|
| 设备池卡片展示 | 远程设备按型号聚合展示 | 🔴 高 |
| 设备详情弹窗 | 点击设备池后展示具体设备 | 🟡 中 |
| 实时状态更新 | WebSocket推送任务状态 | 🟢 低 |
| 设备选择逻辑 | CIDA任务必须选择设备 | 🟡 中 |

---

## 7. 迁移建议

### 7.1 第一阶段：外部服务集成

1. **配置环境变量**
   - DEVICE_SERVICE_URL
   - TASK_SERVICE_URL

2. **启用ExternalServiceClient**
   - 配置Master服务地址
   - 实现HTTP转发逻辑

3. **修改任务提交流程**
   - 后端转发到Master
   - Master负责设备选择和任务调度

### 7.2 第二阶段：Kafka集成

1. **新增Kafka模块**
   - 安装kafkajs依赖
   - 创建KafkaProducerService
   - 创建KafkaConsumerService

2. **实现消息格式**
   - 任务下发消息格式
   - 状态更新消息格式

### 7.3 第三阶段：WebSocket集成

1. **Worker端WebSocket服务**
   - 设备操作命令下发
   - 设备响应接收

2. **状态实时推送**
   - 前端WebSocket连接
   - 任务状态实时更新

---

## 8. 兼容性策略

### 8.1 渐进式迁移

```typescript
// 后端Controller中的兼容逻辑
if (this.externalServiceClient.isDeviceServiceAvailable()) {
  // 新架构：转发到Master
  return await this.externalServiceClient.forwardToDeviceService('GET', '/device-pool');
} else {
  // 旧架构：本地处理
  const pool = await this.devicePoolService.getDevicePool();
  return { device_pools: pool };
}
```

### 8.2 功能开关

```typescript
// 环境变量控制
ENABLE_EXTERNAL_MASTER=false  // 默认关闭，逐步开启
```

---

## 9. 总结

### 9.1 已完成功能 ✅

- 基础任务管理API
- 设备池聚合服务
- 本地设备检测
- Forwarder注册和管理
- 任务回调处理
- 外部服务客户端框架

### 9.2 需要新增功能 ⚠️

- Kafka消息队列集成
- WebSocket设备操作通信
- Master服务HTTP接口
- Worker服务实现
- Client服务实现
- CIDA任务设备选择逻辑迁移

### 9.3 优先级排序

1. 🔴 **高优先级**: Master服务接口、设备选择逻辑、Kafka集成
2. 🟡 **中优先级**: 设备池前端展示、WebSocket通信
3. 🟢 **低优先级**: 实时状态推送、性能优化
