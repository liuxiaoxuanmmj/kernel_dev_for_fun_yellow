#!/bin/bash

# =============================================================================
# 测试用例: 商分评审拒绝流程（含多分支逻辑）
#
# 【修复说明】2026-04-20
# 步骤3原本依赖数据库中已有的多分支 MR，但 seed 数据或其他测试可能修改了这些 MR
# 的状态，导致"1通过1拒绝 → PARTIAL_APPROVED"的断言不稳定。
#
# 修复策略：步骤3完全自包含。自创建带恰好2个 commercial 分支的 MR，
# 完成主干评审 → 创建导出版本 → 获取2个 commercial review → 1拒绝1通过，
# 全程可控，不受外部数据影响。
#
# 覆盖点:
#   1. 单分支拒绝 → MR 状态变为 REJECTED
#   2. 多分支全部拒绝 → MR 状态变为 REJECTED
#   3. 多分支1通过1拒绝 → MR 状态变为 PARTIAL_APPROVED
# =============================================================================

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 商分评审拒绝流程（含多分支逻辑）"

# =============================================================================
# 测试准备：登录 + 获取项目/分支信息
# =============================================================================
print_step "准备" "登录获取Token..."

LOGIN_RESPONSE=$(login_and_get_token)
if ! check_login_success "$LOGIN_RESPONSE"; then
  print_failure "登录失败"
  exit 1
fi
TOKEN=$(extract_token "$LOGIN_RESPONSE")

print_success "登录成功"

# 获取项目信息（创建 MR 需要 projectId）
PROJECTS=$(api_request "GET" "/projects" "$TOKEN")
PROJECT_ID=$(echo "$PROJECTS" | jq -r '.data[0].id // empty')

# 获取至少2个 COMMERCIAL 分支（步骤3需要创建带2个 commercial 分支的 MR）
BRANCHES=$(api_request "GET" "/branches?pageSize=100" "$TOKEN")
COMM_BRANCH_IDS=($(echo "$BRANCHES" | jq -r '.data[] | select(.type=="COMMERCIAL") | .id' | head -2))
COMM_BRANCH_1="${COMM_BRANCH_IDS[0]}"
COMM_BRANCH_2="${COMM_BRANCH_IDS[1]}"

if [ -z "$PROJECT_ID" ] || [ -z "$COMM_BRANCH_1" ] || [ -z "$COMM_BRANCH_2" ]; then
  print_failure "测试准备失败: 无法获取项目ID或两个COMMERCIAL分支"
  exit 1
fi

# 使用基于测试名称的隔离日期，确保与其他测试的排班不冲突
SCHEDULE_DATE=$(get_test_isolated_date "api-commercial-review-reject")
ensure_schedule_exists "$SCHEDULE_DATE" "$TOKEN"
MAIN_DATE=$(get_main_review_date "$SCHEDULE_DATE")
print_success "测试数据准备完成: 项目=$PROJECT_ID, 分支=[$COMM_BRANCH_1,$COMM_BRANCH_2], 排班=$SCHEDULE_DATE"

# =============================================================================
# 辅助函数：创建带2个commercial分支的测试MR
# 参数: $1=suffix（用于生成唯一URL，避免冲突）
# 返回: MR ID
# =============================================================================
create_mr_with_2_commercial() {
  local suffix="$1"
  local url=$(generate_valid_mr_url "crj${suffix}")
  local comm_url1=$(generate_valid_mr_url "crjc1${suffix}")
  local comm_url2=$(generate_valid_mr_url "crjc2${suffix}")
  local data="{\"arOrDtsNumbers\":[\"AR_CRJ_${suffix}\"],\"projectId\":\"$PROJECT_ID\",\"description\":\"商分拒绝测试MR-${suffix}\",\"mrUrl\":\"$url\",\"mrTypes\":[\"BUGFIX\"],\"selfTestResult\":\"自测通过\",\"plannedCommercialReviewDate\":\"${SCHEDULE_DATE}T00:00:00.000Z\",\"plannedMainReviewDate\":\"${MAIN_DATE}T00:00:00.000Z\",\"otherMrUrls\":{\"$COMM_BRANCH_1\":\"$comm_url1\",\"$COMM_BRANCH_2\":\"$comm_url2\"}}"
  local resp=$(api_request_with_status "POST" "/mr" "$TOKEN" "$data")
  extract_response_body "$resp" | jq -r '.id // empty'
}

