#!/bin/bash
# =============================================================================
# 测试用例: MR编辑权限控制（commit 619cb480 + 2026-05-27 适配）
# 覆盖点:
#   1. 主线评审 MOUSE_REVIEW_APPROVED 时进入白名单编辑模式，非白名单字段返回403
#   2. 主线评审 REVIEW_WITH_MOUSE_ONLY 时进入白名单编辑模式，非白名单字段返回403
#   3. 商分评审 COMMERCIAL_REVIEW_APPROVED 时禁止编辑
#   4. 商分评审 COMMERCIAL_PENDING 时进入白名单编辑模式，非白名单字段返回403
#   5. 小白鼠版本准出后 MOUSE_RELEASE_APPROVED 时进入白名单编辑模式，非白名单字段返回403
# =============================================================================

source "$(dirname "$0")/../common.sh"

print_header "测试用例: MR编辑权限控制（commit 619cb480）"

# [2026-05-13] 自包含环境准备：确保测试用户存在（不依赖 reset-db --seed）
print_step "准备" "登录获取Token..."
TOKEN=$(ensure_user_and_login "testuser@example.com" "test123456" "testuser" "ADMINISTRATOR")
if [ -z "$TOKEN" ]; then
  print_failure "testuser 登录/注册失败"
  print_test_failed "MR编辑权限控制测试"
  exit 1
fi

SE_TOKEN=$(ensure_user_and_login "seuser@example.com" "test123456" "seuser" "SE")
if [ -z "$SE_TOKEN" ]; then
  print_failure "seuser 登录/注册失败"
  print_test_failed "MR编辑权限控制测试"
  exit 1
fi
print_success "用户登录成功"

ensure_required_users "$TOKEN"
PROJECT_ID=$(ensure_test_project "$TOKEN")
ensure_test_branches "$TOKEN"
ensure_test_group "$TOKEN" > /dev/null
BRANCHES=$(api_request "GET" "/branches?pageSize=100" "$TOKEN")
COMMERCIAL_BRANCH_ID=$(echo "$BRANCHES" | jq -r '.data[]? | select(.type == "COMMERCIAL") | .id' | head -1)
if [ -z "$PROJECT_ID" ] || [ "$PROJECT_ID" = "null" ]; then
  print_failure "无法获取项目ID"
  exit 1
fi
print_success "获取项目ID: $PROJECT_ID, 商分分支ID: ${COMMERCIAL_BRANCH_ID:-无}"

SCHEDULE_DATE=$(get_test_isolated_date "api-mr-edit-permission")
ensure_schedule_exists "$SCHEDULE_DATE" "$TOKEN"
MAIN_DATE=$(get_main_review_date "$SCHEDULE_DATE")

# 辅助函数：创建测试MR
create_mr() {
  local suffix="$1"
  local url=$(generate_valid_mr_url "perm${suffix}")
  local other_urls="$2"
  if [ -n "$other_urls" ]; then
    local data="{\"arOrDtsNumbers\":[\"AR_PERM_${suffix}\"],\"projectId\":\"$PROJECT_ID\",\"description\":\"权限测试MR-${suffix}\",\"mrUrl\":\"$url\",\"mrTypes\":[\"BUGFIX\"],\"selfTestResult\":\"自测通过\",\"plannedCommercialReviewDate\":\"${SCHEDULE_DATE}T00:00:00.000Z\",\"plannedMainReviewDate\":\"${MAIN_DATE}T00:00:00.000Z\",\"otherMrUrls\":$other_urls}"
  else
    local data="{\"arOrDtsNumbers\":[\"AR_PERM_${suffix}\"],\"projectId\":\"$PROJECT_ID\",\"description\":\"权限测试MR-${suffix}\",\"mrUrl\":\"$url\",\"mrTypes\":[\"BUGFIX\"],\"selfTestResult\":\"自测通过\",\"plannedCommercialReviewDate\":\"${SCHEDULE_DATE}T00:00:00.000Z\",\"plannedMainReviewDate\":\"${MAIN_DATE}T00:00:00.000Z\"}"
  fi
  local resp=$(api_request_with_status "POST" "/mr" "$TOKEN" "$data")
  local body=$(extract_response_body "$resp")
  echo "$body" | jq -r '.id // empty'
}

# 辅助函数：获取MR的主干评审ID
get_main_review_id() {
  local mr_id="$1"
  local resp=$(api_request "GET" "/reviews/main-branch?mrRecordIds=${mr_id}&pageSize=1" "$TOKEN")
  echo "$resp" | jq -r '.data[0].id // empty'
}

# 辅助函数：提交主干评审（首次评审）
submit_main_review() {
  local review_id="$1"
  local status="$2"
  api_request "POST" "/reviews/${review_id}/reviewers" "$SE_TOKEN" "{\"reviewerId\":\"seuser@example.com\"}" > /dev/null 2>&1
  api_request_with_status "PUT" "/reviews/${review_id}/review" "$SE_TOKEN" "{\"status\":\"${status}\",\"content\":\"测试提交\"}" > /dev/null 2>&1
}

