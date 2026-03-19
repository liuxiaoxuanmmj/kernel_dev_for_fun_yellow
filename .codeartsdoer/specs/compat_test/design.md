# **技术设计文档**

## **1. 技术架构**

### **1.1 整体架构**

本系统采用前后端分离架构，基于现有的 NestJS + React + PostgreSQL 技术栈进行扩展。

```
┌─────────────────────────────────────────────────────────────┐
│                      前端层 (Frontend)                       │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  React + TypeScript + Ant Design + Vite                │  │
│  │  - 兼容性测试智能体页面组件                              │  │
│  │  - 消息通知组件                                        │  │
│  │  - WebSocket 客户端                                    │  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │ HTTP/WS
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                      后端层 (Backend)                        │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  NestJS + TypeScript                                   │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌──────────────┐  │  │
│  │  │ CompatTest  │  │  Result     │  │ Notification │  │  │
│  │  │  Controller │  │  Controller │  │  Controller  │  │  │
│  │  └─────────────┘  └─────────────┘  └──────────────┘  │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌──────────────┐  │  │
│  │  │ CompatTest  │  │  Result     │  │ Notification │  │  │
│  │  │   Service   │  │   Service   │  │   Service    │  │  │
│  │  └─────────────┘  └─────────────┘  └──────────────┘  │  │
│  │  ┌─────────────┐  ┌─────────────┐  ┌──────────────┐  │  │
│  │  │ CompatTest  │  │  Result     │  │ Notification │  │  │
│  │  │  Repository │  │  Repository │  │  Repository  │  │  │
│  │  └─────────────┘  └─────────────┘  └──────────────┘  │  │
│  │  ┌─────────────┐  ┌─────────────┐                      │  │
│  │  │ WebSocket   │  │  Prisma ORM │                      │  │
│  │  │   Gateway   │  │   Client    │                      │  │
│  │  └─────────────┘  └─────────────┘                      │  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
                              │
                              ▼
┌─────────────────────────────────────────────────────────────┐
│                    数据存储层 (Data Layer)                    │
│  ┌───────────────────────────────────────────────────────┐  │
│  │  PostgreSQL 数据库                                      │  │
│  │  - compat_test_tasks (智能体任务表)                     │  │
│  │  - compat_test_results (测试结果记录表)                 │  │
│  │  - compat_test_notifications (通知记录表)               │  │
│  └───────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────┘
```

### **1.2 技术选型**

| 层级 | 技术选型 | 说明 |
|------|---------|------|
| 前端框架 | React 19 + TypeScript | 组件化开发，类型安全 |
| UI 组件库 | Ant Design 6 | 企业级 UI 组件库 |
| 构建工具 | Vite 7 | 快速的开发构建工具 |
| HTTP 客户端 | Axios | Promise based HTTP client |
| WebSocket | 原生 WebSocket API | 实时通信 |
| 后端框架 | NestJS 11 | 企业级 Node.js 框架 |
| ORM | Prisma 5 | 类型安全的数据库访问 |
| 数据库 | PostgreSQL | 关系型数据库 |
| 认证 | JWT + Passport | 用户认证授权 |
| 日志 | Winston | 结构化日志 |

## **2. 数据库设计**

### **2.1 数据模型**

#### **2.1.1 智能体任务表 (compat_test_tasks)**

```prisma
model CompatTestTask {
  id               BigInt          @id @default(autoincrement())
  taskId           String          @unique @map("task_id")
  agentType        AgentType       @map("agent_type") // 智能体类型：GENERATE, CHECK, FIX
  deviceId         String?         @map("device_id") // 设备ID
  serverId         String?         @map("server_id") // 运行服务器ID
  version          String?         // 版本号
  status           TaskStatusEnum  @default(CREATED) @map("status")
  progress         Json?           // 任务进度信息
  errorMessage     String?         @db.Text @map("error_message")
  createdBy        String          @map("created_by") // 创建人邮箱
  createdAt        DateTime        @default(now()) @map("created_at")
  updatedAt        DateTime        @updatedAt @map("updated_at")
  submittedAt      DateTime?       @map("submitted_at")
  completedAt      DateTime?       @map("completed_at")

  // 关联关系
  CompatTestResult CompatTestResult[] // 关联的测试结果

  // 索引
  @@index([taskId])
  @@index([agentType])
  @@index([status])
  @@index([createdBy])
  @@map("compat_test_tasks")
}

// 智能体类型枚举
enum AgentType {
  GENERATE // 生成阶段
  CHECK    // 检查阶段
  FIX      // 修复阶段
}
```

