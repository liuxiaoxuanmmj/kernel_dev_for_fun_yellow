# Ant Design Tooltip 最佳实践指南

## 概述

本指南总结了在 Ant Design v6 和 Ant Design Pro 5 环境中使用 Tooltip 组件的最佳实践，特别是针对 ProTable 中的长文本显示场景。

## 核心原则

### 1. 避免嵌套 DOM 结构

**❌ 错误做法：**
```tsx
<Tooltip title={<div style={{ maxWidth: '400px' }}>{text}</div>}>
  <a>{text}</a>
</Tooltip>
```

**✅ 正确做法：**
```tsx
<Tooltip title={<span style={{ color: '#fff' }}>{text}</span>}>
  <a>{text}</a>
</Tooltip>
```

**原因：**
- 在 `title` 中使用 `<div>` 会导致双箭头问题
- Ant Design 会为 `title` 中的 DOM 元素创建额外的渲染层
- 使用 `<span>` 包裹文本是最安全的方式

### 2. 使用 `styles` 而非内联样式

**❌ 错误做法：**
```tsx
<Tooltip 
  title={<div style={{ maxWidth: '400px', maxHeight: '200px', overflow: 'auto' }}>{text}</div>}
>
```

**✅ 正确做法：**
```tsx
<Tooltip 
  title={text}
  styles={{
    root: { maxWidth: '400px' },
    container: { maxHeight: '200px', overflow: 'auto' }
  }}
>
```

**原因：**
- `styles` 是 Ant Design v6 推荐的方式
- 提供更好的类型安全和性能
- 避免嵌套 DOM 结构

### 3. 理解 Semantic DOM 结构

Tooltip 的 DOM 结构：
```
root (根元素)
├── container (内容元素)
└── arrow (箭头元素)
```

**样式应用：**
- `root` - 控制整个 Tooltip 的最大宽度、定位等
- `container` - 控制内容区域的高度、滚动、背景色等
- `arrow` - 控制箭头样式（通常不需要自定义）

## ProTable 集成

### 使用 `ellipsis` 配置

**推荐配置：**
```tsx
const columns: ProColumns<DataType>[] = [
  {
    title: '描述',
    dataIndex: 'description',
    width: '40%',
    ellipsis: {
      showTitle: false,  // 禁用默认的 title 属性
    },
    render: (text, record) => (
      <Tooltip title={text}>
        <a href={record.url}>{text}</a>
      </Tooltip>
    )
  }
]
```

**关键点：**
- `ellipsis: { showTitle: false }` - 禁用浏览器原生 tooltip
- ProTable 会自动处理文本溢出和省略号
- 避免与 Ant Design Tooltip 冲突

## 响应式设计

### 使用 CSS `min()` 函数

**推荐配置：**
```tsx
<Tooltip
  styles={{
    root: {
      maxWidth: 'min(400px, 90vw)',  // 不超过 400px 或 90% 视口宽度
    },
    container: {
      maxHeight: 'min(200px, 50vh)',  // 不超过 200px 或 50% 视口高度
    }
  }}
>
```

**优势：**
- 在大屏幕上使用固定尺寸
- 在小屏幕上自动适应视口
- 确保 Tooltip 永远不会超出视口

## 长文本处理

### 添加滚动条

**推荐配置：**
```tsx
<Tooltip
  title={text}
  styles={{
    container: {
      maxHeight: 'min(200px, 50vh)',
      overflow: 'auto',           // 超出时显示滚动条
      wordBreak: 'break-word',    // 长单词换行
    }
  }}
>
```

**关键属性：**
- `overflow: 'auto'` - 内容超出时显示滚动条
- `wordBreak: 'break-word'` - 长单词在任意位置换行
- `wordBreak: 'break-all'` - 更激进的换行（适用于单号等）

## 颜色和样式

### 实色背景

**推荐配置：**
```tsx
<Tooltip
  title={<span style={{ color: '#fff' }}>{text}</span>}
  color="#1f1f1f"  // 实色背景
  styles={{
    container: {
      backgroundColor: '#1f1f1f',  // 双重确保
    }
  }}
>
```

**关键点：**
- 使用实色（如 `#1f1f1f`）而非透明色（如 `rgba(0, 0, 0, 0.85)`）
- 在 `title` 中包裹 `<span>` 并设置文本颜色
- 使用 `color` 属性设置背景色
- 在 `container` 中也设置 `backgroundColor` 双重确保

### 颜色选择建议

**推荐颜色：**
- 深灰背景：`#1f1f1f` 或 `#2d2d2d`
- 白色文本：`#fff` 或 `#ffffff`
- 避免使用纯黑（`#000`），视觉上太刺眼

## 定位和箭头

### 基本定位

**推荐配置：**
```tsx
<Tooltip
  title={text}
  placement="topLeft"  // 从左上角显示
>
```

**常用 placement 值：**
- `top` - 顶部居中
- `topLeft` - 左上角（推荐用于表格）
- `topRight` - 右上角
- `bottom` - 底部居中
- `left` - 左侧
- `right` - 右侧

### 箭头配置

**默认配置（推荐）：**
```tsx
<Tooltip title={text}>
  {/* 使用默认箭头配置 */}
</Tooltip>
```

