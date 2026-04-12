# 意见数量实时同步机制

## 概述

当用户新增或删除意见时,模块配置界面的意见数量会自动更新,无需手动刷新页面。

## 实现方案

采用**事件驱动 + 页面可见性检测**的组合方案:

### 1. 事件驱动机制

#### 事件定义
- 事件名称: `feedbackChanged`
- 触发时机: 创建意见、删除意见时
- 监听位置: 模块配置页面

#### 工具函数
```typescript
// src/utils/feedbackEvents.ts
export const triggerFeedbackChanged = () => {
  window.dispatchEvent(new CustomEvent('feedbackChanged'));
};

export const listenFeedbackChanged = (callback: () => void) => {
  window.addEventListener('feedbackChanged', callback);
  return () => {
    window.removeEventListener('feedbackChanged', callback);
  };
};
```

#### 使用示例

**触发事件** (在创建意见时):
```typescript
import { triggerFeedbackChanged } from '../../utils/feedbackEvents';

// 创建意见成功后
await feedbackService.createFeedback(values);
message.success('意见提交成功');
triggerFeedbackChanged(); // 触发事件
```

**监听事件** (在模块配置页面):
```typescript
useEffect(() => {
  const handleFeedbackChange = () => {
    fetchConfigs(); // 刷新模块列表
  };
  
  window.addEventListener('feedbackChanged', handleFeedbackChange);
  
  return () => {
    window.removeEventListener('feedbackChanged', handleFeedbackChange);
  };
}, []);
```

### 2. 页面可见性检测

当用户切换回模块配置页面时,自动刷新数据:

```typescript
useEffect(() => {
  const handleVisibilityChange = () => {
    if (document.visibilityState === 'visible') {
      fetchConfigs(); // 页面可见时刷新
    }
  };
  
  document.addEventListener('visibilitychange', handleVisibilityChange);
  
  return () => {
    document.removeEventListener('visibilitychange', handleVisibilityChange);
  };
}, []);
```

## 数据流

```
用户创建意见
    ↓
CreateFeedbackModal 提交
    ↓
后端创建意见 + 更新模块的 feedbackCount
    ↓
前端触发 feedbackChanged 事件
    ↓
FeedbackModuleConfigPage 监听到事件
    ↓
重新获取模块配置列表
    ↓
显示最新的意见数量
```

## 优势

1. **实时性**: 创建意见后立即更新,无需等待
2. **高效性**: 只在需要时刷新,不使用轮询
3. **可靠性**: 结合页面可见性检测,确保数据一致
4. **解耦**: 通过事件机制,组件间松耦合

## 扩展性

未来可以扩展支持更多事件:
- `feedbackStatusChanged`: 意见状态变更
- `moduleConfigChanged`: 模块配置变更
- `ownerChanged`: 责任人变更

## 注意事项

1. 事件监听器需要在组件卸载时清理,避免内存泄漏
2. 页面可见性检测只在用户切换标签页时触发
3. 如果需要更实时的更新,可以考虑 WebSocket 方案
