#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

check_feedback_count() {
  local module_id="$1"
  local expected_count="$2"
  local max_retries=15
  local retry_delay=1
  for i in $(seq 1 $max_retries); do
    local module_info=$(api_request GET "/feedback-module/config/$module_id" "$TOKEN")
    local count=$(echo "$module_info" | jq -r '.data.feedbackCount')
    if [ "$count" = "$expected_count" ]; then
      echo "$count"
      return 0
    fi
    sleep $retry_delay
  done
  echo "$count"
  return 1
}

set -e

UID_TAG=$(generate_unique_id)
TEST_EMAIL="${UID_TAG}@example.com"
TEST_PW="test123456"
TEST_USER="${UID_TAG}"
TEST_ROLE="ADMINISTRATOR"

MODULE_NAME="测试模块_$(generate_unique_id)"
MODULE_ID=""
FEEDBACK_1_ID=""
FEEDBACK_2_ID=""

cleanup() {
  if [ -n "$FEEDBACK_2_ID" ] && [ -n "$TOKEN" ]; then
    api_request "DELETE" "/feedback/$FEEDBACK_2_ID" "$TOKEN" > /dev/null 2>&1
  fi
  if [ -n "$FEEDBACK_1_ID" ] && [ -n "$TOKEN" ]; then
    api_request "DELETE" "/feedback/$FEEDBACK_1_ID" "$TOKEN" > /dev/null 2>&1
  fi
  if [ -n "$MODULE_ID" ] && [ -n "$TOKEN" ]; then
    api_request "DELETE" "/feedback-module/config/$MODULE_ID" "$TOKEN" > /dev/null 2>&1
  fi
}
trap cleanup EXIT

print_header "测试意见数量统计功能"

print_step 1 "登录获取 token"
TOKEN=$(ensure_user_and_login "$TEST_EMAIL" "$TEST_PW" "$TEST_USER" "$TEST_ROLE")

if [ -z "$TOKEN" ]; then
  print_failure "登录失败"
  exit 1
fi

print_success "登录成功"

print_step 2 "创建模块配置: $MODULE_NAME"
CREATE_MODULE_RESPONSE=$(api_request POST "/feedback-module/config" "$TOKEN" \
  "{\"name\":\"$MODULE_NAME\",\"description\":\"测试模块描述\",\"isEnabled\":true}")

MODULE_ID=$(echo "$CREATE_MODULE_RESPONSE" | jq -r '.data.id')

if [ "$MODULE_ID" == "null" ] || [ -z "$MODULE_ID" ]; then
  print_failure "创建模块失败"
  echo "$CREATE_MODULE_RESPONSE" | jq '.' 2>/dev/null || echo "$CREATE_MODULE_RESPONSE"
  exit 1
fi

print_success "创建模块成功, ID: $MODULE_ID"

print_step 3 "验证初始意见数量"
MODULE_INFO=$(api_request GET "/feedback-module/config/$MODULE_ID" "$TOKEN")

FEEDBACK_COUNT=$(echo "$MODULE_INFO" | jq -r '.data.feedbackCount')

if [ "$FEEDBACK_COUNT" != "0" ]; then
  print_failure "初始意见数量应为 0, 实际为: $FEEDBACK_COUNT"
  exit 1
fi

print_success "初始意见数量正确: $FEEDBACK_COUNT"

print_step 4 "创建第一条意见"
CREATE_FEEDBACK_1=$(api_request POST "/feedback" "$TOKEN" \
  "{\"content\":\"测试意见内容1\",\"module\":\"$MODULE_NAME\",\"category\":\"BUG_REPORT\",\"priority\":\"HIGH\"}")

FEEDBACK_1_ID=$(echo "$CREATE_FEEDBACK_1" | jq -r '.data.id')

if [ "$FEEDBACK_1_ID" == "null" ] || [ -z "$FEEDBACK_1_ID" ]; then
  print_failure "创建意见失败"
  echo "$CREATE_FEEDBACK_1" | jq '.' 2>/dev/null || echo "$CREATE_FEEDBACK_1"
  exit 1
fi

print_success "创建意见成功, ID: $FEEDBACK_1_ID"

print_step 5 "验证意见数量增加到 1"
FEEDBACK_COUNT=$(check_feedback_count "$MODULE_ID" "1")

if [ "$FEEDBACK_COUNT" != "1" ]; then
  print_failure "意见数量应为 1, 实际为: $FEEDBACK_COUNT"
  exit 1
fi

print_success "意见数量正确: $FEEDBACK_COUNT"

print_step 6 "创建第二条意见"
CREATE_FEEDBACK_2=$(api_request POST "/feedback" "$TOKEN" \
  "{\"content\":\"测试意见内容2\",\"module\":\"$MODULE_NAME\",\"category\":\"FEATURE_REQUEST\",\"priority\":\"MEDIUM\"}")

FEEDBACK_2_ID=$(echo "$CREATE_FEEDBACK_2" | jq -r '.data.id')

if [ "$FEEDBACK_2_ID" == "null" ] || [ -z "$FEEDBACK_2_ID" ]; then
  print_failure "创建意见失败"
  echo "$CREATE_FEEDBACK_2" | jq '.' 2>/dev/null || echo "$CREATE_FEEDBACK_2"
  exit 1
fi

print_success "创建意见成功, ID: $FEEDBACK_2_ID"

print_step 7 "验证意见数量增加到 2"
FEEDBACK_COUNT=$(check_feedback_count "$MODULE_ID" "2")

if [ "$FEEDBACK_COUNT" != "2" ]; then
  print_failure "意见数量应为 2, 实际为: $FEEDBACK_COUNT"
  exit 1
fi

print_success "意见数量正确: $FEEDBACK_COUNT"

print_step 8 "删除第一条意见"
DELETE_RESPONSE=$(api_request DELETE "/feedback/$FEEDBACK_1_ID" "$TOKEN")

print_success "删除意见成功"
FEEDBACK_1_ID=""

print_step 9 "验证意见数量减少到 1"
FEEDBACK_COUNT=$(check_feedback_count "$MODULE_ID" "1")

if [ "$FEEDBACK_COUNT" != "1" ]; then
  print_failure "意见数量应为 1, 实际为: $FEEDBACK_COUNT"
  exit 1
fi

print_success "意见数量正确: $FEEDBACK_COUNT"

print_test_passed "意见数量统计功能测试"
