#!/bin/bash

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 项目根目录
PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

# 日志函数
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

# 杀掉占用端口的进程
kill_port_process() {
    local port=$1
    local service_name=$2
    
    log_info "检查端口 $port 是否被占用..."
    
    # 使用多种方式确保进程被杀掉
    # 方法1: 使用fuser
    if bash -c "fuser -k $port/tcp 2>/dev/null"; then
        log_success "已杀掉占用端口 $port 的进程 (fuser)"
    fi
    
    # 方法2: 使用lsof
    local pid=$(bash -c "lsof -ti :$port 2>/dev/null" || true)
    if [ ! -z "$pid" ]; then
        log_info "发现进程 PID: $pid 占用端口 $port"
        bash -c "kill -9 $pid 2>/dev/null" || true
        log_success "已杀掉进程 PID: $pid (lsof)"
    fi
    
    # 方法3: 使用netstat查找进程
    local netstat_pid=$(bash -c "netstat -tulpn 2>/dev/null | grep :$port | awk '{print \$7}' | cut -d'/' -f1" || true)
    if [ ! -z "$netstat_pid" ] && [ "$netstat_pid" != "-" ]; then
        log_info "发现进程 PID: $netstat_pid 占用端口 $port (netstat)"
        bash -c "kill -9 $netstat_pid 2>/dev/null" || true
        log_success "已杀掉进程 PID: $netstat_pid (netstat)"
    fi
    
    # 等待端口释放
    sleep 2
    
    # 验证端口是否已释放
    local check_pid=$(bash -c "lsof -ti :$port 2>/dev/null" || true)
    if [ -z "$check_pid" ]; then
        log_success "端口 $port 已释放"
    else
        log_warning "端口 $port 仍被占用，尝试强制清理..."
        bash -c "kill -9 $check_pid 2>/dev/null" || true
        sleep 1
    fi
}

# 停止所有服务
stop_services() {
    log_info "停止所有服务..."
    
    # 杀掉后端进程
    kill_port_process 3000 "后端"
    
    # 杀掉前端进程
    kill_port_process 3001 "前端"
    
    # 杀掉Mock OAuth进程
    kill_port_process 3456 "Mock OAuth"
    
    # 杀掉通知服务进程
    kill_port_process 3457 "通知服务"
    
    # 杀掉 Mock Jenkins 进程
    kill_port_process 3458 "Jenkins Mock"
    
    log_success "所有服务已停止"
}

# 清理编译结果
clean_build() {
    log_info "清理编译结果..."
    
    # 清理后端
    if [ -d "$PROJECT_ROOT/backend/dist" ]; then
        rm -rf "$PROJECT_ROOT/backend/dist"
        log_success "后端编译结果已清理"
    fi
    
    # 清理前端
    if [ -d "$PROJECT_ROOT/frontend/dist" ]; then
        rm -rf "$PROJECT_ROOT/frontend/dist"
        log_success "前端编译结果已清理"
    fi
    
    # 清理前端缓存
    if [ -d "$PROJECT_ROOT/frontend/node_modules/.vite" ]; then
        rm -rf "$PROJECT_ROOT/frontend/node_modules/.vite"
        log_success "前端Vite缓存已清理"
    fi
}

