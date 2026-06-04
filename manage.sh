#!/bin/bash

# =========================================
# 服务端口配置（可根据需要修改）
# =========================================
BACKEND_PORT=3000
FRONTEND_PORT=3001
MOCK_OAUTH_PORT=3456
NOTIFICATION_PORT=3457
JENKINS_MOCK_PORT=3458

# =========================================
# 颜色定义
# =========================================
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# =========================================
# 项目根目录
# =========================================
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# =========================================
# PID 文件路径
# =========================================
PID_DIR="$PROJECT_ROOT/.pids"
BACKEND_PID_FILE="$PID_DIR/backend.pid"
FRONTEND_PID_FILE="$PID_DIR/frontend.pid"
MOCK_OAUTH_PID_FILE="$PID_DIR/mock-oauth.pid"
NOTIFICATION_PID_FILE="$PID_DIR/notification.pid"
JENKINS_MOCK_PID_FILE="$PID_DIR/jenkins-mock.pid"

# 确保 PID 目录存在
mkdir -p "$PID_DIR"

# =========================================
# 日志函数
# =========================================
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# =========================================
# PID 文件操作函数
# =========================================
read_pid() {
    local pid_file=$1
    if [ -f "$pid_file" ]; then
        cat "$pid_file" 2>/dev/null | tr -d '[:space:]'
    fi
}

write_pid() {
    local pid_file=$1
    local pid=$2
    echo "$pid" > "$pid_file"
}

remove_pid_file() {
    local pid_file=$1
    if [ -f "$pid_file" ]; then
        rm -f "$pid_file"
    fi
}

process_exists() {
    local pid=$1
    if [ -n "$pid" ] && kill -0 "$pid" 2>/dev/null; then
        return 0
    fi
    return 1
}

# =========================================
# 进程清理函数
# =========================================
kill_by_name() {
    local pattern=$1
    local service_name=$2
    
    local pids=$(pgrep -f "$pattern" 2>/dev/null)
    if [ -n "$pids" ]; then
        log_info "发现 $service_name 进程: $pids"
        kill -9 $pids 2>/dev/null || true
        log_success "已杀掉所有 $service_name 进程"
    fi
}

kill_by_port() {
    local port=$1
    local service_name=$2
    
    local pid=$(lsof -ti :$port 2>/dev/null)
    if [ -n "$pid" ]; then
        log_info "发现进程 PID: $pid 占用端口 $port"
        kill -9 $pid 2>/dev/null || true
        log_success "已杀掉占用端口 $port 的进程"
    fi
}

kill_by_pid_file() {
    local pid_file=$1
    local service_name=$2
    
    local pid=$(read_pid "$pid_file")
    if [ -n "$pid" ] && process_exists "$pid"; then
        log_info "发现 $service_name 进程 PID: $pid (来自 PID 文件)"
        kill -9 "$pid" 2>/dev/null || true
        log_success "已杀掉 $service_name 进程 PID: $pid"
    fi
    remove_pid_file "$pid_file"
}

kill_service_process() {
    local port=$1
    local service_name=$2
    local pid_file=$3
    local name_pattern=$4
    
    log_info "停止 $service_name..."
    
    kill_by_pid_file "$pid_file" "$service_name"
    kill_by_port "$port" "$service_name"
    
    if [ -n "$name_pattern" ]; then
        kill_by_name "$name_pattern" "$service_name"
    fi
    
    sleep 1
    
    local remaining=$(lsof -ti :$port 2>/dev/null)
    if [ -z "$remaining" ]; then
        log_success "$service_name 已停止，端口 $port 已释放"
    else
        log_warning "$service_name 仍有残留进程，端口 $port 可能仍被占用"
    fi
}