#### **2.1.2 测试结果记录表 (compat_test_results)**

```prisma
model CompatTestResult {
  id               BigInt      @id @default(autoincrement())
  taskId           String      @map("task_id") // 关联的智能体任务ID
  time             DateTime    @map("time") // 执行时间
  stage            String      @map("stage") // 执行阶段：fix issue, generate, review
  testcases        String      @map("testcases") // 测试用例名称
  testcasePath     String      @map("testcase_path") // 测试用例相对路径
  summary          String      @map("summary") // 执行结果摘要
  detail           String?     @db.Text @map("detail") // 执行结果详细信息
  createdAt        DateTime    @default(now()) @map("created_at")

  // 关联关系
  CompatTestTask   CompatTestTask @relation(fields: [taskId], references: [taskId], onDelete: Cascade)

  // 索引
  @@index([taskId])
  @@index([time])
  @@index([stage])
  @@map("compat_test_results")
}
```

#### **2.1.3 通知记录表 (compat_test_notifications)**

```prisma
model CompatTestNotification {
  id               BigInt      @id @default(autoincrement())
  resultId         BigInt      @map("result_id") // 关联的测试结果ID
  userId           String      @map("user_id") // 接收通知的用户邮箱
  content          String      @db.Text @map("content") // 通知内容
  isRead           Boolean     @default(false) @map("is_read") // 是否已读
  readAt           DateTime?   @map("read_at") // 阅读时间
  createdAt        DateTime    @default(now()) @map("created_at")

  // 关联关系
  CompatTestResult CompatTestResult @relation(fields: [resultId], references: [id], onDelete: Cascade)
  User             User @relation(fields: [userId], references: [email], onDelete: Cascade)

  // 索引
  @@index([userId])
  @@index([isRead])
  @@index([createdAt])
  @@map("compat_test_notifications")
}
```

### **2.2 数据库迁移**

```bash
# 生成 Prisma Client
npx prisma generate

# 创建并应用迁移
npx prisma migrate dev --name add_compat_test_tables
```

## **3. API 接口设计**

### **3.1 智能体任务管理接口**

#### **3.1.1 创建智能体任务**

```typescript
POST /api/compat-test/tasks

Request Headers:
  Authorization: Bearer <jwt_token>

Request Body:
{
  "agentType": "GENERATE" | "CHECK" | "FIX",
  "deviceId": "string",
  "serverId": "string",
  "version": "string"
}

Response 200:
{
  "success": true,
  "data": {
    "taskId": "uuid",
    "agentType": "GENERATE",
    "deviceId": "string",
    "serverId": "string",
    "version": "string",
    "status": "PENDING",
    "createdAt": "2026-03-19T16:30:00.000Z"
  }
}

Response 400:
{
  "success": false,
  "error": {
    "code": "INVALID_PARAMS",
    "message": "参数验证失败"
  }
}

Response 500:
{
  "success": false,
  "error": {
    "code": "SERVER_ERROR",
    "message": "服务器内部错误"
  }
}
```

#### **3.1.2 查询任务状态**

```typescript
GET /api/compat-test/tasks/:taskId

Request Headers:
  Authorization: Bearer <jwt_token>

Response 200:
{
  "success": true,
  "data": {
    "taskId": "uuid",
    "agentType": "GENERATE",
    "deviceId": "string",
    "serverId": "string",
    "version": "string",
    "status": "RUNNING",
    "progress": {
      "stage": "generate",
      "percentage": 50
    },
    "createdAt": "2026-03-19T16:30:00.000Z",
    "updatedAt": "2026-03-19T16:35:00.000Z"
  }
}
```

#### **3.1.3 查询任务列表**

```typescript
GET /api/compat-test/tasks?agentType=GENERATE&status=RUNNING&page=1&limit=20

Request Headers:
  Authorization: Bearer <jwt_token>

Response 200:
{
  "success": true,
  "data": {
    "items": [
      {
        "taskId": "uuid",
        "agentType": "GENERATE",
        "deviceId": "string",
        "serverId": "string",
        "version": "string",
        "status": "RUNNING",
        "createdAt": "2026-03-19T16:30:00.000Z"
      }
    ],
    "total": 100,
    "page": 1,
    "limit": 20
  }
}
```

