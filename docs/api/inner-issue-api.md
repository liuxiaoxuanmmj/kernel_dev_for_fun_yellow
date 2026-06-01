# 内部问题管理 API 文档

## 1. 认证方式

### 1.1 添加问题接口（无需认证）

`POST /api/base-test-results` 接口**无需认证**，可直接调用，方便第三方系统推送数据。

### 1.2 其他接口（需要认证）

如需调用其他接口（如更新跟踪记录），需要JWT认证。

#### 获取 JWT Token

**POST /api/auth/login**

请求体：
```json
{
  "email": "user@example.com",
  "password": "password"
}
```

响应：
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
}
```

#### Token 使用

在请求头中添加 Authorization:

```bash
Authorization: Bearer <your-token>
```

## 2. 添加内部问题 API

### 2.1 接口地址

```
POST /api/base-test-results
```

**注意**：此接口无需认证，可直接调用。

### 2.2 请求体

| 字段名 | 类型 | 必填 | 说明 |
| :--- | :--- | :--- | :--- |
| issueAbstract | string | 是 | 问题概要（简要描述，如"发现fsck问题"） |
| version | string | 否 | 版本信息 |
| sn | string | 否 | 设备SN |
| log | string | 否 | 日志路径 |
| testsuite | string | 否 | 测试套名称 |
| testcase | string | 否 | 测试用例名称 |
| result | string | 否 | 测试结果，默认 FAIL |
| issueType | string | 否 | 问题类型（FSCK/PANIC/TESTCASE/VERSION/ENVIRONMENT/CONSISTENCY） |
| module | string | 否 | 测试模块，默认 FUNCTION |
| remark | string | 否 | 备注（详细tips，如错误信息） |
| handlerName | string | 否 | 处理人 |
| expectedTime | string | 否 | 期望处理时间 (YYYY-MM-DD) |
| relatedUrl | string | 否 | 相关链接（DTS/MR/AR/ISSUE） |
| status | string | 否 | 状态，默认 PENDING（PENDING/IN_PROGRESS/RESOLVED/VERIFIED/CLOSED/REJECTED） |

### 2.3 数据示例

```json
{
  "issueAbstract": "发现fsck问题",
  "version": "https://kernel.archive.rnd./archive/xbs/hione/20260525183000.txt(latest_trunkxbs_)",
  "sn": "5XM0125610000591",
  "log": "\\\\\\\\10.175.114.160\\\\shared2\\\\device_test_log\\\\log\\\\5XM0125610000591\\\\20260526120448",
  "result": "FAIL",
  "issueType": "FSCK",
  "module": "FUNCTION",
  "remark": "不存在ufs器件reset|不存在ufs medium err"
}
```

### 2.4 示例请求

```bash
curl -X POST http://localhost:3000/api/base-test-results \
  -H "Content-Type: application/json" \
  -d '{
    "issueAbstract": "发现fsck问题",
    "version": "https://kernel.archive.rnd./archive/xbs/hione/20260525183000.txt(latest_trunkxbs_)",
    "sn": "5XM0125610000591",
    "log": "\\\\\\\\10.175.114.160\\\\shared2\\\\device_test_log\\\\log\\\\5XM0125610000591\\\\20260526120448",
    "result": "FAIL",
    "issueType": "FSCK",
    "module": "FUNCTION",
    "remark": "不存在ufs器件reset|不存在ufs medium err"
  }'
```

### 2.5 响应示例

```json
{
  "id": "123",
  "task": null,
  "version": "https://kernel.archive.rnd./archive/xbs/hione/20260525183000.txt(latest_trunkxbs_)",
  "deviceType": "unknown",
  "sn": "5XM0125610000591",
  "testcaseId": "1",
  "testsuite": "fsck检测",
  "testcase": "发现fsck问题",
  "log": "\\\\\\\\10.175.114.160\\\\shared2\\\\device_test_log\\\\log\\\\5XM0125610000591\\\\20260526120448",
  "result": "FAIL",
  "issueType": "FSCK",
  "module": "FUNCTION",
  "innerIssueTrackings": [
    {
      "id": "1",
      "handlerName": null,
      "expectedTime": null,
      "relatedUrl": null,
      "issueAbstract": "发现fsck问题",
      "status": "PENDING",
      "remark": "不存在ufs器件reset|不存在ufs medium err"
    }
  ]
}
```

## 3. 批量导入示例脚本

### 3.1 Shell 脚本示例

```bash
#!/bin/bash

API_URL="http://localhost:3000/api/base-test-results"

submit_issue() {
  local issue_abstract="$1"
  local sn="$2"
  local version="$3"
  local log="$4"
  local tips="$5"

  echo "提交: $issue_abstract - $sn"

  curl -s -X POST "$API_URL" \
    -H "Content-Type: application/json" \
    -d "{
      \"issueAbstract\": \"$issue_abstract\",
      \"version\": \"$version\",
      \"sn\": \"$sn\",
      \"log\": \"$log\",
      \"result\": \"FAIL\",
      \"issueType\": \"FSCK\",
      \"module\": \"FUNCTION\",
      \"remark\": \"$tips\"
    }"
}

