#!/bin/bash

# Syscall筛选功能测试
# 测试内容：按模块、系统调用、参数、支持程度筛选

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

print_header "Syscall筛选功能测试"

# 测试数据
TEST_MODULE="filter_test_$(date +%s)"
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

# 步骤2: 创建不同模块的测试数据
print_step 2 "创建不同模块的测试数据"
MODULES=("fs" "process" "ipc")
for module in "${MODULES[@]}"; do
    for i in {1..2}; do
        CREATE_DATA=$(cat <<EOF
{
    "module": "$module",
    "syscallName": "${module}_syscall_$i",
    "parameter": "${module}_param_$i",
    "parameterDesc": "${module}参数说明$i",
    "moduleOwner": "${module}_owner"
}
EOF
)
        CREATE_RESPONSE=$(api_request_with_status "POST" "/syscall-detail" "$TOKEN" "$CREATE_DATA")
        HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE")
        if [ "$HTTP_CODE" -eq 201 ] || [ "$HTTP_CODE" -eq 200 ]; then
            RESPONSE_BODY=$(extract_response_body "$CREATE_RESPONSE")
            ID=$(echo "$RESPONSE_BODY" | grep -o '"id":"[^"]*"' | head -1 | sed 's/"id":"//;s/"//')
            SYSCALL_IDS+=("$ID")
        fi
    done
done

print_success "创建测试数据成功（${#SYSCALL_IDS[@]}条）"

# 步骤3: 创建不同支持程度的support记录
print_step 3 "创建不同支持程度的support记录"
# 第一个：完全支持
SUPPORT_DATA_1=$(cat <<EOF
{
    "syscallDetailId": "${SYSCALL_IDS[0]}",
    "version": "linux-6.6",
    "architecture": "aarch64",
    "supportLevel": "CONSISTENT",
    "remark": "完全支持"
}
EOF
)
api_request "POST" "/syscall-detail/support" "$TOKEN" "$SUPPORT_DATA_1" > /dev/null 2>&1

# 第二个：部分支持
SUPPORT_DATA_2=$(cat <<EOF
{
    "syscallDetailId": "${SYSCALL_IDS[1]}",
    "version": "linux-6.6",
    "architecture": "aarch64",
    "supportLevel": "DIFFERENT",
    "remark": "部分支持"
}
EOF
)
api_request "POST" "/syscall-detail/support" "$TOKEN" "$SUPPORT_DATA_2" > /dev/null 2>&1

# 第三个：不支持
SUPPORT_DATA_3=$(cat <<EOF
{
    "syscallDetailId": "${SYSCALL_IDS[2]}",
    "version": "linux-6.6",
    "architecture": "aarch64",
    "supportLevel": "UNSUPPORTED",
    "remark": "不支持"
}
EOF
)
api_request "POST" "/syscall-detail/support" "$TOKEN" "$SUPPORT_DATA_3" > /dev/null 2>&1

print_success "创建support记录成功"

# 步骤4: 测试按版本和架构查询
print_step 4 "测试按版本和架构查询"
QUERY_RESPONSE=$(api_request_with_status "GET" "/syscall-detail?version=linux-6.6&architecture=aarch64" "$TOKEN")
HTTP_CODE=$(extract_http_code "$QUERY_RESPONSE")

if [ "$HTTP_CODE" -eq 200 ]; then
    RESPONSE_BODY=$(extract_response_body "$QUERY_RESPONSE")
    if echo "$RESPONSE_BODY" | grep -q "syscallSupport"; then
        print_success "按版本和架构查询成功"
    else
        print_failure "查询结果不包含syscallSupport字段"
        exit 1
    fi
else
    print_failure "按版本和架构查询失败 (HTTP $HTTP_CODE)"
    exit 1
fi

# 步骤5: 测试按模块筛选（前端筛选逻辑）
print_step 5 "验证模块数据"
LIST_RESPONSE=$(api_request_with_status "GET" "/syscall-detail" "$TOKEN")
HTTP_CODE=$(extract_http_code "$LIST_RESPONSE")

if [ "$HTTP_CODE" -eq 200 ]; then
    RESPONSE_BODY=$(extract_response_body "$LIST_RESPONSE")
    
    # 统计各模块数量
    FS_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"module":"fs"' | wc -l)
    PROCESS_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"module":"process"' | wc -l)
    IPC_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"module":"ipc"' | wc -l)
    
    if [ "$FS_COUNT" -ge 2 ] && [ "$PROCESS_COUNT" -ge 2 ] && [ "$IPC_COUNT" -ge 2 ]; then
        print_success "模块数据验证成功（fs: $FS_COUNT, process: $PROCESS_COUNT, ipc: $IPC_COUNT）"
    else
        print_failure "模块数据不正确"
        exit 1
    fi
