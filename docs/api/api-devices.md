# 设备管理 API 文档

---

## 基础路径

```
/api/devices
```

---

## API 接口列表

| HTTP方法 | 端点 | 描述 |
|----------|------|------|
| GET | `/devices` | 获取设备列表（支持多维度筛选、分页） |
| GET | `/devices/:id` | 获取单个设备详情 |
| POST | `/devices` | 创建设备 |
| POST | `/devices/batch` | 批量创建设备 |
| POST | `/devices/upsert` | 根据SN新增或更新设备 |
| PATCH | `/devices/:id` | 更新设备 |
| PATCH | `/devices/batch` | 批量更新设备 |
| DELETE | `/devices/:id` | 删除设备 |
| GET | `/devices/export/excel` | 导出设备数据为Excel |
| POST | `/devices/import/excel` | 导入Excel数据 |

---

## 1. 获取设备列表

**GET** `/api/devices`

### 查询参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| sn | string | 否 | SN号模糊匹配 |
| executor | string | 否 | 执行机模糊匹配 |
| status | string | 否 | 设备状态（NORMAL/FASTBOOT/RECOVERY/OFFLINE） |
| deviceModel | string | 否 | 设备型号模糊匹配 |
| cpu | string | 否 | CPU型号模糊匹配 |
| ram | string | 否 | 内存大小模糊匹配 |
| rom | string | 否 | 存储大小模糊匹配 |
| storageDevice | string | 否 | 存储器件模糊匹配 |
| internalVersion | string | 否 | 内部版本号模糊匹配 |
| remark | string | 否 | 备注模糊匹配 |
| page | number | 否 | 页码，默认1 |
| pageSize | number | 否 | 每页数量，默认10 |

### 响应示例

```json
{
  "data": [
    {
      "id": 1,
      "sn": "SN1234567890123456",
      "executor": "192.168.1.100/root",
      "status": "NORMAL",
      "assetCode": "A1234567890",
      "deviceName": "华为Pura 70 Pro",
      "deviceModel": "Pura-70-Pro",
      "cpu": "Kirin9210",
      "ram": "12G",
      "rom": "256G",
      "ohosVersion": "Open Harmony-5.1.0.51",
      "batteryLevel": 100,
      "createdAt": "2024-01-01T00:00:00Z",
      "updatedAt": "2024-01-01T00:00:00Z"
    }
  ],
  "total": 100,
  "page": 1,
  "pageSize": 10,
  "totalPages": 10
}
```

---

## 2. 获取单个设备详情

**GET** `/api/devices/:id`

### 路径参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | number | 是 | 设备ID |

### 响应示例

```json
{
  "id": 1,
  "sn": "SN1234567890123456",
  "executor": "192.168.1.100/root",
  "status": "NORMAL",
  "assetCode": "A1234567890",
  "deviceName": "华为Pura 70 Pro",
  "deviceModel": "Pura-70-Pro",
  "cpu": "Kirin9210",
  "ram": "12G",
  "rom": "256G",
  "storageDevice": "THR935GFCV00YCF",
  "ohosVersion": "Open Harmony-5.1.0.51",
  "internalVersion": "1.0.0",
  "batteryLevel": 100,
  "remark": "测试设备",
  "createdAt": "2024-01-01T00:00:00Z",
  "updatedAt": "2024-01-01T00:00:00Z"
}
```

---

## 3. 创建设备

**POST** `/api/devices`

### 请求体

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| sn | string | **是** | SN号（16位数字和大写英文组合） |
| executor | string | 是 | 执行机（IP/用户名） |
| status | string | 否 | 设备状态，默认NORMAL |
| assetCode | string | 否 | 资产编码 |
| deviceName | string | 否 | 设备名 |
| deviceModel | string | 否 | 设备型号 |
| cpu | string | 否 | CPU型号 |
| ram | string | 否 | 内存大小 |
| rom | string | 否 | 存储大小 |
| storageDevice | string | 否 | 存储器件 |
| ohosVersion | string | 否 | OHOS版本号 |
| internalVersion | string | 否 | 内部版本号 |
| batteryLevel | number | 否 | 电量（0-100），默认100 |
| remark | string | 否 | 备注 |