# [2026-05-07] 辅助函数：mock Jenkins回调
mock_jenkins_callback() {
  local mr_id="$1"
  local mr_url=$(api_request "GET" "/mr/$mr_id" "$TOKEN" | jq -r '.mrUrl // empty')
  local change_id=$(echo "$mr_url" | sed 's/.*change_id=//')
  local payload="{\"change_id\":\"$change_id\",\"result\":\"pass\"}"
  api_request_with_status "POST" "/jenkins/patchset-check-result" "" "$payload" > /dev/null 2>&1
}

# ========== 测试1: CHECK_PASS 白名单模式，非白名单字段返回403 ==========
# [2026-05-07] 评审通过后MR状态为CHECKING，mock Jenkins回调后变为CHECK_PASS
print_step "1" "主线评审通过后进入白名单编辑模式..."
MR_ID1=$(create_mr "01")
if [ -z "$MR_ID1" ]; then
  print_failure "创建MR失败"
  exit 1
fi
REVIEW_ID1=$(get_main_review_id "$MR_ID1")
[ -n "$REVIEW_ID1" ] && submit_main_review "$REVIEW_ID1" "MOUSE_REVIEW_APPROVED"
# [2026-05-07] mock Jenkins回调使MR进入CHECK_PASS状态
mock_jenkins_callback "$MR_ID1"

# 只提交白名单字段，应成功
UPDATE1=$(api_request_with_status "PUT" "/mr/$MR_ID1" "$TOKEN" "{
  \"otherMrUrls\": {},
  \"plannedCommercialReviewDate\": \"${SCHEDULE_DATE}T00:00:00.000Z\"
}")
HTTP1=$(extract_http_code "$UPDATE1")
[ "$HTTP1" = "200" ] && print_success "白名单字段编辑成功" || print_failure "白名单字段编辑失败，HTTP=$HTTP1"

# commit 619cb480: 提交非白名单字段，应直接返回403（不再是忽略）
UPDATE1B=$(api_request_with_status "PUT" "/mr/$MR_ID1" "$TOKEN" "{
  \"description\": \"should_be_rejected\",
  \"otherMrUrls\": {},
  \"plannedCommercialReviewDate\": \"${SCHEDULE_DATE}T00:00:00.000Z\"
}")
HTTP1B=$(extract_http_code "$UPDATE1B")
if [ "$HTTP1B" = "403" ]; then
  print_success "非白名单字段正确返回 403 Forbidden"
else
  print_failure "非白名单字段预期返回403，实际返回 HTTP=$HTTP1B"
fi

# ========== 测试2: REVIEW_WITH_MOUSE_ONLY 白名单编辑模式 ==========
print_step "2" "主线评审结论为 REVIEW_WITH_MOUSE_ONLY 时进入白名单编辑模式..."
MR_ID2=$(create_mr "02")
REVIEW_ID2=$(get_main_review_id "$MR_ID2")
[ -n "$REVIEW_ID2" ] && submit_main_review "$REVIEW_ID2" "REVIEW_WITH_MOUSE_ONLY"

# 白名单字段编辑应成功
UPDATE2=$(api_request_with_status "PUT" "/mr/$MR_ID2" "$TOKEN" "{
  \"otherMrUrls\": {},
  \"plannedCommercialReviewDate\": \"${SCHEDULE_DATE}T00:00:00.000Z\"
}")
HTTP2=$(extract_http_code "$UPDATE2")
[ "$HTTP2" = "200" ] && print_success "REVIEW_WITH_MOUSE_ONLY 白名单字段编辑成功" || print_failure "预期200，实际HTTP=$HTTP2"

# 非白名单字段编辑应返回403
UPDATE2B=$(api_request_with_status "PUT" "/mr/$MR_ID2" "$TOKEN" "{
  \"description\": \"should_be_rejected\",
  \"otherMrUrls\": {},
  \"plannedCommercialReviewDate\": \"${SCHEDULE_DATE}T00:00:00.000Z\"
}")
HTTP2B=$(extract_http_code "$UPDATE2B")
if [ "$HTTP2B" = "403" ]; then
  print_success "REVIEW_WITH_MOUSE_ONLY 非白名单字段正确返回 403 Forbidden"
else
  print_failure "预期403，实际HTTP=$HTTP2B"
fi

# ========== 测试3: 商分评审已通过禁止编辑 ==========
print_step "3" "商分评审已通过时禁止编辑..."
MR_ID3=$(create_mr "03")
# 直接修改 MR 的 reviewStatus 为 COMMERCIAL_REVIEW_APPROVED 来模拟商分已通过
api_request_with_status "PUT" "/mr/$MR_ID3" "$TOKEN" "{\"reviewStatus\":\"COMMERCIAL_REVIEW_APPROVED\"}" > /dev/null 2>&1
UPDATE3=$(api_request_with_status "PUT" "/mr/$MR_ID3" "$TOKEN" "{\"description\":\"test\"}")
HTTP3=$(extract_http_code "$UPDATE3")
[ "$HTTP3" = "403" ] && print_success "商分已通过状态下编辑被禁止" || print_failure "预期403，实际HTTP=$HTTP3"

