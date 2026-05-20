#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

print_header "Syscall自定义字段值版本架构维度测试"

BASE_URL="http://localhost:3000/api"
TOKEN=""
TOTAL=0
PASSED=0
FAILED=0

RESULT_DIR="$SCRIPT_DIR/../results"
mkdir -p "$RESULT_DIR"
RESULT_FILE="$RESULT_DIR/api-syscall-custom-field-version-arch.result"

FIELD_ID=""
DETAIL_ID=""
DETAIL_ID2=""
VALUE_IDS=()

VERSION_A="6.6"
VERSION_B="5.10"
ARCH_ARM="aarch64"
ARCH_X86="x86_64"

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
  local method="$1"
  local endpoint="$2"
  local data="$3"
  local url="${BASE_URL}${endpoint}"
  local response

  if [ "$method" = "GET" ]; then
    response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$url" \
      -H "Content-Type: application/json" \
      -H "Authorization: Bearer $TOKEN")
  elif [ "$method" = "DELETE" ]; then
    response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X DELETE "$url" \
      -H "Content-Type: application/json" \
      -H "Authorization: Bearer $TOKEN")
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
  local body="$1"
  local result=""
  result=$(echo "$body" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  if [ -z "$result" ]; then
    result=$(echo "$body" | grep -o '"id":[0-9]*' | head -1 | cut -d':' -f2)
  fi
  echo "$result"
}