# =========================================
# 停止所有服务
# =========================================
stop_services() {
    log_info "========================================="
    log_info "停止所有服务"
    log_info "========================================="
    echo ""
    
    kill_service_process "$BACKEND_PORT" "后端服务" "$BACKEND_PID_FILE" "nest start"
    echo ""
    
    kill_service_process "$FRONTEND_PORT" "前端服务" "$FRONTEND_PID_FILE" "vite"
    echo ""
    
    kill_service_process "$MOCK_OAUTH_PORT" "Mock OAuth" "$MOCK_OAUTH_PID_FILE" "mock-oauth-server"
    echo ""
    
    kill_service_process "$NOTIFICATION_PORT" "通知服务" "$NOTIFICATION_PID_FILE" "notification-server"
    echo ""
    
    kill_service_process "$JENKINS_MOCK_PORT" "Jenkins Mock" "$JENKINS_MOCK_PID_FILE" "mock-jenkins-server"
    echo ""
    
    local project_node_pids=$(ps aux | grep "node.*kernel_dev_for_fun" | grep -v grep | awk '{print $2}')
    if [ -n "$project_node_pids" ]; then
        log_warning "发现残留的项目 node 进程，强制清理..."
        kill -9 $project_node_pids 2>/dev/null || true
        log_success "已强制清理所有项目 node 进程"
    fi
    
    rm -rf "$PID_DIR"
    mkdir -p "$PID_DIR"
    
    echo ""
    log_success "所有服务已停止"
}

# =========================================
# 清理编译结果
# =========================================
clean_build() {
    log_info "清理编译结果..."
    
    if [ -d "$PROJECT_ROOT/backend/dist" ]; then
        rm -rf "$PROJECT_ROOT/backend/dist"
        log_success "后端编译结果已清理"
    fi
    
    if [ -d "$PROJECT_ROOT/frontend/dist" ]; then
        rm -rf "$PROJECT_ROOT/frontend/dist"
        log_success "前端编译结果已清理"
    fi
    
    if [ -d "$PROJECT_ROOT/frontend/node_modules/.vite" ]; then
        rm -rf "$PROJECT_ROOT/frontend/node_modules/.vite"
        log_success "前端Vite缓存已清理"
    fi
}

# =========================================
# 构建后端
# =========================================
build_backend() {
    log_info "prisma migrate..."
    cd "$PROJECT_ROOT/backend"
    if npx prisma migrate deploy 2>&1; then
        log_info "数据库迁移成功"
    else
        log_error "数据库迁移失败"
        exit 1
    fi
    
    log_info "生成 Prisma Client..."
    if npx prisma generate 2>&1; then
        log_info "Prisma Client 生成成功"
    else
        log_error "Prisma Client 生成失败"
        exit 1
    fi

    log_info "构建后端..."
    cd "$PROJECT_ROOT"
    
    if bash -c "cd backend && npm run build"; then
        log_success "后端构建成功"
    else
        log_error "后端构建失败"
        exit 1
    fi
}

# =========================================
# 构建前端
# =========================================
build_frontend() {
    log_info "构建前端..."
    cd "$PROJECT_ROOT"
    
    if bash -c "cd frontend && npm run build"; then
        log_success "前端构建成功"
    else
        log_error "前端构建失败"
        exit 1
    fi
}

# =========================================
# 启动服务函数
# =========================================
start_mock_oauth() {
    log_info "启动Mock OAuth服务器..."
    kill_service_process "$MOCK_OAUTH_PORT" "Mock OAuth" "$MOCK_OAUTH_PID_FILE" "mock-oauth-server"
    
    cd "$PROJECT_ROOT"
    bash -c "nohup node scripts/mock-oauth-server.js > mock-oauth.log 2>&1 &"
    sleep 1
    
    local pid=$(lsof -ti :$MOCK_OAUTH_PORT)
    if [ -n "$pid" ]; then
        write_pid "$MOCK_OAUTH_PID_FILE" "$pid"
    fi
    
    if curl -s http://localhost:$MOCK_OAUTH_PORT/authorize > /dev/null 2>&1; then
        log_success "Mock OAuth服务器启动成功 (端口: $MOCK_OAUTH_PORT)"
    else
        log_warning "Mock OAuth服务器启动中，请稍候..."
    fi
}

start_notification_server() {
    log_info "启动通知服务..."
    kill_service_process "$NOTIFICATION_PORT" "通知服务" "$NOTIFICATION_PID_FILE" "notification-server"
    
    cd "$PROJECT_ROOT"
    bash -c "nohup node scripts/notification-server.js > notification.log 2>&1 &"
    sleep 1
    
    local pid=$(lsof -ti :$NOTIFICATION_PORT)
    if [ -n "$pid" ]; then
        write_pid "$NOTIFICATION_PID_FILE" "$pid"
    fi
    
    if curl -s http://localhost:$NOTIFICATION_PORT/health > /dev/null 2>&1; then
        log_success "通知服务启动成功 (端口: $NOTIFICATION_PORT)"
    else
        log_warning "通知服务启动中，请稍候..."
    fi
}

