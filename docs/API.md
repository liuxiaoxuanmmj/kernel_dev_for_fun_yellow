# API接口文档

## 基础信息

- **基础URL**: `http://localhost:3000/api`
- **认证方式**: JWT Bearer Token
- **数据格式**: JSON

## 认证接口

### 1. 用户登录

**请求**
```
POST /auth/login
Content-Type: application/json

{
  "username": "testuser",
  "password": "test123456"
}
```

**响应**
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": "TEST001",
    "username": "testuser",
    "email": "testuser@example.com",
    "role": "ADMINISTRATOR",
    "createdAt": "2026-02-24T09:40:40.272Z"
  }
}
```

### 2. 用户注册

**请求**
```
POST /auth/register
Content-Type: application/json

{
  "username": "newuser",
  "password": "password123",
  "email": "newuser@example.com"
}
```

**响应**
```json
{
  "id": "USER001",
  "username": "newuser",
  "email": "newuser@example.com",
  "role": "DEVELOPER",
  "createdAt": "2026-02-24T10:00:00.000Z"
}
```

### 3. 获取当前用户信息

**请求**
```
GET /auth/me
Authorization: Bearer {access_token}
```

**响应**
```json
{
  "id": "TEST001",
  "username": "testuser",
  "email": "testuser@example.com",
  "role": "ADMINISTRATOR"
}
```

## 用户管理接口

### 1. 获取用户列表

**请求**
```
GET /users
Authorization: Bearer {access_token}
```

**响应**
```json
[
  {
    "id": "TEST001",
    "username": "testuser",
    "email": "testuser@example.com",
    "role": "ADMINISTRATOR",
    "createdAt": "2026-02-24T09:40:40.272Z"
  }
]
```

### 2. 获取用户详情

**请求**
```
GET /users/{id}
Authorization: Bearer {access_token}
```

**响应**
```json
{
  "id": "TEST001",
  "username": "testuser",
  "email": "testuser@example.com",
  "role": "ADMINISTRATOR",
  "createdAt": "2026-02-24T09:40:40.272Z"
}
```

## 项目管理接口

### 1. 获取项目列表

**请求**
```
GET /projects
Authorization: Bearer {access_token}
```

**响应**
```json
[
  {
    "id": 1,
    "name": "内核质量保障项目",
    "description": "这是内核质量保障项目的描述信息",
    "createdAt": "2026-02-24T10:00:00.000Z"
  }
]
```

### 2. 获取项目详情

**请求**
```
GET /projects/{id}
Authorization: Bearer {access_token}
```

**响应**
```json
{
  "id": 1,
  "name": "内核质量保障项目",
  "description": "这是内核质量保障项目的描述信息",
  "createdAt": "2026-02-24T10:00:00.000Z"
}
```

### 3. 创建项目

**请求**
```
POST /projects
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "name": "新项目",
  "description": "项目描述"
}
```

**响应**
```json
{
  "id": 21,
  "name": "新项目",
  "description": "项目描述",
  "createdAt": "2026-02-24T10:00:00.000Z"
}
```

### 4. 更新项目

**请求**
```
PUT /projects/{id}
Authorization: Bearer {access_token}
Content-Type: application/json

{
  "name": "更新后的项目名称",
  "description": "更新后的项目描述"
}
```

**响应**
```json
{
  "id": 1,
  "name": "更新后的项目名称",
  "description": "更新后的项目描述",
  "createdAt": "2026-02-24T10:00:00.000Z"
}
```

### 5. 删除项目

**请求**
```
DELETE /projects/{id}
Authorization: Bearer {access_token}
```

**响应**
```json
{
  "id": 1,
  "name": "内核质量保障项目",
  "description": "这是内核质量保障项目的描述信息",
  "createdAt": "2026-02-24T10:00:00.000Z"
}
```

## 错误响应

### 401 Unauthorized

```json
{
  "message": "Unauthorized",
  "statusCode": 401
}
```

### 404 Not Found

```json
{
  "message": "Resource not found",
  "statusCode": 404
}
```

### 500 Internal Server Error

```json
{
  "message": "Internal server error",
  "statusCode": 500
}
```

## 测试用户

系统提供以下测试用户用于开发测试：

- **用户名**: `testuser`
- **密码**: `test123456`
- **角色**: `ADMINISTRATOR`
