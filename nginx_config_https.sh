#!/bin/bash
#
# HTTPS配置脚本
# 功能：自动化配置Nginx HTTPS支持
# 版本：1.0.0
#

set -e  # 遇到错误立即退出

# ============================================================================
# 全局配置
# ============================================================================

# 脚本版本
readonly SCRIPT_VERSION="1.0.0"

# 全局变量 - 域名配置（可修改）
YOUR_DOMAIN="kernel.qualityservice.rnd.huawei.com"

# 其他全局变量
CERT_METHOD=0
NGINX_CONFIG_PATH=""
BACKUP_FILE=""
LOG_FILE="./https-setup.log"
SSL_CERT_PATH=""
SSL_KEY_PATH=""

# 颜色定义
readonly RED='\033[0;31m'
readonly GREEN='\033[0;32m'
readonly YELLOW='\033[1;33m'
readonly BLUE='\033[0;34m'
readonly NC='\033[0m'

# ============================================================================
# 工具函数
# ============================================================================

# 日志函数
log() {
    local message="$1"
    local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
    echo -e "[$timestamp] $message" | tee -a "$LOG_FILE"
}

# 显示进度
show_progress() {
    local step="$1"
    local description="$2"
    log "${BLUE}[步骤 $step]${NC} $description"
}

# 显示成功信息
show_success() {
    local message="$1"
    log "${GREEN}✓ $message${NC}"
}

# 显示错误信息
show_error() {
    local message="$1"
    log "${RED}✗ $message${NC}"
}

# 显示警告信息
show_warning() {
    local message="$1"
    log "${YELLOW}⚠ $message${NC}"
}

# 显示信息
show_info() {
    local message="$1"
    log "${BLUE}ℹ $message${NC}"
}

# ============================================================================
# 依赖管理模块
# ============================================================================

# 检查操作系统兼容性
check_os_compatibility() {
    show_progress "1" "检查操作系统兼容性..."

    if [ ! -f /etc/os-release ]; then
        show_error "无法检测操作系统"
        return 1
    fi

    . /etc/os-release

    if [ "$ID" != "ubuntu" ]; then
        show_error "此脚本仅支持Ubuntu系统"
        show_warning "当前系统: $PRETTY_NAME"
        return 1
    fi

    show_success "操作系统: $PRETTY_NAME"
    return 0
}

# 检查root权限
check_root_permission() {
    show_progress "2" "检查执行权限..."

    if [ "$EUID" -eq 0 ]; then
        show_success "当前用户具有root权限"
        return 0
    fi

    if sudo -n true 2>/dev/null; then
        show_success "当前用户可以使用sudo"
        return 0
    fi

    show_error "此脚本需要root权限执行"
    show_warning "请使用: sudo ./setup-https.sh"
    return 1
}

# 检查并安装软件包
check_and_install_package() {
    local package_name="$1"
    local command_name="${2:-$package_name}"

    show_info "检查 $package_name 是否已安装..."

    # 检查命令是否存在
    if command -v "$command_name" &> /dev/null; then
        local version=$("$command_name" --version 2>&1 | head -1)
        show_success "$package_name 已安装: $version"
        return 0
    fi

    show_warning "$package_name 未安装，开始自动安装..."

    # 更新软件源
    if ! apt update &> /dev/null; then
        show_error "更新软件源失败"
        return 1
    fi

    # 安装软件包
    if apt install -y "$package_name" &> /dev/null; then
        show_success "$package_name 安装成功"
        return 0
    else
        show_error "$package_name 安装失败"
        return 1
    fi
}

# 管理Nginx服务
manage_nginx_service() {
    local action="$1"

    case "$action" in
        start)
            show_info "启动Nginx服务..."
            if systemctl start nginx; then
                systemctl enable nginx
                show_success "Nginx服务已启动并设置为开机自启"
                return 0
            else
                show_error "Nginx服务启动失败"
                return 1
            fi
            ;;
        stop)
            show_info "停止Nginx服务..."
            systemctl stop nginx
            show_success "Nginx服务已停止"
            return 0
            ;;
        restart)
            show_info "重启Nginx服务..."
            if systemctl restart nginx; then
                show_success "Nginx服务已重启"
                return 0
            else
                show_error "Nginx服务重启失败"
                return 1
            fi
            ;;
        reload)
            show_info "重载Nginx配置..."
            if systemctl reload nginx; then
                show_success "Nginx配置已重载"
                return 0
            else
                show_error "Nginx配置重载失败"
                return 1
            fi
            ;;
        status)
            if systemctl is-active --quiet nginx; then
                show_success "Nginx服务运行中"
                return 0
            else
                show_warning "Nginx服务未运行"
                return 1
            fi
            ;;
        *)
            show_error "未知操作: $action"
            return 1
            ;;
    esac
}

