#!/bin/bash
# =============================================================================
# 测试用例: MR编辑权限控制（commit 1f5a79be 扩展）
# 覆盖点:
#   1. 主线评审 MOUSE_REVIEW_APPROVED 时进入白名单编辑模式
#   2. 主线评审 REVIEW_WITH_MOUSE_ONLY 时禁止编辑
#   3. 商分评审 COMMERCIAL_REVIEW_APPROVED 时禁止编辑
#   4. 商分评审 COMMERCIAL_PENDING 时进入白名单编辑模式（commit 1f5a79be 调整）
#   5. 小白鼠版本准出后 MOUSE_RELEASE_APPROVED 时进入白名单编辑模式
# =============================================================================

source "$(dirname "$0")/../common.sh"

print_header "测试用例: MR编辑权限控制（commit a6c380e0）"

# 登录
print_step "准备" "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)
if ! check_login_success "$LOGIN_RESPONSE"; then
  print_failure "登录失败"
  print_test_failed "MR编辑权限控制测试"
  exit 1
fi
TOKEN=$(extract_token "$LOGIN_RESPONSE")

SE_LOGIN_RESPONSE=$(curl -s -X POST "$API_BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"seuser@example.com","password":"test123456"}')
if ! echo "$SE_LOGIN_RESPONSE" | grep -q "access_token"; then
  print_failure "SE用户登录失败"
  print_test_failed "MR编辑权限控制测试"
  exit 1
fi
SE_TOKEN=$(echo "$SE_LOGIN_RESPONSE" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
print_success "用户登录成功"

# 获取项目/分支
PROJECTS=$(api_request "GET" "/projects" "$TOKEN")
PROJECT_ID=$(echo "$PROJECTS" | jq -r '.data[0].id // empty')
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

# 辅助函数：提交主干评审
submit_main_review() {
  local review_id="$1"
  local status="$2"
  api_request "POST" "/reviews/${review_id}/reviewers" "$SE_TOKEN" "{\"reviewerId\":\"seuser@example.com\"}" > /dev/null 2>&1
  api_request_with_status "PUT" "/reviews/${review_id}/submit" "$SE_TOKEN" "{\"status\":\"${status}\",\"content\":\"测试提交\"}" > /dev/null 2>&1
}

# ========== 测试1: MOUSE_REVIEW_APPROVED 白名单模式 ==========
print_step "1" "主线评审通过后进入白名单编辑模式..."
MR_ID1=$(create_mr "01")
if [ -z "$MR_ID1" ]; then
  print_failure "创建MR失败"
  exit 1
fi
REVIEW_ID1=$(get_main_review_id "$MR_ID1")
[ -n "$REVIEW_ID1" ] && submit_main_review "$REVIEW_ID1" "MOUSE_REVIEW_APPROVED"

# 只提交白名单字段，应成功
UPDATE1=$(api_request_with_status "PUT" "/mr/$MR_ID1" "$TOKEN" "{
  \"otherMrUrls\": {},
  \"plannedCommercialReviewDate\": \"${SCHEDULE_DATE}T00:00:00.000Z\"
}")
HTTP1=$(extract_http_code "$UPDATE1")
[ "$HTTP1" = "200" ] && print_success "白名单字段编辑成功" || print_failure "白名单字段编辑失败，HTTP=$HTTP1"

# 提交非白名单字段，应被忽略
UPDATE1B=$(api_request_with_status "PUT" "/mr/$MR_ID1" "$TOKEN" "{
  \"description\": \"should_be_ignored\",
  \"otherMrUrls\": {},
  \"plannedCommercialReviewDate\": \"${SCHEDULE_DATE}T00:00:00.000Z\"
}")
HTTP1B=$(extract_http_code "$UPDATE1B")
MR_DETAIL1=$(api_request "GET" "/mr/$MR_ID1" "$TOKEN")
if [ "$HTTP1B" = "200" ] && ! echo "$MR_DETAIL1" | grep -q "should_be_ignored"; then
  print_success "非白名单字段被正确忽略"
else
  print_failure "非白名单字段未被忽略 (HTTP=$HTTP1B)"
fi

# ========== 测试2: REVIEW_WITH_MOUSE_ONLY 禁止编辑 ==========
print_step "2" "主线评审结论为 REVIEW_WITH_MOUSE_ONLY 时禁止编辑..."
MR_ID2=$(create_mr "02")
REVIEW_ID2=$(get_main_review_id "$MR_ID2")
[ -n "$REVIEW_ID2" ] && submit_main_review "$REVIEW_ID2" "REVIEW_WITH_MOUSE_ONLY"

UPDATE2=$(api_request_with_status "PUT" "/mr/$MR_ID2" "$TOKEN" "{\"description\":\"test\"}")
HTTP2=$(extract_http_code "$UPDATE2")
[ "$HTTP2" = "403" ] && print_success "REVIEW_WITH_MOUSE_ONLY 状态下编辑被禁止" || print_failure "预期403，实际HTTP=$HTTP2"

# ========== 测试3: 商分评审已通过禁止编辑 ==========
print_step "3" "商分评审已通过时禁止编辑..."
MR_ID3=$(create_mr "03")
# 直接修改 MR 的 reviewStatus 为 COMMERCIAL_REVIEW_APPROVED 来模拟商分已通过
api_request_with_status "PUT" "/mr/$MR_ID3" "$TOKEN" "{\"reviewStatus\":\"COMMERCIAL_REVIEW_APPROVED\"}" > /dev/null 2>&1
UPDATE3=$(api_request_with_status "PUT" "/mr/$MR_ID3" "$TOKEN" "{\"description\":\"test\"}")
HTTP3=$(extract_http_code "$UPDATE3")
[ "$HTTP3" = "403" ] && print_success "商分已通过状态下编辑被禁止" || print_failure "预期403，实际HTTP=$HTTP3"

# ========== 测试4: 商分评审进行中进入白名单编辑模式（commit 1f5a79be） ==========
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

# 提交非白名单字段，应被忽略
UPDATE4B=$(api_request_with_status "PUT" "/mr/$MR_ID4" "$TOKEN" "{
  \"description\": \"should_be_ignored_in_commercial_pending\",
  \"otherMrUrls\": {},
  \"plannedCommercialReviewDate\": \"${SCHEDULE_DATE}T00:00:00.000Z\"
}")
HTTP4B=$(extract_http_code "$UPDATE4B")
MR_DETAIL4=$(api_request "GET" "/mr/$MR_ID4" "$TOKEN")
if [ "$HTTP4B" = "200" ] && ! echo "$MR_DETAIL4" | grep -q "should_be_ignored_in_commercial_pending"; then
  print_success "商分评审进行中非白名单字段被正确忽略"
else
  print_failure "商分评审进行中非白名单字段未被忽略 (HTTP=$HTTP4B)"
fi

# ========== 测试5: 小白鼠版本准出后进入白名单编辑模式（commit 1f5a79be） ==========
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

# 提交非白名单字段，应被忽略
UPDATE5B=$(api_request_with_status "PUT" "/mr/$MR_ID5" "$TOKEN" "{
  \"description\": \"should_be_ignored_in_mouse_release\",
  \"otherMrUrls\": {},
  \"plannedCommercialReviewDate\": \"${SCHEDULE_DATE}T00:00:00.000Z\"
}")
HTTP5B=$(extract_http_code "$UPDATE5B")
MR_DETAIL5=$(api_request "GET" "/mr/$MR_ID5" "$TOKEN")
if [ "$HTTP5B" = "200" ] && ! echo "$MR_DETAIL5" | grep -q "should_be_ignored_in_mouse_release"; then
  print_success "MOUSE_RELEASE_APPROVED 非白名单字段被正确忽略"
else
  print_failure "MOUSE_RELEASE_APPROVED 非白名单字段未被忽略 (HTTP=$HTTP5B)"
fi

print_test_passed "MR编辑权限控制测试"
