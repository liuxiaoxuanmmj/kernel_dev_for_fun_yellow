// mcp-antd-server.ts
import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
  type CallToolRequest,
} from '@modelcontextprotocol/sdk/types.js';

// ============================================
// 1. 组件注册表（确保唯一性）
// ============================================

interface ComponentMeta {
  name: string;
  category: 'general' | 'layout' | 'navigation' | 'data-entry' | 'data-display' | 'feedback';
  props: Record<string, PropDefinition>;
  description: string;
}

interface PropDefinition {
  type: 'string' | 'number' | 'boolean' | 'array' | 'object' | 'function';
  required?: boolean;
  default?: unknown;
  description: string;
  enum?: string[];
}

// 使用 Map 确保组件名称唯一
class ComponentRegistry {
  private components = new Map<string, ComponentMeta>();
  private categories = new Map<string, Set<string>>();

  register(component: ComponentMeta): void {
    if (this.components.has(component.name)) {
      throw new Error(`Component "${component.name}" already registered!`);
    }
    
    this.components.set(component.name, component);
    
    // 按分类索引
    if (!this.categories.has(component.category)) {
      this.categories.set(component.category, new Set());
    }
    this.categories.get(component.category)!.add(component.name);
  }

  get(name: string): ComponentMeta | undefined {
    return this.components.get(name);
  }

  getAll(): ComponentMeta[] {
    return Array.from(this.components.values());
  }

  getByCategory(category: string): ComponentMeta[] {
    const names = this.categories.get(category);
    if (!names) return [];
    return Array.from(names).map(n => this.components.get(n)!).filter(Boolean);
  }

  has(name: string): boolean {
    return this.components.has(name);
  }
}

// ============================================
// 2. Ant Design 组件定义
// ============================================

const registry = new ComponentRegistry();

// General 组件
registry.register({
  name: 'Button',
  category: 'general',
  description: 'Ant Design 按钮组件，用于触发操作',
  props: {
    type: { 
      type: 'string', 
      enum: ['primary', 'default', 'dashed', 'text', 'link'],
      default: 'default',
      description: '按钮类型' 
    },
    size: { 
      type: 'string', 
      enum: ['large', 'middle', 'small'],
      default: 'middle',
      description: '按钮尺寸' 
    },
    disabled: { type: 'boolean', default: false, description: '是否禁用' },
    loading: { type: 'boolean', default: false, description: '加载状态' },
    icon: { type: 'string', description: '图标名称' },
    children: { type: 'string', required: true, description: '按钮文本' },
    onClick: { type: 'function', description: '点击回调函数' }
  }
});

registry.register({
  name: 'Icon',
  category: 'general',
  description: '图标组件',
  props: {
    type: { type: 'string', required: true, description: '图标类型' },
    style: { type: 'object', description: '样式对象' },
    spin: { type: 'boolean', default: false, description: '是否旋转' }
  }
});

// Layout 组件
registry.register({
  name: 'Layout',
  category: 'layout',
  description: '布局容器',
  props: {
    style: { type: 'object', description: '样式' },
    hasSider: { type: 'boolean', description: '是否包含侧边栏' }
  }
});

registry.register({
  name: 'Header',
  category: 'layout',
  description: '顶部布局',
  props: {
    style: { type: 'object', description: '样式' }
  }
});

registry.register({
  name: 'Sider',
  category: 'layout',
  description: '侧边栏',
  props: {
    width: { type: 'number', default: 200, description: '宽度' },
    collapsed: { type: 'boolean', default: false, description: '是否收起' },
    collapsible: { type: 'boolean', default: false, description: '是否可收起' }
  }
});

registry.register({
  name: 'Content',
  category: 'layout',
  description: '内容区域',
  props: {
    style: { type: 'object', description: '样式' }
  }
});

registry.register({
  name: 'Footer',
  category: 'layout',
  description: '底部布局',
  props: {
    style: { type: 'object', description: '样式' }
  }
});

registry.register({
  name: 'Row',
  category: 'layout',
  description: '栅格行',
  props: {
    gutter: { type: 'number', default: 0, description: '栅格间隔' },
    justify: { 
      type: 'string', 
      enum: ['start', 'end', 'center', 'space-around', 'space-between'],
      description: '水平排列方式' 
    },
    align: { 
      type: 'string', 
      enum: ['top', 'middle', 'bottom'],
      description: '垂直对齐方式' 
    }
  }
});

