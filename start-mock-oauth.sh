#!/bin/bash

echo "启动Mock OAuth服务器（端口3456）..."

# 检查端口是否被占用
if lsof -i :3456 > /dev/null 2>&1; then
    echo "⚠️  端口3456已被占用"
    echo "正在停止旧进程..."
    lsof -ti :3456 | xargs kill -9 2>/dev/null
    sleep 2
fi

echo "启动中..."
# 使用Node.js脚本启动
nohup node scripts/mock-oauth-server.js > mock-oauth.log 2>&1 &
MOCK_PID=$!

echo "Mock OAuth服务器已启动 (PID: $MOCK_PID)"
echo "日志文件: mock-oauth.log"
echo ""
echo "服务器地址:"
echo "  - 授权端点: http://localhost:3456/authorize"
echo "  - Token端点: http://localhost:3456/token"
echo "  - 用户信息: http://localhost:3456/userinfo"
echo ""
echo "测试命令:"
echo "  curl http://localhost:3456/authorize"
echo ""
echo "停止服务:"
echo "  kill $MOCK_PID"
echo "  或: lsof -ti :3456 | xargs kill -9"
echo ""

# 等待服务启动
sleep 3

# 检查是否启动成功
if curl -s http://localhost:3456/authorize > /dev/null 2>&1; then
    echo "✅ Mock OAuth服务器运行正常"
else
    echo "⚠️  Mock OAuth服务器可能未正常启动，请检查日志"
    echo "日志内容:"
    tail -20 mock-oauth.log
fi
