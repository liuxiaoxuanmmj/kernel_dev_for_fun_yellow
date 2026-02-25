#!/bin/bash

# 启动Prisma Studio的便捷脚本
# 在启动前自动清理可能占用端口的进程

# 端口号
PORT=${1:-5555}

echo "🔍 检查端口 $PORT 是否被占用..."

# 查找并终止占用指定端口的Prisma Studio进程
PID=$(lsof -ti :$PORT 2>/dev/null)

if [ ! -z "$PID" ]; then
    echo "⚠️  发现端口 $PORT 被进程 $PID 占用"
    echo "🛑 正在终止进程 $PID..."
    kill -9 $PID
    sleep 1
    echo "✅ 进程已终止"
else
    echo "✅ 端口 $PORT 可用"
fi

# 启动Prisma Studio
echo "🚀 正在启动 Prisma Studio (端口: $PORT)..."
npx prisma generate
npx prisma studio --schema $(dirname $(realpath $0))/../backend/prisma/schema.prisma --port $PORT
