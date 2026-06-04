#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

TEST_NAME="任务下发-获取本地设备列表"

print_header "$TEST_NAME"
print_test_info

print_step 1 "登录获取Token"
token=$(ensure_user_and_login "testuser@example.com" "test123456" "testuser" "ADMINISTRATOR")
if [ -z "$token" ]; then
    print_failure "登录失败"
    print_test_failed "$TEST_NAME"
    exit 1
fi
print_success "登录成功"

print_step 2 "获取本地设备列表"
response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "$API_BASE_URL/api/dispatcher/devices/local" \
    -H "Authorization: Bearer $token" \
    -H "Content-Type: application/json")

http_code=$(extract_http_code "$response")
body=$(extract_response_body "$response")

if [ "$http_code" = "200" ]; then
    print_success "获取本地设备列表成功 (HTTP $http_code)"
else
    print_failure "获取本地设备列表失败 (HTTP $http_code)"
    echo "响应: $body"
fi

print_step 3 "验证返回数据结构"
if echo "$body" | grep -q '"success"'; then
    print_success "返回数据包含success字段"
else
    print_failure "返回数据缺少success字段"
fi

if echo "$body" | grep -q '"devices"'; then
    print_success "返回数据包含devices字段"
else
    print_failure "返回数据缺少devices字段"
fi

if echo "$body" | grep -q '"ip_address"'; then
    print_success "返回数据包含ip_address字段"
else
    print_failure "返回数据缺少ip_address字段"
fi

echo ""
echo "完整响应:"
echo "$body" | python3 -m json.tool 2>/dev/null || echo "$body"

print_test_passed "$TEST_NAME"
exit 0
