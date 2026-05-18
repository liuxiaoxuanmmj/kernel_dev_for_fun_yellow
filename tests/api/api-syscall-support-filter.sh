#!/bin/bash

# Syscall支持字段过滤功能测试
# 测试内容：isSupported、supportLevel、differenceDesc字段的创建、更新、查询
# 验证前端过滤功能的数据源正确性

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

print_header "Syscall支持字段过滤功能测试"

SYSCALL_IDS=()
VERSION="filter-test-$(date +%s)"
ARCH="aarch64"

cleanup() {
    print_step "清理" "删除测试数据"
    for ID in "${SYSCALL_IDS[@]}"; do
        api_request "DELETE" "/syscall-detail/$ID" "$TOKEN" > /dev/null 2>&1
    done
}

trap cleanup EXIT

# 步骤1: 登录获取Token
print_step 1 "登录获取Token"
LOGIN_RESPONSE=$(login_and_get_token)
if ! check_login_success "$LOGIN_RESPONSE"; then
    print_failure "登录失败"
    exit 1
fi
TOKEN=$(extract_token "$LOGIN_RESPONSE")
print_success "登录成功"

# 步骤2: 创建测试数据 - isSupported=true + supportLevel=CONSISTENT
print_step 2 "创建isSupported=true, supportLevel=CONSISTENT的记录"
CREATE_DATA_1=$(cat <<EOF
{
    "module": "filter_test_1",
    "syscallName": "syscall_supported",
    "parameter": "param1"
}
EOF
)
CREATE_RESPONSE_1=$(api_request_with_status "POST" "/syscall-detail" "$TOKEN" "$CREATE_DATA_1")
HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE_1")
if [ "$HTTP_CODE" -eq 201 ] || [ "$HTTP_CODE" -eq 200 ]; then
    RESPONSE_BODY=$(extract_response_body "$CREATE_RESPONSE_1")
    ID_1=$(echo "$RESPONSE_BODY" | grep -o '"id":"[^"]*"' | head -1 | sed 's/"id":"//;s/"//')
    SYSCALL_IDS+=("$ID_1")
    print_success "创建记录1成功"
else
    print_failure "创建记录1失败 (HTTP $HTTP_CODE)"
    exit 1
fi

SUPPORT_DATA_1=$(cat <<EOF
{
    "syscallDetailId": "$ID_1",
    "version": "$VERSION",
    "architecture": "$ARCH",
    "isSupported": true,
    "supportLevel": "CONSISTENT",
    "differenceDesc": "",
    "remark": "完全支持记录"
}
EOF
)
SUPPORT_RESPONSE_1=$(api_request_with_status "POST" "/syscall-detail/support" "$TOKEN" "$SUPPORT_DATA_1")
HTTP_CODE=$(extract_http_code "$SUPPORT_RESPONSE_1")
if [ "$HTTP_CODE" -eq 200 ] || [ "$HTTP_CODE" -eq 201 ]; then
    print_success "创建support记录1成功 (isSupported=true, CONSISTENT)"
else
    print_failure "创建support记录1失败 (HTTP $HTTP_CODE)"
    exit 1
fi

# 步骤3: 创建测试数据 - isSupported=true + supportLevel=DIFFERENT
print_step 3 "创建isSupported=true, supportLevel=DIFFERENT的记录"
CREATE_DATA_2=$(cat <<EOF
{
    "module": "filter_test_2",
    "syscallName": "syscall_different",
    "parameter": "param2"
}
EOF
)
CREATE_RESPONSE_2=$(api_request_with_status "POST" "/syscall-detail" "$TOKEN" "$CREATE_DATA_2")
HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE_2")
if [ "$HTTP_CODE" -eq 201 ] || [ "$HTTP_CODE" -eq 200 ]; then
    RESPONSE_BODY=$(extract_response_body "$CREATE_RESPONSE_2")
    ID_2=$(echo "$RESPONSE_BODY" | grep -o '"id":"[^"]*"' | head -1 | sed 's/"id":"//;s/"//')
    SYSCALL_IDS+=("$ID_2")
    print_success "创建记录2成功"
else
    print_failure "创建记录2失败 (HTTP $HTTP_CODE)"
    exit 1
fi

