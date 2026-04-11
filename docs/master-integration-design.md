# Master 服务集成设计文档

## 1. 概述

本文档定义了后端服务与 Master 服务之间的数据联动机制，包括设备表、用例表、任务表、结果表四个核心表的同步策略和接口设计。

## 2. 核心表关系

### 2.1 表结构关系图

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              核心表关系图                                         │
└─────────────────────────────────────────────────────────────────────────────────┘

┌──────────────┐       ┌──────────────┐       ┌──────────────┐       ┌──────────────┐
│    Device    │       │   TestCase   │       │  TaskStatus  │       │  TestResult  │
│    设备表     │       │    用例表     │       │    任务表     │       │    结果表    │
└──────────────┘       └──────────────┘       └──────────────┘       └──────────────┘
       │                      │                      │                      │
       │                      │                      │                      │
       │                      │                      │                      │
       │    ┌─────────────────┼──────────────────────┼─────────────────────┘
       │    │                 │                      │
       │    │                 │                      │
       ▼    ▼                 ▼                      ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              BaseTestResult / PerformanceTestResult              │
│                              (测试结果表 - 关联设备、用例、任务)                    │
└─────────────────────────────────────────────────────────────────────────────────┘

关联关系：
- TaskStatus.deviceIdArray[] ──> Device.id (多对多)
- BaseTestResult.task ──> TaskStatus.id (多对一)
- BaseTestResult.sn ──> Device.sn (多对一)
- BaseTestResult.testcaseId ──> TestCase.id (多对一)
- PerformanceTestResult.task ──> TaskStatus.id (多对一)
- PerformanceTestResult.sn ──> Device.sn (多对一)
- PerformanceTestResult.testcaseId ──> TestCase.id (多对一)
```

### 2.2 表字段说明

#### 2.2.1 Device 设备表

| 字段 | 类型 | 说明 | Master 同步 |
|------|------|------|------------|
| id | BigInt | 主键 | - |
| sn | String | 设备序列号（唯一） | ✅ |
| executor | String | 执行机IP | ✅ |
| status | DeviceStatus | 设备状态 | ✅ |
| deviceModel | String | 设备型号 | ✅ |
| deviceName | String | 设备名称 | ✅ |
| batteryLevel | Int | 电量 | ✅ |
| ohosVersion | String | 系统版本 | ✅ |
| internalVersion | String | 内部版本 | ✅ |

#### 2.2.2 TestCase 用例表

| 字段 | 类型 | 说明 | Master 同步 |
|------|------|------|------------|
| id | BigInt | 主键 | - |
| name | String | 用例名称 | ❌ (本地管理) |
| suiteName | String | 套件名称 | ❌ |
| testType | TestType | 测试类型 | ❌ |
| command | String | 测试命令 | ❌ |
| owner | String | 所有者 | ❌ |

#### 2.2.3 TaskStatus 任务表

| 字段 | 类型 | 说明 | Master 同步 |
|------|------|------|------------|
| id | BigInt | 主键 | - |
| taskId | String | 任务唯一标识 | - |
| taskName | String | 任务名称 | ❌ |
| status | TaskStatusEnum | 任务状态 | ✅ |
| testType | TestType | 测试类型 | ❌ |
| deviceIdArray | BigInt[] | 关联设备ID | ✅ |
| testServices | Json | 测试服务配置 | ✅ |
| tasklogLinks | Json | 日志链接 | ✅ |
| taskreportLinks | Json | 报告链接 | ✅ |
| progress | Json | 进度 | ✅ |
| currentTest | Json | 当前测试 | ✅ |
| submittedAt | DateTime | 提交时间 | - |
| completedAt | DateTime | 完成时间 | ✅ |
| cancelledAt | DateTime | 取消时间 | ✅ |

#### 2.2.4 BaseTestResult 基础测试结果表

| 字段 | 类型 | 说明 | Master 同步 |
|------|------|------|------------|
| id | BigInt | 主键 | - |
| task | BigInt | 关联任务ID | ✅ |
| sn | String | 设备SN | ✅ |
| testcaseId | BigInt | 用例ID | ✅ |
| testsuite | String | 测试套件 | ✅ |
| testcase | String | 测试用例 | ✅ |
| result | TestResultType | 测试结果 | ✅ |
| startTime | DateTime | 开始时间 | ✅ |
| testTime | Int | 测试时长 | ✅ |
| log | String | 日志链接 | ✅ |
| conclusion | String | 分析结论 | ✅ |
| issueType | IssueType | 问题类型 | ✅ |
| dts | String | DTS单号 | ✅ |

---

## 3. Master 回调接口设计

### 3.1 任务状态回调（扩展版）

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
    ],
    "XTS": [
      { "name": "xts_test_1", "status": "FINISHED", "duration": 600 }
    ]
  },
  
  "logLinks": {
    "main": "http://10.30.221.182/robot/task_001/main.log",
    "error": "http://10.30.221.182/robot/task_001/error.log",
    "device": "http://10.30.221.182/robot/task_001/device.log",
    "hilog": "http://10.30.221.182/robot/task_001/hilog.log"
  },
  
  "reportLinks": {
    "html": "http://10.30.221.182/robot/task_001/report.html",
    "junit": "http://10.30.221.182/robot/task_001/junit.xml",
    "json": "http://10.30.221.182/robot/task_001/report.json"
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
        "log": "http://10.30.221.182/robot/task_001/case_001.log",
        "message": "",
        "dts": ""
      },
      {
        "testcaseId": 1002,
        "testsuite": "suite/function",
        "testcase": "test_case_002",
        "result": "FAIL",
        "startTime": "2024-01-01T10:02:00Z",
        "testTime": 60,
        "log": "http://10.30.221.182/robot/task_001/case_002.log",
        "message": "断言失败: 期望值 1, 实际值 0",
        "conclusion": "版本问题",
        "issueType": "VERSION",
        "dts": "DTS202401010001"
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

### 3.2 设备状态回调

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

### 3.3 任务进度回调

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

---

## 4. 后端处理逻辑设计

### 4.1 回调处理服务架构

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              回调处理服务架构                                     │
└─────────────────────────────────────────────────────────────────────────────────┘

                              ┌──────────────────┐
                              │   Master 服务    │
                              └────────┬─────────┘
                                       │
                                       │ HTTP Callback
                                       ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              CallbackController                                  │
│  POST /dispatcher/callback/result                                                │
│  POST /dispatcher/callback/device                                                │
│  POST /dispatcher/callback/progress                                              │
└─────────────────────────────────────┬───────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│                              CallbackService                                     │
│  - handleTaskCallback()      处理任务回调                                        │
│  - handleDeviceCallback()    处理设备回调                                        │
│  - handleProgressCallback()  处理进度回调                                        │
└─────────────────────────────────────┬───────────────────────────────────────────┘
                                      │
          ┌───────────────────────────┼───────────────────────────┐
          │                           │                           │
          ▼                           ▼                           ▼
┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐
│ TaskSyncService  │     │ DeviceSyncService│     │ ResultSyncService│
│  任务同步服务     │     │  设备同步服务     │     │  结果同步服务     │
└────────┬─────────┘     └────────┬─────────┘     └────────┬─────────┘
         │                        │                        │
         │                        │                        │
         ▼                        ▼                        ▼
┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐
│   TaskStatus     │     │     Device       │     │  TestResult      │
│     任务表        │     │     设备表        │     │    结果表        │
└──────────────────┘     └──────────────────┘     └──────────────────┘
```

