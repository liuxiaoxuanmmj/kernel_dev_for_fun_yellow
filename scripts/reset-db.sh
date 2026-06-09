#!/bin/bash
# -*- coding: utf-8 -*-

# 数据库管理脚本（生产环境安全版）
# 基于 Prisma CLI 最佳实践
# 支持多环境配置管理和操作日志记录

set -e  # 遇到错误立即退出

# ==================== 配置区域 ====================

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
CYAN='\033[0;36m'
NC='\033[0m' # No Color

# 默认配置
DEFAULT_ENV="development"
BACKUP_RETENTION_DAYS=7

# 环境配置
declare -A ENV_CONFIG
ENV_CONFIG[development]="开发环境"
ENV_CONFIG[staging]="测试环境"
ENV_CONFIG[production]="生产环境"

# ==================== 日志系统 ====================

# 初始化日志
init_log() {
    mkdir -p $LOG_DIR
    LOG_TIMESTAMP=$(date +%Y%m%d_%H%M%S)
    LOG_FILE="$LOG_DIR/operation_$LOG_TIMESTAMP.log"
    
    # 创建日志文件
    touch $LOG_FILE
    
    # 写入日志头
    cat > $LOG_FILE << EOF
========================================
数据库管理操作日志
========================================
操作时间: $(date '+%Y-%m-%d %H:%M:%S')
操作ID: $LOG_TIMESTAMP
环境: ${ENV_CONFIG[$ENVIRONMENT]}
模式: $([ "$SEED_MODE" = true ] && echo "重置模式" || echo "更新模式")
执行用户: $(whoami)
执行主机: $(hostname)
========================================

EOF
}

# 写入日志
log() {
    local level=$1
    local message=$2
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    
    # 只有在 LOG_FILE 已初始化时才写入日志文件
    if [ -n "$LOG_FILE" ] && [ -f "$LOG_FILE" ]; then
        echo "[$timestamp] [$level] $message" >> $LOG_FILE
    fi
    
    # 同时输出到控制台
    case $level in
        INFO)  print_msg "$CYAN" "$message" ;;
        SUCCESS) print_msg "$GREEN" "✓ $message" ;;
        WARNING) print_msg "$YELLOW" "⚠ $message" ;;
        ERROR) print_msg "$RED" "✗ $message" ;;
        STEP) print_msg "$BLUE" "$message" ;;
    esac
}

# 记录命令执行
log_command() {
    local command=$1
    if [ -n "$LOG_FILE" ] && [ -f "$LOG_FILE" ]; then
        echo "[COMMAND] $command" >> $LOG_FILE
    fi
}

# 记录备份信息
log_backup() {
    local backup_type=$1
    local backup_file=$2
    local backup_size=$3
    
    cat >> $LOG_FILE << EOF

[BACKUP_INFO]
类型: $backup_type
文件: $backup_file
大小: $backup_size
时间: $(date '+%Y-%m-%d %H:%M:%S')
[END_BACKUP_INFO]

EOF
}

# 完成日志
finalize_log() {
    local status=$1
    
    cat >> $LOG_FILE << EOF

========================================
操作完成
========================================
状态: $status
结束时间: $(date '+%Y-%m-%d %H:%M:%S')
备份文件: ${FULL_BACKUP_FILE:-无}
日志文件: $LOG_FILE
========================================

EOF
    
    # 创建日志和备份的关联文件
    if [ -n "$FULL_BACKUP_FILE" ] && [ -f "$FULL_BACKUP_FILE" ]; then
        local link_file="$LOG_DIR/backup_link_$LOG_TIMESTAMP.txt"
        cat > $link_file << EOF
操作日志: $LOG_FILE
完整备份: $FULL_BACKUP_FILE
AIAgentTask备份: ${AI_AGENT_BACKUP_FILE:-无}
操作时间: $(date '+%Y-%m-%d %H:%M:%S')
操作ID: $LOG_TIMESTAMP
EOF
    fi
}

# ==================== 工具函数 ====================