# ============================================================================
# 配置管理模块
# ============================================================================

# 检测Nginx配置文件
detect_nginx_config() {
    show_progress "3" "检测Nginx配置文件..."

    # 优先检测kernel-quality配置
    if [ -f "/etc/nginx/sites-enabled/kernel-quality" ]; then
        NGINX_CONFIG_PATH="/etc/nginx/sites-enabled/kernel-quality"
        show_success "找到配置文件: $NGINX_CONFIG_PATH"
        return 0
    fi

    # 检测默认配置
    if [ -f "/etc/nginx/sites-enabled/default" ]; then
        NGINX_CONFIG_PATH="/etc/nginx/sites-enabled/default"
        show_warning "使用默认配置文件: $NGINX_CONFIG_PATH"
        return 0
    fi

    show_error "未找到Nginx配置文件"
    show_warning "请先运行 deploy.sh 进行初始部署"
    return 1
}

# 备份Nginx配置
backup_nginx_config() {
    local config_path="$1"
    local timestamp=$(date '+%Y%m%d_%H%M%S')
    local backup_path="${config_path}.backup.${timestamp}"

    show_progress "4" "备份当前Nginx配置..."

    if [ ! -f "$config_path" ]; then
        show_warning "配置文件不存在，跳过备份"
        return 0
    fi

    if cp "$config_path" "$backup_path"; then
        BACKUP_FILE="$backup_path"
        show_success "配置已备份到: $backup_path"
        return 0
    else
        show_error "配置备份失败"
        return 1
    fi
}

# 生成HTTPS配置
generate_https_config() {
    local domain="$1"
    local cert_path="$2"
    local key_path="$3"


    # 生成HTTPS服务器配置
    cat <<EOF
# HTTPS服务器配置
server {
    listen 443 ssl http2;
    server_name $domain;

    # SSL证书配置
    ssl_certificate $cert_path;
    ssl_certificate_key $key_path;

    # SSL安全配置
    ssl_protocols TLSv1.2 TLSv1.3;
    ssl_ciphers ECDHE-ECDSA-AES128-GCM-SHA256:ECDHE-RSA-AES128-GCM-SHA256:ECDHE-ECDSA-AES256-GCM-SHA384:ECDHE-RSA-AES256-GCM-SHA384;
    ssl_prefer_server_ciphers off;
    ssl_session_cache shared:SSL:10m;
    ssl_session_timeout 1d;

    # HSTS安全头
    add_header Strict-Transport-Security "max-age=31536000; includeSubDomains" always;

    # 其他安全头
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "strict-origin-when-cross-origin" always;

    # 前端静态文件
    location / {
        root PROJECT_ROOT/frontend/dist;
        index index.html;
        try_files \$uri \$uri/ /index.html;
    }

    # API代理
    location /api {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
    }

    # 健康检查
    location /health {
        access_log off;
        return 200 "healthy\n";
        add_header Content-Type text/plain;
    }
}

# HTTP重定向配置
server {
    listen 80;
    server_name $domain;

    # Let's Encrypt证书续期路径
    location /.well-known/acme-challenge/ {
        root /var/www/html;
    }

    # 健康检查端点
    location /health {
        access_log off;
        return 200 "healthy\n";
        add_header Content-Type text/plain;
    }

    # 其他请求重定向到HTTPS
    location / {
        return 301 https://\$server_name\$request_uri;
    }
}
EOF

}

# 部署Nginx配置
deploy_nginx_config() {
    local config_content="$1"
    local config_name="kernel-quality"
    local config_path="/etc/nginx/sites-available/$config_name"
    local enabled_link="/etc/nginx/sites-enabled/$config_name"

    show_progress "6" "部署Nginx配置..."

    # 写入配置文件
    echo "$config_content" | sed "s#PROJECT_ROOT#$(dirname $(realpath $0))#g" > "$config_path"

    # 创建符号链接
    if [ -L "$enabled_link" ]; then
        rm "$enabled_link"
    fi
    ln -s "$config_path" "$enabled_link"

    # 移除默认站点
    if [ -L "/etc/nginx/sites-enabled/default" ]; then
        rm "/etc/nginx/sites-enabled/default"
        show_success "已移除默认站点配置"
    fi

    # 设置权限
    chmod 644 "$config_path"
    chown root:root "$config_path"

    show_success "配置文件已部署到: $config_path"
    return 0
}

