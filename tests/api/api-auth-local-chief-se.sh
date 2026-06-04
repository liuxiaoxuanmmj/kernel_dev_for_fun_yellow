#!/bin/bash

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

print_header "属地SE用户认证API测试"

PASSED=0
FAILED=0

ADMIN_UID=$(generate_unique_id)
ADMIN_EMAIL="${ADMIN_UID}@example.com"
ADMIN_PW="test123456"
ADMIN_USER="${ADMIN_UID}"

LCSE_UID=$(generate_unique_id)
LCSE_EMAIL="${LCSE_UID}@example.com"
LCSE_PW="test123456"
LCSE_USER="${LCSE_UID}"

cleanup() {
  :
}
trap cleanup EXIT

ADMIN_TOKEN=$(ensure_user_and_login "$ADMIN_EMAIL" "$ADMIN_PW" "$ADMIN_USER" "ADMINISTRATOR")
if [ -z "$ADMIN_TOKEN" ]; then
    print_failure "管理员用户创建/登录失败"
    exit 1
fi

ensure_test_group "$ADMIN_TOKEN" "E2E-LCSE-Group-$(generate_unique_id)" "$ADMIN_EMAIL" "$ADMIN_EMAIL" "$LCSE_EMAIL"

print_step 1 "属地SE用户登录"
LOCAL_CHIEF_SE_TOKEN=$(ensure_user_and_login "$LCSE_EMAIL" "$LCSE_PW" "$LCSE_USER" "LOCAL_CHIEF_SE")

if [ -n "$LOCAL_CHIEF_SE_TOKEN" ]; then
    print_success "属地SE用户登录成功"
    PASSED=$((PASSED + 1))
    
    LOCAL_CHIEF_SE_LOGIN=$(api_request_with_status GET "/auth/me" "$LOCAL_CHIEF_SE_TOKEN")
    LOCAL_CHIEF_SE_BODY=$(extract_response_body "$LOCAL_CHIEF_SE_LOGIN")
    
    if echo "$LOCAL_CHIEF_SE_BODY" | grep -q '"role":"LOCAL_CHIEF_SE"'; then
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

print_step 2 "获取当前用户信息（属地SE）"

if [ -n "$LOCAL_CHIEF_SE_TOKEN" ]; then
    ME_RESPONSE=$(api_request_with_status GET "/auth/me" "$LOCAL_CHIEF_SE_TOKEN")
    HTTP_CODE=$(extract_http_code "$ME_RESPONSE")
    ME_BODY=$(extract_response_body "$ME_RESPONSE")
    
    if [ "$HTTP_CODE" = "200" ]; then
        print_success "获取当前用户信息成功"
        
        if echo "$ME_BODY" | grep -q "LOCAL_CHIEF_SE"; then
            print_success "当前用户信息中包含LOCAL_CHIEF_SE角色"
            PASSED=$((PASSED + 1))
        else
            print_failure "当前用户信息中应包含LOCAL_CHIEF_SE角色"
            FAILED=$((FAILED + 1))
        fi
        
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

echo ""
if [ $FAILED -eq 0 ]; then
    print_test_passed "属地SE用户认证API测试"
    exit 0
else
    echo "测试结果: 通过: $PASSED, 失败: $FAILED"
    print_test_failed "属地SE用户认证API测试"
    exit 1
fi