### 4.2 数据同步流程

#### 4.2.1 任务状态变更流程

```
┌─────────────────────────────────────────────────────────────────────────────────┐
│                           任务状态变更数据流                                      │
└─────────────────────────────────────────────────────────────────────────────────┘

Master 回调
     │
     ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│ 1. 解析回调数据                                                                   │
│    - taskId, status, progress, message                                           │
│    - deviceInfo, testServices, logLinks, reportLinks                             │
│    - result (testCaseResults, performanceResults)                                │
└─────────────────────────────────────────────────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│ 2. 更新任务表 (TaskStatus)                                                        │
│    - status, progress, message, currentTest                                      │
│    - testServices, tasklogLinks, taskreportLinks                                 │
│    - completedAt / cancelledAt                                                   │
└─────────────────────────────────────────────────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│ 3. 更新设备表 (Device)                                                            │
│    - 根据 deviceInfo.sn 查找或创建设备                                            │
│    - 更新 status, batteryLevel, ohosVersion, internalVersion                     │
│    - 更新 executor (执行机IP)                                                     │
└─────────────────────────────────────────────────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│ 4. 写入测试结果表 (BaseTestResult / PerformanceTestResult)                        │
│    - 遍历 result.testCaseResults                                                 │
│    - 根据 testcase 名称查找或创建 TestCase 记录                                   │
│    - 写入 BaseTestResult 记录                                                    │
│    - 遍历 performanceResults 写入 PerformanceTestResult                          │
└─────────────────────────────────────────────────────────────────────────────────┘
     │
     ▼
┌─────────────────────────────────────────────────────────────────────────────────┐
│ 5. 发送前端通知 (WebSocket)                                                       │
│    - 任务状态变更通知                                                             │
│    - 设备状态变更通知                                                             │
│    - 测试结果更新通知                                                             │
└─────────────────────────────────────────────────────────────────────────────────┘
```