# 使用示例
submit_issue "一般性异常" \
  "5XM0125610000565" \
  "https://kernel.archive.rnd./archive/xbs/hione/20260525183000.txt(latest_trunkxbs_)" \
  "\\\\\\\\10.175.114.160\\\\shared2\\\\device_test_log\\\\log\\\\5XM0125610000565\\\\20260526120449" \
  "reason: /data free space is 0 reported 10th"

submit_issue "发现fsck问题" \
  "5XM0125610000591" \
  "https://kernel.archive.rnd./xbs/hione/20260525183000.txt(latest_trunkxbs_)" \
  "\\\\\\\\10.175.114.160\\\\shared2\\\\device_test_log\\\\log\\\\5XM0125610000591\\\\20260526120448" \
  "不存在ufs器件reset|不存在ufs medium err"
```

### 3.2 Python 示例

```python
import requests
import json

API_URL = "http://localhost:3000/api/base-test-results"

issues = [
    {
        "issueAbstract": "一般性异常",
        "version": "https://kernel.archive.rnd./archive/xbs/hione/20260525183000.txt(latest_trunkxbs_)",
        "sn": "5XM0125610000565",
        "log": "\\\\\\\\10.175.114.160\\\\shared2\\\\device_test_log\\\\log\\\\5XM0125610000565\\\\20260526120449",
        "result": "FAIL",
        "issueType": "FSCK",
        "module": "FUNCTION",
        "remark": "reason: /data free space is 0 reported 10th"
    },
    {
        "issueAbstract": "发现fsck问题",
        "version": "https://kernel.archive.rnd./xbs/hione/20260525183000.txt(latest_trunkxbs_)",
        "sn": "5XM0125610000591",
        "log": "\\\\\\\\10.175.114.160\\\\shared2\\\\device_test_log\\\\log\\\\5XM0125610000591\\\\20260526120448",
        "result": "FAIL",
        "issueType": "FSCK",
        "module": "FUNCTION",
        "remark": "不存在ufs器件reset|不存在ufs medium err"
    },
    {
        "issueAbstract": "发现hisi_logs异常",
        "version": "https://kernel.archive.rnd./archive/xbs/0212/20260525210701.txt(latest_0212xbs_)",
        "sn": "6YB0126129000056",
        "log": "\\\\\\\\10.175.114.160\\\\shared2\\\\device_test_log\\\\log\\\\6YB0126129000056\\\\20260526021336\\\\20260525232219-00000124_6YB0126129000056_hisi_logs",
        "result": "FAIL",
        "issueType": "PANIC",
        "module": "FUNCTION",
        "remark": "发现PANIC栈中包含fork|不存在ufs器件reset|不存在ufs medium err"
    }
]

headers = {"Content-Type": "application/json"}

for issue in issues:
    response = requests.post(API_URL, headers=headers, json=issue)
    print(f"提交 {issue['sn']}: {response.status_code}")
    if response.status_code == 201:
        print("成功")
    else:
        print(f"失败: {response.text}")
```

## 4. 获取问题列表

### 4.1 接口地址

```
GET /api/base-test-results
```

### 4.2 查询参数

| 参数名 | 类型 | 说明 |
| :--- | :--- | :--- |
| page | number | 页码，从1开始 |
| pageSize | number | 每页数量 |
| version | string | 版本筛选 |
| sn | string | 设备SN筛选 |
| result | string | 结果筛选 (PASS/FAIL) |
| issueType | string | 问题类型筛选 |
| testsuite | string | 测试套筛选 |
| testcase | string | 测试用例筛选 |

### 4.3 响应示例

```json
{
  "data": [...],
  "total": 100
}
```

## 5. 更新问题跟踪记录

### 5.1 接口地址

```
PUT /api/test-issue-tracking/{id}
```

**注意**：此接口需要JWT认证。

### 5.2 请求头

```
Authorization: Bearer <your-token>
Content-Type: application/json
```

### 5.3 请求体

| 字段名 | 类型 | 说明 |
| :--- | :--- | :--- |
| issueAbstract | string | 问题概要 |
| handlerName | string | 处理人 |
| expectedTime | string | 期望处理时间 (YYYY-MM-DD) |
| relatedUrl | string | 相关链接 |
| status | string | 状态 |
| remark | string | 备注 |

### 5.4 示例请求

```bash
curl -X PUT http://localhost:3000/api/test-issue-tracking/1 \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "issueAbstract": "已更新的问题概要",
    "handlerName": "张三",
    "status": "IN_PROGRESS",
    "remark": "正在处理中"
  }'
```

## 6. 问题类型说明

| 值 | 说明 |
| :--- | :--- |
| FSCK | 文件系统fsck失败 |
| PANIC | 内核panic |
| TESTCASE | 用例问题 |
| VERSION | 版本问题 |
| ENVIRONMENT | 环境问题 |
| CONSISTENCY | 数据一致性问题 |

## 7. 处理状态说明

| 值 | 说明 |
| :--- | :--- |
| PENDING | 待处理 |
| IN_PROGRESS | 处理中 |
| RESOLVED | 已解决 |
| VERIFIED | 已验证 |
| CLOSED | 已关闭 |
| REJECTED | 已拒绝 |

---

**注意**：
- 添加问题接口 (`POST /api/base-test-results`) 无需认证，可直接调用
- 更新跟踪记录接口需要先获取JWT Token
