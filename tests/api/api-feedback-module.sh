#!/bin/bash
# -*- coding: utf-8 -*-

# 意见箱模块测试用例
# 测试意见箱的CRUD操作、模块配置、统计报表等功能

set -e

# 导入公共函数
source "$(dirname "$0")/../common.sh"

# 测试结果文件
RESULT_FILE="$(dirname "$0")/../results/feedback-module.out"

# 初始化测试
print_header "意见箱模块测试"

# 清理旧的测试数据
echo "清理旧的测试数据..."
PGPASSWORD=postgres psql -h localhost -U postgres -d kernel_quality_db > /dev/null 2>&1 << 'EOF'
DELETE FROM feedback_operation_log WHERE feedback_id IN (SELECT id FROM feedback WHERE module LIKE '测试模块%');
DELETE FROM feedback WHERE module LIKE '测试模块%';
DELETE FROM feedback_module_owner WHERE module_id IN (SELECT id FROM feedback_module_config WHERE name LIKE '测试模块%');
DELETE FROM feedback_module_config WHERE name LIKE '测试模块%';
EOF
echo "清理完成"
echo ""

# 清空结果文件
: > "$RESULT_FILE"

# ==================== 1. 登录获取Token ====================
print_step 1 "登录获取Token"
LOGIN_RESPONSE=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"$TEST_USERNAME\",\"password\":\"$TEST_PASSWORD\"}")

TOKEN=$(extract_token "$LOGIN_RESPONSE")

if [ -z "$TOKEN" ]; then
  print_failure "登录失败"
  echo "登录失败: $LOGIN_RESPONSE" >> "$RESULT_FILE"
  exit 1
fi

print_success "登录成功"
echo "登录成功" >> "$RESULT_FILE"

# ==================== 2. 获取模块配置列表 ====================
print_step 2 "获取模块配置列表"
MODULES_RESPONSE=$(curl -s -X GET http://localhost:3000/api/feedback-module/config \
  -H "Authorization: Bearer $TOKEN")

MODULES_COUNT=$(echo "$MODULES_RESPONSE" | jq 'length')

print_success "获取模块配置列表成功 (共 $MODULES_COUNT 个模块)"
echo "模块配置列表: $MODULES_RESPONSE" >> "$RESULT_FILE"

# ==================== 3. 创建模块配置 ====================
print_step 3 "创建模块配置"
MODULE_NAME="测试模块_$(date +%s)"
CREATE_MODULE_RESPONSE=$(curl -s -X POST http://localhost:3000/api/feedback-module/config \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "'"$MODULE_NAME"'",
    "description": "这是一个测试模块",
    "sortOrder": 1,
    "isEnabled": true
  }')

MODULE_ID=$(echo "$CREATE_MODULE_RESPONSE" | jq -r '.data.id')

if [ -z "$MODULE_ID" ] || [ "$MODULE_ID" = "null" ]; then
  print_failure "创建模块配置失败"
  echo "创建失败: $CREATE_MODULE_RESPONSE" >> "$RESULT_FILE"
  exit 1
fi

print_success "创建模块配置成功 (ID: $MODULE_ID)"
echo "创建模块: $CREATE_MODULE_RESPONSE" >> "$RESULT_FILE"

# ==================== 4. 创建意见 ====================
print_step 4 "创建意见"
CREATE_FEEDBACK_RESPONSE=$(curl -s -X POST http://localhost:3000/api/feedback \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "content": "这是一条测试意见",
    "priority": "MEDIUM",
    "category": "BUG_REPORT",
    "module": "'"$MODULE_NAME"'"
  }')

FEEDBACK_ID=$(echo "$CREATE_FEEDBACK_RESPONSE" | jq -r '.data.id')

if [ -z "$FEEDBACK_ID" ] || [ "$FEEDBACK_ID" = "null" ]; then
  print_failure "创建意见失败"
  echo "创建失败: $CREATE_FEEDBACK_RESPONSE" >> "$RESULT_FILE"
  exit 1
fi

print_success "创建意见成功 (ID: $FEEDBACK_ID)"
echo "创建意见: $CREATE_FEEDBACK_RESPONSE" >> "$RESULT_FILE"

# ==================== 5. 尝试删除有意见的模块 (应该失败) ====================
print_step 5 "尝试删除有意见的模块 (应该失败)"
DELETE_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X DELETE \
  "http://localhost:3000/api/feedback-module/config/$MODULE_ID" \
  -H "Authorization: Bearer $TOKEN")

HTTP_CODE=$(echo "$DELETE_RESPONSE" | grep "HTTP_CODE:" | cut -d':' -f2)
RESPONSE_BODY=$(echo "$DELETE_RESPONSE" | sed '/HTTP_CODE:/d')

if [ "$HTTP_CODE" = "400" ]; then
  print_success "正确阻止删除有意见的模块 (HTTP 400)"
  echo "删除被阻止: $RESPONSE_BODY" >> "$RESULT_FILE"
else
  print_failure "应该阻止删除但未阻止 (HTTP $HTTP_CODE)"
  echo "删除响应: $DELETE_RESPONSE" >> "$RESULT_FILE"
fi

# ==================== 6. 删除意见 ====================
print_step 6 "删除意见"
DELETE_FEEDBACK_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X DELETE \
  "http://localhost:3000/api/feedback/$FEEDBACK_ID" \
  -H "Authorization: Bearer $TOKEN")

HTTP_CODE=$(echo "$DELETE_FEEDBACK_RESPONSE" | grep "HTTP_CODE:" | cut -d':' -f2)

if [ "$HTTP_CODE" = "200" ]; then
  print_success "删除意见成功"
  echo "意见已删除" >> "$RESULT_FILE"
else
  print_failure "删除意见失败 (HTTP $HTTP_CODE)"
  echo "删除失败: $DELETE_FEEDBACK_RESPONSE" >> "$RESULT_FILE"
fi

# ==================== 7. 删除模块配置 (应该成功) ====================
print_step 7 "删除模块配置 (应该成功)"
DELETE_MODULE_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X DELETE \
  "http://localhost:3000/api/feedback-module/config/$MODULE_ID" \
  -H "Authorization: Bearer $TOKEN")

HTTP_CODE=$(echo "$DELETE_MODULE_RESPONSE" | grep "HTTP_CODE:" | cut -d':' -f2)

if [ "$HTTP_CODE" = "200" ]; then
  print_success "删除模块配置成功"
  echo "模块已删除" >> "$RESULT_FILE"
else
  print_failure "删除模块配置失败 (HTTP $HTTP_CODE)"
  echo "删除失败: $DELETE_MODULE_RESPONSE" >> "$RESULT_FILE"
  exit 1
fi

# ==================== 8. 获取统计报表 ====================
print_step 8 "获取统计报表"
STATS_RESPONSE=$(curl -s -X GET "http://localhost:3000/api/feedback-module/config/statistics" \
  -H "Authorization: Bearer $TOKEN")

STATS_COUNT=$(echo "$STATS_RESPONSE" | jq 'length')

print_success "获取统计报表成功 (共 $STATS_COUNT 个模块统计)"
echo "统计报表: $STATS_RESPONSE" >> "$RESULT_FILE"

# ==================== 测试总结 ====================
echo ""
echo "========================================"
print_success "意见箱模块测试完成"
echo "========================================"
echo ""
echo "测试结果已保存到: $RESULT_FILE"

exit 0
