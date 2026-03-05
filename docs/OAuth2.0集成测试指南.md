# OAuth2.0 集成测试指南

## 1. 测试环境准备

### 1.1 配置 OAuth 服务器

在测试前，需要配置一个可用的 OAuth 服务器。可以使用以下选项：

#### 选项1: 使用内网 GitLab OAuth

```env
OAUTH_AUTHORIZATION_URL=http://gitlab.company.com/oauth/authorize
OAUTH_TOKEN_URL=http://gitlab.company.com/oauth/token
OAUTH_USER_INFO_URL=http://gitlab.company.com/api/v4/user
OAUTH_CLIENT_ID=your-gitlab-application-id
OAUTH_CLIENT_SECRET=your-gitlab-secret
OAUTH_CALLBACK_URL=http://localhost:3000/api/auth/oauth/callback
OAUTH_SCOPE=api read_user
```

#### 选项2: 使用 Keycloak

```env
OAUTH_AUTHORIZATION_URL=http://keycloak.company.com/auth/realms/your-realm/protocol/openid-connect/auth
OAUTH_TOKEN_URL=http://keycloak.company.com/auth/realms/your-realm/protocol/openid-connect/token
OAUTH_USER_INFO_URL=http://keycloak.company.com/auth/realms/your-realm/protocol/openid-connect/userinfo
OAUTH_CLIENT_ID=your-client-id
OAUTH_CLIENT_SECRET=your-client-secret
OAUTH_CALLBACK_URL=http://localhost:3000/api/auth/oauth/callback
OAUTH_SCOPE=openid profile email
```

#### 选项3: 使用 Mock OAuth Server（开发测试）

可以使用 `oauth2-mock-server` 进行本地测试：

```bash
npm install -g oauth2-mock-server
oauth2-mock-server --port 8080
```

配置：
```env
OAUTH_AUTHORIZATION_URL=http://localhost:8080/authorize
OAUTH_TOKEN_URL=http://localhost:8080/token
OAUTH_USER_INFO_URL=http://localhost:8080/userinfo
OAUTH_CLIENT_ID=mock-client-id
OAUTH_CLIENT_SECRET=mock-client-secret
OAUTH_CALLBACK_URL=http://localhost:3000/api/auth/oauth/callback
OAUTH_SCOPE=openid profile email
```

## 2. 功能测试

### 2.1 测试 OAuth 登录流程

#### 测试步骤：

1. **启动后端服务**
```bash
cd backend
npm run start:dev
```

2. **启动前端服务**
```bash
cd frontend
npm run dev
```

3. **访问登录页面**
   - 打开浏览器访问 `http://localhost:3001/login`
   - 应该看到"企业账号登录"按钮

4. **点击 OAuth 登录**
   - 点击"企业账号登录"按钮
   - 应该重定向到 OAuth 授权页面

5. **在 OAuth 服务器登录**
   - 输入 OAuth 服务器的用户名和密码
   - 授权应用访问

6. **验证回调**
   - 应该自动重定向回应用
   - URL 应该是 `http://localhost:3001/auth/callback?token=xxx`
   - 应该自动跳转到 Dashboard 页面

7. **验证登录状态**
   - 检查 localStorage 中是否有 token
   - 检查是否显示用户信息
   - 检查是否可以访问受保护的页面

### 2.2 测试用户创建

#### 首次登录测试：

1. 使用新的 OAuth 账号登录
2. 检查数据库是否创建了新用户：
```sql
SELECT * FROM "User" WHERE "oauthProvider" = 'internal';
```

3. 验证用户信息：
   - `username` 应该正确
   - `email` 应该正确
   - `displayName` 应该正确
   - `oauthProvider` 应该是 'internal'
   - `oauthId` 应该有值
   - `password` 应该是 NULL

### 2.3 测试用户更新

#### 再次登录测试：

1. 使用相同的 OAuth 账号再次登录
2. 检查数据库用户信息是否更新：
```sql
SELECT * FROM "User" WHERE "oauthId" = 'your-oauth-id';
```

3. 验证 Token 更新：
   - `accessToken` 应该已更新（加密后的值）
   - `refreshToken` 应该已更新（如果有）

### 2.4 测试传统登录

#### 验证传统登录仍然可用：

1. 访问登录页面
2. 使用用户名密码登录
3. 验证登录成功
4. 验证可以正常访问所有功能

## 3. 安全测试

### 3.1 测试 CSRF 防护

1. **检查 state 参数**
   - 在 OAuth 授权请求中检查是否有 `state` 参数
   - `state` 应该是一个随机字符串

2. **测试无效 state**
   - 修改回调 URL 中的 state 参数
   - 应该返回错误或拒绝登录

### 3.2 测试 Token 加密

1. **检查数据库中的 Token**
```sql
SELECT "accessToken", "refreshToken" FROM "User" WHERE id = 'user-id';
```

2. **验证加密**
   - `accessToken` 和 `refreshToken` 应该是加密后的字符串
   - 不应该是明文