registry.register({
  name: 'Col',
  category: 'layout',
  description: '栅格列',
  props: {
    span: { type: 'number', required: true, description: '栅格占位格数(0-24)' },
    offset: { type: 'number', default: 0, description: '栅格左侧间隔格数' },
    xs: { type: 'number', description: '<576px 响应式栅格' },
    sm: { type: 'number', description: '≥576px 响应式栅格' },
    md: { type: 'number', description: '≥768px 响应式栅格' },
    lg: { type: 'number', description: '≥992px 响应式栅格' },
    xl: { type: 'number', description: '≥1200px 响应式栅格' }
  }
});

// Navigation 组件
registry.register({
  name: 'Menu',
  category: 'navigation',
  description: '导航菜单',
  props: {
    mode: { 
      type: 'string', 
      enum: ['vertical', 'horizontal', 'inline'],
      default: 'vertical',
      description: '菜单类型' 
    },
    theme: { 
      type: 'string', 
      enum: ['light', 'dark'],
      default: 'light',
      description: '主题颜色' 
    },
    selectedKeys: { type: 'array', description: '当前选中菜单项' },
    items: { 
      type: 'array', 
      required: true, 
      description: '菜单项配置数组' 
    },
    onClick: { type: 'function', description: '点击菜单项回调' }
  }
});

registry.register({
  name: 'Breadcrumb',
  category: 'navigation',
  description: '面包屑导航',
  props: {
    items: { type: 'array', required: true, description: '面包屑项数组' },
    separator: { type: 'string', default: '/', description: '分隔符' }
  }
});

registry.register({
  name: 'Dropdown',
  category: 'navigation',
  description: '下拉菜单',
  props: {
    menu: { type: 'object', required: true, description: '菜单配置' },
    placement: { 
      type: 'string', 
      enum: ['bottomLeft', 'bottom', 'bottomRight', 'topLeft', 'top', 'topRight'],
      default: 'bottomLeft',
      description: '弹出位置' 
    },
    children: { type: 'string', required: true, description: '触发元素' }
  }
});

registry.register({
  name: 'Tabs',
  category: 'navigation',
  description: '标签页',
  props: {
    activeKey: { type: 'string', description: '当前激活标签页' },
    items: { type: 'array', required: true, description: '标签页项数组' },
    type: { 
      type: 'string', 
      enum: ['line', 'card', 'editable-card'],
      default: 'line',
      description: '标签页类型' 
    },
    onChange: { type: 'function', description: '切换回调' }
  }
});

registry.register({
  name: 'Steps',
  category: 'navigation',
  description: '步骤条',
  props: {
    current: { type: 'number', default: 0, description: '当前步骤' },
    items: { type: 'array', required: true, description: '步骤项数组' },
    direction: { 
      type: 'string', 
      enum: ['horizontal', 'vertical'],
      default: 'horizontal',
      description: '步骤条方向' 
    },
    size: { 
      type: 'string', 
      enum: ['default', 'small'],
      default: 'default',
      description: '尺寸' 
    }
  }
});

// Data Entry 组件
registry.register({
  name: 'Input',
  category: 'data-entry',
  description: '输入框',
  props: {
    value: { type: 'string', description: '输入框内容' },
    placeholder: { type: 'string', description: '占位提示' },
    type: { 
      type: 'string', 
      enum: ['text', 'password', 'textarea', 'number'],
      default: 'text',
      description: '输入框类型' 
    },
    disabled: { type: 'boolean', default: false, description: '是否禁用' },
    allowClear: { type: 'boolean', default: false, description: '是否可清空' },
    maxLength: { type: 'number', description: '最大长度' },
    onChange: { type: 'function', description: '输入回调' },
    onPressEnter: { type: 'function', description: '按下回车回调' }
  }
});

registry.register({
  name: 'Select',
  category: 'data-entry',
  description: '选择器',
  props: {
    value: { type: 'string', description: '当前选中值' },
    options: { type: 'array', required: true, description: '选项数组' },
    placeholder: { type: 'string', description: '占位提示' },
    mode: { 
      type: 'string', 
      enum: ['multiple', 'tags', 'default'],
      default: 'default',
      description: '选择模式' 
    },
    disabled: { type: 'boolean', default: false, description: '是否禁用' },
    allowClear: { type: 'boolean', default: false, description: '是否可清空' },
    showSearch: { type: 'boolean', default: false, description: '是否可搜索' },
    onChange: { type: 'function', description: '选择回调' }
  }
});