### **3.2 测试结果接收接口**

#### **3.2.1 接收智能体运行结果**

```typescript
POST /api/compat-test/results

Request Headers:
  Content-Type: application/json
  X-API-Key: <api_key> // 外部系统认证

Request Body:
{
  "taskId": "uuid",
  "time": "2026-03-19 16:30:00",
  "stage": "generate",
  "testcases": "test_example_001",
  "testcasePath": "tests/compatibility/test_example_001.test.ts",
  "summary": "生成成功",
  "detail": "成功生成测试用例，包含5个测试场景"
}

Response 200:
{
  "success": true,
  "data": {
    "resultId": 1,
    "taskId": "uuid",
    "time": "2026-03-19T16:30:00.000Z",
    "stage": "generate"
  }
}

Response 400:
{
  "success": false,
  "error": {
    "code": "INVALID_DATA",
    "message": "数据格式错误：缺少必填字段 testcases"
  }
}

Response 500:
{
  "success": false,
  "error": {
    "code": "DATABASE_ERROR",
    "message": "数据库存储失败"
  }
}
```

### **3.3 消息通知接口**

#### **3.3.1 查询通知列表**

```typescript
GET /api/compat-test/notifications?isRead=false&page=1&limit=10

Request Headers:
  Authorization: Bearer <jwt_token>

Response 200:
{
  "success": true,
  "data": {
    "items": [
      {
        "id": 1,
        "resultId": 1,
        "content": "智能体任务完成：生成阶段 - test_example_001",
        "isRead": false,
        "createdAt": "2026-03-19T16:30:00.000Z"
      }
    ],
    "total": 50,
    "unreadCount": 10,
    "page": 1,
    "limit": 10
  }
}
```

#### **3.3.2 标记通知为已读**

```typescript
PATCH /api/compat-test/notifications/:id/read

Request Headers:
  Authorization: Bearer <jwt_token>

Response 200:
{
  "success": true,
  "data": {
    "id": 1,
    "isRead": true,
    "readAt": "2026-03-19T16:35:00.000Z"
  }
}
```

#### **3.3.3 批量标记通知为已读**

```typescript
PATCH /api/compat-test/notifications/read-all

Request Headers:
  Authorization: Bearer <jwt_token>

Response 200:
{
  "success": true,
  "data": {
    "updatedCount": 10
  }
}
```

### **3.4 配置数据接口**

#### **3.4.1 获取设备列表**

```typescript
GET /api/compat-test/devices

Request Headers:
  Authorization: Bearer <jwt_token>

Response 200:
{
  "success": true,
  "data": [
    {
      "deviceId": "device_001",
      "deviceName": "测试设备1",
      "deviceSn": "SN123456",
      "deviceIp": "192.168.1.100",
      "status": "ACTIVE"
    }
  ]
}
```

#### **3.4.2 获取运行服务器列表**

```typescript
GET /api/compat-test/servers

Request Headers:
  Authorization: Bearer <jwt_token>

Response 200:
{
  "success": true,
  "data": [
    {
      "serverId": "server_001",
      "serverName": "运行服务器1",
      "serverUrl": "http://192.168.1.200:8080",
      "status": "ACTIVE"
    }
  ]
}
```

#### **3.4.3 获取版本列表**

```typescript
GET /api/compat-test/versions

Request Headers:
  Authorization: Bearer <jwt_token>

Response 200:
{
  "success": true,
  "data": [
    {
      "version": "v1.0.0",
      "releaseDate": "2026-03-19",
      "description": "初始版本"
    }
  ]
}
```

## **4. WebSocket 实时通信设计**

### **4.1 WebSocket 连接**

```typescript
// 前端连接
const ws = new WebSocket('ws://localhost:3000/compat-test');

ws.onopen = () => {
  console.log('WebSocket 连接已建立');
  // 发送认证信息
  ws.send(JSON.stringify({
    type: 'AUTH',
    token: 'jwt_token'
  }));
};

ws.onmessage = (event) => {
  const message = JSON.parse(event.data);
  switch (message.type) {
    case 'TASK_UPDATE':
      // 更新任务进度
      updateTaskProgress(message.data);
      break;
    case 'NEW_NOTIFICATION':
      // 显示新通知
      showNotification(message.data);
      break;
  }
};
```

### **4.2 消息格式**

#### **任务更新消息**

