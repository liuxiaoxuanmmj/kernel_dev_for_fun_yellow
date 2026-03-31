#!/bin/bash

# 属地SE用户认证API测试脚本
# 测试登录后返回的groups中是否包含LOCAL_CHIEF_SE角色

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

print_header "属地SE用户认证API测试"

# 测试计数器
PASSED=0
FAILED=0

# 属地SE用户登录
print_step 1 "属地SE用户登录"
LOCAL_CHIEF_SE_LOGIN=$(curl -s -X POST "$API_BASE_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"username":"localchiefse@example.com","password":"test123456"}')

if echo "$LOCAL_CHIEF_SE_LOGIN" | grep -q "access_token"; then
    print_success "属地SE用户登录成功"
    PASSED=$((PASSED + 1))
    
    # 检查登录返回的用户信息中包含role字段
    if echo "$LOCAL_CHIEF_SE_LOGIN" | grep -q '"role":"LOCAL_CHIEF_SE"'; then
        print_success "登录返回用户role为LOCAL_CHIEF_SE"
        PASSED=$((PASSED + 1))
    else
        print_failure "登录返回用户role不正确"
        FAILED=$((FAILED + 1))
    fi
else
    print_failure "属地SE用户登录失败"
    FAILED=$((FAILED + 2))
    exit 1
fi

# 获取当前用户信息
print_step 2 "获取当前用户信息（属地SE）"
LOCAL_CHIEF_SE_TOKEN=$(echo "$LOCAL_CHIEF_SE_LOGIN" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)

if [ -n "$LOCAL_CHIEF_SE_TOKEN" ]; then
    ME_RESPONSE=$(api_request_with_status GET "/auth/me" "$LOCAL_CHIEF_SE_TOKEN")
    HTTP_CODE=$(extract_http_code "$ME_RESPONSE")
    ME_BODY=$(extract_response_body "$ME_RESPONSE")
    
    if [ "$HTTP_CODE" = "200" ]; then
        print_success "获取当前用户信息成功"
        
        # 验证groups中包含LOCAL_CHIEF_SE
        if echo "$ME_BODY" | grep -q "LOCAL_CHIEF_SE"; then
            print_success "当前用户信息中包含LOCAL_CHIEF_SE角色"
            PASSED=$((PASSED + 1))
        else
            print_failure "当前用户信息中应包含LOCAL_CHIEF_SE角色"
            FAILED=$((FAILED + 1))
        fi
        
        # 验证角色字段
        if echo "$ME_BODY" | grep -q '"role":"LOCAL_CHIEF_SE"'; then
            print_success "用户role字段为LOCAL_CHIEF_SE"
            PASSED=$((PASSED + 1))
        else
            print_failure "用户role字段不正确"
            FAILED=$((FAILED + 1))
        fi
    else
        print_failure "获取当前用户信息失败: HTTP $HTTP_CODE"
        FAILED=$((FAILED + 2))
    fi
else
    print_failure "无法提取token，跳过后续测试"
    FAILED=$((FAILED + 2))
fi

# 输出测试结果
echo ""
if [ $FAILED -eq 0 ]; then
    print_test_passed "属地SE用户认证API测试"
    exit 0
else
    echo "测试结果: 通过: $PASSED, 失败: $FAILED"
    print_test_failed "属地SE用户认证API测试"
    exit 1
fi
