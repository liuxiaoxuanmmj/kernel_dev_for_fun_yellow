#!/bin/bash
set -e

DB_NAME="kernel_quality_db"
DB_USER="postgres"
DB_PASS="postgres"
PG_VERSION="14"

echo "=========================================="
echo "  PostgreSQL 一键安装配置脚本 (修复版)"
echo "=========================================="

# ========== 1. 检查 psql 是否安装 ==========
echo ""
echo ">>> 步骤 1: 检查 PostgreSQL 是否已安装"

if command -v psql &> /dev/null; then
    echo "✅ PostgreSQL 已安装: $(psql --version | head -1)"
    PG_INSTALLED=true
else
    echo "❌ PostgreSQL 未安装"
    PG_INSTALLED=false
fi

# ========== 2. 未安装则自动安装 ==========
if [ "$PG_INSTALLED" = false ]; then
    echo ""
    echo ">>> 步骤 2: 自动安装 PostgreSQL $PG_VERSION"
    
    if [ -f /etc/os-release ]; then
        . /etc/os-release
        OS=$ID
        VERSION=$VERSION_ID
        echo "检测到系统: $OS $VERSION"
    else
        echo "❌ 无法检测操作系统"
        exit 1
    fi
    
    if [ "$OS" = "ubuntu" ] || [ "$OS" = "debian" ]; then
        sudo apt install -y postgresql-${PG_VERSION} postgresql-client-${PG_VERSION}
    else
        echo "❌ 不支持的操作系统: $OS"
        exit 1
    fi
    
    echo "✅ PostgreSQL 安装完成"
fi

# ========== 3. 确保服务运行 ==========
echo ""
echo ">>> 步骤 3: 启动 PostgreSQL 服务"

SERVICE_NAME="postgresql@${PG_VERSION}-main"
sudo systemctl start ${SERVICE_NAME} 2>/dev/null || sudo systemctl start postgresql 2>/dev/null || true
sudo systemctl enable ${SERVICE_NAME} 2>/dev/null || sudo systemctl enable postgresql 2>/dev/null || true

sleep 2

# ========== 4. 查找配置文件 ==========
echo ""
echo ">>> 步骤 4: 定位配置文件"

PG_HBA_PATH=$(sudo find /etc/postgresql -name "pg_hba.conf" 2>/dev/null | head -1)
if [ -z "$PG_HBA_PATH" ]; then
    PG_HBA_PATH="/var/lib/pgsql/${PG_VERSION}/data/pg_hba.conf"
fi

echo "配置文件: $PG_HBA_PATH"

# ========== 5. 关键修复：配置认证方式 ==========
echo ""
echo ">>> 步骤 5: 配置认证方式（关键步骤）"

if [ -f "$PG_HBA_PATH" ]; then
    # 备份
    sudo cp "$PG_HBA_PATH" "${PG_HBA_PATH}.backup.$(date +%Y%m%d%H%M%S)"
    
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

    echo "✅ 认证配置已更新（peer + md5 混合模式）"
else
    echo "⚠️  未找到 pg_hba.conf"
    exit 1
fi

# ========== 6. 重启服务应用配置 ==========
echo ""
echo ">>> 步骤 6: 重启服务"
sudo systemctl restart ${SERVICE_NAME} 2>/dev/null || sudo systemctl restart postgresql
sleep 2

# ========== 7. 设置 postgres 密码（使用 peer 认证）==========
echo ""
echo ">>> 步骤 7: 设置 postgres 用户密码"

# 使用 peer 认证（系统用户匹配）设置密码
sudo -u postgres psql -c "ALTER USER $DB_USER WITH PASSWORD '$DB_PASS';" && echo "✅ 密码设置成功" || {
    echo "❌ 密码设置失败，尝试其他方式..."
    # 如果失败，尝试修改配置临时允许 trust
    sudo tee "$PG_HBA_PATH" > /dev/null <<'EOF'
local   all             postgres                                trust
host    all             all             127.0.0.1/32            trust
host    all             all             ::1/128                 trust
EOF
    sudo systemctl restart ${SERVICE_NAME} 2>/dev/null || sudo systemctl restart postgresql
    sleep 2
    sudo -u postgres psql -c "ALTER USER $DB_USER WITH PASSWORD '$DB_PASS';"
    
    # 恢复为安全的 peer + md5 模式
    sudo tee "$PG_HBA_PATH" > /dev/null <<'EOF'
local   all             postgres                                peer
local   all             all                                     peer
host    all             all             127.0.0.1/32            md5
host    all             all             ::1/128                 md5
EOF
    sudo systemctl restart ${SERVICE_NAME} 2>/dev/null || sudo systemctl restart postgresql
    sleep 2
    echo "✅ 密码设置成功（通过临时 trust 模式）"
}

