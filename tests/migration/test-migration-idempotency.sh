#!/bin/bash

# 简化版迁移幂等性测试
# 快速验证迁移可以重复执行

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$(dirname "$(dirname "$SCRIPT_DIR")")/backend"

# 加载环境变量
if [ -z "$DATABASE_URL" ]; then
    if [ -f "$BACKEND_DIR/.env" ]; then
        export $(grep -v '^#' "$BACKEND_DIR/.env" | grep DATABASE_URL | xargs)
    fi
fi

if [ -z "$DATABASE_URL" ]; then
    echo "错误: DATABASE_URL 环境变量未设置"
    exit 1
fi

# 解析数据库连接信息
DB_HOST=$(echo $DATABASE_URL | sed -n 's/.*@\([^:]*\):.*/\1/p')
DB_PORT=$(echo $DATABASE_URL | sed -n 's/.*:\([0-9]*\)\/.*/\1/p')
DB_USER=$(echo $DATABASE_URL | sed -n 's/.*\/\/\([^:]*\):.*/\1/p')
DB_PASS=$(echo $DATABASE_URL | sed -n 's/.*:\/\/[^:]*:\([^@]*\)@.*/\1/p')
DB_NAME=$(echo $DATABASE_URL | sed -n 's/.*\/\([^?]*\).*/\1/p')

echo "迁移幂等性测试"
echo "数据库: $DB_NAME@$DB_HOST:$DB_PORT"
echo ""

# 测试1: 检查迁移状态
echo "1. 检查迁移状态..."
cd "$BACKEND_DIR"
npx prisma migrate status 2>&1 | grep -q "Database schema is up to date" && echo "✓ 通过" || { echo "✗ 失败"; exit 1; }

# 测试2: 重复执行迁移
echo "2. 重复执行迁移..."
for migration in "20260415000000_add_issue_tables" "20260507102000_add_coverage_scope_to_version" "20260511000000_modify_issue_version_field"; do
    migration_file="$BACKEND_DIR/prisma/migrations/$migration/migration.sql"
    if [ -f "$migration_file" ]; then
        for i in 1 2; do
            PGPASSWORD=$DB_PASS psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -f "$migration_file" > /dev/null 2>&1 || { echo "✗ 失败: $migration"; exit 1; }
        done
    fi
done
echo "✓ 通过"

# 测试3: 验证表结构
echo "3. 验证表结构..."
ISSUES_STRUCTURE=$(PGPASSWORD=$DB_PASS psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c "\d issues" 2>&1)
echo "$ISSUES_STRUCTURE" | grep -q "IssueSeverityType" && echo "$ISSUES_STRUCTURE" | grep -q "version_id" && echo "$ISSUES_STRUCTURE" | grep -q "b_version" && echo "✓ 通过" || { echo "✗ 失败"; exit 1; }

# 测试4: 验证枚举值
echo "4. 验证枚举值..."
ENUM_VALUES=$(PGPASSWORD=$DB_PASS psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -t -c "SELECT enumlabel FROM pg_enum WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'IssueSeverityType') ORDER BY enumsortorder;")
for value in HINT GENERAL SEVERE FATAL; do
    echo "$ENUM_VALUES" | grep -q "$value" || { echo "✗ 失败: 缺少 $value"; exit 1; }
done
echo "✓ 通过"

echo ""
echo "✓ 所有测试通过"
exit 0
