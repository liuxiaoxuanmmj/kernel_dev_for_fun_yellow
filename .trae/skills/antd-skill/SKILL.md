---
name: antd-skill
description: Ant Design 生态系统完整技能包,包含 antd v6、Ant Design Pro 5、ProComponents、Ant Design X v2 的决策指南,以及 @ant-design/cli 离线工具链支持。提供组件选择、API查询、主题配置、调试迁移等全流程支持。
allowed-tools:
  - Bash(antd *)
  - Bash(antd bug*)
  - Bash(antd bug-cli*)
  - Bash(npm install -g @ant-design/cli*)
  - Bash(which antd)
---

# Ant Design Skills - 完整指南

本 Skill 集成了 Ant Design 生态系统的多个核心技能,提供从前端组件开发到后端集成的全流程支持。

**重要**: 所有命令必须在项目根目录（`kernel_dev_for_fun`）下执行,以确保正确访问项目配置和依赖。

## 目录结构

```
antd-skill/
├── SKILL.md                          # 本文件 - 整合入口和快速指引
├── README.md                         # 英文版概述
├── README.zh.md                      # 中文版概述
└── skills/
    ├── ant-design/
    │   ├── SKILL.md                  # 组件选择和架构决策指南
    │   ├── LICENSE
    │   └── references/
    │       └── antd-cli.md           # CLI 快速参考
    ├── antd/
    │   ├── SKILL.md                  # CLI 工具链完整操作手册
    │   └── LICENSE
    └── table-column-filter/
        └── SKILL.md                  # ProTable 列筛选功能实现指南
```

## 子技能概览

### 1. ant-design - 组件选择和架构决策

**用途**: 当需要架构决策、组件选择、主题配置、Pro/X 集成指导时使用。

**核心能力**:
- antd v6 + React 18-19 组件选择建议
- Ant Design Pro 5 / ProComponents 集成
- Ant Design X v2 (AI/聊天 UI) 集成
- 主题配置和令牌系统
- SSR/a11y/performance 最佳实践

**详细文档**: [skills/ant-design/SKILL.md](skills/ant-design/SKILL.md)

### 2. antd - CLI 工具链操作

**用途**: 需要具体的 CLI 操作、API 查询、调试、迁移时使用。

**核心能力**:
- 离线查询组件 API (`antd info`)
- 获取工作演示 (`antd demo`)
- 查询主题令牌 (`antd token`)
- 代码检查 (`antd lint`)
- 版本迁移 (`antd migrate`)
- 使用分析 (`antd usage`)
- Bug 报告 (`antd bug`, `antd bug-cli`)

**详细文档**: [skills/antd/SKILL.md](skills/antd/SKILL.md)

### 3. table-column-filter - ProTable 列筛选功能

**用途**: 在 ProTable 中实现列筛选功能,特别是多选筛选功能。

**核心能力**:
- 自定义 filterDropdown 实现
- 多选筛选功能
- 前后端集成方案
- 状态管理和数据流
- 常见问题解决方案

**详细文档**: [skills/table-column-filter/SKILL.md](skills/table-column-filter/SKILL.md)

## 快速开始

### 环境准备

在项目根目录下执行:

```bash
# 检查并安装 CLI
which antd || npm install -g @ant-design/cli
```

### 常用场景

#### 场景 1: 选择组件并查询 API

```bash
# 1. 列出可用组件
antd list --format json

# 2. 查询组件 API
antd info Table --format json

# 3. 获取演示
antd demo Table basic --format json

# 4. 检查主题令牌
antd token Table --format json
```

#### 场景 2: 调试问题

```bash
# 1. 检查环境
antd doctor --format json

# 2. 验证 API
antd info Select --version 5.12.0 --format json

# 3. 检查代码
antd lint ./src --format json
```

#### 场景 3: 版本迁移

```bash
# 1. 获取迁移指南
antd migrate 4 5 --format json

# 2. 查看变更
antd changelog 4.24.0 5.0.0 --format json

# 3. 迁移后检查
antd lint ./src --format json
```

