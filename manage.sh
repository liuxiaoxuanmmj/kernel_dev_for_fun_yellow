#!/bin/bash

SCRIPT_DIR="/home/guoxuenan/kernel_dev_for_fun"
BACKEND_DIR="$SCRIPT_DIR"
FRONTEND_DIR="$SCRIPT_DIR/frontend"
PID_FILE_FILE="$SCRIPT_DIR/.pids"

function start_backend() {
  echo "🚀 启动后端服务..."
  cd "$BACKEND_DIR"
  nohup npm run start:dev > backend.log 2>&1 &
  echo $!
}

function start_frontend() {
  echo "🚀 启动前端服务..."
  cd "$FRONTEND_DIR"
  nohup npm run dev > frontend.log 2>&1 &
  echo $!
}

function start_all() {
  echo "========================================="
  echo "  启动OS内核质量服务平台"
  echo "========================================="
  echo ""

  echo "🗑️ 清理旧日志..."
  > "$BACKEND_DIR/backend.log" 2>/dev/null
  > "$FRONTEND_DIR/frontend.log" 2>/dev/null

  echo "🚀 启动后端服务..."
  cd "$BACKEND_DIR"
  nohup npm run start:dev > backend.log 2>&1 &
  BACKEND_PID=$!
  echo "后端服务PID: $BACKEND_PID"
  
  sleep 5

  echo "🚀 启动前端服务..."
  cd "$FRONTEND_DIR"
  nohup npm run dev > frontend.log 2>&1 &
  FRONTEND_PID=$!
  echo "前端服务PID: $FRONTEND_PID"

  echo "$BACKEND_PID" > "$PID_FILE_FILE"
  echo "$FRONTEND_PID" >> "$PID_FILE_FILE"

  echo ""
  echo "✅ 服务启动完成！"
  echo ""
  echo "========================================="
  echo "  后端服务: http://localhost:3000"
  echo "  前端服务: http://localhost:3000"
  echo "========================================="
  echo ""
  echo "后端日志: $BACKEND_DIR/backend.log"
  echo "前端日志: $FRONTEND_DIR/frontend.log"
  echo ""
  echo "查看日志:"
  echo "  后端: tail -f $BACKEND_DIR/backend.log"
  echo "  前端: tail -f $FRONTEND_DIR/frontend.log"
  echo ""
  echo "停止所有服务: bash manage.sh stop"
  echo "查看服务状态: bash manage
.sh status"
}

function stop_service() {
  local PID=$1
  local SERVICE_NAME=$2

  if [ -z "$PID" ]; then
    echo "❌ $SERVICE_NAME PID为空"
    return
  fi

  if ps -p "$PID" > /dev/null 2>&1; then
    echo "停止$SERVICE_NAME进程 (PID: $PID)..."
    kill "$PID"
    sleep 2
    if ps -p "$PID" > /dev/null 2>&1; then
      echo "强制停止$SERVICE_NAME进程 (PID: $PID)..."
      kill -9 "$PID"
    fi
  else
    echo "$SERVICE_NAME进程 (PID: $PID) 已不存在"
  fi
}

function stop_all() {
  echo "========================================="
  echo "  停止OS内核质量服务平台"
  echo "========================================="
  echo ""

  if [ ! -f "$PID_FILE_FILE" ]; then
    echo "❌ 未找到PID文件，可能服务未启动"
    exit 1
  fi

  PIDS=($(cat "$PID_FILE_FILE"))

  if [ ${#PIDS[@]} -eq 0 ]; then
    echo "❌ PID文件为空"
    exit 1
  fi

  echo "🛑 停止服务..."

  BACKEND_PID=${PIDS[0]}
  FRONTEND_PID=${PIDS[1]}

  stop_service "$BACKEND_PID" "后端"
  stop_service "$FRONTEND_PID" "前端"

  rm -f "$PID_FILE_FILE"

  echo ""
  echo "✅ 所有服务已停止！"
  echo ""
  echo "清理日志文件（可选）:"
  echo "  rm -f $BACKEND_DIR/backend.log"
  echo "  rm -f $FRONTEND_DIR/frontend.log"
}

function restart_all() {
  echo "========================================="
  echo "  重启OS内核质量服务平台"
  echo "========================================="
  echo ""

  echo "🛑 停止所有服务..."
  stop_all

  echo ""
  echo "⏳ 等待3秒..."
  sleep 3

  echo ""
  echo "🚀️ 启动所有服务..."
  start_all
}

function show_status() {
  if [ ! -f "$PID_FILE_FILE" ]; then
    echo "❌ 服务未启动"
    exit 1
  fi

  PIDS=($(cat "$PID_FILE_FILE"))

  if [ ${#PIDS[@]} -eq 0 ]; then
    echo "❌ 未找到运行中的服务"
    exit 1
  fi

  echo "========================================="
  echo "  服务状态"
  echo "========================================="
  echo ""

  BACKEND_PID=${PIDS[0]}
  FRONTEND_PID=${PIDS[1]}

  echo "后端服务 (PID: $BACKEND_PID):"
  if ps -p "$BACKEND_PID" > /dev/null 2>&1; then
    echo "  ✅ 运行中"
    echo "  🌐 http://localhost:3000"
  else
    echo "  ❌ 未运行"
  fi

  echo ""
  echo "前端服务 (PID: $FRONTEND_PID):"
  if ps -p "$FRONTEND_PID" > /dev/null 2>&1; then
    echo "  ✅ 运行中"
    echo "  🌐 http://localhost:3000"
  else
    echo "  ❌ 未运行"
  fi

  echo ""
  echo "========================================="
  echo "  日志查看"
  echo "========================================="
  echo ""
  echo "后端日志: tail -f $BACKEND_DIR/backend.log"
  echo "前端日志: tail -f $FRONTEND_DIR/frontend.log"
}

function show_help() {
  echo "========================================="
  echo "  OS内核质量服务平台 - 服务管理脚本"
  echo "========================================="
  echo ""
  echo "用法: bash manage.sh [命令]"
  echo ""
  echo "命令:"
  echo "  start    启动后端和前端服务"
  echo "  stop     停止所有服务"
  echo "  restart  重启所有服务"
  echo "  status   查看服务状态"
  echo "  help     显示帮助信息"
  echo ""
  echo "示例:"
  echo "  bash manage.sh start     # 启动所有服务"
  echo "  bash manage.sh stop      # 停止所有服务"
  echo "  bash manage.sh restart   # 重启所有服务"
  echo "  bash manage.sh status    # 查看服务状态"
  echo ""
}

case "$1" in
  start)
    start_all
    ;;
  stop)
    stop_all
    ;;
  restart)
    restart_all
    ;;
  status)
    show_status
    ;;
  help|--help|-h)
    show_help
    ;;
  *)
    echo "❌ 未知命令: $1"
    echo ""
    show_help
    exit 1
    ;;
esac