# =============================================================================
# 辅助函数：获取MR的主干评审ID
# 创建MR后会自动生成 HIONE_MAIN 类型的 ReviewRecord
# =============================================================================
get_main_review_id() {
  local mr_id="$1"
  local resp=$(api_request "GET" "/reviews/main-branch?mrRecordIds=${mr_id}&pageSize=1" "$TOKEN")
  echo "$resp" | jq -r '.data[0].id // empty'
}

# =============================================================================
# 辅助函数：获取MR的所有商分评审ID
# 注意：商分评审记录只有在"完成主干评审 + 创建导出版本"后才会自动生成
# =============================================================================
get_commercial_review_ids() {
  local mr_id="$1"
  local resp=$(api_request "GET" "/reviews/commercial-reviews?mrRecordIds=${mr_id}&pageSize=10" "$TOKEN")
  echo "$resp" | jq -r '.data[].id // empty'
}

# =============================================================================
# 清理函数：测试结束后删除步骤3自创建的 MR，避免污染数据库
# 步骤1/2使用 seed 数据中的现有记录，不做清理（seed 数据可复用）
# =============================================================================
CREATED_MR_ID3=""
cleanup() {
  if [ -n "$CREATED_MR_ID3" ]; then
    api_request "DELETE" "/mr/$CREATED_MR_ID3" "$TOKEN" > /dev/null 2>&1
  fi
}
trap cleanup EXIT

echo ""

# =============================================================================
# 测试步骤 1: 单分支拒绝
# 使用 seed 数据中的单分支 COMMERCIAL_PENDING 记录。
# 单分支全部拒绝后，MR 状态应变为 COMMERCIAL_REVIEW_REJECTED。
# =============================================================================
print_step "1" "单分支商分评审拒绝..."

REVIEWS_RESP=$(api_request "GET" "/reviews/commercial-reviews?status=COMMERCIAL_PENDING&pageSize=100" "$TOKEN")
REVIEW_ID1=$(echo "$REVIEWS_RESP" | jq -r '.data[0].id // empty')
MR_ID1=$(echo "$REVIEWS_RESP" | jq -r '.data[0].mrRecordId // empty')

if [ -z "$REVIEW_ID1" ]; then
  print_failure "没有可用的商分待评审记录"
  exit 1
fi

# /review 要求调用者必须是评审人，先将自己添加为评审人
api_request "POST" "/reviews/$REVIEW_ID1/reviewers" "$TOKEN" '{"reviewerId":"testuser@example.com"}' > /dev/null 2>&1

RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID1/review" "$TOKEN" \
  '{"status":"COMMERCIAL_REVIEW_REJECTED","content":"代码存在问题，需要修改后重新评审"}')
HTTP_CODE=$(extract_http_code "$RESPONSE")
BODY=$(extract_response_body "$RESPONSE")

if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤1失败: 拒绝提交失败 HTTP=$HTTP_CODE"
  echo "$BODY"
  exit 1
fi

REVIEW_STATUS=$(echo "$BODY" | jq -r '.status // empty')
if [ "$REVIEW_STATUS" != "COMMERCIAL_REVIEW_REJECTED" ]; then
  print_failure "步骤1失败: 评审状态未更新为拒绝: $REVIEW_STATUS"
  exit 1
fi
print_success "步骤1通过: 单分支拒绝成功"

# 验证 MR 状态同步变为 REJECTED
MR_DETAIL=$(api_request "GET" "/mr/$MR_ID1" "$TOKEN")
MR_STATUS=$(echo "$MR_DETAIL" | jq -r '.reviewStatus // empty')
if [ "$MR_STATUS" == "COMMERCIAL_REVIEW_REJECTED" ]; then
  print_success "步骤1验证: 单分支拒绝后MR状态变为COMMERCIAL_REVIEW_REJECTED"
else
  print_failure "步骤1验证失败: MR状态为 $MR_STATUS"
  exit 1
