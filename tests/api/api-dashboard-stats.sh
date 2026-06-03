#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "仪表盘统计API测试"

print_step 1 "测试HTTP状态码"
HTTP_CODE=$(curl -s -o /tmp/response_body -w "%{http_code}" "${API_BASE_URL}/dashboard/stats")

if [ "$HTTP_CODE" -eq 200 ]; then
  print_success "HTTP状态码: $HTTP_CODE"
else
  print_failure "HTTP状态码: $HTTP_CODE (期望: 200)"
  print_test_failed "仪表盘统计API测试"
  exit 1
fi

print_step 2 "响应数据格式测试"
RESPONSE=$(cat /tmp/response_body)
if echo "$RESPONSE" | jq -e . > /dev/null 2>&1; then
  print_success "响应是有效的JSON格式"
else
  print_failure "响应不是有效的JSON格式"
  print_test_failed "仪表盘统计API测试"
  exit 1
fi

print_step 3 "必要字段测试"
REQUIRED_FIELDS=("userCount" "projectCount" "branchCount" "mrCount" "reviewCount" "buildCount" "testCount" "approvalCount")
ALL_FIELDS_PASS=true

for field in "${REQUIRED_FIELDS[@]}"; do
  if echo "$RESPONSE" | jq -e ".${field}" > /dev/null 2>&1; then
    value=$(echo "$RESPONSE" | jq -r ".${field}")
    print_success "字段 ${field}: ${value}"
  else
    print_failure "缺少必要字段: ${field}"
    ALL_FIELDS_PASS=false
  fi
done

if [ "$ALL_FIELDS_PASS" = true ]; then
  print_success "所有必要字段都存在"
else
  print_failure "部分必要字段缺失"
  print_test_failed "仪表盘统计API测试"
  exit 1
fi

print_step 4 "数据类型测试"
ALL_TYPES_PASS=true

for field in "${REQUIRED_FIELDS[@]}"; do
  value=$(echo "$RESPONSE" | jq -r ".${field}")
  if [[ "$value" =~ ^[0-9]+$ ]]; then
    print_success "${field} 是有效的数字类型: ${value}"
  else
    print_failure "${field} 不是有效的数字类型: ${value}"
    ALL_TYPES_PASS=false
  fi
done

if [ "$ALL_TYPES_PASS" = true ]; then
  print_success "所有字段类型正确"
else
  print_failure "部分字段类型不正确"
  print_test_failed "仪表盘统计API测试"
  exit 1
fi

print_test_passed "仪表盘统计API测试"
exit 0
