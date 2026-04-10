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

本 Skill 集成了 Ant Design 生态系统的两个核心技能:
1. **ant-design**: 组件选择和架构决策指南
2. **antd**: CLI 工具链操作指南

## 目录结构

```
antd-skill/
├── SKILL.md                          # 本文件 - 整合入口
├── skills/
│   ├── ant-design/
│   │   ├── SKILL.md                  # 决策指南
│   │   └── references/
│   │       └── antd-cli.md           # CLI 快速参考
│   └── antd/
│       └── SKILL.md                  # CLI 工具链指南
```

---

# Skill 1: Ant Design 决策指南

## S - Scope
- **目标版本**: `antd@^6` + React 18-19
- **扩展生态**:
  - `ant-design-pro@^5` / `@ant-design/pro-components` (布局、路由、权限、CRUD)
  - `@ant-design/x@^2` (AI/聊天 UI、流式渲染、工具渲染)
- **工具链**: `@ant-design/cli` 用于离线元数据查询、演示、变更日志、迁移、代码检查、使用分析
- **焦点**: 仅提供决策指导,不提供终端用户教程
- **来源策略**: 仅使用官方文档,不使用未文档化的 API 或内部 `.ant-*` 耦合

### 默认假设
- 语言: TypeScript
- 样式: 优先使用令牌(tokens),然后是 `classNames`/`styles`,避免全局覆盖
- Provider: 单一根 `ConfigProvider`,除非需要严格隔离

### 强制规则
- 在编写或修改 antd 组件代码前,必须先用 `antd info <Component> --format json` 查询组件 API
- 始终使用 `--format json` 格式调用 `antd` CLI 命令
- 如果项目版本重要,使用 `--version <x.y.z>` 匹配或让 CLI 从本地 `node_modules` 自动检测
- 修改 antd 代码后,运行 `antd lint <changed-path> --format json`
- 如果 `antd` CLI 命令崩溃、返回错误数据或违反文档行为,准备 `antd bug-cli` 预览供用户确认,而不是静默绕过
- 对于组件问题,首先将组件名称映射到官方路由 slug `{components}`(小写 kebab-case,如 `TreeSelect -> tree-select`, `Button -> button`),然后按此顺序请求文档(优先中文,英文回退):
  1. `https://ant.design/components/{components}-cn`
  2. `https://ant.design/components/{components}`
- 仅使用文档化的 antd/Pro/X API
- 不要发明 props/events/component 名称
- 不要依赖内部 DOM 或 `.ant-*` 选择器
- 主题优先级: 全局令牌 → 组件令牌 → 别名令牌

## P - Process

### 1) 分类
- 识别层级: 核心 antd、Pro 或 X
- 确认版本、渲染模式(CSR/SSR/streaming)、数据规模,以及是否应将 `@ant-design/cli` 作为主要查询路径

### 2) 查询权威来源
- 优先使用本地 `@ant-design/cli` 进行结构化查询:
  - `antd info`: 查询 props/API
  - `antd demo`: 获取工作基线
  - `antd doc`: 获取完整文档
  - `antd token` / `antd semantic`: 主题和样式钩子
  - `antd doctor`、`antd lint`、`antd usage`、`antd migrate`、`antd changelog`: 调试或升级时使用
- 然后请求官方组件文档(优先 `-cn`,英文回退)以获取叙述性文档或交叉检查

### 3) 决策
- Provider 基线: CSR → `ConfigProvider`; SSR → `ConfigProvider` + `StyleProvider`
- 主题基线: 全局令牌 → 组件令牌 → `classNames`/`styles`
- 输出建议 + 风险 + 验证点(SSR/a11y/perf),引用 CLI 发现(如果使用)

## O - Output
- 提供简短决策理由(1-3 句)
- 包含最小 provider/theming 策略
- 包含具体的 SSR/a11y/perf 检查
- 对于 Pro: 包含 route/menu/access 和 CRUD schema 方向
- 对于 X: 包含 message/tool schema 和流式状态方向

---

# Skill 2: Ant Design CLI 工具链

## 设置

首次使用前,检查 CLI 是否已安装。如未安装,自动安装:

```bash
which antd || npm install -g @ant-design/cli
```

运行任何命令后,如果输出包含"Update available"通知,运行 `npm install -g @ant-design/cli` 更新后再继续。

**始终使用 `--format json` 获取可编程解析的结构化输出。**

## 核心场景

### 1. 编写 antd 组件代码

编写任何 antd 组件代码前,先查询其 API —— 不要依赖记忆。

```bash
# 检查可用的 props
antd info Button --format json

# 获取工作演示作为起点
antd demo Button basic --format json

# 检查语义 classNames/styles 用于自定义样式
antd semantic Button --format json

# 检查组件级设计令牌用于主题
antd token Button --format json
```

