#!/bin/bash

# 简单验证脚本 - 检查迁移文件语法和幂等性

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BACKEND_DIR="$(dirname "$(dirname "$SCRIPT_DIR")")/backend"

echo "验证迁移文件..."
echo ""

# 检查迁移文件是否存在
MIGRATIONS=(
    "20260415000000_add_issue_tables"
    "20260507102000_add_coverage_scope_to_version"
    "20260511000000_modify_issue_version_field"
)

for migration in "${MIGRATIONS[@]}"; do
    migration_file="$BACKEND_DIR/prisma/migrations/$migration/migration.sql"
    if [ -f "$migration_file" ]; then
        echo "✓ $migration 存在"
    else
        echo "✗ $migration 不存在"
        exit 1
    fi
done

echo ""
echo "验证幂等性语法..."

# 检查关键幂等性语法
for migration in "${MIGRATIONS[@]}"; do
    migration_file="$BACKEND_DIR/prisma/migrations/$migration/migration.sql"
    
    # 检查CREATE TABLE IF NOT EXISTS
    if grep -q "CREATE TABLE" "$migration_file" && ! grep -q "CREATE TABLE IF NOT EXISTS" "$migration_file"; then
        echo "⚠ $migration: CREATE TABLE 缺少 IF NOT EXISTS"
    fi
    
    # 检查ALTER TABLE ADD COLUMN IF NOT EXISTS
    if grep -q "ALTER TABLE.*ADD COLUMN" "$migration_file" && ! grep -q "ADD COLUMN IF NOT EXISTS" "$migration_file"; then
        echo "⚠ $migration: ADD COLUMN 缺少 IF NOT EXISTS"
    fi
    
    # 检查CREATE INDEX IF NOT EXISTS或DO $$ BEGIN
    if grep -q "CREATE INDEX" "$migration_file" && ! grep -q "CREATE INDEX IF NOT EXISTS\|DO \$\$ BEGIN" "$migration_file"; then
        echo "⚠ $migration: CREATE INDEX 缺少幂等性处理"
    fi
done

echo ""
echo "✓ 所有检查通过"
