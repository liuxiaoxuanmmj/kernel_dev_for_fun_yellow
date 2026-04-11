# ProTable 列筛选功能 Skill

## 概述

本 Skill 提供在 Ant Design Pro 的 ProTable 组件和 Ant Design Table 组件中实现列筛选功能的完整指南，特别是多选筛选功能和后端过滤的实现。

## 适用场景

- ProTable 或 Ant Design Table 需要添加列筛选功能
- 需要支持多选筛选(选择多个值)
- 需要自定义筛选下拉框 UI
- 筛选数据来自后端 API（后端过滤）
- 需要过滤所有数据而不仅仅是当前页

## 核心实现模式

### 重要：前端过滤 vs 后端过滤

| 特性 | 前端过滤 | 后端过滤 |
|------|----------|----------|
| 过滤范围 | 仅当前页数据 | 所有数据 |
| 实现方式 | `onFilter` 属性 | API 参数传递 |
| 数据量 | 适合小数据量 | 适合大数据量 |
| 性能 | 前端计算 | 后端计算 |

**关键决策**：如果表格有分页且需要过滤所有数据，必须使用**后端过滤**！

---

## 一、Ant Design Table 后端过滤实现（推荐）

### 1.1 状态管理

```typescript
const [filters, setFilters] = useState<any>({});
const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });

// 使用 useRef 解决闭包问题
const filtersRef = useRef<any>({});
const paginationRef = useRef({ current: 1, pageSize: 10 });

useEffect(() => {
  filtersRef.current = filters;
}, [filters]);

useEffect(() => {
  paginationRef.current = pagination;
}, [pagination]);
```

### 1.2 数据获取函数

```typescript
const fetchData = useCallback(async (filterParams?: any, pageParams?: any) => {
  try {
    setLoading(true);
    // 使用传入参数或 ref 中的值，解决闭包问题
    const currentFilters = filterParams || filtersRef.current;
    const currentPagination = pageParams || paginationRef.current;
    
    const params: any = {
      page: currentPagination.current,
      limit: currentPagination.pageSize,
    };

    // 构建过滤参数
    if (currentFilters.fieldName) {
      params.fieldName = currentFilters.fieldName;
    }
    // ... 其他过滤参数

    const response = await service.getList(params);
    setData(response.items);
    setPagination(prev => ({ ...prev, total: response.total }));
  } catch (error) {
    console.error('Failed to fetch data:', error);
  } finally {
    setLoading(false);
  }
}, []); // 空依赖数组，使用 ref 解决闭包问题
```

### 1.3 handleTableChange 处理

```typescript
const handleTableChange = (p: any, f: any) => {
  const newPagination = { current: p.current || 1, pageSize: p.pageSize || 10, total: p.total || pagination.total };
  setPagination(newPagination);
  
  // 处理 filters，注意 null 值处理
  const processedFilters: any = {};
  Object.keys(f || {}).forEach(key => {
    const value = f[key];
    // 跳过 null、undefined、空数组
    if (value === null || value === undefined || (Array.isArray(value) && value.length === 0)) return;
    
    if (key === 'textField') {
      // 文本字段取第一个值
      if (value[0]) processedFilters[key] = value[0];
    } else if (key === 'dateField') {
      // 日期字段处理
      const dateStr = value[0];
      if (dateStr && dateStr.includes('|')) {
        processedFilters[key] = dateStr.split('|');
      }
    } else {
      // 数组字段直接使用
      processedFilters[key] = value;
    }
  });
  
  setFilters(processedFilters);
  // 直接传递参数，避免闭包问题
  fetchData(processedFilters, newPagination);
};
```

### 1.4 列定义

```typescript
const columns = [
  // 固定选项过滤
  {
    title: '状态',
    dataIndex: 'status',
    key: 'status',
    filters: [
      { text: '启用', value: 'ACTIVE' },
      { text: '禁用', value: 'INACTIVE' },
    ],
    render: (status: string) => <Tag>{status}</Tag>,
  },
  // 文本搜索过滤
  {
    title: '名称',
    dataIndex: 'name',
    key: 'name',
    ...getColumnSearchProps('name'), // 自定义搜索面板
    render: (name: string) => name || '-',
  },
  // 日期范围过滤
  {
    title: '创建时间',
    dataIndex: 'createdAt',
    key: 'createdAt',
    ...getDateRangeFilterProps('createdAt'), // 自定义日期面板
    render: (text: string) => new Date(text).toLocaleString(),
  },
];
```

### 1.5 Table 组件

```typescript
<Table
  columns={columns}
  dataSource={data}
  rowKey="id"
  pagination={{
    current: pagination.current,
    pageSize: pagination.pageSize,
    total: pagination.total,
    showSizeChanger: true,
    showQuickJumper: true,
    showTotal: (total) => `共 ${total} 条记录`,
  }}
  onChange={handleTableChange}
/>
```

### 1.6 自定义搜索面板

