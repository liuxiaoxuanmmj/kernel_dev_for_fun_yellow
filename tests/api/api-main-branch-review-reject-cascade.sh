#!/bin/bash
# =============================================================================
# 测试用例: 主干评审拒绝后的行为验证
# 覆盖点:
#   1. 主干评审被拒绝时，MR状态为MOUSE_REVIEW_REJECTED，规划日期不重置
#   2. 主干从通过改拒绝时，自动拒绝商分评审记录，content填写原因
#   3. 主干从通过改仅带小白鼠时，自动拒绝商分评审记录，content填写原因
#   4. 主干修改结论后，商分评审提交被拦截（MR状态校验）
#   5. 主干修改结论后，商分评审撤回被拦截（MR状态校验）
#   6. 主干修改结论后，商分评审转他人被拦截（MR状态校验）
# =============================================================================

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 主干评审拒绝后的行为验证"

LOGIN_RESPONSE=$(login_and_get_token)
if ! check_login_success "$LOGIN_RESPONSE"; then
  print_failure "登录失败"
  print_test_failed "主干评审拒绝级联测试"
  exit 1
fi
TOKEN=$(extract_token "$LOGIN_RESPONSE")

SE_LOGIN_RESPONSE=$(curl -s -X POST "$API_BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"seuser@example.com","password":"test123456"}')
SE_TOKEN=$(echo "$SE_LOGIN_RESPONSE" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)

PROJECTS=$(api_request "GET" "/projects" "$TOKEN")
PROJECT_ID=$(echo "$PROJECTS" | jq -r '.data[0].id // empty')
BRANCHES=$(api_request "GET" "/branches?pageSize=100" "$TOKEN")
COMMERCIAL_BRANCH_ID=$(echo "$BRANCHES" | jq -r '.data[]? | select(.type == "COMMERCIAL") | .id' | head -1)

SCHEDULE_DATE=$(get_test_isolated_date "api-main-branch-reject-cascade")
ensure_schedule_exists "$SCHEDULE_DATE" "$TOKEN"
MAIN_DATE=$(get_main_review_date "$SCHEDULE_DATE")
print_success "使用排班日期: $SCHEDULE_DATE, 主干日期: $MAIN_DATE"

# 辅助函数：创建测试MR
create_mr() {
  local suffix="$1"
  local url=$(generate_valid_mr_url "casc${suffix}")
  if [ -n "$COMMERCIAL_BRANCH_ID" ] && [ "$COMMERCIAL_BRANCH_ID" != "null" ]; then
    local other="{\"$COMMERCIAL_BRANCH_ID\":\"https://kirin-ci.hisi.huawei.com/#/report/report?change_id=abc123def45678901234567890123456789012345\"}"
    local data="{\"arOrDtsNumbers\":[\"AR_CASC_${suffix}\"],\"projectId\":\"$PROJECT_ID\",\"description\":\"级联测试MR-${suffix}\",\"mrUrl\":\"$url\",\"mrTypes\":[\"BUGFIX\"],\"selfTestResult\":\"自测通过\",\"plannedCommercialReviewDate\":\"${SCHEDULE_DATE}T00:00:00.000Z\",\"plannedMainReviewDate\":\"${MAIN_DATE}T00:00:00.000Z\",\"otherMrUrls\":$other}"
  else
    local data="{\"arOrDtsNumbers\":[\"AR_CASC_${suffix}\"],\"projectId\":\"$PROJECT_ID\",\"description\":\"级联测试MR-${suffix}\",\"mrUrl\":\"$url\",\"mrTypes\":[\"BUGFIX\"],\"selfTestResult\":\"自测通过\",\"plannedCommercialReviewDate\":\"${SCHEDULE_DATE}T00:00:00.000Z\",\"plannedMainReviewDate\":\"${MAIN_DATE}T00:00:00.000Z\"}"
  fi
  local resp=$(api_request_with_status "POST" "/mr" "$TOKEN" "$data")
  extract_response_body "$resp" | jq -r '.id // empty'
}

get_main_review_id() {
  local mr_id="$1"
  local resp=$(api_request "GET" "/reviews/main-branch?mrRecordIds=${mr_id}&pageSize=1" "$TOKEN")
  echo "$resp" | jq -r '.data[0].id // empty'
}

# [2026-05-07] Mock Jenkins 补丁集校验回调
mock_jenkins_callback() {
  local mr_id="$1"
  local mr_url=$(api_request "GET" "/mr/$mr_id" "$TOKEN" | jq -r '.mrUrl // empty')
  local change_id=$(echo "$mr_url" | sed 's/.*change_id=//')
  local payload="{\"change_id\":\"$change_id\",\"result\":\"pass\"}"
  api_request_with_status "POST" "/jenkins/patchset-check-result" "" "$payload" > /dev/null 2>&1
}

# 获取商分评审最新记录ID（通过 /reviews/mr/:mrId 获取所有评审记录）
get_latest_commercial_review_id() {
  local mr_id="$1"
  local branch_id="$2"
  local resp=$(api_request "GET" "/reviews/mr/${mr_id}" "$TOKEN")
  # branchId 可能是字符串或数字，统一转为字符串比较
  echo "$resp" | jq -r "[.[] | select(.branchType == \"COMMERCIAL\") | select((.branchId | tostring) == \"$branch_id\")] | sort_by(.createdAt) | reverse | .[0].id // empty"
}

# 首次评审（PENDING → 目标状态）
review_main() {
  local review_id="$1"
  local status="$2"
  api_request "POST" "/reviews/${review_id}/reviewers" "$SE_TOKEN" "{\"reviewerId\":\"seuser@example.com\"}" > /dev/null 2>&1
  api_request_with_status "PUT" "/reviews/${review_id}/review" "$SE_TOKEN" "{\"status\":\"${status}\",\"content\":\"测试\"}" > /dev/null 2>&1
}

# 修改结论（非PENDING → 目标状态）
modify_main_conclusion() {
  local review_id="$1"
  local status="$2"
  api_request_with_status "PUT" "/reviews/${review_id}/modify-conclusion" "$SE_TOKEN" "{\"status\":\"${status}\",\"content\":\"修改结论\"}" > /dev/null 2>&1
}

# ========== 测试1: 主干评审拒绝后 MR 状态，规划日期不重置 ==========
print_step "1" "主干评审被拒绝时，MR状态为MOUSE_REVIEW_REJECTED，规划日期不重置..."
MR_ID1=$(create_mr "01")
REVIEW_ID1=$(get_main_review_id "$MR_ID1")
[ -n "$REVIEW_ID1" ] && review_main "$REVIEW_ID1" "MOUSE_REVIEW_REJECTED"

MR_DETAIL1=$(api_request "GET" "/mr/$MR_ID1" "$TOKEN")
MR_STATUS1=$(echo "$MR_DETAIL1" | jq -r '.reviewStatus // empty')
MAIN_DATE1=$(echo "$MR_DETAIL1" | jq -r '.plannedMainReviewDate // empty')
COMM_DATE1=$(echo "$MR_DETAIL1" | jq -r '.plannedCommercialReviewDate // empty')

if [ "$MR_STATUS1" = "MOUSE_REVIEW_REJECTED" ]; then
  print_success "MR状态为 MOUSE_REVIEW_REJECTED"
else
  print_failure "MR状态为 $MR_STATUS1，期望 MOUSE_REVIEW_REJECTED"
fi

# 主干评审拒绝后不再重置规划日期
if echo "$MAIN_DATE1" | grep -q "1970-01-01"; then
  print_failure "主干拒绝后不应重置 plannedMainReviewDate，当前为 $MAIN_DATE1"
else
  print_success "plannedMainReviewDate 保持原值，未重置为 1970-01-01"
fi

if echo "$COMM_DATE1" | grep -q "1970-01-01"; then
  print_failure "主干拒绝后不应重置 plannedCommercialReviewDate，当前为 $COMM_DATE1"
else
  print_success "plannedCommercialReviewDate 保持原值，未重置为 1970-01-01"
fi

# ========== 测试2: 主干从通过改拒绝时，自动拒绝商分评审记录 ==========
print_step "2" "主干评审从通过改为拒绝时，自动拒绝商分评审记录，content填写原因..."
if [ -z "$COMMERCIAL_BRANCH_ID" ] || [ "$COMMERCIAL_BRANCH_ID" = "null" ]; then
  print_info "无可用商分分支，跳过此测试"
else
  MR_ID2=$(create_mr "02")
  REVIEW_ID2=$(get_main_review_id "$MR_ID2")

  # 先把 MR 状态改为 COMMERCIAL_PENDING 才能创建商分评审
  api_request_with_status "PUT" "/mr/$MR_ID2" "$TOKEN" "{\"reviewStatus\":\"COMMERCIAL_PENDING\"}" > /dev/null 2>&1
  # 创建商分评审为 PENDING，并提取评审ID
  CREATE_COMM_RESP=$(api_request_with_status "POST" "/reviews/commercial" "$TOKEN" "{\"mrRecordId\":\"$MR_ID2\",\"reviewerIds\":[\"testuser@example.com\"]}")
  CREATE_COMM_BODY=$(extract_response_body "$CREATE_COMM_RESP")
  COMM_REVIEW_ID=$(echo "$CREATE_COMM_BODY" | jq -r '.[0].id // empty')
  if [ -n "$COMM_REVIEW_ID" ] && [ "$COMM_REVIEW_ID" != "null" ]; then
    api_request "POST" "/reviews/${COMM_REVIEW_ID}/reviewers" "$TOKEN" "{\"reviewerId\":\"testuser@example.com\"}" > /dev/null 2>&1
  fi

  # 主干先通过（首次评审）
  [ -n "$REVIEW_ID2" ] && review_main "$REVIEW_ID2" "MOUSE_REVIEW_APPROVED"
  # [2026-05-07] 评审通过后MR状态为CHECKING，需要mock Jenkins回调使其变为CHECK_PASS
  mock_jenkins_callback "$MR_ID2"
  # 再改回拒绝（修改结论）
  modify_main_conclusion "$REVIEW_ID2" "MOUSE_REVIEW_REJECTED"

  # 获取商分评审最新记录验证状态
  LATEST_COMM_ID=$(get_latest_commercial_review_id "$MR_ID2" "$COMMERCIAL_BRANCH_ID")
  if [ -n "$LATEST_COMM_ID" ] && [ "$LATEST_COMM_ID" != "null" ]; then
    COMM_AFTER=$(api_request "GET" "/reviews/$LATEST_COMM_ID" "$TOKEN")
    COMM_STATUS=$(echo "$COMM_AFTER" | jq -r '.status // empty')
    COMM_CONTENT=$(echo "$COMM_AFTER" | jq -r '.content // empty')

    if [ "$COMM_STATUS" = "COMMERCIAL_REVIEW_REJECTED" ]; then
      print_success "商分评审已被自动拒绝，状态为 COMMERCIAL_REVIEW_REJECTED"
    else
      print_failure "商分评审状态为 $COMM_STATUS，期望 COMMERCIAL_REVIEW_REJECTED"
    fi

    if echo "$COMM_CONTENT" | grep -q "主干评审结论修改为拒绝"; then
      print_success "商分评审拒绝原因正确: $COMM_CONTENT"
    else
      print_failure "商分评审拒绝原因不正确: $COMM_CONTENT，期望包含'主干评审结论修改为拒绝'"
    fi
  else
    print_failure "未找到商分评审最新记录"
  fi
fi

# ========== 测试3: 主干从通过改仅带小白鼠时，自动拒绝商分评审记录 ==========
print_step "3" "主干评审从通过改为仅带小白鼠时，自动拒绝商分评审记录，content填写原因..."
if [ -z "$COMMERCIAL_BRANCH_ID" ] || [ "$COMMERCIAL_BRANCH_ID" = "null" ]; then
  print_info "无可用商分分支，跳过此测试"
else
  MR_ID3=$(create_mr "03")
  REVIEW_ID3=$(get_main_review_id "$MR_ID3")

  # 先把 MR 状态改为 COMMERCIAL_PENDING 才能创建商分评审
  api_request_with_status "PUT" "/mr/$MR_ID3" "$TOKEN" "{\"reviewStatus\":\"COMMERCIAL_PENDING\"}" > /dev/null 2>&1
  # 创建商分评审，并提取评审ID
  CREATE_COMM_RESP3=$(api_request_with_status "POST" "/reviews/commercial" "$TOKEN" "{\"mrRecordId\":\"$MR_ID3\",\"reviewerIds\":[\"testuser@example.com\"]}")
  CREATE_COMM_BODY3=$(extract_response_body "$CREATE_COMM_RESP3")
  COMM_REVIEW_ID3=$(echo "$CREATE_COMM_BODY3" | jq -r '.[0].id // empty')
  if [ -n "$COMM_REVIEW_ID3" ] && [ "$COMM_REVIEW_ID3" != "null" ]; then
    api_request "POST" "/reviews/${COMM_REVIEW_ID3}/reviewers" "$TOKEN" "{\"reviewerId\":\"testuser@example.com\"}" > /dev/null 2>&1
  fi

  # 主干先通过（首次评审）
  [ -n "$REVIEW_ID3" ] && review_main "$REVIEW_ID3" "MOUSE_REVIEW_APPROVED"
  # [2026-05-07] 评审通过后MR状态为CHECKING，需要mock Jenkins回调使其变为CHECK_PASS
  mock_jenkins_callback "$MR_ID3"
  # 再改回 REVIEW_WITH_MOUSE_ONLY（修改结论）
  modify_main_conclusion "$REVIEW_ID3" "REVIEW_WITH_MOUSE_ONLY"

  # 获取商分评审最新记录验证状态
  LATEST_COMM_ID3=$(get_latest_commercial_review_id "$MR_ID3" "$COMMERCIAL_BRANCH_ID")
  if [ -n "$LATEST_COMM_ID3" ] && [ "$LATEST_COMM_ID3" != "null" ]; then
    COMM_AFTER3=$(api_request "GET" "/reviews/$LATEST_COMM_ID3" "$TOKEN")
    COMM_STATUS3=$(echo "$COMM_AFTER3" | jq -r '.status // empty')
    COMM_CONTENT3=$(echo "$COMM_AFTER3" | jq -r '.content // empty')

    if [ "$COMM_STATUS3" = "COMMERCIAL_REVIEW_REJECTED" ]; then
      print_success "商分评审已被自动拒绝，状态为 COMMERCIAL_REVIEW_REJECTED"
    else
      print_failure "商分评审状态为 $COMM_STATUS3，期望 COMMERCIAL_REVIEW_REJECTED"
    fi

    if echo "$COMM_CONTENT3" | grep -q "主干评审结论修改为仅带小白鼠"; then
      print_success "商分评审拒绝原因正确: $COMM_CONTENT3"
    else
      print_failure "商分评审拒绝原因不正确: $COMM_CONTENT3，期望包含'主干评审结论修改为仅带小白鼠'"
    fi
  else
    print_failure "未找到商分评审最新记录"
  fi
fi

# ========== 测试4: 主干修改结论后，商分评审提交被拦截 ==========
print_step "4" "主干评审修改结论为拒绝后，商分评审提交应被拦截..."
if [ -z "$COMMERCIAL_BRANCH_ID" ] || [ "$COMMERCIAL_BRANCH_ID" = "null" ]; then
  print_info "无可用商分分支，跳过此测试"
else
  MR_ID4=$(create_mr "04")
  REVIEW_ID4=$(get_main_review_id "$MR_ID4")

  # 先把 MR 状态改为 COMMERCIAL_PENDING 才能创建商分评审
  api_request_with_status "PUT" "/mr/$MR_ID4" "$TOKEN" "{\"reviewStatus\":\"COMMERCIAL_PENDING\"}" > /dev/null 2>&1
  # 创建商分评审为 PENDING
  CREATE_COMM_RESP4=$(api_request_with_status "POST" "/reviews/commercial" "$TOKEN" "{\"mrRecordId\":\"$MR_ID4\",\"reviewerIds\":[\"testuser@example.com\"]}")
  CREATE_COMM_BODY4=$(extract_response_body "$CREATE_COMM_RESP4")
  COMM_REVIEW_ID4=$(echo "$CREATE_COMM_BODY4" | jq -r '.[0].id // empty')
  if [ -n "$COMM_REVIEW_ID4" ] && [ "$COMM_REVIEW_ID4" != "null" ]; then
    api_request "POST" "/reviews/${COMM_REVIEW_ID4}/reviewers" "$TOKEN" "{\"reviewerId\":\"testuser@example.com\"}" > /dev/null 2>&1
  fi

  # 主干先通过再改拒绝
  [ -n "$REVIEW_ID4" ] && review_main "$REVIEW_ID4" "MOUSE_REVIEW_APPROVED"
  modify_main_conclusion "$REVIEW_ID4" "MOUSE_REVIEW_REJECTED"

  # 获取商分最新记录ID，尝试提交商分评审（应被拦截）
  LATEST_COMM_ID4=$(get_latest_commercial_review_id "$MR_ID4" "$COMMERCIAL_BRANCH_ID")
  if [ -n "$LATEST_COMM_ID4" ] && [ "$LATEST_COMM_ID4" != "null" ]; then
    REVIEW_RESP=$(api_request_with_status "PUT" "/reviews/${LATEST_COMM_ID4}/review" "$TOKEN" "{\"status\":\"COMMERCIAL_REVIEW_APPROVED\",\"content\":\"尝试提交\"}")
    REVIEW_HTTP_CODE=$(extract_http_code "$REVIEW_RESP")
    if [ "$REVIEW_HTTP_CODE" = "409" ]; then
      print_success "商分评审提交被拦截，HTTP 409"
    else
      print_failure "商分评审提交未被拦截，HTTP $REVIEW_HTTP_CODE，期望 409"
    fi
  else
    print_info "未找到商分评审记录，跳过提交拦截测试"
  fi
fi

# ========== 测试5: 主干修改结论后，商分评审撤回被拦截 ==========
print_step "5" "主干评审修改结论为拒绝后，商分评审撤回应被拦截..."
if [ -z "$COMMERCIAL_BRANCH_ID" ] || [ "$COMMERCIAL_BRANCH_ID" = "null" ]; then
  print_info "无可用商分分支，跳过此测试"
else
  MR_ID5=$(create_mr "05")
  REVIEW_ID5=$(get_main_review_id "$MR_ID5")

  # 先把 MR 状态改为 COMMERCIAL_PENDING 才能创建商分评审
  api_request_with_status "PUT" "/mr/$MR_ID5" "$TOKEN" "{\"reviewStatus\":\"COMMERCIAL_PENDING\"}" > /dev/null 2>&1
  # 创建商分评审并先通过
  CREATE_COMM_RESP5=$(api_request_with_status "POST" "/reviews/commercial" "$TOKEN" "{\"mrRecordId\":\"$MR_ID5\",\"reviewerIds\":[\"testuser@example.com\"]}")
  CREATE_COMM_BODY5=$(extract_response_body "$CREATE_COMM_RESP5")
  COMM_REVIEW_ID5=$(echo "$CREATE_COMM_BODY5" | jq -r '.[0].id // empty')
  if [ -n "$COMM_REVIEW_ID5" ] && [ "$COMM_REVIEW_ID5" != "null" ]; then
    api_request "POST" "/reviews/${COMM_REVIEW_ID5}/reviewers" "$TOKEN" "{\"reviewerId\":\"testuser@example.com\"}" > /dev/null 2>&1
    # 商分评审通过
    api_request_with_status "PUT" "/reviews/${COMM_REVIEW_ID5}/review" "$TOKEN" "{\"status\":\"COMMERCIAL_REVIEW_APPROVED\",\"content\":\"测试通过\"}" > /dev/null 2>&1
  fi

  # 主干先通过再改拒绝
  [ -n "$REVIEW_ID5" ] && review_main "$REVIEW_ID5" "MOUSE_REVIEW_APPROVED"
  modify_main_conclusion "$REVIEW_ID5" "MOUSE_REVIEW_REJECTED"

  # 获取商分最新记录ID，尝试撤回商分评审（应被拦截）
  LATEST_COMM_ID5=$(get_latest_commercial_review_id "$MR_ID5" "$COMMERCIAL_BRANCH_ID")
  if [ -n "$LATEST_COMM_ID5" ] && [ "$LATEST_COMM_ID5" != "null" ]; then
    WITHDRAW_RESP=$(api_request_with_status "PUT" "/reviews/${LATEST_COMM_ID5}/withdraw" "$TOKEN")
    WITHDRAW_HTTP_CODE=$(extract_http_code "$WITHDRAW_RESP")
    if [ "$WITHDRAW_HTTP_CODE" = "409" ]; then
      print_success "商分评审撤回被拦截，HTTP 409"
    else
      print_failure "商分评审撤回未被拦截，HTTP $WITHDRAW_HTTP_CODE，期望 409"
    fi
  else
    print_info "未找到商分评审记录，跳过撤回拦截测试"
  fi
fi

# ========== 测试6: 主干修改结论后，商分评审转他人被拦截 ==========
print_step "6" "主干评审修改结论为拒绝后，商分评审转他人应被拦截..."
if [ -z "$COMMERCIAL_BRANCH_ID" ] || [ "$COMMERCIAL_BRANCH_ID" = "null" ]; then
  print_info "无可用商分分支，跳过此测试"
else
  MR_ID6=$(create_mr "06")
  REVIEW_ID6=$(get_main_review_id "$MR_ID6")

  # 先把 MR 状态改为 COMMERCIAL_PENDING 才能创建商分评审
  api_request_with_status "PUT" "/mr/$MR_ID6" "$TOKEN" "{\"reviewStatus\":\"COMMERCIAL_PENDING\"}" > /dev/null 2>&1
  # 创建商分评审为 PENDING
  CREATE_COMM_RESP6=$(api_request_with_status "POST" "/reviews/commercial" "$TOKEN" "{\"mrRecordId\":\"$MR_ID6\",\"reviewerIds\":[\"testuser@example.com\"]}")
  CREATE_COMM_BODY6=$(extract_response_body "$CREATE_COMM_RESP6")
  COMM_REVIEW_ID6=$(echo "$CREATE_COMM_BODY6" | jq -r '.[0].id // empty')
  if [ -n "$COMM_REVIEW_ID6" ] && [ "$COMM_REVIEW_ID6" != "null" ]; then
    api_request "POST" "/reviews/${COMM_REVIEW_ID6}/reviewers" "$TOKEN" "{\"reviewerId\":\"testuser@example.com\"}" > /dev/null 2>&1
  fi

  # 主干先通过再改拒绝
  [ -n "$REVIEW_ID6" ] && review_main "$REVIEW_ID6" "MOUSE_REVIEW_APPROVED"
  modify_main_conclusion "$REVIEW_ID6" "MOUSE_REVIEW_REJECTED"

  # 获取商分最新记录ID，尝试转他人商分评审（应被拦截）
  # 注意：商分评审已被自动拒绝（COMMERCIAL_REVIEW_REJECTED），不是 PENDING，
  # 所以转他人会先触发"只有待评审的记录才能转移评审"的 400 错误
  LATEST_COMM_ID6=$(get_latest_commercial_review_id "$MR_ID6" "$COMMERCIAL_BRANCH_ID")
  if [ -n "$LATEST_COMM_ID6" ] && [ "$LATEST_COMM_ID6" != "null" ]; then
    TRANSFER_RESP=$(api_request_with_status "PUT" "/reviews/${LATEST_COMM_ID6}/transfer" "$TOKEN" "{\"newReviewerId\":\"seuser@example.com\"}")
    TRANSFER_HTTP_CODE=$(extract_http_code "$TRANSFER_RESP")
    if [ "$TRANSFER_HTTP_CODE" = "409" ] || [ "$TRANSFER_HTTP_CODE" = "400" ]; then
      print_success "商分评审转他人被拦截，HTTP $TRANSFER_HTTP_CODE"
    else
      print_failure "商分评审转他人未被拦截，HTTP $TRANSFER_HTTP_CODE，期望 400 或 409"
    fi
  else
    print_info "未找到商分评审记录，跳过转他人拦截测试"
  fi
fi

# ========== 测试7: 主干改拒绝后编辑MR，商分评审不应被重建 ==========
# [2026-04-23] 修复验证：主干评审从通过改为拒绝后，商分评审被连带拒绝。
# 此时编辑MR（触发recreateRejectedReviews），应只重建主干评审为PENDING，
# 不应重建商分评审。MR状态应回退为PENDING。
print_step "7" "主干改拒绝后编辑MR，商分评审不应被重建..."
if [ -z "$COMMERCIAL_BRANCH_ID" ] || [ "$COMMERCIAL_BRANCH_ID" = "null" ]; then
  print_info "无可用商分分支，跳过此测试"
else
  MR_ID7=$(create_mr "07")
  REVIEW_ID7=$(get_main_review_id "$MR_ID7")

  # 先把 MR 状态改为 COMMERCIAL_PENDING 才能创建商分评审
  api_request_with_status "PUT" "/mr/$MR_ID7" "$TOKEN" "{\"reviewStatus\":\"COMMERCIAL_PENDING\"}" > /dev/null 2>&1
  # 创建商分评审为 PENDING
  CREATE_COMM_RESP7=$(api_request_with_status "POST" "/reviews/commercial" "$TOKEN" "{\"mrRecordId\":\"$MR_ID7\",\"reviewerIds\":[\"testuser@example.com\"]}")
  CREATE_COMM_BODY7=$(extract_response_body "$CREATE_COMM_RESP7")
  COMM_REVIEW_ID7=$(echo "$CREATE_COMM_BODY7" | jq -r '.[0].id // empty')
  if [ -n "$COMM_REVIEW_ID7" ] && [ "$COMM_REVIEW_ID7" != "null" ]; then
    api_request "POST" "/reviews/${COMM_REVIEW_ID7}/reviewers" "$TOKEN" "{\"reviewerId\":\"testuser@example.com\"}" > /dev/null 2>&1
  fi

  # 记录编辑前的商分评审数量
  COMM_REVIEWS_BEFORE=$(api_request "GET" "/reviews/commercial/mr/$MR_ID7" "$TOKEN")
  COMM_COUNT_BEFORE=$(echo "$COMM_REVIEWS_BEFORE" | jq -r 'length // 0')

  # 主干先通过再改拒绝
  [ -n "$REVIEW_ID7" ] && review_main "$REVIEW_ID7" "MOUSE_REVIEW_APPROVED"
  modify_main_conclusion "$REVIEW_ID7" "MOUSE_REVIEW_REJECTED"

  # 验证主干改拒绝后MR状态
  MR_DETAIL7_AFTER_REJECT=$(api_request "GET" "/mr/$MR_ID7" "$TOKEN")
  MR_STATUS7_AFTER_REJECT=$(echo "$MR_DETAIL7_AFTER_REJECT" | jq -r '.reviewStatus // empty')
  if [ "$MR_STATUS7_AFTER_REJECT" = "MOUSE_REVIEW_REJECTED" ]; then
    print_success "主干改拒绝后MR状态为 MOUSE_REVIEW_REJECTED"
  else
    print_failure "主干改拒绝后MR状态为 $MR_STATUS7_AFTER_REJECT，期望 MOUSE_REVIEW_REJECTED"
  fi

  # 编辑MR（修改描述，触发recreateRejectedReviews）
  EDIT_RESP=$(api_request_with_status "PUT" "/mr/$MR_ID7" "$TOKEN" "{\"description\":\"级联测试MR-07-edited\"}")
  EDIT_HTTP=$(extract_http_code "$EDIT_RESP")
  if [ "$EDIT_HTTP" = "200" ]; then
    print_success "编辑MR成功"
  else
    print_failure "编辑MR失败，HTTP $EDIT_HTTP"
  fi

  # 验证编辑后MR状态=PENDING
  MR_DETAIL7_AFTER_EDIT=$(api_request "GET" "/mr/$MR_ID7" "$TOKEN")
  MR_STATUS7_AFTER_EDIT=$(echo "$MR_DETAIL7_AFTER_EDIT" | jq -r '.reviewStatus // empty')
  if [ "$MR_STATUS7_AFTER_EDIT" = "PENDING" ]; then
    print_success "编辑MR后状态回退为 PENDING"
  else
    print_failure "编辑MR后状态为 $MR_STATUS7_AFTER_EDIT，期望 PENDING"
  fi

  # 验证主干评审新增了一条PENDING
  # 注意：/reviews/main-branch 接口每个MR只返回最新1条，需用 /reviews/mr/:mrId 获取全部
  ALL_REVIEWS7=$(api_request "GET" "/reviews/mr/${MR_ID7}" "$TOKEN")
  MAIN_REVIEWS7=$(echo "$ALL_REVIEWS7" | jq -r '[.[] | select(.branchType == "HIONE_MAIN")]')
  MAIN_COUNT7=$(echo "$MAIN_REVIEWS7" | jq -r 'length // 0')
  MAIN_LATEST_STATUS7=$(echo "$MAIN_REVIEWS7" | jq -r 'sort_by(.createdAt) | reverse | .[0].status // empty')
  # 主干记录数应为3条：初始PENDING（被update为APPROVED）+ 修改结论新建的REJECTED + 编辑MR新建的PENDING
  if [ "$MAIN_COUNT7" -eq 3 ] 2>/dev/null && [ "$MAIN_LATEST_STATUS7" = "PENDING" ]; then
    print_success "主干评审重建为PENDING，共3条记录"
  else
    print_failure "主干评审记录数=$MAIN_COUNT7，最新状态=$MAIN_LATEST_STATUS7，期望3条且最新为PENDING"
  fi

  # 验证商分评审没有被重建（记录数不变，最新仍为COMMERCIAL_REVIEW_REJECTED）
  COMM_REVIEWS_AFTER=$(api_request "GET" "/reviews/commercial/mr/$MR_ID7" "$TOKEN")
  COMM_COUNT_AFTER=$(echo "$COMM_REVIEWS_AFTER" | jq -r 'length // 0')
  COMM_LATEST_STATUS7=$(echo "$COMM_REVIEWS_AFTER" | jq -r 'sort_by(.createdAt) | reverse | .[0].status // empty')

  if [ "$COMM_COUNT_AFTER" -eq "$COMM_COUNT_BEFORE" ] 2>/dev/null; then
    print_success "商分评审记录数未增加（编辑前$COMM_COUNT_BEFORE，编辑后$COMM_COUNT_AFTER）"
  else
    print_failure "商分评审记录数变化：编辑前$COMM_COUNT_BEFORE，编辑后$COMM_COUNT_AFTER"
  fi

  if [ "$COMM_LATEST_STATUS7" = "COMMERCIAL_REVIEW_REJECTED" ]; then
    print_success "商分评审最新状态仍为 COMMERCIAL_REVIEW_REJECTED，未被重建"
  else
    print_failure "商分评审最新状态为 $COMM_LATEST_STATUS7，期望 COMMERCIAL_REVIEW_REJECTED"
  fi
fi

print_test_passed "主干评审拒绝级联测试"