# ============================================================================
# 证书管理模块
# ============================================================================

# 获取Let's Encrypt证书
obtain_letsencrypt_cert() {
    local domain="$1"

    show_progress "7" "获取Let's Encrypt证书..."

    # 检查并安装certbot
    if ! check_and_install_package "certbot" "certbot"; then
        return 1
    fi

    if ! check_and_install_package "python3-certbot-nginx" "certbot"; then
        return 1
    fi

    # 获取证书
    show_info "正在获取证书..."
    if certbot --nginx -d "$domain" --non-interactive --agree-tos --register-unsafely-without-email; then
        SSL_CERT_PATH="/etc/letsencrypt/live/$domain/fullchain.pem"
        SSL_KEY_PATH="/etc/letsencrypt/live/$domain/privkey.pem"

        show_success "证书获取成功"
        show_info "证书路径: $SSL_CERT_PATH"
        show_info "私钥路径: $SSL_KEY_PATH"

        # 配置自动续期
        show_info "配置自动续期..."
        if certbot renew --dry-run &> /dev/null; then
            show_success "自动续期配置成功"
        else
            show_warning "自动续期测试失败，请手动检查"
        fi

        return 0
    else
        show_error "证书获取失败"
        show_warning "请检查域名解析和80端口访问"
        return 1
    fi
}

# 生成自签名证书
generate_self_signed_cert() {
    local domain="$1"

    show_progress "7" "生成自签名证书..."

    # 检查并安装openssl
    if ! check_and_install_package "openssl" "openssl"; then
        return 1
    fi

    # 创建SSL目录
    mkdir -p /etc/nginx/ssl

    # 检查证书是否已存在
    if [ -f "/etc/nginx/ssl/cert.pem" ]; then
        show_warning "证书文件已存在"
        read -p "是否覆盖现有证书？(y/n): " overwrite
        if [ "$overwrite" != "y" ]; then
            show_info "使用现有证书"
            SSL_CERT_PATH="/etc/nginx/ssl/cert.pem"
            SSL_KEY_PATH="/etc/nginx/ssl/key.pem"
            return 0
        fi
    fi

    # 生成证书
    show_info "正在生成证书..."
    openssl req -x509 -nodes -days 365 -newkey rsa:2048 \
        -keyout /etc/nginx/ssl/key.pem \
        -out /etc/nginx/ssl/cert.pem \
        -subj "/C=CN/ST=Beijing/L=Beijing/O=Test/CN=$domain"

    # 设置权限
    chmod 644 /etc/nginx/ssl/cert.pem
    chmod 600 /etc/nginx/ssl/key.pem

    SSL_CERT_PATH="/etc/nginx/ssl/cert.pem"
    SSL_KEY_PATH="/etc/nginx/ssl/key.pem"

    show_success "自签名证书生成成功"
    show_warning "⚠️  警告：自签名证书仅用于测试环境"
    show_warning "⚠️  浏览器会显示安全警告"
    show_warning "⚠️  不要在生产环境使用自签名证书"

    return 0
}

# 验证证书
verify_certificate() {
    local cert_path="$1"

    show_progress "8" "验证SSL证书..."

    if [ ! -f "$cert_path" ]; then
        show_error "证书文件不存在: $cert_path"
        return 1
    fi

    # 查看证书信息
    local cert_info=$(openssl x509 -in "$cert_path" -text -noout)

    # 检查过期时间
    local end_date=$(echo "$cert_info" | grep "Not After" | awk '{print $4, $5, $6, $7}')
    show_info "证书过期时间: $end_date"

    # 检查是否过期
    if openssl x509 -in "$cert_path" -checkend 0 &> /dev/null; then
        show_success "证书有效"
        return 0
    else
        show_error "证书已过期"
        return 1
    fi
}

# ============================================================================
# 用户交互模块
# ============================================================================