# ========== 8. 创建数据库（使用 peer 认证）==========
echo ""
echo ">>> 步骤 8: 创建数据库 $DB_NAME"

DB_EXISTS=$(sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='$DB_NAME';" 2>/dev/null || echo "0")

if [ "$DB_EXISTS" = "1" ]; then
    echo "⚠️  数据库 $DB_NAME 已存在，跳过创建"
else
    sudo -u postgres createdb "$DB_NAME" && echo "✅ 数据库创建成功" || {
        sudo -u postgres psql -c "CREATE DATABASE $DB_NAME;" && echo "✅ 数据库创建成功"
    }
fi

# ========== 9. 最终验证 ==========
echo ""
echo "=========================================="
echo "          验证测试结果"
echo "=========================================="

# 测试 1: 检查 psql
echo ""
echo "[测试 1] 检查 psql 安装:"
if command -v psql &> /dev/null; then
    echo "✅ PASS - $(psql --version | head -1)"
else
    echo "❌ FAIL - psql 未找到"
    exit 1
fi

# 测试 2: 检查服务
echo ""
echo "[测试 2] 检查 PostgreSQL 服务:"
if sudo systemctl is-active --quiet ${SERVICE_NAME} 2>/dev/null || sudo systemctl is-active --quiet postgresql; then
    echo "✅ PASS - 服务运行正常"
else
    echo "❌ FAIL - 服务未运行"
    exit 1
fi

# 测试 3: 系统用户本地连接（peer 认证）
echo ""
echo "[测试 3] 系统用户本地连接 (peer 认证):"
if sudo -u postgres psql -c "SELECT 1;" &> /dev/null; then
    echo "✅ PASS - 系统用户可免密连接"
else
    echo "❌ FAIL - 系统用户连接失败"
fi

# 测试 4: TCP/IP 密码连接（md5 认证）
echo ""
echo "[测试 4] TCP/IP 密码连接 (md5 认证):"
export PGPASSWORD="$DB_PASS"
if psql "postgresql://$DB_USER:$DB_PASS@localhost:5432/postgres" -c "SELECT 1;" &> /dev/null; then
    echo "✅ PASS - TCP/IP 密码连接正常"
else
    echo "❌ FAIL - TCP/IP 密码连接失败"
fi
unset PGPASSWORD

# 测试 5: 检查数据库
echo ""
echo "[测试 5] 检查数据库 $DB_NAME:"
DB_CHECK=$(sudo -u postgres psql -tAc "SELECT datname FROM pg_database WHERE datname='$DB_NAME';" 2>/dev/null)
if [ "$DB_CHECK" = "$DB_NAME" ]; then
    echo "✅ PASS - 数据库存在"
else
    echo "❌ FAIL - 数据库不存在"
fi

# 测试 6: 完整连接字符串测试
echo ""
echo "[测试 6] Prisma 格式连接测试:"
export PGPASSWORD="$DB_PASS"
if psql "postgresql://$DB_USER:$DB_PASS@localhost:5432/$DB_NAME?schema=public" -c "SELECT current_database(), current_user;" &> /dev/null; then
    echo "✅ PASS - Prisma 连接字符串可用"
    echo ""
    echo "=========================================="
    echo "  DATABASE_URL:"
    echo "  postgresql://$DB_USER:$DB_PASS@localhost:5432/$DB_NAME?schema=public"
    echo "=========================================="
else
    echo "❌ FAIL - Prisma 连接字符串测试失败"
fi
unset PGPASSWORD

# ========== 10. 总结 ==========
echo ""
echo "=========================================="
echo "           安装配置完成总结"
echo "=========================================="
echo "版本: $(psql --version 2>/dev/null | head -1 || echo '未知')"
echo "数据库: $DB_NAME"
echo "用户: $DB_USER / 密码: $DB_PASS"
echo ""
echo "可用连接方式:"
echo "1. 系统用户免密: sudo -u postgres psql"
echo "2. TCP/IP密码: psql postgresql://$DB_USER:$DB_PASS@localhost:5432/$DB_NAME"
echo ""
echo "Prisma 命令:"
echo "export DATABASE_URL=\"postgresql://$DB_USER:$DB_PASS@localhost:5432/$DB_NAME?schema=public\""
echo "npx prisma db push --accept-data-loss"
echo "=========================================="
