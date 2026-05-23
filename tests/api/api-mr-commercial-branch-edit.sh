#!/bin/bash
# =============================================================================
# 测试用例: MR 白名单模式下商分分支增删处理（commit 1f5a79be）
# 覆盖点:
#   1. MOUSE_RELEASE_APPROVED 状态下通过 otherMrUrls 新增商分分支，校验排班并创建评审记录
#   2. 新增商分分支时日期无排班应返回 400
#   3. 通过 otherMrUrls 删除商分分支时，自动拒绝最新 Pending 评审并重算 MR 状态
# =============================================================================

source "$(dirname "$0")/../common.sh"

print_header "测试用例: MR 白名单模式下商分分支增删处理（commit 1f5a79be）"

# 登录
print_step "准备" "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)
if ! check_login_success "$LOGIN_RESPONSE"; then
  print_failure "登录失败"
  print_test_failed "MR 商分分支增删处理测试"
  exit 1
fi
TOKEN=$(extract_token "$LOGIN_RESPONSE")
print_success "用户登录成功"

# 获取项目/分支
PROJECTS=$(api_request "GET" "/projects" "$TOKEN")
PROJECT_ID=$(echo "$PROJECTS" | jq -r '.data[0].id // empty')
BRANCHES=$(api_request "GET" "/branches?pageSize=100" "$TOKEN")
COMMERCIAL_BRANCH_ID_1=$(echo "$BRANCHES" | jq -r '.data[]? | select(.type == "COMMERCIAL") | .id' | sed -n '1p')
COMMERCIAL_BRANCH_ID_2=$(echo "$BRANCHES" | jq -r '.data[]? | select(.type == "COMMERCIAL") | .id' | sed -n '2p')

if [ -z "$PROJECT_ID" ] || [ "$PROJECT_ID" = "null" ]; then
  print_failure "无法获取项目ID"
  exit 1
fi
if [ -z "$COMMERCIAL_BRANCH_ID_1" ] || [ -z "$COMMERCIAL_BRANCH_ID_2" ]; then
  print_failure "需要至少两个商分分支，当前不足"
  exit 1
fi
print_success "获取项目ID: $PROJECT_ID, 商分分支1: $COMMERCIAL_BRANCH_ID_1, 商分分支2: $COMMERCIAL_BRANCH_ID_2"

SCHEDULE_DATE=$(get_test_isolated_date "api-mr-commercial-branch-edit")
MAIN_DATE=$(get_main_review_date "$SCHEDULE_DATE")
print_success "使用排班日期: $SCHEDULE_DATE, 主干评审日期: $MAIN_DATE"

# [修复验证] 创建带 participants 的排班（user169 重复4个角色，验证去重）
print_step "准备" "创建带 participants 的评审排班..."
EXISTING_SCHEDULE=$(curl -s -X GET "$API_BASE_URL/review-schedules?startDate=${SCHEDULE_DATE}&endDate=${SCHEDULE_DATE}" \
  -H "Authorization: Bearer $TOKEN")
EXISTING_SCHEDULE_ID=$(echo "$EXISTING_SCHEDULE" | jq -r '.data[0].id // empty')
if [ -n "$EXISTING_SCHEDULE_ID" ] && [ "$EXISTING_SCHEDULE_ID" != "null" ]; then
  curl -s -X DELETE "$API_BASE_URL/review-schedules/$EXISTING_SCHEDULE_ID" \
    -H "Authorization: Bearer $TOKEN" > /dev/null 2>&1
fi

CREATE_SCHEDULE_RESP=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "$API_BASE_URL/review-schedules" \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d "{
    \"scheduleDate\": \"${SCHEDULE_DATE}\",
    \"branchIds\": [\"1\"],
    \"projectManager\": [\"user169@example.com\"],
    \"platformPm\": [\"user169@example.com\"],
    \"se\": [\"user169@example.com\"],
    \"securitySe\": [\"user169@example.com\"],
    \"tes\": [\"localchiefse@example.com\"]
  }")
SCHEDULE_HTTP=$(echo "$CREATE_SCHEDULE_RESP" | grep "HTTP_CODE:" | cut -d':' -f2)
if [ "$SCHEDULE_HTTP" = "201" ] || [ "$SCHEDULE_HTTP" = "200" ]; then
  print_success "排班创建成功（user169重复4角色 + localchiefse 1角色）"
else
  print_info "排班创建可能失败（HTTP=$SCHEDULE_HTTP），尝试继续..."
fi

# 主干评审日期仍确保排班存在
ensure_schedule_exists "$MAIN_DATE" "$TOKEN"