```typescript
{
  "type": "TASK_UPDATE",
  "data": {
    "taskId": "uuid",
    "status": "RUNNING",
    "progress": {
      "stage": "generate",
      "percentage": 50,
      "message": "正在生成测试用例..."
    }
  }
}
```

#### **新通知消息**

```typescript
{
  "type": "NEW_NOTIFICATION",
  "data": {
    "id": 1,
    "content": "智能体任务完成：生成阶段 - test_example_001",
    "resultId": 1,
    "time": "2026-03-19T16:30:00.000Z"
  }
}
```

## **5. 前端组件设计**

### **5.1 页面结构**

```
src/
├── pages/
│   └── CompatTest/
│       ├── index.tsx              # 兼容性测试智能体主页面
│       ├── components/
│       │   ├── AgentSelector.tsx  # 智能体选择器
│       │   ├── DeviceSelector.tsx # 设备选择器
│       │   ├── ServerSelector.tsx # 运行服务器选择器
│       │   ├── VersionSelector.tsx # 版本选择器
│       │   ├── TaskProgress.tsx   # 任务进度展示
│       │   └── TaskList.tsx       # 任务列表
├── components/
│   └── Notification/
│       ├── NotificationToast.tsx  # 右下角通知组件
│       ├── NotificationDrawer.tsx # 通知历史抽屉
│       └── NotificationBadge.tsx  # 通知角标
├── services/
│   ├── compatTest.service.ts      # 智能体任务服务
│   ├── notification.service.ts    # 通知服务
│   └── websocket.service.ts       # WebSocket 服务
└── types/
    └── compatTest.ts              # 类型定义
```

### **5.2 核心组件接口**

#### **AgentSelector 组件**

```typescript
interface AgentSelectorProps {
  value: AgentType;
  onChange: (value: AgentType) => void;
  disabled?: boolean;
}

const AgentSelector: React.FC<AgentSelectorProps> = ({
  value,
  onChange,
  disabled = false
}) => {
  const agentOptions = [
    { label: '生成', value: AgentType.GENERATE, description: '自动生成测试用例' },
    { label: '检查', value: AgentType.CHECK, description: '检查测试用例完整性' },
    { label: '修复', value: AgentType.FIX, description: '修复发现的问题' }
  ];

  return (
    <div className="agent-selector">
      <label>选择智能体类型</label>
      <Radio.Group
        value={value}
        onChange={(e) => onChange(e.target.value)}
        disabled={disabled}
      >
        {agentOptions.map(option => (
          <Radio key={option.value} value={option.value}>
            <div className="agent-option">
              <div className="agent-name">{option.label}</div>
              <div className="agent-desc">{option.description}</div>
            </div>
          </Radio>
        ))}
      </Radio.Group>
    </div>
  );
};
```

#### **TaskProgress 组件**

```typescript
interface TaskProgressProps {
  taskId: string;
  status: TaskStatusEnum;
  progress?: {
    stage: string;
    percentage: number;
    message?: string;
  };
}

const TaskProgress: React.FC<TaskProgressProps> = ({
  taskId,
  status,
  progress
}) => {
  const getStatusIcon = (status: TaskStatusEnum) => {
    switch (status) {
      case TaskStatusEnum.RUNNING:
        return <LoadingOutlined />;
      case TaskStatusEnum.COMPLETED:
        return <CheckCircleOutlined style={{ color: '#52c41a' }} />;
      case TaskStatusEnum.FAILED:
        return <CloseCircleOutlined style={{ color: '#ff4d4f' }} />;
      default:
        return <ClockCircleOutlined />;
    }
  };

  return (
    <div className="task-progress">
      <div className="task-header">
        <span>任务ID: {taskId}</span>
        {getStatusIcon(status)}
      </div>
      {status === TaskStatusEnum.RUNNING && progress && (
        <div className="progress-detail">
          <Progress percent={progress.percentage} />
          <div className="progress-message">{progress.message}</div>
        </div>
      )}
    </div>
  );
};
```

#### **NotificationToast 组件**

```typescript
interface NotificationToastProps {
  notification: {
    id: number;
    content: string;
    time: string;
  };
  onClose: () => void;
}

const NotificationToast: React.FC<NotificationToastProps> = ({
  notification,
  onClose
}) => {
  return (
    <div className="notification-toast">
      <BellOutlined className="notification-icon" />
      <div className="notification-content">
        <div className="notification-text">{notification.content}</div>
        <div className="notification-time">{notification.time}</div>
      </div>
      <CloseOutlined className="close-icon" onClick={onClose} />
    </div>
  );
};
```

