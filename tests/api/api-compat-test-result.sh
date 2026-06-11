#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

print_header "兼容性测试结果 CRUD 功能测试"

TOKEN=""
TOTAL=0
PASSED=0
FAILED=0

RESULT_DIR="$SCRIPT_DIR/../results"
mkdir -p "$RESULT_DIR"
RESULT_FILE="$RESULT_DIR/api-compat-test-result.result"

# 测试数据变量
SYSCALL_DETAIL_ID=""
SYSCALL_SUPPORT_ID=""
TEST_CASE_ID=""
DEVICE_ID=""
RESULT_ID=""
UNIQUE_ID=$(generate_unique_id)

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
  url="${API_BASE_URL}${endpoint}"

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

  echo "$response"
}

get_http_code() {
  echo "$1" | grep "HTTP_CODE:" | sed 's/HTTP_CODE://'
}

get_body() {
  echo "$1" | sed '/HTTP_CODE:/d'
}

# 步骤1: 登录获取Token
log "步骤1: 登录获取Token"
login_response=$(login_and_get_token)
if check_login_success "$login_response"; then
  TOKEN=$(extract_token "$login_response")
  do_pass "登录成功，获取Token"
else
  do_fail "登录失败"
  log "测试终止：无法获取Token"
  echo "=========================================" | tee -a "$RESULT_FILE"
  echo "总测试: $TOTAL, 通过: $PASSED, 失败: $FAILED" | tee -a "$RESULT_FILE"
  if [ $FAILED -eq 0 ]; then
    print_test_passed "兼容性测试结果 CRUD 功能测试"
    exit 0
  else
    print_test_failed "兼容性测试结果 CRUD 功能测试"
    exit 1
  fi
fi

# 步骤2: 创建SyscallDetail（前置依赖）
log "步骤2: 创建SyscallDetail"
detail_data=$(cat <<EOF
{
  "module": "test_compat_${UNIQUE_ID}",
  "syscallName": "syscall_test_${UNIQUE_ID}",
  "parameter": "flag",
  "parameterDesc": "测试参数描述",
  "parameterOption": "MAP_TEST",
  "moduleOwner": "testuser@example.com"
}
EOF
)
detail_response=$(do_request "POST" "/syscall-detail" "$detail_data")
detail_http=$(get_http_code "$detail_response")
detail_body=$(get_body "$detail_response")

if [ "$detail_http" = "201" ] || [ "$detail_http" = "200" ]; then
  SYSCALL_DETAIL_ID=$(echo "$detail_body" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('id',''))" 2>/dev/null)
  if [ -n "$SYSCALL_DETAIL_ID" ]; then
    do_pass "创建SyscallDetail成功 (id=$SYSCALL_DETAIL_ID)"
  else
    do_fail "创建SyscallDetail成功但无法获取ID"
  fi
else
  do_fail "创建SyscallDetail失败 (HTTP $detail_http)"
fi

# 步骤3: 创建SyscallSupport（前置依赖）
log "步骤3: 创建SyscallSupport"
support_data=$(cat <<EOF
{
  "syscallDetailId": "$SYSCALL_DETAIL_ID",
  "version": "5.0.0.71",
  "architecture": "arm64",
  "isSupported": true,
  "supportLevel": "CONSISTENT"
}
EOF
)
support_response=$(do_request "POST" "/syscall-detail/support" "$support_data")
support_http=$(get_http_code "$support_response")
support_body=$(get_body "$support_response")

if [ "$support_http" = "201" ] || [ "$support_http" = "200" ]; then
  SYSCALL_SUPPORT_ID=$(echo "$support_body" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('id',''))" 2>/dev/null)
  if [ -n "$SYSCALL_SUPPORT_ID" ]; then
    do_pass "创建SyscallSupport成功 (id=$SYSCALL_SUPPORT_ID)"
  else
    do_fail "创建SyscallSupport成功但无法获取ID"
  fi
else
  do_fail "创建SyscallSupport失败 (HTTP $support_http)"
fi

# 步骤4: 获取TestCase ID
log "步骤4: 获取TestCase ID"
tc_response=$(do_request "GET" "/dispatcher/test-cases/?page=1&pageSize=5" "")
tc_http=$(get_http_code "$tc_response")
tc_body=$(get_body "$tc_response")