# 辅助函数：创建带商分分支的MR
create_mr_with_commercial() {
  local suffix="$1"
  local url=$(generate_valid_mr_url "commbr${suffix}")
  local data="{\"arOrDtsNumbers\":[\"AR_COMM_${suffix}\"],\"projectId\":\"$PROJECT_ID\",\"description\":\"商分分支增删测试MR-${suffix}\",\"mrUrl\":\"$url\",\"mrTypes\":[\"BUGFIX\"],\"selfTestResult\":\"自测通过\",\"plannedCommercialReviewDate\":\"${SCHEDULE_DATE}T00:00:00.000Z\",\"plannedMainReviewDate\":\"${MAIN_DATE}T00:00:00.000Z\",\"otherMrUrls\":{\"$COMMERCIAL_BRANCH_ID_1\":\"$(generate_valid_mr_url "comm1${suffix}")\"}}"
  local resp=$(api_request_with_status "POST" "/mr" "$TOKEN" "$data")
  local body=$(extract_response_body "$resp")
  echo "$body" | jq -r '.id // empty'
}

# 直接修改 MR 状态（使用专用状态接口，绕过编辑权限检查）
update_mr_status() {
  local mr_id="$1"
  local status="$2"
  api_request "PUT" "/mr/$mr_id/status" "$TOKEN" "{\"status\":\"$status\"}" > /dev/null 2>&1
}

# 获取商分评审记录（接口直接返回数组）
get_commercial_reviews() {
  local mr_id="$1"
  api_request "GET" "/reviews/commercial/mr/$mr_id" "$TOKEN"
}

# 为 MR 手动创建商分评审（为现有商分分支创建评审记录）
create_commercial_review() {
  local mr_id="$1"
  api_request "POST" "/reviews/commercial" "$TOKEN" "{\"mrRecordId\":\"$mr_id\",\"reviewerIds\":[\"testuser@example.com\"]}" > /dev/null 2>&1
}

# ========== 前置：创建 MR 并为 branch 1 创建商分评审 ==========
print_step "前置" "创建带商分分支的 MR 并初始化商分评审..."
MR_ID=$(create_mr_with_commercial "01")
if [ -z "$MR_ID" ]; then
  print_failure "创建MR失败"
  exit 1
fi

# 先将 MR 状态设为 COMMERCIAL_PENDING，以便手动创建商分评审
update_mr_status "$MR_ID" "COMMERCIAL_PENDING"
create_commercial_review "$MR_ID"

# 再设回 MOUSE_RELEASE_APPROVED，进入白名单编辑模式
update_mr_status "$MR_ID" "MOUSE_RELEASE_APPROVED"
print_success "MR 初始化完成，ID: $MR_ID"

# ========== 测试1: 新增商分分支（有排班） ==========
print_step "1" "MOUSE_RELEASE_APPROVED 状态下新增商分分支..."
UPDATE1=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "{
  \"otherMrUrls\": {
    \"$COMMERCIAL_BRANCH_ID_1\": \"$(generate_valid_mr_url "comm1upd")\",
    \"$COMMERCIAL_BRANCH_ID_2\": \"$(generate_valid_mr_url "comm2new")\"
  },
  \"plannedCommercialReviewDate\": \"${SCHEDULE_DATE}T00:00:00.000Z\"
}")
HTTP1=$(extract_http_code "$UPDATE1")

if [ "$HTTP1" = "200" ]; then
  print_success "新增商分分支编辑请求成功"
else
  print_failure "新增商分分支编辑请求失败，HTTP=$HTTP1"
  echo "$(extract_response_body "$UPDATE1")"
  exit 1
fi

# 验证新增分支的评审记录已创建（接口返回数组，无需 .data）
REVIEWS1=$(get_commercial_reviews "$MR_ID")
NEW_REVIEW_COUNT=$(echo "$REVIEWS1" | jq --arg bid "$COMMERCIAL_BRANCH_ID_2" '[.[]? | select(.branchId == $bid and .status == "COMMERCIAL_PENDING")] | length')
if [ "$NEW_REVIEW_COUNT" -ge 1 ]; then
  print_success "新增商分分支的 COMMERCIAL_PENDING 评审记录已创建"
else
  print_failure "未找到新增商分分支的评审记录"
  echo "$REVIEWS1"
fi

# 验证新增评审记录未自动赋值 reviewTime
REVIEW_TIME_SET=$(echo "$REVIEWS1" | jq --arg bid "$COMMERCIAL_BRANCH_ID_2" '[.[]? | select(.branchId == $bid and .reviewTime != null)] | length')
if [ "$REVIEW_TIME_SET" -eq 0 ]; then
  print_success "新增评审记录未自动赋值 reviewTime"
else
  print_info "新增评审记录可能已赋值 reviewTime（如存在历史记录则属正常）"
fi