# 构建后端
build_backend() {
    log_info "prisma migrate..."
    # 执行数据库迁移
    log_info "执行数据库迁移..."
    cd "$PROJECT_ROOT/backend"
    if npx prisma migrate deploy 2>&1;  then
        log_info "数据库迁移成功"
    else
        log_error "数据库迁移失败"
        exit 1
    fi
    
    # 生成 Prisma Client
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

# 构建前端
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

# 启动Mock OAuth服务器
start_mock_oauth() {
    log_info "启动Mock OAuth服务器..."
    
    # 确保端口未被占用
    kill_port_process 3456 "Mock OAuth"
    
    # 启动Mock OAuth
    cd "$PROJECT_ROOT"
    bash -c "nohup node scripts/mock-oauth-server.js > mock-oauth.log 2>&1 &"
    sleep 1
    
    # 验证启动
    if curl -s http://localhost:3456/authorize > /dev/null 2>&1; then
        log_success "Mock OAuth服务器启动成功 (端口: 3456)"
    else
        log_warning "Mock OAuth服务器启动中，请稍候..."
    fi
}

# 启动通知服务
start_notification_server() {
    log_info "启动通知服务..."
    
    # 确保端口未被占用
    kill_port_process 3457 "通知服务"
    
    # 启动通知服务
    cd "$PROJECT_ROOT"
    bash -c "nohup node scripts/notification-server.js > notification.log 2>&1 &"
    sleep 1
    
    # 验证启动
    if curl -s http://localhost:3457/health > /dev/null 2>&1; then
        log_success "通知服务启动成功 (端口: 3457)"
    else
        log_warning "通知服务启动中，请稍候..."
    fi
}

# 启动 Mock Jenkins 服务器
start_jenkins_mock() {
    log_info "启动 Mock Jenkins 服务器..."
    
    # 确保端口未被占用
    kill_port_process 3458 "Jenkins Mock"
    
    # 启动 Mock Jenkins
    cd "$PROJECT_ROOT"
    bash -c "nohup node scripts/mock-jenkins-server.js > jenkins-mock.log 2>&1 &"
    sleep 1
    
    # 验证启动
    if curl -s http://localhost:3458/health > /dev/null 2>&1; then
        log_success "Mock Jenkins 服务器启动成功 (端口: 3458)"
    else
        log_warning "Mock Jenkins 服务器启动中，请稍候..."
    fi
}

# 启动后端服务
start_backend() {
    local start_time=$(date +%s)
    log_info "启动后端服务..."

    # 确保端口未被占用
    kill_port_process 3000 "后端"

    # 启动后端
    cd "$PROJECT_ROOT"
    bash -c "cd $PROJECT_ROOT/backend && nohup npm run start:dev > $PROJECT_ROOT/backend/backend.log 2>&1 &"

    # 等待并验证启动
    log_info "等待后端服务启动..."
    local max_attempts=30
    local attempt=0

    while [ $attempt -lt $max_attempts ]; do
        if curl -s http://localhost:3000/api > /dev/null 2>&1; then
            local end_time=$(date +%s)
            local duration=$((end_time - start_time))
            log_success "后端服务启动成功 (端口: 3000)"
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

# 启动前端服务
start_frontend() {
    local port=${1:-3001}  # 默认端口为3001
    local start_time=$(date +%s)
    log_info "启动前端服务 (端口: $port)..."

    # 确保端口未被占用
    kill_port_process $port "前端"

    # 启动前端
    cd "$PROJECT_ROOT"
    bash -c "cd $PROJECT_ROOT/frontend && nohup npm run dev -- --port $port > $PROJECT_ROOT/frontend/frontend.log 2>&1 &"

    # 等待并验证启动
    log_info "等待前端服务启动..."
    local max_attempts=30
    local attempt=0

    while [ $attempt -lt $max_attempts ]; do
        if curl -s http://localhost:$port > /dev/null 2>&1; then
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

# 显示服务状态
show_status() {
    echo ""
    log_info "服务状态:"
    echo "========================================="
    
    # Mock OAuth
    if curl -s http://localhost:3456/authorize > /dev/null 2>&1; then
        echo -e "Mock OAuth:  ${GREEN}运行中${NC} (http://localhost:3456)"
    else
        echo -e "Mock OAuth:  ${RED}未运行${NC}"
    fi
    
    # 通知服务
    if curl -s http://localhost:3457/health > /dev/null 2>&1; then
        echo -e "通知服务:    ${GREEN}运行中${NC} (http://localhost:3457)"
    else
        echo -e "通知服务:    ${RED}未运行${NC}"
    fi
    
    # Mock Jenkins
    if curl -s http://localhost:3458/health > /dev/null 2>&1; then
        echo -e "Jenkins Mock: ${GREEN}运行中${NC} (http://localhost:3458)"
    else
        echo -e "Jenkins Mock: ${RED}未运行${NC}"
    fi
    
    # 后端
    if curl -s http://localhost:3000/api > /dev/null 2>&1; then
        echo -e "后端服务:   ${GREEN}运行中${NC} (http://localhost:3000)"
    else
        echo -e "后端服务:   ${RED}未运行${NC}"
    fi
    
    # 前端
    if curl -s http://localhost:3001 > /dev/null 2>&1; then
        echo -e "前端服务:   ${GREEN}运行中${NC} (http://localhost:3001)"
    else
        echo -e "前端服务:   ${RED}未运行${NC}"
    fi
    
    echo "========================================="
    echo ""
    log_info "访问地址:"
    echo "  - 前端应用: http://localhost:3001"
    echo "  - 后端API:  http://localhost:3000/api"
    echo "  - Mock OAuth: http://localhost:3456"
    echo "  - 通知服务: http://localhost:3457"
    echo "  - Jenkins Mock: http://localhost:3458"
    echo ""
    log_info "日志文件:"
    echo "  - 后端日志: tail -f backend.log"
    echo "  - 前端日志: tail -f frontend.log"
    echo "  - Mock OAuth日志: tail -f mock-oauth.log"
    echo "  - 通知服务日志: tail -f notification.log"
    echo "  - Jenkins Mock日志: tail -f jenkins-mock.log"
    echo ""
}

init_env() {
    log_info "========================================="
    log_info "初始化环境变量文件"
    log_info "========================================="
    cd $PROJECT_ROOT/backend/
    cp env.example .env
    cd $PROJECT_ROOT/frontend/
    cp env.example .env
}

# 重启前端服务
restart_frontend() {
    log_info "========================================="
    log_info "重启前端服务"
    log_info "========================================="
    echo ""

    # 停止前端服务
    kill_port_process 3001 "前端"

    # 清理前端编译结果
    if [ -d "$PROJECT_ROOT/frontend/dist" ]; then
        rm -rf "$PROJECT_ROOT/frontend/dist"
        log_success "前端编译结果已清理"
    fi

    # 清理前端缓存
    if [ -d "$PROJECT_ROOT/frontend/node_modules/.vite" ]; then
        rm -rf "$PROJECT_ROOT/frontend/node_modules/.vite"
        log_success "前端Vite缓存已清理"
    fi

    # 重新构建前端
    build_frontend
    echo ""

    # 启动前端服务
    start_frontend $port
    echo ""

    show_status $port
}

# 重启后端服务
restart_backend() {
    log_info "========================================="
    log_info "重启后端服务"
    log_info "========================================="
    echo ""

    # 停止后端服务
    kill_port_process 3000 "后端"

    # 清理后端编译结果
    if [ -d "$PROJECT_ROOT/backend/dist" ]; then
        rm -rf "$PROJECT_ROOT/backend/dist"
        log_success "后端编译结果已清理"
    fi

    # 重新构建后端
    build_backend
    echo ""

    # 启动后端服务
    start_backend
    echo ""

    show_status
}

# 启动所有服务
start_all() {
    log_info "========================================="
    log_info "启动所有服务"
    log_info "========================================="
    echo ""# 验证启动
    	if curl -s http://localhost:3001 > /dev/null 2>&1; then
	log_success "前端服务启动成功 (端口: 3001)"
    else
        log_warning "前端服务启动中，请稍候..."
    fi


    start_mock_oauth
    echo ""
    start_notification_server
    echo ""
    start_jenkins_mock
    echo ""
    start_backend
    echo ""
    start_frontend $frontend_port
    echo ""

    show_status $frontend_port
}

# 重启所有服务（包含清理和重新构建）
restart_all() {
    log_info "========================================="
    log_info "重启所有服务（包含清理和重新构建）"
    log_info "========================================="
    echo ""
    
    # 1. 停止所有服务（会自动杀掉占用端口的进程）
    stop_services
    echo ""
    
    # 2. 清理编译结果
    clean_build
    echo ""
    
    # 3. 重新构建
    build_backend &
    build_frontend &

    wait
    
    # 4. 启动所有服务（会自动杀掉占用端口的进程）
    start_mock_oauth &
    start_notification_server &
    start_jenkins_mock &
    start_backend &
    start_frontend $frontend_port &

    wait
    show_status $frontend_port
}

# 查看日志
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

# 主函数
main() {
    local command=$1
    local port=$2
    
    case $command in
        init)
            init_env
            ;;
        start)
            start_all $port
            ;;
        stop)
            stop_services
            show_status
            ;;
        restart)
            restart_all $port
            ;;
        front)
            restart_frontend $port
            ;;
        backend)
            restart_backend
            ;;
        status)
            show_status $port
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
            echo "  start         - 启动所有服务 (可选: 指定前端端口，默认3001)"
            echo "  stop          - 停止所有服务"
            echo "  restart       - 重启所有服务（包含清理和重新构建）(可选: 指定前端端口，默认3001)"
            echo "  front         - 重启前端服务（包含清理和重新构建）(可选: 指定端口，默认3001)"
            echo "  backend       - 重启后端服务（包含清理和重新构建）"
            echo "  status        - 查看服务状态 (可选: 指定前端端口，默认3001)"
            echo "  logs          - 查看日志 (backend|frontend|mock|notification|all)"
            echo "  build         - 清理并重新构建前后端"
            echo "  clean         - 清理编译结果"
            echo "  mock          - 重启 Mock OAuth 服务器"
            echo "  notification  - 重启通知服务"
            echo "  jenkins       - 重启 Mock Jenkins 服务器"
            echo ""
            echo "示例:"
            echo "  $0 start        # 启动所有服务，前端使用默认端口3001"
            echo "  $0 start 3002   # 启动所有服务，前端使用端口3002"
            echo "  $0 front 3003   # 重启前端服务，使用端口3003"
            exit 1
            ;;
    esac
}

main "$@"