registry.register({
  name: 'Form',
  category: 'data-entry',
  description: '表单',
  props: {
    layout: { 
      type: 'string', 
      enum: ['horizontal', 'vertical', 'inline'],
      default: 'horizontal',
      description: '表单布局' 
    },
    onFinish: { type: 'function', description: '提交成功回调' },
    onFinishFailed: { type: 'function', description: '提交失败回调' },
    initialValues: { type: 'object', description: '初始值' }
  }
});

registry.register({
  name: 'FormItem',
  category: 'data-entry',
  description: '表单字段',
  props: {
    name: { type: 'string', required: true, description: '字段名' },
    label: { type: 'string', description: '标签文本' },
    rules: { type: 'array', description: '校验规则' },
    required: { type: 'boolean', default: false, description: '是否必填' }
  }
});

registry.register({
  name: 'Checkbox',
  category: 'data-entry',
  description: '多选框',
  props: {
    checked: { type: 'boolean', description: '是否选中' },
    disabled: { type: 'boolean', default: false, description: '是否禁用' },
    children: { type: 'string', description: '标签文本' },
    onChange: { type: 'function', description: '变化回调' }
  }
});

registry.register({
  name: 'Radio',
  category: 'data-entry',
  description: '单选框',
  props: {
    checked: { type: 'boolean', description: '是否选中' },
    disabled: { type: 'boolean', default: false, description: '是否禁用' },
    value: { type: 'string', description: '选项值' },
    children: { type: 'string', description: '标签文本' },
    onChange: { type: 'function', description: '变化回调' }
  }
});

registry.register({
  name: 'Switch',
  category: 'data-entry',
  description: '开关',
  props: {
    checked: { type: 'boolean', description: '是否选中' },
    disabled: { type: 'boolean', default: false, description: '是否禁用' },
    size: { 
      type: 'string', 
      enum: ['default', 'small'],
      default: 'default',
      description: '尺寸' 
    },
    checkedChildren: { type: 'string', description: '选中时内容' },
    unCheckedChildren: { type: 'string', description: '非选中时内容' },
    onChange: { type: 'function', description: '变化回调' }
  }
});

registry.register({
  name: 'DatePicker',
  category: 'data-entry',
  description: '日期选择器',
  props: {
    value: { type: 'string', description: '日期值(ISO格式)' },
    format: { type: 'string', default: 'YYYY-MM-DD', description: '日期格式' },
    placeholder: { type: 'string', description: '占位提示' },
    disabled: { type: 'boolean', default: false, description: '是否禁用' },
    showTime: { type: 'boolean', default: false, description: '是否显示时间' },
    onChange: { type: 'function', description: '日期变化回调' }
  }
});

registry.register({
  name: 'Upload',
  category: 'data-entry',
  description: '上传组件',
  props: {
    action: { type: 'string', required: true, description: '上传地址' },
    accept: { type: 'string', description: '接受文件类型' },
    multiple: { type: 'boolean', default: false, description: '是否多选' },
    maxCount: { type: 'number', description: '最大上传数量' },
    listType: { 
      type: 'string', 
      enum: ['text', 'picture', 'picture-card'],
      default: 'text',
      description: '上传列表样式' 
    },
    onChange: { type: 'function', description: '上传状态变化回调' }
  }
});

// Data Display 组件
registry.register({
  name: 'Table',
  category: 'data-display',
  description: '表格',
  props: {
    dataSource: { type: 'array', required: true, description: '数据数组' },
    columns: { type: 'array', required: true, description: '列配置' },
    loading: { type: 'boolean', default: false, description: '加载状态' },
    pagination: { 
      type: 'object', 
      description: '分页配置(false为不分页)' 
    },
    rowKey: { type: 'string', default: 'id', description: '行唯一标识字段' },
    scroll: { type: 'object', description: '滚动配置' },
    onChange: { type: 'function', description: '表格变化回调' }
  }
});

registry.register({
  name: 'List',
  category: 'data-display',
  description: '列表',
  props: {
    dataSource: { type: 'array', required: true, description: '数据源' },
    renderItem: { type: 'function', required: true, description: '渲染函数' },
    loading: { type: 'boolean', default: false, description: '加载状态' },
    pagination: { type: 'object', description: '分页配置' },
    bordered: { type: 'boolean', default: false, description: '是否展示边框' }
  }
});

registry.register({
  name: 'Card',
  category: 'data-display',
  description: '卡片',
  props: {
    title: { type: 'string', description: '卡片标题' },
    extra: { type: 'string', description: '卡片右上角操作区' },
    bordered: { type: 'boolean', default: true, description: '是否有边框' },
    hoverable: { type: 'boolean', default: false, description: '悬浮效果' },
    loading: { type: 'boolean', default: false, description: '加载状态' },
    cover: { type: 'string', description: '卡片封面(图片URL)' },
    children: { type: 'string', description: '卡片内容' }
  }
});