start_jenkins_mock() {
    log_info "启动 Mock Jenkins 服务器..."
    kill_service_process "$JENKINS_MOCK_PORT" "Jenkins Mock" "$JENKINS_MOCK_PID_FILE" "mock-jenkins-server"
    
    cd "$PROJECT_ROOT"
    bash -c "nohup node scripts/mock-jenkins-server.js > jenkins-mock.log 2>&1 &"
    sleep 1
    
    local pid=$(lsof -ti :$JENKINS_MOCK_PORT)
    if [ -n "$pid" ]; then
        write_pid "$JENKINS_MOCK_PID_FILE" "$pid"
    fi
    
    if curl -s http://localhost:$JENKINS_MOCK_PORT/health > /dev/null 2>&1; then
        log_success "Mock Jenkins 服务器启动成功 (端口: $JENKINS_MOCK_PORT)"
    else
        log_warning "Mock Jenkins 服务器启动中，请稍候..."
    fi
}

start_backend() {
    local start_time=$(date +%s)
    log_info "启动后端服务..."

    kill_service_process "$BACKEND_PORT" "后端服务" "$BACKEND_PID_FILE" "nest start"

    cd "$PROJECT_ROOT"
    bash -c "cd $PROJECT_ROOT/backend && nohup npm run start:dev > $PROJECT_ROOT/backend/backend.log 2>&1 &"

    log_info "等待后端服务启动..."
    local max_attempts=30
    local attempt=0

    while [ $attempt -lt $max_attempts ]; do
        if curl -s http://localhost:$BACKEND_PORT/api > /dev/null 2>&1; then
            local pid=$(lsof -ti :$BACKEND_PORT)
            if [ -n "$pid" ]; then
                write_pid "$BACKEND_PID_FILE" "$pid"
            fi
            
            local end_time=$(date +%s)
            local duration=$((end_time - start_time))
            log_success "后端服务启动成功 (端口: $BACKEND_PORT)"
            log_info "后端服务启动耗时: ${duration} 秒"
            return 0
        fi
        attempt=$((attempt + 1))
        sleep 1
    done

    local end_time=$(date +%s)
    local duration=$((end_time - start_time))
    log_error "后端服务启动超时 (等待了 $((max_attempts)) 秒)"
    log_error "后端服务尝试启动耗时: ${duration} 秒"
    log_error "请查看日志: $PROJECT_ROOT/backend/backend.log"
    return 1
}

start_frontend() {
    local port=${1:-$FRONTEND_PORT}
    local start_time=$(date +%s)
    log_info "启动前端服务 (端口: $port)..."

    kill_service_process "$port" "前端服务" "$FRONTEND_PID_FILE" "vite"

    cd "$PROJECT_ROOT"
    bash -c "cd $PROJECT_ROOT/frontend && nohup npm run dev -- --port $port > $PROJECT_ROOT/frontend/frontend.log 2>&1 &"

    log_info "等待前端服务启动..."
    local max_attempts=30
    local attempt=0

    while [ $attempt -lt $max_attempts ]; do
        if curl -s http://localhost:$port > /dev/null 2>&1; then
            local pid=$(lsof -ti :$port)
            if [ -n "$pid" ]; then
                write_pid "$FRONTEND_PID_FILE" "$pid"
            fi
            
            local end_time=$(date +%s)
            local duration=$((end_time - start_time))
            log_success "前端服务启动成功 (端口: $port)"
            log_info "前端服务启动耗时: ${duration} 秒"
            return 0
        fi
        attempt=$((attempt + 1))
        sleep 1
    done

    local end_time=$(date +%s)
    local duration=$((end_time - start_time))
    log_error "前端服务启动超时 (等待了 $((max_attempts)) 秒)"
    log_error "前端服务尝试启动耗时: ${duration} 秒"
    log_error "请查看日志: $PROJECT_ROOT/frontend/frontend.log"
    return 1
}

