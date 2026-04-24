#!/bin/bash
# =============================================================================
# 测试用例: 规划主干评审日期变更同步 HIONE_MAIN 评审记录（commit a6c380e0）
# 覆盖点:
#   1. 最新主干评审为 PENDING 时，修改日期同步更新 reviewTime
#   2. 最新主干评审为 MOUSE_REVIEW_REJECTED 时，修改日期重新发起评审
# =============================================================================

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 规划主干评审日期变更同步 HIONE_MAIN 评审记录（commit a6c380e0）"

LOGIN_RESPONSE=$(login_and_get_token)
if ! check_login_success "$LOGIN_RESPONSE"; then
  print_failure "登录失败"
  print_test_failed "主干评审日期同步测试"
  exit 1
fi
TOKEN=$(extract_token "$LOGIN_RESPONSE")

SE_LOGIN_RESPONSE=$(curl -s -X POST "$API_BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"seuser@example.com","password":"test123456"}')
SE_TOKEN=$(echo "$SE_LOGIN_RESPONSE" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)

PROJECTS=$(api_request "GET" "/projects" "$TOKEN")
PROJECT_ID=$(echo "$PROJECTS" | jq -r '.data[0].id // empty')
if [ -z "$PROJECT_ID" ] || [ "$PROJECT_ID" = "null" ]; then
  print_failure "无法获取项目ID"
  exit 1
fi

SCHEDULE_DATE=$(get_test_isolated_date "api-mr-main-review-date-sync")
ensure_schedule_exists "$SCHEDULE_DATE" "$TOKEN"
MAIN_DATE=$(get_main_review_date "$SCHEDULE_DATE")
NEW_MAIN_DATE=$(date -d "${MAIN_DATE} + 1 day" +%Y-%m-%d 2>/dev/null || echo "2026-04-23")
print_success "使用排班日期: $SCHEDULE_DATE, 主干日期: $MAIN_DATE, 新主干日期: $NEW_MAIN_DATE"

# 辅助函数：创建测试MR
create_mr() {
  local suffix="$1"
  local url=$(generate_valid_mr_url "sync${suffix}")
  local data="{
    \"arOrDtsNumbers\": [\"AR_SYNC_${suffix}\"],
    \"projectId\": \"$PROJECT_ID\",
    \"description\": \"日期同步测试MR-${suffix}\",
    \"mrUrl\": \"$url\",
    \"mrTypes\": [\"BUGFIX\"],
    \"selfTestResult\": \"自测通过\",
    \"plannedCommercialReviewDate\": \"${SCHEDULE_DATE}T00:00:00.000Z\",
    \"plannedMainReviewDate\": \"${MAIN_DATE}T00:00:00.000Z\"
  }"
  local resp=$(api_request_with_status "POST" "/mr" "$TOKEN" "$data")
  extract_response_body "$resp" | jq -r '.id // empty'
}

# 辅助函数：获取MR的主干评审信息
get_main_review() {
  local mr_id="$1"
  local resp=$(api_request "GET" "/reviews/main-branch?mrRecordIds=${mr_id}&pageSize=1" "$TOKEN")
  echo "$resp" | jq -r '.data[0] // empty'
}

# 辅助函数：提交主干评审
submit_main_review() {
  local review_id="$1"
  local status="$2"
  api_request "POST" "/reviews/${review_id}/reviewers" "$SE_TOKEN" "{\"reviewerId\":\"seuser@example.com\"}" > /dev/null 2>&1
  api_request_with_status "PUT" "/reviews/${review_id}/review" "$SE_TOKEN" "{\"status\":\"${status}\",\"content\":\"测试\"}" > /dev/null 2>&1
}

