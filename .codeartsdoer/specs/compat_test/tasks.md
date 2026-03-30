# **编码任务列表**

## **任务概述**

本任务列表基于规格文档 `spec.md` 和设计文档 `design.md` 生成，涵盖兼容性测试智能体页面系统的完整开发工作。

**统计信息**：
- 总计 **12** 个主要任务
- 包含 **38** 个子任务
- 覆盖 **3** 个核心需求（页面展示、结果接收、消息通知）

---

## **任务 1：数据库设计与迁移**

### **1.1 创建数据库模型**

**描述**：在 Prisma schema 中添加兼容性测试相关的数据模型

**输入**：
- 现有的 `backend/prisma/schema.prisma` 文件
- design.md 中定义的数据模型结构

**输出**：
- 更新后的 `backend/prisma/schema.prisma` 文件
- 包含三个新模型：`CompatTestTask`、`CompatTestResult`、`CompatTestNotification`
- 包含新枚举：`AgentType`

**验收标准**：
- [ ] `CompatTestTask` 模型包含所有必需字段（id, taskId, agentType, deviceId, serverId, version, status, progress, errorMessage, createdBy, timestamps）
- [ ] `CompatTestResult` 模型包含所有必需字段（id, taskId, time, stage, testcases, testcasePath, summary, detail, createdAt）
- [ ] `CompatTestNotification` 模型包含所有必需字段（id, resultId, userId, content, isRead, readAt, createdAt）
- [ ] 所有模型包含正确的关联关系
- [ ] 所有模型包含必要的索引
- [ ] `AgentType` 枚举包含三个值：GENERATE, CHECK, FIX

**代码生成提示**：
```
在 backend/prisma/schema.prisma 文件末尾添加以下模型定义：

1. CompatTestTask 模型：
   - 主键：id (BigInt, 自增)
   - 唯一键：taskId (String)
   - 字段：agentType (AgentType), deviceId (String?), serverId (String?), version (String?), status (TaskStatusEnum), progress (Json?), errorMessage (String?), createdBy (String), 时间戳字段
   - 关联：CompatTestResult (一对多)
   - 索引：taskId, agentType, status, createdBy

2. CompatTestResult 模型：
   - 主键：id (BigInt, 自增)
   - 字段：taskId (String), time (DateTime), stage (String), testcases (String), testcasePath (String), summary (String), detail (String?), createdAt (DateTime)
   - 关联：CompatTestTask (多对一)
   - 索引：taskId, time, stage

3. CompatTestNotification 模型：
   - 主键：id (BigInt, 自增)
   - 字段：resultId (BigInt), userId (String), content (String), isRead (Boolean), readAt (DateTime?), createdAt (DateTime)
   - 关联：CompatTestResult (多对一), User (多对一)
   - 索引：userId, isRead, createdAt

4. AgentType 枚举：
   - GENERATE, CHECK, FIX
```

### **1.2 生成并应用数据库迁移**

**描述**：使用 Prisma 生成数据库迁移并应用

**输入**：
- 更新后的 `backend/prisma/schema.prisma` 文件

**输出**：
- 生成的迁移文件
- 数据库表结构已创建

**验收标准**：
- [ ] 成功生成迁移文件
- [ ] 迁移文件命名规范（如 `20260319_add_compat_test_tables`）
- [ ] 数据库表创建成功
- [ ] Prisma Client 重新生成

**代码生成提示**：
```
执行以下命令：
1. npx prisma migrate dev --name add_compat_test_tables
2. npx prisma generate

验证：
- 检查 backend/prisma/migrations 目录下是否生成了新的迁移文件
- 使用 Prisma Studio 检查数据库表是否创建成功：npx prisma studio
```

---

## **任务 2：后端模块结构搭建**

### **2.1 创建模块目录结构**

**描述**：创建兼容性测试模块的完整目录结构

**输入**：
- `backend/src/` 目录

**输出**：
- 完整的模块目录结构
- 所有必需的空文件

**验收标准**：
- [ ] 创建 `backend/src/compat-test/` 目录
- [ ] 创建子目录：`controllers/`, `services/`, `repositories/`, `dto/`, `entities/`, `gateways/`
- [ ] 创建所有必需的空文件

**代码生成提示**：
```
在 backend/src/ 下创建以下目录结构：

compat-test/
├── compat-test.module.ts
├── controllers/
│   ├── compat-test.controller.ts
│   ├── result.controller.ts
│   └── notification.controller.ts
├── services/
│   ├── compat-test.service.ts
│   ├── result.service.ts
│   ├── notification.service.ts
│   └── websocket.service.ts
├── repositories/
│   ├── compat-task.repository.ts
│   ├── result.repository.ts
│   └── notification.repository.ts
├── dto/
│   ├── create-task.dto.ts
│   ├── create-result.dto.ts
│   └── query-tasks.dto.ts
├── entities/
│   ├── compat-task.entity.ts
│   ├── result.entity.ts
│   └── notification.entity.ts
└── gateways/
    └── compat-test.gateway.ts
```

### **2.2 创建数据传输对象（DTO）**

**描述**：创建所有必需的 DTO 类

**输入**：
- design.md 中定义的 API 接口
- `backend/src/compat-test/dto/` 目录

**输出**：
- `create-task.dto.ts`
- `create-result.dto.ts`
- `query-tasks.dto.ts`
- `query-notifications.dto.ts`

**验收标准**：
- [ ] `CreateTaskDto` 包含字段：agentType, deviceId, serverId, version
- [ ] 所有 DTO 使用 class-validator 进行验证
- [ ] 所有 DTO 使用 class-transformer 进行转换
- [ ] 包含正确的验证规则（必填、类型检查等）