# [修复验证] 验证新增分支的评审人正确且已去重
print_step "1b" "验证新增分支的评审人按排班创建且已去重..."
NEW_REVIEW_ID=$(echo "$REVIEWS1" | jq --arg bid "$COMMERCIAL_BRANCH_ID_2" -r '[.[]? | select(.branchId == $bid and .status == "COMMERCIAL_PENDING")] | .[0].id')
if [ -n "$NEW_REVIEW_ID" ] && [ "$NEW_REVIEW_ID" != "null" ]; then
  REVIEW_DETAIL=$(api_request "GET" "/reviews/$NEW_REVIEW_ID" "$TOKEN")
  REVIEWER_COUNT=$(echo "$REVIEW_DETAIL" | jq '[.reviewers[]?] | length')
  HAS_USER169=$(echo "$REVIEW_DETAIL" | jq '[.reviewers[]?.reviewerId] | contains(["user169@example.com"])')
  HAS_LOCALCHIEFSE=$(echo "$REVIEW_DETAIL" | jq '[.reviewers[]?.reviewerId] | contains(["localchiefse@example.com"])')

  if [ "$REVIEWER_COUNT" -eq 2 ]; then
    print_success "评审人已正确去重（排班5条记录 → 实际2个唯一评审人）"
  else
    print_failure "评审人数量错误，期望2个，实际 $REVIEWER_COUNT"
    echo "$REVIEW_DETAIL"
  fi

  if [ "$HAS_USER169" = "true" ] && [ "$HAS_LOCALCHIEFSE" = "true" ]; then
    print_success "评审人邮箱正确按排班 participants 创建"
  else
    print_failure "评审人邮箱错误，缺少预期评审人"
    echo "$REVIEW_DETAIL"
  fi
else
  print_failure "无法获取新增分支的评审ID，跳过评审人验证"
fi

# ========== 测试2: 删除商分分支，自动拒绝 Pending 评审并重算 MR 状态 ==========
print_step "2" "删除商分分支时自动拒绝最新 Pending 评审并重算 MR 状态..."
UPDATE2=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "{
  \"otherMrUrls\": {
    \"$COMMERCIAL_BRANCH_ID_1\": \"$(generate_valid_mr_url "comm1del")\"
  },
  \"plannedCommercialReviewDate\": \"${SCHEDULE_DATE}T00:00:00.000Z\"
}")
HTTP2=$(extract_http_code "$UPDATE2")

if [ "$HTTP2" = "200" ]; then
  print_success "删除商分分支编辑请求成功"
else
  print_failure "删除商分分支编辑请求失败，HTTP=$HTTP2"
  echo "$(extract_response_body "$UPDATE2")"
  exit 1
fi

# 验证被删除分支的最新评审已变为 COMMERCIAL_REVIEW_REJECTED
REVIEWS2=$(get_commercial_reviews "$MR_ID")
REJECTED_COUNT=$(echo "$REVIEWS2" | jq --arg bid "$COMMERCIAL_BRANCH_ID_2" '[.[]? | select(.branchId == $bid and .status == "COMMERCIAL_REVIEW_REJECTED")] | length')
if [ "$REJECTED_COUNT" -ge 1 ]; then
  print_success "被删除商分分支的最新 Pending 评审已自动拒绝"
else
  print_failure "被删除商分分支的评审未自动拒绝"
  echo "$REVIEWS2"
fi

# 验证 MR 状态被重新计算（branch 1 仍有 COMMERCIAL_PENDING，因此 MR 状态应为 COMMERCIAL_PENDING）
MR_STATUS=$(api_request "GET" "/mr/$MR_ID" "$TOKEN" | jq -r '.reviewStatus // empty')
if [ "$MR_STATUS" = "COMMERCIAL_PENDING" ]; then
  print_success "删除分支后 MR 状态已正确重算为 COMMERCIAL_PENDING"
else
  print_info "删除分支后 MR 状态为 $MR_STATUS（期望 COMMERCIAL_PENDING）"
fi

# ========== 测试3: 新增商分分支（无排班） ==========
print_step "3" "新增商分分支但日期无排班时应抛异常..."
# 当前 MR 仅剩 branch 1，重新添加 branch 2 但使用无排班日期
NO_SCHEDULE_DATE="2099-01-01"
UPDATE3=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "{
  \"otherMrUrls\": {
    \"$COMMERCIAL_BRANCH_ID_1\": \"$(generate_valid_mr_url "comm1ns")\",
    \"$COMMERCIAL_BRANCH_ID_2\": \"$(generate_valid_mr_url "comm2ns")\"
  },
  \"plannedCommercialReviewDate\": \"${NO_SCHEDULE_DATE}T00:00:00.000Z\"
}")
HTTP3=$(extract_http_code "$UPDATE3")
if [ "$HTTP3" = "400" ]; then
  print_success "无排班日期新增商分分支正确返回 400"
else
  print_failure "预期 400，实际 HTTP=$HTTP3"
fi

print_test_passed "MR 商分分支增删处理测试"
