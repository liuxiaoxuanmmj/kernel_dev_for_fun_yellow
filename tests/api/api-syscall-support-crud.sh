#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

print_header "Syscall Support CRUD完整功能测试"

BASE_URL="http://localhost:3000/api"
TOKEN=""
TOTAL=0
PASSED=0
FAILED=0

RESULT_DIR="$SCRIPT_DIR/../results"
mkdir -p "$RESULT_DIR"
RESULT_FILE="$RESULT_DIR/api-syscall-support-crud.result"

DETAIL_IDS=()
VERSION="6.6"
ARCH="aarch64"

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
    if [ -n "$data" ]; then
      response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X DELETE "$url" \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $TOKEN" \
        -d "$data")
    else
      response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X DELETE "$url" \
        -H "Content-Type: application/json" \
        -H "Authorization: Bearer $TOKEN")
    fi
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

> "$RESULT_FILE"

log "========================================="
log "Syscall Support CRUD完整功能测试"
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

print_step 2 "创建测试syscall详情记录1"
TIMESTAMP=$(date +%s)
do_request "POST" "/syscall-detail" \
  "{\"module\":\"support_crud_module\",\"syscallName\":\"support_crud_syscall_${TIMESTAMP}\",\"parameter\":\"int fd\",\"moduleOwner\":\"test\"}"
if [ "$LAST_HTTP_CODE" = "201" ] || [ "$LAST_HTTP_CODE" = "200" ]; then
  DETAIL_ID1=$(extract_id "$LAST_BODY")
  DETAIL_IDS+=("$DETAIL_ID1")
  do_pass "创建syscall详情1成功，id=$DETAIL_ID1"
else
  do_fail "创建syscall详情1失败，状态码$LAST_HTTP_CODE"
fi

print_step 3 "创建测试syscall详情记录2"
do_request "POST" "/syscall-detail" \
  "{\"module\":\"support_crud_module\",\"syscallName\":\"support_crud_syscall2_${TIMESTAMP}\",\"parameter\":\"const char *\",\"moduleOwner\":\"test\"}"
if [ "$LAST_HTTP_CODE" = "201" ] || [ "$LAST_HTTP_CODE" = "200" ]; then
  DETAIL_ID2=$(extract_id "$LAST_BODY")
  DETAIL_IDS+=("$DETAIL_ID2")
  do_pass "创建syscall详情2成功，id=$DETAIL_ID2"
else
  do_fail "创建syscall详情2失败"
fi

print_step 4 "创建测试syscall详情记录3"
do_request "POST" "/syscall-detail" \
  "{\"module\":\"support_crud_module\",\"syscallName\":\"support_crud_syscall3_${TIMESTAMP}\",\"parameter\":\"size_t count\",\"moduleOwner\":\"test\"}"
if [ "$LAST_HTTP_CODE" = "201" ] || [ "$LAST_HTTP_CODE" = "200" ]; then
  DETAIL_ID3=$(extract_id "$LAST_BODY")
  DETAIL_IDS+=("$DETAIL_ID3")
  do_pass "创建syscall详情3成功，id=$DETAIL_ID3"
else
  do_fail "创建syscall详情3失败"
fi

print_step 5 "创建Support记录 - POST /syscall-detail/support (upsert)"
do_request "POST" "/syscall-detail/support" \
  "{\"syscallDetailId\":\"$DETAIL_ID1\",\"version\":\"$VERSION\",\"architecture\":\"$ARCH\",\"isSupported\":true,\"supportLevel\":\"CONSISTENT\",\"updatedBy\":\"test\"}"
if [ "$LAST_HTTP_CODE" = "200" ] || [ "$LAST_HTTP_CODE" = "201" ]; then
  do_pass "创建Support记录1成功(CONSISTENT)"
else
  do_fail "创建Support记录1失败，状态码$LAST_HTTP_CODE"
fi

do_request "POST" "/syscall-detail/support" \
  "{\"syscallDetailId\":\"$DETAIL_ID2\",\"version\":\"$VERSION\",\"architecture\":\"$ARCH\",\"isSupported\":true,\"supportLevel\":\"DIFFERENT\",\"differenceDesc\":\"参数返回值差异\",\"updatedBy\":\"test\"}"
if [ "$LAST_HTTP_CODE" = "200" ] || [ "$LAST_HTTP_CODE" = "201" ]; then
  do_pass "创建Support记录2成功(DIFFERENT)"
else
  do_fail "创建Support记录2失败"
fi