**代码生成提示**：
```
创建以下 DTO 文件：

1. create-task.dto.ts:
   - 导入 class-validator 的装饰器（IsEnum, IsString, IsOptional）
   - 定义 CreateTaskDto 类
   - 字段：agentType (AgentType, 必填), deviceId (string, 可选), serverId (string, 可选), version (string, 可选)
   - 使用 @IsEnum(AgentType) 验证 agentType
   - 使用 @IsString() 验证字符串字段
   - 使用 @IsOptional() 标记可选字段

2. create-result.dto.ts:
   - 定义 CreateResultDto 类
   - 字段：taskId (string, 必填), time (string, 必填), stage (string, 必填), testcases (string, 必填), testcasePath (string, 必填), summary (string, 必填), detail (string, 可选)
   - 添加正则验证：time 格式应为 yyyy-mm-dd hh:mm:ss

3. query-tasks.dto.ts:
   - 定义 QueryTasksDto 类
   - 字段：agentType (AgentType, 可选), status (TaskStatusEnum, 可选), page (number, 可选, 默认1), limit (number, 可选, 默认20)
   - 使用 @Type() 转换分页参数

4. query-notifications.dto.ts:
   - 定义 QueryNotificationsDto 类
   - 字段：isRead (boolean, 可选), page (number, 可选, 默认1), limit (number, 可选, 默认10)
```

### **2.3 创建实体类**

**描述**：创建所有必需的实体类

**输入**：
- Prisma 生成的类型
- `backend/src/compat-test/entities/` 目录

**输出**：
- `compat-task.entity.ts`
- `result.entity.ts`
- `notification.entity.ts`

**验收标准**：
- [ ] 所有实体类继承自 Prisma 模型类型
- [ ] 包含所有必需的方法和属性
- [ ] 使用 TypeScript 类型定义

**代码生成提示**：
```
创建以下实体文件：

1. compat-task.entity.ts:
   - 导入 Prisma 生成的 CompatTestTask 类型
   - 导出 CompatTestTaskEntity 类
   - 类包含 Prisma 模型的所有字段和方法

2. result.entity.ts:
   - 导出 CompatTestResultEntity 类
   - 类包含 Prisma 模型的所有字段和方法

3. notification.entity.ts:
   - 导出 CompatTestNotificationEntity 类
   - 类包含 Prisma 模型的所有字段和方法
```

---

## **任务 3：仓储层实现**

### **3.1 实现智能体任务仓储**

**描述**：实现 CompatTaskRepository 类，提供数据库访问方法

**输入**：
- Prisma Client
- `backend/src/compat-test/repositories/compat-task.repository.ts`

**输出**：
- 完整的 CompatTaskRepository 类

**验收标准**：
- [ ] 实现 create 方法：创建新任务
- [ ] 实现 findByTaskId 方法：根据任务ID查询
- [ ] 实现 update 方法：更新任务
- [ ] 实现 findWithPagination 方法：分页查询
- [ ] 所有方法包含错误处理
- [ ] 所有方法包含日志记录

**代码生成提示**：
```
实现 CompatTaskRepository 类：

1. 注入 PrismaService
2. 实现 create 方法：
   - 接收任务数据
   - 调用 prisma.compatTestTask.create()
   - 返回创建的任务
   - 捕获并记录错误

3. 实现 findByTaskId 方法：
   - 接收 taskId 字符串
   - 调用 prisma.compatTestTask.findUnique({ where: { taskId } })
   - 返回任务或 null
   - 如果不存在，抛出 NotFoundException

4. 实现 update 方法：
   - 接收 taskId 和更新数据
   - 调用 prisma.compatTestTask.update({ where: { taskId }, data })
   - 返回更新后的任务
   - 捕获并记录错误

5. 实现 findWithPagination 方法：
   - 接收查询参数（agentType, status, page, limit）
   - 构建 where 条件
   - 调用 prisma.compatTestTask.findMany() 和 prisma.compatTestTask.count()
   - 返回分页数据（items, total, page, limit）
   - 计算跳过数量：skip = (page - 1) * limit
```

### **3.2 实现测试结果仓储**

**描述**：实现 ResultRepository 类

**输入**：
- Prisma Client
- `backend/src/compat-test/repositories/result.repository.ts`

**输出**：
- 完整的 ResultRepository 类

**验收标准**：
- [ ] 实现 create 方法：创建测试结果
- [ ] 实现 findByTaskId 方法：根据任务ID查询结果列表
- [ ] 实现 findById 方法：根据ID查询单个结果
- [ ] 所有方法包含错误处理

**代码生成提示**：
```
实现 ResultRepository 类：

1. 注入 PrismaService
2. 实现 create 方法：
   - 接收结果数据
   - 调用 prisma.compatTestResult.create()
   - 返回创建的结果
   - 捕获并记录错误

3. 实现 findByTaskId 方法：
   - 接收 taskId 字符串
   - 调用 prisma.compatTestResult.findMany({ where: { taskId } })
   - 返回结果列表

4. 实现 findById 方法：
   - 接收 id (BigInt)
   - 调用 prisma.compatTestResult.findUnique({ where: { id } })
   - 返回结果或 null
```

### **3.3 实现通知仓储**

**描述**：实现 NotificationRepository 类

**输入**：
- Prisma Client
- `backend/src/compat-test/repositories/notification.repository.ts`

**输出**：
- 完整的 NotificationRepository 类

**验收标准**：
- [ ] 实现 create 方法：创建通知
- [ ] 实现 findUserNotifications 方法：查询用户通知列表
- [ ] 实现 update 方法：更新通知
- [ ] 实现 markAllAsRead 方法：批量标记为已读
- [ ] 实现 getUnreadCount 方法：获取未读数量

**代码生成提示**：
```
实现 NotificationRepository 类：

1. 注入 PrismaService
2. 实现 create 方法：
   - 接收通知数据
   - 调用 prisma.compatTestNotification.create()
   - 返回创建的通知

3. 实现 findUserNotifications 方法：
   - 接收 userId 和查询参数（isRead, page, limit）
   - 构建 where 条件
   - 调用 prisma.compatTestNotification.findMany() 和 count()
   - 返回分页数据和未读数量

4. 实现 update 方法：
   - 接收 id 和更新数据
   - 调用 prisma.compatTestNotification.update({ where: { id }, data })

5. 实现 markAllAsRead 方法：
   - 接收 userId
   - 调用 prisma.compatTestNotification.updateMany({ where: { userId, isRead: false }, data: { isRead: true, readAt: new Date() } })
   - 返回更新数量

6. 实现 getUnreadCount 方法：
   - 接收 userId
   - 调用 prisma.compatTestNotification.count({ where: { userId, isRead: false } })
   - 返回未读数量
```

---

## **任务 4：服务层实现**

### **4.1 实现 WebSocket 服务**

**描述**：实现 WebsocketService 类，管理 WebSocket 连接和消息推送