```typescript
const getColumnSearchProps = (dataIndex: string) => ({
  filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: FilterDropdownProps) => (
    <div style={{ padding: 8 }} onKeyDown={(e) => e.stopPropagation()}>
      <Input
        placeholder={`搜索 ${dataIndex}`}
        value={selectedKeys[0]}
        onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])}
        onPressEnter={() => confirm()}
        style={{ marginBottom: 8, display: 'block' }}
      />
      <Space>
        <Button type="primary" onClick={() => confirm()} size="small" style={{ width: 90 }}>
          搜索
        </Button>
        <Button onClick={() => clearFilters && clearFilters()} size="small" style={{ width: 90 }}>
          重置
        </Button>
      </Space>
    </div>
  ),
  filterIcon: (filtered: boolean) => (
    <SearchOutlined style={{ color: filtered ? '#1677ff' : undefined }} />
  ),
});
```

---

## 二、ProTable 后端过滤实现

### 2.1 状态管理

```typescript
const [filterValue, setFilterValue] = useState<string[]>([])
const actionRef = useRef<ActionType>()
```

### 2.2 列定义

```typescript
{
  title: '列标题',
  dataIndex: 'fieldName',
  key: 'fieldName',
  ellipsis: true,
  filteredValue: filterValue.length > 0 ? filterValue : null,
  filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
    <div style={{ padding: 8 }}>
      <Select
        placeholder="请选择"
        mode="multiple"
        allowClear
        showSearch
        filterOption={(input, option) =>
          (option?.children as unknown as string)?.toLowerCase().includes(input.toLowerCase())
        }
        maxTagCount="responsive"
        value={selectedKeys}
        onChange={(values) => setSelectedKeys(values)}
        style={{ width: 250, marginBottom: 8 }}
      >
        {options.map(item => (
          <Select.Option key={item.id} value={item.id}>{item.name}</Select.Option>
        ))}
      </Select>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
        <Button
          onClick={() => {
            setFilterValue([])
            clearFilters()
            confirm()
            actionRef.current?.reload()
          }}
          size="small"
          style={{ width: 90 }}
        >
          重置
        </Button>
        <Button
          type="primary"
          onClick={() => {
            setFilterValue(selectedKeys || [])
            confirm()
            actionRef.current?.reload()
          }}
          size="small"
          style={{ width: 90 }}
        >
          确定
        </Button>
      </div>
    </div>
  ),
  render: (_, record) => record.relatedField?.name || '-'
}
```

### 2.3 ProTable request 方法

```typescript
request={async (params) => {
  const { current, pageSize } = params

  const response = await service.getAll({
    page: current,
    pageSize: pageSize,
    fieldName: filterValue.map(id => Number(id))
  })
  return {
    data: response.data,
    total: response.total,
    success: true
  }
}}
```

---

## 三、后端实现 (NestJS + Prisma)

### 3.1 DTO 定义

```typescript
import { IsOptional, IsArray, IsEnum } from 'class-validator';
import { Transform } from 'class-transformer';

// 将各种格式的参数转换为数组
function toArray(value: any): any[] | undefined {
  if (value === undefined || value === null || value === '') return undefined;
  if (Array.isArray(value)) return value;
  return [value];
}

export class QueryDto {
  @IsOptional()
  @IsString()
  textField?: string;

  @IsOptional()
  @Transform(({ value }) => toArray(value))
  @IsArray()
  @IsEnum(StatusEnum, { each: true })
  status?: StatusEnum[];

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 20;
}
```

### 3.2 Service 实现

```typescript
async findAll(query: QueryDto) {
  const where: any = {};

  // 文本模糊匹配
  if (query.textField) {
    where.textField = { contains: query.textField };
  }

  // 多值筛选 - 使用 Prisma 的 in 操作符
  if (query.status && query.status.length > 0) {
    where.status = { in: query.status };
  }

  // 日期范围筛选
  if (query.startDate || query.endDate) {
    where.createdAt = {};
    if (query.startDate) {
      where.createdAt.gte = new Date(query.startDate);
    }
    if (query.endDate) {
      const end = new Date(query.endDate);
      end.setHours(23, 59, 59, 999);
      where.createdAt.lte = end;
    }
  }

  const [data, total] = await Promise.all([
    this.prisma.model.findMany({
      where,
      skip: (query.page - 1) * query.limit,
      take: query.limit,
      orderBy: { createdAt: 'desc' },
    }),
    this.prisma.model.count({ where }),
  ]);

  return { data, total, page: query.page, limit: query.limit };
}
```

### 3.3 Controller 添加日志

```typescript
@Get('list')
async getList(@Query() query: QueryDto) {
  this.logger.log('Received query: ' + JSON.stringify(query));
  const data = await this.service.findAll(query);
  return { success: true, data };
}
```

---

## 四、前端服务层实现 (Axios)

### 4.1 参数序列化

**关键问题**：Axios 默认将数组序列化为 `fieldName[]=value1&fieldName[]=value2`，但 NestJS 期望 `fieldName=value1&fieldName=value2`。

**解决方案一：自定义序列化函数**

