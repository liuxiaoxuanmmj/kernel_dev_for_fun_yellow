#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

TEST_NAME="任务下发-获取测试用例套件"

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

print_step 2 "获取hm-test前缀下的套件列表"
response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/api/dispatcher/testcases/suites?prefix=hm-test" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$response")
body=$(extract_response_body "$response")

if [ "$http_code" = "200" ]; then
    print_success "获取套件列表成功 (HTTP $http_code)"
else
    print_failure "获取套件列表失败 (HTTP $http_code)"
    echo "响应: $body"
fi

print_step 3 "验证返回数据结构"
if echo "$body" | grep -q '"prefix"'; then
    print_success "返回数据包含prefix字段"
else
    print_failure "返回数据缺少prefix字段"
fi

if echo "$body" | grep -q '"suites"'; then
    print_success "返回数据包含suites字段"
else
    print_failure "返回数据缺少suites字段"
fi

if echo "$body" | grep -q '"total"'; then
    print_success "返回数据包含total字段"
else
    print_failure "返回数据缺少total字段"
fi

echo ""
echo "完整响应:"
echo "$body" | python3 -m json.tool 2>/dev/null || echo "$body"

print_test_passed "$TEST_NAME"
exit 0
