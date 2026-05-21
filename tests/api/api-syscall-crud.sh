#!/bin/bash

# Syscall详情CRUD功能测试
# 测试内容：创建、查询、更新、删除syscall详情记录

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

print_header "Syscall详情CRUD功能测试"

# 测试数据
TEST_MODULE="test_module_$(date +%s)"
TEST_SYSCALL="test_syscall"
TEST_PARAMETER="test_parameter"

# 清理函数
cleanup() {
    if [ ! -z "$SYSCALL_ID" ]; then
        print_step "清理测试数据" "删除测试syscall记录"
        api_request "DELETE" "/syscall-detail/$ID" "$TOKEN" > /dev/null 2>&1
    fi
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

# 步骤2: 创建syscall详情记录
print_step 2 "创建syscall详情记录"
CREATE_DATA=$(cat <<EOF
{
    "module": "$TEST_MODULE",
    "syscallName": "$TEST_SYSCALL",
    "parameter": "$TEST_PARAMETER",
    "parameterDesc": "测试参数说明",
    "parameterOption": "int",
    "moduleOwner": "testowner",
    "testCases": ["test_case_1.c", "test_case_2.c"]
}
EOF
)
CREATE_RESPONSE=$(api_request_with_status "POST" "/syscall-detail" "$TOKEN" "$CREATE_DATA")
HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE")

if [ "$HTTP_CODE" -eq 201 ] || [ "$HTTP_CODE" -eq 200 ]; then
    RESPONSE_BODY=$(extract_response_body "$CREATE_RESPONSE")
    SYSCALL_ID=$(echo "$RESPONSE_BODY" | grep -o '"id":"[^"]*"' | head -1 | sed 's/"id":"//;s/"//')
    print_success "创建syscall详情成功 (ID: $SYSCALL_ID)"
else
    print_failure "创建syscall详情失败 (HTTP $HTTP_CODE)"
    echo "$CREATE_RESPONSE"
    exit 1
fi

# 步骤3: 查询单个syscall详情
print_step 3 "查询单个syscall详情"
QUERY_RESPONSE=$(api_request_with_status "GET" "/syscall-detail/$SYSCALL_ID" "$TOKEN")
HTTP_CODE=$(extract_http_code "$QUERY_RESPONSE")

if [ "$HTTP_CODE" -eq 200 ]; then
    RESPONSE_BODY=$(extract_response_body "$QUERY_RESPONSE")
    if echo "$RESPONSE_BODY" | grep -q "$TEST_MODULE"; then
        print_success "查询syscall详情成功"
    else
        print_failure "查询结果不包含测试数据"
        exit 1
    fi
else
    print_failure "查询syscall详情失败 (HTTP $HTTP_CODE)"
    exit 1
fi

# 步骤4: 查询syscall详情列表
print_step 4 "查询syscall详情列表"
LIST_RESPONSE=$(api_request_with_status "GET" "/syscall-detail" "$TOKEN")
HTTP_CODE=$(extract_http_code "$LIST_RESPONSE")

if [ "$HTTP_CODE" -eq 200 ]; then
    RESPONSE_BODY=$(extract_response_body "$LIST_RESPONSE")
    if echo "$RESPONSE_BODY" | grep -q "$TEST_MODULE"; then
        print_success "查询列表成功，包含测试数据"
    else
        print_failure "列表中未找到测试数据"
        exit 1
    fi
else
    print_failure "查询列表失败 (HTTP $HTTP_CODE)"
    exit 1
fi

# 步骤5: 按名称查询syscall详情
print_step 5 "按名称查询syscall详情"
BYNAME_RESPONSE=$(api_request_with_status "GET" "/syscall-detail/by-name/$TEST_SYSCALL" "$TOKEN")
HTTP_CODE=$(extract_http_code "$BYNAME_RESPONSE")

if [ "$HTTP_CODE" -eq 200 ]; then
    RESPONSE_BODY=$(extract_response_body "$BYNAME_RESPONSE")
    if echo "$RESPONSE_BODY" | grep -q "$TEST_SYSCALL"; then
        RESULT_COUNT=$(echo "$RESPONSE_BODY" | python3 -c "import sys,json;print(len(json.load(sys.stdin)))" 2>/dev/null)
        if [ "$RESULT_COUNT" -ge "1" ] 2>/dev/null; then
            print_success "按名称查询成功，返回$RESULT_COUNT条记录"
        else
            print_success "按名称查询成功"
        fi
    else
        print_failure "按名称查询结果不包含测试数据"
        exit 1
    fi
else
    print_failure "按名称查询失败 (HTTP $HTTP_CODE)"
    exit 1
fi

# 步骤6: 按不存在的名称查询
print_step 6 "按不存在的名称查询"
NONEXIST_RESPONSE=$(api_request_with_status "GET" "/syscall-detail/by-name/nonexistent_syscall_99999" "$TOKEN")
HTTP_CODE=$(extract_http_code "$NONEXIST_RESPONSE")

if [ "$HTTP_CODE" -eq 200 ]; then
    RESPONSE_BODY=$(extract_response_body "$NONEXIST_RESPONSE")
    RESULT_COUNT=$(echo "$RESPONSE_BODY" | python3 -c "import sys,json;print(len(json.load(sys.stdin)))" 2>/dev/null)
    if [ "$RESULT_COUNT" = "0" ] 2>/dev/null; then
        print_success "不存在的名称返回空数组"
    else
        print_failure "不存在的名称应返回空数组，实际$RESULT_COUNT条"
        exit 1
    fi
else
    print_failure "按不存在的名称查询失败 (HTTP $HTTP_CODE)"
    exit 1
fi

# 步骤7: 更新syscall详情
print_step 7 "更新syscall详情（基本信息）"
UPDATE_DATA=$(cat <<EOF
{
    "module": "$TEST_MODULE",
    "syscallName": "$TEST_SYSCALL",
    "parameter": "$TEST_PARAMETER",
    "parameterDesc": "更新后的参数说明",
    "parameterOption": "char *",
    "moduleOwner": "newowner"
}
EOF
)
UPDATE_RESPONSE=$(api_request_with_status "PUT" "/syscall-detail/$SYSCALL_ID" "$TOKEN" "$UPDATE_DATA")
HTTP_CODE=$(extract_http_code "$UPDATE_RESPONSE")

if [ "$HTTP_CODE" -eq 200 ]; then
    print_success "更新基本信息成功"
else
    print_failure "更新基本信息失败 (HTTP $HTTP_CODE)"
    exit 1
fi

# 步骤6: 更新测试用例
print_step 8 "更新测试用例"
UPDATE_TESTCASES_DATA=$(cat <<EOF
{
    "testCases": ["test_case_1.c", "test_case_2.c", "test_case_3.c"]
}
EOF
)
UPDATE_TC_RESPONSE=$(api_request_with_status "PUT" "/syscall-detail/$SYSCALL_ID" "$TOKEN" "$UPDATE_TESTCASES_DATA")
HTTP_CODE=$(extract_http_code "$UPDATE_TC_RESPONSE")

if [ "$HTTP_CODE" -eq 200 ]; then
    print_success "更新测试用例成功"
else
    print_failure "更新测试用例失败 (HTTP $HTTP_CODE)"
    exit 1
fi

# 步骤7: 创建support记录
print_step 9 "创建support记录（测试upsert功能）"
SUPPORT_DATA=$(cat <<EOF
{
    "syscallDetailId": "$SYSCALL_ID",
    "version": "linux-6.6",
    "architecture": "aarch64",
    "supportLevel": "CONSISTENT",
    "remark": "完全支持",
    "updatedBy": "testuser"
}
EOF
)
SUPPORT_RESPONSE=$(api_request_with_status "POST" "/syscall-detail/support" "$TOKEN" "$SUPPORT_DATA")
HTTP_CODE=$(extract_http_code "$SUPPORT_RESPONSE")

if [ "$HTTP_CODE" -eq 200 ] || [ "$HTTP_CODE" -eq 201 ]; then
    print_success "创建support记录成功"
else
    print_failure "创建support记录失败 (HTTP $HTTP_CODE)"
    exit 1
fi

# 步骤8: 更新support记录（测试upsert功能）
print_step 10 "更新support记录（测试upsert功能）"
UPDATE_SUPPORT_DATA=$(cat <<EOF
{
    "syscallDetailId": "$SYSCALL_ID",
    "version": "linux-6.6",
    "architecture": "aarch64",
    "supportLevel": "DIFFERENT",
    "remark": "部分支持",
    "updatedBy": "testuser"
}
EOF
)
UPDATE_SUPPORT_RESPONSE=$(api_request_with_status "POST" "/syscall-detail/support" "$TOKEN" "$UPDATE_SUPPORT_DATA")
HTTP_CODE=$(extract_http_code "$UPDATE_SUPPORT_RESPONSE")

if [ "$HTTP_CODE" -eq 200 ] || [ "$HTTP_CODE" -eq 201 ]; then
    print_success "更新support记录成功（upsert功能正常）"
else
    print_failure "更新support记录失败 (HTTP $HTTP_CODE)"
    exit 1
fi

# 步骤9: 删除syscall详情
print_step 11 "删除syscall详情"
DELETE_RESPONSE=$(api_request_with_status "DELETE" "/syscall-detail/$SYSCALL_ID" "$TOKEN")
HTTP_CODE=$(extract_http_code "$DELETE_RESPONSE")

if [ "$HTTP_CODE" -eq 200 ]; then
    print_success "删除syscall详情成功"
    SYSCALL_ID=""
else
    print_failure "删除syscall详情失败 (HTTP $HTTP_CODE)"
    exit 1
fi

# 步骤10: 验证删除成功
print_step 12 "验证删除成功"
VERIFY_RESPONSE=$(api_request_with_status "GET" "/syscall-detail" "$TOKEN")
HTTP_CODE=$(extract_http_code "$VERIFY_RESPONSE")

if [ "$HTTP_CODE" -eq 200 ]; then
    RESPONSE_BODY=$(extract_response_body "$VERIFY_RESPONSE")
    if echo "$RESPONSE_BODY" | grep -q "$TEST_MODULE"; then
        print_failure "删除验证失败：测试数据仍然存在"
        exit 1
    else
        print_success "删除验证成功：测试数据已清除"
    fi
else
    print_failure "验证删除失败 (HTTP $HTTP_CODE)"
    exit 1
fi

print_test_passed "Syscall详情CRUD功能测试"
exit 0