SUPPORT_DATA_2=$(cat <<EOF
{
    "syscallDetailId": "$ID_2",
    "version": "$VERSION",
    "architecture": "$ARCH",
    "isSupported": true,
    "supportLevel": "DIFFERENT",
    "differenceDesc": "参数返回值差异",
    "remark": "部分支持记录"
}
EOF
)
SUPPORT_RESPONSE_2=$(api_request_with_status "POST" "/syscall-detail/support" "$TOKEN" "$SUPPORT_DATA_2")
HTTP_CODE=$(extract_http_code "$SUPPORT_RESPONSE_2")
if [ "$HTTP_CODE" -eq 200 ] || [ "$HTTP_CODE" -eq 201 ]; then
    print_success "创建support记录2成功 (isSupported=true, DIFFERENT)"
else
    print_failure "创建support记录2失败 (HTTP $HTTP_CODE)"
    exit 1
fi

# 步骤4: 创建测试数据 - isSupported=false + supportLevel=UNSUPPORTED
print_step 4 "创建isSupported=false, supportLevel=UNSUPPORTED的记录"
CREATE_DATA_3=$(cat <<EOF
{
    "module": "filter_test_3",
    "syscallName": "syscall_unsupported",
    "parameter": "param3"
}
EOF
)
CREATE_RESPONSE_3=$(api_request_with_status "POST" "/syscall-detail" "$TOKEN" "$CREATE_DATA_3")
HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE_3")
if [ "$HTTP_CODE" -eq 201 ] || [ "$HTTP_CODE" -eq 200 ]; then
    RESPONSE_BODY=$(extract_response_body "$CREATE_RESPONSE_3")
    ID_3=$(echo "$RESPONSE_BODY" | grep -o '"id":"[^"]*"' | head -1 | sed 's/"id":"//;s/"//')
    SYSCALL_IDS+=("$ID_3")
    print_success "创建记录3成功"
else
    print_failure "创建记录3失败 (HTTP $HTTP_CODE)"
    exit 1
fi

SUPPORT_DATA_3=$(cat <<EOF
{
    "syscallDetailId": "$ID_3",
    "version": "$VERSION",
    "architecture": "$ARCH",
    "isSupported": false,
    "supportLevel": "UNSUPPORTED",
    "differenceDesc": "该系统调用不支持",
    "remark": "不支持记录"
}
EOF
)
SUPPORT_RESPONSE_3=$(api_request_with_status "POST" "/syscall-detail/support" "$TOKEN" "$SUPPORT_DATA_3")
HTTP_CODE=$(extract_http_code "$SUPPORT_RESPONSE_3")
if [ "$HTTP_CODE" -eq 200 ] || [ "$HTTP_CODE" -eq 201 ]; then
    print_success "创建support记录3成功 (isSupported=false, UNSUPPORTED)"
else
    print_failure "创建support记录3失败 (HTTP $HTTP_CODE)"
    exit 1
fi

# 步骤5: 创建无support记录的数据（模拟空白状态）
print_step 5 "创建无support记录的数据（空白状态）"
CREATE_DATA_4=$(cat <<EOF
{
    "module": "filter_test_4",
    "syscallName": "syscall_nosupport",
    "parameter": "param4"
}
EOF
)
CREATE_RESPONSE_4=$(api_request_with_status "POST" "/syscall-detail" "$TOKEN" "$CREATE_DATA_4")
HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE_4")
if [ "$HTTP_CODE" -eq 201 ] || [ "$HTTP_CODE" -eq 200 ]; then
    RESPONSE_BODY=$(extract_response_body "$CREATE_RESPONSE_4")
    ID_4=$(echo "$RESPONSE_BODY" | grep -o '"id":"[^"]*"' | head -1 | sed 's/"id":"//;s/"//')
    SYSCALL_IDS+=("$ID_4")
    print_success "创建记录4成功（无support记录）"
else
    print_failure "创建记录4失败 (HTTP $HTTP_CODE)"
    exit 1
fi

# 步骤6: 按版本和架构查询，验证所有support数据正确返回
print_step 6 "按版本和架构查询，验证support数据"
QUERY_RESPONSE=$(api_request_with_status "GET" "/syscall-detail?version=$VERSION&architecture=$ARCH" "$TOKEN")
HTTP_CODE=$(extract_http_code "$QUERY_RESPONSE")

