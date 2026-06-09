#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: API节点管理接口测试"

TEST_NAME="api-nodes"
RESULT_FILE="${TESTS_DIR}/results/${TEST_NAME}.out"
mkdir -p "${TESTS_DIR}/results"

FAILED=0
PASSED=0

# ============================================
# 步骤1: 登录获取Token
# ============================================
print_step 1 "登录获取Token..."
TOKEN=$(ensure_user_and_login "testuser@example.com" "test123456" "testuser" "ADMINISTRATOR")

if [ -n "$TOKEN" ]; then
  print_success "步骤1通过: 登录成功！"
  PASSED=$((PASSED + 1))
else
  print_failure "步骤1失败: 登录失败！"
  FAILED=$((FAILED + 1))
  print_test_failed "API节点管理接口测试"
  echo "FAIL: 登录失败" > "$RESULT_FILE"
  exit 1
fi

# ============================================
# 步骤2: 创建节点
# ============================================
print_step 2 "创建节点..."
UNIQUE_ID=$(date +%s)
CREATE_RESPONSE=$(api_request_with_status "POST" "/nodes" "$TOKEN" "{
  \"hostname\": \"test-node-${UNIQUE_ID}\",
  \"ipAddress\": \"192.168.1.${UNIQUE_ID: -3}\",
  \"description\": \"API测试节点\",
  \"isWorkerEnabled\": true,
  \"maxConcurrentDevices\": 5,
  \"sshUsername\": \"root\",
  \"sshPassword\": \"test123\",
  \"sshPort\": 22,
  \"osType\": \"LINUX\",
  \"enabled\": true
}")

HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$CREATE_RESPONSE")

if [ "$HTTP_CODE" = "201" ] || [ "$HTTP_CODE" = "200" ]; then
  NODE_ID=$(echo "$RESPONSE_BODY" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('id',''))" 2>/dev/null)
  if [ -n "$NODE_ID" ]; then
    print_success "步骤2通过: 创建节点成功，ID=${NODE_ID}"
    PASSED=$((PASSED + 1))
  else
    print_success "步骤2通过: 创建节点成功（HTTP ${HTTP_CODE}）"
    PASSED=$((PASSED + 1))
  fi
else
  print_failure "步骤2失败: 创建节点失败，HTTP=${HTTP_CODE}"
  echo "响应: $RESPONSE_BODY"
  FAILED=$((FAILED + 1))
fi

# ============================================
# 步骤3: 查询所有节点
# ============================================
print_step 3 "查询所有节点..."
LIST_RESPONSE=$(api_request_with_status "GET" "/nodes" "$TOKEN")