fi

# 验证拒绝后不重置规划商评日期（commit 619cb480 移除了该行为）
PLANNED_COMM_DATE=$(echo "$MR_DETAIL" | jq -r '.plannedCommercialReviewDate // empty')
if echo "$PLANNED_COMM_DATE" | grep -q "1970-01-01"; then
  print_failure "步骤1验证失败: 拒绝后不应重置规划商评日期为1970-01-01"
  exit 1
else
  print_success "步骤1验证: 拒绝后规划商评日期保持原值（未重置为1970-01-01）"
fi

echo ""

# =============================================================================
# 测试步骤 2: 多分支全部拒绝
# 从 seed 数据中找一个有多分支的 MR，逐个拒绝所有 commercial 分支。
# 全部拒绝后，MR 状态应变为 COMMERCIAL_REVIEW_REJECTED。
# =============================================================================
print_step "2" "多分支全部拒绝..."

# 在 PENDING 结果中出现多次的 MR 即为多分支 MR
MR_IDS=$(echo "$REVIEWS_RESP" | jq -r '.data[].mrRecordId' | sort | uniq -c | awk '$1 > 1 {print $2}')
MR_ID2=$(echo "$MR_IDS" | head -1)

if [ -n "$MR_ID2" ]; then
  # 获取该 MR 的所有商分评审记录
  COMM_REVIEWS=$(api_request "GET" "/reviews/commercial-reviews?mrRecordIds=$MR_ID2&pageSize=10" "$TOKEN")
  COMM_REVIEW_IDS=$(echo "$COMM_REVIEWS" | jq -r '.data[].id // empty')

  for RID in $COMM_REVIEW_IDS; do
    api_request "POST" "/reviews/${RID}/reviewers" "$TOKEN" '{"reviewerId":"testuser@example.com"}' > /dev/null 2>&1
    api_request_with_status "PUT" "/reviews/$RID/review" "$TOKEN" '{"status":"COMMERCIAL_REVIEW_REJECTED","content":"拒绝"}' > /dev/null 2>&1
  done

  MR_DETAIL=$(api_request "GET" "/mr/$MR_ID2" "$TOKEN")
  FINAL_STATUS=$(echo "$MR_DETAIL" | jq -r '.reviewStatus // empty')
  if [ "$FINAL_STATUS" == "COMMERCIAL_REVIEW_REJECTED" ]; then
    print_success "步骤2通过: 全部拒绝后MR状态变为COMMERCIAL_REVIEW_REJECTED"
  else
    print_failure "步骤2失败: 全部拒绝后MR状态为 $FINAL_STATUS"
    exit 1
  fi
else
  print_info "步骤2: 没有找到多分支MR，跳过"
fi

echo ""

# =============================================================================
# 测试步骤 3: 多分支1通过1拒绝 → PARTIAL_APPROVED
# 【核心】这是本测试的关键断言点，必须精确控制分支数量（恰好2个）。
# 若依赖 seed 数据，可能遇到3+分支或已有部分分支被评审的情况，导致状态不可预测。
# 因此采用完全自包含：自创建 MR → 完成主干评审 → 创建导出版本 → 1拒绝1通过。
# =============================================================================
print_step "3" "构造1通过1拒绝场景，验证MR状态..."

# 1) 创建带恰好2个commercial分支的MR，全程可控
CREATED_MR_ID3=$(create_mr_with_2_commercial "03")
if [ -z "$CREATED_MR_ID3" ]; then
  print_failure "步骤3失败: 创建MR失败"
  exit 1
fi

# 2) 完成主干评审（MOUSE_REVIEW_APPROVED），这是创建导出版本的前置条件
MAIN_REVIEW_ID3=$(get_main_review_id "$CREATED_MR_ID3")
if [ -z "$MAIN_REVIEW_ID3" ]; then
  print_failure "步骤3失败: 未找到主干评审记录"
  exit 1
fi