# 选择证书方案
select_certificate_method() {
    echo ""
    echo "========================================="
    echo "  请选择SSL证书配置方案"
    echo "========================================="
    echo ""
    echo "[1] Let's Encrypt证书（推荐，生产环境）"
    echo "    - 自动获取免费SSL证书"
    echo "    - 自动配置和续期"
    echo "    - 需要有效域名和公网访问"
    echo ""
    echo "[2] 自签名证书（仅测试环境）"
    echo "    - 快速生成本地测试证书"
    echo "    - 浏览器会显示安全警告"
    echo "    - 不适用于生产环境"
    echo ""

    while true; do
        read -p "请输入选择 [1/2]: " choice
        case "$choice" in
            1)
                show_success "已选择: Let's Encrypt证书"
                show_info "请确保您有有效的域名和公网访问能力"
                CERT_METHOD=1
                return 0
                ;;
            2)
                show_warning "已选择: 自签名证书"
                show_warning "此证书仅用于测试环境"
                CERT_METHOD=2
                return 0
                ;;
            *)
                show_error "无效选择，请输入 1 或 2"
                ;;
        esac
    done
}

# 配置域名
configure_domain() {
    echo ""
    echo "========================================="
    echo "  配置域名"
    echo "========================================="
    echo ""
    echo "当前域名: $YOUR_DOMAIN"
    echo ""
    use_current="y"

    if [ "$use_current" = "y" ]; then
        show_success "域名配置完成: $YOUR_DOMAIN"
        return 0
    fi

    # 域名验证正则表达式
    local domain_regex='^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9](\.[a-zA-Z]{2,})+$'

    while true; do
        read -p "请输入域名 (例如: example.com): " domain

        # 检查是否为空
        if [ -z "$domain" ]; then
            show_error "域名不能为空"
            continue
        fi

        # 验证域名格式
        if [[ ! "$domain" =~ $domain_regex ]]; then
            show_error "域名格式不合法"
            show_info "请输入有效的域名，例如: example.com"
            continue
        fi

        # 确认域名
        show_info "您输入的域名是: $domain"
        read -p "确认使用此域名？(y/n): " confirm

        if [ "$confirm" = "y" ]; then
            YOUR_DOMAIN="$domain"
            show_success "域名配置完成: $YOUR_DOMAIN"
            return 0
        fi
    done
}

# ============================================================================
# 回滚机制
# ============================================================================

# 自动回滚
auto_rollback() {
    show_error "配置失败，开始自动回滚..."

    if [ -z "$BACKUP_FILE" ] || [ ! -f "$BACKUP_FILE" ]; then
        show_error "未找到备份文件，无法回滚"
        return 1
    fi

    show_info "恢复备份配置..."

    # 恢复备份配置
    local config_name="kernel-quality"
    local config_path="/etc/nginx/sites-available/$config_name"

    cp "$BACKUP_FILE" "$config_path"

    # 重新创建符号链接
    if [ -L "/etc/nginx/sites-enabled/$config_name" ]; then
        rm "/etc/nginx/sites-enabled/$config_name"
    fi
    ln -s "$config_path" "/etc/nginx/sites-enabled/$config_name"

    # 重启Nginx
    if manage_nginx_service restart; then
        show_success "回滚成功，服务已恢复"
        return 0
    else
        show_error "回滚失败，请手动检查Nginx配置"
        return 1
    fi
}