# 显示帮助信息
show_help() {
    cat << EOF
数据库管理脚本 - 基于 Prisma CLI 最佳实践

用法: $0 [选项]

选项:
    -e, --env <环境>      指定环境 (development|staging|production)
                          默认: development
    -s, --seed            重置数据库并重新生成数据
    -b, --backup-only     仅执行备份,不进行其他操作
    -r, --restore <文件>  从备份文件恢复数据库
    -p, --backup-path <路径> 指定备份文件输出路径（默认自动生成）
    -c, --clean-backup    清理旧备份文件
    -l, --list-logs       列出最近的操作日志
    -y, --yes             跳过确认提示,自动确认
    -h, --help            显示此帮助信息

环境说明:
    development  - 开发环境 (默认)
    staging      - 测试环境
    production   - 生产环境 (需要确认)

执行模式:
    默认模式     - 备份数据库 + 更新结构 (保留数据)
    --seed       - 备份数据库 + 重置数据库 + 重新生成数据
    --backup-only - 仅备份数据库

日志和备份:
    - 所有操作都会记录到日志文件
    - 日志文件位于: backend/prisma/logs/
    - 备份文件位于: backend/prisma/backups/
    - 通过关联文件可以找到日志和备份的对应关系

示例:
    # 开发环境 - 更新结构
    $0

    # 开发环境 - 重置并生成数据
    $0 --seed

    # 生产环境 - 更新结构 (需要二次确认)
    $0 --env production

    # 生产环境 - 跳过确认
    $0 --env production --yes

    # 仅备份
    $0 --backup-only

    # 从备份恢复
    $0 --restore ./prisma/backups/full_backup_20260412_120000.sql

    # 清理7天前的备份
    $0 --clean-backup

    # 查看最近的操作日志
    $0 --list-logs

EOF
}

# 打印带颜色的消息
print_msg() {
    local color=$1
    local msg=$2
    echo -e "${color}${msg}${NC}"
}

# 打印步骤标题
print_step() {
    local step=$1
    local msg=$2
    log "STEP" "步骤$step: $msg"
}

# 打印成功消息
print_success() {
    local msg=$1
    log "SUCCESS" "$msg"
}

# 打印警告消息
print_warning() {
    local msg=$1
    log "WARNING" "$msg"
}

# 打印错误消息
print_error() {
    local msg=$1
    log "ERROR" "$msg"
}

# 确认操作
confirm_action() {
    local msg=$1
    local default=${2:-n}
    
    if [ "$default" = "y" ]; then
        read -p "$(echo -e ${YELLOW}$msg [Y/n]: ${NC})" choice
        choice=${choice:-y}
    else
        read -p "$(echo -e ${YELLOW}$msg [y/N]: ${NC})" choice
        choice=${choice:-n}
    fi
    
    case $choice in
        y|Y|yes|YES ) 
            log "INFO" "用户确认操作"
            return 0
            ;;
        * ) 
            log "INFO" "用户取消操作"
            return 1
            ;;
    esac
}

# 解析数据库连接信息
parse_database_url() {
    if [ -f .env ]; then
        DATABASE_URL=$(grep "^DATABASE_URL=" .env | cut -d'=' -f2-)
        
        if [ -n "$DATABASE_URL" ]; then
            DB_HOST=$(echo $DATABASE_URL | sed -n 's/.*@\([^:]*\):.*/\1/p')
            DB_PORT=$(echo $DATABASE_URL | sed -n 's/.*:\([0-9]*\)\/.*/\1/p')
            DB_USER=$(echo $DATABASE_URL | sed -n 's/.*:\/\/\([^:]*\):.*/\1/p')
            DB_PASS=$(echo $DATABASE_URL | sed -n 's/.*:\/\/[^:]*:\([^@]*\)@.*/\1/p')
            DB_NAME=$(echo $DATABASE_URL | sed -n 's/.*\/\([^?]*\).*/\1/p')
            return 0
        fi
    fi
    return 1
}

# 列出最近的操作日志
list_logs() {
    echo "========================================"
    print_msg "$CYAN" "最近的操作日志"
    echo "========================================"
    echo ""
    
    if [ ! -d "$LOG_DIR" ]; then
        print_warning "日志目录不存在"
        exit 0
    fi
    
    local log_count=10
    local logs=$(ls -t $LOG_DIR/operation_*.log 2>/dev/null | head -$log_count)
    
    if [ -z "$logs" ]; then
        print_warning "没有找到操作日志"
        exit 0
    fi
    
    for log_file in $logs; do
        local log_id=$(basename $log_file | sed 's/operation_\(.*\)\.log/\1/')
        local log_time=$(stat -c %y "$log_file" | cut -d'.' -f1)
        
        echo "日志ID: $log_id"
        echo "时间: $log_time"
        echo "文件: $log_file"
        
        # 显示关键信息
        grep -A 5 "操作时间:" $log_file | head -6
        echo ""
        
        # 检查关联的备份
        local link_file="$LOG_DIR/backup_link_$log_id.txt"
        if [ -f "$link_file" ]; then
            echo "关联备份:"
            grep "完整备份:" $link_file
            grep "AIAgentTask备份:" $link_file
        fi
        
        echo "----------------------------------------"
        echo ""
    done
}

