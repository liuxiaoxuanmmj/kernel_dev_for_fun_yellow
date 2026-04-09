#!/bin/bash

# 数据库重建一键式脚本
# 用途：重置数据库、重新应用所有迁移、运行seed脚本
# 新增：备份和恢复AIAgentTask表数据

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

# 备份目录
BACKUP_DIR="./prisma/backups"
BACKUP_FILE="$BACKUP_DIR/ai_agent_task_backup_$(date +%Y%m%d_%H%M%S).sql"

# 创建备份目录
mkdir -p $BACKUP_DIR

# 1. 备份AIAgentTask表数据
echo "步骤0: 备份AIAgentTask表数据..."
if [ -f .env ]; then
    # 直接从.env文件中读取DATABASE_URL，避免source导致的问题
    DATABASE_URL=$(grep "^DATABASE_URL=" .env | cut -d'=' -f2-)

    if [ -n "$DATABASE_URL" ]; then
        # 解析DATABASE_URL的各个部分
        DB_HOST=$(echo $DATABASE_URL | sed -n 's/.*@\([^:]*\):.*/\1/p')
        DB_PORT=$(echo $DATABASE_URL | sed -n 's/.*:\([0-9]*\)\/.*/\1/p')
        DB_USER=$(echo $DATABASE_URL | sed -n 's/.*:\/\/\([^:]*\):.*/\1/p')
        DB_PASS=$(echo $DATABASE_URL | sed -n 's/.*:\/\/[^:]*:\([^@]*\)@.*/\1/p')
        DB_NAME=$(echo $DATABASE_URL | sed -n 's/.*\/\([^?]*\).*/\1/p')

        # 使用pg_dump导出AIAgentTask表数据
        PGPASSWORD=$DB_PASS \
        pg_dump -h $DB_HOST \
                -p $DB_PORT \
                -U $DB_USER \
                -d $DB_NAME \
                -t "ai_agent_task" \
                --data-only \
                --column-inserts \
                > $BACKUP_FILE 2>&1

        if [ -s $BACKUP_FILE ]; then
            echo "✓ AIAgentTask表数据已备份到: $BACKUP_FILE"
        else
            echo "⚠ 警告：AIAgentTask表为空或备份失败，将继续执行"
            BACKUP_FILE=""
        fi
    else
        echo "⚠ 警告：.env文件中未找到DATABASE_URL，无法备份数据，将继续执行"
        BACKUP_FILE=""
    fi
else
    echo "⚠ 警告：未找到.env文件，无法备份数据，将继续执行"
    BACKUP_FILE=""
fi
echo ""

# 2. 重置数据库
echo "步骤1: 重置数据库..."
npx prisma migrate reset --force --skip-seed --schema $SCHEMA_PATH
echo "✓ 数据库已重置"
echo ""

# 3. 生成Prisma Client & 生成ER图
echo "步骤2: 生成Prisma Client & 生成ER图"
npx prisma generate  --schema $SCHEMA_PATH
echo "✓ Prisma Client已生成"
echo ""

# 4. 同步schema到数据库（处理没有迁移文件的新表）
echo "步骤3: 同步schema到数据库..."
npx prisma db push --schema $SCHEMA_PATH
echo "✓ Schema已同步"
echo ""

# 5. 运行seed脚本
echo "步骤4: 运行seed脚本..."
npx prisma db seed --schema $SCHEMA_PATH
echo "✓ Seed脚本已执行"
echo ""

# 6. 恢复AIAgentTask表数据
echo "步骤5: 恢复AIAgentTask表数据..."
if [ -n "$BACKUP_FILE" ] && [ -f "$BACKUP_FILE" ]; then
    # 直接从.env文件中读取DATABASE_URL
    DATABASE_URL=$(grep "^DATABASE_URL=" .env | cut -d'=' -f2-)

    if [ -n "$DATABASE_URL" ]; then
        # 解析DATABASE_URL的各个部分
        DB_HOST=$(echo $DATABASE_URL | sed -n 's/.*@\([^:]*\):.*/\1/p')
        DB_PORT=$(echo $DATABASE_URL | sed -n 's/.*:\([0-9]*\)\/.*/\1/p')
        DB_USER=$(echo $DATABASE_URL | sed -n 's/.*:\/\/\([^:]*\):.*/\1/p')
        DB_PASS=$(echo $DATABASE_URL | sed -n 's/.*:\/\/[^:]*:\([^@]*\)@.*/\1/p')
        DB_NAME=$(echo $DATABASE_URL | sed -n 's/.*\/\([^?]*\).*/\1/p')

        # 使用psql恢复数据
        PGPASSWORD=$DB_PASS \
        psql -h $DB_HOST \
             -p $DB_PORT \
             -U $DB_USER \
             -d $DB_NAME \
             -f $BACKUP_FILE > /dev/null 2>&1

        echo "✓ AIAgentTask表数据已恢复"
    else
        echo "⚠ 警告：.env文件中未找到DATABASE_URL，无法恢复数据"
    fi
else
    echo "⚠ 跳过数据恢复（无备份文件）"
fi
echo ""

# 7. 检查迁移状态
echo "步骤6: 检查迁移状态..."
npx prisma migrate status --schema $SCHEMA_PATH
echo ""

echo "========================================"
echo "数据库重建完成！"
echo "========================================"
echo ""
echo "下一步："
echo "1. 查看ER图: prisma/erd.svg"
echo "2. 验证数据库数据"
echo "3. AIAgentTask表数据已保留（如有备份）"
echo ""