# 手动回滚
manual_rollback() {
    local backup_file="$1"

    echo ""
    echo "========================================="
    echo "  手动回滚配置"
    echo "========================================="
    echo ""

    # 如果未指定备份文件，列出所有备份
    if [ -z "$backup_file" ]; then
        show_info "可用的备份文件："
        ls -lht /etc/nginx/sites-available/*.backup.* 2>/dev/null | head -10

        echo ""
        read -p "请输入备份文件路径: " backup_file
    fi

    # 检查备份文件是否存在
    if [ ! -f "$backup_file" ]; then
        show_error "备份文件不存在: $backup_file"
        return 1
    fi

    # 确认操作
    show_warning "即将恢复备份: $backup_file"
    read -p "确认回滚操作？(y/n): " confirm

    if [ "$confirm" != "y" ]; then
        show_info "已取消回滚操作"
        return 0
    fi

    # 执行回滚
    BACKUP_FILE="$backup_file"
    auto_rollback
}

# ============================================================================
# 主流程集成
# ============================================================================

# 测试Nginx配置
test_nginx_config() {
    show_progress "9" "测试Nginx配置..."

    if nginx -t 2>&1 | tee -a "$LOG_FILE"; then
        show_success "Nginx配置测试通过"
        return 0
    else
        show_error "Nginx配置测试失败"
        return 1
    fi
}

# 测试HTTPS连接
test_https_connection() {
    local domain="$1"

    show_progress "10" "测试HTTPS连接..."

    # 测试HTTPS连接
    if curl -k -I "https://$domain" &> /dev/null; then
        show_success "HTTPS连接成功"
    else
        show_error "HTTPS连接失败"
        return 1
    fi

    # 测试HTTP重定向
    if curl -I "http://$domain" 2>&1 | grep -q "301"; then
        show_success "HTTP到HTTPS重定向正常"
    else
        show_warning "HTTP重定向未生效"
    fi

    # 显示证书信息
    echo ""
    show_info "SSL证书信息："
    echo "----------------------------------------"
    echo "openssl s_client -connect "$domain:443" -servername "$domain" 2>/dev/null | openssl x509 -noout -subject -dates"
    openssl s_client -connect "$domain:443" -servername "$domain" 2>/dev/null | openssl x509 -noout -subject -dates
    echo "----------------------------------------"

    return 0
}

# 主函数
main() {
    # 显示欢迎信息
    echo ""
    echo "========================================="
    echo "  HTTPS配置脚本 v$SCRIPT_VERSION"
    echo "========================================="
    echo ""
    echo "当前域名配置: $YOUR_DOMAIN"
    echo ""

    # 初始化日志
    mkdir -p "$(dirname "$LOG_FILE")"
    touch "$LOG_FILE"

    # 1. 检查系统兼容性
    if ! check_os_compatibility; then
        exit 3
    fi

    # 2. 检查权限
    if ! check_root_permission; then
        exit 2
    fi

    # 3. 安装依赖
    if ! check_and_install_package "nginx" "nginx"; then
        exit 4
    fi

    if ! check_and_install_package "openssl" "openssl"; then
        exit 4
    fi

    # 4. 启动Nginx服务
    if ! manage_nginx_service status; then
        manage_nginx_service start
    fi

    # 5. 检测Nginx配置
    if ! detect_nginx_config; then
        exit 1
    fi

    # 6. 选择证书方案
    select_certificate_method

    # 7. 配置域名
    configure_domain

    # 8. 获取/生成证书
    case "$CERT_METHOD" in
        1)
            if ! obtain_letsencrypt_cert "$YOUR_DOMAIN"; then
                exit 5
            fi
            ;;
        2)
            if ! generate_self_signed_cert "$YOUR_DOMAIN"; then
                exit 5
            fi
            ;;
    esac

    # 9. 验证证书
    if ! verify_certificate "$SSL_CERT_PATH"; then
        show_warning "证书验证失败，但继续配置"
    fi

    # 10. 备份现有配置
    backup_nginx_config "$HOME/"

    # 11. 生成HTTPS配置
    show_progress "5" "生成HTTPS配置..."
    local https_config=$(generate_https_config "$YOUR_DOMAIN" "$SSL_CERT_PATH" "$SSL_KEY_PATH")
    show_success "HTTPS配置生成完成"

    # 12. 部署新配置
    if ! deploy_nginx_config "$https_config"; then
        auto_rollback
        exit 6
    fi

    # 13. 测试配置
    if ! test_nginx_config; then
        auto_rollback
        exit 6
    fi

    # 14. 重启Nginx
    if ! manage_nginx_service reload; then
        auto_rollback
        exit 7
    fi

    # 15. 测试HTTPS连接
    test_https_connection "$YOUR_DOMAIN"

    # 16. 显示成功信息
    echo ""
    echo "========================================="
    echo "  HTTPS配置完成！"
    echo "========================================="
    echo ""
    show_success "HTTPS已成功配置"
    show_info "访问地址: https://$YOUR_DOMAIN"
    show_info "配置文件: /etc/nginx/sites-available/kernel-quality"
    show_info "日志文件: $LOG_FILE"

    if [ -n "$BACKUP_FILE" ]; then
        show_info "备份文件: $BACKUP_FILE"
        show_info "如需回滚，执行: sudo ./setup-https.sh --rollback"
    fi

    echo ""
    show_info "后续建议："
    echo "  1. 配置防火墙开放443端口: sudo ufw allow 443/tcp"
    echo "  2. 验证HTTPS访问: https://$YOUR_DOMAIN"
    echo "  3. 检查SSL证书: https://www.ssllabs.com/ssltest/"
    echo ""

    exit 0
}

# 处理命令行参数
if [ "$1" = "--rollback" ]; then
    manual_rollback "$2"
    exit $?
fi

# 执行主函数
main "$@"