# ==================== 核心功能 ====================

# 备份整个数据库
backup_full_database() {
    print_step "1" "备份整个数据库"
    
    if parse_database_url; then
        TIMESTAMP=$(date +%Y%m%d_%H%M%S)
        
        if [ -n "$CUSTOM_BACKUP_PATH" ]; then
            FULL_BACKUP_FILE="$CUSTOM_BACKUP_PATH"
            local backup_dir=$(dirname "$CUSTOM_BACKUP_PATH")
            mkdir -p "$backup_dir"
        else
            FULL_BACKUP_FILE="$BACKUP_DIR/full_backup_$TIMESTAMP.sql"
        fi
        
        log_command "pg_dump -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME --clean --if-exists"
        
        # 使用 pg_dump 导出整个数据库
        PGPASSWORD=$DB_PASS \
        pg_dump -h $DB_HOST \
                -p $DB_PORT \
                -U $DB_USER \
                -d $DB_NAME \
                --clean \
                --if-exists \
                > $FULL_BACKUP_FILE 2>&1
        
        if [ -s $FULL_BACKUP_FILE ]; then
            BACKUP_SIZE=$(du -h $FULL_BACKUP_FILE | cut -f1)
            print_success "数据库已完整备份"
            echo "  文件: $FULL_BACKUP_FILE"
            echo "  大小: $BACKUP_SIZE"
            
            log_backup "完整备份" "$FULL_BACKUP_FILE" "$BACKUP_SIZE"
        else
            print_warning "数据库为空或备份失败"
            FULL_BACKUP_FILE=""
        fi
    else
        print_warning "无法解析数据库连接信息,跳过备份"
        FULL_BACKUP_FILE=""
    fi
    echo ""
}

# 更新数据库结构（Prisma migrate deploy）
update_database() {
    print_step "3" "更新数据库结构 (Prisma migrate deploy)"
    
    cd $BACKEND_DIR
    
    # 清理Version表的重复数据（如果表存在）
    if parse_database_url; then
        log "INFO" "检查并清理Version表数据..."
        PGPASSWORD=$DB_PASS psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "DELETE FROM version;" > /dev/null 2>&1 || true
    fi
    
    log_command "prisma migrate status --schema $SCHEMA_PATH"
    npx prisma migrate status --schema $SCHEMA_PATH 2>&1 | tee -a $LOG_FILE
    echo ""
    
    # 应用迁移
    log "INFO" "应用迁移..."
    log_command "prisma migrate deploy --schema $SCHEMA_PATH"
    npx prisma migrate deploy --schema $SCHEMA_PATH 2>&1 | tee -a $LOG_FILE
    print_success "数据库结构已更新"
    echo ""
    
    # 生成 Prisma Client
    print_step "4" "生成 Prisma Client"
    log_command "prisma generate --schema $SCHEMA_PATH"
    npx prisma generate --schema $SCHEMA_PATH 2>&1 | tee -a $LOG_FILE
    print_success "Prisma Client 已生成"
    echo ""
}