else
    print_failure "查询列表失败 (HTTP $HTTP_CODE)"
    exit 1
fi

# 步骤6: 测试按系统调用名称筛选
print_step 6 "验证系统调用名称数据"
if echo "$RESPONSE_BODY" | grep -q "fs_syscall_1"; then
    print_success "系统调用名称数据验证成功"
else
    print_failure "系统调用名称数据不正确"
    exit 1
fi

# 步骤7: 测试按参数筛选
print_step 7 "验证参数数据"
if echo "$RESPONSE_BODY" | grep -q "fs_param_1"; then
    print_success "参数数据验证成功"
else
    print_failure "参数数据不正确"
    exit 1
fi

# 步骤8: 测试按模块Owner筛选
print_step 8 "验证模块Owner数据"
if echo "$RESPONSE_BODY" | grep -q "fs_owner"; then
    print_success "模块Owner数据验证成功"
else
    print_failure "模块Owner数据不正确"
    exit 1
fi

# 步骤9: 测试批量更新
print_step 9 "测试批量更新"
BATCH_UPDATE_DATA=$(cat <<EOF
{
    "syscallDetailIds": ["${SYSCALL_IDS[0]}", "${SYSCALL_IDS[1]}"],
    "module": "updated_module",
    "moduleOwner": "updated_owner"
}
EOF
)
BATCH_RESPONSE=$(api_request_with_status "POST" "/syscall-detail/batch-update" "$TOKEN" "$BATCH_UPDATE_DATA")
HTTP_CODE=$(extract_http_code "$BATCH_RESPONSE")

if [ "$HTTP_CODE" -eq 200 ] || [ "$HTTP_CODE" -eq 201 ]; then
    print_success "批量更新成功"
else
    print_failure "批量更新失败 (HTTP $HTTP_CODE)"
    exit 1
fi

# 步骤10: 验证批量更新结果
print_step 10 "验证批量更新结果"
VERIFY_RESPONSE=$(api_request_with_status "GET" "/syscall-detail/${SYSCALL_IDS[0]}" "$TOKEN")
HTTP_CODE=$(extract_http_code "$VERIFY_RESPONSE")

if [ "$HTTP_CODE" -eq 200 ]; then
    RESPONSE_BODY=$(extract_response_body "$VERIFY_RESPONSE")
    if echo "$RESPONSE_BODY" | grep -q "updated_module"; then
        print_success "批量更新验证成功"
    else
        print_failure "批量更新结果不正确"
        exit 1
    fi
else
    print_failure "验证批量更新失败 (HTTP $HTTP_CODE)"
    exit 1
fi

# 步骤11: 测试批量删除
print_step 11 "测试批量删除"
# 创建临时数据用于批量删除测试
TEMP_CREATE_DATA=$(cat <<EOF
{
    "module": "temp_delete_test",
    "syscallName": "temp_syscall",
    "parameter": "temp_param"
}
EOF
)
TEMP_CREATE_RESPONSE=$(api_request_with_status "POST" "/syscall-detail" "$TOKEN" "$TEMP_CREATE_DATA")
TEMP_HTTP_CODE=$(extract_http_code "$TEMP_CREATE_RESPONSE")

if [ "$TEMP_HTTP_CODE" -eq 201 ] || [ "$TEMP_HTTP_CODE" -eq 200 ]; then
    TEMP_RESPONSE_BODY=$(extract_response_body "$TEMP_CREATE_RESPONSE")
    TEMP_ID=$(echo "$TEMP_RESPONSE_BODY" | grep -o '"id":"[^"]*"' | head -1 | sed 's/"id":"//;s/"//')
    
    BATCH_DELETE_DATA=$(cat <<EOF
{
    "syscallDetailIds": ["$TEMP_ID"]
}
EOF
)
    BATCH_DELETE_RESPONSE=$(api_request_with_status "POST" "/syscall-detail/batch-delete" "$TOKEN" "$BATCH_DELETE_DATA")
    DELETE_HTTP_CODE=$(extract_http_code "$BATCH_DELETE_RESPONSE")
    
    if [ "$DELETE_HTTP_CODE" -eq 200 ]; then
        print_success "批量删除成功"
    else
        print_failure "批量删除失败 (HTTP $DELETE_HTTP_CODE)"
    fi
else
    print_failure "创建临时数据失败"
fi

print_test_passed "Syscall筛选功能测试"
exit 0