api_request "POST" "/reviews/$MAIN_REVIEW_ID3/reviewers" "$TOKEN" '{"reviewerId":"testuser@example.com"}' > /dev/null 2>&1
RESPONSE=$(api_request_with_status "PUT" "/reviews/$MAIN_REVIEW_ID3/review" "$TOKEN" '{"status":"MOUSE_REVIEW_APPROVED","content":"通过"}')
HTTP_CODE=$(extract_http_code "$RESPONSE")
if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤3失败: 主干评审提交失败 HTTP=$HTTP_CODE"
  extract_response_body "$RESPONSE"
  exit 1
fi

# 3) 创建版本准出，触发商分评审记录自动创建
#    ExportVersionService.handleMainExport 会为 MOUSE_REVIEW_APPROVED 的 MR 创建 commercial reviews
MR3_URL=$(api_request "GET" "/mr/$CREATED_MR_ID3" "$TOKEN" | jq -r '.mrUrl // empty')
EXPORT_RESP=$(api_request_with_status "POST" "/export-versions" "$TOKEN" \
  "{\"branchType\":\"HIONE_MAIN\",\"exportStatus\":\"ALL_ALLOWED\",\"versionLink\":\"https://example.com/version/crj03\",\"remark\":\"https://example.com/test/crj03\",\"allowedMrUrls\":[\"$MR3_URL\"]}")
EXPORT_HTTP=$(extract_http_code "$EXPORT_RESP")
if [ "$EXPORT_HTTP" != "200" ] && [ "$EXPORT_HTTP" != "201" ]; then
  print_failure "步骤3失败: 创建版本准出失败 HTTP=$EXPORT_HTTP"
  extract_response_body "$EXPORT_RESP"
  exit 1
fi

# 4) 获取2个商分评审ID，确认数量正确
COMM_REVIEW_IDS3=($(get_commercial_review_ids "$CREATED_MR_ID3"))
if [ ${#COMM_REVIEW_IDS3[@]} -ne 2 ]; then
  print_failure "步骤3失败: 商分评审记录数量不对，期望2个，实际${#COMM_REVIEW_IDS3[@]}个"
  exit 1
fi
R_ID_1="${COMM_REVIEW_IDS3[0]}"
R_ID_2="${COMM_REVIEW_IDS3[1]}"

# 5) 确保testuser是评审人（/review 要求调用者是评审人）
api_request "POST" "/reviews/$R_ID_1/reviewers" "$TOKEN" '{"reviewerId":"testuser@example.com"}' > /dev/null 2>&1
api_request "POST" "/reviews/$R_ID_2/reviewers" "$TOKEN" '{"reviewerId":"testuser@example.com"}' > /dev/null 2>&1

# 6) 第一个分支拒绝
RESPONSE=$(api_request_with_status "PUT" "/reviews/$R_ID_1/review" "$TOKEN" '{"status":"COMMERCIAL_REVIEW_REJECTED","content":"拒绝"}')
HTTP_CODE=$(extract_http_code "$RESPONSE")
if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤3失败: 第一个分支拒绝失败 HTTP=$HTTP_CODE"
  extract_response_body "$RESPONSE"
  exit 1
fi

# 7) 第二个分支通过
RESPONSE=$(api_request_with_status "PUT" "/reviews/$R_ID_2/review" "$TOKEN" '{"status":"COMMERCIAL_REVIEW_APPROVED","content":"通过"}')
HTTP_CODE=$(extract_http_code "$RESPONSE")
if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤3失败: 第二个分支通过失败 HTTP=$HTTP_CODE"
  extract_response_body "$RESPONSE"
  exit 1
fi

# 8) 验证MR状态：既有通过又有拒绝 → PARTIAL_APPROVED
MR_DETAIL=$(api_request "GET" "/mr/$CREATED_MR_ID3" "$TOKEN")
FINAL_STATUS=$(echo "$MR_DETAIL" | jq -r '.reviewStatus // empty')
if [ "$FINAL_STATUS" == "COMMERCIAL_REVIEW_PARTIAL_APPROVED" ]; then
  print_success "步骤3通过: 1通过1拒绝后MR状态变为COMMERCIAL_REVIEW_PARTIAL_APPROVED"
else
  print_failure "步骤3失败: 1通过1拒绝后MR状态为 $FINAL_STATUS"
  exit 1
fi

echo ""

print_test_passed "商分评审拒绝流程测试"