HTTP_CODE=$(extract_http_code "$LIST_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$LIST_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  NODE_COUNT=$(echo "$RESPONSE_BODY" | python3 -c "import sys,json; d=json.load(sys.stdin); print(len(d) if isinstance(d, list) else d.get('total', len(d.get('data', d.get('items', [])))))" 2>/dev/null || echo "0")
  print_success "步骤3通过: 查询节点列表成功，共${NODE_COUNT}个节点"
  PASSED=$((PASSED + 1))
else
  print_failure "步骤3失败: 查询节点列表失败，HTTP=${HTTP_CODE}"
  FAILED=$((FAILED + 1))
fi

# ============================================
# 步骤4: 查询单个节点详情
# ============================================
if [ -n "$NODE_ID" ]; then
  print_step 4 "查询节点详情 (ID=${NODE_ID})..."
  DETAIL_RESPONSE=$(api_request_with_status "GET" "/nodes/${NODE_ID}" "$TOKEN")

  HTTP_CODE=$(extract_http_code "$DETAIL_RESPONSE")
  RESPONSE_BODY=$(extract_response_body "$DETAIL_RESPONSE")

  if [ "$HTTP_CODE" = "200" ]; then
    HOSTNAME=$(echo "$RESPONSE_BODY" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('hostname',''))" 2>/dev/null)
    print_success "步骤4通过: 查询节点详情成功，hostname=${HOSTNAME}"
    PASSED=$((PASSED + 1))
  else
    print_failure "步骤4失败: 查询节点详情失败，HTTP=${HTTP_CODE}"
    FAILED=$((FAILED + 1))
  fi
else
  print_step 4 "跳过查询节点详情（无节点ID）"
fi

# ============================================
# 步骤5: 更新节点信息
# ============================================
if [ -n "$NODE_ID" ]; then
  print_step 5 "更新节点信息 (ID=${NODE_ID})..."
  UPDATE_RESPONSE=$(api_request_with_status "PUT" "/nodes/${NODE_ID}" "$TOKEN" "{
    \"description\": \"API测试节点-已更新\",
    \"maxConcurrentDevices\": 10
  }")

  HTTP_CODE=$(extract_http_code "$UPDATE_RESPONSE")
  RESPONSE_BODY=$(extract_response_body "$UPDATE_RESPONSE")

  if [ "$HTTP_CODE" = "200" ]; then
    UPDATED_DESC=$(echo "$RESPONSE_BODY" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('description',''))" 2>/dev/null)
    print_success "步骤5通过: 更新节点成功，description=${UPDATED_DESC}"
    PASSED=$((PASSED + 1))
  else
    print_failure "步骤5失败: 更新节点失败，HTTP=${HTTP_CODE}"
    FAILED=$((FAILED + 1))
  fi
else
  print_step 5 "跳过更新节点（无节点ID）"
fi

# ============================================
# 步骤6: 节点心跳
# ============================================
if [ -n "$NODE_ID" ]; then
  print_step 6 "节点心跳 (ID=${NODE_ID})..."
  HEARTBEAT_RESPONSE=$(api_request_with_status "POST" "/nodes/${NODE_ID}/heartbeat" "$TOKEN" "")

  HTTP_CODE=$(extract_http_code "$HEARTBEAT_RESPONSE")

  if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "201" ]; then
    print_success "步骤6通过: 节点心跳成功"
    PASSED=$((PASSED + 1))
  else
    print_failure "步骤6失败: 节点心跳失败，HTTP=${HTTP_CODE}"
    FAILED=$((FAILED + 1))
  fi
else
  print_step 6 "跳过节点心跳（无节点ID）"
fi

# ============================================
# 步骤7: 查询在线节点
# ============================================
print_step 7 "查询在线节点..."
ONLINE_RESPONSE=$(api_request_with_status "GET" "/nodes/status/online" "$TOKEN")