registry.register({
  name: 'Collapse',
  category: 'data-display',
  description: '折叠面板',
  props: {
    items: { type: 'array', required: true, description: '折叠项数组' },
    accordion: { type: 'boolean', default: false, description: '手风琴模式' },
    bordered: { type: 'boolean', default: true, description: '是否有边框' },
    defaultActiveKey: { type: 'array', description: '默认展开项' }
  }
});

registry.register({
  name: 'Descriptions',
  category: 'data-display',
  description: '描述列表',
  props: {
    title: { type: 'string', description: '标题' },
    items: { type: 'array', required: true, description: '描述项数组' },
    bordered: { type: 'boolean', default: false, description: '是否带边框' },
    column: { type: 'number', default: 3, description: '每行显示数量' },
    size: { 
      type: 'string', 
      enum: ['default', 'middle', 'small'],
      default: 'default',
      description: '尺寸' 
    }
  }
});

registry.register({
  name: 'Badge',
  category: 'data-display',
  description: '徽标数',
  props: {
    count: { type: 'number', description: '显示数字' },
    dot: { type: 'boolean', default: false, description: '仅显示红点' },
    status: { 
      type: 'string', 
      enum: ['success', 'processing', 'default', 'error', 'warning'],
      description: '状态点' 
    },
    text: { type: 'string', description: '状态点文本' },
    color: { type: 'string', description: '自定义颜色' },
    offset: { type: 'array', description: '偏移量[x, y]' },
    children: { type: 'string', description: '子元素' }
  }
});

registry.register({
  name: 'Tag',
  category: 'data-display',
  description: '标签',
  props: {
    color: { type: 'string', description: '标签颜色' },
    closable: { type: 'boolean', default: false, description: '是否可关闭' },
    icon: { type: 'string', description: '图标' },
    children: { type: 'string', required: true, description: '标签内容' },
    onClose: { type: 'function', description: '关闭回调' }
  }
});

registry.register({
  name: 'Avatar',
  category: 'data-display',
  description: '头像',
  props: {
    src: { type: 'string', description: '图片地址' },
    alt: { type: 'string', description: '替代文本' },
    size: { 
      type: 'string', 
      enum: ['large', 'small', 'default'],
      description: '尺寸' 
    },
    shape: { 
      type: 'string', 
      enum: ['circle', 'square'],
      default: 'circle',
      description: '形状' 
    },
    icon: { type: 'string', description: '图标类型(无图片时)' },
    children: { type: 'string', description: '文字头像内容' }
  }
});

// Feedback 组件
registry.register({
  name: 'Modal',
  category: 'feedback',
  description: '对话框',
  props: {
    open: { type: 'boolean', required: true, description: '是否可见' },
    title: { type: 'string', description: '标题' },
    width: { type: 'number', description: '宽度' },
    centered: { type: 'boolean', default: false, description: '垂直居中' },
    closable: { type: 'boolean', default: true, description: '是否显示关闭按钮' },
    maskClosable: { type: 'boolean', default: true, description: '点击蒙层关闭' },
    footer: { type: 'string', description: '底部内容(null为无底部)' },
    children: { type: 'string', description: '对话框内容' },
    onOk: { type: 'function', description: '确认回调' },
    onCancel: { type: 'function', description: '取消回调' }
  }
});

registry.register({
  name: 'Drawer',
  category: 'feedback',
  description: '抽屉',
  props: {
    open: { type: 'boolean', required: true, description: '是否可见' },
    title: { type: 'string', description: '标题' },
    placement: { 
      type: 'string', 
      enum: ['left', 'right', 'top', 'bottom'],
      default: 'right',
      description: '抽屉方向' 
    },
    width: { type: 'number', default: 378, description: '宽度(左右方向)' },
    height: { type: 'number', default: 378, description: '高度(上下方向)' },
    maskClosable: { type: 'boolean', default: true, description: '点击蒙层关闭' },
    children: { type: 'string', description: '抽屉内容' },
    onClose: { type: 'function', description: '关闭回调' }
  }
});

registry.register({
  name: 'Message',
  category: 'feedback',
  description: '全局提示',
  props: {
    type: { 
      type: 'string', 
      enum: ['success', 'error', 'warning', 'info', 'loading'],
      required: true,
      description: '消息类型' 
    },
    content: { type: 'string', required: true, description: '提示内容' },
    duration: { type: 'number', default: 3, description: '显示时长(秒)' },
    onClose: { type: 'function', description: '关闭回调' }
  }
});

