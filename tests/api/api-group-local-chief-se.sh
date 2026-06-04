#!/bin/bash

# 责任组属地SE功能API测试脚本
# 测试内容：创建/更新/查询责任组时属地SE字段的处理

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

print_header "责任组属地SE功能API测试"
print_test_info

# 测试计数器
PASSED=0
FAILED=0

# 获取token
print_step 1 "获取认证token"
TOKEN=$(ensure_user_and_login "testuser@example.com" "test123456" "testuser" "ADMINISTRATOR")

if [ -z "$TOKEN" ]; then
    print_failure "登录失败，无法获取token"
    exit 1
fi
print_success "成功获取token"

ensure_required_users "$TOKEN"

SE_USER_TOKEN=$(ensure_user_and_login "seuser@example.com" "test123456" "seuser" "SE")

LOCAL_CHIEF_SE_EMAIL="localchiefse@example.com"
SE_EMAIL="seuser@example.com"
PL_EMAIL="pluser@example.com"

# 创建测试责任组（带属地SE）
print_step 2 "创建责任组_带属地SE"
CREATE_RESPONSE=$(api_request_with_status POST "/groups" "$TOKEN" "{
    \"name\": \"属地SE测试组-$(date +%s)\",
    \"plId\": \"$PL_EMAIL\",
    \"seId\": \"$SE_EMAIL\",
    \"localChiefSeId\": \"$LOCAL_CHIEF_SE_EMAIL\",
    \"description\": \"测试属地SE功能\"
}")

HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE")
CREATE_BODY=$(extract_response_body "$CREATE_RESPONSE")

if [ "$HTTP_CODE" = "201" ] || [ "$HTTP_CODE" = "200" ]; then
    print_success "创建责任组成功"
    GROUP_ID=$(echo "$CREATE_BODY" | grep -o '"id":"[0-9]*"' | head -1 | cut -d'"' -f4)
    PASSED=$((PASSED + 1))
else
    print_failure "创建责任组失败: HTTP $HTTP_CODE"
    echo "$CREATE_BODY"
    FAILED=$((FAILED + 1))
    exit 1
fi

# 验证创建的责任组包含属地SE
print_step 3 "验证创建的责任组包含属地SE"
if echo "$CREATE_BODY" | grep -q "localChiefSe"; then
    print_success "返回结果包含localChiefSe字段"
    PASSED=$((PASSED + 1))
else
    print_failure "返回结果缺少localChiefSe字段"
    FAILED=$((FAILED + 1))
fi

if echo "$CREATE_BODY" | grep -q "$LOCAL_CHIEF_SE_EMAIL"; then
    print_success "返回结果包含正确的属地SE邮箱"
    PASSED=$((PASSED + 1))
else
    print_failure "返回结果属地SE邮箱不正确"
    FAILED=$((FAILED + 1))
fi