# =========================================
# 显示服务状态
# =========================================
show_status() {
    echo ""
    log_info "服务状态:"
    echo "========================================="
    
    if curl -s http://localhost:$MOCK_OAUTH_PORT/authorize > /dev/null 2>&1; then
        echo -e "Mock OAuth:  ${GREEN}运行中${NC} (http://localhost:$MOCK_OAUTH_PORT)"
    else
        echo -e "Mock OAuth:  ${RED}未运行${NC}"
    fi
    
    if curl -s http://localhost:$NOTIFICATION_PORT/health > /dev/null 2>&1; then
        echo -e "通知服务:    ${GREEN}运行中${NC} (http://localhost:$NOTIFICATION_PORT)"
    else
        echo -e "通知服务:    ${RED}未运行${NC}"
    fi
    
    if curl -s http://localhost:$JENKINS_MOCK_PORT/health > /dev/null 2>&1; then
        echo -e "Jenkins Mock: ${GREEN}运行中${NC} (http://localhost:$JENKINS_MOCK_PORT)"
    else
        echo -e "Jenkins Mock: ${RED}未运行${NC}"
    fi
    
    if curl -s http://localhost:$BACKEND_PORT/api > /dev/null 2>&1; then
        echo -e "后端服务:   ${GREEN}运行中${NC} (http://localhost:$BACKEND_PORT)"
    else
        echo -e "后端服务:   ${RED}未运行${NC}"
    fi
    
    if curl -s http://localhost:$FRONTEND_PORT > /dev/null 2>&1; then
        echo -e "前端服务:   ${GREEN}运行中${NC} (http://localhost:$FRONTEND_PORT)"
    else
        echo -e "前端服务:   ${RED}未运行${NC}"
    fi
    
    echo "========================================="
    echo ""
    log_info "访问地址:"
    echo "  - 前端应用: http://localhost:$FRONTEND_PORT"
    echo "  - 后端API:  http://localhost:$BACKEND_PORT/api"
    echo "  - Mock OAuth: http://localhost:$MOCK_OAUTH_PORT"
    echo "  - 通知服务: http://localhost:$NOTIFICATION_PORT"
    echo "  - Jenkins Mock: http://localhost:$JENKINS_MOCK_PORT"
    echo ""
    log_info "日志文件:"
    echo "  - 后端日志: tail -f backend/backend.log"
    echo "  - 前端日志: tail -f frontend/frontend.log"
    echo "  - Mock OAuth日志: tail -f mock-oauth.log"
    echo "  - 通知服务日志: tail -f notification.log"
    echo "  - Jenkins Mock日志: tail -f jenkins-mock.log"
    echo ""
}

# =========================================
# 初始化环境
# =========================================
init_env() {
    log_info "========================================="
    log_info "初始化环境变量文件"
    log_info "========================================="
    cd $PROJECT_ROOT/backend/
    cp env.example .env
    cd $PROJECT_ROOT/frontend/
    cp env.example .env
}

# =========================================
# 重启服务函数
# =========================================
restart_frontend() {
    log_info "========================================="
    log_info "重启前端服务"
    log_info "========================================="
    echo ""

    kill_service_process "$FRONTEND_PORT" "前端服务" "$FRONTEND_PID_FILE" "vite"

    if [ -d "$PROJECT_ROOT/frontend/dist" ]; then
        rm -rf "$PROJECT_ROOT/frontend/dist"
        log_success "前端编译结果已清理"
    fi

    if [ -d "$PROJECT_ROOT/frontend/node_modules/.vite" ]; then
        rm -rf "$PROJECT_ROOT/frontend/node_modules/.vite"
        log_success "前端Vite缓存已清理"
    fi

    build_frontend
    echo ""

    start_frontend "$FRONTEND_PORT"
    echo ""

    show_status
}

restart_backend() {
    log_info "========================================="
    log_info "重启后端服务"
    log_info "========================================="
    echo ""

    kill_service_process "$BACKEND_PORT" "后端服务" "$BACKEND_PID_FILE" "nest start"

    if [ -d "$PROJECT_ROOT/backend/dist" ]; then
        rm -rf "$PROJECT_ROOT/backend/dist"
        log_success "后端编译结果已清理"
    fi

    build_backend
    echo ""

    start_backend
    echo ""

    show_status
}

start_all() {
    log_info "========================================="
    log_info "启动所有服务"
    log_info "========================================="
    echo ""

    start_mock_oauth
    echo ""
    start_notification_server
    echo ""
    start_jenkins_mock
    echo ""
    start_backend
    echo ""
    start_frontend "$FRONTEND_PORT"
    echo ""

    show_status
}

restart_all() {
    log_info "========================================="
    log_info "重启所有服务（包含清理和重新构建）"
    log_info "========================================="
    echo ""
    
    stop_services
    echo ""
    
    clean_build
    echo ""
    
    build_backend &
    build_frontend &

    wait
    
    start_mock_oauth &
    start_notification_server &
    start_jenkins_mock &
    start_backend &
    start_frontend "$FRONTEND_PORT" &

    wait
    show_status
}

