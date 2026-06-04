#!/bin/bash

set -e

source "$(dirname "$0")/../common.sh"

RESULT_FILE="$(dirname "$0")/../results/feedback-module.out"

print_header "意见箱模块测试"

UID_TAG=$(generate_unique_id)
TEST_EMAIL="${UID_TAG}@example.com"
TEST_PW="test123456"
TEST_USER="${UID_TAG}"
TEST_ROLE="ADMINISTRATOR"

MODULE_ID=""
FEEDBACK_ID=""

cleanup() {
  if [ -n "$FEEDBACK_ID" ] && [ -n "$TOKEN" ]; then
    api_request "DELETE" "/feedback/$FEEDBACK_ID" "$TOKEN" > /dev/null 2>&1
  fi
  if [ -n "$MODULE_ID" ] && [ -n "$TOKEN" ]; then
    api_request "DELETE" "/feedback-module/config/$MODULE_ID" "$TOKEN" > /dev/null 2>&1
  fi
}
trap cleanup EXIT

: > "$RESULT_FILE"

print_step 1 "登录获取Token"
TOKEN=$(ensure_user_and_login "$TEST_EMAIL" "$TEST_PW" "$TEST_USER" "$TEST_ROLE")

if [ -z "$TOKEN" ]; then
  print_failure "登录失败"
  echo "登录失败" >> "$RESULT_FILE"
  exit 1
fi

print_success "登录成功"
echo "登录成功" >> "$RESULT_FILE"

print_step 2 "获取模块配置列表"
MODULES_RESPONSE=$(api_request "GET" "/feedback-module/config" "$TOKEN")

MODULES_COUNT=$(echo "$MODULES_RESPONSE" | jq 'length' 2>/dev/null || echo "0")

print_success "获取模块配置列表成功 (共 $MODULES_COUNT 个模块)"
echo "模块配置列表: $MODULES_RESPONSE" >> "$RESULT_FILE"

print_step 3 "创建模块配置"
MODULE_NAME="测试模块_$(generate_unique_id)"
CREATE_MODULE_RESPONSE=$(api_request "POST" "/feedback-module/config" "$TOKEN" \
  "{\"name\":\"$MODULE_NAME\",\"description\":\"这是一个测试模块\",\"sortOrder\":1,\"isEnabled\":true}")

MODULE_ID=$(echo "$CREATE_MODULE_RESPONSE" | jq -r '.data.id')

if [ -z "$MODULE_ID" ] || [ "$MODULE_ID" = "null" ]; then
  print_failure "创建模块配置失败"
  echo "创建失败: $CREATE_MODULE_RESPONSE" >> "$RESULT_FILE"
  exit 1
fi

print_success "创建模块配置成功 (ID: $MODULE_ID)"
echo "创建模块: $CREATE_MODULE_RESPONSE" >> "$RESULT_FILE"

print_step 4 "创建意见"
CREATE_FEEDBACK_RESPONSE=$(api_request "POST" "/feedback" "$TOKEN" \
  "{\"content\":\"这是一条测试意见\",\"priority\":\"MEDIUM\",\"category\":\"BUG_REPORT\",\"module\":\"$MODULE_NAME\"}")

FEEDBACK_ID=$(echo "$CREATE_FEEDBACK_RESPONSE" | jq -r '.data.id')

if [ -z "$FEEDBACK_ID" ] || [ "$FEEDBACK_ID" = "null" ]; then
  print_failure "创建意见失败"
  echo "创建失败: $CREATE_FEEDBACK_RESPONSE" >> "$RESULT_FILE"
  exit 1
fi

print_success "创建意见成功 (ID: $FEEDBACK_ID)"
echo "创建意见: $CREATE_FEEDBACK_RESPONSE" >> "$RESULT_FILE"

print_step 5 "尝试删除有意见的模块 (应该失败)"
DELETE_RESPONSE=$(api_request_with_status "DELETE" "/feedback-module/config/$MODULE_ID" "$TOKEN")
HTTP_CODE=$(extract_http_code "$DELETE_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$DELETE_RESPONSE")

if [ "$HTTP_CODE" = "400" ]; then
  print_success "正确阻止删除有意见的模块 (HTTP 400)"
  echo "删除被阻止: $RESPONSE_BODY" >> "$RESULT_FILE"
else
  print_failure "应该阻止删除但未阻止 (HTTP $HTTP_CODE)"
  echo "删除响应: $DELETE_RESPONSE" >> "$RESULT_FILE"
fi

print_step 6 "删除意见"
DELETE_FEEDBACK_RESPONSE=$(api_request_with_status "DELETE" "/feedback/$FEEDBACK_ID" "$TOKEN")
HTTP_CODE=$(extract_http_code "$DELETE_FEEDBACK_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "删除意见成功"
  echo "意见已删除" >> "$RESULT_FILE"
  FEEDBACK_ID=""
else
  print_failure "删除意见失败 (HTTP $HTTP_CODE)"
  echo "删除失败: $DELETE_FEEDBACK_RESPONSE" >> "$RESULT_FILE"
fi

print_step 7 "删除模块配置 (应该成功)"
DELETE_MODULE_RESPONSE=$(api_request_with_status "DELETE" "/feedback-module/config/$MODULE_ID" "$TOKEN")
HTTP_CODE=$(extract_http_code "$DELETE_MODULE_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "删除模块配置成功"
  echo "模块已删除" >> "$RESULT_FILE"
  MODULE_ID=""
else
  print_failure "删除模块配置失败 (HTTP $HTTP_CODE)"
  echo "删除失败: $DELETE_MODULE_RESPONSE" >> "$RESULT_FILE"
  exit 1
fi

print_step 8 "获取统计报表"
STATS_RESPONSE=$(api_request "GET" "/feedback-module/config/statistics" "$TOKEN")

STATS_COUNT=$(echo "$STATS_RESPONSE" | jq 'length' 2>/dev/null || echo "0")

print_success "获取统计报表成功 (共 $STATS_COUNT 个模块统计)"
echo "统计报表: $STATS_RESPONSE" >> "$RESULT_FILE"

echo ""
echo "========================================"
print_success "意见箱模块测试完成"
echo "========================================"
echo ""
echo "测试结果已保存到: $RESULT_FILE"

exit 0
