#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

TEST_NAME="任务调度-检测本机HDC设备测试"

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

print_step 2 "检测本机HDC设备"
response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "$API_BASE_URL/api/dispatcher/devices/local" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$response")
body=$(extract_response_body "$response")

echo ""

if [ "$http_code" = "200" ]; then
    print_success "检测设备成功 (HTTP $http_code)"
else
    print_failure "检测设备失败 (HTTP $http_code)"
    echo "响应: $body"
fi

print_step 3 "验证返回数据结构"
if echo "$body" | grep -q '"success":'; then
    print_success "返回数据包含success字段"
else
    print_failure "返回数据缺少success字段"
fi

if echo "$body" | grep -q '"message":'; then
    print_success "返回数据包含message字段"
else
    print_failure "返回数据缺少message字段"
fi

if echo "$body" | grep -q '"devices":'; then
    print_success "返回数据包含devices字段"
else
    print_failure "返回数据缺少devices字段"
fi

echo ""
echo "完整响应:"
echo "$body" | python3 -m json.tool 2>/dev/null || echo "$body"

print_test_passed "$TEST_NAME"
exit 0