**输入**：
- `backend/src/compat-test/services/websocket.service.ts`

**输出**：
- 完整的 WebsocketService 类

**验收标准**：
- [ ] 实现 addUserConnection 方法：添加用户连接
- [ ] 实现 removeUserConnection 方法：移除用户连接
- [ ] 实现 broadcastTaskUpdate 方法：广播任务更新
- [ ] 实现 sendNotificationToUser 方法：发送通知给指定用户
- [ ] 包含连接状态管理
- [ ] 包含错误处理和日志记录

**代码生成提示**：
```
实现 WebsocketService 类：

1. 创建 userConnections Map 存储用户连接
2. 实现 addUserConnection：
   - 接收 userId 和 socket 对象
   - 存储到 Map 中
   - 记录日志

3. 实现 removeUserConnection：
   - 接收 userId
   - 从 Map 中删除
   - 记录日志

4. 实现 broadcastTaskUpdate：
   - 接收任务更新数据
   - 构建消息对象 { type: 'TASK_UPDATE', data }
   - 遍历所有连接，发送消息
   - 检查连接状态（WebSocket.OPEN）

5. 实现 sendNotificationToUser：
   - 接收 userId 和通知对象
   - 从 Map 中获取用户的 socket
   - 检查连接状态
   - 构建消息对象 { type: 'NEW_NOTIFICATION', data }
   - 发送消息
```

### **4.2 实现智能体任务服务**

**描述**：实现 CompatTestService 类，处理智能体任务的核心业务逻辑

**输入**：
- CompatTaskRepository
- WebsocketService
- `backend/src/compat-test/services/compat-test.service.ts`

**输出**：
- 完整的 CompatTestService 类

**验收标准**：
- [ ] 实现 createTask 方法：创建并发送任务
- [ ] 实现 sendTaskToServer 方法：发送任务到运行服务器
- [ ] 实现 updateTaskStatus 方法：更新任务状态
- [ ] 实现 getTaskStatus 方法：查询任务状态
- [ ] 实现 getTaskList 方法：查询任务列表
- [ ] 包含完整的错误处理
- [ ] 包含日志记录
- [ ] 包含异常场景处理（服务器不可用、超时等）

**代码生成提示**：
```
实现 CompatTestService 类：

1. 注入 CompatTaskRepository, WebsocketService, Logger
2. 实现 createTask：
   - 接收 CreateTaskDto 和 userEmail
   - 生成 UUID 作为 taskId
   - 调用 repository.create() 创建任务
   - 调用 sendTaskToServer() 发送任务
   - 记录日志
   - 返回任务

3. 实现 sendTaskToServer（私有方法）：
   - 接收任务对象
   - 获取服务器 URL（可以从配置或数据库）
   - 使用 axios.post 发送任务到运行服务器
   - 更新任务状态为 RUNNING
   - 捕获错误，更新状态为 FAILED，抛出异常

4. 实现 updateTaskStatus：
   - 接收 taskId, status, progress
   - 调用 repository.update() 更新任务
   - 调用 websocketService.broadcastTaskUpdate() 推送更新

5. 实现 getTaskStatus：
   - 接收 taskId
   - 调用 repository.findByTaskId()
   - 返回任务

6. 实现 getTaskList：
   - 接收查询参数
   - 调用 repository.findWithPagination()
   - 返回分页数据
```

### **4.3 实现测试结果服务**

**描述**：实现 ResultService 类，处理测试结果的接收和验证

**输入**：
- ResultRepository
- NotificationService
- `backend/src/compat-test/services/result.service.ts`

**输出**：
- 完整的 ResultService 类

**验收标准**：
- [ ] 实现 receiveResult 方法：接收并存储测试结果
- [ ] 实现 validateResultData 方法：验证数据格式
- [ ] 包含完整的数据验证逻辑
- [ ] 包含错误处理
- [ ] 验证失败时抛出 BadRequestException

**代码生成提示**：
```
实现 ResultService 类：

1. 注入 ResultRepository, NotificationService, Logger
2. 实现 receiveResult：
   - 接收 CreateResultDto
   - 调用 validateResultData() 验证数据
   - 调用 repository.create() 存储结果
   - 调用 notificationService.createNotification() 创建通知
   - 记录日志
   - 返回结果

3. 实现 validateResultData（私有方法）：
   - 验证必填字段：time, stage, testcases, testcasePath, summary
   - 验证时间格式：正则 /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/
   - 验证 stage 取值：['fix issue', 'generate', 'review']
   - 验证失败抛出 BadRequestException
```

### **4.4 实现通知服务**

**描述**：实现 NotificationService 类，处理通知的创建和管理

**输入**：
- NotificationRepository
- WebsocketService
- `backend/src/compat-test/services/notification.service.ts`

**输出**：
- 完整的 NotificationService 类

**验收标准**：
- [ ] 实现 createNotification 方法：创建通知
- [ ] 实现 buildNotificationContent 方法：构建通知内容
- [ ] 实现 getUserNotifications 方法：查询用户通知列表
- [ ] 实现 markAsRead 方法：标记通知为已读
- [ ] 实现 markAllAsRead 方法：批量标记为已读
- [ ] 包含完整的业务逻辑
- [ ] 包含日志记录

**代码生成提示**：
```
实现 NotificationService 类：

1. 注入 NotificationRepository, WebsocketService, Logger
2. 实现 createNotification：
   - 接收 CompatTestResult
   - 调用 buildNotificationContent() 构建内容
   - 获取任务信息，获取创建人 userId
   - 调用 repository.create() 创建通知
   - 调用 websocketService.sendNotificationToUser() 推送通知
   - 记录日志
   - 返回通知

3. 实现 buildNotificationContent（私有方法）：
   - 定义 stage 映射：{ 'fix issue': '修复阶段', 'generate': '生成阶段', 'review': '检查阶段' }
   - 返回格式化的通知内容

4. 实现 getUserNotifications：
   - 接收 userId 和查询参数
   - 调用 repository.findUserNotifications()
   - 返回分页数据

5. 实现 markAsRead：
   - 接收 notificationId 和 userId
   - 调用 repository.update() 更新
   - 设置 isRead: true, readAt: new Date()

6. 实现 markAllAsRead：
   - 接收 userId
   - 调用 repository.markAllAsRead()
   - 返回更新数量
```

---