---

## 5. 接口详细设计

### 5.1 任务回调接口

#### 5.1.1 接口定义

| 项目 | 说明 |
|------|------|
| URL | `POST /dispatcher/callback/result` |
| Content-Type | `application/json` |
| 认证 | 可选（建议添加签名验证） |

#### 5.1.2 请求参数

```typescript
interface TaskCallbackRequest {
  taskId: string | number;
  status: TaskStatusEnum;
  progress?: number;
  message?: string;
  
  deviceInfo?: {
    deviceId: string;
    deviceSn: string;
    deviceModel: string;
    status: DeviceStatus;
    batteryLevel?: number;
    ohosVersion?: string;
    internalVersion?: string;
    executor?: string;
  };
  
  testServices?: Record<string, TestServiceItem[]>;
  
  logLinks?: Record<string, string>;
  reportLinks?: Record<string, string>;
  
  result?: {
    passed: number;
    failed: number;
    skipped?: number;
    total: number;
    duration?: number;
    testCaseResults: TestCaseResult[];
  };
  
  performanceResults?: PerformanceResult[];
  
  supertestTaskId?: string;
  completedAt?: string;
}

interface TestServiceItem {
  name: string;
  status: TestServiceStatus;
  duration?: number;
  error?: string;
  progress?: number;
}

interface TestCaseResult {
  testcaseId?: number;
  testsuite: string;
  testcase: string;
  result: TestResultType;
  startTime?: string;
  testTime?: number;
  log?: string;
  message?: string;
  conclusion?: string;
  issueType?: IssueType;
  dts?: string;
}

interface PerformanceResult {
  testcaseId?: number;
  testcase: string;
  result: TestResultType;
  value: number;
  unit: string;
  dts?: string;
}
```

#### 5.1.3 响应格式

```json
{
  "success": true,
  "message": "回调处理成功",
  "data": {
    "taskId": "task_123456",
    "status": "COMPLETED",
    "deviceUpdated": true,
    "resultsCreated": 13,
    "performanceResultsCreated": 1
  }
}
```

### 5.2 设备回调接口

#### 5.2.1 接口定义

| 项目 | 说明 |
|------|------|
| URL | `POST /dispatcher/callback/device` |
| Content-Type | `application/json` |

#### 5.2.2 请求参数

```typescript
interface DeviceCallbackRequest {
  deviceSn: string;
  deviceModel?: string;
  status: DeviceStatus;
  taskId?: string;
  batteryLevel?: number;
  ohosVersion?: string;
  internalVersion?: string;
  executor?: string;
  message?: string;
}
```

#### 5.2.3 响应格式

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

### 5.3 进度回调接口

#### 5.3.1 接口定义

| 项目 | 说明 |
|------|------|
| URL | `POST /dispatcher/callback/progress` |
| Content-Type | `application/json` |

#### 5.3.2 请求参数

```typescript
interface ProgressCallbackRequest {
  taskId: string | number;
  progress: number;
  currentTest?: {
    suite: string;
    case: string;
    status: string;
  };
  message?: string;
  testServices?: Record<string, TestServiceItem[]>;
}
```

---

## 6. 后端服务实现

### 6.1 CallbackService 扩展

