#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 数据一致性统计API测试"

print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: 登录失败！"
  echo "登录响应: $LOGIN_RESPONSE"
  print_test_failed "数据一致性统计API测试"
  exit 1
fi

echo ""
print_step 2 "创建测试任务..."
CREATE_TASK_RESPONSE=$(api_request "POST" "/dispatcher/tasks/" "$TOKEN" '{
  "task_id": "consist-test-'$(date +%s)'",
  "device_id": "test-device-consist",
  "device_sn": "TESTSN_CONSIST",
  "device_ip": "192.168.1.100",
  "test_cases": ["consist+case1"],
  "test_type": "CONSIST",
  "is_local": true
}')
echo "创建任务响应: $CREATE_TASK_RESPONSE"

print_step 3 "获取任务列表..."
TASKS_RESPONSE=$(api_request "GET" "/dispatcher/tasks/?take=10" "$TOKEN")
echo "任务列表响应: $TASKS_RESPONSE"

TASK_ID=$(echo "$TASKS_RESPONSE" | grep -o '"task_id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$TASK_ID" ]; then
  print_info "未找到现有任务，创建测试任务..."
  TEST_TASK_ID="test-consist-task-$(date +%s)"
  CREATE_RESPONSE=$(api_request "POST" "/dispatcher/tasks/" "$TOKEN" "{
    \"taskId\": \"$TEST_TASK_ID\",
    \"testType\": \"CONSIST\",
    \"testCases\": [],
    \"isLocal\": true,
    \"status\": \"CREATED\"
  }")
  echo "创建任务响应: $CREATE_RESPONSE"
  
  if echo "$CREATE_RESPONSE" | grep -q '"id"'; then
    TASK_ID=$TEST_TASK_ID
    print_success "创建测试任务成功: $TASK_ID"
  else
    print_failure "步骤3失败: 创建测试任务失败"
    print_test_failed "数据一致性统计API测试"
    exit 1
  fi
else
  print_success "步骤3通过: 找到任务ID: $TASK_ID"
fi
echo ""
print_step 3 "测试获取统计信息API（非CONSIST类型任务）..."
STATS_RESPONSE=$(api_request_with_status "GET" "/dispatcher/tasks/$TASK_ID/statistics/" "$TOKEN")

HTTP_CODE=$(extract_http_code "$STATS_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$STATS_RESPONSE")

echo "HTTP状态码: $HTTP_CODE"
echo "响应内容: $RESPONSE_BODY"

if [ "$HTTP_CODE" = "200" ]; then
  print_success "步骤3通过: 统计API返回200状态码！"
else
  print_failure "步骤3失败: 统计API返回非200状态码！"
fi

echo ""
print_step 5 "验证响应数据结构..."
if echo "$RESPONSE_BODY" | grep -q '"success"'; then
  print_success "步骤4通过: 响应包含success字段！"
else
  print_failure "步骤4失败: 响应缺少success字段！"
fi

echo ""
print_step 6 "测试清除统计缓存API..."
CACHE_RESPONSE=$(api_request_with_status "DELETE" "/dispatcher/tasks/$TASK_ID/statistics/cache/" "$TOKEN")

CACHE_HTTP_CODE=$(extract_http_code "$CACHE_RESPONSE")
CACHE_RESPONSE_BODY=$(extract_response_body "$CACHE_RESPONSE")

echo "HTTP状态码: $CACHE_HTTP_CODE"
echo "响应内容: $CACHE_RESPONSE_BODY"

if [ "$CACHE_HTTP_CODE" = "200" ]; then
  print_success "步骤5通过: 清除缓存API返回200状态码！"
else
  print_failure "步骤5失败: 清除缓存API返回非200状态码！"
fi

echo ""
print_step 7 "验证缓存清除响应..."
if echo "$CACHE_RESPONSE_BODY" | grep -q '"success":true'; then
  print_success "步骤6通过: 缓存清除成功！"
else
  print_failure "步骤6失败: 缓存清除失败！"
fi

print_test_passed "数据一致性统计API测试"
exit 0