## **任务 5：控制器层实现**

### **5.1 实现智能体任务控制器**

**描述**：实现 CompatTestController 类，提供智能体任务的 API 接口

**输入**：
- CompatTestService
- `backend/src/compat-test/controllers/compat-test.controller.ts`

**输出**：
- 完整的 CompatTestController 类

**验收标准**：
- [ ] 实现创建任务接口：POST /api/compat-test/tasks
- [ ] 实现查询任务状态接口：GET /api/compat-test/tasks/:taskId
- [ ] 实现查询任务列表接口：GET /api/compat-test/tasks
- [ ] 所有接口包含 JWT 认证
- [ ] 所有接口包含错误处理
- [ ] 返回统一的响应格式

**代码生成提示**：
```
实现 CompatTestController 类：

1. 添加 @Controller('compat-test/tasks') 装饰器
2. 注入 CompatTestService
3. 使用 @UseGuards(JwtAuthGuard) 添加认证
4. 实现 POST 接口：
   - 路径：@Post()
   - Body：@Body() createTaskDto: CreateTaskDto
   - User：从 @Request() 获取用户信息
   - 调用 service.createTask()
   - 返回 { success: true, data: task }

5. 实现 GET 单个任务接口：
   - 路径：@Get(':taskId')
   - Param：@Param('taskId') taskId: string
   - 调用 service.getTaskStatus()
   - 返回 { success: true, data: task }

6. 实现 GET 列表接口：
   - 路径：@Get()
   - Query：@Query() queryDto: QueryTasksDto
   - 调用 service.getTaskList()
   - 返回 { success: true, data: result }
```

### **5.2 实现测试结果控制器**

**描述**：实现 ResultController 类，提供测试结果接收的 API 接口

**输入**：
- ResultService
- ApiKeyGuard
- `backend/src/compat-test/controllers/result.controller.ts`

**输出**：
- 完整的 ResultController 类

**验收标准**：
- [ ] 实现接收结果接口：POST /api/compat-test/results
- [ ] 接口使用 API Key 认证
- [ ] 包含数据验证和错误处理
- [ ] 返回统一的响应格式

**代码生成提示**：
```
实现 ResultController 类：

1. 添加 @Controller('compat-test/results') 装饰器
2. 注入 ResultService
3. 使用 @UseGuards(ApiKeyGuard) 添加 API Key 认证
4. 实现 POST 接口：
   - 路径：@Post()
   - Body：@Body() createResultDto: CreateResultDto
   - 调用 service.receiveResult()
   - 返回 { success: true, data: result }
   - 使用 try-catch 捕获验证错误，返回 400
   - 捕获数据库错误，返回 500
```

### **5.3 实现通知控制器**

**描述**：实现 NotificationController 类，提供通知管理的 API 接口

**输入**：
- NotificationService
- `backend/src/compat-test/controllers/notification.controller.ts`

**输出**：
- 完整的 NotificationController 类

**验收标准**：
- [ ] 实现查询通知列表接口：GET /api/compat-test/notifications
- [ ] 实现标记已读接口：PATCH /api/compat-test/notifications/:id/read
- [ ] 实现批量标记已读接口：PATCH /api/compat-test/notifications/read-all
- [ ] 所有接口包含 JWT 认证
- [ ] 返回统一的响应格式

**代码生成提示**：
```
实现 NotificationController 类：

1. 添加 @Controller('compat-test/notifications') 装饰器
2. 注入 NotificationService
3. 使用 @UseGuards(JwtAuthGuard) 添加认证
4. 实现 GET 列表接口：
   - 路径：@Get()
   - Query：@Query() queryDto: QueryNotificationsDto
   - User：从 @Request() 获取用户邮箱
   - 调用 service.getUserNotifications()
   - 返回 { success: true, data: result }

5. 实现 PATCH 标记已读接口：
   - 路径：@Patch(':id/read')
   - Param：@Param('id') id: string
   - User：从 @Request() 获取用户邮箱
   - 调用 service.markAsRead()
   - 返回 { success: true, data: notification }

6. 实现 PATCH 批量标记已读接口：
   - 路径：@Patch('read-all')
   - User：从 @Request() 获取用户邮箱
   - 调用 service.markAllAsRead()
   - 返回 { success: true, data: { updatedCount } }
```

### **5.4 实现配置数据控制器**

**描述**：实现配置数据控制器，提供设备、服务器、版本列表的查询接口

**输入**：
- `backend/src/compat-test/controllers/config.controller.ts`

**输出**：
- 完整的 ConfigController 类

**验收标准**：
- [ ] 实现获取设备列表接口：GET /api/compat-test/devices
- [ ] 实现获取服务器列表接口：GET /api/compat-test/servers
- [ ] 实现获取版本列表接口：GET /api/compat-test/versions
- [ ] 所有接口包含 JWT 认证
- [ ] 返回统一的响应格式

**代码生成提示**：
```
实现 ConfigController 类：

1. 添加 @Controller('compat-test') 装饰器
2. 使用 @UseGuards(JwtAuthGuard) 添加认证
3. 实现 GET 设备列表接口：
   - 路径：@Get('devices')
   - 返回模拟或配置的设备列表数据
   - 返回格式：{ success: true, data: [...] }

4. 实现 GET 服务器列表接口：
   - 路径：@Get('servers')
   - 返回配置的服务器列表数据
   - 返回格式：{ success: true, data: [...] }

5. 实现 GET 版本列表接口：
   - 路径：@Get('versions')
   - 返回配置的版本列表数据
   - 返回格式：{ success: true, data: [...] }

注意：这些数据可以从配置文件或数据库读取，初期可以使用硬编码的模拟数据
```

---

## **任务 6：API Key 认证实现**

### **6.1 创建 API Key 守卫**

**描述**：创建 ApiKeyGuard 类，用于外部接口的 API Key 认证

**输入**：
- `backend/src/common/guards/api-key.guard.ts`

**输出**：
- 完整的 ApiKeyGuard 类

**验收标准**：
- [ ] 实现 canActivate 方法
- [ ] 从请求头读取 X-API-Key
- [ ] 验证 API Key 是否正确
- [ ] 验证失败抛出 UnauthorizedException
- [ ] 包含日志记录