## **6. 后端服务设计**

### **6.1 模块结构**

```
backend/src/
├── compat-test/
│   ├── compat-test.module.ts       # 模块定义
│   ├── controllers/
│   │   ├── compat-test.controller.ts  # 智能体任务控制器
│   │   ├── result.controller.ts       # 测试结果控制器
│   │   └── notification.controller.ts # 通知控制器
│   ├── services/
│   │   ├── compat-test.service.ts     # 智能体任务服务
│   │   ├── result.service.ts          # 测试结果服务
│   │   ├── notification.service.ts    # 通知服务
│   │   └── websocket.service.ts       # WebSocket 服务
│   ├── repositories/
│   │   ├── compat-task.repository.ts  # 智能体任务仓储
│   │   ├── result.repository.ts       # 测试结果仓储
│   │   └── notification.repository.ts # 通知仓储
│   ├── dto/
│   │   ├── create-task.dto.ts         # 创建任务 DTO
│   │   ├── create-result.dto.ts       # 创建结果 DTO
│   │   └── query-tasks.dto.ts         # 查询任务 DTO
│   ├── entities/
│   │   ├── compat-task.entity.ts      # 智能体任务实体
│   │   ├── result.entity.ts           # 测试结果实体
│   │   └── notification.entity.ts     # 通知实体
│   └── gateways/
│       └── compat-test.gateway.ts     # WebSocket Gateway
└── common/
    ├── guards/
    │   └── api-key.guard.ts           # API Key 认证守卫
    └── decorators/
        └── api-key.decorator.ts       # API Key 装饰器
```

### **6.2 核心服务接口**

#### **CompatTestService**

```typescript
@Injectable()
export class CompatTestService {
  constructor(
    private readonly compatTaskRepository: CompatTaskRepository,
    private readonly websocketService: WebsocketService,
    private readonly logger: Logger,
  ) {}

  /**
   * 创建智能体任务
   */
  async createTask(
    createTaskDto: CreateTaskDto,
    userEmail: string,
  ): Promise<CompatTestTask> {
    const task = await this.compatTaskRepository.create({
      taskId: uuidv4(),
      agentType: createTaskDto.agentType,
      deviceId: createTaskDto.deviceId,
      serverId: createTaskDto.serverId,
      version: createTaskDto.version,
      status: TaskStatusEnum.PENDING,
      createdBy: userEmail,
    });

    // 发送任务到运行服务器
    await this.sendTaskToServer(task);

    this.logger.log(`Created compat test task: ${task.taskId}`);
    return task;
  }

  /**
   * 发送任务到运行服务器
   */
  private async sendTaskToServer(task: CompatTestTask): Promise<void> {
    try {
      // 获取服务器信息
      const serverUrl = await this.getServerUrl(task.serverId);

      // 发送任务指令
      await axios.post(`${serverUrl}/api/agent/execute`, {
        taskId: task.taskId,
        agentType: task.agentType,
        deviceId: task.deviceId,
        version: task.version,
      });

      // 更新任务状态
      await this.updateTaskStatus(task.taskId, TaskStatusEnum.RUNNING);
    } catch (error) {
      this.logger.error(`Failed to send task to server: ${error.message}`);
      await this.updateTaskStatus(task.taskId, TaskStatusEnum.FAILED);
      throw new Error('运行服务器不可用，请检查服务器状态');
    }
  }

  /**
   * 更新任务状态
   */
  async updateTaskStatus(
    taskId: string,
    status: TaskStatusEnum,
    progress?: any,
  ): Promise<void> {
    await this.compatTaskRepository.update(taskId, {
      status,
      progress,
      updatedAt: new Date(),
    });

    // 通过 WebSocket 推送更新
    this.websocketService.broadcastTaskUpdate({
      taskId,
      status,
      progress,
    });
  }

  /**
   * 查询任务状态
   */
  async getTaskStatus(taskId: string): Promise<CompatTestTask> {
    return this.compatTaskRepository.findByTaskId(taskId);
  }

  /**
   * 查询任务列表
   */
  async getTaskList(queryDto: QueryTasksDto): Promise<{
    items: CompatTestTask[];
    total: number;
    page: number;
    limit: number;
  }> {
    return this.compatTaskRepository.findWithPagination(queryDto);
  }
}
```

