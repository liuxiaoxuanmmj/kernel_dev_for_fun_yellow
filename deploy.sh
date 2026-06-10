#!/bin/bash
# -*- coding: utf-8 -*-

# OS内核质量服务平台 - 一键部署脚本
# 功能：环境检查、依赖安装、数据库初始化、代码构建、服务启动、健康检查、测试验证

set -e  # 遇到错误立即退出

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$SCRIPT_DIR/backend"
FRONTEND_DIR="$SCRIPT_DIR/frontend"
TESTS_DIR="$SCRIPT_DIR/tests"
LOG_DIR="$SCRIPT_DIR/logs"
LOG_NAME=""
DEPLOY_LOG=""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 服务端口
BACKEND_PORT=3000
FRONTEND_PORT=8080
NGINX_PORT=80

# 部署状态
DEPLOY_SUCCESS=true
SKIP_NVM=false
SKIP_TESTS=false
BACKEND_ONLY=false
FRONTEND_ONLY=false
SKIP_POSTGRESQL=false
RESTART_ONLY=false
STOP_ONLY=false
STATUS_ONLY=false
CLEAN_ONLY=false
USE_NGINX=false
USE_UBUNTU_MIRROR=false

# 创建日志目录
mkdir -p "$LOG_DIR"


# 日志函数
log() {
    local message="$1"
    echo -e "$message" | tee -a "$DEPLOY_LOG"
}

print_header() {
    local title="$1"
    echo "" | tee -a "$DEPLOY_LOG"
    echo "=========================================" | tee -a "$DEPLOY_LOG"
    echo "  $title" | tee -a "$DEPLOY_LOG"
    echo "=========================================" | tee -a "$DEPLOY_LOG"
    echo "" | tee -a "$DEPLOY_LOG"
}

print_step() {
    local step="$1"
    local description="$2"
    log "${BLUE}[步骤 $step]${NC} $description"
}

print_success() {
    local message="$1"
    log "${GREEN}✓ $message${NC}"
}

print_error() {
    local message="$1"
    log "${RED}✗ $message${NC}"
    DEPLOY_SUCCESS=false
}

print_warning() {
    local message="$1"
    log "${YELLOW}⚠ $message${NC}"
}

# 解析命令行参数
parse_arguments() {
    while [[ $# -gt 0 ]]; do
        case $1 in
            --skip-nvm)
                SKIP_NVM=true
                shift
                ;;
            --skip-tests)
                SKIP_TESTS=true
                shift
                ;;
            --skip-postgresql)
                SKIP_POSTGRESQL=true
                shift
                ;;
            --backend-only)
                BACKEND_ONLY=true
                shift
                ;;
            --frontend-only)
                FRONTEND_ONLY=true
                shift
                ;;
            --restart)
                RESTART_ONLY=true
                shift
                ;;
            --stop)
                STOP_ONLY=true
                shift
                ;;
            --status)
                STATUS_ONLY=true
                shift
                ;;
            --clean)
                CLEAN_ONLY=true
                shift
                ;;
            --nginx)
                USE_NGINX=true
                shift
                ;;
            --ubuntu-mirror)
                USE_UBUNTU_MIRROR=true
                shift
                ;;
            --server-name)
                SERVER_NAME="$2"
                shift 2
                ;;
            --log-name)
                LOG_NAME="$2"
                shift 2
                ;;
            --help|-h)
                show_help
                exit 0
                ;;
            *)
                print_error "未知参数: $1"
                show_help
                exit 1
                ;;
        esac
    done
}

# 显示帮助信息
show_help() {
    echo "========================================="
    echo "  OS内核质量服务平台 - 部署脚本"
    echo "========================================="
    echo ""
    echo "用法: ./deploy.sh [选项]"
    echo ""
    echo "选项:"
    echo "  --skip-nvm          跳过 NVM 和 Node.js 安装"
    echo "  --skip-tests        跳过测试验证"
    echo "  --skip-postgresql   跳过PostgreSQL安装配置"
    echo "  --backend-only      仅部署后端服务"
    echo "  --frontend-only     仅部署前端服务"
    echo "  --restart           仅重启前后端服务（不重新构建）"
    echo "  --stop              停止所有服务"
    echo "  --status            查看服务运行状态"
    echo "  --clean             清理编译结果（dist、node_modules等）"
    echo "  --nginx             使用 Nginx 部署（生产环境推荐）"
    echo "  --server-name       指定服务器域名或IP地址（默认: localhost）"
    echo "  --log-name          指定日志文件名（默认: deploy-时间戳.log）"
    echo "  --ubuntu-mirror     配置 Ubuntu 清华源"
    echo "  --help, -h          显示帮助信息"
    echo ""
    echo "示例:"
    echo "  ./deploy.sh                    # 完整部署（开发模式）"
    echo "  ./deploy.sh --nginx                        # 完整部署（生产模式，使用 Nginx）"
    echo "  ./deploy.sh --nginx --server-name example.com  # 指定域名部署"
    echo "  ./deploy.sh --skip-nvm         # 跳过 NVM 安装"
    echo "  ./deploy.sh --skip-tests       # 跳过测试"
    echo "  ./deploy.sh --skip-postgresql  # 跳过PostgreSQL配置"
    echo "  ./deploy.sh --backend-only     # 仅部署后端"
    echo "  ./deploy.sh --restart          # 仅重启服务"
    echo "  ./deploy.sh --stop             # 停止服务"
    echo "  ./deploy.sh --status           # 查看状态"
    echo "  ./deploy.sh --clean            # 清理编译结果"
    echo "  ./deploy.sh --ubuntu-mirror    # 配置 Ubuntu 清华源"
    echo ""
}

# NVM 和 Node.js 安装函数
# 检测 shell 配置文件
detect_shell_profile() {
    if [ -n "$ZSH_VERSION" ]; then
        SHELL_PROFILE="$HOME/.zshrc"
    elif [ -n "$BASH_VERSION" ]; then
        if [ -f "$HOME/.bashrc" ]; then
            SHELL_PROFILE="$HOME/.bashrc"
        else
            SHELL_PROFILE="$HOME/.bash_profile"
        fi
    else
        SHELL_PROFILE="$HOME/.profile"
    fi
    log "检测到 Shell 配置文件: $SHELL_PROFILE"
}

# 检查 nvm 是否已安装
check_nvm_installed() {
    # 检查目录是否存在且非空
    if [ -d "$HOME/.nvm" ] && [ "$(ls -A $HOME/.nvm 2>/dev/null)" ]; then
        # 检查是否为 git 仓库
        if [ -d "$HOME/.nvm/.git" ]; then
            print_warning "nvm 已经安装在 $HOME/.nvm (git 仓库)"
            return 0
        else
            print_warning "$HOME/.nvm 目录存在但不是 git 仓库，将重新安装"
            return 1
        fi
    fi
    return 1
}

# 安装 nvm
install_nvm() {
    print_step "1" "开始安装 nvm..."
    
    # 使用 v0.39.7 版本
    NVM_VERSION="v0.39.7"
    
    # 使用 Gitee 镜像仓库
    NVM_GITEE_REPO="https://gitee.com/taohel/nvm.git"
    
    # 克隆 nvm 仓库到 ~/.nvm
    if [ -d "$HOME/.nvm" ]; then
        print_warning "$HOME/.nvm 目录已存在，删除后重新克隆..."
        rm -rf "$HOME/.nvm"
    fi
    
    log "从 Gitee 镜像克隆 nvm 仓库（完整仓库）..."
    git clone "$NVM_GITEE_REPO" "$HOME/.nvm"
    cd "$HOME/.nvm"
    git checkout "$NVM_VERSION"
    
    print_success "nvm 安装完成"
}