**自定义配置：**
```tsx
<Tooltip 
  title={text}
  arrow={{ pointAtCenter: false }}  // 箭头不指向中心
>
```

## 完整示例

### ProTable 中的最佳实践

```tsx
import { Tooltip } from 'antd'
import type { ProColumns } from '@ant-design/pro-components'

const columns: ProColumns<MR>[] = [
  {
    title: 'MR描述',
    dataIndex: 'description',
    key: 'description',
    width: '40%',
    ellipsis: {
      showTitle: false,  // 禁用默认 title
    },
    render: (text: string, record: MR) => (
      <Tooltip
        title={<span style={{ color: '#fff' }}>{text}</span>}
        placement="topLeft"
        color="#1f1f1f"
        styles={{
          root: {
            maxWidth: 'min(400px, 90vw)',
          },
          container: {
            maxHeight: 'min(200px, 50vh)',
            overflow: 'auto',
            wordBreak: 'break-word',
            backgroundColor: '#1f1f1f',
          }
        }}
      >
        <a
          href={record.mrUrl}
          target="_blank"
          rel="noopener noreferrer"
          style={{ color: '#1890ff' }}
        >
          {text}
        </a>
      </Tooltip>
    )
  },
  {
    title: '单号',
    dataIndex: 'numbers',
    key: 'numbers',
    width: '15%',
    ellipsis: {
      showTitle: false,
    },
    render: (numbers: string[]) => {
      const displayText = numbers.join(', ')
      return (
        <Tooltip
          title={<span style={{ color: '#fff' }}>{displayText}</span>}
          placement="topLeft"
          color="#1f1f1f"
          styles={{
            root: {
              maxWidth: 'min(300px, 80vw)',
            },
            container: {
              maxHeight: 'min(150px, 40vh)',
              overflow: 'auto',
              wordBreak: 'break-all',
            }
          }}
        >
          <span>{displayText}</span>
        </Tooltip>
      )
    }
  }
]
```

## 常见问题

### Q1: 为什么会出现双箭头？

**原因：**
- 在 `title` 中使用了 `<div>` 等块级元素
- 嵌套了多层 DOM 结构

**解决方案：**
- 使用 `<span>` 包裹文本
- 或直接使用文本字符串

### Q2: 为什么文本颜色不正确？

**原因：**
- `styles.container.color` 可能被内部样式覆盖

**解决方案：**
- 在 `title` 中包裹 `<span style={{ color: '#fff' }}>`
- 这是最高优先级的样式设置方式

### Q3: 为什么背景是透明的？

**原因：**
- 没有设置 `color` 属性
- 或使用了 `rgba()` 透明色

**解决方案：**
- 使用 `color="#1f1f1f"` 设置实色背景
- 在 `container` 中也设置 `backgroundColor`

### Q4: 为什么滚动条不显示？

**原因：**
- `overflow` 设置在 `root` 而非 `container` 上
- 没有设置 `maxHeight`

**解决方案：**
- 在 `container` 中设置 `overflow: 'auto'`
- 设置 `maxHeight` 限制高度

### Q5: 如何处理页面放大时的显示问题？

**解决方案：**
- 使用 `min()` 函数实现响应式尺寸
- 例如：`maxWidth: 'min(400px, 90vw)'`
- 确保 Tooltip 在任何缩放级别都能正常显示

## 性能优化

### 避免频繁重建

**不推荐：**
```tsx
<Tooltip 
  title={text}
  fresh           // 每次都重新渲染
  destroyOnHidden // 隐藏时销毁
>
```

**推荐：**
```tsx
<Tooltip title={text}>
  {/* 使用默认配置，利用 Ant Design 的缓存机制 */}
</Tooltip>
```

### 延迟配置

**推荐配置：**
```tsx
<Tooltip 
  title={text}
  mouseEnterDelay={0.3}  // 适当的显示延迟
  mouseLeaveDelay={0.2}  // 适当的隐藏延迟
>
```

## 可访问性

### 键盘导航

确保 Tooltip 的触发元素可以接收键盘焦点：
```tsx
<Tooltip title={text}>
  <a href="..." tabIndex={0}>{text}</a>
</Tooltip>
```

### 屏幕阅读器

为重要信息提供 `aria-label`：
```tsx
<Tooltip title={text}>
  <span aria-label={text}>{text}</span>
</Tooltip>
```

## 总结

1. **避免嵌套 DOM** - 使用 `<span>` 包裹文本
2. **使用 `styles` API** - 而非内联样式
3. **理解 Semantic DOM** - 正确应用 `root` 和 `container` 样式
4. **ProTable 集成** - 使用 `ellipsis: { showTitle: false }`
5. **响应式设计** - 使用 `min()` 函数
6. **长文本处理** - 设置 `overflow: 'auto'` 和 `maxHeight`
7. **实色背景** - 使用 `color` 属性和 `backgroundColor`
8. **文本颜色** - 在 `title` 中设置 `<span>` 样式
9. **定位优化** - 使用合适的 `placement`
10. **性能考虑** - 避免不必要的重建和销毁

## 参考资料

- [Ant Design Tooltip 文档](https://ant.design/components/tooltip-cn)
- [Ant Design Pro Table 文档](https://pro.ant.design/components/table-cn)
- [Ant Design CLI 工具](https://www.npmjs.com/package/@ant-design/cli)