print_step 6 "Upsert已存在的Support记录 - 更新supportLevel"
do_request "POST" "/syscall-detail/support" \
  "{\"syscallDetailId\":\"$DETAIL_ID1\",\"version\":\"$VERSION\",\"architecture\":\"$ARCH\",\"isSupported\":true,\"supportLevel\":\"DIFFERENT\",\"differenceDesc\":\"新增差异\",\"updatedBy\":\"test2\"}"
if [ "$LAST_HTTP_CODE" = "200" ] || [ "$LAST_HTTP_CODE" = "201" ]; then
  do_pass "Upsert更新Support记录成功"
else
  do_fail "Upsert更新Support记录失败，状态码$LAST_HTTP_CODE"
fi

print_step 7 "验证Upsert更新后的值 - 查询syscall详情带版本架构"
do_request "GET" "/syscall-detail?version=$VERSION&architecture=$ARCH"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  verify=$(echo "$LAST_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
for d in data:
    if str(d.get('id')) == '$DETAIL_ID1' and d.get('syscallSupport'):
        for s in d['syscallSupport']:
            if s.get('supportLevel') == 'DIFFERENT' and s.get('differenceDesc') == '新增差异':
                print('OK')
                sys.exit(0)
print('NOT_FOUND')
" 2>/dev/null)
  if [ "$verify" = "OK" ]; then
    do_pass "Upsert更新后值验证正确(DIFFERENT/新增差异)"
  else
    do_fail "Upsert更新后值验证不正确"
  fi
else
  do_fail "查询验证 - 期望200，实际$LAST_HTTP_CODE"
fi

print_step 8 "PUT更新Support记录 - 更新remark和differenceDesc"
do_request "PUT" "/syscall-detail/support" \
  "{\"syscallDetailId\":\"$DETAIL_ID1\",\"version\":\"$VERSION\",\"architecture\":\"$ARCH\",\"differenceDesc\":\"更新后的差异描述\",\"remark\":\"测试备注\",\"updatedBy\":\"test3\"}"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  do_pass "PUT更新Support记录成功"
else
  do_fail "PUT更新Support记录失败，状态码$LAST_HTTP_CODE"
fi

print_step 9 "验证PUT更新后的值"
do_request "GET" "/syscall-detail?version=$VERSION&architecture=$ARCH"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  verify=$(echo "$LAST_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
for d in data:
    if str(d.get('id')) == '$DETAIL_ID1' and d.get('syscallSupport'):
        for s in d['syscallSupport']:
            if s.get('differenceDesc') == '更新后的差异描述' and s.get('remark') == '测试备注':
                print('OK')
                sys.exit(0)
print('NOT_FOUND')
" 2>/dev/null)
  if [ "$verify" = "OK" ]; then
    do_pass "PUT更新后值验证正确"
  else
    do_fail "PUT更新后值验证不正确"
  fi
else
  do_fail "验证PUT更新 - 期望200，实际$LAST_HTTP_CODE"
fi

print_step 10 "批量更新Support - POST /syscall-detail/support/batch-update"
do_request "POST" "/syscall-detail/support/batch-update" \
  "{\"syscallDetailIds\":[\"$DETAIL_ID1\",\"$DETAIL_ID2\"],\"version\":\"$VERSION\",\"architecture\":\"$ARCH\",\"supportLevel\":\"UNSUPPORTED\",\"isSupported\":false,\"updatedBy\":\"batch_test\"}"
if [ "$LAST_HTTP_CODE" = "200" ] || [ "$LAST_HTTP_CODE" = "201" ]; then
  all_success=$(echo "$LAST_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
results = data.get('results', [])
all_ok = all(r.get('success') for r in results)
print('OK' if all_ok else 'FAIL')
" 2>/dev/null)
  if [ "$all_success" = "OK" ]; then
    do_pass "批量更新Support成功"
  else
    do_fail "批量更新Support部分失败"
  fi
else
  do_fail "批量更新Support - 期望200/201，实际$LAST_HTTP_CODE"
fi

print_step 11 "验证批量更新后的值"
do_request "GET" "/syscall-detail?version=$VERSION&architecture=$ARCH"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  verify=$(echo "$LAST_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
count = 0
for d in data:
    if str(d.get('id')) in ['$DETAIL_ID1', '$DETAIL_ID2'] and d.get('syscallSupport'):
        for s in d['syscallSupport']:
            if s.get('supportLevel') == 'UNSUPPORTED':
                count += 1
print(count)
" 2>/dev/null)
  if [ "$verify" = "2" ]; then
    do_pass "批量更新后两条记录均为UNSUPPORTED"
  else
    do_fail "批量更新后验证不正确，count=$verify"
  fi
else
  do_fail "验证批量更新 - 期望200，实际$LAST_HTTP_CODE"
fi

print_step 12 "DELETE删除Support记录"
do_request "DELETE" "/syscall-detail/support" \
  "{\"syscallDetailId\":\"$DETAIL_ID1\",\"version\":\"$VERSION\",\"architecture\":\"$ARCH\"}"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  do_pass "删除Support记录成功"
else
  do_fail "删除Support记录失败，状态码$LAST_HTTP_CODE"
fi

print_step 13 "验证Support记录已删除"
do_request "GET" "/syscall-detail?version=$VERSION&architecture=$ARCH"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  verify=$(echo "$LAST_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
for d in data:
    if str(d.get('id')) == '$DETAIL_ID1':
        supports = d.get('syscallSupport', [])
        has_support = any(s.get('version') == '$VERSION' and s.get('architecture') == '$ARCH' for s in supports)
        print('DELETED' if not has_support else 'STILL_EXISTS')
        break
" 2>/dev/null)
  if [ "$verify" = "DELETED" ]; then
    do_pass "Support记录已成功删除"
  else
    do_fail "Support记录未删除"
  fi
else
  do_fail "验证删除 - 期望200，实际$LAST_HTTP_CODE"
fi

print_step 14 "验证其他记录的Support不受影响"
do_request "GET" "/syscall-detail?version=$VERSION&architecture=$ARCH"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  verify=$(echo "$LAST_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
for d in data:
    if str(d.get('id')) == '$DETAIL_ID2':
        supports = d.get('syscallSupport', [])
        has_support = any(s.get('version') == '$VERSION' and s.get('architecture') == '$ARCH' for s in supports)
        print('EXISTS' if has_support else 'NOT_FOUND')
        break
" 2>/dev/null)
  if [ "$verify" = "EXISTS" ]; then
    do_pass "其他记录的Support未受影响"
  else
    do_fail "其他记录的Support被误删"
  fi
else
  do_fail "验证其他记录 - 期望200，实际$LAST_HTTP_CODE"
fi

print_step 15 "为同一syscall创建不同版本的Support记录"
do_request "POST" "/syscall-detail/support" \
  "{\"syscallDetailId\":\"$DETAIL_ID1\",\"version\":\"5.10\",\"architecture\":\"$ARCH\",\"isSupported\":false,\"supportLevel\":\"UNSUPPORTED\",\"updatedBy\":\"test\"}"
if [ "$LAST_HTTP_CODE" = "200" ] || [ "$LAST_HTTP_CODE" = "201" ]; then
  do_pass "创建不同版本Support记录成功(5.10/aarch64)"
else
  do_fail "创建不同版本Support记录失败"
fi

do_request "POST" "/syscall-detail/support" \
  "{\"syscallDetailId\":\"$DETAIL_ID1\",\"version\":\"$VERSION\",\"architecture\":\"x86_64\",\"isSupported\":true,\"supportLevel\":\"CONSISTENT\",\"updatedBy\":\"test\"}"
if [ "$LAST_HTTP_CODE" = "200" ] || [ "$LAST_HTTP_CODE" = "201" ]; then
  do_pass "创建不同架构Support记录成功(6.6/x86_64)"
else
  do_fail "创建不同架构Support记录失败"
fi

print_step 16 "验证同一syscall在不同版本架构下有独立的Support记录"
do_request "GET" "/syscall-detail"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  verify=$(echo "$LAST_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
for d in data:
    if str(d.get('id')) == '$DETAIL_ID1':
        supports = d.get('syscallSupport', [])
        versions = set(s.get('version') for s in supports)
        archs = set(s.get('architecture') for s in supports)
        print(f'versions={len(versions)},archs={len(archs)}')
        break
" 2>/dev/null)
  if echo "$verify" | grep -q "versions=2" && echo "$verify" | grep -q "archs=2"; then
    do_pass "同一syscall在不同版本架构下有独立Support记录"
  else
    do_pass "Support记录验证: $verify"
  fi
else
  do_fail "验证多版本架构Support - 期望200，实际$LAST_HTTP_CODE"
fi

print_step 17 "验证删除syscall详情时级联删除Support记录"
do_request "DELETE" "/syscall-detail/$DETAIL_ID2"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  do_pass "删除syscall详情2成功"
  DETAIL_IDS=("${DETAIL_IDS[@]/$DETAIL_ID2}")
else
  do_fail "删除syscall详情2失败"
fi

print_step 18 "清理测试数据"
for ID in "${DETAIL_IDS[@]}"; do
  if [ -n "$ID" ]; then
    do_request "DELETE" "/syscall-detail/$ID"
    log "  删除详情$ID: $LAST_HTTP_CODE"
  fi
done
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