**代码生成提示**：
```
实现 ApiKeyGuard 类：

1. 使用 @Injectable() 装饰器
2. 实现 CanActivate 接口
3. 注入 ConfigService 和 Logger
4. 实现 canActivate 方法：
   - 从 context 获取 request
   - 读取 request.headers['x-api-key']
   - 从 ConfigService 获取配置的 COMPAT_TEST_API_KEY
   - 比较 apiKey 是否匹配
   - 不匹配则抛出 UnauthorizedException
   - 匹配则记录日志并返回 true
```

### **6.2 创建 API Key 装饰器**

**描述**：创建 ApiKey 装饰器，用于标记需要 API Key 认证的接口

**输入**：
- `backend/src/common/decorators/api-key.decorator.ts`

**输出**：
- 完整的 ApiKey 装饰器

**验收标准**：
- [ ] 装饰器可以应用于控制器或方法
- [ ] 装饰器正确设置元数据

**代码生成提示**：
```
创建 ApiKey 装饰器：

1. 使用 createParamDecorator 函数
2. 返回一个装饰器函数
3. 装饰器可以设置元数据，供 ApiKeyGuard 使用
```

---

## **任务 7：WebSocket Gateway 实现**

### **7.1 创建 WebSocket Gateway**

**描述**：创建 CompatTestGateway 类，处理 WebSocket 连接和消息

**输入**：
- WebsocketService
- `backend/src/compat-test/gateways/compat-test.gateway.ts`

**输出**：
- 完整的 CompatTestGateway 类

**验收标准**：
- [ ] 使用 @WebSocketGateway 装饰器
- [ ] 实现 handleConnection 方法：处理连接
- [ ] 实现 handleDisconnect 方法：处理断开
- [ ] 实现 handleMessage 方法：处理消息
- [ ] 支持用户认证
- [ ] 集成 WebsocketService

**代码生成提示**：
```
实现 CompatTestGateway 类：

1. 使用 @WebSocketGateway({ path: '/compat-test' }) 装饰器
2. 注入 WebsocketService 和 Logger
3. 实现 handleConnection：
   - 从 socket 获取认证信息
   - 验证 JWT Token
   - 提取 userId
   - 调用 websocketService.addUserConnection()
   - 记录日志

4. 实现 handleDisconnect：
   - 从 socket 获取 userId
   - 调用 websocketService.removeUserConnection()
   - 记录日志

5. 实现 handleMessage：
   - 解析消息 JSON
   - 处理不同类型的消息（AUTH, PING 等）
   - 返回响应

6. 使用 @SubscribeMessage 装饰器处理特定消息类型
```

---

## **任务 8：模块集成**

### **8.1 创建模块定义文件**

**描述**：创建 CompatTestModule 类，整合所有组件

**输入**：
- 所有控制器、服务、仓储
- `backend/src/compat-test/compat-test.module.ts`

**输出**：
- 完整的 CompatTestModule 类

**验收标准**：
- [ ] 使用 @Module 装饰器
- [ ] 正确导入所有依赖模块
- [ ] 正确声明所有控制器
- [ ] 正确提供所有服务
- [ ] 正确导出需要共享的服务

**代码生成提示**：
```
实现 CompatTestModule 类：

1. 使用 @Module 装饰器
2. imports：
   - PrismaModule（如果存在）
   - 其他需要的模块

3. controllers：
   - CompatTestController
   - ResultController
   - NotificationController
   - ConfigController

4. providers：
   - CompatTestService
   - ResultService
   - NotificationService
   - WebsocketService
   - CompatTaskRepository
   - ResultRepository
   - NotificationRepository
   - CompatTestGateway

5. exports：
   - CompatTestService
   - ResultService
   - NotificationService
   - WebsocketService
```

### **8.2 注册模块到应用**

**描述**：将 CompatTestModule 注册到主应用模块

**输入**：
- `backend/src/app.module.ts`

**输出**：
- 更新后的 app.module.ts

**验收标准**：
- [ ] CompatTestModule 导入到 AppModule
- [ ] 模块正确加载

**代码生成提示**：
```
在 app.module.ts 中：

1. 导入 CompatTestModule
2. 在 @Module 装饰器的 imports 数组中添加 CompatTestModule
```

---

## **任务 9：前端类型定义**

### **9.1 创建类型定义文件**

**描述**：创建前端使用的 TypeScript 类型定义

**输入**：
- design.md 中的接口定义
- `frontend/src/types/compatTest.ts`

**输出**：
- 完整的类型定义文件

**验收标准**：
- [ ] 定义 AgentType 枚举
- [ ] 定义 CompatTestTask 接口
- [ ] 定义 CompatTestResult 接口
- [ ] 定义 CompatTestNotification 接口
- [ ] 定义 CreateTaskDto 接口
- [ ] 定义 Device、Server、Version 接口
- [ ] 所有类型与后端 API 保持一致

**代码生成提示**：
```
创建 frontend/src/types/compatTest.ts 文件：

1. 定义 AgentType 枚举：
   enum AgentType {
     GENERATE = 'GENERATE',
     CHECK = 'CHECK',
     FIX = 'FIX'
   }

2. 定义 TaskStatusEnum 枚举：
   enum TaskStatusEnum {
     CREATED = 'CREATED',
     PENDING = 'PENDING',
     RUNNING = 'RUNNING',
     COMPLETED = 'COMPLETED',
     FAILED = 'FAILED'
   }

3. 定义 CompatTestTask 接口：
   interface CompatTestTask {
     taskId: string;
     agentType: AgentType;
     deviceId?: string;
     serverId?: string;
     version?: string;
     status: TaskStatusEnum;
     progress?: any;
     errorMessage?: string;
     createdBy: string;
     createdAt: string;
     updatedAt: string;
   }

4. 定义 CompatTestResult 接口：
   interface CompatTestResult {
     id: number;
     taskId: string;
     time: string;
     stage: string;
     testcases: string;
     testcasePath: string;
     summary: string;
     detail?: string;
     createdAt: string;
   }

5. 定义 CompatTestNotification 接口：
   interface CompatTestNotification {
     id: number;
     resultId: number;
     userId: string;
     content: string;
     isRead: boolean;
     readAt?: string;
     createdAt: string;
   }

6. 定义 CreateTaskDto 接口：
   interface CreateTaskDto {
     agentType: AgentType;
     deviceId?: string;
     serverId?: string;
     version?: string;
   }

7. 定义配置接口：
   interface Device {
     deviceId: string;
     deviceName: string;
     deviceSn: string;
     deviceIp: string;
     status: string;
   }

   interface Server {
     serverId: string;
     serverName: string;
     serverUrl: string;
     status: string;
   }

   interface Version {
     version: string;
     releaseDate: string;
     description: string;
   }
```

