#!/bin/bash
# -*- coding: utf-8 -*-
# 测试意见数量统计功能

set -e

BASE_URL="http://localhost:3000/api"
MODULE_NAME="测试模块_$(date +%s)"

echo "=========================================="
echo "测试意见数量统计功能"
echo "=========================================="

# 1. 登录获取 token
echo -e "\n[1] 登录获取 token..."
LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"user1@example.com","password":"test123"}')

TOKEN=$(echo "$LOGIN_RESPONSE" | jq -r '.access_token')

if [ "$TOKEN" == "null" ] || [ -z "$TOKEN" ]; then
  echo "❌ 登录失败"
  echo "$LOGIN_RESPONSE" | jq '.'
  exit 1
fi

echo "✅ 登录成功"

# 2. 创建模块配置
echo -e "\n[2] 创建模块配置: $MODULE_NAME"
CREATE_MODULE_RESPONSE=$(curl -s -X POST "$BASE_URL/feedback-module/config" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"name\":\"$MODULE_NAME\",\"description\":\"测试模块描述\",\"isEnabled\":true}")

MODULE_ID=$(echo "$CREATE_MODULE_RESPONSE" | jq -r '.data.id')

if [ "$MODULE_ID" == "null" ] || [ -z "$MODULE_ID" ]; then
  echo "❌ 创建模块失败"
  echo "$CREATE_MODULE_RESPONSE" | jq '.'
  exit 1
fi

echo "✅ 创建模块成功, ID: $MODULE_ID"

# 3. 验证初始意见数量为 0
echo -e "\n[3] 验证初始意见数量..."
MODULE_INFO=$(curl -s -X GET "$BASE_URL/feedback-module/config/$MODULE_ID" \
  -H "Authorization: Bearer $TOKEN")

FEEDBACK_COUNT=$(echo "$MODULE_INFO" | jq -r '.data.feedbackCount')

if [ "$FEEDBACK_COUNT" != "0" ]; then
  echo "❌ 初始意见数量应为 0, 实际为: $FEEDBACK_COUNT"
  exit 1
fi

echo "✅ 初始意见数量正确: $FEEDBACK_COUNT"

# 4. 创建第一条意见
echo -e "\n[4] 创建第一条意见..."
CREATE_FEEDBACK_1=$(curl -s -X POST "$BASE_URL/feedback" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"content\":\"测试意见内容1\",\"module\":\"$MODULE_NAME\",\"category\":\"BUG_REPORT\",\"priority\":\"HIGH\"}")

FEEDBACK_1_ID=$(echo "$CREATE_FEEDBACK_1" | jq -r '.data.id')

if [ "$FEEDBACK_1_ID" == "null" ] || [ -z "$FEEDBACK_1_ID" ]; then
  echo "❌ 创建意见失败"
  echo "$CREATE_FEEDBACK_1" | jq '.'
  exit 1
fi

echo "✅ 创建意见成功, ID: $FEEDBACK_1_ID"

# 5. 验证意见数量增加到 1
echo -e "\n[5] 验证意见数量增加到 1..."
sleep 1  # 等待数据库更新
MODULE_INFO=$(curl -s -X GET "$BASE_URL/feedback-module/config/$MODULE_ID" \
  -H "Authorization: Bearer $TOKEN")

FEEDBACK_COUNT=$(echo "$MODULE_INFO" | jq -r '.data.feedbackCount')

if [ "$FEEDBACK_COUNT" != "1" ]; then
  echo "❌ 意见数量应为 1, 实际为: $FEEDBACK_COUNT"
  exit 1
fi

echo "✅ 意见数量正确: $FEEDBACK_COUNT"

# 6. 创建第二条意见
echo -e "\n[6] 创建第二条意见..."
CREATE_FEEDBACK_2=$(curl -s -X POST "$BASE_URL/feedback" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{\"content\":\"测试意见内容2\",\"module\":\"$MODULE_NAME\",\"category\":\"FEATURE_REQUEST\",\"priority\":\"MEDIUM\"}")

FEEDBACK_2_ID=$(echo "$CREATE_FEEDBACK_2" | jq -r '.data.id')

if [ "$FEEDBACK_2_ID" == "null" ] || [ -z "$FEEDBACK_2_ID" ]; then
  echo "❌ 创建意见失败"
  echo "$CREATE_FEEDBACK_2" | jq '.'
  exit 1
fi

echo "✅ 创建意见成功, ID: $FEEDBACK_2_ID"

# 7. 验证意见数量增加到 2
echo -e "\n[7] 验证意见数量增加到 2..."
sleep 1
MODULE_INFO=$(curl -s -X GET "$BASE_URL/feedback-module/config/$MODULE_ID" \
  -H "Authorization: Bearer $TOKEN")

FEEDBACK_COUNT=$(echo "$MODULE_INFO" | jq -r '.data.feedbackCount')

if [ "$FEEDBACK_COUNT" != "2" ]; then
  echo "❌ 意见数量应为 2, 实际为: $FEEDBACK_COUNT"
  exit 1
fi

echo "✅ 意见数量正确: $FEEDBACK_COUNT"

# 8. 删除第一条意见
echo -e "\n[8] 删除第一条意见..."
DELETE_RESPONSE=$(curl -s -X DELETE "$BASE_URL/feedback/$FEEDBACK_1_ID" \
  -H "Authorization: Bearer $TOKEN")

echo "✅ 删除意见成功"

# 9. 验证意见数量减少到 1
echo -e "\n[9] 验证意见数量减少到 1..."
sleep 1
MODULE_INFO=$(curl -s -X GET "$BASE_URL/feedback-module/config/$MODULE_ID" \
  -H "Authorization: Bearer $TOKEN")

FEEDBACK_COUNT=$(echo "$MODULE_INFO" | jq -r '.data.feedbackCount')

if [ "$FEEDBACK_COUNT" != "1" ]; then
  echo "❌ 意见数量应为 1, 实际为: $FEEDBACK_COUNT"
  exit 1
fi

echo "✅ 意见数量正确: $FEEDBACK_COUNT"

# 10. 清理测试数据
echo -e "\n[10] 清理测试数据..."
curl -s -X DELETE "$BASE_URL/feedback/$FEEDBACK_2_ID" \
  -H "Authorization: Bearer $TOKEN" > /dev/null

curl -s -X DELETE "$BASE_URL/feedback-module/config/$MODULE_ID" \
  -H "Authorization: Bearer $TOKEN" > /dev/null

echo "✅ 清理完成"

echo -e "\n=========================================="
echo "✅ 所有测试通过!"
echo "=========================================="