```typescript
function serializeParams(params: any): string {
  const parts: string[] = [];
  Object.keys(params || {}).forEach(key => {
    const value = params[key];
    if (value === undefined || value === null || value === '') return;
    if (Array.isArray(value)) {
      value.forEach(item => parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(item)}`));
    } else {
      parts.push(`${encodeURIComponent(key)}=${encodeURIComponent(value)}`);
    }
  });
  return parts.join('&');
}

async getList(params?: QueryParams): Promise<PaginatedResponse<Data>> {
  const queryString = serializeParams(params);
  const url = queryString ? `/endpoint?${queryString}` : '/endpoint';
  const response = await api.get<PaginatedResponse<Data>>(url);
  return response.data;
}
```

**解决方案二：使用 paramsSerializer**

```typescript
async getList(params?: QueryParams): Promise<PaginatedResponse<Data>> {
  const response = await api.get<PaginatedResponse<Data>>('/endpoint', {
    params,
    paramsSerializer: {
      indexes: null  // 使用 fieldName=value1&fieldName=value2 格式
    }
  });
  return response.data;
}
```

---

## 五、常见问题与解决方案

### Q1: 筛选不生效，显示全量数据

**原因**：使用前端过滤（`onFilter`）只能过滤当前页数据

**解决**：改用后端过滤，通过 API 参数传递过滤条件

### Q2: 第二次筛选不更新

**原因**：React 闭包问题，`fetchData` 函数中的 `filters` 状态是旧值

**解决**：
- 方案一：使用 `useRef` 存储 filters 状态
- 方案二：在 `handleTableChange` 中直接将 filters 传递给 `fetchData`

```typescript
// 方案二：直接传参
const handleTableChange = (p: any, f: any) => {
  const processedFilters = processFilters(f);
  setFilters(processedFilters);
  fetchData(processedFilters, newPagination); // 直接传参
};
```

### Q3: 筛选图标不激活

**原因**：没有设置 `filteredValue` 属性

**解决**：添加 `filteredValue: filterValue.length > 0 ? filterValue : null`

### Q4: 后端收到 undefined 或空对象

**原因**：
1. 前端参数序列化格式不正确
2. 后端 DTO 没有使用 `@Transform` 装饰器

**解决**：
1. 使用自定义 `serializeParams` 函数或 `paramsSerializer: { indexes: null }`
2. 在后端 DTO 中添加 `@Transform` 装饰器

### Q5: filters 对象包含 null 值

**原因**：Ant Design Table 的 `onChange` 回调中，未设置的过滤器值为 `null`

**解决**：在处理 filters 时跳过 null 值

```typescript
Object.keys(f || {}).forEach(key => {
  const value = f[key];
  if (value === null || value === undefined || (Array.isArray(value) && value.length === 0)) {
    return; // 跳过空值
  }
  processedFilters[key] = value;
});
```

### Q6: 多选筛选只生效一个值

**原因**：后端只取了数组的第一个元素

**解决**：使用 Prisma 的 `in` 操作符

```typescript
// 错误
where.status = status[0];

// 正确
where.status = { in: status };
```

---

## 六、完整示例参考

### Ant Design Table 后端过滤完整示例

- 前端页面: `frontend/src/pages/AITest/AITestPage.tsx`
- 前端服务: `frontend/src/services/ai-agent.service.ts`
- 后端 DTO: `backend/src/ai-agent/dto/query-task.dto.ts`
- 后端 Service: `backend/src/ai-agent/ai-agent.service.ts`
- 后端 Controller: `backend/src/ai-agent/ai-agent.controller.ts`

### ProTable 后端过滤完整示例

- 前端: `frontend/src/pages/Group.tsx`
- 后端 DTO: `backend/src/group/dto/query-group.dto.ts`
- 后端 Service: `backend/src/group/group.service.ts`
- 服务层: `frontend/src/services/group.service.ts`

---

## 七、注意事项

1. **弃用 API**:
   - `maskClosable` → `mask: { closable: false }`
   - `optionFilterProp` → `filterOption` 函数

2. **类型安全**:
   - `filterOption` 中需要类型转换: `option?.children as unknown as string`
   - BigInt 字段需要转换: `BigInt(id)`

3. **性能优化**:
   - 筛选选项数据可以缓存，避免每次渲染都请求
   - 使用 `maxTagCount="responsive"` 控制标签显示数量

4. **调试技巧**:
   - 在后端 Controller 添加日志打印接收到的参数
   - 在后端 Service 添加日志打印过滤条件
   - 在前端 `handleTableChange` 中添加日志打印处理后的 filters

---

## 相关文档

- [ProTable 官方文档](https://procomponents.ant.design/components/table)
- [Ant Design Table 筛选](https://ant.design/components/table-cn#%E7%AD%9B%E9%80%89%E5%92%8C%E6%8E%92%E5%BA%8F)
- [Prisma in 操作符](https://www.prisma.io/docs/reference/api-reference/prisma-client-reference#in)
- [NestJS Transform 装饰器](https://docs.nestjs.com/techniques/validation#transform-payload-objects)
- [React useCallback 闭包问题](https://react.dev/reference/react/useCallback)
