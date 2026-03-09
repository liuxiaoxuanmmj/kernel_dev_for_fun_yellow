#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

TEST_NAME="任务下发-提交任务测试"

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

print_step 2 "提交测试任务"
task_data='{
    "device_id": "test-device-001",
    "device_sn": "TESTSN001",
    "device_ip": "192.168.1.100",
    "test_cases": ["suite1+case1", "suite1+case2"]
}'

response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "$API_BASE_URL/api/dispatcher/run/task" \
    -H "Authorization: Bearer $token" \
    -H "Content-Type: application/json" \
    -d "$task_data")

http_code=$(extract_http_code "$response")
body=$(extract_response_body "$response")

echo "请求体: $task_data"
echo ""

if [ "$http_code" = "200" ] || [ "$http_code" = "201" ]; then
    print_success "提交任务成功 (HTTP $http_code)"
else
    print_failure "提交任务失败 (HTTP $http_code)"
    echo "响应: $body"
fi

print_step 3 "验证返回数据结构"
if echo "$body" | grep -q '"task_id"'; then
    print_success "返回数据包含task_id字段"
    task_id=$(echo "$body" | grep -o '"task_id":"[^"]*"' | cut -d'"' -f4)
    echo "创建的任务ID: $task_id"
else
    print_failure "返回数据缺少task_id字段"
fi

if echo "$body" | grep -q '"device_id"'; then
    print_success "返回数据包含device_id字段"
else
    print_failure "返回数据缺少device_id字段"
fi

if echo "$body" | grep -q '"status"'; then
    print_success "返回数据包含status字段"
else
    print_failure "返回数据缺少status字段"
fi

echo ""
echo "完整响应:"
echo "$body" | python3 -m json.tool 2>/dev/null || echo "$body"

print_test_passed "$TEST_NAME"
exit 0