# ========== 测试1: PENDING 状态下修改日期，同步更新 reviewTime ==========
print_step "1" "主干评审为 PENDING 时修改 plannedMainReviewDate 应同步 reviewTime..."
MR_ID1=$(create_mr "01")
REVIEW1=$(get_main_review "$MR_ID1")
REVIEW_ID1=$(echo "$REVIEW1" | jq -r '.id // empty')
ORIG_REVIEW_TIME=$(echo "$REVIEW1" | jq -r '.reviewTime // empty')
print_info "原 reviewTime: $ORIG_REVIEW_TIME"

UPDATE1=$(api_request_with_status "PUT" "/mr/$MR_ID1" "$TOKEN" "{
  \"plannedMainReviewDate\": \"${NEW_MAIN_DATE}T00:00:00.000Z\"
}")
HTTP1=$(extract_http_code "$UPDATE1")
[ "$HTTP1" = "200" ] && print_success "MR更新成功" || print_failure "MR更新失败 HTTP=$HTTP1"

REVIEW1_AFTER=$(get_main_review "$MR_ID1")
NEW_REVIEW_TIME=$(echo "$REVIEW1_AFTER" | jq -r '.reviewTime // empty')
if [ "$NEW_REVIEW_TIME" != "$ORIG_REVIEW_TIME" ] && [ "$NEW_REVIEW_TIME" != "null" ] && [ "$NEW_REVIEW_TIME" != "" ]; then
  print_success "reviewTime 已同步更新为 $NEW_REVIEW_TIME"
else
  print_failure "reviewTime 未同步更新"
fi

# ========== 测试2: MOUSE_REVIEW_REJECTED 状态下修改日期，应创建新评审记录 ==========
print_step "2" "主干评审为 MOUSE_REVIEW_REJECTED 时修改日期应重新发起评审..."
MR_ID2=$(create_mr "02")
REVIEW2=$(get_main_review "$MR_ID2")
REVIEW_ID2=$(echo "$REVIEW2" | jq -r '.id // empty')
[ -n "$REVIEW_ID2" ] && submit_main_review "$REVIEW_ID2" "MOUSE_REVIEW_REJECTED"

# 记录历史数量
HISTORY_BEFORE=$(api_request "GET" "/reviews/main-branch/history?mrRecordId=$MR_ID2" "$TOKEN")
HISTORY_COUNT_BEFORE=$(echo "$HISTORY_BEFORE" | jq -r '.data | length')

UPDATE2=$(api_request_with_status "PUT" "/mr/$MR_ID2" "$TOKEN" "{
  \"plannedMainReviewDate\": \"${NEW_MAIN_DATE}T00:00:00.000Z\"
}")
HTTP2=$(extract_http_code "$UPDATE2")
[ "$HTTP2" = "200" ] && print_success "MR更新成功" || print_failure "MR更新失败 HTTP=$HTTP2"

REVIEW2_AFTER=$(get_main_review "$MR_ID2")
STATUS2=$(echo "$REVIEW2_AFTER" | jq -r '.status // empty')
REVIEW_ID2_AFTER=$(echo "$REVIEW2_AFTER" | jq -r '.id // empty')
HISTORY_AFTER=$(api_request "GET" "/reviews/main-branch/history?mrRecordId=$MR_ID2" "$TOKEN")
HISTORY_COUNT_AFTER=$(echo "$HISTORY_AFTER" | jq -r '.data | length')

if [ "$STATUS2" = "PENDING" ]; then
  print_success "新的主干评审记录状态为 PENDING"
else
  print_failure "预期新评审状态为 PENDING，实际为 $STATUS2"
fi

if [ "$REVIEW_ID2" != "$REVIEW_ID2_AFTER" ]; then
  print_success "评审ID已变更，确认创建了新的评审记录"
else
  print_info "历史记录变化: $HISTORY_COUNT_BEFORE -> $HISTORY_COUNT_AFTER"
  if [ "$HISTORY_COUNT_AFTER" -gt "$HISTORY_COUNT_BEFORE" ] 2>/dev/null; then
    print_success "历史记录增加，确认创建了新的评审记录"
  else
    print_failure "未检测到新的评审记录创建"
  fi
fi

print_test_passed "主干评审日期同步测试"