---

## **任务 10：前端服务实现**

### **10.1 实现智能体任务服务**

**描述**：实现 compatTest.service.ts，提供 API 调用方法

**输入**：
- Axios
- 类型定义
- `frontend/src/services/compatTest.service.ts`

**输出**：
- 完整的 compatTest.service.ts

**验收标准**：
- [ ] 实现 createTask 方法
- [ ] 实现 getTaskStatus 方法
- [ ] 实现 getTaskList 方法
- [ ] 实现 getDevices 方法
- [ ] 实现 getServers 方法
- [ ] 实现 getVersions 方法
- [ ] 包含错误处理
- [ ] 包含请求拦截器（添加 JWT Token）

**代码生成提示**：
```
实现 compatTest.service.ts：

1. 创建 axios 实例，配置 baseURL
2. 添加请求拦截器，从 localStorage 读取 JWT Token 并添加到请求头
3. 实现 createTask：
   - POST /api/compat-test/tasks
   - 传递 CreateTaskDto
   - 返回 CompatTestTask
   - 处理错误

4. 实现 getTaskStatus：
   - GET /api/compat-test/tasks/:taskId
   - 返回 CompatTestTask

5. 实现 getTaskList：
   - GET /api/compat-test/tasks
   - 传递查询参数
   - 返回分页数据

6. 实现 getDevices：
   - GET /api/compat-test/devices
   - 返回 Device[]

7. 实现 getServers：
   - GET /api/compat-test/servers
   - 返回 Server[]

8. 实现 getVersions：
   - GET /api/compat-test/versions
   - 返回 Version[]
```

### **10.2 实现通知服务**

**描述**：实现 notification.service.ts，提供通知相关的 API 调用

**输入**：
- Axios
- 类型定义
- `frontend/src/services/notification.service.ts`

**输出**：
- 完整的 notification.service.ts

**验收标准**：
- [ ] 实现 getNotifications 方法
- [ ] 实现 markAsRead 方法
- [ ] 实现 markAllAsRead 方法

**代码生成提示**：
```
实现 notification.service.ts：

1. 实现 getNotifications：
   - GET /api/compat-test/notifications
   - 传递查询参数
   - 返回分页数据和未读数量

2. 实现 markAsRead：
   - PATCH /api/compat-test/notifications/:id/read
   - 返回更新后的通知

3. 实现 markAllAsRead：
   - PATCH /api/compat-test/notifications/read-all
   - 返回更新数量
```

### **10.3 实现 WebSocket 服务**

**描述**：实现 websocket.service.ts，管理 WebSocket 连接

**输入**：
- 类型定义
- `frontend/src/services/websocket.service.ts`

**输出**：
- 完整的 websocket.service.ts

**验收标准**：
- [ ] 实现 connect 方法：建立连接
- [ ] 实现 disconnect 方法：断开连接
- [ ] 实现 sendMessage 方法：发送消息
- [ ] 实现消息监听：接收服务器推送
- [ ] 实现自动重连机制
- [ ] 实现心跳检测

**代码生成提示**：
```
实现 websocket.service.ts：

1. 创建 WebSocketService 类
2. 定义私有属性：socket, reconnectTimer, heartbeatTimer, isConnected
3. 实现 connect：
   - 创建 WebSocket 连接
   - 监听 onopen：发送认证消息，启动心跳
   - 监听 onmessage：解析消息，分发到对应的处理器
   - 监听 onerror：记录错误
   - 监听 onclose：启动重连

4. 实现 disconnect：
   - 清除定时器
   - 关闭连接

5. 实现 sendMessage：
   - 检查连接状态
   - 发送 JSON 消息

6. 实现心跳检测：
   - 定时发送 PING 消息
   - 接收 PONG 响应

7. 实现自动重连：
   - 断线后延迟重连
   - 最大重连次数限制

8. 提供事件订阅机制：
   - onTaskUpdate：订阅任务更新
   - onNotification：订阅新通知
```

---

## **任务 11：前端组件实现**

### **11.1 实现选择器组件**

**描述**：实现 AgentSelector、DeviceSelector、ServerSelector、VersionSelector 组件

**输入**：
- Ant Design 组件
- 类型定义
- `frontend/src/pages/CompatTest/components/` 目录

**输出**：
- 完整的选择器组件

**验收标准**：
- [ ] AgentSelector：支持选择智能体类型（生成/检查/修复），显示描述
- [ ] DeviceSelector：支持选择设备，显示设备信息
- [ ] ServerSelector：支持选择运行服务器
- [ ] VersionSelector：支持选择版本
- [ ] 所有组件支持 disabled 状态
- [ ] 所有组件支持 onChange 回调

**代码生成提示**：
```
实现选择器组件：

1. AgentSelector.tsx：
   - 使用 Radio.Group 显示三个选项
   - 每个选项包含名称和描述
   - 接收 value 和 onChange props
   - 使用 AgentType 枚举

2. DeviceSelector.tsx：
   - 使用 Select 组件
   - 加载设备列表（通过 compatTestService.getDevices()）
   - 显示设备名称和序列号
   - 接收 value 和 onChange props

3. ServerSelector.tsx：
   - 使用 Select 组件
   - 加载服务器列表
   - 显示服务器名称和 URL
   - 接收 value 和 onChange props

4. VersionSelector.tsx：
   - 使用 Select 组件
   - 加载版本列表
   - 显示版本号和发布日期
   - 接收 value 和 onchange props
```

### **11.2 实现任务进度组件**

**描述**：实现 TaskProgress 组件，展示任务执行进度

**输入**：
- Ant Design 组件
- 类型定义
- `frontend/src/pages/CompatTest/components/TaskProgress.tsx`

**输出**：
- 完整的 TaskProgress 组件

**验收标准**：
- [ ] 显示任务 ID
- [ ] 根据状态显示不同的图标（运行中/完成/失败）
- [ ] 运行中时显示进度条
- [ ] 显示当前阶段和百分比
- [ ] 显示错误消息（如果有）

