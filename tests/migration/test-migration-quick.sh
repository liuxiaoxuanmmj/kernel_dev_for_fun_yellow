#!/bin/bash

# =============================================================================
# 快速迁移幂等性测试（用于 CI/CD）
#
# 使用方法:
#   bash tests/migration/test-migration-quick.sh
#
# 退出码:
#   0 - 所有测试通过
#   1 - 测试失败
# =============================================================================

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$(dirname "$(dirname "$SCRIPT_DIR")")/backend"

# 加载环境变量
if [ -z "$DATABASE_URL" ]; then
    # 尝试从 backend/.env 加载
    if [ -f "$BACKEND_DIR/.env" ]; then
        export $(grep -v '^#' "$BACKEND_DIR/.env" | grep DATABASE_URL | xargs)
    fi
fi

# 检查环境变量
if [ -z "$DATABASE_URL" ]; then
    echo "错误: DATABASE_URL 环境变量未设置"
    exit 1
fi

# 从 DATABASE_URL 解析数据库连接信息
DB_HOST=$(echo $DATABASE_URL | sed -n 's/.*@\([^:]*\):.*/\1/p')
DB_PORT=$(echo $DATABASE_URL | sed -n 's/.*:\([0-9]*\)\/.*/\1/p')
DB_USER=$(echo $DATABASE_URL | sed -n 's/.*\/\/\([^:]*\):.*/\1/p')
DB_PASS=$(echo $DATABASE_URL | sed -n 's/.*:\/\/[^:]*:\([^@]*\)@.*/\1/p')
DB_NAME=$(echo $DATABASE_URL | sed -n 's/.*\/\([^?]*\).*/\1/p')

echo "测试迁移幂等性..."
echo "数据库: $DB_NAME@$DB_HOST:$DB_PORT"
echo ""

# 测试1: 检查迁移状态
echo "1. 检查迁移状态..."
cd "$BACKEND_DIR"
if ! npx prisma migrate status 2>&1 | grep -q "Database schema is up to date"; then
    echo "✗ 迁移状态异常"
    exit 1
fi
echo "✓ 迁移状态正常"
echo ""

# 测试2: 重复执行迁移
echo "2. 重复执行迁移文件..."
MIGRATIONS=(
    "20260415000000_add_issue_tables"
    "20260507102000_add_coverage_scope_to_version"
    "20260511000000_modify_issue_version_field"
)

for migration in "${MIGRATIONS[@]}"; do
    migration_file="$BACKEND_DIR/prisma/migrations/$migration/migration.sql"
    
    if [ ! -f "$migration_file" ]; then
        echo "✗ 迁移文件不存在: $migration"
        exit 1
    fi
    
    # 执行2次验证幂等性
    for i in 1 2; do
        if ! PGPASSWORD=$DB_PASS psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f "$migration_file" > /dev/null 2>&1; then
            echo "✗ 迁移执行失败: $migration (第${i}次)"
            exit 1
        fi
    done
done
echo "✓ 所有迁移可重复执行"
echo ""

# 测试3: 验证表结构
echo "3. 验证表结构..."
ISSUES_STRUCTURE=$(PGPASSWORD=$DB_PASS psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "\d issues" 2>&1)

if ! echo "$ISSUES_STRUCTURE" | grep -q "IssueSeverityType"; then
    echo "✗ severity 字段类型错误"
    exit 1
fi

if ! echo "$ISSUES_STRUCTURE" | grep -q "version_id"; then
    echo "✗ version_id 字段不存在"
    exit 1
fi

if ! echo "$ISSUES_STRUCTURE" | grep -q "b_version"; then
    echo "✗ b_version 字段不存在"
    exit 1
fi

echo "✓ 表结构正确"
echo ""

# 测试4: 验证枚举值
echo "4. 验证枚举值..."
ENUM_VALUES=$(PGPASSWORD=$DB_PASS psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -t -c "SELECT enumlabel FROM pg_enum WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'IssueSeverityType') ORDER BY enumsortorder;")

for value in HINT GENERAL SEVERE FATAL; do
    if ! echo "$ENUM_VALUES" | grep -q "$value"; then
        echo "✗ 枚举值 $value 不存在"
        exit 1
    fi
done
echo "✓ 枚举值完整"
echo ""

echo "========================================="
echo "✓ 所有测试通过"
echo "========================================="
exit 0
