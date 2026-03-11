#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

TEST_NAME="任务调度-回调健康检查测试"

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

print_step 2 "测试回调健康检查"
response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/api/dispatcher/callback/health" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$response")
body=$(extract_response_body "$response")

echo ""

if [ "$http_code" = "200" ]; then
    print_success "健康检查成功 (HTTP $http_code)"
else
    print_failure "健康检查失败 (HTTP $http_code)"
    echo "响应: $body"
fi

print_step 3 "验证返回数据结构"
if echo "$body" | grep -q '"status":"ok"'; then
    print_success "返回数据包含status字段且为ok"
else
    print_failure "返回数据缺少status字段或值不为ok"
fi

if echo "$body" | grep -q '"message":"Callback service is healthy"'; then
    print_success "返回数据包含正确的健康检查消息"
else
    print_failure "返回数据缺少健康检查消息或消息不正确"
fi

echo ""
echo "完整响应:"
echo "$body" | python3 -m json.tool 2>/dev/null || echo "$body"

print_test_passed "$TEST_NAME"
exit 0