```typescript
@Injectable()
export class CallbackService {
  constructor(
    private readonly taskStatusService: TaskStatusService,
    private readonly deviceSyncService: DeviceSyncService,
    private readonly resultSyncService: ResultSyncService,
    private readonly websocketGateway: WebSocketGateway,
  ) {}

  async handleTaskCallback(taskId: string | number, data: TaskCallbackRequest) {
    this.logger.log(`[handleTaskCallback] 收到任务回调, taskId: ${taskId}`);
    
    // 1. 查找任务
    let task;
    if (typeof taskId === 'string') {
      task = await this.taskStatusService.findByTaskId(taskId);
    } else {
      task = await this.taskStatusService.findOne(taskId);
    }
    
    if (!task) {
      this.logger.warn(`[handleTaskCallback] 任务不存在, taskId: ${taskId}`);
      return { success: false, message: 'Task not found' };
    }

    // 2. 更新任务状态
    const updateData: any = {
      status: data.status,
      progress: data.progress,
      message: data.message,
      currentTest: data.currentTest,
    };

    // 3. 更新测试服务状态
    if (data.testServices) {
      updateData.testServices = data.testServices;
    }

    // 4. 任务结束时处理
    if (['COMPLETED', 'FAILED', 'CANCELLED'].includes(data.status)) {
      updateData.completedAt = data.completedAt || new Date();
      
      // 更新日志链接
      if (data.logLinks) {
        updateData.tasklogLinks = data.logLinks;
      }
      
      // 更新报告链接
      if (data.reportLinks) {
        updateData.taskreportLinks = data.reportLinks;
      }
    }

    await this.taskStatusService.update(task.id, updateData);

    // 5. 更新设备信息
    let deviceUpdated = false;
    if (data.deviceInfo) {
      deviceUpdated = await this.deviceSyncService.syncDeviceFromCallback(data.deviceInfo);
    }

    // 6. 写入测试结果
    let resultsCreated = 0;
    let performanceResultsCreated = 0;
    
    if (data.result?.testCaseResults) {
      resultsCreated = await this.resultSyncService.saveBaseTestResults(
        task.id,
        data.result.testCaseResults,
        data.deviceInfo?.deviceSn
      );
    }
    
    if (data.performanceResults) {
      performanceResultsCreated = await this.resultSyncService.savePerformanceResults(
        task.id,
        data.performanceResults,
        data.deviceInfo?.deviceSn
      );
    }

    // 7. 发送 WebSocket 通知
    await this.websocketGateway.sendTaskUpdate(task.id, {
      status: data.status,
      progress: data.progress,
      message: data.message,
    });

    return {
      success: true,
      message: '回调处理成功',
      data: {
        taskId: task.id,
        status: data.status,
        deviceUpdated,
        resultsCreated,
        performanceResultsCreated,
      },
    };
  }

  async handleDeviceCallback(data: DeviceCallbackRequest) {
    this.logger.log(`[handleDeviceCallback] 收到设备回调, deviceSn: ${data.deviceSn}`);
    
    const updated = await this.deviceSyncService.syncDeviceFromCallback({
      deviceSn: data.deviceSn,
      deviceModel: data.deviceModel,
      status: data.status,
      batteryLevel: data.batteryLevel,
      ohosVersion: data.ohosVersion,
      internalVersion: data.internalVersion,
      executor: data.executor,
    });

    // 发送 WebSocket 通知
    await this.websocketGateway.sendDeviceUpdate(data.deviceSn, {
      status: data.status,
      taskId: data.taskId,
    });

    return {
      success: true,
      message: '设备状态更新成功',
      data: {
        deviceSn: data.deviceSn,
        status: data.status,
        taskId: data.taskId,
      },
    };
  }

  async handleProgressCallback(data: ProgressCallbackRequest) {
    this.logger.log(`[handleProgressCallback] 收到进度回调, taskId: ${data.taskId}`);
    
    const task = await this.taskStatusService.findByTaskId(String(data.taskId));
    if (!task) {
      return { success: false, message: 'Task not found' };
    }

    const updateData: any = {
      progress: data.progress,
      currentTest: data.currentTest,
      message: data.message,
    };

    if (data.testServices) {
      updateData.testServices = data.testServices;
    }

    await this.taskStatusService.update(task.id, updateData);

    // 发送 WebSocket 通知
    await this.websocketGateway.sendProgressUpdate(task.id, {
      progress: data.progress,
      currentTest: data.currentTest,
      testServices: data.testServices,
    });

    return { success: true, message: '进度更新成功' };
  }
}
```

