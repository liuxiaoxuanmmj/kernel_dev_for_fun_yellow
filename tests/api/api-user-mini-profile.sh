#!/bin/bash

# 用户简要信息API测试脚本
# 测试 GET /users/:email/mini-profile 接口

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

print_header "用户简要信息API测试"
print_test_info

# 测试计数器
PASSED=0
FAILED=0

# 获取token
print_step 1 "获取认证token"
LOGIN_RESPONSE=$(login_and_get_token)
TOKEN=$(extract_token "$LOGIN_RESPONSE")

if [ -z "$TOKEN" ]; then
    print_failure "登录失败，无法获取token"
    exit 1
fi
print_success "成功获取token"

# 获取用户简要信息
print_step 2 "获取用户简要信息"
PROFILE_RESPONSE=$(api_request_with_status GET "/users/testuser@example.com/mini-profile" "$TOKEN")
HTTP_CODE=$(extract_http_code "$PROFILE_RESPONSE")
PROFILE_BODY=$(extract_response_body "$PROFILE_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
    print_success "获取用户简要信息成功"
    PASSED=$((PASSED + 1))
    
    # 验证返回结构
    if echo "$PROFILE_BODY" | grep -q "email"; then
        print_success "返回结果包含email字段"
        PASSED=$((PASSED + 1))
    else
        print_failure "返回结果缺少email字段"
        FAILED=$((FAILED + 1))
    fi
    
    if echo "$PROFILE_BODY" | grep -q "username"; then
        print_success "返回结果包含username字段"
        PASSED=$((PASSED + 1))
    else
        print_failure "返回结果缺少username字段"
        FAILED=$((FAILED + 1))
    fi
    
    if echo "$PROFILE_BODY" | grep -q "id"; then
        print_success "返回结果包含id字段"
        PASSED=$((PASSED + 1))
    else
        print_failure "返回结果缺少id字段"
        FAILED=$((FAILED + 1))
    fi
    
    if echo "$PROFILE_BODY" | grep -q "role"; then
        print_success "返回结果包含role字段"
        PASSED=$((PASSED + 1))
    else
        print_failure "返回结果缺少role字段"
        FAILED=$((FAILED + 1))
    fi
    
    if echo "$PROFILE_BODY" | grep -q "groups"; then
        print_success "返回结果包含groups字段"
        PASSED=$((PASSED + 1))
    else
        print_failure "返回结果缺少groups字段"
        FAILED=$((FAILED + 1))
    fi
else
    print_failure "获取用户简要信息失败: HTTP $HTTP_CODE"
    FAILED=$((FAILED + 6))
fi

# 获取属地SE用户的简要信息
print_step 3 "获取属地SE用户的简要信息"
LCSE_PROFILE_RESPONSE=$(api_request_with_status GET "/users/localchiefse@example.com/mini-profile" "$TOKEN")
HTTP_CODE=$(extract_http_code "$LCSE_PROFILE_RESPONSE")
LCSE_PROFILE_BODY=$(extract_response_body "$LCSE_PROFILE_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
    print_success "获取属地SE用户简要信息成功"
    
    # 验证角色
    if echo "$LCSE_PROFILE_BODY" | grep -q '"role":"LOCAL_CHIEF_SE"'; then
        print_success "返回结果role为LOCAL_CHIEF_SE"
        PASSED=$((PASSED + 1))
    else
        print_failure "返回结果role不正确"
        FAILED=$((FAILED + 1))
    fi
else
    print_failure "获取属地SE用户简要信息失败: HTTP $HTTP_CODE"
    FAILED=$((FAILED + 1))
fi

# 获取不存在用户的简要信息
print_step 4 "获取不存在用户的简要信息"
NOT_EXIST_RESPONSE=$(api_request_with_status GET "/users/notexist999@example.com/mini-profile" "$TOKEN")
HTTP_CODE=$(extract_http_code "$NOT_EXIST_RESPONSE")

if [ "$HTTP_CODE" = "404" ]; then
    print_success "获取不存在用户返回404"
    PASSED=$((PASSED + 1))
else
    print_failure "获取不存在用户应返回404，但返回: HTTP $HTTP_CODE"
    FAILED=$((FAILED + 1))
fi

# 输出测试结果
echo ""
if [ $FAILED -eq 0 ]; then
    print_test_passed "用户简要信息API测试"
    exit 0
else
    echo "测试结果: 通过: $PASSED, 失败: $FAILED"
    print_test_failed "用户简要信息API测试"
    exit 1
fi
