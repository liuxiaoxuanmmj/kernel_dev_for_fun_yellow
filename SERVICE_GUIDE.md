# OS内核质量服务平台 - 服务管理指南

## 📋 服务管理脚本

项目提供了一个统一的shell脚本 `manage.sh` 来管理前后端服务。

## 🚀 使用方法

### 1. 启动所有服务

```bash
bash manage.sh start
```

这将启动：
- 后端服务（NestJS）: http://localhost:3000
- 前端服务（Vite）: http://localhost:3000

### 2. 停止所有服务

```bash
bash manage.sh stop
```

这将停止所有正在运行的服务。

### 3. 重启所有服务

```bash
bash manage.sh restart
```

这将先停止所有服务，然后重新启动。

### 4. 查看服务状态

```bash
bash manage.sh status
```

这将显示所有服务的运行状态和访问地址。

### 5. 显示帮助信息

```bash
bash manage.sh help
```

## 📊 脚本特性

- **进程管理**: 自动保存进程PID到 `.pids` 文件
- **日志输出**: 服务日志输出到 `backend.log` 和 `frontend.log`
- **优雅停止**: 先尝试正常停止，3秒后强制停止
- **状态检查**: 实时检查服务运行状态
- **错误处理**: 处理PID文件不存在的情况

## 📁 文件结构

```
kernel_dev_for_fun/
├── manage.sh              # 主管理脚本
├── .pids                  # 进程PID文件（自动生成）
├── backend.log            # 后端日志文件（自动生成）
├── frontend.log           # 前端日志文件（自动生成）
├── src/                   # 后端源码
└── frontend/              # 前端源码
```

## 🔧 手动启动服务

如果需要单独启动服务：

### 启动后端

```bash
cd /home/guoxuenan/kernel_dev_for_fun
npm run start:dev
```

### 启动前端

```bash
cd /home/guoxuenan/kernel_dev_for_fun/frontend
npm run dev
```

## 📝 查看日志

### 后端日志

```bash
tail -f /home/guoxuenan/kernel_dev_for_fun/backend.log
```

### 前端日志

```bash
tail -f /home/guoxuenan/kernel_dev_for_fun/frontend/frontend.log
```

## 🛑 清理

停止服务后，可以手动清理日志文件：

```bash
rm -f /home/guoxuenan/kernel_dev_for_fun/backend.log
rm -f /home/guoxuenan/kernel_dev_for_fun/frontend/frontend.log
```

## ⚠️ 故障排查

### 服务无法启动

1. 检查端口是否被占用：
   ```bash
   lsof -i :3000
   lsof -i :3000
   ```

2. 检查依赖是否安装：
   ```bash
   npm install
   ```

3. 查看日志文件中的错误信息

### 服务无法停止

1. 手动查找进程：
   ```bash
   ps aux | grep -E "nest|vite"
   ```

2. 手动停止进程：
   ```bash
   kill -9 <PID>
   ```

3. 清理PID文件：
   ```bash
   rm -f /home/guoxuenan/kernel_dev_for_fun/.pids
   ```

## 🎯 开发工作流

推荐的开发工作流：

1. **启动服务**
   ```bash
   bash manage.sh start
   ```

2. **开发代码**

3. **查看状态**
   ```bash
   bash manage.sh status
   ```

4. **查看日志**
   ```bash
   tail -f backend.log
   tail -f frontend.log
   ```

5. **停止服务**
   ```bash
   bash manage.sh stop
   ```

## 📚 注意事项

- 确保在项目根目录下运行脚本
- 脚本会自动处理进程的启动和停止
- 日志文件会覆盖，注意保存重要的日志信息
- 如果服务异常退出，请查看日志文件排查问题