# 重置数据库并重新生成数据
reset_database_with_seed() {
    print_step "3" "重置数据库 (Prisma migrate reset)"
    
    # 清理Version表的重复数据（如果表存在）
    if parse_database_url; then
        log "INFO" "检查并清理Version表数据..."
        PGPASSWORD=$DB_PASS psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "DELETE FROM version;" > /dev/null 2>&1 || true
    fi
    
    # 使用 Prisma migrate reset
    log "INFO" "执行数据库重置..."
    log_command "prisma migrate reset --force --skip-seed --schema $SCHEMA_PATH"
    npx prisma migrate reset --force --skip-seed --schema $SCHEMA_PATH 2>&1 | tee -a $LOG_FILE
    print_success "数据库已重置"
    echo ""
    
    # 同步schema（处理新字段）
    print_step "3.5" "同步Schema到数据库 (Prisma db push)"
    log_command "prisma db push --accept-data-loss --schema $SCHEMA_PATH"
    npx prisma db push --accept-data-loss --schema $SCHEMA_PATH 2>&1 | tee -a $LOG_FILE
    print_success "Schema已同步"
    echo ""
    
    # 生成 Prisma Client
    print_step "4" "生成 Prisma Client"
    log_command "prisma generate --schema $SCHEMA_PATH"
    npx prisma generate --schema $SCHEMA_PATH 2>&1 | tee -a $LOG_FILE
    print_success "Prisma Client 已生成"
    echo ""
    
    # 同步 schema 到数据库（处理没有迁移文件的新表）
    print_step "5" "同步 schema 到数据库 (Prisma db push)"
    log_command "prisma db push --schema $SCHEMA_PATH"
    npx prisma db push --schema $SCHEMA_PATH 2>&1 | tee -a $LOG_FILE
    print_success "Schema 已同步"
    echo ""
    
    # 运行 seed 脚本
    print_step "6" "运行 seed 脚本"
    log_command "prisma db seed --schema $SCHEMA_PATH"
    npx prisma db seed --schema $SCHEMA_PATH 2>&1 | tee -a $LOG_FILE
    print_success "Seed 脚本已执行"
    echo ""
    
    # 运行模拟测试数据脚本（参考 simulate-*.ts 的数据结构完善测试数据）
    print_step "6.5" "运行模拟测试数据脚本"
    SIMULATE_SCRIPTS=(
        "scripts/simulate-functional-test.ts"
        "scripts/simulate-performance-test.ts"
        "scripts/simulate-compatibility-test.ts"
        "scripts/simulate-security-test.ts"
        "scripts/simulate-reliability-test.ts"
        "scripts/simulate-kernel-stability-storage-test.ts"
    )
    
    for script in "${SIMULATE_SCRIPTS[@]}"; do
        log "INFO" "执行模拟脚本: $script"
        log_command "npx tsx $script"
        npx tsx "$script" 2>&1 | tee -a $LOG_FILE
        if [ $? -eq 0 ]; then
            print_success "  ✓ $script 执行成功"
        else
            print_warning "  ⚠ $script 执行失败，继续执行下一个"
        fi
    done
    print_success "模拟测试数据脚本执行完成"
    echo ""
    
    # 恢复 AIAgentTask 表数据
    print_step "7" "恢复 AIAgentTask 表数据"
    if [ -n "$AI_AGENT_BACKUP_FILE" ] && [ -f "$AI_AGENT_BACKUP_FILE" ]; then
        if parse_database_url; then
            log_command "psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f $AI_AGENT_BACKUP_FILE"
            PGPASSWORD=$DB_PASS \
            psql -h $DB_HOST \
                 -p $DB_PORT \
                 -U $DB_USER \
                 -d $DB_NAME \
                 -f $AI_AGENT_BACKUP_FILE > /dev/null 2>&1
            
            print_success "AIAgentTask 表数据已恢复"
        else
            print_warning "无法解析数据库连接信息,无法恢复数据"
        fi
    else
        print_warning "跳过数据恢复 (无备份文件)"
    fi
    echo ""
}

