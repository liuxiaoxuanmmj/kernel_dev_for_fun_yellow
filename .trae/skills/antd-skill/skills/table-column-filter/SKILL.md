# ProTable 列筛选功能 Skill

## 概述

本 Skill 提供在 Ant Design Pro 的 ProTable 组件中实现列筛选功能的完整指南,特别是多选筛选功能的实现。

## 适用场景

- ProTable 表格需要添加列筛选功能
- 需要支持多选筛选(选择多个值)
- 需要自定义筛选下拉框 UI
- 筛选数据来自后端 API

## 核心实现模式

### 1. 前端实现 (ProTable + 自定义 filterDropdown)

#### 1.1 状态管理

```typescript
// 添加筛选状态
const [filterValue, setFilterValue] = useState<string[]>([])
```

#### 1.2 列定义

```typescript
{
  title: '列标题',
  dataIndex: 'fieldName',
  key: 'fieldName',
  ellipsis: true,
  // 控制筛选图标的激活状态
  filteredValue: filterValue.length > 0 ? filterValue : null,
  // 自定义筛选下拉框
  filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
    <div style={{ padding: 8 }}>
      <Select
        placeholder="请选择"
        mode="multiple"  // 多选模式
        allowClear
        showSearch
        // 使用 filterOption 替代已弃用的 optionFilterProp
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
            actionRef.current?.reload()  // 手动刷新表格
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
            actionRef.current?.reload()  // 手动刷新表格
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

#### 1.3 ProTable request 方法

```typescript
request={async (params) => {
  const { current, pageSize } = params

  const response = await service.getAll({
    page: current,
    pageSize: pageSize,
    fieldName: filterValue.map(id => Number(id))  // 使用筛选状态
  })
  return {
    data: response.data,
    total: response.total,
    success: true
  }
}}
```

### 2. 后端实现 (NestJS + Prisma)

#### 2.1 DTO 定义

```typescript
import { IsOptional, IsArray } from 'class-validator';
import { Transform } from 'class-transformer';

export class QueryDto {
  @IsOptional()
  @Transform(({ value }) => {
    if (!value) return undefined;
    if (Array.isArray(value)) return value.map(v => Number(v));
    if (typeof value === 'string') return value.split(',').map(v => Number(v.trim()));
    return [Number(value)];
  })
  @IsArray()
  fieldName?: number[];
}
```

#### 2.2 Service 实现

```typescript
async findAll(query: QueryDto) {
  const where: any = {};

  // 使用 Prisma 的 in 操作符
  if (query.fieldName && query.fieldName.length > 0) {
    where.fieldName = {
      in: query.fieldName.map(id => BigInt(id))
    };
  }

  const [data, total] = await Promise.all([
    this.prisma.model.findMany({
      where,
      skip: (query.page - 1) * query.pageSize,
      take: query.pageSize,
    }),
    this.prisma.model.count({ where }),
  ]);

  return { data, total };
}
```

### 3. 服务层实现 (Axios)

#### 3.1 接口定义

```typescript
export interface QueryParams {
  page?: number
  pageSize?: number
  fieldName?: number[]  // 数组类型
}
```

#### 3.2 API 调用

```typescript
async getAll(params?: QueryParams): Promise<PaginatedResponse<Data>> {
  const response = await api.get<PaginatedResponse<Data>>('/endpoint', {
    params,
    paramsSerializer: {
      indexes: null  // 使用 fieldName=1&fieldName=2 格式
    }
  })
  return response.data
}
```

## 关键要点

### 1. 状态管理

- **必须使用状态管理**: 自定义 `filterDropdown` 时,ProTable 不会自动将筛选值传递到 `params`
- **状态更新顺序**: 先更新状态,再调用 `confirm()`,最后手动刷新表格
- **手动刷新**: 使用 `actionRef.current?.reload()` 强制表格重新请求数据

### 2. filteredValue 属性

- 控制筛选图标的激活状态(蓝色高亮)
- 设置为 `null` 时表示未筛选,设置为数组时表示已筛选

### 3. 按钮逻辑

- **重置按钮**:
  1. 重置状态 `setFilterValue([])`
  2. 调用 `clearFilters()`
  3. 调用 `confirm()`
  4. 手动刷新表格

- **确定按钮**:
  1. 更新状态 `setFilterValue(selectedKeys || [])`
  2. 调用 `confirm()`
  3. 手动刷新表格

### 4. 后端数组参数处理

- **Transform 装饰器**: 解析前端传递的数组参数(可能是数组、逗号分隔字符串或单个值)
- **Prisma in 操作符**: 实现多值筛选
- **BigInt 转换**: 如果字段是 BigInt 类型,需要转换

### 5. Axios 参数序列化

- **paramsSerializer**: 配置 `indexes: null` 使用标准格式 `fieldName=1&fieldName=2`
- 默认格式 `fieldName[]=1&fieldName[]=2` 可能不被后端识别

## 常见问题

### Q1: 筛选不生效,显示全量数据

**原因**: 没有使用状态管理,直接从 `params` 获取筛选值

**解决**: 使用 `useState` 管理筛选状态,在 `request` 方法中使用状态值

### Q2: 第二次筛选不更新

**原因**: ProTable 没有检测到状态变化

**解决**: 在按钮点击后手动调用 `actionRef.current?.reload()`

### Q3: 筛选图标不激活

**原因**: 没有设置 `filteredValue` 属性

**解决**: 添加 `filteredValue: filterValue.length > 0 ? filterValue : null`

### Q4: 后端收到 undefined

**原因**: 前端参数序列化格式不正确

**解决**: 配置 `paramsSerializer: { indexes: null }`

## 完整示例

参考本次提交的实现:
- 前端: `frontend/src/pages/Group.tsx`
- 后端 DTO: `backend/src/group/dto/query-group.dto.ts`
- 后端 Service: `backend/src/group/group.service.ts`
- 服务层: `frontend/src/services/group.service.ts`

## 注意事项

1. **弃用 API**:
   - `maskClosable` → `mask: { closable: false }`
   - `optionFilterProp` → `filterOption` 函数

2. **类型安全**:
   - `filterOption` 中需要类型转换: `option?.children as unknown as string`
   - BigInt 字段需要转换: `BigInt(id)`

3. **性能优化**:
   - 筛选选项数据可以缓存,避免每次渲染都请求
   - 使用 `maxTagCount="responsive"` 控制标签显示数量

## 相关文档

- [ProTable 官方文档](https://procomponents.ant.design/components/table)
- [Ant Design Table 筛选](https://ant.design/components/table-cn#%E7%AD%9B%E9%80%89%E5%92%8C%E6%8E%92%E5%BA%8F)
- [Prisma in 操作符](https://www.prisma.io/docs/reference/api-reference/prisma-client-reference#in)
- [NestJS Transform 装饰器](https://docs.nestjs.com/techniques/validation#transform-payload-objects)