### 6.2 ResultSyncService 新增服务

```typescript
@Injectable()
export class ResultSyncService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly testcaseService: TestcaseService,
  ) {}

  async saveBaseTestResults(
    taskId: number,
    results: TestCaseResult[],
    deviceSn?: string
  ): Promise<number> {
    let created = 0;

    for (const result of results) {
      // 查找或创建测试用例
      let testcaseId = result.testcaseId;
      if (!testcaseId) {
        const testcase = await this.findOrCreateTestCase(
          result.testsuite,
          result.testcase
        );
        testcaseId = testcase.id;
      }

      // 写入测试结果
      await this.prisma.baseTestResult.create({
        data: {
          task: taskId,
          version: '',
          deviceType: '',
          sn: deviceSn || '',
          testcaseId: testcaseId,
          testsuite: result.testsuite,
          testcase: result.testcase,
          log: result.log,
          startTime: result.startTime ? new Date(result.startTime) : new Date(),
          testTime: result.testTime || 0,
          poweroffTimes: 0,
          result: result.result as any,
          conclusion: result.conclusion,
          issueType: result.issueType as any,
          dts: result.dts,
          module: 'FUNCTION' as any,
        },
      });
      created++;
    }

    return created;
  }

  async savePerformanceResults(
    taskId: number,
    results: PerformanceResult[],
    deviceSn?: string
  ): Promise<number> {
    let created = 0;

    for (const result of results) {
      let testcaseId = result.testcaseId;
      if (!testcaseId) {
        const testcase = await this.findOrCreateTestCase(
          'performance',
          result.testcase
        );
        testcaseId = testcase.id;
      }

      await this.prisma.performanceTestResult.create({
        data: {
          task: taskId,
          version: '',
          deviceType: '',
          sn: deviceSn || '',
          testcaseId: testcaseId,
          testcase: result.testcase,
          result: result.result as any,
          unit: result.unit,
          dts: result.dts,
          module: 'BENCHMARK' as any,
        },
      });
      created++;
    }

    return created;
  }

  private async findOrCreateTestCase(suiteName: string, name: string) {
    let testcase = await this.prisma.testCase.findFirst({
      where: { suiteName, name },
    });

    if (!testcase) {
      testcase = await this.prisma.testCase.create({
        data: {
          name,
          suiteName,
          testType: 'CIDA',
          auto: false,
        },
      });
    }

    return testcase;
  }
}
```

---

## 7. 数据同步策略

### 7.1 设备同步策略

| 场景 | 触发条件 | 同步操作 |
|------|---------|---------|
| 任务开始 | Master 分配设备 | 创建/更新设备，状态设为 BUSY |
| 任务结束 | 任务回调 COMPLETED/FAILED | 更新设备状态为 NORMAL |
| 设备回调 | 设备状态变化 | 更新设备状态、电量、版本信息 |
| 心跳超时 | 设备无心跳 | 设备状态设为 OFFLINE |

### 7.2 任务同步策略

| 场景 | 触发条件 | 同步操作 |
|------|---------|---------|
| 任务创建 | 前端提交任务 | 创建任务记录，状态 CREATED |
| 任务提交 | 提交到 Master | 状态更新为 PENDING |
| 任务开始 | Master 开始执行 | 状态更新为 RUNNING |
| 任务进度 | 进度回调 | 更新 progress, currentTest |
| 任务结束 | 结果回调 | 状态更新为 COMPLETED/FAILED，写入结果 |

### 7.3 结果同步策略

| 场景 | 触发条件 | 同步操作 |
|------|---------|---------|
| 任务完成 | 结果回调 | 批量写入 BaseTestResult |
| 性能测试完成 | 性能结果回调 | 批量写入 PerformanceTestResult |
| 用例不存在 | 结果中的用例不存在 | 自动创建 TestCase 记录 |

---

## 8. 错误处理

### 8.1 错误码定义

| 错误码 | 说明 | 处理建议 |
|--------|------|---------|
| `TASK_NOT_FOUND` | 任务不存在 | 检查 taskId 是否正确 |
| `DEVICE_NOT_FOUND` | 设备不存在 | 自动创建设备记录 |
| `INVALID_STATUS` | 无效的状态值 | 检查状态枚举值 |
| `DATABASE_ERROR` | 数据库错误 | 重试或记录日志 |
| `VALIDATION_ERROR` | 数据验证失败 | 检查请求参数格式 |