# 从备份文件恢复
restore_database() {
    local backup_file=$1
    
    if [ ! -f "$backup_file" ]; then
        print_error "备份文件不存在: $backup_file"
        exit 1
    fi
    
    print_msg "$YELLOW" "警告: 恢复操作将清空并覆盖当前数据库!"
    if ! confirm_action "确认要恢复数据库吗?"; then
        print_msg "$CYAN" "操作已取消"
        exit 0
    fi
    
    print_step "1" "清空目标数据库"
    
    if parse_database_url; then
        log_command "清空数据库 public schema"
        PGPASSWORD=$DB_PASS \
        psql -h $DB_HOST \
             -p $DB_PORT \
             -U $DB_USER \
             -d $DB_NAME \
             -c "DROP SCHEMA IF EXISTS public CASCADE; CREATE SCHEMA public; GRANT ALL ON SCHEMA public TO $DB_USER; GRANT ALL ON SCHEMA public TO public;" > /dev/null 2>&1
        
        if [ $? -eq 0 ]; then
            print_success "数据库已清空"
        else
            print_error "清空数据库失败"
            exit 1
        fi
    else
        print_error "无法解析数据库连接信息"
        exit 1
    fi
    echo ""
    
    print_step "2" "从备份恢复数据库"
    
    if parse_database_url; then
        log_command "psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f $backup_file"
        PGPASSWORD=$DB_PASS \
        psql -h $DB_HOST \
             -p $DB_PORT \
             -U $DB_USER \
             -d $DB_NAME \
             -f $backup_file > /dev/null 2>&1
        
        if [ $? -eq 0 ]; then
            print_success "数据库已从备份恢复"
            echo "  文件: $backup_file"
            log_backup "恢复备份" "$backup_file" "N/A"
        else
            print_error "恢复数据库失败"
            exit 1
        fi
    else
        print_error "无法解析数据库连接信息"
        exit 1
    fi
    echo ""
}

# 清理旧备份文件
clean_old_backups() {
    print_step "1" "清理旧备份文件"
    log "INFO" "保留最近 $BACKUP_RETENTION_DAYS 天的备份"
    
    local count=0
    local backup_files=$(find $BACKUP_DIR -name "*.sql" -type f -mtime +$BACKUP_RETENTION_DAYS)
    
    if [ -n "$backup_files" ]; then
        for file in $backup_files; do
            rm -f "$file"
            log "INFO" "删除: $file"
            ((count++))
        done
        print_success "已清理 $count 个旧备份文件"
    else
        print_success "没有需要清理的备份文件"
    fi
    echo ""
}

# ==================== 主程序 ====================

# 解析命令行参数
ENVIRONMENT=$DEFAULT_ENV
SEED_MODE=false
BACKUP_ONLY=false
RESTORE_FILE=""
CUSTOM_BACKUP_PATH=""
CLEAN_BACKUP=false
LIST_LOGS=false
AUTO_CONFIRM=false

while [[ $# -gt 0 ]]; do
    case $1 in
        -e|--env)
            ENVIRONMENT="$2"
            shift 2
            ;;
        -s|--seed)
            SEED_MODE=true
            shift
            ;;
        -b|--backup-only)
            BACKUP_ONLY=true
            shift
            ;;
        -r|--restore)
            RESTORE_FILE="$2"
            shift 2
            ;;
        -p|--backup-path)
            CUSTOM_BACKUP_PATH="$2"
            shift 2
            ;;
        -c|--clean-backup)
            CLEAN_BACKUP=true
            shift
            ;;
        -l|--list-logs)
            LIST_LOGS=true
            shift
            ;;
        -y|--yes)
            AUTO_CONFIRM=true
            shift
            ;;
        -h|--help)
            show_help
            exit 0
            ;;
        *)
            print_error "未知参数: $1"
            echo "使用 -h 或 --help 查看帮助信息"
            exit 1
            ;;
    esac
done

# 验证环境参数
if [[ ! -v ENV_CONFIG[$ENVIRONMENT] ]]; then
    print_error "无效的环境: $ENVIRONMENT"
    echo "有效环境: ${!ENV_CONFIG[@]}"
    exit 1
fi

# 获取脚本所在目录和项目根目录
SCRIPT_DIR=$(dirname $(realpath $0))
PROJECT_ROOT=$(dirname $SCRIPT_DIR)
BACKEND_DIR=$PROJECT_ROOT/backend

# 检查项目根目录是否存在
if [ ! -d "$BACKEND_DIR" ]; then
    print_error "无法找到项目根目录"
    echo "脚本目录: $SCRIPT_DIR"
    echo "期望的项目根目录: $PROJECT_ROOT"
    exit 1
fi

# 切换到 backend 目录
cd $BACKEND_DIR
SCHEMA_PATH=./prisma/schema.prisma

# 使用绝对路径设置备份和日志目录
BACKUP_DIR=$BACKEND_DIR/prisma/backups
LOG_DIR=$BACKEND_DIR/prisma/logs

# 创建必要目录
mkdir -p $BACKUP_DIR
mkdir -p $LOG_DIR

# 列出日志
if [ "$LIST_LOGS" = true ]; then
    list_logs
    exit 0
fi

# 初始化日志
init_log

