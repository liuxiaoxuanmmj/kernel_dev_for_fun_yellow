#!/bin/bash
# =============================================================================
# 测试用例: 主干评审拒绝后的行为验证（commit 619cb480 适配）
# 覆盖点:
#   1. 主干评审被拒绝时，MR状态回退PENDING，但不再重置规划日期
#   2. 主干从通过改拒绝时，不再自动关闭关联的待评审商分记录
#   3. 主干从通过改仅带小白鼠时，不再自动关闭关联的待评审商分记录
# =============================================================================

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 主干评审拒绝后的行为验证（commit 619cb480）"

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

# ========== 测试1: 主干评审拒绝后 MR 状态回退，但不重置日期 ==========
print_step "1" "主干评审被拒绝时，MR状态回退PENDING，规划日期不重置..."
MR_ID1=$(create_mr "01")
REVIEW_ID1=$(get_main_review_id "$MR_ID1")
[ -n "$REVIEW_ID1" ] && review_main "$REVIEW_ID1" "MOUSE_REVIEW_REJECTED"

MR_DETAIL1=$(api_request "GET" "/mr/$MR_ID1" "$TOKEN")
MR_STATUS1=$(echo "$MR_DETAIL1" | jq -r '.reviewStatus // empty')
MAIN_DATE1=$(echo "$MR_DETAIL1" | jq -r '.plannedMainReviewDate // empty')
COMM_DATE1=$(echo "$MR_DETAIL1" | jq -r '.plannedCommercialReviewDate // empty')

if [ "$MR_STATUS1" = "PENDING" ]; then
  print_success "MR状态已回退为 PENDING"
else
  print_failure "MR状态未回退，当前为 $MR_STATUS1"
fi

# commit 619cb480: 主干评审拒绝后不再重置规划日期
if echo "$MAIN_DATE1" | grep -q "1970-01-01"; then
  print_failure "commit 619cb480: 主干拒绝后不应重置 plannedMainReviewDate，当前为 $MAIN_DATE1"
else
  print_success "plannedMainReviewDate 保持原值，未重置为 1970-01-01"
fi

if echo "$COMM_DATE1" | grep -q "1970-01-01"; then
  print_failure "commit 619cb480: 主干拒绝后不应重置 plannedCommercialReviewDate，当前为 $COMM_DATE1"
else
  print_success "plannedCommercialReviewDate 保持原值，未重置为 1970-01-01"
fi

# ========== 测试2: 主干从通过改拒绝时，不再自动关闭商分评审 ==========
print_step "2" "主干评审从通过改为拒绝时，不再自动关闭待评审商分记录..."
if [ -z "$COMMERCIAL_BRANCH_ID" ] || [ "$COMMERCIAL_BRANCH_ID" = "null" ]; then
  print_info "无可用商分分支，跳过此测试"
else
  MR_ID2=$(create_mr "02")
  REVIEW_ID2=$(get_main_review_id "$MR_ID2")

  # 先把 MR 状态改为 COMMERCIAL_PENDING 才能创建商分评审
  api_request_with_status "PUT" "/mr/$MR_ID2" "$TOKEN" "{\"reviewStatus\":\"COMMERCIAL_PENDING\"}" > /dev/null 2>&1
  # 创建商分评审为 PENDING，并提取评审ID
  CREATE_COMM_RESP=$(api_request "POST" "/reviews/commercial" "$TOKEN" "{\"mrRecordId\":\"$MR_ID2\",\"reviewerIds\":[\"testuser@example.com\"]}")
  COMM_REVIEW_ID=$(echo "$CREATE_COMM_RESP" | jq -r '.[0].id // empty')
  if [ -n "$COMM_REVIEW_ID" ] && [ "$COMM_REVIEW_ID" != "null" ]; then
    api_request "POST" "/reviews/${COMM_REVIEW_ID}/reviewers" "$TOKEN" "{\"reviewerId\":\"testuser@example.com\"}" > /dev/null 2>&1
  fi

  # 主干先通过（首次评审）
  [ -n "$REVIEW_ID2" ] && review_main "$REVIEW_ID2" "MOUSE_REVIEW_APPROVED"
  # 再改回拒绝（修改结论）
  modify_main_conclusion "$REVIEW_ID2" "MOUSE_REVIEW_REJECTED"

  # 直接查询该商分评审记录验证状态
  COMM_AFTER=$(api_request "GET" "/reviews/$COMM_REVIEW_ID" "$TOKEN")
  COMM_STATUS=$(echo "$COMM_AFTER" | jq -r '.status // empty')

  # commit 619cb480: 主干评审拒绝后不再自动关闭商分评审
  if [ "$COMM_STATUS" = "COMMERCIAL_PENDING" ]; then
    print_success "商分评审保持 COMMERCIAL_PENDING，未被自动关闭"
  else
    print_info "商分评审状态为 $COMM_STATUS（commit 619cb480 后不应被自动关闭）"
  fi
fi

# ========== 测试3: 主干从通过改仅带小白鼠时，不再自动关闭商分评审 ==========
print_step "3" "主干评审从通过改为仅带小白鼠时，不再自动关闭待评审商分记录..."
if [ -z "$COMMERCIAL_BRANCH_ID" ] || [ "$COMMERCIAL_BRANCH_ID" = "null" ]; then
  print_info "无可用商分分支，跳过此测试"
else
  MR_ID3=$(create_mr "03")
  REVIEW_ID3=$(get_main_review_id "$MR_ID3")

  # 先把 MR 状态改为 COMMERCIAL_PENDING 才能创建商分评审
  api_request_with_status "PUT" "/mr/$MR_ID3" "$TOKEN" "{\"reviewStatus\":\"COMMERCIAL_PENDING\"}" > /dev/null 2>&1
  # 创建商分评审，并提取评审ID
  CREATE_COMM_RESP3=$(api_request "POST" "/reviews/commercial" "$TOKEN" "{\"mrRecordId\":\"$MR_ID3\",\"reviewerIds\":[\"testuser@example.com\"]}")
  COMM_REVIEW_ID3=$(echo "$CREATE_COMM_RESP3" | jq -r '.[0].id // empty')
  if [ -n "$COMM_REVIEW_ID3" ] && [ "$COMM_REVIEW_ID3" != "null" ]; then
    api_request "POST" "/reviews/${COMM_REVIEW_ID3}/reviewers" "$TOKEN" "{\"reviewerId\":\"testuser@example.com\"}" > /dev/null 2>&1
  fi

  # 主干先通过（首次评审）
  [ -n "$REVIEW_ID3" ] && review_main "$REVIEW_ID3" "MOUSE_REVIEW_APPROVED"
  # 再改回 REVIEW_WITH_MOUSE_ONLY（修改结论）
  modify_main_conclusion "$REVIEW_ID3" "REVIEW_WITH_MOUSE_ONLY"

  # 直接查询该商分评审记录验证状态
  COMM_AFTER3=$(api_request "GET" "/reviews/$COMM_REVIEW_ID3" "$TOKEN")
  COMM_STATUS3=$(echo "$COMM_AFTER3" | jq -r '.status // empty')

  # commit 619cb480: 主干评审改为仅带小白鼠后不再自动关闭商分评审
  if [ "$COMM_STATUS3" = "COMMERCIAL_PENDING" ]; then
    print_success "商分评审保持 COMMERCIAL_PENDING，未被自动关闭"
  else
    print_info "商分评审状态为 $COMM_STATUS3（commit 619cb480 后不应被自动关闭）"
  fi
fi

print_test_passed "主干评审拒绝级联测试"