registry.register({
  name: 'Notification',
  category: 'feedback',
  description: '通知提醒框',
  props: {
    type: { 
      type: 'string', 
      enum: ['success', 'error', 'warning', 'info'],
      default: 'info',
      description: '通知类型' 
    },
    message: { type: 'string', required: true, description: '标题' },
    description: { type: 'string', description: '描述内容' },
    placement: { 
      type: 'string', 
      enum: ['topLeft', 'topRight', 'bottomLeft', 'bottomRight'],
      default: 'topRight',
      description: '弹出位置' 
    },
    duration: { type: 'number', default: 4.5, description: '显示时长(秒)' }
  }
});

registry.register({
  name: 'Progress',
  category: 'feedback',
  description: '进度条',
  props: {
    percent: { type: 'number', required: true, description: '百分比(0-100)' },
    type: { 
      type: 'string', 
      enum: ['line', 'circle', 'dashboard'],
      default: 'line',
      description: '类型' 
    },
    status: { 
      type: 'string', 
      enum: ['success', 'exception', 'normal', 'active'],
      description: '状态' 
    },
    strokeColor: { type: 'string', description: '进度条颜色' },
    showInfo: { type: 'boolean', default: true, description: '是否显示进度数值' }
  }
});

registry.register({
  name: 'Spin',
  category: 'feedback',
  description: '加载中',
  props: {
    spinning: { type: 'boolean', default: true, description: '是否为加载状态' },
    size: { 
      type: 'string', 
      enum: ['small', 'default', 'large'],
      default: 'default',
      description: '尺寸' 
    },
    tip: { type: 'string', description: '提示文案' },
    delay: { type: 'number', description: '延迟显示(毫秒)' },
    children: { type: 'string', description: '被包裹的内容' }
  }
});

registry.register({
  name: 'Alert',
  category: 'feedback',
  description: '警告提示',
  props: {
    message: { type: 'string', required: true, description: '警告提示内容' },
    type: { 
      type: 'string', 
      enum: ['success', 'info', 'warning', 'error'],
      default: 'info',
      description: '警告类型' 
    },
    description: { type: 'string', description: '辅助性文字' },
    closable: { type: 'boolean', default: false, description: '是否可关闭' },
    showIcon: { type: 'boolean', default: false, description: '是否显示图标' },
    banner: { type: 'boolean', default: false, description: '是否用作顶部公告' },
    onClose: { type: 'function', description: '关闭回调' }
  }
});

registry.register({
  name: 'Popconfirm',
  category: 'feedback',
  description: '气泡确认框',
  props: {
    title: { type: 'string', required: true, description: '确认框标题' },
    description: { type: 'string', description: '详细描述' },
    okText: { type: 'string', default: '确定', description: '确认按钮文字' },
    cancelText: { type: 'string', default: '取消', description: '取消按钮文字' },
    placement: { 
      type: 'string', 
      enum: ['top', 'left', 'right', 'bottom', 'topLeft', 'topRight', 'bottomLeft', 'bottomRight'],
      default: 'top',
      description: '弹出位置' 
    },
    children: { type: 'string', required: true, description: '触发元素' },
    onConfirm: { type: 'function', description: '确认回调' },
    onCancel: { type: 'function', description: '取消回调' }
  }
});

registry.register({
  name: 'Tooltip',
  category: 'feedback',
  description: '文字提示',
  props: {
    title: { type: 'string', required: true, description: '提示文字' },
    placement: { 
      type: 'string', 
      enum: ['top', 'left', 'right', 'bottom', 'topLeft', 'topRight', 'bottomLeft', 'bottomRight'],
      default: 'top',
      description: '气泡位置' 
    },
    color: { type: 'string', description: '背景颜色' },
    children: { type: 'string', required: true, description: '触发元素' }
  }
});

// ============================================
// 3. MCP 服务器实现
// ============================================