# 配置 nvm 环境变量
configure_nvm_env() {
    print_step "2" "配置 nvm 环境变量..."
    
    # 检查配置文件中是否已有 nvm 配置
    if grep -q 'export NVM_DIR="$HOME/.nvm"' "$SHELL_PROFILE" 2>/dev/null; then
        print_success "Shell 配置文件中已存在 nvm 配置"
    else
        log "向 Shell 配置文件添加 nvm 配置..."
        cat >> "$SHELL_PROFILE" << 'EOF'

# NVM configuration
export NVM_DIR="$HOME/.nvm"
[ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"  # This loads nvm
[ -s "$NVM_DIR/bash_completion" ] && \. "$NVM_DIR/bash_completion"  # This loads nvm bash_completion
EOF
        print_success "已添加 nvm 配置到 $SHELL_PROFILE"
    fi
}

# 加载 nvm
load_nvm() {
    export NVM_DIR="$HOME/.nvm"
    [ -s "$NVM_DIR/nvm.sh" ] && \. "$NVM_DIR/nvm.sh"
}

# 安装 Node.js
install_nodejs() {
    print_step "3" "安装 Node.js v22.22.0..."
    
    local NODE_VERSION="v22.22.0"
    
    # 安装指定版本
    nvm install "$NODE_VERSION"
    
    # 设置为默认版本
    nvm alias default "$NODE_VERSION"
    
    # 使用该版本
    nvm use "$NODE_VERSION"
    
    print_success "Node.js $NODE_VERSION 安装完成并设置为默认版本"
}

# 配置 npm 镜像源
configure_npm_registry() {
    print_step "4" "配置 npm 使用淘宝镜像源..."
    npm config set registry https://registry.npmmirror.com
    print_success "npm 镜像源已配置为: https://registry.npmmirror.com"
}

# 安装 NVM 和 Node.js
setup_nvm_nodejs() {
    print_header "NVM 和 Node.js 环境配置"
    
    log "NVM 版本: v0.39.7 (Gitee 镜像)"
    log "目标 Node.js 版本: v22.22.0"
    
    # 检测 shell 配置文件
    detect_shell_profile
    
    # 检查并安装 nvm
    if check_nvm_installed; then
        print_success "跳过 nvm 安装"
    else
        install_nvm
        configure_nvm_env
    fi
    
    # 加载 nvm
    load_nvm
    
    # 安装 Node.js
    install_nodejs
    
    # 配置 npm 镜像源
    configure_npm_registry
    
    # 验证安装
    print_step "5" "验证安装..."
    log "Node.js 版本: $(node -v)"
    log "npm 版本: $(npm -v)"
    log "nvm 版本: $(nvm --version)"
    
    print_success "NVM 和 Node.js 环境配置完成"
    print_warning "请运行 'source $SHELL_PROFILE' 或重新打开终端以使环境变量生效"
}

# 配置 Ubuntu 清华源
setup_ubuntu_mirror() {
    print_header "配置 Ubuntu 清华源"
    
    # 检测 Ubuntu 版本
    if [ -f /etc/os-release ]; then
        . /etc/os-release
        if [ "$ID" = "ubuntu" ]; then
            UBUNTU_VERSION=$VERSION_ID
            UBUNTU_CODENAME=$UBUNTU_CODENAME
            
            print_step "1" "检测到 Ubuntu $UBUNTU_VERSION ($UBUNTU_CODENAME)"
            
            # 清华源地址
            TSINGHUA_MIRROR="https://mirrors.tuna.tsinghua.edu.cn/ubuntu"
            
            # 检查是否已经配置为清华源
            if grep -q "mirrors.tuna.tsinghua.edu.cn" /etc/apt/sources.list 2>/dev/null; then
                print_success "已配置为清华源，跳过配置"
                return 0
            fi
            
            print_step "2" "备份原有源配置..."
            sudo cp /etc/apt/sources.list /etc/apt/sources.list.backup.$(date +%Y%m%d%H%M%S) 2>/dev/null || true
            print_success "已备份原有配置"
            
            print_step "3" "配置清华源..."
            
            # 根据Ubuntu版本生成源配置
            if [ "$UBUNTU_VERSION" = "24.04" ]; then
                # Ubuntu 24.04 (Noble)
                sudo tee /etc/apt/sources.list > /dev/null <<EOF
# 清华大学开源软件镜像站 - Ubuntu $UBUNTU_VERSION
deb $TSINGHUA_MIRROR $UBUNTU_CODENAME main restricted universe multiverse
deb $TSINGHUA_MIRROR $UBUNTU_CODENAME-updates main restricted universe multiverse
deb $TSINGHUA_MIRROR $UBUNTU_CODENAME-backports main restricted universe multiverse
deb $TSINGHUA_MIRROR $UBUNTU_CODENAME-security main restricted universe multiverse
EOF
            elif [ "$UBUNTU_VERSION" = "22.04" ]; then
                # Ubuntu 22.04 (Jammy)
                sudo tee /etc/apt/sources.list > /dev/null <<EOF
# 清华大学开源软件镜像站 - Ubuntu $UBUNTU_VERSION
deb $TSINGHUA_MIRROR $UBUNTU_CODENAME main restricted universe multiverse
deb $TSINGHUA_MIRROR $UBUNTU_CODENAME-updates main restricted universe multiverse
deb $TSINGHUA_MIRROR $UBUNTU_CODENAME-backports main restricted universe multiverse
deb $TSINGHUA_MIRROR $UBUNTU_CODENAME-security main restricted universe multiverse
EOF
            else
                # 其他版本使用通用配置
                sudo tee /etc/apt/sources.list > /dev/null <<EOF
# 清华大学开源软件镜像站 - Ubuntu $UBUNTU_VERSION
deb $TSINGHUA_MIRROR $UBUNTU_CODENAME main restricted universe multiverse
deb $TSINGHUA_MIRROR $UBUNTU_CODENAME-updates main restricted universe multiverse
deb $TSINGHUA_MIRROR $UBUNTU_CODENAME-backports main restricted universe multiverse
deb $TSINGHUA_MIRROR $UBUNTU_CODENAME-security main restricted universe multiverse
EOF
            fi
            
            print_success "清华源配置完成"
            
            # 更新软件包列表
            print_step "4" "更新软件包列表..."
            sudo apt update 2>&1 | tee -a "$DEPLOY_LOG"
            print_success "软件包列表已更新"
            
        else
            print_warning "非 Ubuntu 系统，跳过清华源配置"
        fi
    else
        print_warning "无法检测操作系统，跳过清华源配置"
    fi
}

# 环境检查
check_environment() {
    print_header "环境检查"
    
    # 检查 Node.js 版本
    print_step "1" "检查 Node.js 版本..."
    if command -v node &> /dev/null; then
        NODE_VERSION=$(node -v | cut -d'v' -f2 | cut -d'.' -f1)
        if [ "$NODE_VERSION" -ge 18 ]; then
            print_success "Node.js 版本: $(node -v)"
        else
            print_error "Node.js 版本过低，需要 >= 18.x"
            exit 1
        fi
    else
        print_error "未找到 Node.js，请先安装 Node.js"
        exit 1
    fi
    
    # 检查 npm 版本
    print_step "2" "检查 npm 版本..."
    if command -v npm &> /dev/null; then
        print_success "npm 版本: $(npm -v)"
    else
        print_error "未找到 npm"
        exit 1
    fi
    
    # 检查 PostgreSQL 数据库
    print_step "3" "检查 PostgreSQL 数据库..."
    if command -v psql &> /dev/null; then
        print_success "PostgreSQL 已安装: $(psql --version | head -1)"
    else
        print_warning "PostgreSQL 未安装，将在依赖安装后自动配置"
    fi
    
    # 初始化环境变量文件
    print_step "4" "初始化环境变量文件..."
    if [ ! -f "$BACKEND_DIR/.env" ]; then
        cp $BACKEND_DIR/env.example $BACKEND_DIR/.env
    fi
    if [ ! -f "$FRONTEND_DIR/.env" ]; then
        cp $FRONTEND_DIR/env.example $FRONTEND_DIR/.env
    fi
    print_success "环境变量初始化完成"
}

# 安装和配置 PostgreSQL
setup_postgresql() {
    print_header "PostgreSQL 安装和配置"
    
    DB_NAME="kernel_quality_db"
    DB_USER="postgres"
    DB_PASS="postgres"
    
    # 检测操作系统版本并设置 PostgreSQL 版本
    if [ -f /etc/os-release ]; then
        . /etc/os-release
        OS=$ID
        VERSION=$VERSION_ID
        log "检测到系统: $OS $VERSION"
        
        # 根据系统版本选择 PostgreSQL 版本
        if [ "$OS" = "ubuntu" ]; then
            if [ "$VERSION" = "22.04" ]; then
                PG_VERSION="14"
                log "Ubuntu 22.04 - 使用 PostgreSQL 14"
            elif [ "$VERSION" = "24.04" ]; then
                PG_VERSION="16"
                log "Ubuntu 24.04 - 使用 PostgreSQL 16"
            else
                # 默认使用 14 版本
                PG_VERSION="14"
                log "Ubuntu $VERSION - 默认使用 PostgreSQL 14"
            fi
        else
            # 其他系统默认使用 14 版本
            PG_VERSION="14"
            log "系统 $OS - 默认使用 PostgreSQL 14"
        fi
    else
        print_error "无法检测操作系统"
        exit 1
    fi
    
    # 检查 PostgreSQL 是否已安装
    print_step "1" "检查 PostgreSQL 是否已安装..."
    if command -v psql &> /dev/null; then
        print_success "PostgreSQL 已安装: $(psql --version | head -1)"
        PG_INSTALLED=true
    else
        print_warning "PostgreSQL 未安装，开始自动安装..."
        PG_INSTALLED=false
    fi
    
    # 未安装则自动安装
    if [ "$PG_INSTALLED" = false ]; then
        print_step "2" "自动安装 PostgreSQL $PG_VERSION..."
        
        if [ "$OS" = "ubuntu" ] || [ "$OS" = "debian" ]; then
            sudo apt install -y postgresql-${PG_VERSION} postgresql-client-${PG_VERSION} 2>&1 | tee -a "$DEPLOY_LOG"
        else
            print_error "不支持的操作系统: $OS"
            exit 1
        fi
        
        print_success "PostgreSQL 安装完成"
    fi
    
    # 确保服务运行
    print_step "3" "启动 PostgreSQL 服务..."
    SERVICE_NAME="postgresql@${PG_VERSION}-main"
    sudo systemctl start ${SERVICE_NAME} 2>/dev/null || sudo systemctl start postgresql 2>/dev/null || true
    sudo systemctl enable ${SERVICE_NAME} 2>/dev/null || sudo systemctl enable postgresql 2>/dev/null || true
    sleep 2
    print_success "PostgreSQL 服务已启动"
    
    # 查找配置文件
    print_step "4" "定位配置文件..."
    PG_HBA_PATH=$(sudo find /etc/postgresql -name "pg_hba.conf" 2>/dev/null | head -1)
    if [ -z "$PG_HBA_PATH" ]; then
        PG_HBA_PATH="/var/lib/pgsql/${PG_VERSION}/data/pg_hba.conf"
    fi
    log "配置文件: $PG_HBA_PATH"
    
    # 配置认证方式
    print_step "5" "配置认证方式..."
    if [ -f "$PG_HBA_PATH" ]; then
        # 备份
        sudo cp "$PG_HBA_PATH" "${PG_HBA_PATH}.backup.$(date +%Y%m%d%H%M%S)" 2>/dev/null || true
        
        # 重新写入完整的 pg_hba.conf
        sudo tee "$PG_HBA_PATH" > /dev/null <<'EOF'
# PostgreSQL Client Authentication Configuration File
# 本地系统用户连接使用 peer（免密）
local   all             postgres                                peer
local   all             all                                     peer

# IPv4 本地连接使用密码（md5）
host    all             all             127.0.0.1/32            md5
# IPv6 本地连接使用密码（md5）
host    all             all             ::1/128                 md5
EOF
        
        print_success "认证配置已更新（peer + md5 混合模式）"
    else
        print_warning "未找到 pg_hba.conf"
    fi
    
    # 重启服务应用配置
    print_step "6" "重启服务应用配置..."
    sudo systemctl restart ${SERVICE_NAME} 2>/dev/null || sudo systemctl restart postgresql 2>/dev/null || true
    sleep 2
    print_success "服务已重启"
    
    # 设置 postgres 用户密码
    print_step "7" "设置 postgres 用户密码..."
    sudo -u postgres psql -c "ALTER USER $DB_USER WITH PASSWORD '$DB_PASS';" 2>&1 | tee -a "$DEPLOY_LOG" && print_success "密码设置成功" || {
        print_warning "密码设置失败，尝试其他方式..."
        # 如果失败，尝试修改配置临时允许 trust
        sudo tee "$PG_HBA_PATH" > /dev/null <<'EOF'
local   all             postgres                                trust
host    all             all             127.0.0.1/32            trust
host    all             all             ::1/128                 trust
EOF
        sudo systemctl restart ${SERVICE_NAME} 2>/dev/null || sudo systemctl restart postgresql 2>/dev/null || true
        sleep 2
        sudo -u postgres psql -c "ALTER USER $DB_USER WITH PASSWORD '$DB_PASS';" 2>&1 | tee -a "$DEPLOY_LOG"
        
        # 恢复为安全的 peer + md5 模式
        sudo tee "$PG_HBA_PATH" > /dev/null <<'EOF'
local   all             postgres                                peer
local   all             all                                     peer
host    all             all             127.0.0.1/32            md5
host    all             all             ::1/128                 md5
EOF
        sudo systemctl restart ${SERVICE_NAME} 2>/dev/null || sudo systemctl restart postgresql 2>/dev/null || true
        sleep 2
        print_success "密码设置成功（通过临时 trust 模式）"
    }
    
    # 创建数据库
    print_step "8" "创建数据库 $DB_NAME..."
    DB_EXISTS=$(sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='$DB_NAME';" 2>/dev/null || echo "0")
    if [ "$DB_EXISTS" = "1" ]; then
        print_success "数据库 $DB_NAME 已存在"
    else
        sudo -u postgres createdb "$DB_NAME" 2>&1 | tee -a "$DEPLOY_LOG" && print_success "数据库创建成功" || {
            sudo -u postgres psql -c "CREATE DATABASE $DB_NAME;" 2>&1 | tee -a "$DEPLOY_LOG"
            print_success "数据库创建成功"
        }
    fi
    
    # 最终验证
    print_step "9" "验证 PostgreSQL 配置..."
    if sudo systemctl is-active --quiet ${SERVICE_NAME} 2>/dev/null || sudo systemctl is-active --quiet postgresql; then
        print_success "PostgreSQL 服务运行正常"
    else
        print_error "PostgreSQL 服务未运行"
        exit 1
    fi
    
    if sudo -u postgres psql -c "SELECT 1;" &> /dev/null; then
        print_success "系统用户可免密连接"
    else
        print_error "系统用户连接失败"
        exit 1
    fi
    
    print_success "PostgreSQL 安装和配置完成"
}

# 安装和配置 Redis
setup_redis() {
    print_header "Redis 安装和配置"
    
    # 检查 Redis 是否已安装
    print_step "1" "检查 Redis 是否已安装..."
    if command -v redis-server &> /dev/null; then
        print_success "Redis 已安装: $(redis-server --version | head -1)"
        REDIS_INSTALLED=true
    else
        print_warning "Redis 未安装，开始自动安装..."
        REDIS_INSTALLED=false
    fi
    
    # 未安装则自动安装
    if [ "$REDIS_INSTALLED" = false ]; then
        print_step "2" "自动安装 Redis..."
        
        if [ -f /etc/os-release ]; then
            . /etc/os-release
            OS=$ID
            
            if [ "$OS" = "ubuntu" ] || [ "$OS" = "debian" ]; then
                sudo apt install -y redis-server 2>&1 | tee -a "$DEPLOY_LOG"
            else
                print_error "不支持的操作系统: $OS"
                exit 1
            fi
        else
            print_error "无法检测操作系统"
            exit 1
        fi
        
        print_success "Redis 安装完成"
    fi
    
    # 检查 Redis 服务状态
    print_step "3" "检查 Redis 服务状态..."
    if sudo systemctl is-active --quiet redis-server; then
        print_success "Redis 服务已在运行"
    else
        print_warning "Redis 服务未运行，开始启动..."
        sudo systemctl start redis-server 2>&1 | tee -a "$DEPLOY_LOG" || true
        sudo systemctl enable redis-server 2>&1 | tee -a "$DEPLOY_LOG" || true
        sleep 2
        
        if sudo systemctl is-active --quiet redis-server; then
            print_success "Redis 服务已启动"
        else
            print_error "Redis 服务启动失败"
            exit 1
        fi
    fi
    
    # 验证 Redis 连接
    print_step "4" "验证 Redis 连接..."
    if command -v redis-cli &> /dev/null; then
        if redis-cli ping 2>&1 | grep -q "PONG"; then
            print_success "Redis 连接正常 (PING -> PONG)"
        else
            print_warning "Redis 连接验证失败，但服务已启动"
        fi
    else
        print_warning "未找到 redis-cli 命令"
    fi
    
    # 显示 Redis 配置信息
    print_step "5" "Redis 配置信息..."
    if [ -f /etc/redis/redis.conf ]; then
        REDIS_PORT=$(grep "^port " /etc/redis/redis.conf | awk '{print $2}' || echo "6379")
        REDIS_BIND=$(grep "^bind " /etc/redis/redis.conf | awk '{print $2}' || echo "127.0.0.1")
        log "配置文件: /etc/redis/redis.conf"
        log "监听端口: $REDIS_PORT"
        log "绑定地址: $REDIS_BIND"
    fi
    
    print_success "Redis 安装和配置完成"
}

# 安装 jq 工具
setup_jq() {
    print_header "jq 工具安装"
    
    # 检查 jq 是否已安装
    print_step "1" "检查 jq 是否已安装..."
    if command -v jq &> /dev/null; then
        print_success "jq 已安装: $(jq --version)"
        JQ_INSTALLED=true
    else
        print_warning "jq 未安装，开始自动安装..."
        JQ_INSTALLED=false
    fi
    
    # 未安装则自动安装
    if [ "$JQ_INSTALLED" = false ]; then
        print_step "2" "自动安装 jq..."
        
        if [ -f /etc/os-release ]; then
            . /etc/os-release
            OS=$ID
            
            if [ "$OS" = "ubuntu" ] || [ "$OS" = "debian" ]; then
                sudo apt install -y jq 2>&1 | tee -a "$DEPLOY_LOG"
            else
                print_error "不支持的操作系统: $OS"
                exit 1
            fi
        else
            print_error "无法检测操作系统"
            exit 1
        fi
        
        print_success "jq 安装完成"
    fi
    
    # 验证 jq 安装
    print_step "3" "验证 jq 安装..."
    if command -v jq &> /dev/null; then
        JQ_VERSION=$(jq --version)
        print_success "jq 版本: $JQ_VERSION"
        
        # 测试 jq 功能
        print_step "4" "测试 jq 功能..."
        TEST_JSON='{"test": "value"}'
        if echo "$TEST_JSON" | jq . > /dev/null 2>&1; then
            print_success "jq 功能正常"
        else
            print_error "jq 功能测试失败"
            exit 1
        fi
    else
        print_error "jq 安装验证失败"
        exit 1
    fi
    
    print_success "jq 工具安装完成"
}

# 安装依赖
install_dependencies() {
    print_header "安装依赖"
    
    # 安装 Chromium 浏览器（用于 Prisma ERD 生成）
    print_step "0" "安装 Chromium 浏览器..."
    if command -v chromium-browser &> /dev/null; then
        print_success "Chromium 已安装: $(chromium-browser --version 2>&1 | head -1)"
    else
        print_warning "Chromium 未安装，开始自动安装..."
        sudo apt install -y chromium-browser 2>&1 | tee -a "$DEPLOY_LOG"
        print_success "Chromium 安装完成"
    fi
    
    # 安装 Playwright Chromium 浏览器所需的系统依赖
    print_step "0.05" "安装 Playwright 系统依赖..."
    print_warning "安装 Playwright Chromium 所需的系统库..."
    sudo apt install -y libnspr4 libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 libdrm2 libxkbcommon0 libxcomposite1 libxdamage1 libxfixes3 libxrandr2 libgbm1 libasound2t64 libpango-1.0-0 libcairo2 2>&1 | tee -a "$DEPLOY_LOG"
    print_success "Playwright 系统依赖安装完成"
    
    # 设置 Puppeteer 环境变量，使用系统 Chromium
    export PUPPETEER_EXECUTABLE_PATH=$(which chromium-browser)
    print_success "Puppeteer 环境变量已设置: PUPPETEER_EXECUTABLE_PATH=$PUPPETEER_EXECUTABLE_PATH"
    
    # 将环境变量配置添加到 .bashrc（确保不重复添加）
    print_step "0.1" "配置 .bashrc 环境变量..."
    local BASHRC_FILE="$HOME/.bashrc"
    local CHROMIUM_PATH=$(which chromium-browser)
    local ENV_CONFIG="export PUPPETEER_EXECUTABLE_PATH=$CHROMIUM_PATH"
    
    if grep -q "PUPPETEER_EXECUTABLE_PATH" "$BASHRC_FILE" 2>/dev/null; then
        # 如果已存在配置，检查路径是否正确
        if grep -q "$ENV_CONFIG" "$BASHRC_FILE" 2>/dev/null; then
            print_success ".bashrc 中已存在正确的 Puppeteer 配置"
        else
            # 更新现有配置
            sed -i "s|export PUPPETEER_EXECUTABLE_PATH=.*|$ENV_CONFIG|g" "$BASHRC_FILE"
            print_success "已更新 .bashrc 中的 Puppeteer 配置"
        fi
    else
        # 添加新配置
        echo "" >> "$BASHRC_FILE"
        echo "# Puppeteer configuration - use system Chromium" >> "$BASHRC_FILE"
        echo "$ENV_CONFIG" >> "$BASHRC_FILE"
        print_success "已添加 Puppeteer 配置到 .bashrc"
    fi
    
    # 安装 Python openpyxl 库
    print_step "0.2" "安装 Python openpyxl 库..."
    if command -v python3 &> /dev/null; then
        if python3 -c "import openpyxl" 2>/dev/null; then
            print_success "openpyxl 库已安装"
        else
            print_warning "openpyxl 库未安装，开始安装..."
            # 检测操作系统并使用相应的包管理器安装
            if [ -f /etc/os-release ]; then
                . /etc/os-release
                OS=$ID
                
                if [ "$OS" = "ubuntu" ] || [ "$OS" = "debian" ]; then
                    # 使用 apt 安装系统包
                    sudo apt install -y python3-openpyxl 2>&1 | tee -a "$DEPLOY_LOG"
                else
                    print_error "不支持的操作系统: $OS"
                    exit 1
                fi
            else
                print_error "无法检测操作系统"
                exit 1
            fi
            
            if python3 -c "import openpyxl" 2>/dev/null; then
                print_success "openpyxl 库安装成功"
            else
                print_error "openpyxl 库安装失败"
                exit 1
            fi
        fi
    else
        print_warning "未找到 python3，跳过 openpyxl 库安装"
    fi
    
    # 在项目根目录安装依赖
    print_step "1" "安装项目依赖..."
    cd "$SCRIPT_DIR"
    
    if [ -f "package.json" ]; then
        # 设置环境变量跳过 Puppeteer 下载
        # export PUPPETEER_SKIP_DOWNLOAD=true
        # export PUPPETEER_SKIP_CHROMIUM_DOWNLOAD=true
        
        if npm install --legacy-peer-deps 2>&1 | tee -a "$DEPLOY_LOG"; then
            print_success "项目依赖安装成功"
        else
            print_error "项目依赖安装失败"
            exit 1
        fi
    else
        print_error "未找到项目 package.json"
        exit 1
    fi
    
    print_success "依赖安装完成"
}

# 数据库初始化
init_database() {
    if [ "$FRONTEND_ONLY" = true ]; then
        print_warning "跳过数据库初始化（--frontend-only 模式）"
        return
    fi
    
    print_header "数据库初始化"
    
    # 执行数据库迁移
    print_step "1" "执行数据库迁移..."
    cd "$BACKEND_DIR"
    if npx prisma migrate deploy 2>&1 | tee -a "$DEPLOY_LOG"; then
        print_success "数据库迁移成功"
    else
        print_error "数据库迁移失败"
        exit 1
    fi
    
    # 生成 Prisma Client
    print_step "2" "生成 Prisma Client..."
    if npx prisma generate 2>&1 | tee -a "$DEPLOY_LOG"; then
        print_success "Prisma Client 生成成功"
    else
        print_error "Prisma Client 生成失败"
        exit 1
    fi
    
    # 运行种子数据
    print_step "3" "运行种子数据..."
    if npx prisma db seed 2>&1 | tee -a "$DEPLOY_LOG"; then
        print_success "种子数据运行成功"
    else
        print_warning "种子数据运行失败（可能已存在数据）"
    fi
    
    print_success "数据库初始化完成"
}

# 构代码
build_code() {
    print_header "代码构建"
    
    if [ "$FRONTEND_ONLY" = true ]; then
        print_warning "跳过后端代码构建（--frontend-only 模式）"
    else
        # 构建后端代码
        print_step "1" "构建后端代码..."
        cd "$BACKEND_DIR"
        if npm run build 2>&1 | tee -a "$DEPLOY_LOG"; then
            print_success "后端代码构建成功"
        else
            print_error "后端代码构建失败"
            exit 1
        fi
    fi
    
    if [ "$BACKEND_ONLY" = true ]; then
        print_warning "跳过前端代码构建（--backend-only 模式）"
    else
        # 构建前端代码
        print_step "2" "构建前端代码..."
        cd "$FRONTEND_DIR"
        if npm run build 2>&1 | tee -a "$DEPLOY_LOG"; then
            print_success "前端代码构建成功"
        else
            print_error "前端代码构建失败"
            exit 1
        fi
    fi

    print_success "代码构建完成"
}

# 清理编译结果
clean_build() {
    print_header "清理编译结果"

    local cleaned=false

    # 清理后端编译结果
    if [ "$FRONTEND_ONLY" = false ]; then
        print_step "1" "清理后端编译结果..."
        cd "$BACKEND_DIR"

        # 清理 dist 目录
        if [ -d "dist" ]; then
            rm -rf dist
            print_success "已删除: $BACKEND_DIR/dist"
            cleaned=true
        else
            print_warning "后端 dist 目录不存在"
        fi

        # 清理 node_modules 目录
        if [ -d "node_modules" ]; then
            rm -rf node_modules
            print_success "已删除: $BACKEND_DIR/node_modules"
            cleaned=true
        else
            print_warning "后端 node_modules 目录不存在"
        fi

        # 清理 .prisma 缓存
        if [ -d "node_modules/.prisma" ]; then
            rm -rf node_modules/.prisma
            print_success "已删除: $BACKEND_DIR/node_modules/.prisma"
        fi

        # 清理日志文件
        if [ -f "$LOG_DIR/backend.log" ]; then
            rm -f "$LOG_DIR/backend.log"
            print_success "已删除: $LOG_DIR/backend.log"
        fi
    fi

    # 清理前端编译结果
    if [ "$BACKEND_ONLY" = false ]; then
        print_step "2" "清理前端编译结果..."
        cd "$FRONTEND_DIR"

        # 清理 dist 目录
        if [ -d "dist" ]; then
            rm -rf dist
            print_success "已删除: $FRONTEND_DIR/dist"
            cleaned=true
        else
            print_warning "前端 dist 目录不存在"
        fi

        # 清理 node_modules 目录
        if [ -d "node_modules" ]; then
            rm -rf node_modules
            print_success "已删除: $FRONTEND_DIR/node_modules"
            cleaned=true
        else
            print_warning "前端 node_modules 目录不存在"
        fi

        # 清理缓存目录
        if [ -d ".vite" ]; then
            rm -rf .vite
            print_success "已删除: $FRONTEND_DIR/.vite"
        fi

        # 清理日志文件
        if [ -f "$LOG_DIR/frontend.log" ]; then
            rm -f "$LOG_DIR/frontend.log"
            print_success "已删除: $LOG_DIR/frontend.log"
        fi
    fi

    # 清理 PID 文件
    print_step "3" "清理 PID 文件..."
    if [ -f "$SCRIPT_DIR/.backend.pid" ]; then
        rm -f "$SCRIPT_DIR/.backend.pid"
        print_success "已删除: $SCRIPT_DIR/.backend.pid"
    fi
    if [ -f "$SCRIPT_DIR/.frontend.pid" ]; then
        rm -f "$SCRIPT_DIR/.frontend.pid"
        print_success "已删除: $SCRIPT_DIR/.frontend.pid"
    fi

    # 显示磁盘空间释放情况
    print_step "4" "检查磁盘空间..."
    local available_space=$(df -h "$SCRIPT_DIR" | awk 'NR==2 {print $4}')
    log "当前可用磁盘空间: $available_space"

    if [ "$cleaned" = true ]; then
        print_success "编译结果清理完成"
        echo ""
        log "${GREEN}=========================================${NC}"
        log "${GREEN}  清理完成${NC}"
        log "${GREEN}=========================================${NC}"
        log "已清理的目录:"
        if [ "$FRONTEND_ONLY" = false ]; then
            log "  - 后端: dist, node_modules"
        fi
        if [ "$BACKEND_ONLY" = false ]; then
            log "  - 前端: dist, node_modules"
        fi
        log ""
        log "下一步: 执行 ./deploy.sh 重新构建项目"
        log "${GREEN}=========================================${NC}"
    else
        print_warning "没有需要清理的文件"
    fi
}

# 配置 Nginx
setup_nginx() {
    print_header "Nginx 配置"

    NGINX_CONF_DIR="$SCRIPT_DIR/nginx"
    NGINX_CONF_FILE="$NGINX_CONF_DIR/nginx.conf"

    # 检查 Nginx 是否安装
    print_step "1" "检查 Nginx 是否安装..."
    if ! command -v nginx &> /dev/null; then
        print_warning "Nginx 未安装，开始自动安装..."
        if [ -f /etc/os-release ]; then
            . /etc/os-release
            OS=$ID
            if [ "$OS" = "ubuntu" ] || [ "$OS" = "debian" ]; then
                sudo apt install -y nginx 2>&1 | tee -a "$DEPLOY_LOG"
            else
                print_error "不支持的操作系统: $OS，请手动安装 Nginx"
                exit 1
            fi
        fi
        print_success "Nginx 安装完成"
    else
        print_success "Nginx 已安装: $(nginx -v 2>&1)"
    fi

    # 检查配置文件是否存在
    print_step "2" "检查 Nginx 配置文件..."
    if [ ! -f "$NGINX_CONF_FILE" ]; then
        print_error "未找到 Nginx 配置文件: $NGINX_CONF_FILE"
        exit 1
    fi
    print_success "Nginx 配置文件存在"

    # 更新配置文件中的路径
    print_step "3" "更新 Nginx 配置..."
    local temp_conf="/tmp/kernel-quality-nginx.conf"

    # 替换配置文件中的路径和域名
    sed -e "s|{{PROJECT_ROOT}}|$SCRIPT_DIR|g" \
        -e "s|{{SERVER_NAME}}|$SERVER_NAME|g" \
        "$NGINX_CONF_FILE" > "$temp_conf"

    # 复制配置文件到 Nginx 配置目录
    print_step "4" "部署 Nginx 配置..."
    if [ -d /etc/nginx/sites-available ]; then
        # Debian/Ubuntu 风格
        sudo cp "$temp_conf" /etc/nginx/sites-available/kernel-quality
        sudo ln -sf /etc/nginx/sites-available/kernel-quality /etc/nginx/sites-enabled/kernel-quality
        # 移除默认站点
        sudo rm -f /etc/nginx/sites-enabled/default
    elif [ -d /etc/nginx/conf.d ]; then
        # CentOS/RHEL 风格
        sudo cp "$temp_conf" /etc/nginx/conf.d/kernel-quality.conf
        # 移除默认配置
        sudo rm -f /etc/nginx/conf.d/default.conf 2>/dev/null || true
    else
        # 直接使用主配置
        sudo cp "$temp_conf" /etc/nginx/nginx.conf
    fi

    rm -f "$temp_conf"
    print_success "Nginx 配置已部署"

    # 测试 Nginx 配置
    print_step "5" "测试 Nginx 配置..."
    if sudo nginx -t 2>&1 | tee -a "$DEPLOY_LOG"; then
        print_success "Nginx 配置测试通过"
    else
        print_error "Nginx 配置测试失败"
        exit 1
    fi

    # 启动/重启 Nginx
    print_step "6" "启动 Nginx 服务..."
    if sudo systemctl is-active --quiet nginx; then
        sudo systemctl reload nginx 2>&1 | tee -a "$DEPLOY_LOG"
        print_success "Nginx 配置已重载"
    else
        sudo systemctl start nginx 2>&1 | tee -a "$DEPLOY_LOG"
        sudo systemctl enable nginx 2>&1 | tee -a "$DEPLOY_LOG"
        print_success "Nginx 服务已启动"
    fi

    print_success "Nginx 配置完成"
}

# 停止服务
stop_services() {
    print_header "停止服务"

    local backend_stopped=false
    local frontend_stopped=false

    # 停止后端服务
    if [ -f "$SCRIPT_DIR/.backend.pid" ]; then
        local backend_pid=$(cat "$SCRIPT_DIR/.backend.pid")
        if kill -0 "$backend_pid" 2>/dev/null; then
            print_step "1" "停止后端服务（PID: $backend_pid）..."
            kill "$backend_pid" 2>/dev/null || true
            # 等待进程结束
            local count=0
            while kill -0 "$backend_pid" 2>/dev/null && [ $count -lt 10 ]; do
                sleep 1
                count=$((count + 1))
            done
            if kill -0 "$backend_pid" 2>/dev/null; then
                kill -9 "$backend_pid" 2>/dev/null || true
            fi
            print_success "后端服务已停止"
            backend_stopped=true
        else
            print_warning "后端服务进程不存在（PID: $backend_pid）"
        fi
        rm -f "$SCRIPT_DIR/.backend.pid"
    else
        print_warning "未找到后端服务 PID 文件"
    fi

    # 额外检查端口占用并清理
    if lsof -i :$BACKEND_PORT > /dev/null 2>&1; then
        print_step "2" "清理后端端口占用（端口 $BACKEND_PORT）..."
        local port_pids=$(lsof -t -i :$BACKEND_PORT 2>/dev/null)
        for pid in $port_pids; do
            kill -9 "$pid" 2>/dev/null || true
        done
        print_success "后端端口已清理"
    fi

    # 停止前端服务
    if [ -f "$SCRIPT_DIR/.frontend.pid" ]; then
        local frontend_pid=$(cat "$SCRIPT_DIR/.frontend.pid")
        if kill -0 "$frontend_pid" 2>/dev/null; then
            print_step "3" "停止前端服务（PID: $frontend_pid）..."
            kill "$frontend_pid" 2>/dev/null || true
            # 等待进程结束
            local count=0
            while kill -0 "$frontend_pid" 2>/dev/null && [ $count -lt 10 ]; do
                sleep 1
                count=$((count + 1))
            done
            if kill -0 "$frontend_pid" 2>/dev/null; then
                kill -9 "$frontend_pid" 2>/dev/null || true
            fi
            print_success "前端服务已停止"
            frontend_stopped=true
        else
            print_warning "前端服务进程不存在（PID: $frontend_pid）"
        fi
        rm -f "$SCRIPT_DIR/.frontend.pid"
    else
        print_warning "未找到前端服务 PID 文件"
    fi

    # 额外检查端口占用并清理
    if lsof -i :$FRONTEND_PORT > /dev/null 2>&1; then
        print_step "4" "清理前端端口占用（端口 $FRONTEND_PORT）..."
        local port_pids=$(lsof -t -i :$FRONTEND_PORT 2>/dev/null)
        for pid in $port_pids; do
            kill -9 "$pid" 2>/dev/null || true
        done
        print_success "前端端口已清理"
    fi

    if [ "$backend_stopped" = true ] || [ "$frontend_stopped" = true ]; then
        print_success "服务停止完成"
    else
        print_warning "没有运行中的服务需要停止"
    fi
}

# 查看服务状态
check_status() {
    print_header "服务状态"

    # 检查后端服务
    print_step "1" "检查后端服务状态..."
    if [ -f "$SCRIPT_DIR/.backend.pid" ]; then
        local backend_pid=$(cat "$SCRIPT_DIR/.backend.pid")
        if kill -0 "$backend_pid" 2>/dev/null; then
            log "${GREEN}✓ 后端服务运行中${NC} (PID: $backend_pid, 端口: $BACKEND_PORT)"

            # 检查健康状态
            if curl -s "http://localhost:$BACKEND_PORT/api" > /dev/null 2>&1; then
                log "  ${GREEN}→ 健康检查: 正常${NC}"
            else
                log "  ${YELLOW}→ 健康检查: 无响应${NC}"
            fi
        else
            log "${RED}✗ 后端服务已停止${NC} (PID 文件存在但进程不存在)"
        fi
    else
        log "${YELLOW}○ 后端服务未运行${NC} (无 PID 文件)"
    fi

    # 检查前端服务
    print_step "2" "检查前端服务状态..."
    if [ -f "$SCRIPT_DIR/.frontend.pid" ]; then
        local frontend_pid=$(cat "$SCRIPT_DIR/.frontend.pid")
        if kill -0 "$frontend_pid" 2>/dev/null; then
            log "${GREEN}✓ 前端服务运行中${NC} (PID: $frontend_pid, 端口: $FRONTEND_PORT)"

            # 检查健康状态
            if curl -s -f "http://localhost:$FRONTEND_PORT" > /dev/null 2>&1; then
                log "  ${GREEN}→ 健康检查: 正常${NC}"
            else
                log "  ${YELLOW}→ 健康检查: 无响应${NC}"
            fi
        else
            log "${RED}✗ 前端服务已停止${NC} (PID 文件存在但进程不存在)"
        fi
    else
        log "${YELLOW}○ 前端服务未运行${NC} (无 PID 文件)"
    fi

    # 检查端口占用
    print_step "3" "检查端口占用..."
    if lsof -i :$BACKEND_PORT > /dev/null 2>&1; then
        log "${BLUE}→ 端口 $BACKEND_PORT 被占用${NC}"
    else
        log "  端口 $BACKEND_PORT 空闲"
    fi

    if lsof -i :$FRONTEND_PORT > /dev/null 2>&1; then
        log "${BLUE}→ 端口 $FRONTEND_PORT 被占用${NC}"
    else
        log "  端口 $FRONTEND_PORT 空闲"
    fi

    print_success "状态检查完成"
}

# 重启服务（不重新构建）
restart_services() {
    print_header "重启服务"

    log "${BLUE}仅重启服务，不重新构建代码...${NC}"

    # 停止服务
    stop_services

    sleep 2

    # 启动后端服务
    if [ "$FRONTEND_ONLY" = false ]; then
        print_step "1" "启动后端服务（端口 $BACKEND_PORT）..."
        cd "$BACKEND_DIR"

        # 检查是否已构建
        if [ ! -d "dist" ]; then
            print_error "后端未构建，请先执行完整部署: ./deploy.sh --backend-only"
            exit 1
        fi

        nohup npm run start:prod > "$LOG_DIR/backend.log" 2>&1 &
        BACKEND_PID=$!
        echo "$BACKEND_PID" > "$SCRIPT_DIR/.backend.pid"
        print_success "后端服务已启动（PID: $BACKEND_PID）"

        # 等待后端服务就绪
        print_step "2" "等待后端服务就绪..."
        local max_attempts=30
        local attempt=0
        while [ $attempt -lt $max_attempts ]; do
            if curl -s "http://localhost:$BACKEND_PORT/api" > /dev/null 2>&1; then
                print_success "后端服务已就绪"
                break
            fi
            attempt=$((attempt + 1))
            sleep 2
        done

        if [ $attempt -eq $max_attempts ]; then
            print_error "后端服务启动超时"
            cat "$LOG_DIR/backend.log" | tail -50
            exit 1
        fi
    fi

    # 启动前端服务
    if [ "$BACKEND_ONLY" = false ]; then
        print_step "3" "启动前端服务（端口 $FRONTEND_PORT）..."
        cd "$FRONTEND_DIR"

        # 检查是否已构建
        if [ ! -d "dist" ]; then
            print_error "前端未构建，请先执行完整部署: ./deploy.sh --frontend-only"
            exit 1
        fi

        nohup npm run preview -- --host --port $FRONTEND_PORT > "$LOG_DIR/frontend.log" 2>&1 &
        FRONTEND_PID=$!
        echo "$FRONTEND_PID" > "$SCRIPT_DIR/.frontend.pid"
        print_success "前端服务已启动（PID: $FRONTEND_PID）"

        # 等待前端服务就绪
        print_step "4" "等待前端服务就绪..."
        local max_attempts=30
        local attempt=0
        while [ $attempt -lt $max_attempts ]; do
            if curl -s "http://localhost:$FRONTEND_PORT" > /dev/null 2>&1; then
                print_success "前端服务已就绪"
                break
            fi
            attempt=$((attempt + 1))
            sleep 2
        done

        if [ $attempt -eq $max_attempts ]; then
            print_error "前端服务启动超时"
            cat "$LOG_DIR/frontend.log" | tail -50
            exit 1
        fi
    fi

    print_success "服务重启完成"

    # 显示访问信息
    echo ""
    log "${GREEN}=========================================${NC}"
    log "${GREEN}  服务已成功重启${NC}"
    log "${GREEN}=========================================${NC}"
    if [ "$FRONTEND_ONLY" = false ]; then
        log "后端服务: http://localhost:$BACKEND_PORT"
    fi
    if [ "$BACKEND_ONLY" = false ]; then
        log "前端服务: http://localhost:$FRONTEND_PORT"
    fi
    log "${GREEN}=========================================${NC}"
}

# 启动服务
start_services() {
    print_header "启动服务"
    
    # 停止现有服务
    print_step "1" "停止现有服务..."
    cd "$SCRIPT_DIR"
    if [ -f "manage.sh" ]; then
        bash manage.sh stop 2>&1 | tee -a "$DEPLOY_LOG" || true
        print_success "现有服务已停止"
    else
        print_warning "未找到 manage.sh，跳过停止服务"
    fi
    
    sleep 3
    
    if [ "$FRONTEND_ONLY" = true ]; then
        print_warning "跳过后端服务启动（--frontend-only 模式）"
    else
        # 启动后端服务
        print_step "2" "启动后端服务（端口 $BACKEND_PORT）..."
        cd "$BACKEND_DIR"
        nohup npm run start:prod > "$LOG_DIR/backend.log" 2>&1 &
        BACKEND_PID=$!
        echo "$BACKEND_PID" > "$SCRIPT_DIR/.backend.pid"
        print_success "后端服务已启动（PID: $BACKEND_PID）"
        
        # 等待后端服务就绪
        print_step "3" "等待后端服务就绪..."
        local max_attempts=30
        local attempt=0
        while [ $attempt -lt $max_attempts ]; do
            if curl -s "http://localhost:$BACKEND_PORT/api" > /dev/null 2>&1; then
                print_success "后端服务已就绪"
                break
            fi
            attempt=$((attempt + 1))
            sleep 1
        done
        
        if [ $attempt -eq $max_attempts ]; then
            print_error "后端服务启动超时"
            cat "$LOG_DIR/backend.log" | tail -50
            exit 1
        fi
    fi
    
    if [ "$BACKEND_ONLY" = true ]; then
        print_warning "跳过前端服务启动（--backend-only 模式）"
    else
        # 启动前端服务
        print_step "4" "启动前端服务（端口 $FRONTEND_PORT）..."
        cd "$FRONTEND_DIR"
        nohup npm run preview -- --host --port $FRONTEND_PORT > "$LOG_DIR/frontend.log" 2>&1 &
        FRONTEND_PID=$!
        echo "$FRONTEND_PID" > "$SCRIPT_DIR/.frontend.pid"
        print_success "前端服务已启动（PID: $FRONTEND_PID）"
        
        # 等待前端服务就绪
        print_step "5" "等待前端服务就绪..."
        local max_attempts=30
        local attempt=0
        while [ $attempt -lt $max_attempts ]; do
            if curl -s "http://localhost:$FRONTEND_PORT" > /dev/null 2>&1; then
                print_success "前端服务已就绪"
                break
            fi
            attempt=$((attempt + 1))
            sleep 1
        done
        
        if [ $attempt -eq $max_attempts ]; then
            print_error "前端服务启动超时"
            cat "$LOG_DIR/frontend.log" | tail -50
            exit 1
        fi
    fi
    
    print_success "服务启动完成"
}

# 健康检查
health_check() {
    print_header "健康检查"
    
    if [ "$FRONTEND_ONLY" = true ]; then
        print_warning "跳过后端健康检查（--frontend-only 模式）"
    else
        # 检查后端服务
        print_step "1" "检查后端服务健康状态..."
        if curl -s "http://localhost:$BACKEND_PORT/api" > /dev/null 2>&1; then
            print_success "后端服务健康（http://localhost:$BACKEND_PORT）"
        else
            print_error "后端服务健康检查失败"
            DEPLOY_SUCCESS=false
        fi
    fi
    
    if [ "$BACKEND_ONLY" = true ]; then
        print_warning "跳过前端健康检查（--backend-only 模式）"
    else
        # 检查前端服务
        print_step "2" "检查前端服务健康状态..."
        if curl -s -f "http://localhost:$FRONTEND_PORT" > /dev/null 2>&1; then
            print_success "前端服务健康（http://localhost:$FRONTEND_PORT）"
        else
            print_error "前端服务健康检查失败"
            DEPLOY_SUCCESS=false
        fi
    fi
    
    print_success "健康检查完成"
}

# 测试验证
run_tests() {
    if [ "$SKIP_TESTS" = true ]; then
        print_warning "跳过测试验证（--skip-tests）"
        return
    fi
    
    print_header "测试验证"
    
    print_step "1" "执行全量测试用例..."
    cd "$SCRIPT_DIR"
    if [ -f "$TESTS_DIR/run-all-tests.sh" ]; then
        if bash "$TESTS_DIR/run-all-tests.sh" 2>&1 | tee -a "$DEPLOY_LOG"; then
            print_success "所有测试用例通过"
        else
            print_error "部分测试用例失败"
            DEPLOY_SUCCESS=false
        fi
    else
        print_warning "未找到测试脚本: $TESTS_DIR/run-all-tests.sh"
    fi
    
    print_success "测试验证完成"
}

# 生成部署报告
generate_report() {
    print_header "部署报告"
    
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    local status="成功"
    if [ "$DEPLOY_SUCCESS" = false ]; then
        status="失败"
    fi
    
    echo "" | tee -a "$DEPLOY_LOG"
    echo "=========================================" | tee -a "$DEPLOY_LOG"
    echo "  部署摘要" | tee -a "$DEPLOY_LOG"
    echo "=========================================" | tee -a "$DEPLOY_LOG"
    echo "部署时间: $timestamp" | tee -a "$DEPLOY_LOG"
    echo "部署状态: $status" | tee -a "$DEPLOY_LOG"
    echo "" | tee -a "$DEPLOY_LOG"
    
    if [ "$FRONTEND_ONLY" = false ]; then
        echo "后端服务: http://localhost:$BACKEND_PORT" | tee -a "$DEPLOY_LOG"
        echo "后端日志: $LOG_DIR/backend.log" | tee -a "$DEPLOY_LOG"
    fi
    
    if [ "$BACKEND_ONLY" = false ]; then
        echo "前端服务: http://localhost:$FRONTEND_PORT" | tee -a "$DEPLOY_LOG"
        echo "前端日志: $LOG_DIR/frontend.log" | tee -a "$DEPLOY_LOG"
    fi
    
    echo "" | tee -a "$DEPLOY_LOG"
    echo "部署日志: $DEPLOY_LOG" | tee -a "$DEPLOY_LOG"
    echo "=========================================" | tee -a "$DEPLOY_LOG"
    
    if [ "$DEPLOY_SUCCESS" = true ]; then
        print_success "部署成功！"
        echo "" | tee -a "$DEPLOY_LOG"
        echo "下一步操作:" | tee -a "$DEPLOY_LOG"
        if [ "$FRONTEND_ONLY" = false ]; then
            echo "  - 访问后端服务: http://localhost:$BACKEND_PORT" | tee -a "$DEPLOY_LOG"
        fi
        if [ "$BACKEND_ONLY" = false ]; then
            echo "  - 访问前端服务: http://localhost:$FRONTEND_PORT" | tee -a "$DEPLOY_LOG"
        fi
        echo "  - 查看部署日志: $DEPLOY_LOG" | tee -a "$DEPLOY_LOG"
        echo "  - 停止服务: bash manage.sh stop" | tee -a "$DEPLOY_LOG"
    else
        print_error "部署失败！"
        echo "" | tee -a "$DEPLOY_LOG"
        echo "故障排除:" | tee -a "$DEPLOY_LOG"
        echo "  - 查看部署日志: $DEPLOY_LOG" | tee -a "$DEPLOY_LOG"
        if [ "$FRONTEND_ONLY" = false ]; then
            echo "  - 查看后端日志: $LOG_DIR/backend.log" | tee -a "$DEPLOY_LOG"
        fi
        if [ "$BACKEND_ONLY" = false ]; then
            echo "  - 查看前端日志: $LOG_DIR/frontend.log" | tee -a "$DEPLOY_LOG"
        fi
    fi
    echo "" | tee -a "$DEPLOY_LOG"
}

# 清理函数
cleanup() {
    if [ "$DEPLOY_SUCCESS" = false ]; then
        print_warning "部署失败，清理进程..."
        if [ -f "$SCRIPT_DIR/.backend.pid" ]; then
            kill $(cat "$SCRIPT_DIR/.backend.pid") 2>/dev/null || true
        fi
        if [ -f "$SCRIPT_DIR/.frontend.pid" ]; then
            kill $(cat "$SCRIPT_DIR/.frontend.pid") 2>/dev/null || true
        fi
    fi
}

# 注册清理函数
trap cleanup EXIT

# 主函数
main() {
    # 解析参数
    parse_arguments "$@"
    
    # 设置部署日志文件名
    if [ -n "$LOG_NAME" ]; then
        DEPLOY_LOG="$LOG_DIR/$LOG_NAME"
    else
        DEPLOY_LOG="$LOG_DIR/deploy-$(date '+%Y%m%d-%H%M%S').log"
    fi
    
    print_header "OS内核质量服务平台 - 一键部署"

    log "部署开始时间: $(date '+%Y-%m-%d %H:%M:%S')"

    # 处理特殊操作模式
    if [ "$STATUS_ONLY" = true ]; then
        check_status
        exit 0
    fi

    if [ "$STOP_ONLY" = true ]; then
        stop_services
        log "停止服务完成时间: $(date '+%Y-%m-%d %H:%M:%S')"
        exit 0
    fi

    if [ "$CLEAN_ONLY" = true ]; then
        # 先停止服务再清理
        stop_services
        echo ""
        clean_build
        log "清理完成时间: $(date '+%Y-%m-%d %H:%M:%S')"
        exit 0
    fi

    if [ "$RESTART_ONLY" = true ]; then
        restart_services
        log "重启服务完成时间: $(date '+%Y-%m-%d %H:%M:%S')"
        exit 0
    fi

    # 执行部署步骤
    # 第一步：配置 Ubuntu 清华源（可选）
    if [ "$USE_UBUNTU_MIRROR" = true ]; then
        setup_ubuntu_mirror
    else
        print_warning "跳过 Ubuntu 清华源配置（未指定 --ubuntu-mirror）"
    fi
    
    # 第二步：安装 NVM 和 Node.js
    if [ "$SKIP_NVM" = false ]; then
        setup_nvm_nodejs
    else
        print_warning "跳过 NVM 和 Node.js 安装（--skip-nvm）"
    fi
    
    check_environment
    if [ "$SKIP_POSTGRESQL" = false ]; then
        setup_postgresql
    else
        print_warning "跳过PostgreSQL安装配置（--skip-postgresql）"
    fi
    
    # 配置 Redis
    setup_redis
    
    # 安装 jq 工具
    setup_jq
    
    install_dependencies
    init_database
    build_code

      # 根据部署模式选择启动方式
      if [ "$USE_NGINX" = true ]; then
          # Nginx 模式：只启动后端，前端由 Nginx 提供静态文件服务
          print_warning "Nginx 模式：前端将由 Nginx 提供静态文件服务"

          # 启动后端服务
          if [ "$FRONTEND_ONLY" = false ]; then
              print_step "Nginx" "启动后端服务..."
              cd "$BACKEND_DIR"
              nohup npm run start:prod > "$LOG_DIR/backend.log" 2>&1 &
              BACKEND_PID=$!
              echo "$BACKEND_PID" > "$SCRIPT_DIR/.backend.pid"
              print_success "后端服务已启动（PID: $BACKEND_PID）"

              # 等待后端服务就绪
              print_step "Nginx" "等待后端服务就绪..."
              local max_attempts=30
              local attempt=0
              while [ $attempt -lt $max_attempts ]; do
                  if curl -s "http://localhost:$BACKEND_PORT/api" > /dev/null 2>&1; then
                      print_success "后端服务已就绪"
                      break
                  fi
                  attempt=$((attempt + 1))
                  sleep 2
              done

              if [ $attempt -eq $max_attempts ]; then
                  print_error "后端服务启动超时"
                  cat "$LOG_DIR/backend.log" | tail -50
                  exit 1
              fi
          fi

          # 配置并启动 Nginx
          setup_nginx
      else
          # 开发模式：使用 Vite preview 提供前端服务
          start_services
      fi

    health_check
    run_tests
    generate_report

    log "部署结束时间: $(date '+%Y-%m-%d %H:%M:%S')"

    if [ "$DEPLOY_SUCCESS" = true ]; then
        exit 0
    else
        exit 1
    fi
}

# 执行主函数
main "$@"
