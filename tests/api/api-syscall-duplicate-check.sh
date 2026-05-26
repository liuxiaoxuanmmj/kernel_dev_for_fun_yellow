#!/bin/bash

# Syscall详情重复数据检测功能测试
# 测试内容：添加和导入时对重复数据的检测和跳过处理

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

print_header "Syscall详情重复数据检测功能测试"

TEMP_FILE1="/tmp/syscall_dup_test1_$$.xlsx"
TEMP_FILE2="/tmp/syscall_dup_test2_$$.xlsx"
TEMP_FILE3="/tmp/syscall_dup_test3_$$.xlsx"
TEST_SYSCALL="dup_syscall_$(date +%s)_$$_${RANDOM}"
TEST_PARAM="dup_param_$(date +%s)_$$_${RANDOM}"
TEST_VERSION="dup-test-6.6"
TEST_ARCH="aarch64"
DETAIL_ID=""

cleanup() {
    print_step "清理" "删除测试数据和临时文件"
    if [ -n "$DETAIL_ID" ]; then
        LOGIN_RESPONSE=$(login_and_get_token)
        TOKEN=$(extract_token "$LOGIN_RESPONSE")
        api_request "DELETE" "/syscall-detail/$DETAIL_ID" "$TOKEN" > /dev/null 2>&1
    fi
    rm -f "$TEMP_FILE1" "$TEMP_FILE2" "$TEMP_FILE3"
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

# 步骤2: 创建初始记录
print_step 2 "创建初始syscall详情记录"
CREATE_DATA=$(cat <<EOF
{
    "module": "dup_test_module",
    "syscallName": "$TEST_SYSCALL",
    "parameter": "$TEST_PARAM",
    "parameterDesc": "测试参数说明",
    "parameterOption": "int",
    "moduleOwner": "testowner"
}
EOF
)
CREATE_RESPONSE=$(api_request_with_status "POST" "/syscall-detail" "$TOKEN" "$CREATE_DATA")
HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE")

if [ "$HTTP_CODE" -eq 201 ] || [ "$HTTP_CODE" -eq 200 ]; then
    RESPONSE_BODY=$(extract_response_body "$CREATE_RESPONSE")
    DETAIL_ID=$(echo "$RESPONSE_BODY" | grep -o '"id":"[^"]*"' | head -1 | sed 's/"id":"//;s/"//')
    print_success "创建初始记录成功 (ID: $DETAIL_ID)"
else
    print_failure "创建初始记录失败 (HTTP $HTTP_CODE)"
    echo "$CREATE_RESPONSE"
    exit 1
fi

# 步骤3: 尝试创建重复记录（系统调用、参数、参数选项三者一致）
print_step 3 "尝试创建重复记录（系统调用、参数、参数选项三者一致）"
DUP_CREATE_DATA=$(cat <<EOF
{
    "module": "different_module",
    "syscallName": "$TEST_SYSCALL",
    "parameter": "$TEST_PARAM",
    "parameterOption": "int",
    "moduleOwner": "different_owner"
}
EOF
)
DUP_CREATE_RESPONSE=$(api_request_with_status "POST" "/syscall-detail" "$TOKEN" "$DUP_CREATE_DATA")
HTTP_CODE=$(extract_http_code "$DUP_CREATE_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$DUP_CREATE_RESPONSE")

if [ "$HTTP_CODE" -eq 409 ]; then
    if echo "$RESPONSE_BODY" | grep -q "重复数据"; then
        print_success "重复数据被正确拒绝 (HTTP 409)，提示信息包含'重复数据'"
    else
        print_failure "返回409但提示信息不正确"
        echo "$RESPONSE_BODY"
        exit 1
    fi
else
    print_failure "重复数据未被正确拒绝 (HTTP $HTTP_CODE)，期望409"
    echo "$RESPONSE_BODY"
    exit 1
fi

# 步骤4: 创建不同参数选项的记录（应成功）
print_step 4 "创建不同参数选项的记录（应成功，非重复数据）"
DIFF_OPTION_DATA=$(cat <<EOF
{
    "module": "dup_test_module",
    "syscallName": "$TEST_SYSCALL",
    "parameter": "$TEST_PARAM",
    "parameterOption": "char *",
    "moduleOwner": "testowner"
}
EOF
)
DIFF_OPTION_RESPONSE=$(api_request_with_status "POST" "/syscall-detail" "$TOKEN" "$DIFF_OPTION_DATA")
HTTP_CODE=$(extract_http_code "$DIFF_OPTION_RESPONSE")

if [ "$HTTP_CODE" -eq 201 ] || [ "$HTTP_CODE" -eq 200 ]; then
    RESPONSE_BODY=$(extract_response_body "$DIFF_OPTION_RESPONSE")
    DIFF_DETAIL_ID=$(echo "$RESPONSE_BODY" | grep -o '"id":"[^"]*"' | head -1 | sed 's/"id":"//;s/"//')
    print_success "不同参数选项的记录创建成功 (ID: $DIFF_DETAIL_ID)"
    api_request "DELETE" "/syscall-detail/$DIFF_DETAIL_ID" "$TOKEN" > /dev/null 2>&1
else
    print_failure "不同参数选项的记录创建失败 (HTTP $HTTP_CODE)"
    echo "$DIFF_OPTION_RESPONSE"
    exit 1
fi

# 步骤5: 创建不同参数的记录（应成功）
print_step 5 "创建不同参数的记录（应成功，非重复数据）"
DIFF_PARAM_DATA=$(cat <<EOF
{
    "module": "dup_test_module",
    "syscallName": "$TEST_SYSCALL",
    "parameter": "different_param",
    "parameterOption": "int",
    "moduleOwner": "testowner"
}
EOF
)
DIFF_PARAM_RESPONSE=$(api_request_with_status "POST" "/syscall-detail" "$TOKEN" "$DIFF_PARAM_DATA")
HTTP_CODE=$(extract_http_code "$DIFF_PARAM_RESPONSE")

if [ "$HTTP_CODE" -eq 201 ] || [ "$HTTP_CODE" -eq 200 ]; then
    RESPONSE_BODY=$(extract_response_body "$DIFF_PARAM_RESPONSE")
    DIFF_PARAM_ID=$(echo "$RESPONSE_BODY" | grep -o '"id":"[^"]*"' | head -1 | sed 's/"id":"//;s/"//')
    print_success "不同参数的记录创建成功 (ID: $DIFF_PARAM_ID)"
    api_request "DELETE" "/syscall-detail/$DIFF_PARAM_ID" "$TOKEN" > /dev/null 2>&1
else
    print_failure "不同参数的记录创建失败 (HTTP $HTTP_CODE)"
    echo "$DIFF_PARAM_RESPONSE"
    exit 1
fi

# 步骤6: 创建不同系统调用的记录（应成功）
print_step 6 "创建不同系统调用的记录（应成功，非重复数据）"
DIFF_SYSCALL_DATA=$(cat <<EOF
{
    "module": "dup_test_module",
    "syscallName": "different_syscall",
    "parameter": "$TEST_PARAM",
    "parameterOption": "int",
    "moduleOwner": "testowner"
}
EOF
)
DIFF_SYSCALL_RESPONSE=$(api_request_with_status "POST" "/syscall-detail" "$TOKEN" "$DIFF_SYSCALL_DATA")
HTTP_CODE=$(extract_http_code "$DIFF_SYSCALL_RESPONSE")

if [ "$HTTP_CODE" -eq 201 ] || [ "$HTTP_CODE" -eq 200 ]; then
    RESPONSE_BODY=$(extract_response_body "$DIFF_SYSCALL_RESPONSE")
    DIFF_SYSCALL_ID=$(echo "$RESPONSE_BODY" | grep -o '"id":"[^"]*"' | head -1 | sed 's/"id":"//;s/"//')
    print_success "不同系统调用的记录创建成功 (ID: $DIFF_SYSCALL_ID)"
    api_request "DELETE" "/syscall-detail/$DIFF_SYSCALL_ID" "$TOKEN" > /dev/null 2>&1
else
    print_failure "不同系统调用的记录创建失败 (HTTP $HTTP_CODE)"
    echo "$DIFF_SYSCALL_RESPONSE"
    exit 1
fi

# 步骤7: 导入包含重复数据的Excel文件
print_step 7 "导入包含重复数据的Excel文件"
python3 - "$TEMP_FILE1" "$TEST_SYSCALL" "$TEST_PARAM" << 'PYTHON_EOF' > /dev/null 2>&1
import openpyxl
import sys

wb = openpyxl.Workbook()
ws = wb.active

headers = ['模块', '系统调用号', '系统调用', '参数', '参数说明', '参数选项', '模块Owner', '测试用例', '是否支持', '支持程度', '差异描述', '备注']
ws.append(headers)

ws.append([
    'dup_import_module',
    '1',
    sys.argv[2],
    sys.argv[3],
    '重复数据导入测试',
    'int',
    'dup_import_owner',
    '',
    '是',
    '与linux一致',
    '',
    '重复数据导入备注'
])

wb.save(sys.argv[1])
PYTHON_EOF

if [ ! -f "$TEMP_FILE1" ]; then
    print_failure "创建测试Excel文件失败"
    exit 1
fi

IMPORT_RESPONSE=$(curl -s -w "\n%{http_code}" -X POST \
    -H "Authorization: Bearer $TOKEN" \
    -F "file=@$TEMP_FILE1" \
    -F "version=$TEST_VERSION" \
    -F "architecture=$TEST_ARCH" \
    -F "updatedBy=testuser" \
    "http://localhost:3000/api/syscall-detail/import")

HTTP_CODE=$(echo "$IMPORT_RESPONSE" | tail -1)
RESPONSE_BODY=$(echo "$IMPORT_RESPONSE" | sed '$d')

if [ "$HTTP_CODE" -eq 200 ] || [ "$HTTP_CODE" -eq 201 ]; then
    SKIPPED=$(echo "$RESPONSE_BODY" | grep -o '"skipped":[0-9]*' | grep -o '[0-9]*')
    IMPORTED=$(echo "$RESPONSE_BODY" | grep -o '"imported":[0-9]*' | grep -o '[0-9]*')
    
    if [ "$SKIPPED" -ge 1 ]; then
        print_success "重复数据被正确跳过（跳过 $SKIPPED 条）"
    else
        print_failure "重复数据未被跳过，期望skipped>=1，实际skipped=$SKIPPED"
        echo "$RESPONSE_BODY"
        exit 1
    fi
    
    if echo "$RESPONSE_BODY" | grep -q "重复数据"; then
        print_success "跳过原因包含'重复数据'"
    else
        print_failure "跳过原因不包含'重复数据'"
        echo "$RESPONSE_BODY"
        exit 1
    fi
else
    print_failure "导入失败 (HTTP $HTTP_CODE)"
    echo "$RESPONSE_BODY"
    exit 1
fi

# 步骤8: 导入包含新数据的Excel文件（不同参数选项）
print_step 8 "导入包含新数据的Excel文件（不同参数选项，应成功导入）"
python3 - "$TEMP_FILE2" "$TEST_SYSCALL" "$TEST_PARAM" << 'PYTHON_EOF' > /dev/null 2>&1
import openpyxl
import sys

wb = openpyxl.Workbook()
ws = wb.active

headers = ['模块', '系统调用号', '系统调用', '参数', '参数说明', '参数选项', '模块Owner', '测试用例', '是否支持', '支持程度', '差异描述', '备注']
ws.append(headers)

ws.append([
    'new_import_module',
    '2',
    sys.argv[2],
    sys.argv[3],
    '新数据导入测试',
    'char *',
    'new_import_owner',
    '',
    '否',
    '与linux有差异',
    '行为差异',
    '新数据导入备注'
])

wb.save(sys.argv[1])
PYTHON_EOF

if [ ! -f "$TEMP_FILE2" ]; then
    print_failure "创建新数据Excel文件失败"
    exit 1
fi

NEW_IMPORT_RESPONSE=$(curl -s -w "\n%{http_code}" -X POST \
    -H "Authorization: Bearer $TOKEN" \
    -F "file=@$TEMP_FILE2" \
    -F "version=$TEST_VERSION" \
    -F "architecture=$TEST_ARCH" \
    -F "updatedBy=testuser" \
    "http://localhost:3000/api/syscall-detail/import")

HTTP_CODE=$(echo "$NEW_IMPORT_RESPONSE" | tail -1)
RESPONSE_BODY=$(echo "$NEW_IMPORT_RESPONSE" | sed '$d')

if [ "$HTTP_CODE" -eq 200 ] || [ "$HTTP_CODE" -eq 201 ]; then
    IMPORTED=$(echo "$RESPONSE_BODY" | grep -o '"imported":[0-9]*' | grep -o '[0-9]*')
    
    if [ "$IMPORTED" -ge 1 ]; then
        print_success "新数据成功导入（导入 $IMPORTED 条）"
    else
        print_failure "新数据未被导入，期望imported>=1，实际imported=$IMPORTED"
        echo "$RESPONSE_BODY"
        exit 1
    fi
else
    print_failure "导入失败 (HTTP $HTTP_CODE)"
    echo "$RESPONSE_BODY"
    exit 1
fi

# 步骤9: 导入混合Excel文件（包含重复和新数据）
print_step 9 "导入混合Excel文件（包含重复和新数据）"
sleep 1
python3 - "$TEMP_FILE3" "$TEST_SYSCALL" "$TEST_PARAM" << 'PYTHON_EOF' > /dev/null 2>&1
import openpyxl
import sys

wb = openpyxl.Workbook()
ws = wb.active

headers = ['模块', '系统调用号', '系统调用', '参数', '参数说明', '参数选项', '模块Owner', '测试用例', '是否支持', '支持程度', '差异描述', '备注']
ws.append(headers)

ws.append([
    'mixed_dup_module',
    '1',
    sys.argv[2],
    sys.argv[3],
    '混合-重复行',
    'int',
    'mixed_dup_owner',
    '',
    '是',
    '与linux一致',
    '',
    '混合重复数据'
])

ws.append([
    'mixed_new_module',
    '3',
    sys.argv[2],
    sys.argv[3],
    '混合-新数据行',
    'size_t',
    'mixed_new_owner',
    '',
    '是',
    '与linux一致',
    '',
    '混合新数据'
])

wb.save(sys.argv[1])
PYTHON_EOF

if [ ! -f "$TEMP_FILE3" ]; then
    print_failure "创建混合Excel文件失败"
    exit 1
fi

MIXED_IMPORT_RESPONSE=$(curl -s -w "\n%{http_code}" -X POST \
    -H "Authorization: Bearer $TOKEN" \
    -F "file=@$TEMP_FILE3" \
    -F "version=$TEST_VERSION" \
    -F "architecture=$TEST_ARCH" \
    -F "updatedBy=testuser" \
    "http://localhost:3000/api/syscall-detail/import")

HTTP_CODE=$(echo "$MIXED_IMPORT_RESPONSE" | tail -1)
RESPONSE_BODY=$(echo "$MIXED_IMPORT_RESPONSE" | sed '$d')

if [ "$HTTP_CODE" -eq 200 ] || [ "$HTTP_CODE" -eq 201 ]; then
    IMPORTED=$(echo "$RESPONSE_BODY" | grep -o '"imported":[0-9]*' | grep -o '[0-9]*')
    SKIPPED=$(echo "$RESPONSE_BODY" | grep -o '"skipped":[0-9]*' | grep -o '[0-9]*')
    
    if [ "$IMPORTED" -ge 1 ] && [ "$SKIPPED" -ge 1 ]; then
        print_success "混合导入正确处理（导入 $IMPORTED 条，跳过 $SKIPPED 条）"
    else
        print_failure "混合导入处理不正确，期望imported>=1且skipped>=1，实际imported=$IMPORTED, skipped=$SKIPPED"
        echo "$RESPONSE_BODY"
        exit 1
    fi
else
    print_failure "混合导入失败 (HTTP $HTTP_CODE)"
    echo "$RESPONSE_BODY"
    exit 1
fi

# 步骤10: 验证原始记录未被修改
print_step 10 "验证原始记录未被重复导入修改"
QUERY_RESPONSE=$(api_request_with_status "GET" "/syscall-detail/$DETAIL_ID" "$TOKEN")
HTTP_CODE=$(extract_http_code "$QUERY_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$QUERY_RESPONSE")

if [ "$HTTP_CODE" -eq 200 ]; then
    ORIG_MODULE=$(echo "$RESPONSE_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
print(data.get('module', ''))
" 2>/dev/null)
    
    ORIG_OWNER=$(echo "$RESPONSE_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
print(data.get('moduleOwner', ''))
" 2>/dev/null)
    
    if [ "$ORIG_MODULE" = "dup_test_module" ] && [ "$ORIG_OWNER" = "testowner" ]; then
        print_success "原始记录未被修改（module=$ORIG_MODULE, moduleOwner=$ORIG_OWNER）"
    else
        print_failure "原始记录被意外修改（module=$ORIG_MODULE, moduleOwner=$ORIG_OWNER）"
        exit 1
    fi
else
    print_failure "查询原始记录失败 (HTTP $HTTP_CODE)"
    exit 1
fi

print_test_passed "Syscall详情重复数据检测功能测试"
exit 0