const server = new Server(
  {
    name: 'antd-ui-server',
    version: '1.0.0',
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// 工具列表
server.setRequestHandler(ListToolsRequestSchema, async () => {
  const tools = [
    // 组件查询工具
    {
      name: 'list_components',
      description: '列出所有可用的 Ant Design 组件',
      inputSchema: {
        type: 'object',
        properties: {
          category: {
            type: 'string',
            enum: ['general', 'layout', 'navigation', 'data-entry', 'data-display', 'feedback'],
            description: '按分类筛选组件(可选)'
          }
        }
      }
    },
    {
      name: 'get_component_info',
      description: '获取指定组件的详细信息',
      inputSchema: {
        type: 'object',
        properties: {
          name: {
            type: 'string',
            description: '组件名称(如 Button, Table 等)'
          }
        },
        required: ['name']
      }
    },
    // 代码生成工具
    {
      name: 'generate_component_code',
      description: '生成 React + Ant Design 组件代码',
      inputSchema: {
        type: 'object',
        properties: {
          component: {
            type: 'string',
            description: '组件名称'
          },
          props: {
            type: 'object',
            description: '组件属性配置'
          },
          children: {
            type: 'string',
            description: '子元素内容'
          },
          imports: {
            type: 'array',
            description: '额外导入的组件列表'
          }
        },
        required: ['component']
      }
    },
    {
      name: 'generate_form_code',
      description: '生成完整的表单代码',
      inputSchema: {
        type: 'object',
        properties: {
          fields: {
            type: 'array',
            description: '表单字段配置数组',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                label: { type: 'string' },
                type: { type: 'string', enum: ['input', 'select', 'date', 'checkbox', 'textarea', 'number'] },
                rules: { type: 'array' },
                options: { type: 'array' }
              }
            }
          },
          layout: {
            type: 'string',
            enum: ['horizontal', 'vertical', 'inline'],
            default: 'horizontal'
          },
          submitText: {
            type: 'string',
            default: '提交'
          }
        },
        required: ['fields']
      }
    },
    {
      name: 'generate_table_code',
      description: '生成数据表格代码',
      inputSchema: {
        type: 'object',
        properties: {
          columns: {
            type: 'array',
            description: '列配置',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                dataIndex: { type: 'string' },
                key: { type: 'string' },
                width: { type: 'number' },
                fixed: { type: 'string', enum: ['left', 'right'] },
                render: { type: 'string' }
              }
            }
          },
          dataSource: {
            type: 'array',
            description: '数据源(示例数据)'
          },
          pagination: {
            type: 'boolean',
            default: true
          },
          rowSelection: {
            type: 'boolean',
            default: false
          }
        },
        required: ['columns']
      }
    },
    {
      name: 'generate_layout_code',
      description: '生成页面布局代码',
      inputSchema: {
        type: 'object',
        properties: {
          type: {
            type: 'string',
            enum: ['basic', 'sider', 'top', 'mix'],
            description: '布局类型'
          },
          header: {
            type: 'boolean',
            default: true
          },
          footer: {
            type: 'boolean',
            default: true
          },
          sider: {
            type: 'boolean',
            default: false
          },
          menuItems: {
            type: 'array',
            description: '菜单项配置'
          }
        },
        required: ['type']
      }
    }
  ];

  return { tools };
});

// 工具调用处理 - 修复了 request 类型
server.setRequestHandler(CallToolRequestSchema, async (request: CallToolRequest) => {
  const { name, arguments: args } = request.params;

  try {
    switch (name) {
      case 'list_components': {
        const { category } = args as { category?: string };
        const components = category 
          ? registry.getByCategory(category)
          : registry.getAll();
        
        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify({
                total: components.length,
                category: category || 'all',
                components: components.map(c => ({
                  name: c.name,
                  category: c.category,
                  description: c.description
                }))
              }, null, 2)
            }
          ]
        };
      }

      case 'get_component_info': {
        const { name: componentName } = args as { name: string };
        const component = registry.get(componentName);
        
        if (!component) {
          throw new Error(`Component "${componentName}" not found`);
        }

        return {
          content: [
            {
              type: 'text',
              text: JSON.stringify(component, null, 2)
            }
          ]
        };
      }

      case 'generate_component_code': {
        const { component, props = {}, children, imports = [] } = args as {
          component: string;
          props?: Record<string, unknown>;
          children?: string;
          imports?: string[];
        };

        if (!registry.has(component)) {
          throw new Error(`Unknown component: ${component}`);
        }

        const code = generateComponentCode(component, props, children, imports);
        return {
          content: [{ type: 'text', text: code }]
        };
      }

      case 'generate_form_code': {
        const { fields, layout = 'horizontal', submitText = '提交' } = args as {
          fields: Array<{
            name: string;
            label: string;
            type: string;
            rules?: unknown[];
            options?: Array<{ label: string; value: string }>;
          }>;
          layout?: string;
          submitText?: string;
        };

        const code = generateFormCode(fields, layout, submitText);
        return {
          content: [{ type: 'text', text: code }]
        };
      }

      case 'generate_table_code': {
        const { columns, dataSource = [], pagination = true, rowSelection = false } = args as {
          columns: Array<Record<string, unknown>>;
          dataSource?: unknown[];
          pagination?: boolean;
          rowSelection?: boolean;
        };

        const code = generateTableCode(columns, dataSource, pagination, rowSelection);
        return {
          content: [{ type: 'text', text: code }]
        };
      }

      case 'generate_layout_code': {
        const { type, header = true, footer = true, sider = false, menuItems = [] } = args as {
          type: string;
          header?: boolean;
          footer?: boolean;
          sider?: boolean;
          menuItems?: Array<{ key: string; label: string; icon?: string }>;
        };

        const code = generateLayoutCode(type, header, footer, sider, menuItems);
        return {
          content: [{ type: 'text', text: code }]
        };
      }

      default:
        throw new Error(`Unknown tool: ${name}`);
    }
  } catch (error) {
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return {
      content: [{ type: 'text', text: `Error: ${errorMessage}` }],
      isError: true
    };
  }
});

