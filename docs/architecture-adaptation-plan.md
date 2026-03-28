# 任务下发模块架构适配计划

## 1. 修改概述

根据架构图设计，修改前后端代码以适配新的架构。采用新架构直接替换原有逻辑，原有逻辑已归档。

## 2. 修改范围

### 2.1 后端修改

| 模块 | 修改内容 | 状态 |
|------|----------|------|
| 环境配置 | 配置外部服务URL | ✅ 已完成 |
| ExternalServiceClient | HTTP转发到Master | ✅ 已完成 |
| CustomTaskSenderService | 任务提交转发到Master | ✅ 已完成 |
| DevicePoolService | 设备池聚合（保留） | ✅ 已完成 |

### 2.2 前端修改

| 模块 | 修改内容 | 状态 |
|------|----------|------|
| DevicePoolList | 设备池卡片组件 | ✅ 已完成 |
| DeviceDetailModal | 设备详情弹窗 | ✅ 已完成 |
| TaskDispatch | 集成设备池展示 | ✅ 已完成 |

## 3. 架构变更说明

### 3.1 新架构流程

```
前端 → 后端 → Master → Worker/Supertest
                  ↓
              设备管理
                  ↓
              任务调度
```

### 3.2 已删除的功能开关

- `ENABLE_EXTERNAL_MASTER` - 不再需要，直接使用新架构

### 3.3 原有逻辑归档

原有本地处理逻辑已归档到 `docs/legacy-architecture-archive.md`

## 4. 环境配置

```env
# 外部服务配置（Master服务）
DEVICE_SERVICE_URL=http://localhost:8081
TASK_SERVICE_URL=http://localhost:8081

# 后端URL（用于回调）
BACKEND_URL=http://localhost:3000
```

## 5. API接口

### 5.1 后端 → Master 接口

| 接口 | 方法 | 描述 |
|------|------|------|
| /master/task/submit | POST | 提交任务到Master |
| /master/device/select | POST | 选择设备 |
| /master/device-pool | GET | 获取设备池 |
| /master/device/status | POST | 更新设备状态 |
| /master/client/register | POST | 注册Client |

### 5.2 回调接口

| 接口 | 方法 | 描述 |
|------|------|------|
| /dispatcher/callback/result | POST | 任务结果回调 |

## 6. 验收标准

- [x] ExternalServiceClient 实现HTTP转发
- [x] CustomTaskSenderService 转发任务到Master
- [x] 前端设备池卡片展示
- [x] 前端设备详情弹窗
- [ ] Master服务实现（外部服务）
- [ ] Worker服务实现（外部服务）
- [ ] Client服务实现（外部服务）
- [ ] 集成测试

## 7. 相关文档

- [架构接口文档](./architecture-api-document.md)
- [架构差异分析](./architecture-diff-analysis.md)
- [原有架构归档](./legacy-architecture-archive.md)
- [架构图维护规则](../.trae/rules/architecture-maintenance.md)
