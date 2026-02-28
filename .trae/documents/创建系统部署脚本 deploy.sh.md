## 部署脚本创建计划

### 目标

创建一个完整的 `deploy.sh` 部署脚本，实现OS内核质量服务平台的一键部署和本地验证。

### 脚本功能模块

1. **环境检查模块**

   * 检查 Node.js 版本（要求 >= 18.x）

   * 检查 npm 版本

   * 检查 PostgreSQL 数据库连接

   * 检查必要的环境变量文件（backend/.env, frontend/.env）

2. **依赖安装模块**

   * 安装后端依赖（backend/package.json）

   * 安装前端依赖（frontend/package.json）

   * 验证依赖安装成功

3. **数据库初始化模块**

   * 执行数据库迁移（scripts/migrate.sh）

   * 运行数据库种子数据（prisma db seed）

   * 验证数据库连接和数据

4. **代码构建模块**

   * 后端代码构建（nest build）

   * 前端代码构建（vite build）

   * 验证构建产物

5. **服务启动模块**

   * 停止现有服务（manage.sh stop）

   * 启动后端服务（生产模式，端口3000）

   * 启动前端服务（生产模式，端口8080）

   * 等待服务就绪

6. **健康检查模块**

   * 检查后端服务健康状态（<http://localhost:3000）>

   * 检查前端服务健康状态（<http://localhost:8080）>

   * 检查关键API接口可用性

7. **测试验证模块**

   * 执行全量测试用例（tests/run-all-tests.sh）

   * 分析测试结果

   * 生成测试报告

8. **部署报告模块**

   * 生成部署摘要报告

   * 记录部署时间、版本、状态

   * 输出服务访问信息

### 脚本特性

* **错误处理**：每个步骤都有错误检查，失败时自动回滚

* **日志记录**：详细的部署日志输出

* **进度显示**：清晰的步骤进度提示

* **交互确认**：关键操作需要用户确认

* **参数支持**：支持跳过部分步骤（如 --skip-tests）

### 使用方式

```bash
# 完整部署
./deploy.sh

# 跳过测试
./deploy.sh --skip-tests

# 仅部署后端
./deploy.sh --backend-only

# 仅部署前端
./deploy.sh --frontend-only
```

### 验证步骤

部署完成后，脚本会自动执行以下验证：

1. 服务状态检查
2. API接口健康检查
3. 全量测试用例执行
4. 生成验证报告

### 服务端口配置

* 后端服务：<http://localhost:3000>

* 前端服务：<http://localhost:8080>

### 文件位置

* 脚本路径：`/home/guoxuenan/kernel_dev_for_fun/deploy.sh`

* 权限设置：`chmod +x deploy.sh`

### 预期输出

脚本执行完成后会输出：

* 部署成功/失败状态

* 服务访问URL（后端：<http://localhost:3000，前端：http://localhost:8080）>

* 测试执行结果

* 部署日志文件路径

* 下一步操作建议

