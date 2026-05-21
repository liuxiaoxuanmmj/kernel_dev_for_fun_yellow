#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

print_header "Syscall导入Excel含自定义字段列测试"

BASE_URL="http://localhost:3000/api"
TOKEN=""
TOTAL=0
PASSED=0
FAILED=0

RESULT_DIR="$SCRIPT_DIR/../results"
mkdir -p "$RESULT_DIR"
RESULT_FILE="$RESULT_DIR/api-syscall-import-custom-fields.result"

FIELD_ID=""
DETAIL_IDS=()
IMPORT_VERSION="6.6"
IMPORT_ARCH="aarch64"
TEMP_FILE="/tmp/syscall_import_cf_test_$$.xlsx"

log() {
  echo "$1" | tee -a "$RESULT_FILE"
}

do_pass() {
  TOTAL=$((TOTAL + 1))
  PASSED=$((PASSED + 1))
  log "  ✓ PASS: $1"
}

do_fail() {
  TOTAL=$((TOTAL + 1))
  FAILED=$((FAILED + 1))
  log "  ✗ FAIL: $1"
}

do_request() {
  method="$1"
  endpoint="$2"
  data="$3"
  url="${BASE_URL}${endpoint}"

  if [ "$method" = "GET" ]; then
    response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$url" \
      -H "Content-Type: application/json" \
      -H "Authorization: Bearer $TOKEN")
  elif [ "$method" = "DELETE" ]; then
    response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X DELETE "$url" \
      -H "Content-Type: application/json" \
      -H "Authorization: Bearer $TOKEN")
  elif [ "$method" = "UPLOAD" ]; then
    response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "$url" \
      -H "Authorization: Bearer $TOKEN" \
      -F "file=@$data" \
      -F "version=$IMPORT_VERSION" \
      -F "architecture=$IMPORT_ARCH" \
      -F "updatedBy=test")
  else
    response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X "$method" "$url" \
      -H "Content-Type: application/json" \
      -H "Authorization: Bearer $TOKEN" \
      -d "$data")
  fi

  LAST_HTTP_CODE=$(echo "$response" | grep "HTTP_CODE" | cut -d':' -f2)
  LAST_BODY=$(echo "$response" | grep -v "HTTP_CODE")
}