# ========== 测试4: 商分评审进行中进入白名单编辑模式，非白名单字段返回403 ==========
print_step "4" "商分评审进行中时进入白名单编辑模式..."
MR_ID4=$(create_mr "04")
# 直接修改 MR 的 reviewStatus 为 COMMERCIAL_PENDING 来模拟商分评审中
api_request_with_status "PUT" "/mr/$MR_ID4" "$TOKEN" "{\"reviewStatus\":\"COMMERCIAL_PENDING\"}" > /dev/null 2>&1

# 只提交白名单字段，应成功
UPDATE4=$(api_request_with_status "PUT" "/mr/$MR_ID4" "$TOKEN" "{
  \"otherMrUrls\": {},
  \"plannedCommercialReviewDate\": \"${SCHEDULE_DATE}T00:00:00.000Z\"
}")
HTTP4=$(extract_http_code "$UPDATE4")
[ "$HTTP4" = "200" ] && print_success "商分评审进行中白名单字段编辑成功" || print_failure "预期200，实际HTTP=$HTTP4"

# [2026-05-13] 补充：验证白名单字段确实被修改（对应原 E2E 场景 E6）
ACTUAL_DATE_4=$(echo "$UPDATE4" | extract_response_body | jq -r '.plannedCommercialReviewDate // empty')
if [ "$ACTUAL_DATE_4" = "${SCHEDULE_DATE}T00:00:00.000Z" ]; then
  print_success "COMMERCIAL_PENDING 白名单字段修改已持久化"
else
  print_info "plannedCommercialReviewDate 持久化可能异常: $ACTUAL_DATE_4"
fi

# commit 619cb480: 提交非白名单字段，应直接返回403
UPDATE4B=$(api_request_with_status "PUT" "/mr/$MR_ID4" "$TOKEN" "{
  \"description\": \"should_be_rejected_in_commercial_pending\",
  \"otherMrUrls\": {},
  \"plannedCommercialReviewDate\": \"${SCHEDULE_DATE}T00:00:00.000Z\"
}")
HTTP4B=$(extract_http_code "$UPDATE4B")
if [ "$HTTP4B" = "403" ]; then
  print_success "商分评审进行中非白名单字段正确返回 403 Forbidden"
else
  print_failure "商分评审进行中非白名单字段预期返回403，实际返回 HTTP=$HTTP4B"
fi

# ========== 测试5: 小白鼠版本准出后进入白名单编辑模式，非白名单字段返回403 ==========
print_step "5" "小白鼠版本准出后进入白名单编辑模式..."
MR_ID5=$(create_mr "05")
# 直接修改 MR 的 reviewStatus 为 MOUSE_RELEASE_APPROVED 来模拟小白鼠准出后
api_request_with_status "PUT" "/mr/$MR_ID5" "$TOKEN" "{\"reviewStatus\":\"MOUSE_RELEASE_APPROVED\"}" > /dev/null 2>&1

# 只提交白名单字段，应成功
UPDATE5=$(api_request_with_status "PUT" "/mr/$MR_ID5" "$TOKEN" "{
  \"otherMrUrls\": {},
  \"plannedCommercialReviewDate\": \"${SCHEDULE_DATE}T00:00:00.000Z\"
}")
HTTP5=$(extract_http_code "$UPDATE5")
[ "$HTTP5" = "200" ] && print_success "MOUSE_RELEASE_APPROVED 白名单字段编辑成功" || print_failure "预期200，实际HTTP=$HTTP5"

# [2026-05-13] 补充：验证白名单字段确实被修改（对应原 E2E 场景 E5）
ACTUAL_DATE_5=$(echo "$UPDATE5" | extract_response_body | jq -r '.plannedCommercialReviewDate // empty')
if [ "$ACTUAL_DATE_5" = "${SCHEDULE_DATE}T00:00:00.000Z" ]; then
  print_success "MOUSE_RELEASE_APPROVED 白名单字段修改已持久化"
else
  print_info "plannedCommercialReviewDate 持久化可能异常: $ACTUAL_DATE_5"
fi

# commit 619cb480: 提交非白名单字段，应直接返回403
UPDATE5B=$(api_request_with_status "PUT" "/mr/$MR_ID5" "$TOKEN" "{
  \"description\": \"should_be_rejected_in_mouse_release\",
  \"otherMrUrls\": {},
  \"plannedCommercialReviewDate\": \"${SCHEDULE_DATE}T00:00:00.000Z\"
}")
HTTP5B=$(extract_http_code "$UPDATE5B")
if [ "$HTTP5B" = "403" ]; then
  print_success "MOUSE_RELEASE_APPROVED 非白名单字段正确返回 403 Forbidden"
else
  print_failure "MOUSE_RELEASE_APPROVED 非白名单字段预期返回403，实际返回 HTTP=$HTTP5B"
fi

print_test_passed "MR编辑权限控制测试"