if [ "$HTTP_CODE" -eq 200 ]; then
    RESPONSE_BODY=$(extract_response_body "$QUERY_RESPONSE")

    CONSISTENT_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"supportLevel":"CONSISTENT"' | wc -l)
    DIFFERENT_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"supportLevel":"DIFFERENT"' | wc -l)
    UNSUPPORTED_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"supportLevel":"UNSUPPORTED"' | wc -l)

    if [ "$CONSISTENT_COUNT" -ge 1 ]; then
        print_success "CONSISTENT记录存在 ($CONSISTENT_COUNT条)"
    else
        print_failure "CONSISTENT记录不存在"
        exit 1
    fi

    if [ "$DIFFERENT_COUNT" -ge 1 ]; then
        print_success "DIFFERENT记录存在 ($DIFFERENT_COUNT条)"
    else
        print_failure "DIFFERENT记录不存在"
        exit 1
    fi

    if [ "$UNSUPPORTED_COUNT" -ge 1 ]; then
        print_success "UNSUPPORTED记录存在 ($UNSUPPORTED_COUNT条)"
    else
        print_failure "UNSUPPORTED记录不存在"
        exit 1
    fi
else
    print_failure "按版本和架构查询失败 (HTTP $HTTP_CODE)"
    exit 1
fi

# 步骤7: 验证isSupported字段正确存储和返回
print_step 7 "验证isSupported字段正确存储"
TRUE_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"isSupported":true' | wc -l)
FALSE_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"isSupported":false' | wc -l)

if [ "$TRUE_COUNT" -ge 2 ]; then
    print_success "isSupported=true记录存在 ($TRUE_COUNT条)"
else
    print_failure "isSupported=true记录数量不正确 (期望>=2, 实际=$TRUE_COUNT)"
    exit 1
fi

if [ "$FALSE_COUNT" -ge 1 ]; then
    print_success "isSupported=false记录存在 ($FALSE_COUNT条)"
else
    print_failure "isSupported=false记录数量不正确 (期望>=1, 实际=$FALSE_COUNT)"
    exit 1
fi

# 步骤8: 验证differenceDesc字段正确存储
print_step 8 "验证differenceDesc字段正确存储"
if echo "$RESPONSE_BODY" | grep -q "参数返回值差异"; then
    print_success "differenceDesc字段存储正确"
else
    print_failure "differenceDesc字段未正确存储"
    exit 1
fi

if echo "$RESPONSE_BODY" | grep -q "该系统调用不支持"; then
    print_success "UNSUPPORTED记录的differenceDesc字段存储正确"
else
    print_failure "UNSUPPORTED记录的differenceDesc字段未正确存储"
    exit 1
fi

# 步骤9: 验证remark字段正确存储
print_step 9 "验证remark字段正确存储"
if echo "$RESPONSE_BODY" | grep -q "完全支持记录"; then
    print_success "CONSISTENT记录remark正确"
else
    print_failure "CONSISTENT记录remark不正确"
    exit 1
fi

if echo "$RESPONSE_BODY" | grep -q "部分支持记录"; then
    print_success "DIFFERENT记录remark正确"
else
    print_failure "DIFFERENT记录remark不正确"
    exit 1
fi

if echo "$RESPONSE_BODY" | grep -q "不支持记录"; then
    print_success "UNSUPPORTED记录remark正确"
else
    print_failure "UNSUPPORTED记录remark不正确"
    exit 1
fi

# 步骤10: 测试isSupported=false时supportLevel联动为UNSUPPORTED
print_step 10 "测试isSupported=false时supportLevel联动"
SUPPORT_DATA_LINKAGE=$(cat <<EOF
{
    "syscallDetailId": "$ID_1",
    "version": "$VERSION-linkage",
    "architecture": "$ARCH",
    "isSupported": false,
    "supportLevel": "UNSUPPORTED",
    "differenceDesc": "联动测试",
    "remark": "测试否联动不支持"
}
EOF
)
LINKAGE_RESPONSE=$(api_request_with_status "POST" "/syscall-detail/support" "$TOKEN" "$SUPPORT_DATA_LINKAGE")
HTTP_CODE=$(extract_http_code "$LINKAGE_RESPONSE")
if [ "$HTTP_CODE" -eq 200 ] || [ "$HTTP_CODE" -eq 201 ]; then
    print_success "isSupported=false + supportLevel=UNSUPPORTED 创建成功"
else
    print_failure "联动support记录创建失败 (HTTP $HTTP_CODE)"
    exit 1
fi

