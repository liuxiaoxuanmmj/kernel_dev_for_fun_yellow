#!/bin/bash
# -*- coding: utf-8 -*-

# 清理意见箱测试数据脚本

set -e

echo "========================================"
echo "清理意见箱测试数据"
echo "========================================"
echo ""

# 数据库连接信息
DB_HOST="localhost"
DB_PORT="5432"
DB_USER="postgres"
DB_PASS="postgres"
DB_NAME="kernel_quality_db"

echo "步骤1: 查看当前测试数据"
echo "----------------------------------------"

# 查看测试模块配置
echo "测试模块配置:"
PGPASSWORD=$DB_PASS psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c \
  "SELECT id, name, created_at FROM feedback_module_config WHERE name LIKE '测试模块%' ORDER BY id;"

# 查看测试意见
echo ""
echo "测试意见:"
PGPASSWORD=$DB_PASS psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c \
  "SELECT id, module, created_at FROM feedback WHERE module LIKE '测试模块%' ORDER BY id;"

echo ""
echo "步骤2: 清理测试数据"
echo "----------------------------------------"

# 删除测试意见的操作日志
PGPASSWORD=$DB_PASS psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c \
  "DELETE FROM feedback_operation_log WHERE feedback_id IN (SELECT id FROM feedback WHERE module LIKE '测试模块%');"

# 删除测试意见
PGPASSWORD=$DB_PASS psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c \
  "DELETE FROM feedback WHERE module LIKE '测试模块%';"

# 删除测试模块的责任人
PGPASSWORD=$DB_PASS psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c \
  "DELETE FROM feedback_module_owner WHERE module_id IN (SELECT id FROM feedback_module_config WHERE name LIKE '测试模块%');"

# 删除测试模块配置
PGPASSWORD=$DB_PASS psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -c \
  "DELETE FROM feedback_module_config WHERE name LIKE '测试模块%';"

echo ""
echo "步骤3: 验证清理结果"
echo "----------------------------------------"

# 查看剩余的测试数据
REMAINING_MODULES=$(PGPASSWORD=$DB_PASS psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -t -c \
  "SELECT COUNT(*) FROM feedback_module_config WHERE name LIKE '测试模块%';")

REMAINING_FEEDBACKS=$(PGPASSWORD=$DB_PASS psql -h $DB_HOST -p $DB_PORT -U $DB_USER -d $DB_NAME -t -c \
  "SELECT COUNT(*) FROM feedback WHERE module LIKE '测试模块%';")

echo "剩余测试模块配置: $(echo $REMAINING_MODULES | xargs)"
echo "剩余测试意见: $(echo $REMAINING_FEEDBACKS | xargs)"

echo ""
echo "========================================"
echo "清理完成!"
echo "========================================"
