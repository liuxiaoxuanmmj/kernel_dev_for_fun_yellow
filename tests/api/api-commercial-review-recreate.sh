#!/bin/bash
# =============================================================================
# 测试用例: 商分评审拒绝后重新发起（commit a6c380e0）
# 覆盖点:
#   1. 新日期无评审排班时返回 400
#   2. 商分拒绝/部分通过状态下修改到有排班日期，重新发起商分评审
#   3. 重新发起后 MR 状态回退为 COMMERCIAL_PENDING
# =============================================================================

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 商分评审拒绝后重新发起（commit a6c380e0）"

TOKEN=$(ensure_user_and_login "testuser@example.com" "test123456" "testuser" "ADMINISTRATOR")
if [ -z "$TOKEN" ]; then
  print_failure "登录失败"
  print_test_failed "商分评审重新发起测试"
  exit 1
fi

ensure_required_users "$TOKEN"
PROJECT_ID=$(ensure_test_project "$TOKEN")
ensure_test_branches "$TOKEN"
ensure_test_group "$TOKEN" > /dev/null
BRANCHES=$(api_request "GET" "/branches?pageSize=100" "$TOKEN")
COMMERCIAL_BRANCH_ID=$(echo "$BRANCHES" | jq -r '.data[]? | select(.type == "COMMERCIAL") | .id' | head -1)

if [ -z "$COMMERCIAL_BRANCH_ID" ] || [ "$COMMERCIAL_BRANCH_ID" = "null" ]; then
  print_failure "无可用商分分支，无法执行测试"
  exit 1
fi

SCHEDULE_DATE=$(get_test_isolated_date "api-commercial-review-recreate")
ensure_schedule_exists "$SCHEDULE_DATE" "$TOKEN"
MAIN_DATE=$(get_main_review_date "$SCHEDULE_DATE")
NEW_DATE=$(date -d "${SCHEDULE_DATE} + 1 day" +%Y-%m-%d 2>/dev/null || echo "2026-04-16")
print_success "使用排班日期: $SCHEDULE_DATE, 新日期: $NEW_DATE"

# 辅助函数：创建带商分分支的测试MR
create_mr() {
  local suffix="$1"
  local url=$(generate_valid_mr_url "recr${suffix}")
  local other="{\"$COMMERCIAL_BRANCH_ID\":\"https://kirin-ci.hisi.huawei.com/#/report/report?change_id=abc123def45678901234567890123456789012345\"}"
  local data="{\"arOrDtsNumbers\":[\"AR_RECR_${suffix}\"],\"projectId\":\"$PROJECT_ID\",\"description\":\"商分重测MR-${suffix}\",\"mrUrl\":\"$url\",\"mrTypes\":[\"BUGFIX\"],\"selfTestResult\":\"自测通过\",\"plannedCommercialReviewDate\":\"${SCHEDULE_DATE}T00:00:00.000Z\",\"plannedMainReviewDate\":\"${MAIN_DATE}T00:00:00.000Z\",\"otherMrUrls\":$other}"
  local resp=$(api_request_with_status "POST" "/mr" "$TOKEN" "$data")
  extract_response_body "$resp" | jq -r '.id // empty'
}

# ========== 测试1: 无排班日期应返回 400 ==========
print_step "1" "修改 plannedCommercialReviewDate 到无排班日期应返回 400..."
MR_ID1=$(create_mr "01")
# 先把 MR 状态改为 COMMERCIAL_REVIEW_REJECTED 才能触发 recreateCommercialReviews
api_request_with_status "PUT" "/mr/$MR_ID1" "$TOKEN" "{\"reviewStatus\":\"COMMERCIAL_REVIEW_REJECTED\"}" > /dev/null 2>&1
UPDATE1=$(api_request_with_status "PUT" "/mr/$MR_ID1" "$TOKEN" "{
  \"plannedCommercialReviewDate\": \"2099-12-31T00:00:00.000Z\"
}")
HTTP1=$(extract_http_code "$UPDATE1")
if [ "$HTTP1" = "400" ]; then
  print_success "无排班日期正确返回400"
else
  print_failure "预期400，实际HTTP=$HTTP1"
fi

# ========== 测试2: 有排班日期应重新发起商分评审并回退 MR 状态 ==========
print_step "2" "商分拒绝状态下修改到有排班日期应重新发起评审..."
MR_ID2=$(create_mr "02")
# 先让 MR 进入 COMMERCIAL_PENDING 状态并创建商分评审
api_request_with_status "PUT" "/mr/$MR_ID2" "$TOKEN" "{\"reviewStatus\":\"COMMERCIAL_PENDING\"}" > /dev/null 2>&1
api_request "POST" "/reviews/commercial" "$TOKEN" "{\"mrRecordId\":\"$MR_ID2\",\"reviewerIds\":[\"testuser@example.com\"]}" > /dev/null 2>&1
COMM_REVIEWS=$(api_request "GET" "/reviews/commercial/mr/$MR_ID2" "$TOKEN")
COMM_REVIEW_ID=$(echo "$COMM_REVIEWS" | jq -r 'if type == "array" then .[0].id else .data[0].id end // empty')
if [ -n "$COMM_REVIEW_ID" ] && [ "$COMM_REVIEW_ID" != "null" ]; then
  api_request "POST" "/reviews/${COMM_REVIEW_ID}/reviewers" "$TOKEN" "{\"reviewerId\":\"testuser@example.com\"}" > /dev/null 2>&1
  api_request "PUT" "/reviews/${COMM_REVIEW_ID}/review" "$TOKEN" "{\"status\":\"COMMERCIAL_REVIEW_REJECTED\",\"content\":\"拒绝\"}" > /dev/null 2>&1
fi

# 确保新日期有排班
ensure_schedule_exists "$NEW_DATE" "$TOKEN"

UPDATE2=$(api_request_with_status "PUT" "/mr/$MR_ID2" "$TOKEN" "{
  \"plannedCommercialReviewDate\": \"${NEW_DATE}T00:00:00.000Z\"
}")
HTTP2=$(extract_http_code "$UPDATE2")
[ "$HTTP2" = "200" ] && print_success "MR日期更新成功" || print_failure "MR日期更新失败 HTTP=$HTTP2"

# 验证 MR 状态回退为 COMMERCIAL_PENDING
MR_DETAIL=$(api_request "GET" "/mr/$MR_ID2" "$TOKEN")
MR_STATUS=$(echo "$MR_DETAIL" | jq -r '.reviewStatus // empty')
if [ "$MR_STATUS" = "COMMERCIAL_PENDING" ]; then
  print_success "MR状态已回退为 COMMERCIAL_PENDING"
else
  print_failure "MR状态未回退，当前为 $MR_STATUS"
fi

# 验证新的商分评审已创建（存在 PENDING 状态的记录）
COMM_AFTER=$(api_request "GET" "/reviews/commercial/mr/$MR_ID2" "$TOKEN")
PENDING_COUNT=$(echo "$COMM_AFTER" | jq -r 'if type == "array" then [.[]? | select(.status == "COMMERCIAL_PENDING")] else [.data[]? | select(.status == "COMMERCIAL_PENDING")] end | length')
if [ "$PENDING_COUNT" -gt 0 ] 2>/dev/null; then
  print_success "新的商分评审记录已创建"
else
  print_failure "未找到新的商分评审记录"
fi

print_test_passed "商分评审重新发起测试"