if [ "$tc_http" = "200" ]; then
  TEST_CASE_ID=$(echo "$tc_body" | python3 -c "import sys,json; d=json.load(sys.stdin); items=d.get('test_cases',d.get('data',[])); print(str(items[0].get('test_case_id',items[0].get('id',''))) if items else '')" 2>/dev/null)
  if [ -n "$TEST_CASE_ID" ]; then
    do_pass "获取TestCase成功 (id=$TEST_CASE_ID)"
  else
    do_fail "获取TestCase成功但无法获取ID"
  fi
else
  do_fail "获取TestCase失败 (HTTP $tc_http)"
fi

# 步骤5: 获取Device ID
log "步骤5: 获取Device ID"
dev_response=$(do_request "GET" "/devices?page=1&pageSize=5" "")
dev_http=$(get_http_code "$dev_response")
dev_body=$(get_body "$dev_response")

if [ "$dev_http" = "200" ]; then
  DEVICE_ID=$(echo "$dev_body" | python3 -c "import sys,json; d=json.load(sys.stdin); items=d.get('data',[]); print(str(items[0]['id']) if items else '')" 2>/dev/null)
  if [ -n "$DEVICE_ID" ]; then
    do_pass "获取Device成功 (id=$DEVICE_ID)"
  else
    do_fail "获取Device成功但无法获取ID"
  fi
else
  do_fail "获取Device失败 (HTTP $dev_http)"
fi

# 步骤6: 创建CompatTestResult
log "步骤6: 创建CompatTestResult"
create_data=$(cat <<EOF
{
  "syscallSupportId": "$SYSCALL_SUPPORT_ID",
  "testCaseId": "$TEST_CASE_ID",
  "deviceId": "$DEVICE_ID",
  "actualResult": "PASS",
  "expectResult": "PASS",
  "logContent": "测试日志内容_${UNIQUE_ID}",
  "conclusion": "分析结论_${UNIQUE_ID}"
}
EOF
)
create_response=$(do_request "POST" "/compat-test-result" "$create_data")
create_http=$(get_http_code "$create_response")
create_body=$(get_body "$create_response")

if [ "$create_http" = "201" ] || [ "$create_http" = "200" ]; then
  RESULT_ID=$(echo "$create_body" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('id',''))" 2>/dev/null)
  if [ -n "$RESULT_ID" ]; then
    do_pass "创建CompatTestResult成功 (id=$RESULT_ID)"
  else
    do_fail "创建CompatTestResult成功但无法获取ID"
  fi
else
  do_fail "创建CompatTestResult失败 (HTTP $create_http)"
fi

# 步骤7: 查询CompatTestResult列表
log "步骤7: 查询CompatTestResult列表"
list_response=$(do_request "GET" "/compat-test-result?page=1&pageSize=10" "")
list_http=$(get_http_code "$list_response")
list_body=$(get_body "$list_response")

if [ "$list_http" = "200" ]; then
  has_data=$(echo "$list_body" | python3 -c "import sys,json; d=json.load(sys.stdin); data=d.get('data',[]); print('yes' if len(data) > 0 else 'no')" 2>/dev/null)
  has_total=$(echo "$list_body" | python3 -c "import sys,json; d=json.load(sys.stdin); print('yes' if 'total' in d else 'no')" 2>/dev/null)
  if [ "$has_data" = "yes" ]; then
    do_pass "查询列表成功，有数据返回"
  else
    do_fail "查询列表成功但无数据"
  fi
  if [ "$has_total" = "yes" ]; then
    do_pass "查询列表包含total字段"
  else
    do_fail "查询列表不包含total字段"
  fi
else
  do_fail "查询CompatTestResult列表失败 (HTTP $list_http)"
fi