### 8.2 重试机制

- 回调接口失败时，Master 应实现重试机制
- 建议重试间隔：1s, 5s, 30s, 5min, 30min
- 最大重试次数：5 次

---

## 9. 安全设计

### 9.1 回调签名验证

```typescript
// Master 发送回调时添加签名
const signature = crypto
  .createHmac('sha256', SECRET_KEY)
  .update(JSON.stringify(payload))
  .digest('hex');

// 后端验证签名
const expectedSignature = crypto
  .createHmac('sha256', SECRET_KEY)
  .update(JSON.stringify(payload))
  .digest('hex');

if (signature !== expectedSignature) {
  throw new UnauthorizedException('Invalid signature');
}
```

### 9.2 IP 白名单

```typescript
// 只允许 Master 服务 IP 访问回调接口
const ALLOWED_IPS = [
  '10.30.221.182',
  '10.30.221.183',
];

@UseGuards(IpWhitelistGuard)
@Post('callback/result')
async receiveTaskResult(@Body() data: TaskCallbackDto, @Ip() ip: string) {
  // ...
}
```

---

## 10. 监控与日志

### 10.1 关键指标

| 指标 | 说明 | 告警阈值 |
|------|------|---------|
| `callback_latency` | 回调处理延迟 | > 5s |
| `callback_error_rate` | 回调错误率 | > 1% |
| `device_sync_failure` | 设备同步失败次数 | > 10/min |
| `result_write_latency` | 结果写入延迟 | > 3s |

### 10.2 日志格式

```json
{
  "timestamp": "2024-01-01T10:00:00.000Z",
  "level": "INFO",
  "service": "CallbackService",
  "action": "handleTaskCallback",
  "taskId": "task_123456",
  "status": "COMPLETED",
  "duration": 150,
  "deviceUpdated": true,
  "resultsCreated": 13
}
```

---

## 11. 状态映射

### 11.1 Master 状态与数据库状态映射

Master 服务返回的任务状态与数据库枚举值需要进行转换：

| Master 状态 | 数据库枚举 | 说明 |
|------------|-----------|------|
| pending | PENDING | 待处理 |
| assigned | SCHEDULED | 已分配/已调度 |
| running | RUNNING | 运行中 |
| paused | QUEUED | 暂停/排队中 |
| completed | COMPLETED | 已完成 |
| failed | FAILED | 失败 |
| cancelled | CANCELLED | 已取消 |
| expired | ERROR | 过期/错误 |

### 11.2 状态映射实现

```typescript
// backend/src/dispatcher/status-mapper.ts

export type MasterTaskStatus = 'pending' | 'assigned' | 'running' | 'paused' | 'completed' | 'failed' | 'cancelled' | 'expired';

export type DbTaskStatus = 'CREATED' | 'PENDING' | 'QUEUED' | 'SCHEDULED' | 'RUNNING' | 'TERMINATED' | 'COMPLETED' | 'FAILED' | 'CANCELLED' | 'ERROR';

const MASTER_TO_DB_STATUS_MAP: Record<MasterTaskStatus, DbTaskStatus> = {
  pending: 'PENDING',
  assigned: 'SCHEDULED',
  running: 'RUNNING',
  paused: 'QUEUED',
  completed: 'COMPLETED',
  failed: 'FAILED',
  cancelled: 'CANCELLED',
  expired: 'ERROR',
};

export function mapMasterStatusToDb(masterStatus: string): DbTaskStatus {
  // 如果已经是数据库状态，直接返回
  if (DB_STATUS_VALUES.has(masterStatus.toUpperCase())) {
    return masterStatus.toUpperCase() as DbTaskStatus;
  }

  // 转换 Master 状态
  const normalizedStatus = masterStatus.toLowerCase() as MasterTaskStatus;
  if (MASTER_TO_DB_STATUS_MAP[normalizedStatus]) {
    return MASTER_TO_DB_STATUS_MAP[normalizedStatus];
  }

  // 未知状态默认返回 ERROR
  return 'ERROR';
}
```

---

## 12. 数据同步服务

### 12.1 DataSyncService 概述