// ============================================
// 4. 代码生成器
// ============================================

function generateComponentCode(
  componentName: string,
  props: Record<string, unknown>,
  children?: string,
  extraImports: string[] = []
): string {
  const meta = registry.get(componentName);
  if (!meta) throw new Error(`Component ${componentName} not found`);

  // 构建 import 语句
  const imports = [componentName, ...extraImports];
  const importLine = `import { ${imports.join(', ')} } from 'antd';`;

  // 构建 props 字符串
  const propsStr = Object.entries(props)
    .map(([key, value]) => {
      if (typeof value === 'string') {
        return `${key}="${value}"`;
      } else if (typeof value === 'boolean') {
        return value ? key : '';
      } else if (typeof value === 'number') {
        return `${key}={${value}}`;
      } else if (typeof value === 'object') {
        return `${key}={${JSON.stringify(value)}}`;
      }
      return '';
    })
    .filter(Boolean)
    .join(' ');

  // 构建组件代码
  let code = `${importLine}

const MyComponent = () => {
  return (
    <${componentName}${propsStr ? ' ' + propsStr : ''}${children ? '' : ' /'}>${children ? `\n      ${children}\n    </${componentName}>` : '>'}
  );
};

export default MyComponent;`;

  return code;
}

function generateFormCode(
  fields: Array<{
    name: string;
    label: string;
    type: string;
    rules?: unknown[];
    options?: Array<{ label: string; value: string }>;
  }>,
  layout: string,
  submitText: string
): string {
  const fieldComponents = fields.map(field => {
    let inputComponent = '';
    
    switch (field.type) {
      case 'input':
        inputComponent = `<Input placeholder="请输入${field.label}" />`;
        break;
      case 'textarea':
        inputComponent = `<Input.TextArea rows={4} placeholder="请输入${field.label}" />`;
        break;
      case 'select':
        const options = field.options?.map(opt => 
          `          <Select.Option value="${opt.value}">${opt.label}</Select.Option>`
        ).join('\n');
        inputComponent = `<Select placeholder="请选择${field.label}">\n${options}\n        </Select>`;
        break;
      case 'date':
        inputComponent = `<DatePicker style={{ width: '100%' }} />`;
        break;
      case 'checkbox':
        inputComponent = `<Checkbox>${field.label}</Checkbox>`;
        break;
      case 'number':
        inputComponent = `<InputNumber style={{ width: '100%' }} />`;
        break;
      default:
        inputComponent = `<Input />`;
    }

    const rulesStr = field.rules ? ` rules={${JSON.stringify(field.rules)}}` : '';
    
    return `      <Form.Item label="${field.label}" name="${field.name}"${rulesStr}>
        ${inputComponent}
      </Form.Item>`;
  }).join('\n');

  return `import { Form, Input, Select, DatePicker, Checkbox, InputNumber, Button } from 'antd';

const MyForm = () => {
  const onFinish = (values: any) => {
    console.log('Form values:', values);
  };

  return (
    <Form
      layout="${layout}"
      onFinish={onFinish}
      autoComplete="off"
    >
${fieldComponents}
      <Form.Item>
        <Button type="primary" htmlType="submit">
          ${submitText}
        </Button>
      </Form.Item>
    </Form>
  );
};

export default MyForm;`;
}

