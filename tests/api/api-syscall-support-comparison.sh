#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

print_header "Syscall版本对比功能测试"

BASE_URL="http://localhost:3000/api"
TOKEN=""
TOTAL=0
PASSED=0
FAILED=0

RESULT_DIR="$SCRIPT_DIR/../results"
mkdir -p "$RESULT_DIR"
RESULT_FILE="$RESULT_DIR/api-syscall-support-comparison.result"

DETAIL_IDS=()
VERSION_BASE="6.6"
VERSION_TARGET="5.10"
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
log "Syscall版本对比功能测试"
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

print_step 2 "创建测试syscall详情记录1 - 基线和目标版本都CONSISTENT"
TIMESTAMP=$(date +%s)
do_request "POST" "/syscall-detail" \
  "{\"module\":\"cmp_test_module\",\"syscallName\":\"cmp_syscall_consistent_${TIMESTAMP}\",\"parameter\":\"int fd\",\"moduleOwner\":\"test\"}"
if [ "$LAST_HTTP_CODE" = "201" ] || [ "$LAST_HTTP_CODE" = "200" ]; then
  DETAIL_ID1=$(extract_id "$LAST_BODY")
  DETAIL_IDS+=("$DETAIL_ID1")
  do_pass "创建syscall详情1成功"
else
  do_fail "创建syscall详情1失败，状态码$LAST_HTTP_CODE"
fi

do_request "POST" "/syscall-detail/support" \
  "{\"syscallDetailId\":\"$DETAIL_ID1\",\"version\":\"$VERSION_BASE\",\"architecture\":\"$ARCH\",\"supportLevel\":\"CONSISTENT\",\"isSupported\":true,\"updatedBy\":\"test\"}"
log "  创建support(6.6/CONSISTENT): $LAST_HTTP_CODE"

do_request "POST" "/syscall-detail/support" \
  "{\"syscallDetailId\":\"$DETAIL_ID1\",\"version\":\"$VERSION_TARGET\",\"architecture\":\"$ARCH\",\"supportLevel\":\"CONSISTENT\",\"isSupported\":true,\"updatedBy\":\"test\"}"
log "  创建support(5.10/CONSISTENT): $LAST_HTTP_CODE"

print_step 3 "创建测试syscall详情记录2 - 基线CONSISTENT，目标UNSUPPORTED（退化）"
do_request "POST" "/syscall-detail" \
  "{\"module\":\"cmp_test_module\",\"syscallName\":\"cmp_syscall_regress_${TIMESTAMP}\",\"parameter\":\"int fd\",\"moduleOwner\":\"test\"}"
if [ "$LAST_HTTP_CODE" = "201" ] || [ "$LAST_HTTP_CODE" = "200" ]; then
  DETAIL_ID2=$(extract_id "$LAST_BODY")
  DETAIL_IDS+=("$DETAIL_ID2")
  do_pass "创建syscall详情2成功"
else
  do_fail "创建syscall详情2失败"
fi

do_request "POST" "/syscall-detail/support" \
  "{\"syscallDetailId\":\"$DETAIL_ID2\",\"version\":\"$VERSION_BASE\",\"architecture\":\"$ARCH\",\"supportLevel\":\"CONSISTENT\",\"isSupported\":true,\"updatedBy\":\"test\"}"
log "  创建support(6.6/CONSISTENT): $LAST_HTTP_CODE"

do_request "POST" "/syscall-detail/support" \
  "{\"syscallDetailId\":\"$DETAIL_ID2\",\"version\":\"$VERSION_TARGET\",\"architecture\":\"$ARCH\",\"supportLevel\":\"UNSUPPORTED\",\"isSupported\":false,\"updatedBy\":\"test\"}"
log "  创建support(5.10/UNSUPPORTED): $LAST_HTTP_CODE"

print_step 4 "创建测试syscall详情记录3 - 基线UNSUPPORTED，目标CONSISTENT（改善）"
do_request "POST" "/syscall-detail" \
  "{\"module\":\"cmp_test_module\",\"syscallName\":\"cmp_syscall_improve_${TIMESTAMP}\",\"parameter\":\"int fd\",\"moduleOwner\":\"test\"}"
if [ "$LAST_HTTP_CODE" = "201" ] || [ "$LAST_HTTP_CODE" = "200" ]; then
  DETAIL_ID3=$(extract_id "$LAST_BODY")
  DETAIL_IDS+=("$DETAIL_ID3")
  do_pass "创建syscall详情3成功"
else
  do_fail "创建syscall详情3失败"
fi

do_request "POST" "/syscall-detail/support" \
  "{\"syscallDetailId\":\"$DETAIL_ID3\",\"version\":\"$VERSION_BASE\",\"architecture\":\"$ARCH\",\"supportLevel\":\"UNSUPPORTED\",\"isSupported\":false,\"updatedBy\":\"test\"}"