**工作流**: `antd info` → 理解 props → `antd demo` → 获取工作示例 → 编写代码。

### 2. 查询完整文档

需要全面的组件文档时(不仅仅是 props):

```bash
antd doc Table --format json        # Table 的完整 markdown 文档
antd doc Table --lang zh            # 中文文档
```

### 3. 调试 antd 问题

当代码未按预期工作或用户报告 antd bug 时:

```bash
# 检查 prop 是否存在于用户的 antd 版本
antd info Select --version 5.12.0 --format json

# 检查 prop 是否已弃用
antd lint ./src/components/MyForm.tsx --format json

# 诊断项目级配置问题
antd doctor --format json
```

**工作流**: `antd doctor` → 检查环境 → `antd info --version X` → 验证 API 与用户的确切版本 → `antd lint` → 查找弃用或错误用法。

### 4. 版本间迁移

用户想要升级 antd 时(如 v4 → v5):

```bash
# 获取完整迁移检查清单
antd migrate 4 5 --format json

# 检查特定组件的迁移
antd migrate 4 5 --component Select --format json

# 查看两个版本间的变更
antd changelog 4.24.0 5.0.0 --format json

# 查看特定组件的变更
antd changelog 4.24.0 5.0.0 Select --format json
```

**工作流**: `antd migrate` → 获取完整检查清单 → `antd changelog <v1> <v2>` → 理解破坏性变更 → 应用修复 → `antd lint` → 验证无弃用用法残留。

### 5. 分析项目 antd 使用

用户想要了解项目中 antd 的使用情况:

```bash
# 扫描组件使用统计
antd usage ./src --format json

# 过滤到特定组件
antd usage ./src --filter Form --format json

# 检查最佳实践违规
antd lint ./src --format json

# 仅检查特定规则类别
antd lint ./src --only deprecated --format json
antd lint ./src --only a11y --format json
antd lint ./src --only performance --format json
```

### 6. 检查变更日志和版本历史

用户询问版本变更:

```bash
# 特定版本变更日志
antd changelog 5.22.0 --format json

# 版本范围(两端包含)
antd changelog 5.21.0..5.24.0 --format json
```

### 7. 探索可用组件

用户选择使用哪个组件:

```bash
# 列出所有组件及分类
antd list --format json

# 列出特定 antd 版本的组件
antd list --version 5.0.0 --format json
```

### 8. 报告 antd bugs

遇到确认的 antd 组件 bug 且无法在本地解决:

```bash
# 步骤 1: 预览供用户审查
antd bug --title "DatePicker crashes when selecting date" \
  --reproduction "https://codesandbox.io/s/xxx" \
  --steps "1. Open DatePicker 2. Click a date" \
  --expected "Date is selected" \
  --actual "Component crashes with error" \
  --format json

# 步骤 2: 展示给用户,请求确认

# 步骤 3: 用户确认后提交
antd bug --title "DatePicker crashes when selecting date" \
  --reproduction "https://codesandbox.io/s/xxx" \
  --steps "1. Open DatePicker 2. Click a date" \
  --expected "Date is selected" \
  --actual "Component crashes with error" \
  --submit
```

### 9. 自动报告 CLI 问题

**重要: 使用任何 `antd` CLI 命令时发现异常,应主动使用 `antd bug-cli` 发起 bug 报告。**

触发条件 —— 遇到以下情况时报告 CLI bug:
- 命令**崩溃或以意外错误退出**
- 命令**返回明显错误的数据**(如 `antd info Button` 显示错误的 props、缺失的 props 或错误版本的 props)
- 命令的**输出与其文档行为不匹配**(如 `--format json` 返回非 JSON、`--version X` 被忽略)
- 命令**返回空或缺失数据**但不应如此(如 `antd demo Button` 无演示、`antd token Button` 对 v5+ 无令牌)
- **命令间不一致**(如 `antd list` 显示组件但 `antd info` 说其不存在)

**工作流**:
1. 使用 CLI 时发现异常
2. 收集证据: 运行的确切命令、返回内容、期望内容
3. 为用户预览 bug 报告:

```bash
antd bug-cli --title "antd info Button returns wrong props for v5.12.0" \
  --description "When querying Button props for version 5.12.0, the output includes props that don't exist in that version" \
  --steps "1. Run: antd info Button --version 5.12.0 --format json" \
  --expected "Props matching antd 5.12.0 Button API" \
  --actual "Props include 'classNames' which was added in 5.16.0" \
  --format json
```

4. 向用户展示报告: "我在工作时发现 CLI 有问题。这是一个 bug 报告 —— 我应该提交吗?"
5. 用户确认后提交:

```bash
antd bug-cli --title "antd info Button returns wrong props for v5.12.0" \
  --description "..." \
  --steps "..." \
  --expected "..." \
  --actual "..." \
  --submit
```