# =========================================
# 查看日志
# =========================================
view_logs() {
    local service=$1
    
    case $service in
        backend)
            log_info "查看后端日志..."
            tail -f "$PROJECT_ROOT/backend/backend.log"
            ;;
        frontend)
            log_info "查看前端日志..."
            tail -f "$PROJECT_ROOT/frontend/frontend.log"
            ;;
        mock)
            log_info "查看Mock OAuth日志..."
            tail -f "$PROJECT_ROOT/mock-oauth.log"
            ;;
        notification)
            log_info "查看通知服务日志..."
            tail -f "$PROJECT_ROOT/notification.log"
            ;;
        jenkins)
            log_info "查看 Jenkins Mock 日志..."
            tail -f "$PROJECT_ROOT/jenkins-mock.log"
            ;;
        all)
            log_info "查看所有日志..."
            tail -f "$PROJECT_ROOT/backend/backend.log" "$PROJECT_ROOT/frontend/frontend.log" "$PROJECT_ROOT/mock-oauth.log" "$PROJECT_ROOT/notification.log" "$PROJECT_ROOT/jenkins-mock.log"
            ;;
        *)
            log_error "未知服务: $service"
            echo "用法: $0 logs [backend|frontend|mock|notification|jenkins|all]"
            exit 1
            ;;
    esac
}

# =========================================
# 主函数
# =========================================
main() {
    local command=$1
    local port=$2
    
    case $command in
        init)
            init_env
            ;;
        start)
            if [ -n "$port" ]; then
                FRONTEND_PORT=$port
            fi
            start_all
            ;;
        stop)
            stop_services
            show_status
            ;;
        restart)
            if [ -n "$port" ]; then
                FRONTEND_PORT=$port
            fi
            restart_all
            ;;
        front)
            if [ -n "$port" ]; then
                FRONTEND_PORT=$port
            fi
            restart_frontend
            ;;
        backend)
            restart_backend
            ;;
        status)
            show_status
            ;;
        logs)
            view_logs $2
            ;;
        build)
            clean_build
            build_backend
            build_frontend
            ;;
        clean)
            clean_build
            ;;
        mock)
            start_mock_oauth
            ;;
        notification)
            start_notification_server
            ;;
        jenkins)
            start_jenkins_mock
            ;;
        *)
            echo "用法: $0 {init|start|stop|restart|front|backend|status|logs|build|clean|mock|notification|jenkins} [port]"
            echo ""
            echo "命令说明:"
            echo "  init          - 初始化环境变量" 
            echo "  start         - 启动所有服务 (可选: 指定前端端口，默认$FRONTEND_PORT)"
            echo "  stop          - 停止所有服务"
            echo "  restart       - 重启所有服务（包含清理和重新构建）(可选: 指定前端端口，默认$FRONTEND_PORT)"
            echo "  front         - 重启前端服务（包含清理和重新构建）(可选: 指定端口，默认$FRONTEND_PORT)"
            echo "  backend       - 重启后端服务（包含清理和重新构建）"
            echo "  status        - 查看服务状态"
            echo "  logs          - 查看日志 (backend|frontend|mock|notification|jenkins|all)"
            echo "  build         - 清理并重新构建前后端"
            echo "  clean         - 清理编译结果"
            echo "  mock          - 重启 Mock OAuth 服务器"
            echo "  notification  - 重启通知服务"
            echo "  jenkins       - 重启 Mock Jenkins 服务器"
            echo ""
            echo "端口配置（在脚本开头修改）:"
            echo "  BACKEND_PORT       - 后端服务端口 (当前: $BACKEND_PORT)"
            echo "  FRONTEND_PORT      - 前端服务端口 (当前: $FRONTEND_PORT)"
            echo "  MOCK_OAUTH_PORT    - Mock OAuth 端口 (当前: $MOCK_OAUTH_PORT)"
            echo "  NOTIFICATION_PORT  - 通知服务端口 (当前: $NOTIFICATION_PORT)"
            echo "  JENKINS_MOCK_PORT  - Jenkins Mock 端口 (当前: $JENKINS_MOCK_PORT)"
            echo ""
            echo "示例:"
            echo "  $0 start                   # 启动所有服务，使用默认端口"
            echo "  $0 start 3002              # 启动所有服务，前端使用端口3002"
            exit 1
            ;;
    esac
}

main "$@"