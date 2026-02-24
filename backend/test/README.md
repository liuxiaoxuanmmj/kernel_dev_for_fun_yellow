# 测试脚本说明

本目录包含用于测试OS内核质量服务平台的测试脚本。

## 测试用户信息

系统提供了一个测试用户用于登录和测试：

- 用户名: `testuser`
- 密码: `test123456`
- 角色: `ADMINISTRATOR`

## 测试脚本

### 1. test-auth.sh

测试用户登录功能，包括：
- 测试登录接口
- 测试获取当前用户信息
- 测试访问受保护的项目接口

使用方法：
```bash
cd /home/guoxuenan/kernel_dev_for_fun
./test/test-auth.sh
```

### 2. test-api.sh

测试API接口，提供更详细的错误信息。

使用方法：
```bash
cd /home/guoxuenan/kernel_dev_for_fun
./test/test-api.sh
```

### 3. check-test-user.ts

检查数据库中的测试用户信息，验证密码是否正确加密。

使用方法：
```bash
cd /home/guoxuenan/kernel_dev_for_fun
npx ts-node test/check-test-user.ts
```

### 4. test-projects.ts

直接查询数据库中的项目数据，验证数据库连接和数据是否正常。

使用方法：
```bash
cd /home/guoxuenan/kernel_dev_for_fun
npx ts-node test/test-projects.ts
```

## 运行所有测试

要运行所有测试脚本，可以执行以下命令：

```bash
cd /home/guoxuenan/kernel_dev_for_fun

# 运行认证测试
./test/test-auth.sh

# 运行API测试
./test/test-api.sh

# 检查测试用户
npx ts-node test/check-test-user.ts

# 测试项目查询
npx ts-node test/test-projects.ts
```

## 注意事项

1. 确保后端服务器正在运行（默认端口：3000）
2. 确保数据库连接正常
3. 确保Redis服务正在运行（如果需要）
4. 测试用户会在每次运行 `npx prisma db seed` 时自动创建或更新

## 故障排除

如果测试失败，请检查：

1. 后端服务器是否正在运行
2. 数据库连接是否正常
3. 测试用户是否存在于数据库中
4. JWT配置是否正确
5. CORS配置是否正确