#### **ResultService**

```typescript
@Injectable()
export class ResultService {
  constructor(
    private readonly resultRepository: ResultRepository,
    private readonly notificationService: NotificationService,
    private readonly logger: Logger,
  ) {}

  /**
   * 接收并存储测试结果
   */
  async receiveResult(createResultDto: CreateResultDto): Promise<CompatTestResult> {
    // 验证数据格式
    this.validateResultData(createResultDto);

    // 存储测试结果
    const result = await this.resultRepository.create({
      taskId: createResultDto.taskId,
      time: new Date(createResultDto.time),
      stage: createResultDto.stage,
      testcases: createResultDto.testcases,
      testcasePath: createResultDto.testcasePath,
      summary: createResultDto.summary,
      detail: createResultDto.detail,
    });

    // 触发通知
    await this.notificationService.createNotification(result);

    this.logger.log(`Received compat test result for task: ${result.taskId}`);
    return result;
  }

  /**
   * 验证结果数据格式
   */
  private validateResultData(dto: CreateResultDto): void {
    const requiredFields = ['time', 'stage', 'testcases', 'testcasePath', 'summary'];

    for (const field of requiredFields) {
      if (!dto[field]) {
        throw new BadRequestException(`数据格式错误：缺少必填字段 ${field}`);
      }
    }

    // 验证时间格式
    const timeRegex = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/;
    if (!timeRegex.test(dto.time)) {
      throw new BadRequestException('时间格式错误，应为 yyyy-mm-dd hh:mm:ss');
    }

    // 验证 stage 取值
    const validStages = ['fix issue', 'generate', 'review'];
    if (!validStages.includes(dto.stage)) {
      throw new BadRequestException(`无效的 stage 值: ${dto.stage}`);
    }
  }
}
```

#### **NotificationService**

```typescript
@Injectable()
export class NotificationService {
  constructor(
    private readonly notificationRepository: NotificationRepository,
    private readonly websocketService: WebsocketService,
    private readonly logger: Logger,
  ) {}

  /**
   * 创建通知
   */
  async createNotification(result: CompatTestResult): Promise<CompatTestNotification> {
    // 创建通知内容
    const content = this.buildNotificationContent(result);

    // 获取相关用户（任务创建人）
    const task = await this.getTaskByTaskId(result.taskId);
    const userId = task.createdBy;

    // 创建通知记录
    const notification = await this.notificationRepository.create({
      resultId: result.id,
      userId,
      content,
      isRead: false,
    });

    // 通过 WebSocket 推送新通知
    this.websocketService.sendNotificationToUser(userId, notification);

    this.logger.log(`Created notification for user: ${userId}`);
    return notification;
  }

  /**
   * 构建通知内容
   */
  private buildNotificationContent(result: CompatTestResult): string {
    const stageMap = {
      'fix issue': '修复阶段',
      'generate': '生成阶段',
      'review': '检查阶段',
    };

    const stageText = stageMap[result.stage] || result.stage;
    return `智能体任务完成：${stageText} - ${result.testcases}`;
  }

  /**
   * 查询用户通知列表
   */
  async getUserNotifications(
    userId: string,
    queryDto: QueryNotificationsDto,
  ): Promise<{
    items: CompatTestNotification[];
    total: number;
    unreadCount: number;
    page: number;
    limit: number;
  }> {
    return this.notificationRepository.findUserNotifications(userId, queryDto);
  }

  /**
   * 标记通知为已读
   */
  async markAsRead(notificationId: number, userId: string): Promise<void> {
    await this.notificationRepository.update(notificationId, {
      isRead: true,
      readAt: new Date(),
    });
  }

  /**
   * 批量标记为已读
   */
  async markAllAsRead(userId: string): Promise<number> {
    return this.notificationRepository.markAllAsRead(userId);
  }
}
```

#### **WebsocketService**

