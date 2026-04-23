# 任务下发和任务列表 API 完整文档

## 目录

- [系统架构概述](#系统架构概述)
- [任务下发 API](#任务下发-api)
- [任务列表 API](#任务列表-api)
- [设备管理 API](#设备管理-api)
- [测试用例 API](#测试用例-api)
- [测试报告 API](#测试报告-api)
- [通用说明](#通用说明)
- [测试数据示例](#测试数据示例)

---

## 系统架构概述

### 系统组件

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

### 通信协议

| 通信路径 | 协议 | 用途 |
|----------|------|------|
| 前端 ↔ 后端 | HTTP REST | API调用 |
| 后端 ↔ Master | HTTP REST | 任务提交、设备池查询 |
| Master → Worker | Kafka (Topic: master-worker) | 任务下发 |
| Worker → Master | Kafka (Topic: worker-master) | 状态更新 |
| Worker ↔ Client | WebSocket | 设备操作 |
| Master → Supertest | HTTP REST | CIDA任务提交 |

---

## 任务下发 API

### 基础路径
```
/api/dispatcher
```

### 1. 提交测试任务

**接口地址**
```
POST /api/dispatcher/run/task
```

**请求体**
```typescript
interface TaskSubmitRequest {
  device_id: string           // 设备唯一标识符
  device_sn: string           // 设备序列号
  device_model?: string       // 设备型号
  device_ip: string           // 设备IP地址
  test_cases: string[]        // 测试用例数组，格式为 "suite_name+case_name"
  test_type: string           // 测试类型（如 CIDA, hulk, CONSIST, LONG_RUN 等）
  is_remote: boolean          // 是否为远程设备
  flash_options?: {           // 刷机选项（可选）
    enable_flash: boolean     // 是否启用刷机
    image_url: string         // 刷机镜像链接
  }
  run_duration?: number       // 运行时长（秒）
  created_by?: string         // 创建者ID
}
```

**响应数据**
```typescript
interface Task {
  task_id: string             // 任务唯一标识符
  device_id: string           // 设备ID
  device_sn?: string          // 设备序列号
  device_ip?: string          // 设备IP
  test_type?: string          // 测试类型
  is_remote?: boolean         // 是否远程设备
  flash_options?: FlashOptions // 刷机选项
  test_cases: string[]        // 测试用例列表
  status: string              // 任务状态
  created_at: string          // 创建时间
  started_at?: string         // 开始时间
  completed_at?: string       // 完成时间
  result?: string             // 任务结果
  progress?: number           // 进度百分比
  current_test?: string       // 当前执行的测试用例
  success?: boolean           // 是否成功
  message?: string            // 消息
  forwarder?: {               // 转发器信息
    deviceSn?: string
    deviceId?: string
    deviceIp?: string
    deviceName?: string
    deviceModel?: string
    ohosVersion?: string
  }
  testResults?: {             // 测试结果
    passed?: number
    failed?: number
    skipped?: number
    total?: number
    duration?: number
    testCases?: string[]
  }
  log_links?: Record<string, string>  // 日志链接
  logLinks?: Record<string, string>   // 日志链接（新格式）
}
```

**请求示例**
```json
{
  "device_id": "device_001",
  "device_sn": "SN12345678901234",
  "device_model": "RK3568",
  "device_ip": "192.168.1.100",
  "test_cases": [
    "kernel_function+basic_test",
    "kernel_performance+benchmark"
  ],
  "test_type": "CIDA",
  "is_remote": true,
  "flash_options": {
    "enable_flash": true,
    "image_url": "http://images.example.com/ohos-5.0.0.img"
  },
  "run_duration": 3600,
  "created_by": "user001"
}
```

**响应示例**
```json
{
  "task_id": "task_1776687919247",
  "device_id": "device_001",
  "device_sn": "SN12345678901234",
  "device_ip": "192.168.1.100",
  "test_type": "CIDA",
  "is_remote": true,
  "test_cases": [
    "kernel_function+basic_test",
    "kernel_performance+benchmark"
  ],
  "status": "PENDING",
  "created_at": "2026-04-21T10:00:00.000Z",
  "success": true,
  "message": "任务已创建，正在后台执行"
}
```

---

### 2. 获取任务详情

**接口地址**
```
GET /api/dispatcher/tasks/:taskId
```

**路径参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| taskId | string | 是 | 任务ID |

**响应数据**
```typescript
interface Task {
  // 同上
}
```

**响应示例**
```json
{
  "task_id": "task_1776687919247",
  "device_id": "device_001",
  "device_sn": "SN12345678901234",
  "device_ip": "192.168.1.100",
  "test_type": "CIDA",
  "is_remote": true,
  "test_cases": [
    "kernel_function+basic_test",
    "kernel_performance+benchmark"
  ],
  "status": "RUNNING",
  "created_at": "2026-04-21T10:00:00.000Z",
  "started_at": "2026-04-21T10:01:00.000Z",
  "progress": 50,
  "current_test": "kernel_function+basic_test",
  "forwarder": {
    "deviceSn": "SN12345678901234",
    "deviceId": "device_001",
    "deviceIp": "192.168.1.100",
    "deviceName": "测试设备-01",
    "deviceModel": "RK3568",
    "ohosVersion": "5.0.0"
  }
}
```

---

### 3. 获取任务状态

**接口地址**
```
GET /api/dispatcher/tasks/:taskId/status
```

**路径参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| taskId | string | 是 | 任务ID |

**响应数据**
```typescript
{
  status: string  // 任务状态 (PENDING|RUNNING|COMPLETED|FAILED|CANCELLED)
}
```

**响应示例**
```json
{
  "status": "RUNNING"
}
```

---

### 4. 获取任务列表

**接口地址**
```
GET /api/dispatcher/tasks
```

**请求参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| page | number | 否 | 页码，默认 1 |
| page_size | number | 否 | 每页数量，默认 10 |
| status | string | 否 | 按状态筛选 |
| device_id | string | 否 | 按设备ID筛选 |

**响应数据**
```typescript
interface TaskListResponse {
  tasks: Task[]
  total: number
  page: number
  page_size: number
}
```

**响应示例**
```json
{
  "tasks": [
    {
      "task_id": "task_1776687919247",
      "device_id": "device_001",
      "device_sn": "SN12345678901234",
      "test_type": "CIDA",
      "status": "COMPLETED",
      "created_at": "2026-04-21T10:00:00.000Z",
      "completed_at": "2026-04-21T11:00:00.000Z",
      "testResults": {
        "passed": 8,
        "failed": 2,
        "skipped": 0,
        "total": 10,
        "duration": 3600
      }
    }
  ],
  "total": 1,
  "page": 1,
  "page_size": 10
}
```

---

### 5. 获取任务结果

**接口地址**
```
GET /api/dispatcher/tasks/:taskId/result
```

**路径参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| taskId | string | 是 | 任务ID |

**响应数据**
```typescript
interface TaskResult {
  test_cases: string[]        // 测试用例列表
  log_link: string | null     // 日志链接
  result?: string             // 任务结果
}
```

**响应示例**
```json
{
  "test_cases": [
    "kernel_function+basic_test",
    "kernel_performance+benchmark"
  ],
  "log_link": "http://logs.example.com/task_1776687919247.log",
  "result": "PASS"
}
```

---

### 6. 获取任务测试用例状态

**接口地址**
```
GET /api/dispatcher/tasks/:taskId/testcases
```

**路径参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| taskId | string | 是 | 任务ID |

**响应数据**
```typescript
interface TaskTestCases {
  test_cases: TestCaseStatus[]
}

interface TestCaseStatus {
  name: string      // 用例名称
  status: string    // 用例状态 (PENDING|RUNNING|PASS|FAIL)
  message: string   // 执行信息
}
```

**响应示例**
```json
{
  "test_cases": [
    {
      "name": "kernel_function+basic_test",
      "status": "PASS",
      "message": "测试通过"
    },
    {
      "name": "kernel_performance+benchmark",
      "status": "FAIL",
      "message": "性能未达标：实际值 95 MB/s，基线值 100 MB/s"
    }
  ]
}
```

---

### 7. 取消任务

**接口地址**
```
POST /api/dispatcher/tasks/:taskId/cancel
```

**路径参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| taskId | string | 是 | 任务ID |

**响应数据**
```typescript
{
  success: boolean
  message: string
}
```

**响应示例**
```json
{
  "success": true,
  "message": "任务已取消"
}
```

---

### 8. 暂停任务

**接口地址**
```
POST /api/dispatcher/tasks/:taskId/pause
```

**路径参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| taskId | string | 是 | 任务ID |

**响应数据**
```typescript
{
  success: boolean
  message: string
}
```

**响应示例**
```json
{
  "success": true,
  "message": "任务已暂停"
}
```

---

### 9. 继续任务

**接口地址**
```
POST /api/dispatcher/tasks/:taskId/resume
```

**路径参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| taskId | string | 是 | 任务ID |

**响应数据**
```typescript
{
  success: boolean
  message: string
}
```

**响应示例**
```json
{
  "success": true,
  "message": "任务已继续执行"
}
```

---

### 10. 获取内核压测测试统计信息

**接口地址**
```
GET /api/dispatcher/tasks/:taskId/statistics
```

**路径参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| taskId | string | 是 | 任务ID |

**响应数据**
```typescript
interface ConsistStatistics {
  panicCount: number           // panic错误次数
  anomalyCount: number         // anomaly异常次数
  fsckCount: number            // fsck执行次数
  dataConsistencyStatus: string // 数据一致性状态
  fsckMaxTime: number          // fsck最长执行时间（秒）
  runningTime: number          // 运行时长（秒）
  lastUpdated: string          // 最后更新时间
}
```

**响应示例**
```json
{
  "success": true,
  "data": {
    "panicCount": 2,
    "anomalyCount": 0,
    "fsckCount": 2,
    "dataConsistencyStatus": "FAIL",
    "fsckMaxTime": 120,
    "runningTime": 3600,
    "lastUpdated": "2026-04-21T11:00:00.000Z"
  }
}
```

---

### 11. 清除内核压测统计缓存

**接口地址**
```
DELETE /api/dispatcher/tasks/:taskId/statistics/cache
```

**路径参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| taskId | string | 是 | 任务ID |

**响应数据**
```typescript
{
  success: boolean
  message: string
}
```

**响应示例**
```json
{
  "success": true,
  "message": "缓存已清除"
}
```

---

## 任务列表 API

### 个人任务 API

#### 基础路径
```
/api/personal-tasks
```

#### 1. 获取个人任务列表

**接口地址**
```
GET /api/personal-tasks
```

**请求参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| page | number | 否 | 页码，默认 1 |
| pageSize | number | 否 | 每页数量，默认 10 |
| creatorId | string | 否 | 创建者ID |
| status | TaskStatusEnumEnum | 否 | 任务状态 |
| startDate | string | 否 | 开始日期（YYYY-MM-DD） |
| endDate | string | 否 | 结束日期（YYYY-MM-DD） |
| search | string | 否 | 搜索关键词 |

**响应数据**
```typescript
interface PersonalTaskListResponse {
  tasks: PersonalTask[]
  total: number
  page: number
  pageSize: number
}

interface PersonalTask {
  id: bigint
  taskId: string
  taskName: string
  createdBy: string
  creatorName?: string
  taskSource: TaskSource
  testType?: string
  createdAt: string
  currentDuration?: bigint
  testServices: Record<string, TestServiceStatus[]>
  status: TaskStatusEnumEnum
  completedAt?: string
  cancelledAt?: string
  logLinks?: Record<string, string>
  reportLinks?: Record<string, string>
  deviceSn?: string
  deviceId?: string
  deviceIp?: string
  deviceName?: string
  deviceModel?: string
  ohosVersion?: string
  submittedAt?: string
  testCaseCount?: number
  testCases?: any[]
  result?: {
    passed: number
    failed: number
    skipped?: number
    total: number
    duration?: number
  }
}
```

**枚举定义**
```typescript
enum TaskStatusEnumEnum {
  SCHEDULED = 'SCHEDULED'    // 已调度
  RUNNING = 'RUNNING'        // 执行中
  TERMINATED = 'TERMINATED'  // 终止
  COMPLETED = 'COMPLETED'    // 完成
  FAILED = 'FAILED'          // 失败
  CANCELLED = 'CANCELLED'    // 取消
}

enum TestServiceStatus {
  NOT_EXECUTED = 'NOT_EXECUTED'  // 未执行：灰色
  WAITING = 'WAITING'            // 等待中：浅橙色
  EXECUTING = 'EXECUTING'        // 执行中：蓝色
  FINISHED = 'FINISHED'          // 执行结束：浅蓝色
  TERMINATED = 'TERMINATED'      // 执行终止：橙色
  ERROR = 'ERROR'                // 执行异常：红色
}

enum TaskSource {
  PERSONAL = 'PERSONAL'  // 个人手动创建
  VERSION = 'VERSION'    // 版本自动生成
  PULLREQ = 'PULLREQ'    // PR提交触发
}
```

---

#### 2. 获取个人任务详情

**接口地址**
```
GET /api/personal-tasks/:taskId
```

**路径参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| taskId | string | 是 | 任务ID |

**响应数据**
```typescript
interface PersonalTask {
  // 同上
}
```

---

#### 3. 创建个人任务

**接口地址**
```
POST /api/personal-tasks
```

**请求体**
```typescript
interface CreatePersonalTaskRequest {
  taskName: string
  creatorId: string
  testServices: Record<string, TestServiceStatus[]>
}
```

**响应数据**
```typescript
interface PersonalTask {
  // 同上
}
```

---

#### 4. 更新个人任务状态

**接口地址**
```
PATCH /api/personal-tasks/:taskId/status
```

**路径参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| taskId | string | 是 | 任务ID |

**请求体**
```typescript
{
  status: TaskStatusEnumEnum
}
```

**响应数据**
```typescript
interface PersonalTask {
  // 同上
}
```

---

#### 5. 更新测试服务项状态

**接口地址**
```
PATCH /api/personal-tasks/:taskId/test-services
```

**路径参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| taskId | string | 是 | 任务ID |

**请求体**
```typescript
{
  testServices: Record<string, TestServiceStatus[]>
}
```

**响应数据**
```typescript
interface PersonalTask {
  // 同上
}
```

---

#### 6. 更新执行时长

**接口地址**
```
PATCH /api/personal-tasks/:taskId/duration
```

**路径参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| taskId | string | 是 | 任务ID |

**请求体**
```typescript
{
  duration: number  // 执行时长（秒）
}
```

**响应数据**
```typescript
interface PersonalTask {
  // 同上
}
```

---

#### 7. 更新日志和报告链接

**接口地址**
```
PATCH /api/personal-tasks/:taskId/links
```

**路径参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| taskId | string | 是 | 任务ID |

**请求体**
```typescript
{
  logLinks?: Record<string, string>      // 日志链接
  reportLinks?: Record<string, string>   // 报告链接
}
```

**响应数据**
```typescript
interface PersonalTask {
  // 同上
}
```

---

#### 8. 获取统计信息

**接口地址**
```
GET /api/personal-tasks/statistics/summary
```

**请求参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| creatorId | string | 否 | 创建者ID |

**响应数据**
```typescript
interface PersonalTaskStatistics {
  total: number       // 总数
  running: number     // 执行中
  completed: number   // 已完成
  terminated: number  // 已终止
  cancelled: number   // 已取消
}
```

---

#### 9. 删除个人任务

**接口地址**
```
DELETE /api/personal-tasks/:taskId
```

**路径参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| taskId | string | 是 | 任务ID |

**响应数据**
```
无响应体（HTTP 204）
```

---

### 版本任务 API

#### 基础路径
```
/api/version-tasks
```

#### 1. 获取版本任务列表

**接口地址**
```
GET /api/version-tasks
```

**请求参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| page | number | 否 | 页码，默认 1 |
| pageSize | number | 否 | 每页数量，默认 10 |
| versionType | VersionType | 否 | 版本类型 |
| status | TaskStatusEnumEnum | 否 | 任务状态 |
| startDate | string | 否 | 开始日期（YYYY-MM-DD） |
| endDate | string | 否 | 结束日期（YYYY-MM-DD） |
| search | string | 否 | 搜索关键词 |

**响应数据**
```typescript
interface VersionTaskListResponse {
  tasks: VersionTask[]
  total: number
  page: number
  pageSize: number
}

interface VersionTask {
  id: bigint
  taskId: string
  versionAlias: string
  versionType: VersionType
  createdBy: string
  taskSource: string
  scheduleDate: string
  createdAt: string
  testStrategy: VersionTestStrategy
  status: TaskStatusEnumEnum
  startedAt?: string
  completedAt?: string
  testResults?: Record<string, VersionTestResult>
  logLinks?: Record<string, string>
  reportLinks?: Record<string, string>
}
```

**枚举定义**
```typescript
enum VersionType {
  HMDEV = 'HMDEV'                  // hmdev
  HMCC = 'HMCC'                    // hmcc
  TRUNKXBS = 'TRUNKXBS'            // trunkxbs
  XBS0830 = 'XBS0830'              // 0830xbs
  XBS0212 = 'XBS0212'              // 0212xbs
  COMMERCIAL_6_0 = 'COMMERCIAL_6_0' // 6.0商分
  COMMERCIAL_6_1 = 'COMMERCIAL_6_1' // 6.1商分
}

enum VersionTestResult {
  SUCCESS = 'SUCCESS'          // 成功：绿色
  FAILED = 'FAILED'            // 失败：红色
  RUNNING = 'RUNNING'          // 执行中：黄色
  NOT_EXECUTED = 'NOT_EXECUTED' // 未执行：灰色
}

enum TestCategory {
  FUNCTIONAL = 'FUNCTIONAL'       // 功能
  PERFORMANCE = 'PERFORMANCE'     // 性能
  STABILITY = 'STABILITY'         // 稳定性
  COMPATIBILITY = 'COMPATIBILITY' // 兼容性
  RELIABILITY = 'RELIABILITY'     // 可靠性
  SECURITY = 'SECURITY'           // 安全
}
```

---

#### 2. 获取日历视图

**接口地址**
```
GET /api/version-tasks/calendar
```

**请求参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| year | number | 是 | 年份 |
| month | number | 是 | 月份（1-12） |
| versionType | VersionType | 否 | 版本类型 |

**响应数据**
```typescript
interface CalendarViewData {
  date: string        // 日期（YYYY-MM-DD）
  tasks: VersionTask[] // 该日期的任务列表
}
```

---

#### 3. 获取版本任务详情

**接口地址**
```
GET /api/version-tasks/:taskId
```

**路径参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| taskId | string | 是 | 任务ID |

**响应数据**
```typescript
interface VersionTask {
  // 同上
}
```

---

#### 4. 创建版本任务

**接口地址**
```
POST /api/version-tasks
```

**请求体**
```typescript
interface CreateVersionTaskRequest {
  versionAlias: string      // 版本别名
  versionType: VersionType  // 版本类型
  scheduleDate: string      // 调度日期（YYYY-MM-DD）
  createdBy: string         // 创建者ID
}
```

**响应数据**
```typescript
interface VersionTask {
  // 同上
}
```

---

#### 5. 更新版本任务状态

**接口地址**
```
PATCH /api/version-tasks/:taskId/status
```

**路径参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| taskId | string | 是 | 任务ID |

**请求体**
```typescript
{
  status: TaskStatusEnumEnum
}
```

**响应数据**
```typescript
interface VersionTask {
  // 同上
}
```

---

#### 6. 更新测试结果

**接口地址**
```
PATCH /api/version-tasks/:taskId/test-results
```

**路径参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| taskId | string | 是 | 任务ID |

**请求体**
```typescript
{
  testResults: Record<string, VersionTestResult>
}
```

**响应数据**
```typescript
interface VersionTask {
  // 同上
}
```

---

#### 7. 获取统计信息

**接口地址**
```
GET /api/version-tasks/statistics/summary
```

**请求参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| versionType | VersionType | 否 | 版本类型 |

**响应数据**
```typescript
interface VersionTaskStatistics {
  total: number      // 总数
  scheduled: number  // 已调度
  running: number    // 执行中
  completed: number  // 已完成
  failed: number     // 失败
  cancelled: number  // 已取消
}
```

---

#### 8. 获取测试策略

**接口地址**
```
GET /api/version-tasks/strategies/:versionType
```

**路径参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| versionType | VersionType | 是 | 版本类型 |

**响应数据**
```typescript
interface VersionTestStrategy {
  versionType: VersionType
  scheduleRule: string          // 调度规则
  testServices: TestService[]   // 测试服务列表
}

interface TestService {
  category: TestCategory        // 测试分类
  services: string[]            // 服务列表
}
```

---

#### 9. 获取所有版本类型

**接口地址**
```
GET /api/version-tasks/version-types/all
```

**响应数据**
```typescript
VersionType[]  // 版本类型数组
```

---

#### 10. 删除版本任务

**接口地址**
```
DELETE /api/version-tasks/:taskId
```

**路径参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| taskId | string | 是 | 任务ID |

**响应数据**
```
无响应体（HTTP 204）
```

---

## 设备管理 API

### 基础路径
```
/api/dispatcher
```

### 1. 获取本地HDC设备

**接口地址**
```
POST /api/dispatcher/devices/local
```

**响应数据**
```typescript
interface LocalDevice {
  device_id: string
  device_sn: string
  device_name?: string
  device_model?: string
  ip_address: string
  status: string
}
```

**响应示例**
```json
{
  "success": true,
  "message": "本地HDC设备检测完成",
  "devices": [
    {
      "device_id": "device_001",
      "device_name": "SN12345678901234",
      "device_sn": "SN12345678901234",
      "ip_address": "127.0.0.1",
      "status": "online",
      "device_model": "RK3568"
    }
  ]
}
```

---

### 2. 获取远程设备列表

**接口地址**
```
GET /api/dispatcher/forwarder
```

**响应数据**
```typescript
interface ForwarderResponse {
  forwarders: Forwarder[]
  total: number
  online: number
}

interface Forwarder {
  forwarder_id: string
  name: string
  host: string
  port: number
  supertest_port: number
  callback_url: string
  devices: RemoteDevice[]
  status: string
  registered_at: string
  last_heartbeat: string
}

interface RemoteDevice {
  device_id: string
  device_sn: string
  device_name: string
  device_model: string
  ip_address: string
  status: string
  forwarder_id: string
}
```

**响应示例**
```json
{
  "forwarders": [
    {
      "forwarder_id": "forwarder_001",
      "name": "Forwarder-Beijing",
      "host": "192.168.1.10",
      "port": 8080,
      "supertest_port": 8081,
      "callback_url": "http://192.168.1.10:8080/callback",
      "devices": [
        {
          "device_id": "device_001",
          "device_sn": "SN12345678901234",
          "device_name": "测试设备-01",
          "device_model": "RK3568",
          "ip_address": "192.168.1.100",
          "status": "online",
          "forwarder_id": "forwarder_001"
        }
      ],
      "status": "online",
      "registered_at": "2026-04-21T00:00:00.000Z",
      "last_heartbeat": "2026-04-21T12:00:00.000Z"
    }
  ],
  "total": 1,
  "online": 1
}
```

---

### 3. 获取设备池统计

**接口地址**
```
GET /api/dispatcher/device-pool
```

**响应数据**
```typescript
interface DevicePoolResponse {
  device_pools: DevicePoolInfo[]
  total_devices: number
  total_available: number
}

interface DevicePoolInfo {
  device_model: string
  total_count: number
  available_count: number
  busy_count: number
  offline_count: number
  error_count: number
}
```

**响应示例**
```json
{
  "device_pools": [
    {
      "device_model": "RK3568",
      "total_count": 10,
      "available_count": 5,
      "busy_count": 3,
      "offline_count": 2,
      "error_count": 0
    },
    {
      "device_model": "Mate60",
      "total_count": 8,
      "available_count": 4,
      "busy_count": 2,
      "offline_count": 2,
      "error_count": 0
    }
  ],
  "total_devices": 18,
  "total_available": 9
}
```

---

### 4. 获取指定型号设备详情

**接口地址**
```
GET /api/dispatcher/device-pool/:model
```

**路径参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| model | string | 是 | 设备型号 |

**响应数据**
```typescript
interface DevicePoolDetail extends DevicePoolInfo {
  devices: Device[]
}

interface Device {
  device_id: string
  device_sn: string
  device_name?: string
  device_model?: string
  ip_address: string
  status: string
  forwarder_id?: string
}
```

**响应示例**
```json
{
  "success": true,
  "data": {
    "device_model": "RK3568",
    "total_count": 10,
    "available_count": 5,
    "busy_count": 3,
    "offline_count": 2,
    "error_count": 0,
    "devices": [
      {
        "device_id": "device_001",
        "device_sn": "SN12345678901234",
        "device_name": "测试设备-01",
        "device_model": "RK3568",
        "ip_address": "192.168.1.100",
        "status": "online",
        "forwarder_id": "forwarder_001"
      }
    ]
  }
}
```

---

### 5. 获取指定型号设备列表（分页）

**接口地址**
```
GET /api/dispatcher/device-pool/:model/devices
```

**路径参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| model | string | 是 | 设备型号 |

**请求参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| status | string | 否 | 状态过滤 |
| skip | number | 否 | 分页偏移 |
| take | number | 否 | 每页数量 |

**响应数据**
```typescript
{
  success: boolean
  devices: Device[]
  total: number
  message?: string
}
```

---

## 测试用例 API

### 基础路径
```
/api/testcases
```

### 1. 获取测试用例前缀列表

**接口地址**
```
GET /api/testcases/prefixes
```

**响应数据**
```typescript
interface PrefixResponse {
  prefixes: Prefix[]
  total: number
}

interface Prefix {
  name: string
  suite_count: number
  case_count: number
}
```

**响应示例**
```json
{
  "prefixes": [
    {
      "name": "kernel",
      "suite_count": 5,
      "case_count": 50
    },
    {
      "name": "driver",
      "suite_count": 3,
      "case_count": 30
    }
  ],
  "total": 2
}
```

---

### 2. 获取指定前缀的测试套列表

**接口地址**
```
GET /api/testcases/prefixes/:prefix/suites
```

**路径参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| prefix | string | 是 | 前缀名称 |

**响应数据**
```typescript
interface SuiteResponse {
  prefix: string
  suites: Suite[]
  total: number
}

interface Suite {
  name: string
  case_count: number
}
```

**响应示例**
```json
{
  "prefix": "kernel",
  "suites": [
    {
      "name": "kernel_function",
      "case_count": 20
    },
    {
      "name": "kernel_performance",
      "case_count": 15
    }
  ],
  "total": 2
}
```

---

### 3. 获取指定测试套的用例列表

**接口地址**
```
GET /api/testcases/suites/:suite/cases
```

**路径参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| suite | string | 是 | 测试套名称 |

**响应数据**
```typescript
interface CasesResponse {
  suite: string
  cases: CaseItem[]
  total: number
}

interface CaseItem {
  id: number
  name: string
  level: string
  owner: string
}
```

**响应示例**
```json
{
  "suite": "kernel_function",
  "cases": [
    {
      "id": 1,
      "name": "basic_test",
      "level": "P0",
      "owner": "team_kernel"
    },
    {
      "id": 2,
      "name": "advanced_test",
      "level": "P1",
      "owner": "team_kernel"
    }
  ],
  "total": 2
}
```

---

### 4. 批量获取测试用例

**接口地址**
```
GET /api/testcases/batch
```

**请求参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| prefix | string | 否 | 前缀过滤 |
| suite | string | 否 | 测试套过滤 |

**响应数据**
```typescript
interface BatchCasesResponse {
  cases: {
    id: number
    name: string
    suiteName: string
    prefix: string
  }[]
  total: number
}
```

---

### 5. 创建自定义测试用例

**接口地址**
```
POST /api/testcases/custom
```

**请求体**
```typescript
interface CreateCustomTestCaseRequest {
  name: string
  suiteName: string
  testType: string
  command: string
  description?: string
}
```

**响应数据**
```typescript
interface CustomTestCase {
  id: number
  name: string
  suite_name: string
  test_type: string
  command: string
  description?: string
  created_by?: string
  created_at: string
}
```

---

### 6. 获取自定义测试用例列表

**接口地址**
```
GET /api/testcases/custom
```

**响应数据**
```typescript
interface CustomTestCaseResponse {
  test_cases: CustomTestCase[]
  total: number
}
```

---

## 测试报告 API

### 基础路径
```
/api/test-reports
```

### 1. 获取测试报告

**接口地址**
```
GET /api/test-reports/:taskId
```

**路径参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| taskId | string | 是 | 任务ID |

**响应数据**
```typescript
interface TestReport {
  taskId: string
  taskName: string
  status: string
  category: string
  testType: string
  ohosVersion: string
  deviceSn: string
  createdAt: string
  completedAt: string
  duration: number
  
  // 测试概览
  overview: {
    totalTestCases: number
    passed: number
    failed: number
    skipped: number
    passRate: number
    panicCount?: number
    fsckFailures?: number
    consistencyCount?: number
  }
  
  // 测试服务项（按测试项分组）
  testServicesByItem: Record<string, TestServiceItem>
  
  // 测试用例列表
  testCases: TestCase[]
  
  // 基础测试结果
  baseResults: BaseTestResult[]
  
  // 性能测试结果
  perfResults: PerformanceTestResult[]
  
  // 问题列表
  issues: Issue[]
}

interface TestServiceItem {
  level1: string
  level2: string
  passed: number
  failed: number
  total: number
}

interface TestCase {
  id: string
  name: string
  testsuite: string
  status: string
  duration: number
}

interface BaseTestResult {
  id: string
  testcase: string
  result: string
  issueType?: string
  sn: string
  conclusion?: string
  testTime: number
  poweroffTimes?: number
}

interface PerformanceTestResult {
  id: string
  testcase: string
  result: string
  value?: number
  baselineValue?: number
  unit: string
  sn: string
}

interface Issue {
  id: string
  deviceSN: string
  issueType: string
  description: string
  logLink: string
  module: string
  dts: string
  confirmed: boolean
  responsibleDomain: string
  owner: string
  remark: string
}
```

---

### 2. 更新问题类型

**接口地址**
```
PUT /api/test-report/:taskId/issue/:issueId
```

**路径参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| taskId | string | 是 | 任务ID |
| issueId | string | 是 | 问题ID |

**请求体**
```typescript
{
  issueType?: string   // 问题类型
  remark?: string      // 备注
}
```

**响应数据**
```typescript
{
  success: boolean
  message: string
}
```

---

### 3. 获取测试用例历史

**接口地址**
```
GET /api/test-report/history/:testCaseName
```

**路径参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| testCaseName | string | 是 | 测试用例名称 |

**请求参数**
| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| limit | number | 否 | 返回记录数，默认 20 |

**响应数据**
```typescript
interface TestCaseHistory {
  taskId: string
  taskName: string
  testcase: string
  result: string
  testTime: number
  ohosVersion: string
  deviceSn: string
  createdAt: string
  completedAt: string
  testType: string
  log: string
  conclusion: string
  baselineValue?: number
  value?: number
  unit: string
}[]
```

---

## 通用说明

### 认证方式
所有接口都需要 JWT 认证，在请求头中添加：
```
Authorization: Bearer <token>
```

### 错误响应
当请求失败时，返回以下格式的错误信息：
```typescript
{
  statusCode: number      // HTTP 状态码
  message: string         // 错误消息
  timestamp: string       // 时间戳
  path: string           // 请求路径
  error: string          // 错误类型
}
```

### 分页说明
- `page` 从 1 开始
- `pageSize` 默认为 10
- 响应中包含 `total` 字段，表示总记录数

### 日期格式
- 日期参数：`YYYY-MM-DD`（如：2026-04-21）
- 日期时间：ISO 8601 格式（如：2026-04-21T12:00:00.000Z）

### BigInt 处理
- 数据库中的 BigInt 类型在 JSON 中会被序列化为字符串
- 前端需要使用 `BigInt()` 或 `parseInt()` 进行转换

---

## 测试数据示例

详细的测试数据示例请参考：
- [个人任务测试数据](./task-list-api.md#个人任务测试数据)
- [版本任务测试数据](./task-list-api.md#版本任务测试数据)
- [错误响应示例](./task-list-api.md#错误响应示例)

---

## API 总览

### 任务下发相关（11个接口）
1. 提交测试任务
2. 获取任务详情
3. 获取任务状态
4. 获取任务列表
5. 获取任务结果
6. 获取任务测试用例状态
7. 取消任务
8. 暂停任务
9. 继续任务
10. 获取内核压测测试统计信息
11. 清除内核压测统计缓存

### 个人任务相关（9个接口）
1. 获取个人任务列表
2. 获取个人任务详情
3. 创建个人任务
4. 更新个人任务状态
5. 更新测试服务项状态
6. 更新执行时长
7. 更新日志和报告链接
8. 获取统计信息
9. 删除个人任务

### 版本任务相关（10个接口）
1. 获取版本任务列表
2. 获取日历视图
3. 获取版本任务详情
4. 创建版本任务
5. 更新版本任务状态
6. 更新测试结果
7. 获取统计信息
8. 获取测试策略
9. 获取所有版本类型
10. 删除版本任务

### 设备管理相关（5个接口）
1. 获取本地HDC设备
2. 获取远程设备列表
3. 获取设备池统计
4. 获取指定型号设备详情
5. 获取指定型号设备列表（分页）

### 测试用例相关（6个接口）
1. 获取测试用例前缀列表
2. 获取指定前缀的测试套列表
3. 获取指定测试套的用例列表
4. 批量获取测试用例
5. 创建自定义测试用例
6. 获取自定义测试用例列表

### 测试报告相关（3个接口）
1. 获取测试报告
2. 更新问题类型
3. 获取测试用例历史

**总计：44个API接口**