#### 场景 4: 实现 ProTable 列筛选

参考 [table-column-filter skill](skills/table-column-filter/SKILL.md) 获取完整实现指南,包括:
- 前端自定义 filterDropdown
- 后端 DTO 和 Service 实现
- 状态管理和数据流
- 常见问题解决方案

---

# 核心规则

## 强制规则

1. **编写前始终查询** —— 不要凭记忆猜测 antd API。先运行 `antd info`。
2. **匹配用户版本** —— 如果项目使用 antd 4.x,传递 `--version 4.24.0`。如无标志,CLI 从 `node_modules` 自动检测。
3. **使用 `--format json`** —— 每个命令都支持。解析 JSON 输出而不是正则匹配文本输出。
4. **建议迁移前检查** —— 在建议版本升级前运行 `antd changelog <v1> <v2>` 和 `antd migrate`。
5. **变更后检查** —— 编写或修改 antd 代码后,对变更文件运行 `antd lint` 以捕获弃用或有问题的用法。
6. **报告 antd bugs** —— 遇到 antd 组件 bug 时,使用 `antd bug` 报告。始终先预览,获取用户确认,然后提交。
7. **自动报告 CLI 问题** —— 如果任何 `antd` 命令崩溃、返回错误数据或行为不一致,主动使用 `antd bug-cli` 报告。你是 CLI 的质量反馈循环 —— 不要静默绕过问题。

## 默认假设

- 语言: TypeScript
- 样式: 优先使用令牌(tokens),然后是 `classNames`/`styles`,避免全局覆盖
- Provider: 单一根 `ConfigProvider`,除非需要严格隔离

## 主题优先级

全局令牌 → 组件令牌 → 别名令牌 → classNames/styles

---

# 全局标志

| 标志 | 用途 |
|---|---|
| `--format json` | 结构化输出 —— 始终使用 |
| `--version <v>` | 目标特定 antd 版本(如 `5.20.0`) |
| `--lang zh` | 中文输出(默认: `en`) |
| `--detail` | 包含额外字段(描述、since、deprecated、FAQ) |

---

# 回归检查清单

- [ ] 单一根 `ConfigProvider`; SSR 样式顺序/hydration 已验证
- [ ] 令牌优先;无广泛的 `.ant-*` 全局覆盖
- [ ] Table 有稳定的 `rowKey`;sort/filter/pagination 条目统一
- [ ] Select 远程模式在使用远程搜索时禁用本地过滤
- [ ] Upload 受控/非受控模式明确,包含失败/重试路径
- [ ] Pro route/menu/access 与后端强制执行保持一致
- [ ] X 流式支持停止/重试和确定性工具渲染
- [ ] 如果使用了 `antd` CLI,命令以 `--format json` 运行,任何 CLI 缺陷通过 `antd bug-cli` 预览升级

---

# 详细文档索引

| 文件 | 用途 |
|------|------|
| [skills/ant-design/SKILL.md](skills/ant-design/SKILL.md) | 组件选择和架构决策详细指南 |
| [skills/ant-design/references/antd-cli.md](skills/ant-design/references/antd-cli.md) | CLI 快速参考和工作流 |
| [skills/antd/SKILL.md](skills/antd/SKILL.md) | CLI 工具链完整操作手册 |
| [skills/table-column-filter/SKILL.md](skills/table-column-filter/SKILL.md) | ProTable 列筛选功能实现指南 |
| [README.md](README.md) | Skill 集合概述和安装说明 |
| [README.zh.md](README.zh.md) | 中文版概述 |

---

# 常见问题

### Q: 何时使用哪个子技能?

A:
- **ant-design**: 需要架构决策、组件选择、主题配置、Pro/X 集成指导
- **antd**: 需要具体的 CLI 操作、API 查询、调试、迁移
- **table-column-filter**: 需要在 ProTable 中实现列筛选功能

