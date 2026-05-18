#!/bin/bash

# Syscall详情重新导入重复数据跳过功能测试
# 测试内容：导入相同syscallName+parameter+parameterOption的数据时，验证重复数据被跳过而非更新

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

print_header "Syscall详情重新导入重复数据跳过功能测试"

TEMP_FILE1="/tmp/syscall_reimport_test1_$$.xlsx"
TEMP_FILE2="/tmp/syscall_reimport_test2_$$.xlsx"
TEST_SYSCALL="reimport_syscall_$(date +%s)"
TEST_PARAM="reimport_param_$(date +%s)"
TEST_VERSION="reimport-test-6.6"
TEST_ARCH="aarch64"
DETAIL_ID=""

cleanup() {
    print_step "清理" "删除测试数据和临时文件"
    if [ -n "$DETAIL_ID" ]; then
        LOGIN_RESPONSE=$(login_and_get_token)
        TOKEN=$(extract_token "$LOGIN_RESPONSE")
        api_request "DELETE" "/syscall-detail/$DETAIL_ID" "$TOKEN" > /dev/null 2>&1
    fi
    rm -f "$TEMP_FILE1" "$TEMP_FILE2"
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

# 步骤2: 创建初始Excel文件并导入
print_step 2 "创建初始Excel文件并首次导入"
python3 - "$TEMP_FILE1" "$TEST_SYSCALL" "$TEST_PARAM" << 'PYTHON_EOF' > /dev/null 2>&1
import openpyxl
import sys

wb = openpyxl.Workbook()
ws = wb.active

headers = ['模块', '系统调用号', '系统调用', '参数', '参数说明', '参数选项', '模块Owner', '测试用例', '是否支持', '支持程度', '差异描述', '备注']
ws.append(headers)

ws.append([
    'original_module',
    '1',
    sys.argv[2],
    sys.argv[3],
    '原始参数说明',
    'char *',
    'original_owner',
    'test_original.c',
    '是',
    '与linux一致',
    '',
    '原始备注'
])

wb.save(sys.argv[1])
PYTHON_EOF

if [ ! -f "$TEMP_FILE1" ]; then
    print_failure "创建初始Excel文件失败"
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
    print_success "首次导入成功"
else
    print_failure "首次导入失败 (HTTP $HTTP_CODE)"
    echo "$RESPONSE_BODY"
    exit 1
fi

# 步骤3: 查询导入的记录，记录原始值
print_step 3 "查询首次导入的记录"
LIST_RESPONSE=$(api_request_with_status "GET" "/syscall-detail?version=$TEST_VERSION&architecture=$TEST_ARCH" "$TOKEN")
HTTP_CODE=$(extract_http_code "$LIST_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$LIST_RESPONSE")

if [ "$HTTP_CODE" -ne 200 ]; then
    print_failure "查询记录失败 (HTTP $HTTP_CODE)"
    exit 1
fi

DETAIL_ID=$(echo "$RESPONSE_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
items = data if isinstance(data, list) else data.get('data', data.get('items', []))
for item in items:
    if item.get('syscallName') == '$TEST_SYSCALL' and item.get('parameter') == '$TEST_PARAM':
        print(item.get('id', ''))
        break
" 2>/dev/null)

if [ -z "$DETAIL_ID" ]; then
    print_failure "未找到导入的记录"
    exit 1
fi
print_success "找到记录 ID: $DETAIL_ID"

ORIG_MODULE=$(echo "$RESPONSE_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
items = data if isinstance(data, list) else data.get('data', data.get('items', []))
for item in items:
    if item.get('id') == '$DETAIL_ID':
        print(item.get('module', ''))
        break
" 2>/dev/null)

ORIG_PARAMETER_DESC=$(echo "$RESPONSE_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
items = data if isinstance(data, list) else data.get('data', data.get('items', []))
for item in items:
    if item.get('id') == '$DETAIL_ID':
        print(item.get('parameterDesc', ''))
        break
" 2>/dev/null)

ORIG_MODULE_OWNER=$(echo "$RESPONSE_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
items = data if isinstance(data, list) else data.get('data', data.get('items', []))
for item in items:
    if item.get('id') == '$DETAIL_ID':
        print(item.get('moduleOwner', ''))
        break
" 2>/dev/null)

print_step "原始值" "module=$ORIG_MODULE, parameterDesc=$ORIG_PARAMETER_DESC, moduleOwner=$ORIG_MODULE_OWNER"

# 步骤4: 创建相同数据的Excel文件并重新导入（应被跳过为重复数据）
print_step 4 "创建相同数据的Excel文件并重新导入（应被跳过为重复数据）"
python3 - "$TEMP_FILE2" "$TEST_SYSCALL" "$TEST_PARAM" << 'PYTHON_EOF' > /dev/null 2>&1
import openpyxl
import sys

wb = openpyxl.Workbook()
ws = wb.active

headers = ['模块', '系统调用号', '系统调用', '参数', '参数说明', '参数选项', '模块Owner', '测试用例', '是否支持', '支持程度', '差异描述', '备注']
ws.append(headers)

ws.append([
    'updated_module',
    '1',
    sys.argv[2],
    sys.argv[3],
    '更新后的参数说明',
    'char *',
    'updated_owner',
    'test_updated.c\ntest_updated2.c',
    '否',
    '与linux有差异',
    '参数行为差异',
    '更新后的备注'
])

wb.save(sys.argv[1])
PYTHON_EOF

if [ ! -f "$TEMP_FILE2" ]; then
    print_failure "创建修改后的Excel文件失败"
    exit 1
fi

REIMPORT_RESPONSE=$(curl -s -w "\n%{http_code}" -X POST \
    -H "Authorization: Bearer $TOKEN" \
    -F "file=@$TEMP_FILE2" \
    -F "version=$TEST_VERSION" \
    -F "architecture=$TEST_ARCH" \
    -F "updatedBy=testuser2" \
    "http://localhost:3000/api/syscall-detail/import")

HTTP_CODE=$(echo "$REIMPORT_RESPONSE" | tail -1)
RESPONSE_BODY=$(echo "$REIMPORT_RESPONSE" | sed '$d')

if [ "$HTTP_CODE" -eq 200 ] || [ "$HTTP_CODE" -eq 201 ]; then
    SKIPPED=$(echo "$RESPONSE_BODY" | grep -o '"skipped":[0-9]*' | grep -o '[0-9]*')
    IMPORTED=$(echo "$RESPONSE_BODY" | grep -o '"imported":[0-9]*' | grep -o '[0-9]*')
    print_success "重新导入完成 (imported: $IMPORTED, skipped: $SKIPPED)"
else
    print_failure "重新导入失败 (HTTP $HTTP_CODE)"
    echo "$RESPONSE_BODY"
    exit 1
fi

# 步骤5: 验证原始记录未被修改（重复数据应被跳过而非更新）
print_step 5 "验证原始记录未被修改（重复数据应被跳过而非更新）"
LIST_RESPONSE=$(api_request_with_status "GET" "/syscall-detail?version=$TEST_VERSION&architecture=$TEST_ARCH" "$TOKEN")
HTTP_CODE=$(extract_http_code "$LIST_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$LIST_RESPONSE")

if [ "$HTTP_CODE" -ne 200 ]; then
    print_failure "查询更新后的记录失败 (HTTP $HTTP_CODE)"
    exit 1
fi

UPDATED_MODULE=$(echo "$RESPONSE_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
items = data if isinstance(data, list) else data.get('data', data.get('items', []))
for item in items:
    if item.get('id') == '$DETAIL_ID':
        print(item.get('module', ''))
        break
" 2>/dev/null)

UPDATED_PARAMETER_DESC=$(echo "$RESPONSE_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
items = data if isinstance(data, list) else data.get('data', data.get('items', []))
for item in items:
    if item.get('id') == '$DETAIL_ID':
        print(item.get('parameterDesc', ''))
        break
" 2>/dev/null)

UPDATED_MODULE_OWNER=$(echo "$RESPONSE_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
items = data if isinstance(data, list) else data.get('data', data.get('items', []))
for item in items:
    if item.get('id') == '$DETAIL_ID':
        print(item.get('moduleOwner', ''))
        break
" 2>/dev/null)

print_step "当前值" "module=$UPDATED_MODULE, parameterDesc=$UPDATED_PARAMETER_DESC, moduleOwner=$UPDATED_MODULE_OWNER"

TEST_PASSED=true

if [ "$UPDATED_MODULE" = "original_module" ]; then
    print_success "module 字段未被修改（保持原值: $UPDATED_MODULE）"
else
    print_failure "module 字段被意外修改: 期望 'original_module', 实际 '$UPDATED_MODULE'"
    TEST_PASSED=false
fi

if [ "$UPDATED_PARAMETER_DESC" = "原始参数说明" ]; then
    print_success "parameterDesc 字段未被修改（保持原值: $UPDATED_PARAMETER_DESC）"
else
    print_failure "parameterDesc 字段被意外修改: 期望 '原始参数说明', 实际 '$UPDATED_PARAMETER_DESC'"
    TEST_PASSED=false
fi

if [ "$UPDATED_MODULE_OWNER" = "original_owner" ]; then
    print_success "moduleOwner 字段未被修改（保持原值: $UPDATED_MODULE_OWNER）"
else
    print_failure "moduleOwner 字段被意外修改: 期望 'original_owner', 实际 '$UPDATED_MODULE_OWNER'"
    TEST_PASSED=false
fi

if [ "$TEST_PASSED" = true ]; then
    print_test_passed "Syscall详情重新导入重复数据跳过功能测试"
    exit 0
else
    print_failure "重新导入重复数据跳过功能测试失败"
    exit 1
fi