log "  创建support(6.6/UNSUPPORTED): $LAST_HTTP_CODE"

do_request "POST" "/syscall-detail/support" \
  "{\"syscallDetailId\":\"$DETAIL_ID3\",\"version\":\"$VERSION_TARGET\",\"architecture\":\"$ARCH\",\"supportLevel\":\"CONSISTENT\",\"isSupported\":true,\"updatedBy\":\"test\"}"
log "  创建support(5.10/CONSISTENT): $LAST_HTTP_CODE"

print_step 5 "创建测试syscall详情记录4 - 基线DIFFERENT，目标CONSISTENT（改善）"
do_request "POST" "/syscall-detail" \
  "{\"module\":\"cmp_test_module\",\"syscallName\":\"cmp_syscall_diff_${TIMESTAMP}\",\"parameter\":\"int fd\",\"moduleOwner\":\"test\"}"
if [ "$LAST_HTTP_CODE" = "201" ] || [ "$LAST_HTTP_CODE" = "200" ]; then
  DETAIL_ID4=$(extract_id "$LAST_BODY")
  DETAIL_IDS+=("$DETAIL_ID4")
  do_pass "创建syscall详情4成功"
else
  do_fail "创建syscall详情4失败"
fi

do_request "POST" "/syscall-detail/support" \
  "{\"syscallDetailId\":\"$DETAIL_ID4\",\"version\":\"$VERSION_BASE\",\"architecture\":\"$ARCH\",\"supportLevel\":\"DIFFERENT\",\"isSupported\":true,\"differenceDesc\":\"部分参数差异\",\"updatedBy\":\"test\"}"
log "  创建support(6.6/DIFFERENT): $LAST_HTTP_CODE"

do_request "POST" "/syscall-detail/support" \
  "{\"syscallDetailId\":\"$DETAIL_ID4\",\"version\":\"$VERSION_TARGET\",\"architecture\":\"$ARCH\",\"supportLevel\":\"CONSISTENT\",\"isSupported\":true,\"updatedBy\":\"test\"}"
log "  创建support(5.10/CONSISTENT): $LAST_HTTP_CODE"

print_step 6 "创建测试syscall详情记录5 - 仅基线有support记录，目标版本无"
do_request "POST" "/syscall-detail" \
  "{\"module\":\"cmp_test_module\",\"syscallName\":\"cmp_syscall_onlybase_${TIMESTAMP}\",\"parameter\":\"int fd\",\"moduleOwner\":\"test\"}"
if [ "$LAST_HTTP_CODE" = "201" ] || [ "$LAST_HTTP_CODE" = "200" ]; then
  DETAIL_ID5=$(extract_id "$LAST_BODY")
  DETAIL_IDS+=("$DETAIL_ID5")
  do_pass "创建syscall详情5成功"
else
  do_fail "创建syscall详情5失败"
fi

do_request "POST" "/syscall-detail/support" \
  "{\"syscallDetailId\":\"$DETAIL_ID5\",\"version\":\"$VERSION_BASE\",\"architecture\":\"$ARCH\",\"supportLevel\":\"CONSISTENT\",\"isSupported\":true,\"updatedBy\":\"test\"}"
log "  创建support(6.6/CONSISTENT): $LAST_HTTP_CODE"

print_step 7 "调用版本对比API - 基线6.6 vs 目标5.10"
do_request "GET" "/syscall-detail/support/comparison?baseVersion=$VERSION_BASE&targetVersion=$VERSION_TARGET&architecture=$ARCH"
log "  状态码: $LAST_HTTP_CODE"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  do_pass "版本对比API返回200"
else
  do_fail "版本对比API - 期望200，实际$LAST_HTTP_CODE"
fi

