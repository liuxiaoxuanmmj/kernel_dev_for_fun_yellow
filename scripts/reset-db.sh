#!/bin/bash

# 数据库重建一键式脚本
# 用途：重置数据库、重新应用所有迁移、运行seed脚本

set -e  # 遇到错误立即退出

echo "========================================"
echo "警告：此操作将删除所有数据库数据！"
echo "========================================"
echo ""

echo ""
echo "========================================"
echo "开始重建数据库..."
echo "========================================"

# 检查是否在项目根目录
if [ ! -f "package.json" ]; then
    echo "错误：请在项目根目录执行此脚本"
    exit 1
fi

cd $(dirname $(realpath $0))/../backend
SCHEMA_PATH=./prisma/schema.prisma
#SCHEMA_PATH=$(dirname $(realpath $0))/../backend/prisma/schema.prisma

# 1. 重置数据库
echo "步骤1: 重置数据库..."
npx prisma migrate reset --force --skip-seed --schema $SCHEMA_PATH
echo "✓ 数据库已重置"
echo ""

# 2. 生成Prisma Client & 生成ER图
echo "步骤2: 生成Prisma Client & 生成ER图"
npx prisma generate  --schema $SCHEMA_PATH
echo "✓ Prisma Client已生成"
echo ""

# 3. 同步schema到数据库（处理没有迁移文件的新表）
echo "步骤3: 同步schema到数据库..."
npx prisma db push --schema $SCHEMA_PATH
echo "✓ Schema已同步"
echo ""

# 4. 运行seed脚本
echo "步骤4: 运行seed脚本..."
npx prisma db seed --schema $SCHEMA_PATH
echo "✓ Seed脚本已执行"
echo ""

# 5. 检查迁移状态
echo "步骤5: 检查迁移状态..."
npx prisma migrate status --schema $SCHEMA_PATH
echo ""

echo "========================================"
echo "数据库重建完成！"
echo "========================================"
echo ""
echo "下一步："
echo "1. 查看ER图: prisma/erd.svg"
echo "2. 验证数据库数据"
echo ""