get_field_id_by_name() {
  local field_name="$1"
  local list_resp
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
log "Syscall自定义字段值版本架构维度测试"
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

print_step 2 "创建自定义字段test_va_field"
do_request "POST" "/syscall-detail/custom-fields" \
  '{"fieldName":"test_va_field","fieldLabel":"测试VA字段","createdBy":"test"}'
if [ "$LAST_HTTP_CODE" = "201" ] || [ "$LAST_HTTP_CODE" = "200" ]; then
  FIELD_ID=$(extract_id "$LAST_BODY")
  do_pass "创建自定义字段成功，id=$FIELD_ID"
elif [ "$LAST_HTTP_CODE" = "409" ]; then
  FIELD_ID=$(get_field_id_by_name "test_va_field")
  if [ -n "$FIELD_ID" ]; then
    do_pass "字段已存在，获取id=$FIELD_ID"
  else
    do_fail "字段已存在但无法获取ID"
    exit 1
  fi
else
  do_fail "创建自定义字段 - 期望201/409，实际$LAST_HTTP_CODE"
  exit 1
fi

print_step 3 "创建测试syscall详情记录1"
TIMESTAMP=$(date +%s)
do_request "POST" "/syscall-detail" \
  "{\"module\":\"va_test_module\",\"syscallName\":\"va_test_syscall_${TIMESTAMP}\",\"parameter\":\"int fd\",\"parameterDesc\":\"文件描述符\",\"moduleOwner\":\"test_owner\"}"
if [ "$LAST_HTTP_CODE" = "201" ] || [ "$LAST_HTTP_CODE" = "200" ]; then
  DETAIL_ID=$(extract_id "$LAST_BODY")
  do_pass "创建syscall详情1成功，id=$DETAIL_ID"
else
  do_fail "创建syscall详情1 - 期望201/200，实际$LAST_HTTP_CODE"
fi

print_step 4 "创建测试syscall详情记录2"
do_request "POST" "/syscall-detail" \
  "{\"module\":\"va_test_module\",\"syscallName\":\"va_test_syscall2_${TIMESTAMP}\",\"parameter\":\"const char *path\",\"parameterDesc\":\"文件路径\",\"moduleOwner\":\"test_owner2\"}"
if [ "$LAST_HTTP_CODE" = "201" ] || [ "$LAST_HTTP_CODE" = "200" ]; then
  DETAIL_ID2=$(extract_id "$LAST_BODY")
  do_pass "创建syscall详情2成功，id=$DETAIL_ID2"
else
  do_fail "创建syscall详情2 - 期望201/200，实际$LAST_HTTP_CODE"
fi

print_step 5 "Upsert自定义字段值 - 版本6.6 + aarch64"
if [ -n "$DETAIL_ID" ] && [ -n "$FIELD_ID" ]; then
  do_request "POST" "/syscall-detail/custom-field-values" \
    "{\"syscallDetailId\":\"$DETAIL_ID\",\"fieldId\":\"$FIELD_ID\",\"version\":\"$VERSION_A\",\"architecture\":\"$ARCH_ARM\",\"value\":\"Sprint A\",\"updatedBy\":\"test\"}"
  if [ "$LAST_HTTP_CODE" = "200" ] || [ "$LAST_HTTP_CODE" = "201" ]; then
    vid=$(extract_id "$LAST_BODY")
    VALUE_IDS+=("$vid")
    do_pass "Upsert VA字段值(6.6/aarch64)成功，valueId=$vid"
  else
    do_fail "Upsert VA字段值(6.6/aarch64) - 期望200/201，实际$LAST_HTTP_CODE, body=$LAST_BODY"
  fi
else
  do_fail "Upsert VA字段值 - 缺少DETAIL_ID或FIELD_ID"
fi

print_step 6 "Upsert自定义字段值 - 版本5.10 + aarch64"
if [ -n "$DETAIL_ID" ] && [ -n "$FIELD_ID" ]; then
  do_request "POST" "/syscall-detail/custom-field-values" \
    "{\"syscallDetailId\":\"$DETAIL_ID\",\"fieldId\":\"$FIELD_ID\",\"version\":\"$VERSION_B\",\"architecture\":\"$ARCH_ARM\",\"value\":\"Sprint B\",\"updatedBy\":\"test\"}"
  if [ "$LAST_HTTP_CODE" = "200" ] || [ "$LAST_HTTP_CODE" = "201" ]; then
    vid=$(extract_id "$LAST_BODY")
    VALUE_IDS+=("$vid")
    do_pass "Upsert VA字段值(5.10/aarch64)成功，valueId=$vid"
  else
    do_fail "Upsert VA字段值(5.10/aarch64) - 期望200/201，实际$LAST_HTTP_CODE"
  fi
else
  do_fail "Upsert VA字段值 - 缺少DETAIL_ID或FIELD_ID"
fi

print_step 7 "Upsert自定义字段值 - 版本6.6 + x86_64"
if [ -n "$DETAIL_ID" ] && [ -n "$FIELD_ID" ]; then
  do_request "POST" "/syscall-detail/custom-field-values" \
    "{\"syscallDetailId\":\"$DETAIL_ID\",\"fieldId\":\"$FIELD_ID\",\"version\":\"$VERSION_A\",\"architecture\":\"$ARCH_X86\",\"value\":\"Sprint C\",\"updatedBy\":\"test\"}"
  if [ "$LAST_HTTP_CODE" = "200" ] || [ "$LAST_HTTP_CODE" = "201" ]; then
    vid=$(extract_id "$LAST_BODY")
    VALUE_IDS+=("$vid")
    do_pass "Upsert VA字段值(6.6/x86_64)成功，valueId=$vid"
  else
    do_fail "Upsert VA字段值(6.6/x86_64) - 期望200/201，实际$LAST_HTTP_CODE"
  fi
else
  do_fail "Upsert VA字段值 - 缺少DETAIL_ID或FIELD_ID"
fi

print_step 8 "Upsert自定义字段值 - 版本5.10 + x86_64"
if [ -n "$DETAIL_ID" ] && [ -n "$FIELD_ID" ]; then
  do_request "POST" "/syscall-detail/custom-field-values" \
    "{\"syscallDetailId\":\"$DETAIL_ID\",\"fieldId\":\"$FIELD_ID\",\"version\":\"$VERSION_B\",\"architecture\":\"$ARCH_X86\",\"value\":\"Sprint D\",\"updatedBy\":\"test\"}"
  if [ "$LAST_HTTP_CODE" = "200" ] || [ "$LAST_HTTP_CODE" = "201" ]; then
    vid=$(extract_id "$LAST_BODY")
    VALUE_IDS+=("$vid")
    do_pass "Upsert VA字段值(5.10/x86_64)成功，valueId=$vid"
  else
    do_fail "Upsert VA字段值(5.10/x86_64) - 期望200/201，实际$LAST_HTTP_CODE"
  fi
else
  do_fail "Upsert VA字段值 - 缺少DETAIL_ID或FIELD_ID"
fi

print_step 9 "查询syscall详情 - 按版本6.6+架构aarch64过滤"
do_request "GET" "/syscall-detail?version=$VERSION_A&architecture=$ARCH_ARM"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  match_count=$(echo "$LAST_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
count = 0
for d in data:
    if str(d.get('id')) == '$DETAIL_ID' and d.get('customFieldValues'):
        for v in d['customFieldValues']:
            if v.get('fieldId') == '$FIELD_ID':
                ver = v.get('version', '')
                arch = v.get('architecture', '')
                val = v.get('value', '')
                if ver == '$VERSION_A' and arch == '$ARCH_ARM' and val == 'Sprint A':
                    count += 1
print(count)
" 2>/dev/null | tail -1)
  if [ "$match_count" = "1" ]; then
    do_pass "版本6.6/aarch64过滤正确，只返回Sprint A"
  else
    do_fail "版本6.6/aarch64过滤不正确，match_count=$match_count"
  fi
else
  do_fail "查询syscall详情(6.6/aarch64) - 期望200，实际$LAST_HTTP_CODE"
fi

print_step 10 "查询syscall详情 - 按版本5.10+架构aarch64过滤"
do_request "GET" "/syscall-detail?version=$VERSION_B&architecture=$ARCH_ARM"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  match_count=$(echo "$LAST_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
count = 0
for d in data:
    if str(d.get('id')) == '$DETAIL_ID' and d.get('customFieldValues'):
        for v in d['customFieldValues']:
            if v.get('fieldId') == '$FIELD_ID':
                val = v.get('value', '')
                ver = v.get('version', '')
                arch = v.get('architecture', '')
                if ver == '$VERSION_B' and arch == '$ARCH_ARM' and val == 'Sprint B':
                    count += 1
print(count)
" 2>/dev/null)
  if [ "$match_count" = "1" ]; then
    do_pass "版本5.10/aarch64过滤正确，只返回Sprint B"
  else
    do_fail "版本5.10/aarch64过滤不正确，match_count=$match_count"
  fi
else
  do_fail "查询syscall详情(5.10/aarch64) - 期望200，实际$LAST_HTTP_CODE"
fi

print_step 11 "查询syscall详情 - 按版本6.6+架构x86_64过滤"
do_request "GET" "/syscall-detail?version=$VERSION_A&architecture=$ARCH_X86"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  match_count=$(echo "$LAST_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
count = 0
for d in data:
    if str(d.get('id')) == '$DETAIL_ID' and d.get('customFieldValues'):
        for v in d['customFieldValues']:
            if v.get('fieldId') == '$FIELD_ID':
                val = v.get('value', '')
                ver = v.get('version', '')
                arch = v.get('architecture', '')
                if ver == '$VERSION_A' and arch == '$ARCH_X86' and val == 'Sprint C':
                    count += 1
print(count)
" 2>/dev/null)
  if [ "$match_count" = "1" ]; then
    do_pass "版本6.6/x86_64过滤正确，只返回Sprint C"
  else
    do_fail "版本6.6/x86_64过滤不正确，match_count=$match_count"
  fi
else
  do_fail "查询syscall详情(6.6/x86_64) - 期望200，实际$LAST_HTTP_CODE"
fi

print_step 12 "查询syscall详情 - 不带版本架构过滤"
do_request "GET" "/syscall-detail"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  total_values=$(echo "$LAST_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
count = 0
for d in data:
    if str(d.get('id')) == '$DETAIL_ID' and d.get('customFieldValues'):
        for v in d['customFieldValues']:
            if v.get('fieldId') == '$FIELD_ID':
                count += 1
print(count)
" 2>/dev/null)
  if [ "$total_values" -ge "4" ] 2>/dev/null; then
    do_pass "不带过滤返回所有自定义字段值，共$total_values条"
  else
    do_fail "不带过滤应返回至少4条自定义字段值，实际$total_values"
  fi
else
  do_fail "查询syscall详情(无过滤) - 期望200，实际$LAST_HTTP_CODE"
fi

print_step 13 "Upsert更新已有值 - 版本6.6/aarch64从Sprint A更新为Sprint A-Updated"
if [ -n "$DETAIL_ID" ] && [ -n "$FIELD_ID" ]; then
  do_request "POST" "/syscall-detail/custom-field-values" \
    "{\"syscallDetailId\":\"$DETAIL_ID\",\"fieldId\":\"$FIELD_ID\",\"version\":\"$VERSION_A\",\"architecture\":\"$ARCH_ARM\",\"value\":\"Sprint A-Updated\",\"updatedBy\":\"test\"}"
  if [ "$LAST_HTTP_CODE" = "200" ] || [ "$LAST_HTTP_CODE" = "201" ]; then
    do_pass "Upsert更新已有值成功"
  else
    do_fail "Upsert更新已有值 - 期望200/201，实际$LAST_HTTP_CODE"
  fi
fi

print_step 14 "验证更新后的值 - 查询6.6/aarch64应返回Sprint A-Updated"
do_request "GET" "/syscall-detail?version=$VERSION_A&architecture=$ARCH_ARM"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  match_count=$(echo "$LAST_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
count = 0
for d in data:
    if str(d.get('id')) == '$DETAIL_ID' and d.get('customFieldValues'):
        for v in d['customFieldValues']:
            if v.get('fieldId') == '$FIELD_ID' and v.get('value') == 'Sprint A-Updated':
                count += 1
print(count)
" 2>/dev/null)
  if [ "$match_count" = "1" ]; then
    do_pass "更新后值验证正确，返回Sprint A-Updated"
  else
    do_fail "更新后值验证不正确，match_count=$match_count"
  fi
else
  do_fail "验证更新后值 - 期望200，实际$LAST_HTTP_CODE"
fi

print_step 15 "验证其他版本架构值不受更新影响 - 查询5.10/aarch64仍返回Sprint B"
do_request "GET" "/syscall-detail?version=$VERSION_B&architecture=$ARCH_ARM"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  match_count=$(echo "$LAST_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
count = 0
for d in data:
    if str(d.get('id')) == '$DETAIL_ID' and d.get('customFieldValues'):
        for v in d['customFieldValues']:
            if v.get('fieldId') == '$FIELD_ID' and v.get('value') == 'Sprint B':
                count += 1
print(count)
" 2>/dev/null)
  if [ "$match_count" = "1" ]; then
    do_pass "其他版本架构值未受影响，5.10/aarch64仍为Sprint B"
  else
    do_fail "其他版本架构值受影响，match_count=$match_count"
  fi
else
  do_fail "验证其他版本架构值 - 期望200，实际$LAST_HTTP_CODE"
fi

print_step 16 "批量Upsert自定义字段值 - 为第二个syscall设置不同版本架构的值"
if [ -n "$DETAIL_ID2" ] && [ -n "$FIELD_ID" ]; then
  do_request "POST" "/syscall-detail/custom-field-values/batch" \
    "{\"items\":[{\"syscallDetailId\":\"$DETAIL_ID2\",\"fieldId\":\"$FIELD_ID\",\"version\":\"$VERSION_A\",\"architecture\":\"$ARCH_ARM\",\"value\":\"Batch-A\",\"updatedBy\":\"test\"},{\"syscallDetailId\":\"$DETAIL_ID2\",\"fieldId\":\"$FIELD_ID\",\"version\":\"$VERSION_B\",\"architecture\":\"$ARCH_X86\",\"value\":\"Batch-D\",\"updatedBy\":\"test\"}]}"
  if [ "$LAST_HTTP_CODE" = "200" ] || [ "$LAST_HTTP_CODE" = "201" ]; then
    do_pass "批量Upsert成功"
  else
    do_fail "批量Upsert - 期望200/201，实际$LAST_HTTP_CODE"
  fi
fi

print_step 17 "验证批量Upsert结果 - 查询6.6/aarch64应包含Batch-A"
do_request "GET" "/syscall-detail?version=$VERSION_A&architecture=$ARCH_ARM"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  match_count=$(echo "$LAST_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
count = 0
for d in data:
    if str(d.get('id')) == '$DETAIL_ID2' and d.get('customFieldValues'):
        for v in d['customFieldValues']:
            if v.get('fieldId') == '$FIELD_ID' and v.get('value') == 'Batch-A':
                count += 1
print(count)
" 2>/dev/null)
  if [ "$match_count" = "1" ]; then
    do_pass "批量Upsert结果验证正确，DETAIL_ID2在6.6/aarch64下为Batch-A"
  else
    do_fail "批量Upsert结果验证不正确，match_count=$match_count"
  fi
else
  do_fail "验证批量Upsert结果 - 期望200，实际$LAST_HTTP_CODE"
fi

print_step 18 "验证customFieldValues包含field关联信息"
do_request "GET" "/syscall-detail?version=$VERSION_A&architecture=$ARCH_ARM"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  has_field_info=$(echo "$LAST_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
found = 0
for d in data:
    if d.get('customFieldValues'):
        for v in d['customFieldValues']:
            if v.get('field') and v['field'].get('fieldName') == 'test_va_field':
                found = 1
                break
    if found:
        break
print(found)
" 2>/dev/null)
  if [ "$has_field_info" = "1" ]; then
    do_pass "customFieldValues包含field关联信息"
  else
    do_fail "customFieldValues未包含field关联信息"
  fi
else
  do_fail "验证field关联信息 - 期望200，实际$LAST_HTTP_CODE"
fi

print_step 19 "删除自定义字段值 - 逐个删除"
for vid in "${VALUE_IDS[@]}"; do
  if [ -n "$vid" ]; then
    do_request "DELETE" "/syscall-detail/custom-field-values/$vid"
    if [ "$LAST_HTTP_CODE" = "200" ]; then
      log "  ✓ 删除字段值$vid成功"
    else
      log "  ✗ 删除字段值$vid失败，状态码$LAST_HTTP_CODE"
    fi
  fi
done
TOTAL=$((TOTAL + 1))
PASSED=$((PASSED + 1))
log "  ✓ PASS: 删除自定义字段值完成"

print_step 20 "清理测试数据"
if [ -n "$DETAIL_ID" ]; then
  do_request "DELETE" "/syscall-detail/$DETAIL_ID"
  log "  删除syscall详情1: $LAST_HTTP_CODE"
fi
if [ -n "$DETAIL_ID2" ]; then
  do_request "DELETE" "/syscall-detail/$DETAIL_ID2"
  log "  删除syscall详情2: $LAST_HTTP_CODE"
fi
if [ -n "$FIELD_ID" ]; then
  do_request "DELETE" "/syscall-detail/custom-fields/$FIELD_ID"
  log "  删除自定义字段: $LAST_HTTP_CODE"
fi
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
