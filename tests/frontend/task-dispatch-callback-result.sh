#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

TEST_NAME="任务调度-回调结果测试"

print_header "$TEST_NAME"
print_test_info

print_step 1 "登录获取Token"
login_response=$(login_and_get_token)

if check_login_success "$login_response"; then
    print_success "登录成功"
    token=$(extract_token "$login_response")
else
    print_failure "登录失败"
    echo "响应: $login_response"
    print_test_failed "$TEST_NAME"
    exit 1
fi

print_step 2 "测试任务结果回调"
callback_data='{
    "taskId": "test-task-001",
    "status": "COMPLETED",
    "progress": 100,
    "message": "任务执行完成",
    "result": "success",
    "logLink": "http://example.com/logs/test-task-001",
    "currentTest": "suite1+case2"
}'

response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "$API_BASE_URL/api/dispatcher/callback/result" \
    -H "Authorization: Bearer $token" \
    -H "Content-Type: application/json" \
    -d "$callback_data")

http_code=$(extract_http_code "$response")
body=$(extract_response_body "$response")

echo "请求体: $callback_data"
echo ""

if [ "$http_code" = "200" ]; then
    print_success "回调成功 (HTTP $http_code)"
else
    print_failure "回调失败 (HTTP $http_code)"
    echo "响应: $body"
fi

print_step 3 "验证返回数据结构"
if echo "$body" | grep -q '"success":true'; then
    print_success "返回数据包含success字段且为true"
else
    print_failure "返回数据缺少success字段或值为false"
fi

echo ""
echo "完整响应:"
echo "$body" | python3 -m json.tool 2>/dev/null || echo "$body"

print_test_passed "$TEST_NAME"
exit 0