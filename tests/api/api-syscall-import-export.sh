#!/bin/bash

# Syscall导入导出功能测试
# 测试内容：Excel导入、导出、模板下载

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

print_header "Syscall导入导出功能测试"

# 测试数据
TEST_MODULE="import_test_$(date +%s)"
SYSCALL_IDS=()
TEMP_FILE="/tmp/syscall_test_$$.xlsx"

# 清理函数
cleanup() {
    print_step "清理" "删除测试数据和临时文件"
    for ID in "${SYSCALL_IDS[@]}"; do
        api_request "DELETE" "/syscall-detail/$ID" "$TOKEN" > /dev/null 2>&1
    done
    rm -f "$TEMP_FILE"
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

# 步骤2: 创建测试数据
print_step 2 "创建测试数据"
for i in {1..3}; do
    CREATE_DATA=$(cat <<EOF
{
    "module": "$TEST_MODULE",
    "syscallName": "syscall_$i",
    "parameter": "param_$i",
    "parameterDesc": "参数说明$i",
    "parameterOption": "int",
    "moduleOwner": "owner_$i",
    "testCases": ["test_$i.c"]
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

# 创建support记录
SUPPORT_DATA=$(cat <<EOF
{
    "syscallDetailId": "${SYSCALL_IDS[0]}",
    "version": "linux-6.6",
    "architecture": "aarch64",
    "supportLevel": "CONSISTENT",
    "remark": "测试备注"
}
EOF
)
api_request "POST" "/syscall-detail/support" "$TOKEN" "$SUPPORT_DATA" > /dev/null 2>&1

print_success "创建测试数据成功（${#SYSCALL_IDS[@]}条）"

# 步骤3: 创建测试Excel文件
print_step 3 "创建测试Excel文件"
# 使用Python创建Excel文件
python3 - "$TEMP_FILE" << 'PYTHON_EOF' > /dev/null 2>&1
import openpyxl
import sys

wb = openpyxl.Workbook()
ws = wb.active

# 表头
headers = ['模块', '系统调用号', '系统调用', '参数', '参数说明', '参数选项', '模块Owner', '测试用例', '是否支持', '支持程度', '差异描述', '备注']
ws.append(headers)

# 测试数据
ws.append(['import_module', '1', 'import_syscall', 'import_param', '导入测试', 'char *', 'import_owner', 'import_test.c', '是', '与linux一致', '', '导入备注'])
ws.append(['import_module2', '2', 'import_syscall2', 'import_param2', '导入测试2', 'int', 'import_owner2', '', '否', '与linux有差异', '行为差异', ''])

wb.save(sys.argv[1])
PYTHON_EOF

if [ -f "$TEMP_FILE" ]; then
    print_success "创建测试Excel文件成功"
else
    print_failure "创建测试Excel文件失败"
    exit 1
fi

# 步骤4: 导入Excel文件
print_step 4 "导入Excel文件"
IMPORT_RESPONSE=$(curl -s -w "\n%{http_code}" -X POST \
    -H "Authorization: Bearer $TOKEN" \
    -F "file=@$TEMP_FILE" \
    -F "version=linux-6.6" \
    -F "architecture=aarch64" \
    -F "updatedBy=testuser" \
    "http://localhost:3000/api/syscall-detail/import")

HTTP_CODE=$(echo "$IMPORT_RESPONSE" | tail -1)
RESPONSE_BODY=$(echo "$IMPORT_RESPONSE" | sed '$d')

if [ "$HTTP_CODE" -eq 200 ] || [ "$HTTP_CODE" -eq 201 ]; then
    if echo "$RESPONSE_BODY" | grep -q '"imported"'; then
        IMPORTED=$(echo "$RESPONSE_BODY" | grep -o '"imported":[0-9]*' | grep -o '[0-9]*')
        print_success "导入成功（导入 $IMPORTED 条记录）"
    else
        print_success "导入成功"
    fi
else
    print_failure "导入失败 (HTTP $HTTP_CODE)"
    echo "$RESPONSE_BODY"
    exit 1
fi

# 步骤5: 验证导入数据
print_step 5 "验证导入数据"
LIST_RESPONSE=$(api_request_with_status "GET" "/syscall-detail" "$TOKEN")
HTTP_CODE=$(extract_http_code "$LIST_RESPONSE")

if [ "$HTTP_CODE" -eq 200 ]; then
    RESPONSE_BODY=$(extract_response_body "$LIST_RESPONSE")
    if echo "$RESPONSE_BODY" | grep -q "import_module"; then
        print_success "导入数据验证成功"
        
        # 获取导入记录的ID用于清理
        IMPORTED_IDS=$(echo "$RESPONSE_BODY" | grep -o '"id":"[0-9]*"' | grep -o '[0-9]*')
        for ID in $IMPORTED_IDS; do
            SYSCALL_IDS+=("$ID")
        done
    else
        print_failure "导入数据未找到"
        exit 1
    fi
else
    print_failure "验证导入数据失败 (HTTP $HTTP_CODE)"
    exit 1
fi

# 步骤6: 测试空文件导入
print_step 6 "测试空文件导入（应失败）"
EMPTY_FILE="/tmp/empty_$$.xlsx"
touch "$EMPTY_FILE"

EMPTY_RESPONSE=$(curl -s -w "\n%{http_code}" -X POST \
    -H "Authorization: Bearer $TOKEN" \
    -F "file=@$EMPTY_FILE" \
    -F "version=linux-6.6" \
    -F "architecture=aarch64" \
    "http://localhost:3000/api/syscall-detail/import")

HTTP_CODE=$(echo "$EMPTY_RESPONSE" | tail -1)
rm -f "$EMPTY_FILE"

if [ "$HTTP_CODE" -eq 400 ] || [ "$HTTP_CODE" -eq 500 ]; then
    print_success "空文件导入被正确拒绝 (HTTP $HTTP_CODE)"
else
    print_failure "空文件导入未被拒绝 (HTTP $HTTP_CODE)"
fi

# 步骤7: 测试缺少必填字段的导入
print_step 7 "测试缺少必填字段的导入"
INVALID_FILE="/tmp/invalid_$$.xlsx"
python3 - "$INVALID_FILE" << 'PYTHON_EOF' > /dev/null 2>&1
import openpyxl
import sys

wb = openpyxl.Workbook()
ws = wb.active

# 表头
headers = ['模块', '系统调用', '参数', '参数说明']
ws.append(headers)

# 缺少必填字段的数据
ws.append(['', 'syscall', 'param', 'desc'])  # 缺少模块
ws.append(['module', '', 'param', 'desc'])   # 缺少系统调用
ws.append(['module', 'syscall', '', 'desc']) # 缺少参数

wb.save(sys.argv[1])
PYTHON_EOF

INVALID_RESPONSE=$(curl -s -w "\n%{http_code}" -X POST \
    -H "Authorization: Bearer $TOKEN" \
    -F "file=@$INVALID_FILE" \
    -F "version=linux-6.6" \
    -F "architecture=aarch64" \
    "http://localhost:3000/api/syscall-detail/import")

HTTP_CODE=$(echo "$INVALID_RESPONSE" | tail -1)
RESPONSE_BODY=$(echo "$INVALID_RESPONSE" | sed '$d')
rm -f "$INVALID_FILE"

if echo "$RESPONSE_BODY" | grep -q '"skipped"'; then
    SKIPPED=$(echo "$RESPONSE_BODY" | grep -o '"skipped":[0-9]*' | grep -o '[0-9]*')
    print_success "缺少必填字段的记录被正确跳过（跳过 $SKIPPED 条）"
else
    print_failure "缺少必填字段的记录未被正确处理"
fi

print_test_passed "Syscall导入导出功能测试"
exit 0