HTTP_CODE=$(extract_http_code "$ONLINE_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "步骤7通过: 查询在线节点成功"
  PASSED=$((PASSED + 1))
else
  print_failure "步骤7失败: 查询在线节点失败，HTTP=${HTTP_CODE}"
  FAILED=$((FAILED + 1))
fi

# ============================================
# 步骤8: 查询空闲节点
# ============================================
print_step 8 "查询空闲节点..."
IDLE_RESPONSE=$(api_request_with_status "GET" "/nodes/status/idle" "$TOKEN")

HTTP_CODE=$(extract_http_code "$IDLE_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "步骤8通过: 查询空闲节点成功"
  PASSED=$((PASSED + 1))
else
  print_failure "步骤8失败: 查询空闲节点失败，HTTP=${HTTP_CODE}"
  FAILED=$((FAILED + 1))
fi

# ============================================
# 步骤9: 选择最佳Worker节点
# ============================================
print_step 9 "选择最佳Worker节点..."
SELECT_RESPONSE=$(api_request_with_status "GET" "/nodes/select-worker" "$TOKEN")

HTTP_CODE=$(extract_http_code "$SELECT_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "步骤9通过: 选择Worker节点接口正常"
  PASSED=$((PASSED + 1))
else
  print_failure "步骤9失败: 选择Worker节点接口失败，HTTP=${HTTP_CODE}"
  FAILED=$((FAILED + 1))
fi

# ============================================
# 步骤10: 获取节点负载统计
# ============================================
print_step 10 "获取节点负载统计..."
LOAD_STATS_RESPONSE=$(api_request_with_status "GET" "/nodes/load-stats" "$TOKEN")

HTTP_CODE=$(extract_http_code "$LOAD_STATS_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "步骤10通过: 获取节点负载统计成功"
  PASSED=$((PASSED + 1))
else
  print_failure "步骤10失败: 获取节点负载统计失败，HTTP=${HTTP_CODE}"
  FAILED=$((FAILED + 1))
fi

# ============================================
# 步骤11: 节点上报负载信息
# ============================================
if [ -n "$NODE_ID" ]; then
  print_step 11 "节点上报负载信息 (ID=${NODE_ID})..."
  LOAD_REPORT_RESPONSE=$(api_request_with_status "POST" "/nodes/${NODE_ID}/load-report" "$TOKEN" "{
    \"cpuUsagePercent\": 45.5,
    \"memoryUsagePercent\": 60.2,
    \"storageUsagePercent\": 30.1,
    \"cpuCores\": 8,
    \"memoryUsedBytes\": 8589934592,
    \"memoryTotalBytes\": 17179869184,
    \"storageUsedBytes\": 107374182400,
    \"storageTotalBytes\": 536870912000
  }")

  HTTP_CODE=$(extract_http_code "$LOAD_REPORT_RESPONSE")

  if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "201" ]; then
    print_success "步骤11通过: 节点上报负载信息成功"
    PASSED=$((PASSED + 1))
  else
    print_failure "步骤11失败: 节点上报负载信息失败，HTTP=${HTTP_CODE}"
    FAILED=$((FAILED + 1))
  fi
else
  print_step 11 "跳过节点上报负载（无节点ID）"
fi

# ============================================
# 步骤12: 获取节点负载历史
# ============================================
if [ -n "$NODE_ID" ]; then
  print_step 12 "获取节点负载历史 (ID=${NODE_ID})..."
  LOAD_HISTORY_RESPONSE=$(api_request_with_status "GET" "/nodes/${NODE_ID}/load-history?minutes=30" "$TOKEN")

  HTTP_CODE=$(extract_http_code "$LOAD_HISTORY_RESPONSE")

  if [ "$HTTP_CODE" = "200" ]; then
    print_success "步骤12通过: 获取节点负载历史成功"
    PASSED=$((PASSED + 1))
  else
    print_failure "步骤12失败: 获取节点负载历史失败，HTTP=${HTTP_CODE}"
    FAILED=$((FAILED + 1))
  fi
else
  print_step 12 "跳过获取节点负载历史（无节点ID）"
fi

# ============================================
# 步骤13: 计算节点负载评分
# ============================================
if [ -n "$NODE_ID" ]; then
  print_step 13 "计算节点负载评分 (ID=${NODE_ID})..."
  SCORE_RESPONSE=$(api_request_with_status "PUT" "/nodes/${NODE_ID}/calculate-load-score?minutes=5" "$TOKEN")

  HTTP_CODE=$(extract_http_code "$SCORE_RESPONSE")

  if [ "$HTTP_CODE" = "200" ]; then
    print_success "步骤13通过: 计算节点负载评分成功"
    PASSED=$((PASSED + 1))
  else
    print_failure "步骤13失败: 计算节点负载评分失败，HTTP=${HTTP_CODE}"
    FAILED=$((FAILED + 1))
  fi
else
  print_step 13 "跳过计算节点负载评分（无节点ID）"
fi

# ============================================
# 步骤14: 删除节点（清理测试数据）
# ============================================
if [ -n "$NODE_ID" ]; then
  print_step 14 "删除节点 (ID=${NODE_ID})..."
  DELETE_RESPONSE=$(api_request_with_status "DELETE" "/nodes/${NODE_ID}" "$TOKEN")

  HTTP_CODE=$(extract_http_code "$DELETE_RESPONSE")

  if [ "$HTTP_CODE" = "200" ]; then
    print_success "步骤14通过: 删除节点成功"
    PASSED=$((PASSED + 1))
  else
    print_failure "步骤14失败: 删除节点失败，HTTP=${HTTP_CODE}"
    FAILED=$((FAILED + 1))
  fi
else
  print_step 14 "跳过删除节点（无节点ID）"
fi

# ============================================
# 测试结果汇总
# ============================================
echo ""
echo "========================================="
echo "测试结果汇总"
echo "========================================="
echo "通过: ${PASSED}"
echo "失败: ${FAILED}"
echo "========================================="

if [ $FAILED -eq 0 ]; then
  print_test_passed "API节点管理接口测试"
  echo "PASS: 全部${PASSED}项通过" > "$RESULT_FILE"
  exit 0
else
  print_test_failed "API节点管理接口测试"
  echo "FAIL: ${FAILED}项失败, ${PASSED}项通过" > "$RESULT_FILE"
  exit 1
fi