```typescript
@Injectable()
export class WebsocketService {
  private userConnections: Map<string, WebSocket> = new Map();
  private readonly logger = new Logger(WebsocketService.name);

  /**
   * 用户连接
   */
  addUserConnection(userId: string, socket: WebSocket): void {
    this.userConnections.set(userId, socket);
    this.logger.log(`User connected: ${userId}`);
  }

  /**
   * 用户断开连接
   */
  removeUserConnection(userId: string): void {
    this.userConnections.delete(userId);
    this.logger.log(`User disconnected: ${userId}`);
  }

  /**
   * 广播任务更新
   */
  broadcastTaskUpdate(data: any): void {
    const message = JSON.stringify({
      type: 'TASK_UPDATE',
      data,
    });

    this.userConnections.forEach((socket) => {
      if (socket.readyState === WebSocket.OPEN) {
        socket.send(message);
      }
    });
  }

  /**
   * 发送通知给指定用户
   */
  sendNotificationToUser(userId: string, notification: CompatTestNotification): void {
    const socket = this.userConnections.get(userId);
    if (socket && socket.readyState === WebSocket.OPEN) {
      const message = JSON.stringify({
        type: 'NEW_NOTIFICATION',
        data: {
          id: notification.id,
          content: notification.content,
          time: notification.createdAt.toISOString(),
        },
      });
      socket.send(message);
    }
  }
}
```

### **6.3 认证与授权**

#### **API Key 认证守卫**

```typescript
@Injectable()
export class ApiKeyGuard implements CanActivate {
  constructor(
    private readonly configService: ConfigService,
    private readonly logger: Logger,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest();
    const apiKey = request.headers['x-api-key'];

    const validApiKey = this.configService.get<string>('COMPAT_TEST_API_KEY');

    if (!apiKey || apiKey !== validApiKey) {
      this.logger.warn(`Invalid API key attempt from ${request.ip}`);
      throw new UnauthorizedException('无效的 API Key');
    }

    return true;
  }
}
```

## **7. 安全设计**

### **7.1 API 认证**

- **内部接口**：使用 JWT Token 认证
- **外部接口**：使用 API Key 认证
- **敏感操作**：需要双重认证

### **7.2 数据验证**

- 使用 `class-validator` 进行 DTO 验证
- 使用 `class-transformer` 进行数据转换
- 所有输入数据必须经过验证和清理

### **7.3 审计日志**

- 记录所有关键操作
- 包含用户信息、操作类型、时间戳
- 日志格式：JSON

```typescript
this.logger.log({
  action: 'CREATE_TASK',
  user: userEmail,
  taskId: task.taskId,
  timestamp: new Date().toISOString(),
  ipAddress: request.ip,
});
```

## **8. 性能优化**

### **8.1 数据库优化**

- 为常用查询字段创建索引
- 使用分页查询避免大数据量加载
- 使用连接池管理数据库连接

### **8.2 缓存策略**

- 使用 Redis 缓存配置数据（设备、服务器、版本列表）
- 缓存任务状态，减少数据库查询

### **8.3 WebSocket 优化**

- 心跳检测保持连接活跃
- 断线重连机制
- 消息队列缓冲

## **9. 监控与日志**

### **9.1 监控指标**

- API 调用成功率
- API 响应时间
- WebSocket 连接数
- 任务执行成功率
- 错误率

### **9.2 日志记录**

- 结构化日志（JSON 格式）
- 日志级别：DEBUG, INFO, WARN, ERROR
- 日志包含：时间戳、用户信息、操作类型、详细信息

## **10. 部署配置**

### **10.1 环境变量**

```env
# 数据库配置
DATABASE_URL="postgresql://user:password@localhost:5432/kernel_quality"

# JWT 配置
JWT_SECRET="your-jwt-secret"
JWT_EXPIRES_IN="7d"

# 兼容性测试 API Key
COMPAT_TEST_API_KEY="your-api-key"

# 运行服务器配置
RUN_SERVER_TIMEOUT=1800000  # 30分钟超时

# WebSocket 配置
WS_PORT=3001
WS_PATH="/compat-test"
```

### **10.2 Docker 配置**

```dockerfile
# backend/Dockerfile
FROM node:18-alpine

WORKDIR /app

COPY package*.json ./
RUN npm ci --only=production

COPY . .
RUN npm run build

EXPOSE 3000

CMD ["npm", "run", "start:prod"]
```

## **11. 测试策略**

### **11.1 单元测试**

- 使用 Jest 进行单元测试
- 覆盖率目标：80%+
- 测试所有核心业务逻辑

### **11.2 集成测试**

- 测试 API 接口
- 测试数据库操作
- 测试 WebSocket 通信

### **11.3 E2E 测试**

- 测试完整的用户流程
- 测试异常场景处理
