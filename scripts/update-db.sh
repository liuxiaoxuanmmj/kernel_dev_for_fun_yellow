#!/bin/bash

# 数据库结构更新脚本（生产环境安全版）
# 用途：仅更新数据库表结构，保留所有现有数据
# 适用于：生产环境、已有数据的环境

set -e  # 遇到错误立即退出

echo "========================================"
echo "数据库结构更新（保留数据）"
echo "========================================"
echo ""
echo "说明：此脚本将："
echo "  ✓ 更新数据库表结构"
echo "  ✓ 保留所有现有数据"
echo "  ✓ 重新生成Prisma Client"
echo ""
echo "警告：请确保已备份生产数据库！"
echo "========================================"
echo ""

# 检查是否在项目根目录
if [ ! -f "package.json" ]; then
    echo "错误：请在项目根目录执行此脚本"
    exit 1
fi

cd $(dirname $(realpath $0))/../backend
SCHEMA_PATH=./prisma/schema.prisma

# 1. 同步schema到数据库（仅更新结构，不删除数据）
echo "步骤2: 同步schema到数据库..."
echo "注意：这将更新表结构但保留所有数据"
npx prisma db push --schema $SCHEMA_PATH
echo "✓ 数据库结构已更新"
echo ""

# 2. 生成Prisma Client
echo "步骤3: 生成Prisma Client..."
npx prisma generate --schema $SCHEMA_PATH
echo "✓ Prisma Client已生成"
echo ""

# 3. 检查迁移状态
echo "步骤4: 检查迁移状态..."
npx prisma migrate status --schema $SCHEMA_PATH
echo ""

echo "========================================"
echo "数据库结构更新完成！"
echo "========================================"
echo ""
echo "已完成的操作："
echo "  ✓ 数据库表结构已更新"
echo "  ✓ 所有现有数据已保留"
echo "  ✓ Prisma Client已重新生成"
echo ""
echo "注意事项："
echo "  1. 请检查应用程序是否正常运行"
echo "  2. 验证数据完整性"
echo "  3. 如有问题，可使用备份文件恢复"
echo ""