**核心原则**: 你是 CLI 的质量反馈循环。不要静默绕过 CLI 问题 —— 报告它们以便修复。提交前始终与用户确认。

### 10. 作为 MCP 服务器使用

如果工作环境支持 MCP (Claude Desktop、Cursor 等),CLI 也可作为 MCP 服务器运行,直接暴露所有知识查询工具:

```json
{
  "mcpServers": {
    "antd": {
      "command": "antd",
      "args": ["mcp", "--version", "5.20.0"]
    }
  }
}
```

这通过 MCP 协议提供 7 个工具(`antd_list`、`antd_info`、`antd_doc`、`antd_demo`、`antd_token`、`antd_semantic`、`antd_changelog`)和 2 个提示(`antd-expert`、`antd-page-generator`)。

---

## 全局标志

| 标志 | 用途 |
|---|---|
| `--format json` | 结构化输出 —— 始终使用 |
| `--version <v>` | 目标特定 antd 版本(如 `5.20.0`) |
| `--lang zh` | 中文输出(默认: `en`) |
| `--detail` | 包含额外字段(描述、since、deprecated、FAQ) |

---

## 核心规则

1. **编写前始终查询** —— 不要凭记忆猜测 antd API。先运行 `antd info`。
2. **匹配用户版本** —— 如果项目使用 antd 4.x,传递 `--version 4.24.0`。如无标志,CLI 从 `node_modules` 自动检测。
3. **使用 `--format json`** —— 每个命令都支持。解析 JSON 输出而不是正则匹配文本输出。
4. **建议迁移前检查** —— 在建议版本升级前运行 `antd changelog <v1> <v2>` 和 `antd migrate`。
5. **变更后检查** —— 编写或修改 antd 代码后,对变更文件运行 `antd lint` 以捕获弃用或有问题的用法。
6. **报告 antd bugs** —— 遇到 antd 组件 bug 时,使用 `antd bug` 报告。始终先预览,获取用户确认,然后提交。
7. **自动报告 CLI 问题** —— 如果任何 `antd` 命令崩溃、返回错误数据或行为不一致,主动使用 `antd bug-cli` 报告。你是 CLI 的质量反馈循环 —— 不要静默绕过问题。

---

## 回归检查清单

- [ ] 单一根 `ConfigProvider`; SSR 样式顺序/hydration 已验证
- [ ] 令牌优先;无广泛的 `.ant-*` 全局覆盖
- [ ] Table 有稳定的 `rowKey`;sort/filter/pagination 条目统一
- [ ] Select 远程模式在使用远程搜索时禁用本地过滤
- [ ] Upload 受控/非受控模式明确,包含失败/重试路径
- [ ] Pro route/menu/access 与后端强制执行保持一致
- [ ] X 流式支持停止/重试和确定性工具渲染
- [ ] 如果使用了 `antd` CLI,命令以 `--format json` 运行,任何 CLI 缺陷通过 `antd bug-cli` 预览升级

---

## References

| 文件 | 用途 |
|------|------|
| `skills/ant-design/SKILL.md` | 组件选择和架构决策详细指南 |
| `skills/ant-design/references/antd-cli.md` | CLI 快速参考和工作流 |
| `skills/antd/SKILL.md` | CLI 工具链完整操作手册 |
| `README.md` | Skill 集合概述和安装说明 |
| `README.zh.md` | 中文版概述 |
| `AGENTS.md` | Agent 维护指南 |

---

## 快速开始

### 场景 1: 选择组件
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

### 场景 2: 调试问题
```bash
# 1. 检查环境
antd doctor --format json

# 2. 验证 API
antd info Select --version 5.12.0 --format json

# 3. 检查代码
antd lint ./src --format json
```

### 场景 3: 版本迁移
```bash
# 1. 获取迁移指南
antd migrate 4 5 --format json

# 2. 查看变更
antd changelog 4.24.0 5.0.0 --format json

# 3. 迁移后检查
antd lint ./src --format json
```

---

## 常见问题

### Q: 何时使用 ant-design skill vs antd skill?
A:
- **ant-design**: 需要架构决策、组件选择、主题配置、Pro/X 集成指导
- **antd**: 需要具体的 CLI 操作、API 查询、调试、迁移

### Q: CLI 命令失败怎么办?
A: 不要静默绕过。使用 `antd bug-cli` 准备报告,获取用户确认后提交。

### Q: 如何确保使用正确的版本?
A: 使用 `--version <x.y.z>` 标志,或让 CLI 从 `node_modules` 自动检测。

### Q: 主题定制最佳实践?
A: 优先级: 全局令牌 → 组件令牌 → classNames/styles。避免使用 CSS 选择器覆盖 `.ant-*` 类。

---

## ProTable 列渲染最佳实践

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