**代码生成提示**：
```
实现 TaskProgress 组件：

1. 接收 props：taskId, status, progress
2. 根据 status 显示不同的图标：
   - RUNNING: LoadingOutlined
   - COMPLETED: CheckCircleOutlined（绿色）
   - FAILED: CloseCircleOutlined（红色）
   - 其他: ClockCircleOutlined

3. 如果 status 是 RUNNING 且 progress 存在：
   - 显示 Progress 组件，percent={progress.percentage}
   - 显示 progress.message

4. 如果 status 是 FAILED 且 errorMessage 存在：
   - 显示 Alert 组件，错误消息

5. 使用 Card 或 Panel 包裹内容
```

### **11.3 实现任务列表组件**

**描述**：实现 TaskList 组件，展示任务列表

**输入**：
- Ant Design 组件
- 类型定义
- `frontend/src/pages/CompatTest/components/TaskList.tsx`

**输出**：
- 完整的 TaskList 组件

**验收标准**：
- [ ] 使用 Table 组件展示任务列表
- [ ] 显示任务 ID、智能体类型、状态、创建时间
- [ ] 支持分页
- [ ] 支持按状态筛选
- [ ] 支持刷新
- [ ] 点击任务可查看详情

**代码生成提示**：
```
实现 TaskList 组件：

1. 使用 useState 管理任务列表数据、分页、筛选条件
2. 使用 useEffect 加载初始数据
3. 定义表格列：
   - 任务 ID
   - 智能体类型（映射为中文）
   - 设备 ID
   - 服务器 ID
   - 版本
   - 状态（显示对应的标签）
   - 创建时间
   - 操作（查看详情按钮）

4. 实现加载函数：
   - 调用 compatTestService.getTaskList()
   - 更新状态

5. 实现分页处理

6. 实现筛选功能

7. 实现刷新功能
```

### **11.4 实现通知组件**

**描述**：实现 NotificationToast、NotificationDrawer、NotificationBadge 组件

**输入**：
- Ant Design 组件
- 类型定义
- `frontend/src/components/Notification/` 目录

**输出**：
- 完整的通知组件

**验收标准**：
- [ ] NotificationToast：右下角弹出通知，显示内容和时间，支持关闭
- [ ] NotificationDrawer：抽屉显示通知历史列表，支持标记已读
- [ ] NotificationBadge：显示未读数量角标
- [ ] 支持自动消失（可配置）
- [ ] 支持点击查看详情

**代码生成提示**：
```
实现通知组件：

1. NotificationToast.tsx：
   - 使用 Card 或自定义样式
   - 显示图标（BellOutlined）
   - 显示通知内容和时间
   - 显示关闭按钮
   - 支持点击事件
   - 支持自动消失（使用 setTimeout）

2. NotificationDrawer.tsx：
   - 使用 Drawer 组件
   - 显示通知列表（List 组件）
   - 每个通知显示内容、时间、已读状态
   - 未读通知标记为高亮
   - 支持点击标记已读
   - 支持批量标记已读按钮

3. NotificationBadge.tsx：
   - 使用 Badge 组件
   - 显示未读数量
   - 点击打开 NotificationDrawer
   - 显示铃铛图标
```

### **11.5 实现主页面组件**

**描述**：实现兼容性测试智能体主页面

**输入**：
- 所有子组件
- `frontend/src/pages/CompatTest/index.tsx`

**输出**：
- 完整的主页面组件

**验收标准**：
- [ ] 显示智能体介绍（生成/检查/修复三个阶段的说明）
- [ ] 提供任务选择表单（智能体、设备、服务器、版本）
- [ ] 提供执行按钮
- [ ] 显示当前任务的执行进度
- [ ] 显示任务历史列表
- [ ] 集成通知组件
- [ ] 参数校验（必填项）
- [ ] 错误提示

**代码生成提示**：
```
实现主页面组件：

1. 使用 useState 管理表单数据：agentType, deviceId, serverId, version
2. 使用 useState 管理任务状态：currentTask, taskList
3. 使用 useEffect 加载初始数据（设备、服务器、版本列表）
4. 页面布局：
   - 顶部：标题和智能体介绍
   - 中部：表单区域（四个选择器 + 执行按钮）
   - 中部下方：当前任务进度（如果有）
   - 底部：任务历史列表

5. 实现执行功能：
   - 校验必填项
   - 调用 compatTestService.createTask()
   - 更新 currentTask
   - 通过 WebSocket 监听任务更新

6. 实现 WebSocket 集成：
   - 连接 WebSocket
   - 监听 TASK_UPDATE 消息
   - 更新任务进度

7. 实现通知集成：
   - 监听 NEW_NOTIFICATION 消息
   - 显示 NotificationToast
   - 更新 NotificationBadge

8. 实现错误处理：
   - 捕获 API 错误
   - 显示错误提示（使用 message.error）
```

---

## **任务 12：集成测试与优化**

### **12.1 后端单元测试**

**描述**：为后端服务编写单元测试

**输入**：
- 服务层代码
- Jest 测试框架
- `backend/src/compat-test/**/*.spec.ts`

**输出**：
- 完整的单元测试文件

**验收标准**：
- [ ] CompatTestService 测试覆盖率 > 80%
- [ ] ResultService 测试覆盖率 > 80%
- [ ] NotificationService 测试覆盖率 > 80%
- [ ] 所有测试通过
- [ ] 包含正常场景和异常场景测试

**代码生成提示**：
```
编写单元测试：

1. CompatTestService.spec.ts：
   - 测试 createTask：成功创建任务
   - 测试 createTask：服务器不可用
   - 测试 updateTaskStatus：成功更新
   - 测试 getTaskStatus：查询存在的任务
   - 测试 getTaskStatus：查询不存在的任务
   - 使用 mock 模拟依赖

2. ResultService.spec.ts：
   - 测试 receiveResult：成功接收
   - 测试 receiveResult：数据格式错误（缺少字段）
   - 测试 receiveResult：时间格式错误
   - 测试 receiveResult：stage 值错误
   - 使用 mock 模拟依赖

3. NotificationService.spec.ts：
   - 测试 createNotification：成功创建
   - 测试 getUserNotifications：查询列表
   - 测试 markAsRead：标记已读
   - 测试 markAllAsRead：批量标记
   - 使用 mock 模拟依赖
```

