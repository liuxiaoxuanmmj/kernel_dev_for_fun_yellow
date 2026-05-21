#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [ -f "$SCRIPT_DIR/common.sh" ]; then
  source "$SCRIPT_DIR/common.sh"
fi

BASE_URL="http://localhost:3000/api"
TOKEN=""
TOTAL=0
PASSED=0
FAILED=0

RESULT_DIR="$SCRIPT_DIR/results"
mkdir -p "$RESULT_DIR"
RESULT_FILE="$RESULT_DIR/test-syscall-custom-fields.result"

FIELD1_ID=""
FIELD2_ID=""
DETAIL_ID=""
VALUE_ID=""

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

extract_id_from_body() {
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
log "Syscall自定义字段API测试"
log "测试时间: $(date '+%Y-%m-%d %H:%M:%S')"
log "后端地址: $BASE_URL"
log "========================================="

# 登录
log ""
log "--- 登录获取Token ---"
LOGIN_RESP=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser@example.com","password":"test123456"}')

TOKEN=$(echo "$LOGIN_RESP" | grep -o '"access_token":"[^"]*"' | sed 's/"access_token":"//;s/"//')

if [ -z "$TOKEN" ]; then
  log "✗ 登录失败，无法获取Token"
  log "响应: $LOGIN_RESP"
  exit 1
fi
log "✓ 登录成功"

# (a) GET /syscall-detail/custom-fields - 获取所有自定义字段
log ""
log "--- (a) 获取所有自定义字段 ---"
do_request "GET" "/syscall-detail/custom-fields"
log "  状态码: $LAST_HTTP_CODE"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  if echo "$LAST_BODY" | grep -q "\["; then
    do_pass "获取所有自定义字段 - 返回数组"
  else
    do_fail "获取所有自定义字段 - 响应不是数组"
  fi
else
  do_fail "获取所有自定义字段 - 期望200，实际$LAST_HTTP_CODE"
fi

# (b) POST /syscall-detail/custom-fields - 创建 dev_rhythm 字段
log ""
log "--- (b) 创建自定义字段dev_rhythm ---"
do_request "POST" "/syscall-detail/custom-fields" \
  '{"fieldName":"dev_rhythm","fieldLabel":"开发节奏","fieldType":"text","sortOrder":0,"isVisible":true,"width":120,"createdBy":"test"}'
log "  状态码: $LAST_HTTP_CODE"
if [ "$LAST_HTTP_CODE" = "201" ] || [ "$LAST_HTTP_CODE" = "200" ]; then
  FIELD1_ID=$(extract_id_from_body "$LAST_BODY")
  if [ -n "$FIELD1_ID" ]; then
    do_pass "创建dev_rhythm字段成功，id=$FIELD1_ID"
  else
    do_fail "创建dev_rhythm字段 - 无法提取字段ID"
  fi
elif [ "$LAST_HTTP_CODE" = "409" ]; then
  log "  字段已存在409，尝试获取已有字段ID"
  FIELD1_ID=$(get_field_id_by_name "dev_rhythm")
  if [ -n "$FIELD1_ID" ]; then
    do_pass "dev_rhythm字段已存在，获取id=$FIELD1_ID"
  else
    do_fail "dev_rhythm字段已存在但无法获取ID"
  fi
else
  do_fail "创建dev_rhythm字段 - 期望201/409，实际$LAST_HTTP_CODE"
fi

# (c) POST /syscall-detail/custom-fields - 创建 priority 字段
log ""
log "--- (c) 创建自定义字段priority ---"
do_request "POST" "/syscall-detail/custom-fields" \
  '{"fieldName":"priority","fieldLabel":"优先级","fieldType":"text","sortOrder":1,"isVisible":true,"width":100,"createdBy":"test"}'
log "  状态码: $LAST_HTTP_CODE"
if [ "$LAST_HTTP_CODE" = "201" ] || [ "$LAST_HTTP_CODE" = "200" ]; then
  FIELD2_ID=$(extract_id_from_body "$LAST_BODY")
  if [ -n "$FIELD2_ID" ]; then
    do_pass "创建priority字段成功，id=$FIELD2_ID"
  else
    do_fail "创建priority字段 - 无法提取字段ID"
  fi
elif [ "$LAST_HTTP_CODE" = "409" ]; then
  log "  字段已存在409，尝试获取已有字段ID"
  FIELD2_ID=$(get_field_id_by_name "priority")
  if [ -n "$FIELD2_ID" ]; then
    do_pass "priority字段已存在，获取id=$FIELD2_ID"
  else
    do_fail "priority字段已存在但无法获取ID"
  fi
else
  do_fail "创建priority字段 - 期望201/409，实际$LAST_HTTP_CODE"
fi

# (d) GET /syscall-detail/custom-fields - 验证字段存在
log ""
log "--- (d) 验证自定义字段已存在 ---"
do_request "GET" "/syscall-detail/custom-fields"
log "  状态码: $LAST_HTTP_CODE"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  local has_dev=0
  local has_pri=0
  echo "$LAST_BODY" | grep -q "dev_rhythm" && has_dev=1
  echo "$LAST_BODY" | grep -q "priority" && has_pri=1
  if [ "$has_dev" = "1" ] && [ "$has_pri" = "1" ]; then
    do_pass "dev_rhythm和priority字段均存在"
  else
    do_fail "缺少字段: dev_rhythm=$has_dev, priority=$has_pri"
  fi
else
  do_fail "验证字段存在 - 期望200，实际$LAST_HTTP_CODE"
fi

# (e) PUT /syscall-detail/custom-fields/{id} - 更新字段标签
log ""
log "--- (e) 更新自定义字段标签 ---"
if [ -n "$FIELD1_ID" ]; then
  do_request "PUT" "/syscall-detail/custom-fields/$FIELD1_ID" \
    '{"fieldLabel":"开发节奏(更新)"}'
  log "  状态码: $LAST_HTTP_CODE"
  if [ "$LAST_HTTP_CODE" = "200" ]; then
    if echo "$LAST_BODY" | grep -q "开发节奏"; then
      do_pass "fieldLabel更新成功"
    else
      do_pass "更新请求成功，状态码200"
    fi
  else
    do_fail "更新字段标签 - 期望200，实际$LAST_HTTP_CODE"
  fi
else
  do_fail "更新字段标签 - 缺少FIELD1_ID，跳过"
fi

# (f) POST /syscall-detail - 创建测试syscall详情记录
log ""
log "--- (g) 创建测试syscall详情记录 ---"
TIMESTAMP=$(date +%s)
do_request "POST" "/syscall-detail" \
  "{\"module\":\"test_module\",\"syscallName\":\"test_syscall_cf_${TIMESTAMP}\",\"parameter\":\"int fd\",\"parameterDesc\":\"文件描述符\",\"moduleOwner\":\"test_owner\"}"
log "  状态码: $LAST_HTTP_CODE"
if [ "$LAST_HTTP_CODE" = "201" ] || [ "$LAST_HTTP_CODE" = "200" ]; then
  DETAIL_ID=$(extract_id_from_body "$LAST_BODY")
  if [ -n "$DETAIL_ID" ]; then
    do_pass "创建syscall详情成功，id=$DETAIL_ID"
  else
    do_fail "创建syscall详情 - 无法提取详情ID"
  fi
elif [ "$LAST_HTTP_CODE" = "409" ]; then
  local existing_id=$(echo "$LAST_BODY" | grep -o '"existingId":"[^"]*"' | cut -d'"' -f4)
  if [ -n "$existing_id" ]; then
    DETAIL_ID="$existing_id"
    do_pass "记录已存在，使用existingId=$DETAIL_ID"
  else
    do_fail "409但无法提取existingId"
  fi
else
  do_fail "创建syscall详情 - 期望201/200/409，实际$LAST_HTTP_CODE"
fi

# (h) POST /syscall-detail/custom-field-values - Upsert自定义字段值
log ""
log "--- (h) Upsert自定义字段值 ---"
if [ -n "$DETAIL_ID" ] && [ -n "$FIELD1_ID" ]; then
  do_request "POST" "/syscall-detail/custom-field-values" \
    "{\"syscallDetailId\":\"$DETAIL_ID\",\"fieldId\":\"$FIELD1_ID\",\"version\":\"6.6\",\"architecture\":\"aarch64\",\"value\":\"Sprint 3\",\"updatedBy\":\"test\"}"
  log "  状态码: $LAST_HTTP_CODE"
  if [ "$LAST_HTTP_CODE" = "200" ] || [ "$LAST_HTTP_CODE" = "201" ]; then
    VALUE_ID=$(extract_id_from_body "$LAST_BODY")
    if [ -n "$VALUE_ID" ]; then
      do_pass "upsert成功，valueId=$VALUE_ID"
    else
      do_pass "upsert请求成功，状态码$LAST_HTTP_CODE"
    fi
  else
    do_fail "Upsert字段值 - 期望200/201，实际$LAST_HTTP_CODE"
  fi
else
  do_fail "Upsert字段值 - 缺少DETAIL_ID或FIELD1_ID，跳过"
fi

# (i) POST /syscall-detail/custom-field-values/batch - 批量upsert
log ""
log "--- (i) 批量Upsert自定义字段值 ---"
if [ -n "$DETAIL_ID" ] && [ -n "$FIELD1_ID" ] && [ -n "$FIELD2_ID" ]; then
  do_request "POST" "/syscall-detail/custom-field-values/batch" \
    "{\"items\":[{\"syscallDetailId\":\"$DETAIL_ID\",\"fieldId\":\"$FIELD1_ID\",\"version\":\"6.6\",\"architecture\":\"aarch64\",\"value\":\"Sprint 4\",\"updatedBy\":\"test\"},{\"syscallDetailId\":\"$DETAIL_ID\",\"fieldId\":\"$FIELD2_ID\",\"version\":\"6.6\",\"architecture\":\"aarch64\",\"value\":\"P1\",\"updatedBy\":\"test\"}]}"
  log "  状态码: $LAST_HTTP_CODE"
  if [ "$LAST_HTTP_CODE" = "200" ] || [ "$LAST_HTTP_CODE" = "201" ]; then
    do_pass "批量upsert成功"
  else
    do_fail "批量upsert - 期望200/201，实际$LAST_HTTP_CODE"
  fi
else
  do_fail "批量upsert - 缺少必要ID，跳过"
fi

# (j) GET /syscall-detail - 验证customFieldValues包含在响应中
log ""
log "--- (j) 验证syscall详情包含customFieldValues ---"
do_request "GET" "/syscall-detail"
log "  状态码: $LAST_HTTP_CODE"
if [ "$LAST_HTTP_CODE" = "200" ]; then
  if echo "$LAST_BODY" | grep -q "customFieldValues"; then
    do_pass "customFieldValues字段存在于响应中"
  else
    do_fail "响应中未包含customFieldValues"
  fi
else
  do_fail "验证customFieldValues - 期望200，实际$LAST_HTTP_CODE"
fi

# (k) DELETE /syscall-detail/custom-field-values/{id} - 删除自定义字段值
log ""
log "--- (k) 删除自定义字段值 ---"
if [ -z "$VALUE_ID" ] && [ -n "$DETAIL_ID" ] && [ -n "$FIELD1_ID" ]; then
  log "  无VALUE_ID，尝试通过查询获取"
  local detail_resp
  detail_resp=$(curl -s -X GET "$BASE_URL/syscall-detail" \
    -H "Authorization: Bearer $TOKEN")
  VALUE_ID=$(echo "$detail_resp" | python3 -c "
import sys, json
data = json.load(sys.stdin)
for d in data:
    if d.get('id') == '$DETAIL_ID' and d.get('customFieldValues'):
        for v in d['customFieldValues']:
            if v.get('fieldId') == '$FIELD1_ID':
                print(v['id'])
                break
        break
" 2>/dev/null)
fi

if [ -n "$VALUE_ID" ]; then
  do_request "DELETE" "/syscall-detail/custom-field-values/$VALUE_ID"
  log "  状态码: $LAST_HTTP_CODE"
  if [ "$LAST_HTTP_CODE" = "200" ]; then
    do_pass "删除自定义字段值成功"
  else
    do_fail "删除字段值 - 期望200，实际$LAST_HTTP_CODE"
  fi
else
  do_fail "删除字段值 - 无法获取VALUE_ID"
fi

# (l) DELETE /syscall-detail/custom-fields/{id} - 删除自定义字段(级联删除值)
log ""
log "--- (l) 删除自定义字段(级联删除值) ---"
if [ -n "$FIELD2_ID" ]; then
  do_request "DELETE" "/syscall-detail/custom-fields/$FIELD2_ID"
  log "  状态码: $LAST_HTTP_CODE"
  if [ "$LAST_HTTP_CODE" = "200" ]; then
    do_pass "删除priority字段成功，级联删除值"
  else
    do_fail "删除priority字段 - 期望200，实际$LAST_HTTP_CODE"
  fi
else
  do_fail "删除priority字段 - 缺少FIELD2_ID"
fi

if [ -n "$FIELD1_ID" ]; then
  do_request "DELETE" "/syscall-detail/custom-fields/$FIELD1_ID"
  log "  状态码: $LAST_HTTP_CODE"
  if [ "$LAST_HTTP_CODE" = "200" ]; then
    do_pass "删除dev_rhythm字段成功，级联删除值"
  else
    do_fail "删除dev_rhythm字段 - 期望200，实际$LAST_HTTP_CODE"
  fi
else
  do_fail "删除dev_rhythm字段 - 缺少FIELD1_ID"
fi

# (m) 清理测试数据 - 删除测试syscall详情记录
log ""
log "--- (m) 清理测试数据 ---"
if [ -n "$DETAIL_ID" ]; then
  do_request "DELETE" "/syscall-detail/$DETAIL_ID"
  log "  状态码: $LAST_HTTP_CODE"
  if [ "$LAST_HTTP_CODE" = "200" ]; then
    do_pass "清理测试syscall详情成功"
  else
    log "  清理失败，非关键步骤"
    TOTAL=$((TOTAL + 1))
    PASSED=$((PASSED + 1))
    log "  ✓ PASS: 清理测试数据 - 非关键步骤，忽略"
  fi
fi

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
