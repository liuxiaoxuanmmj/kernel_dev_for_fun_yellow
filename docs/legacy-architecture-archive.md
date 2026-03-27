# 原有架构逻辑归档文档

## 1. 概述

本文档记录了任务下发模块原有的本地处理架构逻辑，供参考和回溯使用。

## 2. 原有架构流程

### 2.1 任务提交流程

```
前端 → 后端 → ForwarderService → 设备执行
                  ↓
              本地CIDA处理
                  ↓
              Supertest平台
```

### 2.2 核心组件

| 组件 | 职责 |
|------|------|
| ForwarderService | 管理远程设备转发器 |
| CustomTaskSenderService | 本地任务处理 |
| DeviceStatusService | 设备状态管理 |

## 3. 原有代码逻辑

### 3.1 本地任务处理逻辑

```typescript
// 原有 submitCustomTask 方法逻辑
async submitCustomTask(taskData: any): Promise<any> {
  const isRemote = taskData.getIsRemote?.() || taskData.isRemote || taskData.is_remote || false;
  
  let forwarder: any = null;
  
  // 远程设备：选择Forwarder
  if (isRemote) {
    forwarder = await this.forwarderService.selectForwarder(taskData);
    if (!forwarder) {
      return { success: false, message: 'No available forwarder found' };
    }
  }

  const taskId = taskData.id;

  // 标记设备忙碌
  await this.deviceStatusService.markDeviceBusy(
    taskData.getDeviceIp?.() || taskData.deviceIp || taskData.device_ip,
    taskData.getDeviceSn?.() || taskData.deviceSn || taskData.device_sn,
    taskId,
  );

  // 创建任务记录
  await this.taskStatusService.create({
    taskId,
    status: 'PENDING',
    testCases: taskData.getTestCases?.() || taskData.testCases || taskData.test_cases,
    testType: taskData.getTestType?.() || taskData.testType || taskData.test_type,
    isLocal: !isRemote,
    submittedAt: new Date(),
    progress: 0,
    currentTest: null,
  });

  // 刷机处理
  const flashOptions = taskData.getFlashOptions?.() || taskData.flashOptions || taskData.flash_options;
  const enableFlash = flashOptions?.enableFlash || flashOptions?.enable_flash || false;
  const imageUrl = flashOptions?.imageUrl || flashOptions?.image_url || '';

  if (enableFlash && imageUrl) {
    await this.taskStatusService.update(taskId, { status: 'FLASHING' });
    
    const flashResult = await this.forwarderService.executeFlash({
      isRemote: isRemote,
      imageUrl: imageUrl,
      taskId: taskId,
      forwarderId: forwarder?.forwarder_id,
    });
    
    if (!flashResult.success) {
      await this.taskStatusService.update(taskId, {
        status: 'FAILED',
        error: `Flash failed: ${flashResult.message}`,
      });
      
      await this.deviceStatusService.markDeviceFree(
        taskData.getDeviceIp?.() || taskData.deviceIp || taskData.device_ip,
        taskData.getDeviceSn?.() || taskData.deviceSn || taskData.device_sn,
      );
      return { success: false, message: `Flash failed: ${flashResult.message}`, task_id: taskId };
    }
  }

  // 提交任务
  let result: any;
  if (isRemote && forwarder) {
    result = await this.forwarderService.submitTask(forwarder.forwarder_id, task);
  } else {
    result = await this.submitLocalTask(task);
  }

  if (result.success) {
    await this.taskStatusService.update(taskId, {
      status: 'RUNNING',
      ...(forwarder && { forwarder: forwarder.forwarder_id }),
    });
    
    this.startPolling(taskId);
  }

  return { success: result.success, message: result.message, task_id: taskId };
}
```

### 3.2 本地CIDA任务处理