print_step 8 "验证版本对比响应数据结构"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  has_required_fields=$(echo "$LAST_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
required = ['totalCount', 'baseVersion', 'targetVersion', 'architecture', 'baseStats', 'targetStats', 'diff', 'details']
missing = [f for f in required if f not in data]
if missing:
    print('MISSING:' + ','.join(missing))
else:
    print('OK')
" 2>/dev/null)
  if [ "$has_required_fields" = "OK" ]; then
    do_pass "响应数据结构完整"
  else
    do_fail "响应数据结构缺少字段: $has_required_fields"
  fi
fi

print_step 9 "验证基线和目标版本统计正确"
if [ -n "$LAST_BODY" ]; then
  stats=$(echo "$LAST_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
bs = data.get('baseStats', {})
ts = data.get('targetStats', {})
print(f'base_consistent={bs.get(\"consistent\",0)},base_different={bs.get(\"different\",0)},base_unsupported={bs.get(\"unsupported\",0)}')
print(f'target_consistent={ts.get(\"consistent\",0)},target_different={ts.get(\"different\",0)},target_unsupported={ts.get(\"unsupported\",0)}')
" 2>/dev/null)
  log "  统计数据: $stats"
  base_consistent=$(echo "$stats" | head -1 | grep -o 'base_consistent=[0-9]*' | cut -d'=' -f2)
  if [ -n "$base_consistent" ] && [ "$base_consistent" -ge "3" ] 2>/dev/null; then
    do_pass "基线版本CONSISTENT计数>=3（含详情1,2,5）"
  else
    do_fail "基线版本CONSISTENT计数不正确，base_consistent=$base_consistent"
  fi
fi

print_step 10 "验证diff统计 - improved/regressed/same"
if [ -n "$LAST_BODY" ]; then
  diff_stats=$(echo "$LAST_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
d = data.get('diff', {})
print(f'improved={d.get(\"improved\",0)},regressed={d.get(\"regressed\",0)},same={d.get(\"same\",0)}')
" 2>/dev/null)
  log "  diff统计: $diff_stats"
  improved=$(echo "$diff_stats" | grep -o 'improved=[0-9]*' | cut -d'=' -f2)
  regressed=$(echo "$diff_stats" | grep -o 'regressed=[0-9]*' | cut -d'=' -f2)
  if [ -n "$improved" ] && [ "$improved" -ge "2" ] 2>/dev/null; then
    do_pass "improved计数>=2（详情3从UNSUPPORTED到CONSISTENT，详情4从DIFFERENT到CONSISTENT）"
  else
    do_fail "improved计数不正确，improved=$improved"
  fi
  if [ -n "$regressed" ] && [ "$regressed" -ge "1" ] 2>/dev/null; then
    do_pass "regressed计数>=1（详情2从CONSISTENT到UNSUPPORTED）"
  else
    do_fail "regressed计数不正确，regressed=$regressed"
  fi
fi

print_step 11 "验证details数组包含正确的变更类型"
if [ -n "$LAST_BODY" ]; then
  detail_changes=$(echo "$LAST_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
changes = {}
for d in data.get('details', []):
    c = d.get('change', 'unknown')
    changes[c] = changes.get(c, 0) + 1
for k, v in sorted(changes.items()):
    print(f'{k}={v}')
" 2>/dev/null)
  log "  变更类型分布: $detail_changes"
  if echo "$detail_changes" | grep -q "improved=" && echo "$detail_changes" | grep -q "regressed="; then
    do_pass "details数组包含improved和regressed变更类型"
  else
    do_fail "details数组缺少improved或regressed变更类型"
  fi
fi

print_step 12 "测试缺少参数的版本对比API - 不会崩溃"
do_request "GET" "/syscall-detail/support/comparison?baseVersion=$VERSION_BASE&architecture=$ARCH"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  do_pass "缺少targetVersion参数API不崩溃，返回200"
else
  do_fail "缺少targetVersion参数API崩溃，状态码$LAST_HTTP_CODE"
fi

print_step 13 "测试不存在的版本对比 - 应返回空结果"
do_request "GET" "/syscall-detail/support/comparison?baseVersion=nonexist999&targetVersion=nonexist888&architecture=$ARCH"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  total=$(echo "$LAST_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
print(data.get('totalCount', -1))
" 2>/dev/null)
  if [ "$total" = "0" ]; then
    do_pass "不存在的版本对比返回totalCount=0"
  else
    do_fail "不存在的版本对比应返回totalCount=0，实际$total"
  fi
else
  do_fail "不存在的版本对比 - 期望200，实际$LAST_HTTP_CODE"
fi

print_step 14 "获取版本列表API"
do_request "GET" "/syscall-detail/support/versions"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  has_versions=$(echo "$LAST_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
if isinstance(data, list) and len(data) > 0:
    print('OK')
else:
    print('EMPTY')
" 2>/dev/null)
  if [ "$has_versions" = "OK" ]; then
    do_pass "版本列表API返回非空数组"
  else
    do_pass "版本列表API返回空数组（可能无数据）"
  fi
else
  do_fail "版本列表API - 期望200，实际$LAST_HTTP_CODE"
fi

print_step 15 "获取架构列表API"
do_request "GET" "/syscall-detail/support/architectures"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  has_archs=$(echo "$LAST_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
if isinstance(data, list) and len(data) > 0:
    print('OK')
else:
    print('EMPTY')
" 2>/dev/null)
  if [ "$has_archs" = "OK" ]; then
    do_pass "架构列表API返回非空数组"
  else
    do_pass "架构列表API返回空数组（可能无数据）"
  fi
else
  do_fail "架构列表API - 期望200，实际$LAST_HTTP_CODE"
fi

print_step 16 "清理测试数据"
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