`DataSyncService` 是统一的数据同步服务，负责从 Master 同步所有数据到数据库。

### 12.2 数据同步时机

| 数据类型 | 同步时机 | 存储位置 |
|---------|---------|---------|
| 状态、进度、消息 | 实时同步 | TaskStatus 表字段 |
| 设备信息 | 实时同步 | TaskStatus.forwarder (JSON) |
| 测试用例 | 实时同步 | TaskStatus.testResults (JSON) |
| 日志链接 | 实时同步 | TaskStatus.tasklogLinks / logLink |
| 报告链接 | 任务结束时同步 | TaskStatus.taskreportLinks |
| 完成时间 | 任务结束时同步 | TaskStatus.completedAt |

### 12.3 Master 数据格式

Master 返回的数据可能包含以下字段：

```typescript
interface MasterTaskData {
  // 状态信息
  status?: string;           // 任务状态
  progress?: number;         // 进度百分比
  message?: string;          // 消息
  currentTest?: any;         // 当前测试
  testServices?: any;        // 测试服务

  // 设备信息（多种格式）
  deviceInfo?: {
    deviceSn?: string;
    deviceId?: string;
    deviceIp?: string;
    deviceModel?: string;
    ohosVersion?: string;
  };
  device?: { ... };          // 同 deviceInfo

  // args 字段（重要！）
  args?: {
    device_sn?: string;      // 设备SN
    device_ip?: string;      // 设备IP
    test_cases?: string[];   // 测试用例列表
    log_links?: object;      // 日志链接
    log_link?: string;       // 单个日志链接
  };

  // 日志链接
  logLinks?: Record<string, string>;  // 日志链接对象
  log_link?: string;                   // 单个日志链接

  // 报告链接
  reportLinks?: Record<string, string>;

  // 测试结果
  result?: {
    passed?: number;
    failed?: number;
    total?: number;
    testCases?: string[];
  };

  // 时间
  submittedAt?: string;
  completedAt?: string;
}
```

### 12.4 数据解析优先级

数据解析按以下优先级进行：

1. **根级别字段**：`deviceSn`, `device_sn`, `logLinks` 等
2. **args 字段**：`args.device_sn`, `args.test_cases` 等
3. **嵌套对象**：`deviceInfo.deviceSn`, `device.deviceSn` 等

### 12.5 数据存储位置

| 数据 | 数据库字段 | 格式 |
|------|-----------|------|
| 设备SN | forwarder.deviceSn | string |
| 设备ID | forwarder.deviceId | string |
| 设备IP | forwarder.deviceIp | string |
| 设备型号 | forwarder.deviceModel | string |
| 系统版本 | forwarder.ohosVersion | string |
| 测试用例 | testResults.testCases | string[] |
| 用例数量 | testResults.total | number |
| 日志链接 | tasklogLinks 或 logLink | object 或 string |
| 报告链接 | taskreportLinks | object |

### 12.6 返回数据格式

`formatTaskForResponse` 方法返回的数据同时支持驼峰和下划线命名：

```typescript
{
  // 任务基本信息
  task_id: number,
  taskId: string,
  taskName: string,
  status: string,

  // 设备信息（从 forwarder 解析）
  deviceSn: string,
  device_sn: string,
  deviceId: string,
  deviceIp: string,
  device_ip: string,
  deviceModel: string,
  ohosVersion: string,
  forwarder: { deviceSn, deviceId, deviceIp, ... },

  // 测试信息（从 testResults 解析）
  testCases: string[],
  test_cases: string[],
  testCaseCount: number,
  testResults: { testCases, total, ... },

  // 日志链接
  logLinks: { main: string },
  log_links: { main: string },

  // 报告链接
  reportLinks: { html: string },

  // 时间
  created_at: Date,
  createdAt: Date,
  completed_at: Date,
  completedAt: Date,
}
```

---

## 13. 变更记录

| 版本 | 日期 | 变更内容 | 作者 |
|------|------|---------|------|
| 1.0 | 2024-01-01 | 初始版本 | - |
| 1.1 | 2024-01-02 | 新增性能测试结果同步 | - |
| 1.2 | 2024-01-03 | 新增状态映射章节 | - |
| 1.3 | 2024-01-04 | 新增数据同步服务章节，支持 args 字段解析 | - |
