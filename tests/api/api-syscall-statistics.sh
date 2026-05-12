#!/bin/bash

# Syscall统计功能测试
# 测试内容：统计概览、测试用例覆盖度、按版本架构统计

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

print_header "Syscall统计功能测试"

# 测试数据
TEST_MODULE="stats_test_$(date +%s)"
SYSCALL_IDS=()

# 清理函数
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

# 步骤2: 创建测试数据（有测试用例）
print_step 2 "创建测试数据（有测试用例）"
for i in {1..3}; do
    CREATE_DATA=$(cat <<EOF
{
    "module": "$TEST_MODULE",
    "syscallName": "syscall_with_tc_$i",
    "parameter": "param_$i",
    "testCases": ["test_case_$i.c"]
}
EOF
)
    CREATE_RESPONSE=$(api_request_with_status "POST" "/syscall-detail" "$TOKEN" "$CREATE_DATA")
    HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE")
    if [ "$HTTP_CODE" -eq 201 ] || [ "$HTTP_CODE" -eq 200 ]; then
        RESPONSE_BODY=$(extract_response_body "$CREATE_RESPONSE")
        ID=$(echo "$RESPONSE_BODY" | grep -o '"id":"[^"]*"' | head -1 | sed 's/"id":"//;s/"//')
        SYSCALL_IDS+=("$ID")
        print_success "创建syscall记录 $i 成功（有测试用例）"
    fi
done

# 步骤3: 创建测试数据（无测试用例）
print_step 3 "创建测试数据（无测试用例）"
for i in {4..6}; do
    CREATE_DATA=$(cat <<EOF
{
    "module": "$TEST_MODULE",
    "syscallName": "syscall_no_tc_$i",
    "parameter": "param_$i"
}
EOF
)
    CREATE_RESPONSE=$(api_request_with_status "POST" "/syscall-detail" "$TOKEN" "$CREATE_DATA")
    HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE")
    if [ "$HTTP_CODE" -eq 201 ] || [ "$HTTP_CODE" -eq 200 ]; then
        RESPONSE_BODY=$(extract_response_body "$CREATE_RESPONSE")
        ID=$(echo "$RESPONSE_BODY" | grep -o '"id":"[^"]*"' | head -1 | sed 's/"id":"//;s/"//')
        SYSCALL_IDS+=("$ID")
        print_success "创建syscall记录 $i 成功（无测试用例）"
    fi
done

# 步骤4: 创建support记录（不同支持程度）
print_step 4 "创建support记录（不同支持程度）"
# 第一个记录：完全支持
SUPPORT_DATA_1=$(cat <<EOF
{
    "syscallDetailId": "${SYSCALL_IDS[0]}",
    "version": "linux-6.6",
    "architecture": "aarch64",
    "supportLevel": "FULL",
    "remark": "完全支持"
}
EOF
)
api_request "POST" "/syscall-detail/support" "$TOKEN" "$SUPPORT_DATA_1" > /dev/null 2>&1

# 第二个记录：部分支持
SUPPORT_DATA_2=$(cat <<EOF
{
    "syscallDetailId": "${SYSCALL_IDS[1]}",
    "version": "linux-6.6",
    "architecture": "aarch64",
    "supportLevel": "PARTIAL",
    "remark": "部分支持"
}
EOF
)
api_request "POST" "/syscall-detail/support" "$TOKEN" "$SUPPORT_DATA_2" > /dev/null 2>&1

# 第三个记录：不支持
SUPPORT_DATA_3=$(cat <<EOF
{
    "syscallDetailId": "${SYSCALL_IDS[2]}",
    "version": "linux-6.6",
    "architecture": "aarch64",
    "supportLevel": "NONE",
    "remark": "不支持"
}
EOF
)
api_request "POST" "/syscall-detail/support" "$TOKEN" "$SUPPORT_DATA_3" > /dev/null 2>&1

print_success "创建support记录成功"

# 步骤5: 获取统计数据
print_step 5 "获取统计数据"
STATS_RESPONSE=$(api_request_with_status "GET" "/syscall-detail/statistics?version=linux-6.6&architecture=aarch64" "$TOKEN")
HTTP_CODE=$(extract_http_code "$STATS_RESPONSE")