# 查询责任组详情_包含属地SE
print_step 4 "查询责任组详情_包含属地SE"
GET_RESPONSE=$(api_request_with_status GET "/groups/$GROUP_ID" "$TOKEN")
HTTP_CODE=$(extract_http_code "$GET_RESPONSE")
GET_BODY=$(extract_response_body "$GET_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
    print_success "查询责任组详情成功"
    if echo "$GET_BODY" | grep -q "localChiefSe"; then
        print_success "详情包含属地SE信息"
        PASSED=$((PASSED + 1))
    else
        print_failure "详情缺少属地SE信息"
        FAILED=$((FAILED + 1))
    fi
else
    print_failure "查询责任组详情失败: HTTP $HTTP_CODE"
    FAILED=$((FAILED + 1))
fi

# 更新责任组_修改属地SE
print_step 5 "更新责任组_修改属地SE"
UPDATE_RESPONSE=$(api_request_with_status PATCH "/groups/$GROUP_ID" "$TOKEN" "{
    \"localChiefSeId\": \"testuser@example.com\"
}")
HTTP_CODE=$(extract_http_code "$UPDATE_RESPONSE")
UPDATE_BODY=$(extract_response_body "$UPDATE_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
    print_success "更新属地SE成功"
    PASSED=$((PASSED + 1))
else
    print_failure "更新属地SE失败: HTTP $HTTP_CODE"
    echo "$UPDATE_BODY"
    FAILED=$((FAILED + 1))
fi

# 更新责任组_清空属地SE
print_step 6 "更新责任组_清空属地SE"
UPDATE_RESPONSE=$(api_request_with_status PATCH "/groups/$GROUP_ID" "$TOKEN" "{
    \"localChiefSeId\": null
}")
HTTP_CODE=$(extract_http_code "$UPDATE_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
    print_success "清空属地SE成功"
    PASSED=$((PASSED + 1))
else
    print_failure "清空属地SE失败: HTTP $HTTP_CODE"
    FAILED=$((FAILED + 1))
fi

# 创建时属地SE用户不存在
print_step 7 "创建责任组_属地SE不存在"
CREATE_FAIL_RESPONSE=$(api_request_with_status POST "/groups" "$TOKEN" "{
    \"name\": \"属地SE测试组失败-$(date +%s)\",
    \"localChiefSeId\": \"notexist@example.com\"
}")
HTTP_CODE=$(extract_http_code "$CREATE_FAIL_RESPONSE")

if [ "$HTTP_CODE" = "404" ]; then
    print_success "创建时属地SE不存在返回404"
    PASSED=$((PASSED + 1))
else
    print_failure "创建时属地SE不存在应返回404，但返回: HTTP $HTTP_CODE"
    FAILED=$((FAILED + 1))
fi

# 搜索候选用户
print_step 8 "搜索候选用户"
SEARCH_RESPONSE=$(api_request_with_status GET "/groups/search-candidates?keyword=test&page=1&pageSize=20" "$TOKEN")
HTTP_CODE=$(extract_http_code "$SEARCH_RESPONSE")
SEARCH_BODY=$(extract_response_body "$SEARCH_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
    print_success "搜索候选用户成功"
    if echo "$SEARCH_BODY" | grep -q "data"; then
        print_success "返回结果包含data字段"
        PASSED=$((PASSED + 1))
    else
        print_failure "返回结果缺少data字段"
        FAILED=$((FAILED + 1))
    fi
else
    print_failure "搜索候选用户失败: HTTP $HTTP_CODE"
    FAILED=$((FAILED + 1))
fi

# 搜索候选用户_返回所有角色
print_step 9 "搜索候选用户_返回所有角色"
SEARCH_ALL_RESPONSE=$(api_request_with_status GET "/groups/search-candidates?page=1&pageSize=100" "$TOKEN")
SEARCH_ALL_BODY=$(extract_response_body "$SEARCH_ALL_RESPONSE")

HAS_DEVELOPER=$(echo "$SEARCH_ALL_BODY" | grep -o '"role":"DEVELOPER"' | wc -l)
HAS_SE=$(echo "$SEARCH_ALL_BODY" | grep -o '"role":"SE"' | wc -l)
HAS_LCSE=$(echo "$SEARCH_ALL_BODY" | grep -o '"role":"LOCAL_CHIEF_SE"' | wc -l)

if [ "$HAS_DEVELOPER" -gt 0 ] && [ "$HAS_SE" -gt 0 ] && [ "$HAS_LCSE" -gt 0 ]; then
    print_success "搜索结果包含DEVELOPER、SE、LOCAL_CHIEF_SE角色"
    PASSED=$((PASSED + 1))
else
    print_failure "搜索结果缺少某些角色: DEVELOPER=$HAS_DEVELOPER, SE=$HAS_SE, LOCAL_CHIEF_SE=$HAS_LCSE"
    FAILED=$((FAILED + 1))
fi

# [2026-04-28] 修正测试预期：属地SE是组的属性(localChiefSeId)，不属于groupmember成员，
# 成员列表(getMembers)只返回PL+SE+普通成员，不自动包含属地SE，也不返回isLocalChiefSE标记。
# 获取责任组成员_验证属地SE不在成员列表中
print_step 10 "获取责任组成员_验证属地SE不在成员列表中"
# 先创建一个带属地SE的组
CREATE_FOR_MEMBERS=$(api_request_with_status POST "/groups" "$TOKEN" "{
    \"name\": \"成员测试组-$(date +%s)\",
    \"plId\": \"$PL_EMAIL\",
    \"seId\": \"$SE_EMAIL\",
    \"localChiefSeId\": \"$LOCAL_CHIEF_SE_EMAIL\"
}")
MEMBER_GROUP_ID=$(extract_response_body "$CREATE_FOR_MEMBERS" | grep -o '"id":"[0-9]*"' | head -1 | cut -d'"' -f4)

MEMBERS_RESPONSE=$(api_request_with_status GET "/groups/$MEMBER_GROUP_ID/members" "$TOKEN")
HTTP_CODE=$(extract_http_code "$MEMBERS_RESPONSE")
MEMBERS_BODY=$(extract_response_body "$MEMBERS_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
    print_success "获取成员列表成功"
    if echo "$MEMBERS_BODY" | grep -q "isLocalChiefSE"; then
        # [2026-04-28] 后端设计：成员列表不返回isLocalChiefSE标记
        print_failure "成员列表不应包含isLocalChiefSE标记（属地SE是组属性，不在成员列表中展示）"
        FAILED=$((FAILED + 1))
    else
        print_success "成员列表正确不包含isLocalChiefSE标记（属地SE是组属性，不通过成员列表返回）"
        PASSED=$((PASSED + 1))
    fi
else
    print_failure "获取成员列表失败: HTTP $HTTP_CODE"
    FAILED=$((FAILED + 1))
fi

# 属地SE权限测试 - 登录属地SE用户
print_step 11 "属地SE权限测试 - 登录属地SE用户"
LOCAL_CHIEF_SE_LOGIN=$(curl -s -X POST "$API_BASE_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"username":"localchiefse@example.com","password":"test123456"}')
LOCAL_CHIEF_SE_TOKEN=$(echo "$LOCAL_CHIEF_SE_LOGIN" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)

if [ -n "$LOCAL_CHIEF_SE_TOKEN" ]; then
    print_success "属地SE用户登录成功"
    PASSED=$((PASSED + 1))
else
    print_failure "属地SE用户登录失败"
    FAILED=$((FAILED + 1))
fi

# [2026-04-28] 修正测试预期：属地SE是组的属性/负责人角色，不具备管理权限，
# 无论是否是自己担任属地SE的组，都应返回403。
# 属地SE不能管理责任组（包括自己担任属地SE的组）
print_step 12 "属地SE不能管理责任组（包括自己担任属地SE的组）"
if [ -n "$LOCAL_CHIEF_SE_TOKEN" ] && [ -n "$MEMBER_GROUP_ID" ]; then
    UPDATE_BY_LCSE=$(api_request_with_status PATCH "/groups/$MEMBER_GROUP_ID" "$LOCAL_CHIEF_SE_TOKEN" "{
        \"description\": \"由属地SE更新\"
    }")
    HTTP_CODE=$(extract_http_code "$UPDATE_BY_LCSE")
    
    if [ "$HTTP_CODE" = "403" ]; then
        print_success "属地SE不能管理责任组（返回403，符合权限设计）"
        PASSED=$((PASSED + 1))
    else
        print_failure "属地SE管理组应返回403，但实际返回: HTTP $HTTP_CODE"
        FAILED=$((FAILED + 1))
    fi
else
    print_failure "跳过测试：缺少token或groupId"
    FAILED=$((FAILED + 1))
fi

# 属地SE不能管理其他组
print_step 13 "属地SE不能管理其他组"
if [ -n "$LOCAL_CHIEF_SE_TOKEN" ] && [ -n "$GROUP_ID" ]; then
    # 先确认GROUP_ID的组属地SE不是localchiefse
    GROUP_INFO=$(api_request GET "/groups/$GROUP_ID" "$TOKEN")
    
    # 尝试更新
    UPDATE_OTHER=$(api_request_with_status PATCH "/groups/$GROUP_ID" "$LOCAL_CHIEF_SE_TOKEN" "{
        \"description\": \"尝试更新其他组\"
    }")
    HTTP_CODE=$(extract_http_code "$UPDATE_OTHER")
    
    if [ "$HTTP_CODE" = "403" ]; then
        print_success "属地SE不能管理其他组（返回403）"
        PASSED=$((PASSED + 1))
    else
        print_failure "属地SE管理其他组应返回403，但返回: HTTP $HTTP_CODE"
        FAILED=$((FAILED + 1))
    fi
else
    print_failure "跳过测试：缺少token或groupId"
    FAILED=$((FAILED + 1))
fi

# SE不能管理属地SE的组
print_step 14 "SE不能管理属地SE的组"
SE_LOGIN=$(curl -s -X POST "$API_BASE_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"username":"seuser@example.com","password":"test123456"}')
SE_TOKEN=$(echo "$SE_LOGIN" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)

# 创建一个SE不是seuser的组（只有属地SE，SE是其他人）
SE_TEST_GROUP=$(api_request_with_status POST "/groups" "$TOKEN" "{
    \"name\": \"SE权限测试组-$(date +%s)\",
    \"plId\": \"$PL_EMAIL\",
    \"seId\": \"testuser@example.com\",
    \"localChiefSeId\": \"$LOCAL_CHIEF_SE_EMAIL\"
}")
SE_TEST_GROUP_ID=$(extract_response_body "$SE_TEST_GROUP" | grep -o '"id":"[0-9]*"' | head -1 | cut -d'"' -f4)

if [ -n "$SE_TOKEN" ] && [ -n "$SE_TEST_GROUP_ID" ]; then
    UPDATE_BY_SE=$(api_request_with_status PATCH "/groups/$SE_TEST_GROUP_ID" "$SE_TOKEN" "{
        \"description\": \"SE尝试更新属地SE组\"
    }")
    HTTP_CODE=$(extract_http_code "$UPDATE_BY_SE")
    
    if [ "$HTTP_CODE" = "403" ]; then
        print_success "SE不能管理属地SE的组（返回403）"
        PASSED=$((PASSED + 1))
    else
        print_failure "SE管理属地SE组应返回403，但返回: HTTP $HTTP_CODE"
        FAILED=$((FAILED + 1))
    fi
else
    print_failure "跳过测试：缺少SE token或groupId"
    FAILED=$((FAILED + 1))
fi

# 清理测试数据
print_step 15 "清理测试数据"
if [ -n "$GROUP_ID" ]; then
    api_request DELETE "/groups/$GROUP_ID" "$TOKEN" > /dev/null 2>&1 || true
fi
if [ -n "$MEMBER_GROUP_ID" ]; then
    api_request DELETE "/groups/$MEMBER_GROUP_ID" "$TOKEN" > /dev/null 2>&1 || true
fi
if [ -n "$SE_TEST_GROUP_ID" ]; then
    api_request DELETE "/groups/$SE_TEST_GROUP_ID" "$TOKEN" > /dev/null 2>&1 || true
fi
print_success "测试数据已清理"

# 输出测试结果
echo ""
if [ $FAILED -eq 0 ]; then
    print_test_passed "责任组属地SE功能API测试"
    exit 0
else
    echo "测试结果: 通过: $PASSED, 失败: $FAILED"
    print_test_failed "责任组属地SE功能API测试"
    exit 1
fi