### Q: CLI 命令失败怎么办?

A: 不要静默绕过。使用 `antd bug-cli` 准备报告,获取用户确认后提交。

### Q: 如何确保使用正确的版本?

A: 使用 `--version <x.y.z>` 标志,或让 CLI 从 `node_modules` 自动检测。

### Q: 主题定制最佳实践?

A: 优先级: 全局令牌 → 组件令牌 → classNames/styles。避免使用 CSS 选择器覆盖 `.ant-*` 类。

---

# ProTable 列渲染最佳实践

### 问题：valueEnum 覆盖自定义 render

在 ProTable 的列配置中，如果同时存在 `valueType`、`valueEnum` 和 `render` 函数，ProTable 会优先使用 `valueEnum` 的配置来渲染，导致自定义的 `render` 函数被忽略。

#### 错误示例

```tsx
const columns: ProColumns<Branch>[] = [
  {
    title: '类型',
    dataIndex: 'type',
    key: 'type',
    valueType: 'select',  // ❌ 会导致 render 被忽略
    valueEnum: {          // ❌ 会导致 render 被忽略
      HIONE_DEV: { text: 'HIONE开发分支', status: 'Processing' },
      HIONE_MAIN: { text: 'HIONE主线分支', status: 'Success' },
    },
    render: (type: string) => {
      // 这个 render 函数不会被执行！
      return <Tag color="blue">{type}</Tag>
    },
  },
]
```

#### 正确示例

如果需要自定义渲染，移除 `valueType` 和 `valueEnum`，只保留 `render` 函数：

```tsx
const columns: ProColumns<Branch>[] = [
  {
    title: '类型',
    dataIndex: 'type',
    key: 'type',
    // ✅ 移除 valueType 和 valueEnum
    render: (type: string) => {
      const colorMap: Record<string, string> = {
        'HIONE_DEV': 'blue',
        'HIONE_MAIN': 'green',
        'COMMERCIAL': 'purple',
        'INTERNAL': 'orange',
      }
      return <Tag color={colorMap[type] || 'default'}>{formatBranchType(type)}</Tag>
    },
  },
]
```

### valueEnum 的 status 属性

`valueEnum` 中的 `status` 属性（如 `Processing`、`Success`、`Warning`、`Default`）会被 ProTable 转换为 Badge 组件的 status 样式，显示为带圆点的样式：

```tsx
valueEnum: {
  HIONE_DEV: { text: 'HIONE开发分支', status: 'Processing' },  // 蓝色圆点（闪烁）
  HIONE_MAIN: { text: 'HIONE主线分支', status: 'Success' },     // 绿色圆点
  COMMERCIAL: { text: '商业版分支', status: 'Warning' },         // 黄色圆点
  INTERNAL: { text: '内部分支', status: 'Default' },             // 灰色圆点
}
```

如果需要 Tag 样式（彩色背景 + 同色文字），必须使用自定义 `render` 函数。

### Tag 组件颜色预设

Ant Design 的 Tag 组件支持预设颜色名，会自动应用 filled 样式（浅色背景 + 同色文字）：

| 颜色名 | 背景色 | 文字色 |
|--------|--------|--------|
| `blue` | 浅蓝色 | 蓝色 |
| `green` | 浅绿色 | 绿色 |
| `purple` | 浅紫色 | 紫色 |
| `orange` | 浅橙色 | 橙色 |
| `success` | 浅绿色 | 绿色 |
| `warning` | 浅黄色 | 黄色 |
| `default` | 浅灰色 | 灰色 |

### 统一样式原则

确保表格列和下拉列表使用相同的组件和颜色配置，保持 UI 一致性：

```tsx
// 表格列
render: (type: string) => (
  <Tag color={colorMap[type]} style={{ margin: 0 }}>{formatBranchType(type)}</Tag>
)

// 下拉列表
<Select.Option value={type}>
  <Tag color={colorMap[type]} style={{ margin: 0 }}>{label}</Tag>
</Select.Option>
```