### **12.2 API 集成测试**

**描述**：编写 API 接口的集成测试

**输入**：
- 控制器代码
- Supertest
- `backend/test/compat-test.e2e-spec.ts`

**输出**：
- 完整的集成测试文件

**验收标准**：
- [ ] 测试创建任务接口
- [ ] 测试查询任务接口
- [ ] 测试接收结果接口
- [ ] 测试通知接口
- [ ] 测试认证（JWT 和 API Key）
- [ ] 所有测试通过

**代码生成提示**：
```
编写集成测试：

1. 设置测试环境：
   - 创建测试应用实例
   - 设置测试数据库
   - 获取测试 JWT Token

2. 测试 POST /api/compat-test/tasks：
   - 测试成功创建
   - 测试参数验证失败
   - 测试未认证

3. 测试 GET /api/compat-test/tasks/:taskId：
   - 测试查询存在的任务
   - 测试查询不存在的任务

4. 测试 POST /api/compat-test/results：
   - 测试成功接收
   - 测试数据格式错误
   - 测试 API Key 验证失败

5. 测试通知相关接口：
   - 测试查询通知列表
   - 测试标记已读
   - 测试批量标记已读
```

### **12.3 前端组件测试**

**描述**：为前端组件编写单元测试

**输入**：
- 组件代码
- React Testing Library
- Jest
- `frontend/src/**/*.spec.tsx`

**输出**：
- 完整的组件测试文件

**验收标准**：
- [ ] 测试选择器组件的渲染和交互
- [ ] 测试 TaskProgress 组件的显示
- [ ] 测试通知组件的显示和关闭
- [ ] 测试主页面的表单提交
- [ ] 所有测试通过

**代码生成提示**：
```
编写组件测试：

1. AgentSelector.spec.tsx：
   - 测试渲染三个选项
   - 测试选择选项触发 onChange
   - 测试 disabled 状态

2. TaskProgress.spec.tsx：
   - 测试显示任务 ID
   - 测试不同状态的图标显示
   - 测试进度条显示

3. NotificationToast.spec.tsx：
   - 测试显示通知内容
   - 测试关闭按钮点击

4. 主页面测试：
   - 测试表单渲染
   - 测试表单验证
   - 测试提交功能
```

### **12.4 性能优化**

**描述**：对系统进行性能优化

**输入**：
- 完整的代码

**输出**：
- 优化后的代码

**验收标准**：
- [ ] 数据库查询添加索引
- [ ] API 响应时间 < 500ms
- [ ] 页面加载时间 < 3s
- [ ] WebSocket 消息延迟 < 5s
- [ ] 添加缓存机制（Redis）

**代码生成提示**：
```
性能优化：

1. 数据库优化：
   - 确保所有常用查询字段都有索引
   - 使用分页查询
   - 优化复杂查询

2. API 优化：
   - 添加响应缓存
   - 使用批量查询
   - 优化序列化

3. 前端优化：
   - 使用 React.memo 优化组件渲染
   - 使用虚拟滚动处理长列表
   - 懒加载组件
   - 优化图片和资源加载

4. WebSocket 优化：
   - 实现消息队列
   - 优化消息推送频率
   - 添加心跳检测
```

### **12.5 日志和监控**

**描述**：添加日志记录和监控指标

**输入**：
- 代码

**输出**：
- 完整的日志和监控代码

**验收标准**：
- [ ] 所有关键操作记录日志
- [ ] 日志格式为 JSON
- [ ] 包含时间戳、用户信息、操作类型
- [ ] 添加监控指标（API 调用次数、响应时间、错误率）
- [ ] 集成到监控系统

**代码生成提示**：
```
添加日志和监控：

1. 后端日志：
   - 使用 NestJS Logger
   - 记录关键操作（创建任务、接收结果、创建通知）
   - 记录错误和异常
   - 使用结构化日志格式

2. 监控指标：
   - 添加 Prometheus 指标（如果使用）
   - 记录 API 调用次数和响应时间
   - 记录 WebSocket 连接数
   - 记录任务执行成功率

3. 前端日志：
   - 使用 console.log 记录关键事件
   - 错误上报（如 Sentry）
```

---

## **任务执行顺序建议**

### **阶段 1：后端基础（任务 1-8）**
1. 数据库设计与迁移（任务 1）
2. 后端模块结构搭建（任务 2）
3. 仓储层实现（任务 3）
4. 服务层实现（任务 4）
5. 控制器层实现（任务 5）
6. API Key 认证实现（任务 6）
7. WebSocket Gateway 实现（任务 7）
8. 模块集成（任务 8）

### **阶段 2：前端开发（任务 9-11）**
9. 前端类型定义（任务 9）
10. 前端服务实现（任务 10）
11. 前端组件实现（任务 11）

### **阶段 3：测试与优化（任务 12）**
12. 集成测试与优化（任务 12）

---

## **注意事项**

1. **类型安全**：所有代码必须使用 TypeScript 类型定义，避免使用 `any`
2. **错误处理**：所有异步操作必须包含错误处理
3. **日志记录**：关键操作必须记录日志
4. **代码规范**：遵循项目的 ESLint 和 Prettier 配置
5. **测试覆盖**：确保单元测试覆盖率 > 80%
6. **性能要求**：API 响应时间 < 500ms，页面加载时间 < 3s
7. **安全要求**：所有接口必须经过认证和授权
8. **兼容性**：确保与现有系统兼容，不影响现有功能

---

## **完成标准**

所有任务完成后，系统应该能够：

1. ✅ 用户可以访问兼容性测试智能体页面，查看智能体介绍
2. ✅ 用户可以选择智能体类型、设备、服务器、版本，并触发任务执行
3. ✅ 系统可以向运行服务器发送任务执行指令
4. ✅ 系统可以接收外部系统 POST 的测试结果数据
5. ✅ 系统可以验证数据格式并存储到数据库
6. ✅ 系统可以通过 WebSocket 实时推送任务进度更新
7. ✅ 用户可以在页面查看任务执行进度和状态
8. ✅ 系统可以在右下角显示消息通知
9. ✅ 用户可以查看通知历史记录
10. ✅ 所有接口都有完整的认证和授权
11. ✅ 所有操作都有日志记录
12. ✅ 系统性能满足规范要求