# 步骤8: 查询单条CompatTestResult详情
log "步骤8: 查询单条CompatTestResult详情"
if [ -n "$RESULT_ID" ]; then
  detail_resp=$(do_request "GET" "/compat-test-result/$RESULT_ID" "")
  detail_http2=$(get_http_code "$detail_resp")
  detail_body2=$(get_body "$detail_resp")

  if [ "$detail_http2" = "200" ]; then
    do_pass "查询详情成功"
    # 验证详情字段完整性
    has_fields=$(echo "$detail_body2" | python3 -c "
import sys,json
d=json.load(sys.stdin)
fields=['id','syscallSupportId','testCaseId','deviceId','actualResult','expectResult','logContent','conclusion','syscallName','version','architecture','testCaseName','deviceSn']
missing=[f for f in fields if f not in d]
print('complete' if not missing else 'missing:'+','.join(missing))
" 2>/dev/null)
    if [ "$has_fields" = "complete" ]; then
      do_pass "详情数据字段完整"
    else
      do_fail "详情数据字段不完整 ($has_fields)"
    fi
  else
    do_fail "查询详情失败 (HTTP $detail_http2)"
  fi
else
  do_fail "无RESULT_ID，跳过详情查询"
fi

# 步骤9: 按版本筛选查询
log "步骤9: 按版本筛选查询"
filter_response=$(do_request "GET" "/compat-test-result?version=5.0.0.71&page=1&pageSize=10" "")
filter_http=$(get_http_code "$filter_response")
filter_body=$(get_body "$filter_response")

if [ "$filter_http" = "200" ]; then
  filter_data=$(echo "$filter_body" | python3 -c "import sys,json; d=json.load(sys.stdin); data=d.get('data',[]); print(len(data))" 2>/dev/null)
  if [ "$filter_data" -gt "0" ] 2>/dev/null; then
    do_pass "按版本筛选查询成功，返回 $filter_data 条记录"
  else
    do_fail "按版本筛选查询返回0条记录"
  fi
else
  do_fail "按版本筛选查询失败 (HTTP $filter_http)"
fi

# 步骤10: 按架构筛选查询
log "步骤10: 按架构筛选查询"
arch_filter_response=$(do_request "GET" "/compat-test-result?architecture=arm64&page=1&pageSize=10" "")
arch_filter_http=$(get_http_code "$arch_filter_response")
arch_filter_body=$(get_body "$arch_filter_response")

if [ "$arch_filter_http" = "200" ]; then
  arch_filter_data=$(echo "$arch_filter_body" | python3 -c "import sys,json; d=json.load(sys.stdin); data=d.get('data',[]); print(len(data))" 2>/dev/null)
  if [ "$arch_filter_data" -gt "0" ] 2>/dev/null; then
    do_pass "按架构筛选查询成功，返回 $arch_filter_data 条记录"
  else
    do_fail "按架构筛选查询返回0条记录"
  fi
else
  do_fail "按架构筛选查询失败 (HTTP $arch_filter_http)"
fi

# 步骤11: 按结果类型筛选查询
log "步骤11: 按结果类型筛选查询(PASS)"
result_filter_response=$(do_request "GET" "/compat-test-result?actualResult=PASS&page=1&pageSize=10" "")
result_filter_http=$(get_http_code "$result_filter_response")
result_filter_body=$(get_body "$result_filter_response")

if [ "$result_filter_http" = "200" ]; then
  result_filter_data=$(echo "$result_filter_body" | python3 -c "import sys,json; d=json.load(sys.stdin); data=d.get('data',[]); print(len(data))" 2>/dev/null)
  if [ "$result_filter_data" -gt "0" ] 2>/dev/null; then
    do_pass "按PASS结果筛选查询成功，返回 $result_filter_data 条记录"
  else
    do_fail "按PASS结果筛选查询返回0条记录"
  fi
else
  do_fail "按结果类型筛选查询失败 (HTTP $result_filter_http)"
fi

# 步骤12: 更新CompatTestResult
log "步骤12: 更新CompatTestResult"
if [ -n "$RESULT_ID" ]; then
  update_data=$(cat <<EOF
{
  "actualResult": "FAIL",
  "expectResult": "FAIL",
  "logContent": "更新后的日志内容_${UNIQUE_ID}",
  "conclusion": "更新后的分析结论_${UNIQUE_ID}"
}
EOF
)
  update_response=$(do_request "PUT" "/compat-test-result/$RESULT_ID" "$update_data")
  update_http=$(get_http_code "$update_response")
  update_body=$(get_body "$update_response")

  if [ "$update_http" = "200" ]; then
    do_pass "更新CompatTestResult成功"
    # 重新查询详情验证更新后的值
    verify_response=$(do_request "GET" "/compat-test-result/$RESULT_ID" "")
    verify_body=$(get_body "$verify_response")
    updated_result=$(echo "$verify_body" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('actualResult',''))" 2>/dev/null)
    if [ "$updated_result" = "FAIL" ]; then
      do_pass "更新后actualResult=FAIL验证通过"
    else
      do_fail "更新后actualResult不等于FAIL (实际值=$updated_result)"
    fi
  else
    do_fail "更新CompatTestResult失败 (HTTP $update_http)"
  fi
else
  do_fail "无RESULT_ID，跳过更新测试"
fi

# 步骤13: 获取统计数据
log "步骤13: 获取统计数据"
stats_response=$(do_request "GET" "/compat-test-result/statistics" "")
stats_http=$(get_http_code "$stats_response")
stats_body=$(get_body "$stats_response")

if [ "$stats_http" = "200" ]; then
  has_total=$(echo "$stats_body" | python3 -c "import sys,json; d=json.load(sys.stdin); print('yes' if 'totalCount' in d else 'no')" 2>/dev/null)
  has_pass=$(echo "$stats_body" | python3 -c "import sys,json; d=json.load(sys.stdin); print('yes' if 'passCount' in d else 'no')" 2>/dev/null)
  has_fail=$(echo "$stats_body" | python3 -c "import sys,json; d=json.load(sys.stdin); print('yes' if 'failCount' in d else 'no')" 2>/dev/null)
  if [ "$has_total" = "yes" ]; then
    do_pass "统计数据包含totalCount字段"
  else
    do_fail "统计数据不包含totalCount字段"
  fi
  if [ "$has_pass" = "yes" ]; then
    do_pass "统计数据包含passCount字段"
  else
    do_fail "统计数据不包含passCount字段"
  fi
  if [ "$has_fail" = "yes" ]; then
    do_pass "统计数据包含failCount字段"
  else
    do_fail "统计数据不包含failCount字段"
  fi
else
  do_fail "获取统计数据失败 (HTTP $stats_http)"
fi

# 步骤14: 获取版本列表
log "步骤14: 获取版本列表"
versions_response=$(do_request "GET" "/compat-test-result/versions" "")
versions_http=$(get_http_code "$versions_response")
versions_body=$(get_body "$versions_response")

if [ "$versions_http" = "200" ]; then
  has_versions=$(echo "$versions_body" | python3 -c "import sys,json; d=json.load(sys.stdin); print('yes' if isinstance(d,list) and len(d) > 0 else 'no')" 2>/dev/null)
  if [ "$has_versions" = "yes" ]; then
    do_pass "获取版本列表成功"
  else
    do_fail "获取版本列表为空"
  fi
else
  do_fail "获取版本列表失败 (HTTP $versions_http)"
fi

# 步骤15: 获取架构列表
log "步骤15: 获取架构列表"
archs_response=$(do_request "GET" "/compat-test-result/architectures" "")
archs_http=$(get_http_code "$archs_response")
archs_body=$(get_body "$archs_response")

if [ "$archs_http" = "200" ]; then
  has_archs=$(echo "$archs_body" | python3 -c "import sys,json; d=json.load(sys.stdin); print('yes' if isinstance(d,list) and len(d) > 0 else 'no')" 2>/dev/null)
  if [ "$has_archs" = "yes" ]; then
    do_pass "获取架构列表成功"
  else
    do_fail "获取架构列表为空"
  fi
else
  do_fail "获取架构列表失败 (HTTP $archs_http)"
fi

# 步骤16: 删除CompatTestResult
log "步骤16: 删除CompatTestResult"
if [ -n "$RESULT_ID" ]; then
  delete_response=$(do_request "DELETE" "/compat-test-result/$RESULT_ID" "")
  delete_http=$(get_http_code "$delete_response")

  if [ "$delete_http" = "200" ]; then
    do_pass "删除CompatTestResult成功"
  else
    do_fail "删除CompatTestResult失败 (HTTP $delete_http)"
  fi
else
  do_fail "无RESULT_ID，跳过删除测试"
fi

# 步骤17: 清理前置依赖数据 - 删除SyscallDetail（级联删除Support）
log "步骤17: 清理前置依赖数据"
if [ -n "$SYSCALL_DETAIL_ID" ]; then
  cleanup_response=$(do_request "DELETE" "/syscall-detail/$SYSCALL_DETAIL_ID" "")
  cleanup_http=$(get_http_code "$cleanup_response")
  if [ "$cleanup_http" = "200" ]; then
    do_pass "清理SyscallDetail成功（级联删除Support）"
  else
    do_fail "清理SyscallDetail失败 (HTTP $cleanup_http)"
  fi
else
  do_fail "无SYSCALL_DETAIL_ID，跳过清理"
fi

# 测试结果汇总
log ""
log "========================================="
log "测试结果汇总"
log "========================================="
log "总测试: $TOTAL"
log "通过: $PASSED"
log "失败: $FAILED"
log "========================================="

if [ $FAILED -eq 0 ]; then
  print_test_passed "兼容性测试结果 CRUD 功能测试"
  exit 0
else
  print_test_failed "兼容性测试结果 CRUD 功能测试"
  exit 1
fi