### 3.3 测试 Token 验证

1. **使用有效 Token**
   - 使用登录后获取的 Token 访问 API
   - 应该成功返回数据

2. **使用无效 Token**
   - 使用无效的 Token 访问 API
   - 应该返回 401 错误

3. **使用过期 Token**
   - 等待 Token 过期（或修改过期时间）
   - 应该返回 401 错误并跳转到登录页

## 4. 性能测试

### 4.1 登录性能测试

使用 Apache Bench 或类似工具测试：

```bash
# 测试 OAuth 登录端点
ab -n 100 -c 10 http://localhost:3000/api/auth/oauth

# 测试传统登录端点
ab -n 100 -c 10 -p login.json -T application/json http://localhost:3000/api/auth/login
```

### 4.2 并发登录测试

测试多个用户同时登录：

```bash
# 使用 JMeter 或类似工具模拟并发登录
```

## 5. 错误处理测试

### 5.1 OAuth 服务器不可用

1. 停止 OAuth 服务器
2. 尝试 OAuth 登录
3. 应该显示友好的错误信息
4. 应该可以降级使用传统登录

### 5.2 网络错误

1. 断开网络连接
2. 尝试 OAuth 登录
3. 应该显示网络错误提示

### 5.3 用户信息获取失败

1. 配置错误的 `OAUTH_USER_INFO_URL`
2. 尝试 OAuth 登录
3. 应该显示错误信息并拒绝登录

## 6. 集成测试清单

### 6.1 功能测试
- [ ] OAuth 登录成功
- [ ] 首次登录创建用户
- [ ] 再次登录更新用户信息
- [ ] 传统登录仍然可用
- [ ] 登出功能正常
- [ ] Token 自动刷新（如果实现）

### 6.2 安全测试
- [ ] State 参数验证
- [ ] Token 加密存储
- [ ] Token 验证正确
- [ ] HTTPS 传输（生产环境）
- [ ] CORS 配置正确

### 6.3 性能测试
- [ ] 登录响应时间 < 3秒
- [ ] 并发登录支持
- [ ] 无内存泄漏

### 6.4 错误处理测试
- [ ] OAuth 服务器不可用
- [ ] 网络错误
- [ ] 用户信息获取失败
- [ ] Token 过期处理

## 7. 测试脚本

### 7.1 自动化测试脚本

创建 `tests/oauth-integration.test.ts`：

```typescript
import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';

describe('OAuth Integration (e2e)', () => {
  let app: INestApplication;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('/auth/oauth (GET) should redirect to OAuth provider', () => {
    return request(app.getHttpServer())
      .get('/auth/oauth')
      .expect(302) // 重定向
      .expect('Location', /oauth/authorize/);
  });

  // 更多测试...
});
```

### 7.2 运行测试

```bash
# 运行所有测试
npm test

# 运行 e2e 测试
npm run test:e2e

# 运行特定测试文件
npx jest tests/oauth-integration.test.ts
```

## 8. 故障排查

### 8.1 常见问题

#### 问题1: 重定向失败
**症状**: 点击登录后没有重定向到 OAuth 服务器

**检查**:
- 检查 `OAUTH_AUTHORIZATION_URL` 配置
- 检查浏览器控制台错误
- 检查后端日志

#### 问题2: 回调失败
**症状**: OAuth 授权后回调失败

**检查**:
- 检查 `OAUTH_CALLBACK_URL` 配置
- 检查 OAuth 服务器的回调 URL 配置
- 检查 state 参数是否匹配

#### 问题3: 用户信息获取失败
**症状**: 回调成功但无法获取用户信息

**检查**:
- 检查 `OAUTH_USER_INFO_URL` 配置
- 检查 access_token 是否有效
- 检查网络连接

#### 问题4: Token 验证失败
**症状**: 登录成功但后续请求失败

**检查**:
- 检查 JWT_SECRET 配置
- 检查 Token 是否正确存储在 localStorage
- 检查请求头是否包含 Authorization

### 8.2 日志调试

启用详细日志：

```typescript
// 在 main.ts 中
const app = await NestFactory.create(AppModule, {
  logger: ['log', 'error', 'warn', 'debug', 'verbose'],
});
```

查看日志：
```bash
# 后端日志
tail -f logs/application.log

# 前端控制台
# 打开浏览器开发者工具
```

## 9. 测试报告

测试完成后，生成测试报告：

```markdown
# OAuth2.0 集成测试报告

## 测试环境
- OAuth 服务器: [服务器类型和版本]
- 测试时间: [日期时间]
- 测试人员: [姓名]

## 测试结果
- 功能测试: [通过/失败]
- 安全测试: [通过/失败]
- 性能测试: [通过/失败]
- 错误处理测试: [通过/失败]

## 问题列表
1. [问题描述]
   - 严重程度: [高/中/低]
   - 状态: [待修复/已修复]

## 建议
- [改进建议]
```

---

**文档版本**: v1.0  
**最后更新**: 2026-03-05  
**负责人**: 测试团队