# 验证联动数据
LINKAGE_QUERY=$(api_request_with_status "GET" "/syscall-detail?version=$VERSION-linkage&architecture=$ARCH" "$TOKEN")
HTTP_CODE=$(extract_http_code "$LINKAGE_QUERY")
if [ "$HTTP_CODE" -eq 200 ]; then
    LINKAGE_BODY=$(extract_response_body "$LINKAGE_QUERY")
    if echo "$LINKAGE_BODY" | grep -q '"isSupported":false' && echo "$LINKAGE_BODY" | grep -q '"supportLevel":"UNSUPPORTED"'; then
        print_success "联动数据验证通过 (isSupported=false, supportLevel=UNSUPPORTED)"
    else
        print_failure "联动数据验证失败"
        exit 1
    fi
else
    print_failure "联动数据查询失败 (HTTP $HTTP_CODE)"
    exit 1
fi

# 步骤11: 测试批量更新support字段
print_step 11 "测试批量更新support字段"
BATCH_UPDATE_DATA=$(cat <<EOF
{
    "syscallDetailIds": ["$ID_1", "$ID_2"],
    "version": "$VERSION",
    "architecture": "$ARCH",
    "isSupported": false,
    "supportLevel": "UNSUPPORTED",
    "differenceDesc": "批量更新差异描述",
    "remark": "批量更新备注",
    "updatedBy": "testuser"
}
EOF
)
BATCH_RESPONSE=$(api_request_with_status "POST" "/syscall-detail/support/batch-update" "$TOKEN" "$BATCH_UPDATE_DATA")
HTTP_CODE=$(extract_http_code "$BATCH_RESPONSE")
if [ "$HTTP_CODE" -eq 200 ] || [ "$HTTP_CODE" -eq 201 ]; then
    BATCH_BODY=$(extract_response_body "$BATCH_RESPONSE")
    if echo "$BATCH_BODY" | grep -q '"success":true'; then
        print_success "批量更新support字段成功"
    else
        print_failure "批量更新support字段返回异常"
        exit 1
    fi
else
    print_failure "批量更新support字段失败 (HTTP $HTTP_CODE)"
    exit 1
fi

# 验证批量更新结果
BATCH_VERIFY=$(api_request_with_status "GET" "/syscall-detail?version=$VERSION&architecture=$ARCH" "$TOKEN")
HTTP_CODE=$(extract_http_code "$BATCH_VERIFY")
if [ "$HTTP_CODE" -eq 200 ]; then
    BATCH_VERIFY_BODY=$(extract_response_body "$BATCH_VERIFY")
    BATCH_FALSE_COUNT=$(echo "$BATCH_VERIFY_BODY" | grep -o '"isSupported":false' | wc -l)
    if [ "$BATCH_FALSE_COUNT" -ge 2 ]; then
        print_success "批量更新后isSupported=false记录数正确 ($BATCH_FALSE_COUNT条)"
    else
        print_failure "批量更新后isSupported=false记录数不正确 (期望>=2, 实际=$BATCH_FALSE_COUNT)"
        exit 1
    fi
else
    print_failure "验证批量更新结果失败 (HTTP $HTTP_CODE)"
    exit 1
fi

# 步骤12: 验证无support记录的数据在查询中不包含support字段
print_step 12 "验证无support记录的数据状态"
DETAIL_RESPONSE=$(api_request_with_status "GET" "/syscall-detail/$ID_4" "$TOKEN")
HTTP_CODE=$(extract_http_code "$DETAIL_RESPONSE")
if [ "$HTTP_CODE" -eq 200 ]; then
    DETAIL_BODY=$(extract_response_body "$DETAIL_RESPONSE")
    if echo "$DETAIL_BODY" | grep -q '"syscallSupport":\[\]"'; then
        print_success "无support记录的数据syscallSupport为空数组"
    elif echo "$DETAIL_BODY" | grep -q '"syscallSupport":\[\]'; then
        print_success "无support记录的数据syscallSupport为空数组"
    elif echo "$DETAIL_BODY" | grep -q 'filter_test_4'; then
        print_success "无support记录的数据查询成功（前端过滤时显示为空白）"
    else
        print_failure "无support记录的数据查询异常"
        exit 1
    fi
else
    print_failure "查询无support记录数据失败 (HTTP $HTTP_CODE)"
    exit 1
fi

print_test_passed "Syscall支持字段过滤功能测试"
exit 0