if [ "$HTTP_CODE" -eq 200 ]; then
    RESPONSE_BODY=$(extract_response_body "$STATS_RESPONSE")
    
    # 验证统计字段存在
    if echo "$RESPONSE_BODY" | grep -q '"totalCount"'; then
        print_success "统计数据包含totalCount字段"
    else
        print_failure "统计数据缺少totalCount字段"
        exit 1
    fi
    
    if echo "$RESPONSE_BODY" | grep -q '"supportedCount"'; then
        print_success "统计数据包含supportedCount字段"
    else
        print_failure "统计数据缺少supportedCount字段"
        exit 1
    fi
    
    if echo "$RESPONSE_BODY" | grep -q '"partialSupportedCount"'; then
        print_success "统计数据包含partialSupportedCount字段"
    else
        print_failure "统计数据缺少partialSupportedCount字段"
        exit 1
    fi
    
    if echo "$RESPONSE_BODY" | grep -q '"notSupportedCount"'; then
        print_success "统计数据包含notSupportedCount字段"
    else
        print_failure "统计数据缺少notSupportedCount字段"
        exit 1
    fi
    
    if echo "$RESPONSE_BODY" | grep -q '"moduleStatistics"'; then
        print_success "统计数据包含moduleStatistics字段"
    else
        print_failure "统计数据缺少moduleStatistics字段"
        exit 1
    fi
else
    print_failure "获取统计数据失败 (HTTP $HTTP_CODE)"
    exit 1
fi

# 步骤6: 验证测试用例覆盖度
print_step 6 "验证测试用例覆盖度"
LIST_RESPONSE=$(api_request_with_status "GET" "/syscall-detail" "$TOKEN")
HTTP_CODE=$(extract_http_code "$LIST_RESPONSE")

if [ "$HTTP_CODE" -eq 200 ]; then
    RESPONSE_BODY=$(extract_response_body "$LIST_RESPONSE")
    
    # 统计有测试用例的记录数
    WITH_TC=$(echo "$RESPONSE_BODY" | grep -o '"testCases":\[[^]]*\]' | grep -v '"testCases":\[\]' | wc -l)
    WITHOUT_TC=$(echo "$RESPONSE_BODY" | grep -o '"testCases":\[\]' | wc -l)
    TOTAL=$((WITH_TC + WITHOUT_TC))
    
    if [ "$TOTAL" -gt 0 ]; then
        COVERAGE=$((WITH_TC * 100 / TOTAL))
        print_success "测试用例覆盖度: $COVERAGE% ($WITH_TC/$TOTAL)"
    else
        print_failure "未找到测试数据"
        exit 1
    fi
else
    print_failure "查询列表失败 (HTTP $HTTP_CODE)"
    exit 1
fi

# 步骤7: 验证按模块统计
print_step 7 "验证按模块统计"
if echo "$RESPONSE_BODY" | grep -q "$TEST_MODULE"; then
    MODULE_COUNT=$(echo "$RESPONSE_BODY" | grep -o "\"module\":\"$TEST_MODULE\"" | wc -l)
    if [ "$MODULE_COUNT" -eq 6 ]; then
        print_success "按模块统计正确（$TEST_MODULE: $MODULE_COUNT 条记录）"
    else
        print_failure "按模块统计不正确（预期6条，实际$MODULE_COUNT条）"
        exit 1
    fi
else
    print_failure "统计数据中未找到测试模块"
    exit 1
fi

# 步骤8: 获取版本列表
print_step 8 "获取版本列表"
VERSIONS_RESPONSE=$(api_request_with_status "GET" "/syscall-detail/support/versions" "$TOKEN")
HTTP_CODE=$(extract_http_code "$VERSIONS_RESPONSE")

if [ "$HTTP_CODE" -eq 200 ]; then
    RESPONSE_BODY=$(extract_response_body "$VERSIONS_RESPONSE")
    if echo "$RESPONSE_BODY" | grep -q "linux-6.6"; then
        print_success "版本列表包含linux-6.6"
    else
        print_failure "版本列表不包含linux-6.6"
        exit 1
    fi
else
    print_failure "获取版本列表失败 (HTTP $HTTP_CODE)"
    exit 1
fi

# 步骤9: 获取架构列表
print_step 9 "获取架构列表"
ARCH_RESPONSE=$(api_request_with_status "GET" "/syscall-detail/support/architectures" "$TOKEN")
HTTP_CODE=$(extract_http_code "$ARCH_RESPONSE")

if [ "$HTTP_CODE" -eq 200 ]; then
    RESPONSE_BODY=$(extract_response_body "$ARCH_RESPONSE")
    if echo "$RESPONSE_BODY" | grep -q "aarch64"; then
        print_success "架构列表包含aarch64"
    else
        print_failure "架构列表不包含aarch64"
        exit 1
    fi
else
    print_failure "获取架构列表失败 (HTTP $HTTP_CODE)"
    exit 1
fi

print_test_passed "Syscall统计功能测试"
exit 0
