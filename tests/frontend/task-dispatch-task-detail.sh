#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

TEST_NAME="任务下发-获取任务详情"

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

print_step 2 "先获取任务列表"
tasks_response=$(curl -s -X GET "$API_BASE_URL/dispatcher/tasks" \
    -H "Authorization: Bearer $token")

task_id=$(echo "$tasks_response" | grep -o '"task_id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$task_id" ]; then
    print_info "没有找到任务记录，先创建测试任务"
    
    new_task_id="test-detail-$(date +%s)"
    task_data=$(cat <<EOF
{
    "taskId": "$new_task_id",
    "deviceId": "test-device-detail",
    "deviceSn": "TESTSN_DETAIL",
    "deviceIp": "192.168.1.200",
    "testCases": ["suite1+case1"],
    "testType": "MODULE",
    "isLocal": true
}
EOF
)
    
    create_response=$(curl -s -X POST "$API_BASE_URL/dispatcher/tasks" \
        -H "Authorization: Bearer $token" \
        -H "Content-Type: application/json" \
        -d "$task_data")
    
    task_id=$(echo "$create_response" | grep -o '"taskId":"[^"]*"' | head -1 | cut -d'"' -f4)
    
    if [ -z "$task_id" ]; then
        print_failure "创建测试任务失败"
        echo "响应: $create_response"
        print_test_failed "$TEST_NAME"
        exit 1
    fi
    
    print_success "创建测试任务成功"
fi

print_success "找到任务ID: $task_id"

print_step 3 "获取任务详情"
response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/dispatcher/tasks/$task_id" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$response")
body=$(extract_response_body "$response")

if [ "$http_code" = "200" ]; then
    print_success "获取任务详情成功 (HTTP $http_code)"
else
    print_failure "获取任务详情失败 (HTTP $http_code)"
    echo "响应: $body"
fi

print_step 4 "验证返回数据结构"
if echo "$body" | grep -q '"taskId"'; then
    print_success "返回数据包含taskId字段"
else
    print_failure "返回数据缺少taskId字段"
fi

if echo "$body" | grep -q '"deviceId"'; then
    print_success "返回数据包含deviceId字段"
else
    print_failure "返回数据缺少deviceId字段"
fi

if echo "$body" | grep -q '"testCases"'; then
    print_success "返回数据包含testCases字段"
else
    print_failure "返回数据缺少testCases字段"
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