extract_id() {
  body="$1"
  result=""
  result=$(echo "$body" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  if [ -z "$result" ]; then
    result=$(echo "$body" | grep -o '"id":[0-9]*' | head -1 | cut -d':' -f2)
  fi
  echo "$result"
}

get_field_id_by_name() {
  field_name="$1"
  list_resp
  list_resp=$(curl -s -X GET "$BASE_URL/syscall-detail/custom-fields" \
    -H "Authorization: Bearer $TOKEN")
  echo "$list_resp" | python3 -c "
import sys, json
data = json.load(sys.stdin)
for f in data:
    if f.get('fieldName') == '$field_name':
        print(f['id'])
        break
" 2>/dev/null
}

> "$RESULT_FILE"

log "========================================="
log "Syscall导入Excel含自定义字段列测试"
log "测试时间: $(date '+%Y-%m-%d %H:%M:%S')"
log "========================================="

print_step 1 "登录获取Token"
LOGIN_RESPONSE=$(login_and_get_token)
if ! check_login_success "$LOGIN_RESPONSE"; then
  print_failure "登录失败"
  exit 1
fi
TOKEN=$(extract_token "$LOGIN_RESPONSE")
log "✓ 登录成功"

print_step 2 "创建自定义字段import_test_field"
do_request "POST" "/syscall-detail/custom-fields" \
  '{"fieldName":"import_test_field","fieldLabel":"导入测试字段","createdBy":"test"}'
if [ "$LAST_HTTP_CODE" = "201" ] || [ "$LAST_HTTP_CODE" = "200" ]; then
  FIELD_ID=$(extract_id "$LAST_BODY")
  do_pass "创建自定义字段成功，id=$FIELD_ID"
elif [ "$LAST_HTTP_CODE" = "409" ]; then
  FIELD_ID=$(get_field_id_by_name "import_test_field")
  if [ -n "$FIELD_ID" ]; then
    do_pass "字段已存在，获取id=$FIELD_ID"
  else
    do_fail "字段已存在但无法获取ID"
    exit 1
  fi
else
  do_fail "创建自定义字段失败，状态码$LAST_HTTP_CODE"
  exit 1
fi

print_step 3 "创建包含自定义字段列的Excel文件"
TIMESTAMP=$(date +%s)
python3 << 'PYEOF'
import openpyxl
wb = openpyxl.Workbook()
ws = wb.active
ws.append(["模块", "系统调用", "参数", "参数说明", "参数选项", "模块Owner", "是否支持", "支持程度", "差异描述", "备注", "导入测试字段"])
ws.append(["import_cf_module", "import_cf_syscall_TIMESTAMP", "int fd", "文件描述符", "int", "test_owner", "是", "与linux一致", "", "测试备注1", "自定义值A"])
ws.append(["import_cf_module", "import_cf_syscall2_TIMESTAMP", "const char *", "文件路径", "const char*", "test_owner", "否", "不支持", "不支持该参数", "测试备注2", "自定义值B"])
ws.append(["import_cf_module", "import_cf_syscall3_TIMESTAMP", "size_t count", "读取字节数", "size_t", "test_owner", "是", "与linux有差异", "返回值差异", "测试备注3", ""])
wb.save("/tmp/syscall_import_cf_test_$$.xlsx".replace("$$", "$$"))
PYEOF

if [ -f "$TEMP_FILE" ]; then
  do_pass "创建Excel文件成功"
else
  python3 -c "
import openpyxl
wb = openpyxl.Workbook()
ws = wb.active
ws.append(['模块', '系统调用', '参数', '参数说明', '参数选项', '模块Owner', '是否支持', '支持程度', '差异描述', '备注', '导入测试字段'])
ws.append(['import_cf_module', 'import_cf_syscall_${TIMESTAMP}', 'int fd', '文件描述符', 'int', 'test_owner', '是', '与linux一致', '', '测试备注1', '自定义值A'])
ws.append(['import_cf_module', 'import_cf_syscall2_${TIMESTAMP}', 'const char *', '文件路径', 'const char*', 'test_owner', '否', '不支持', '不支持该参数', '测试备注2', '自定义值B'])
ws.append(['import_cf_module', 'import_cf_syscall3_${TIMESTAMP}', 'size_t count', '读取字节数', 'size_t', 'test_owner', '是', '与linux有差异', '返回值差异', '测试备注3', ''])
wb.save('${TEMP_FILE}')
"
  if [ -f "$TEMP_FILE" ]; then
    do_pass "创建Excel文件成功(重试)"
  else
    do_fail "创建Excel文件失败"
    exit 1
  fi
fi

print_step 4 "导入Excel文件"
do_request "UPLOAD" "/syscall-detail/import" "$TEMP_FILE"
log "  状态码: $LAST_HTTP_CODE"
log "  响应: $LAST_BODY"
if [ "$LAST_HTTP_CODE" = "200" ] || [ "$LAST_HTTP_CODE" = "201" ]; then
  imported=$(echo "$LAST_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
print(data.get('imported', 0))
" 2>/dev/null)
  if [ "$imported" -ge "1" ] 2>/dev/null; then
    do_pass "导入成功，imported=$imported"
  else
    do_fail "导入返回imported=0"
  fi
else
  do_fail "导入Excel - 期望200/201，实际$LAST_HTTP_CODE"
fi

print_step 5 "验证导入的syscall详情包含自定义字段值"
do_request "GET" "/syscall-detail?version=$IMPORT_VERSION&architecture=$IMPORT_ARCH"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  cfv_count=$(echo "$LAST_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
count = 0
detail_ids = []
for d in data:
    if d.get('module') == 'import_cf_module' and d.get('customFieldValues'):
        for v in d['customFieldValues']:
            if v.get('fieldId') == '$FIELD_ID' and v.get('value', '') != '':
                count += 1
                detail_ids.append(str(d.get('id')))
                print(f'detailId={d.get(\"id\")}, value={v.get(\"value\")}, version={v.get(\"version\")}, arch={v.get(\"architecture\")}')
        break
print(f'COUNT={count}')
for did in detail_ids:
    print(f'DETAIL_ID={did}')
" 2>/dev/null)
  log "  自定义字段值: $cfv_count"
  if echo "$cfv_count" | grep -q "COUNT=1\|COUNT=2"; then
    do_pass "导入的syscall详情包含自定义字段值"
    found_detail_id=$(echo "$cfv_count" | grep "DETAIL_ID=" | head -1 | cut -d'=' -f2)
    if [ -n "$found_detail_id" ]; then
      DETAIL_IDS+=("$found_detail_id")
    fi
  else
    do_fail "导入的syscall详情未包含自定义字段值"
  fi
else
  do_fail "查询导入结果 - 期望200，实际$LAST_HTTP_CODE"
fi

print_step 6 "验证自定义字段值的version和architecture与导入时指定的一致"
do_request "GET" "/syscall-detail?version=$IMPORT_VERSION&architecture=$IMPORT_ARCH"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  va_match=$(echo "$LAST_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
match = 0
for d in data:
    if d.get('module') == 'import_cf_module' and d.get('customFieldValues'):
        for v in d['customFieldValues']:
            if v.get('fieldId') == '$FIELD_ID':
                if v.get('version') == '$IMPORT_VERSION' and v.get('architecture') == '$IMPORT_ARCH':
                    match += 1
print(match)
" 2>/dev/null)
  if [ "$va_match" -ge "1" ] 2>/dev/null; then
    do_pass "自定义字段值的version=$IMPORT_VERSION, architecture=$IMPORT_ARCH与导入时指定的一致"
  else
    do_fail "自定义字段值的version/architecture与导入时不一致，match=$va_match"
  fi
else
  do_fail "验证version/architecture - 期望200，实际$LAST_HTTP_CODE"
fi

print_step 7 "验证自定义字段值'自定义值A'正确存储"
do_request "GET" "/syscall-detail?version=$IMPORT_VERSION&architecture=$IMPORT_ARCH"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  has_value_a=$(echo "$LAST_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
found = 0
for d in data:
    if d.get('customFieldValues'):
        for v in d['customFieldValues']:
            if v.get('fieldId') == '$FIELD_ID' and v.get('value') == '自定义值A':
                found = 1
                break
    if found:
        break
print(found)
" 2>/dev/null)
  if [ "$has_value_a" = "1" ]; then
    do_pass "自定义字段值'自定义值A'正确存储"
  else
    do_fail "自定义字段值'自定义值A'未找到"
  fi
else
  do_fail "验证自定义值A - 期望200，实际$LAST_HTTP_CODE"
fi

print_step 8 "验证空自定义字段值不创建记录（第3行导入测试字段为空）"
do_request "GET" "/syscall-detail?version=$IMPORT_VERSION&architecture=$IMPORT_ARCH"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  empty_cf=$(echo "$LAST_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
empty_count = 0
for d in data:
    if d.get('module') == 'import_cf_module' and d.get('customFieldValues'):
        for v in d['customFieldValues']:
            if v.get('fieldId') == '$FIELD_ID' and v.get('value') == '':
                empty_count += 1
print(empty_count)
" 2>/dev/null)
  if [ "$empty_cf" = "0" ]; then
    do_pass "空自定义字段值不创建记录"
  else
    do_fail "空自定义字段值不应创建记录，但发现$empty_cf条"
  fi
else
  do_fail "验证空自定义字段 - 期望200，实际$LAST_HTTP_CODE"
fi

print_step 9 "收集所有导入的详情ID用于清理"
ALL_DETAIL_IDS=$(do_request "GET" "/syscall-detail?version=$IMPORT_VERSION&architecture=$IMPORT_ARCH" 2>/dev/null
  echo "$LAST_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
for d in data:
    if d.get('module') == 'import_cf_module':
        print(d.get('id'))
" 2>/dev/null)

print_step 10 "清理测试数据"
for ID in $ALL_DETAIL_IDS; do
  if [ -n "$ID" ]; then
    do_request "DELETE" "/syscall-detail/$ID"
    log "  删除详情$ID: $LAST_HTTP_CODE"
  fi
done
if [ -n "$FIELD_ID" ]; then
  do_request "DELETE" "/syscall-detail/custom-fields/$FIELD_ID"
  log "  删除自定义字段: $LAST_HTTP_CODE"
fi
rm -f "$TEMP_FILE"
TOTAL=$((TOTAL + 1))
PASSED=$((PASSED + 1))
log "  ✓ PASS: 清理测试数据完成"

log ""
log "========================================="
log "测试结果汇总"
log "========================================="
log "总测试数: $TOTAL"
log "通过: $PASSED"
log "失败: $FAILED"
log "结果文件: $RESULT_FILE"
log "========================================="

if [ $FAILED -eq 0 ]; then
  log "所有测试通过!"
  exit 0
else
  log "存在失败的测试"
  exit 1
fi
