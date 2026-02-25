#!/bin/bash

# 数据库迁移一键式脚本
# 用途：自动执行数据库迁移、生成Prisma Client、生成ER图等操作

set -e  # 遇到错误立即退出

echo "========================================"
echo "开始执行数据库迁移..."
echo "========================================"

# 检查是否在项目根目录
if [ ! -f "package.json" ]; then
    echo "错误：请在项目根目录执行此脚本"
    exit 1
fi

# 检查是否提供了迁移名称
if [ -z "$1" ]; then
    echo "错误：请提供迁移名称"
    echo "用法: ./scripts/migrate.sh <迁移名称>"
    echo "示例: ./scripts/migrate.sh add_user_field"
    exit 1
fi

MIGRATION_NAME=$1

echo "迁移名称: $MIGRATION_NAME"
echo ""

# 1. 创建并应用迁移
echo "步骤1: 创建并应用迁移..."
npx prisma migrate dev --name "$MIGRATION_NAME"
echo "✓ 迁移已成功应用"
echo ""

# 2. 生成Prisma Client
echo "步骤2: 生成Prisma Client..."
npx prisma generate
echo "✓ Prisma Client已生成"
echo ""

# 3. 生成ER图
echo "步骤3: 生成ER图..."
npx prisma-erd
echo "✓ ER图已生成"
echo ""

# 4. 检查迁移状态
echo "步骤4: 检查迁移状态..."
npx prisma migrate status
echo ""

# 5. 可选：运行seed脚本（如果存在）
if [ -f "prisma/seed.ts" ] || [ -f "prisma/seed.js" ]; then
    echo "步骤5: 运行seed脚本..."
    npx prisma db seed
    echo "✓ Seed脚本已执行"
    echo ""
fi

echo "========================================"
echo "数据库迁移完成！"
echo "========================================"
echo ""
echo "下一步："
echo "1. 检查生成的迁移文件: prisma/migrations/$(ls -t prisma/migrations/ | head -1)"
echo "2. 查看ER图: prisma/erd.svg"
echo "3. 提交代码变更到Git"
echo ""