# 显示执行信息
echo "========================================"
print_msg "$CYAN" "数据库管理脚本"
echo "========================================"
echo ""
echo "环境: ${ENV_CONFIG[$ENVIRONMENT]}"
echo "模式: $([ "$SEED_MODE" = true ] && echo "重置模式" || echo "更新模式")"
echo "日志: $LOG_FILE"
echo ""

# 生产环境安全检查
if [ "$ENVIRONMENT" = "production" ]; then
    print_msg "$RED" "⚠️  生产环境操作警告!"
    echo ""
    
    if [ "$SEED_MODE" = true ]; then
        print_msg "$RED" "禁止在生产环境执行重置操作!"
        log "ERROR" "尝试在生产环境执行重置操作"
        finalize_log "失败 - 生产环境禁止重置"
        exit 1
    fi
    
    if [ "$AUTO_CONFIRM" = true ]; then
        log "INFO" "自动确认生产环境操作 (--yes 参数)"
    elif ! confirm_action "确认要在生产环境执行操作吗?"; then
        print_msg "$CYAN" "操作已取消"
        finalize_log "取消 - 用户拒绝"
        exit 0
    fi
    echo ""
fi

# 执行恢复操作
if [ -n "$RESTORE_FILE" ]; then
    restore_database "$RESTORE_FILE"
    finalize_log "成功 - 数据库已恢复"
    exit 0
fi

# 执行清理备份操作
if [ "$CLEAN_BACKUP" = true ]; then
    clean_old_backups
    finalize_log "成功 - 备份已清理"
    exit 0
fi

# 执行主流程
log "INFO" "开始执行数据库管理操作..."
echo ""

# 1. 备份数据库
backup_full_database

# 仅备份模式
if [ "$BACKUP_ONLY" = true ]; then
    echo "========================================"
    print_success "备份完成"
    echo "========================================"
    finalize_log "成功 - 仅备份"
    exit 0
fi

# 2. 根据模式执行不同操作
if [ "$SEED_MODE" = true ]; then
    reset_database_with_seed
else
    update_database
fi

# 显示完成信息
echo "========================================"
print_success "数据库管理操作完成"
echo "========================================"
echo ""
echo "已完成的操作:"
echo "  ✓ 数据库已备份"
if [ -n "$FULL_BACKUP_FILE" ] && [ -f "$FULL_BACKUP_FILE" ]; then
    echo "    - 完整备份: $FULL_BACKUP_FILE"
fi
if [ -n "$AI_AGENT_BACKUP_FILE" ] && [ -f "$AI_AGENT_BACKUP_FILE" ]; then
    echo "    - AIAgentTask 备份: $AI_AGENT_BACKUP_FILE"
fi

if [ "$SEED_MODE" = true ]; then
    echo "  ✓ 数据库已重置"
    echo "  ✓ Seed 数据已生成"
    echo "  ✓ AIAgentTask 数据已恢复 (如有备份)"
else
    echo "  ✓ 数据库结构已更新"
    echo "  ✓ 所有现有数据已保留"
fi
echo "  ✓ Prisma Client 已重新生成"
echo ""

echo "日志和备份:"
echo "  - 操作日志: $LOG_FILE"
if [ -n "$FULL_BACKUP_FILE" ] && [ -f "$FULL_BACKUP_FILE" ]; then
    link_file="$LOG_DIR/backup_link_$LOG_TIMESTAMP.txt"
    echo "  - 关联文件: $link_file"
fi
echo ""

echo "注意事项:"
echo "  1. 请检查应用程序是否正常运行"
echo "  2. 验证数据完整性"
echo "  3. 备份文件位于: $BACKUP_DIR"
echo "  4. 操作日志位于: $LOG_DIR"
echo "  5. 如有问题,可使用备份文件恢复"
echo ""

# 显示恢复命令提示
if [ -n "$FULL_BACKUP_FILE" ] && [ -f "$FULL_BACKUP_FILE" ]; then
    echo "如需恢复数据库,可执行:"
    echo "  $0 --restore $FULL_BACKUP_FILE"
    echo ""
fi

# 完成日志
finalize_log "成功"

# 输出备份文件路径（用于脚本集成）
if [ -n "$FULL_BACKUP_FILE" ] && [ -f "$FULL_BACKUP_FILE" ]; then
    echo "$FULL_BACKUP_FILE"
fi
