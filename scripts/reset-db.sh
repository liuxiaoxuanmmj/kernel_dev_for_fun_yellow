#!/bin/bash

# 数据库重建一键式脚本
# 用途：重置数据库、重新应用所有迁移、运行seed脚本

set -e  # 遇到错误立即退出

echo "========================================"
echo "警告：此操作将删除所有数据库数据！"
echo "========================================"
echo ""
read -p "确定要继续吗？(输入 'yes' 继续): " confirm

if [ "$confirm" != "yes" ]; then
    echo "操作已取消"
    exit 0
fi

echo ""
echo "========================================"
echo "开始重建数据库..."
echo "========================================"

# 检查是否在项目根目录
if [ ! -f "package.json" ]; then
    echo "错误：请在项目根目录执行此脚本"
    exit 1
fi

# 1. 重置数据库
echo "步骤1: 重置数据库..."
npx prisma migrate reset --force
echo "✓ 数据库已重置"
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

# 4. 运行seed脚本
echo "步骤4: 运行seed脚本..."
npx prisma db seed
echo "✓ Seed脚本已执行"
echo ""

# 5. 检查迁移状态
echo "步骤5: 检查迁移状态..."
npx prisma migrate status
echo ""

echo "========================================"
echo "数据库重建完成！"
echo "========================================"
echo ""
echo "下一步："
echo "1. 查看ER图: prisma/erd.svg"
echo "2. 验证数据库数据"
echo ""