### 请求示例

```json
{
  "sn": "SN1234567890123456",
  "executor": "192.168.1.100/root",
  "status": "NORMAL",
  "assetCode": "A1234567890",
  "deviceName": "华为Pura 70 Pro",
  "deviceModel": "Pura-70-Pro",
  "cpu": "Kirin9210",
  "ram": "12G",
  "rom": "256G",
  "batteryLevel": 100
}
```

---

## 4. 批量创建设备（UPSERT行为）

**POST** `/api/devices/batch`

### 功能说明

- 如果SN已存在：更新设备信息
- 如果SN不存在：创建新设备记录
- 遇到重复SN不会跳过，而是更新所有字段

### 请求体

```json
[
  {
    "sn": "SN001",
    "executor": "192.168.1.100/root",
    "deviceName": "设备1"
  },
  {
    "sn": "SN002",
    "executor": "192.168.1.101/root",
    "deviceName": "设备2"
  }
]
```

### 响应示例

```json
{
  "count": 2
}
```

### 使用场景

适用于批量导入或同步设备数据，无需预先检查SN是否存在。

---

## 5. 根据SN新增或更新设备（UPSERT）

**POST** `/api/devices/upsert`

### 功能说明

- 如果SN已存在：更新设备信息
- 如果SN不存在：创建新设备记录

### 请求体

同创建设备接口

### 请求示例

```json
{
  "sn": "SN1234567890123456",
  "batteryLevel": 85,
  "status": "NORMAL",
  "remark": "已更新"
}
```

### 响应示例

```json
{
  "id": 1,
  "sn": "SN1234567890123456",
  "executor": "192.168.1.100/root",
  "status": "NORMAL",
  "batteryLevel": 85,
  "remark": "已更新",
  "updatedAt": "2024-01-02T00:00:00Z"
}
```

### 错误响应（SN为空时）

```json
{
  "statusCode": 400,
  "message": "SN字段不能为空"
}
```

---

## 6. 更新设备

**PATCH** `/api/devices/:id`

### 路径参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | number | 是 | 设备ID |

### 请求体

字段同创建设备，均为可选

---

## 7. 批量更新设备

**PATCH** `/api/devices/batch`

### 请求体

```json
[
  {
    "id": "1",
    "data": { "status": "OFFLINE", "batteryLevel": 50 }
  },
  {
    "id": "2",
    "data": { "status": "NORMAL" }
  }
]
```

---

## 8. 删除设备

**DELETE** `/api/devices/:id`

### 路径参数

| 参数 | 类型 | 必填 | 说明 |
|------|------|------|------|
| id | number | 是 | 设备ID |

### 响应示例

```json
{
  "id": 1,
  "sn": "SN1234567890123456",
  "deviceName": "华为Pura 70 Pro"
}
```

---

## 9. 导出设备数据为Excel

**GET** `/api/devices/export/excel`

### 查询参数

同获取设备列表接口

### 响应

Excel文件下载

---

## 10. 导入Excel数据

**POST** `/api/devices/import/excel`

### 请求体

| 字段 | 类型 | 必填 | 说明 |
|------|------|------|------|
| file | File | 是 | Excel文件（.xlsx或.xls） |

### 响应示例

```json
{
  "success": 10,
  "errors": [],
  "total": 10
}
```

---

## 设备状态枚举

| 值 | 说明 |
|----|------|
| NORMAL | 正常 |
| FASTBOOT | Fastboot模式 |
| RECOVERY | Recovery模式 |
| OFFLINE | 离线 |

---

## 修改记录

| 日期 | 修改内容 | 作者 |
|------|----------|------|
| 2026-06-03 | 新增UPSERT API及文档 | - |

---

## 相关文件

- [devices.controller.ts](../backend/src/devices/devices.controller.ts) - 控制器实现
- [devices.service.ts](../backend/src/devices/devices.service.ts) - 服务实现
- [devices.controller.spec.ts](../backend/src/devices/devices.controller.spec.ts) - 单元测试