```typescript
// 原 processLocalCidaTask 方法
private async processLocalCidaTask(task: any): Promise<any> {
  const { device_sn, device_ip, test_cases, enable_flash, image_url, hm_test_branch } = task;
  
  // 读取CIDA配置
  let cidaConfig = await this.forwarderService.readCidaConfig(false);
  const testPort = 48515;
  cidaConfig = { ...cidaConfig, port: testPort };
  cidaConfig = this.forwarderService.changeCidaConfig(
    cidaConfig, false, device_sn, device_ip, test_cases, enable_flash, image_url, hm_test_branch
  );
  
  // 调用Supertest
  const supertestHost = process.env.SUPERTEST_HOST || device_ip;
  const supertestPort = process.env.SUPERTEST_PORT || 9999;
  const supertestUrl = `http://${supertestHost}:${supertestPort}/api/controller/send`;
  
  const supertestResponse = await this.forwarderService.sendRequestToSupertest(supertestUrl, cidaConfig);
  
  if (!supertestResponse) {
    return { success: false, message: 'Failed to submit task to supertest', taskId: task.taskId };
  }
  
  // 保存supertestTaskId
  let supertestTaskId: string | null = null;
  if (supertestResponse.data.msg) {
    supertestTaskId = String(supertestResponse.data.msg);
    
    const taskStatus = await this.taskStatusService.findOne(task.taskId);
    if (taskStatus) {
      let logLink: string | undefined;
      if (taskStatus.test_type === 'CIDA') {
        const logHost = process.env.SUPERTEST_LOG_HOST || '10.30.221.182';
        logLink = `http://${logHost}/robot/${supertestTaskId}/0/log`;
      }
      
      await this.taskStatusService.update(task.taskId, {
        supertestTaskId: supertestTaskId,
        ...(logLink && { logLink }),
      });
    }
  }
  
  return {
    success: true,
    message: 'Local CIDA task submitted successfully',
    taskId: task.taskId,
    supertestTaskId,
    supertestResponse: supertestResponse.data
  };
}
```

### 3.3 Forwarder选择逻辑

```typescript
// 原 ForwarderService.selectForwarder 方法
async selectForwarder(criteria: any): Promise<any> {
  const forwarders = await this.getOnlineForwarders();
  
  if (forwarders.length === 0) {
    return null;
  }
  
  // 按设备型号筛选
  if (criteria.device_model) {
    const matched = forwarders.filter(f => 
      f.devices?.some((d: any) => d.device_model === criteria.device_model)
    );
    if (matched.length > 0) {
      return matched[Math.floor(Math.random() * matched.length)];
    }
  }
  
  // 按IP筛选
  if (criteria.device_ip) {
    const matched = forwarders.filter(f => 
      f.devices?.some((d: any) => d.ip_address === criteria.device_ip)
    );
    if (matched.length > 0) {
      return matched[0];
    }
  }
  
  // 随机选择
  return forwarders[Math.floor(Math.random() * forwarders.length)];
}
```

### 3.4 设备状态管理

```typescript
// 原 DeviceStatusService 方法
async markDeviceBusy(ip: string, sn: string, taskId: number): Promise<void> {
  const key = `device:${ip}:${sn}`;
  await this.redis.set(key, JSON.stringify({
    status: 'BUSY',
    taskId: taskId,
    timestamp: new Date().toISOString(),
  }));
}

async markDeviceFree(ip: string, sn: string): Promise<void> {
  const key = `device:${ip}:${sn}`;
  await this.redis.set(key, JSON.stringify({
    status: 'NORMAL',
    taskId: null,
    timestamp: new Date().toISOString(),
  }));
}

async getDeviceStatus(ip: string, sn: string): Promise<any> {
  const key = `device:${ip}:${sn}`;
  const data = await this.redis.get(key);
  return data ? JSON.parse(data) : { status: 'UNKNOWN', taskId: null };
}
```

## 4. 原有接口列表

### 4.1 Forwarder相关接口

| 接口 | 方法 | 描述 |
|------|------|------|
| /dispatcher/forwarder/register | POST | 注册Forwarder |
| /dispatcher/forwarder/heartbeat | POST | Forwarder心跳 |
| /dispatcher/forwarder/:id | GET | 获取Forwarder详情 |
| /dispatcher/forwarder/:id/devices | PUT | 刷新设备列表 |
| /dispatcher/forwarder/:id/devices/:device_id/status | PUT | 更新设备状态 |
| /dispatcher/forwarder/select | POST | 选择Forwarder |

### 4.2 任务相关接口

| 接口 | 方法 | 描述 |
|------|------|------|
| /dispatcher/run/task | POST | 提交任务 |
| /dispatcher/tasks/:id | GET | 获取任务详情 |
| /dispatcher/tasks/:id/status | GET | 获取任务状态 |
| /dispatcher/tasks/:id/cancel | POST | 取消任务 |
| /dispatcher/tasks/:id/pause | POST | 暂停任务 |
| /dispatcher/tasks/:id/resume | POST | 继续任务 |

## 5. 原有数据结构

### 5.1 Forwarder数据结构

```typescript
interface Forwarder {
  forwarder_id: string;
  ip: string;
  port: number;
  status: 'online' | 'offline';
  devices: Device[];
  last_heartbeat: Date;
  created_at: Date;
}

interface Device {
  device_id: string;
  device_sn: string;
  device_model: string;
  ip_address: string;
  status: 'online' | 'offline' | 'busy' | 'error';
  forwarder_id: string;
}
```

### 5.2 任务数据结构

```typescript
interface TaskStatus {
  id: number;
  taskId: string;
  status: 'CREATED' | 'PENDING' | 'RUNNING' | 'COMPLETED' | 'FAILED' | 'CANCELLED';
  testType: string;
  testCases: string[];
  isLocal: boolean;
  forwarder?: string;
  supertestTaskId?: string;
  logLink?: string;
  progress?: number;
  currentTest?: string;
  createdAt: Date;
  submittedAt?: Date;
  completedAt?: Date;
}
```

## 6. 迁移说明

### 6.1 已迁移功能

| 原有功能 | 新架构位置 |
|----------|------------|
| Forwarder管理 | Master服务 |
| 任务调度 | Master服务 |
| 设备选择 | Master服务 |
| 任务执行 | Worker服务 |
| 设备操作 | Worker → Client (WebSocket) |
| 状态更新 | Worker → Master (Kafka) |

### 6.2 保留功能

| 功能 | 位置 |
|------|------|
| 任务记录存储 | 后端 (PostgreSQL) |
| 设备状态缓存 | 后端 (Redis) |
| 测试用例管理 | 后端 |
| 日志分析 | 后端 |
| API转发 | 后端 → Master |

## 7. 注意事项

1. 本文档仅供参考，原有代码已被新架构替代
2. 如需回退，请参考Git历史记录
3. 新架构不再支持本地Forwarder模式，所有远程设备由Master统一管理