function generateTableCode(
  columns: Array<Record<string, unknown>>,
  dataSource: unknown[],
  pagination: boolean,
  rowSelection: boolean
): string {
  const columnsStr = JSON.stringify(columns, null, 2).replace(/"/g, "'");
  const dataStr = dataSource.length > 0 
    ? JSON.stringify(dataSource, null, 2).replace(/"/g, "'")
    : '[]';

  const rowSelectionStr = rowSelection ? `
  rowSelection={{
    type: 'checkbox',
    onChange: (selectedRowKeys: React.Key[], selectedRows: any[]) => {
      console.log('Selected:', selectedRowKeys, selectedRows);
    },
  }}` : '';

  return `import { Table } from 'antd';
import { useState } from 'react';

const MyTable = () => {
  const [data, setData] = useState(${dataStr});

  const columns = ${columnsStr};

  return (
    <Table
      columns={columns}
      dataSource={data}
      pagination={${pagination}}${rowSelectionStr}
      rowKey="id"
    />
  );
};

export default MyTable;`;
}

function generateLayoutCode(
  type: string,
  hasHeader: boolean,
  hasFooter: boolean,
  hasSider: boolean,
  menuItems: Array<{ key: string; label: string; icon?: string }>
): string {
  const itemsStr = menuItems.map(item => {
    const iconStr = item.icon ? ` icon={<${item.icon} />}` : '';
    return `    { key: '${item.key}', label: '${item.label}'${iconStr} }`;
  }).join(',\n');

  let layoutContent = '';

  switch (type) {
    case 'basic':
      layoutContent = `<Layout>
      ${hasHeader ? `<Header style={{ background: '#fff', padding: 0 }}>Header</Header>` : ''}
      <Content style={{ margin: '24px 16px', padding: 24, background: '#fff' }}>
        Content
      </Content>
      ${hasFooter ? `<Footer style={{ textAlign: 'center' }}>Footer</Footer>` : ''}
    </Layout>`;
      break;

    case 'sider':
      layoutContent = `<Layout style={{ minHeight: '100vh' }}>
      <Sider theme="dark">
        <div style={{ height: 32, margin: 16, background: 'rgba(255,255,255,0.2)' }} />
        <Menu theme="dark" mode="inline" items={items} />
      </Sider>
      <Layout>
        ${hasHeader ? `<Header style={{ background: '#fff', padding: 0 }} />` : ''}
        <Content style={{ margin: '24px 16px', padding: 24, background: '#fff' }}>
          Content
        </Content>
        ${hasFooter ? `<Footer style={{ textAlign: 'center' }}>Footer</Footer>` : ''}
      </Layout>
    </Layout>`;
      break;

    case 'top':
      layoutContent = `<Layout>
      ${hasHeader ? `<Header>
        <Menu theme="dark" mode="horizontal" items={items} />
      </Header>` : ''}
      <Content style={{ padding: '0 50px', marginTop: 64 }}>
        <div style={{ background: '#fff', padding: 24, minHeight: 380 }}>
          Content
        </div>
      </Content>
      ${hasFooter ? `<Footer style={{ textAlign: 'center' }}>Footer</Footer>` : ''}
    </Layout>`;
      break;

    case 'mix':
      layoutContent = `<Layout>
      ${hasHeader ? `<Header>
        <div className="logo" />
        <Menu theme="dark" mode="horizontal" items={items} />
      </Header>` : ''}
      <Layout>
        <Sider width={200} style={{ background: '#fff' }}>
          <Menu mode="inline" items={items} />
        </Sider>
        <Layout style={{ padding: '0 24px 24px' }}>
          <Content style={{ background: '#fff', padding: 24, margin: 0, minHeight: 280 }}>
            Content
          </Content>
        </Layout>
      </Layout>
      ${hasFooter ? `<Footer style={{ textAlign: 'center' }}>Footer</Footer>` : ''}
    </Layout>`;
      break;
  }

  return `import { Layout, Menu } from 'antd';
${menuItems.some(i => i.icon) ? "import { " + [...new Set(menuItems.map(i => i.icon).filter(Boolean))].join(', ') + " } from '@ant-design/icons';" : ''}

const { Header, Footer, Sider, Content } = Layout;

const items = [
${itemsStr}
];

const AppLayout = () => {
  return (
    ${layoutContent}
  );
};

export default AppLayout;`;
}

// ============================================
// 5. 启动服务器
// ============================================

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  // 使用 console.error 输出到 stderr，避免干扰 stdout 的 JSON-RPC 通信
  console.error('Ant Design MCP Server running on stdio');
  console.error('Server initialized successfully!');
  console.error(`Total components registered: ${registry.getAll().length}`);
}

main().catch((error) => {
  console.error('Failed to start server:', error);
  process.exit(1);
});
