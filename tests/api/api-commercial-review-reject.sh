#!/bin/bash

# =============================================================================
# 测试用例: 商分评审拒绝流程（含多分支逻辑）
#
# 【修复说明】2026-04-29
# 步骤1/2原本依赖 seed 数据中的已有记录，但 seed 数据存在"重新评审"场景，
# 历史记录的 createdAt 可能晚于当前 PENDING 记录，导致 validateIsLatestReview
# 拦截 /review 操作，断言不稳定。
#
# 修复策略：步骤1/2/3全部改为完全自包含。
#   - 步骤1：自创建带1个 commercial 分支的 MR → 单分支拒绝 → 验证 REJECTED
#   - 步骤2：自创建带3个 commercial 分支的 MR → 全部拒绝 → 验证 REJECTED
#   - 步骤3：自创建带2个 commercial 分支的 MR → 1拒绝1通过 → 验证 PARTIAL_APPROVED
# 全程可控，不受外部数据影响。
#
# 覆盖点:
#   1. 单分支拒绝 → MR 状态变为 REJECTED
#   2. 多分支全部拒绝 → MR 状态变为 REJECTED
#   3. 多分支1通过1拒绝 → MR 状态变为 PARTIAL_APPROVED
# =============================================================================

source "$(dirname "$0")/../common.sh"

get_commercial_review_ids_with_retry() {
  local mr_id="$1"
  local expected_count="$2"
  local max_retries=10
  local retry_delay=1
  for i in $(seq 1 $max_retries); do
    local ids=($(get_commercial_review_ids "$mr_id"))
    if [ ${#ids[@]} -ge "$expected_count" ]; then
      echo "${ids[@]}"
      return 0
    fi
    sleep $retry_delay
  done
  get_commercial_review_ids "$mr_id"
}

retry_until_success() {
  local max_retries=8
  local retry_delay=3
  local result=""
  for i in $(seq 1 $max_retries); do
    result=$(api_request_with_status "$@")
    local http_code=$(extract_http_code "$result")
    if [ "$http_code" = "200" ] || [ "$http_code" = "201" ]; then
      echo "$result"
      return 0
    fi
    if [ "$http_code" = "000" ] || [ -z "$http_code" ] || [ "$http_code" = "500" ] || [ "$http_code" = "502" ] || [ "$http_code" = "503" ]; then
      sleep $retry_delay
      continue
    fi
    echo "$result"
    return 1
  done
  echo "$result"
  return 1
}

print_header "测试用例: 商分评审拒绝流程（含多分支逻辑）"

# =============================================================================
# 测试准备：登录 + 获取项目/分支信息
# =============================================================================
print_step "准备" "登录获取Token..."

TOKEN=$(ensure_user_and_login "testuser@example.com" "test123456" "testuser" "ADMINISTRATOR")
if [ -z "$TOKEN" ]; then
  print_failure "登录失败"
  exit 1
fi

print_success "登录成功"

# 获取项目信息（创建 MR 需要 projectId）
PROJECTS=$(api_request "GET" "/projects" "$TOKEN")
PROJECT_ID=$(echo "$PROJECTS" | jq -r '.data[0].id // empty')

if [ -z "$PROJECT_ID" ] || [ "$PROJECT_ID" = "null" ]; then
  PROJECT_ID=$(ensure_test_project "$TOKEN")
fi
ensure_test_branches "$TOKEN"
ensure_test_group "$TOKEN"

BRANCHES=$(api_request "GET" "/branches?pageSize=100" "$TOKEN")
COMM_BRANCH_IDS=($(echo "$BRANCHES" | jq -r '.data[] | select(.type=="COMMERCIAL") | .id' | head -3))
COMM_BRANCH_1="${COMM_BRANCH_IDS[0]}"
COMM_BRANCH_2="${COMM_BRANCH_IDS[1]}"
COMM_BRANCH_3="${COMM_BRANCH_IDS[2]}"

if [ -z "$COMM_BRANCH_1" ]; then
  comm_ids=$(get_branch_ids_by_type "$TOKEN" "COMMERCIAL")
  COMM_BRANCH_1=$(echo "$comm_ids" | cut -d',' -f1)
  COMM_BRANCH_2=$(echo "$comm_ids" | cut -d',' -f2)
  COMM_BRANCH_3=$(echo "$comm_ids" | cut -d',' -f3)
fi

# 使用基于测试名称的隔离日期，确保与其他测试的排班不冲突
SCHEDULE_DATE=$(get_test_isolated_date "api-commercial-review-reject")
ensure_schedule_exists "$SCHEDULE_DATE" "$TOKEN"
MAIN_DATE=$(get_main_review_date "$SCHEDULE_DATE")
print_success "测试数据准备完成: 项目=$PROJECT_ID, 分支=[$COMM_BRANCH_1,$COMM_BRANCH_2,$COMM_BRANCH_3], 排班=$SCHEDULE_DATE"

# =============================================================================
# 辅助函数：创建带1个commercial分支的测试MR
# 参数: $1=suffix（用于生成唯一URL，避免冲突）
# 返回: MR ID
# =============================================================================
create_mr_with_1_commercial() {
  local suffix="$1"
  local url=$(generate_valid_mr_url "crj1${suffix}")
  local comm_url=$(generate_valid_mr_url "crjc1${suffix}")
  local data="{\"arOrDtsNumbers\":[\"AR_CRJ1_${suffix}\"],\"projectId\":\"$PROJECT_ID\",\"description\":\"商分拒绝测试MR-单分支-${suffix}\",\"mrUrl\":\"$url\",\"mrTypes\":[\"BUGFIX\"],\"selfTestResult\":\"自测通过\",\"plannedCommercialReviewDate\":\"${SCHEDULE_DATE}T00:00:00.000Z\",\"plannedMainReviewDate\":\"${MAIN_DATE}T00:00:00.000Z\",\"otherMrUrls\":{\"$COMM_BRANCH_1\":\"$comm_url\"}}"
  local resp=$(api_request_with_status "POST" "/mr" "$TOKEN" "$data")
  extract_response_body "$resp" | jq -r '.id // empty'
}

# =============================================================================
# 辅助函数：创建带2个commercial分支的测试MR
# 参数: $1=suffix（用于生成唯一URL，避免冲突）
# 返回: MR ID
# =============================================================================
create_mr_with_2_commercial() {
  local suffix="$1"
  local url=$(generate_valid_mr_url "crj2${suffix}")
  local comm_url1=$(generate_valid_mr_url "crjc21${suffix}")
  local comm_url2=$(generate_valid_mr_url "crjc22${suffix}")
  local data="{\"arOrDtsNumbers\":[\"AR_CRJ2_${suffix}\"],\"projectId\":\"$PROJECT_ID\",\"description\":\"商分拒绝测试MR-2分支-${suffix}\",\"mrUrl\":\"$url\",\"mrTypes\":[\"BUGFIX\"],\"selfTestResult\":\"自测通过\",\"plannedCommercialReviewDate\":\"${SCHEDULE_DATE}T00:00:00.000Z\",\"plannedMainReviewDate\":\"${MAIN_DATE}T00:00:00.000Z\",\"otherMrUrls\":{\"$COMM_BRANCH_1\":\"$comm_url1\",\"$COMM_BRANCH_2\":\"$comm_url2\"}}"
  local resp=$(api_request_with_status "POST" "/mr" "$TOKEN" "$data")
  extract_response_body "$resp" | jq -r '.id // empty'
}

# =============================================================================
# 辅助函数：创建带3个commercial分支的测试MR
# 参数: $1=suffix（用于生成唯一URL，避免冲突）
# 返回: MR ID
# =============================================================================
create_mr_with_3_commercial() {
  local suffix="$1"
  local url=$(generate_valid_mr_url "crj3${suffix}")
  local comm_url1=$(generate_valid_mr_url "crjc31${suffix}")
  local comm_url2=$(generate_valid_mr_url "crjc32${suffix}")
  local comm_url3=$(generate_valid_mr_url "crjc33${suffix}")
  local data="{\"arOrDtsNumbers\":[\"AR_CRJ3_${suffix}\"],\"projectId\":\"$PROJECT_ID\",\"description\":\"商分拒绝测试MR-3分支-${suffix}\",\"mrUrl\":\"$url\",\"mrTypes\":[\"BUGFIX\"],\"selfTestResult\":\"自测通过\",\"plannedCommercialReviewDate\":\"${SCHEDULE_DATE}T00:00:00.000Z\",\"plannedMainReviewDate\":\"${MAIN_DATE}T00:00:00.000Z\",\"otherMrUrls\":{\"$COMM_BRANCH_1\":\"$comm_url1\",\"$COMM_BRANCH_2\":\"$comm_url2\",\"$COMM_BRANCH_3\":\"$comm_url3\"}}"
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
# 辅助函数：完成指定MR的主干评审并创建导出版本，触发商分评审自动生成
# 参数: $1=MR_ID, $2=版本后缀（用于生成唯一版本链接）
# =============================================================================
setup_mr_for_commercial_review() {
  local mr_id="$1"
  local suffix="$2"

  # 1) 找到主干评审记录并添加评审人
  local main_review_id=$(get_main_review_id "$mr_id")
  if [ -z "$main_review_id" ]; then
    print_failure "准备失败: MR=$mr_id 未找到主干评审记录"
    exit 1
  fi
  api_request "POST" "/reviews/$main_review_id/reviewers" "$TOKEN" '{"reviewerId":"testuser@example.com"}' > /dev/null 2>&1

  # 2) 完成主干评审
  local resp=$(retry_until_success "PUT" "/reviews/$main_review_id/review" "$TOKEN" '{"status":"MOUSE_REVIEW_APPROVED","content":"主干评审通过"}')
  local http_code=$(extract_http_code "$resp")
  if [ "$http_code" != "200" ]; then
    print_failure "准备失败: 主干评审提交失败 HTTP=$http_code"
    extract_response_body "$resp"
    exit 1
  fi

  # [2026-05-07] 评审通过后MR状态为CHECKING，需要mock Jenkins回调使其变为CHECK_PASS
  local mr_url=$(api_request "GET" "/mr/$mr_id" "$TOKEN" | jq -r '.mrUrl // empty')
  local change_id=$(echo "$mr_url" | sed 's/.*change_id=//')
  local jenkins_payload="{\"change_id\":\"$change_id\",\"result\":\"pass\"}"
  api_request_with_status "POST" "/jenkins/patchset-check-result" "" "$jenkins_payload" > /dev/null 2>&1

  # 3) 创建导出版本，触发商分评审记录自动创建
  local mr_url=$(api_request "GET" "/mr/$mr_id" "$TOKEN" | jq -r '.mrUrl // empty')
  local export_resp=$(retry_until_success "POST" "/export-versions" "$TOKEN" \
    "{\"branchType\":\"HIONE_MAIN\",\"exportStatus\":\"ALL_ALLOWED\",\"versionLink\":\"https://example.com/version/${suffix}\",\"remark\":\"https://example.com/test/${suffix}\",\"allowedMrUrls\":[\"$mr_url\"]}")
  local export_http=$(extract_http_code "$export_resp")
  if [ "$export_http" != "200" ] && [ "$export_http" != "201" ]; then
    print_failure "准备失败: 创建版本准出失败 HTTP=$export_http"
    extract_response_body "$export_resp"
    exit 1
  fi
}

# =============================================================================
# 清理函数：测试结束后删除所有自创建的 MR，避免污染数据库
# =============================================================================
CREATED_MR_ID1=""
CREATED_MR_ID2=""
CREATED_MR_ID3=""
cleanup() {
  for id in "$CREATED_MR_ID1" "$CREATED_MR_ID2" "$CREATED_MR_ID3"; do
    if [ -n "$id" ]; then
      api_request "DELETE" "/mr/$id" "$TOKEN" > /dev/null 2>&1
    fi
  done
}
trap cleanup EXIT

echo ""

# =============================================================================
# 测试步骤 1: 单分支商分评审拒绝
# 自创建带1个 commercial 分支的 MR，完成前置流程后拒绝。
# 单分支全部拒绝后，MR 状态应变为 COMMERCIAL_REVIEW_REJECTED。
# =============================================================================
print_step "1" "单分支商分评审拒绝..."

# 1) 自创建带1个commercial分支的MR，全程可控
CREATED_MR_ID1=$(create_mr_with_1_commercial "01")
if [ -z "$CREATED_MR_ID1" ]; then
  print_failure "步骤1失败: 创建MR失败"
  exit 1
fi

# 2) 完成主干评审 + 创建导出版本，触发商分评审自动生成
setup_mr_for_commercial_review "$CREATED_MR_ID1" "crj01"

# 3) 获取唯一的商分评审ID，确认数量正确
COMM_REVIEW_IDS1=($(get_commercial_review_ids_with_retry "$CREATED_MR_ID1" 1))
if [ ${#COMM_REVIEW_IDS1[@]} -ne 1 ]; then
  print_failure "步骤1失败: 商分评审记录数量不对，期望1个，实际${#COMM_REVIEW_IDS1[@]}个"
  exit 1
fi
R_ID_1="${COMM_REVIEW_IDS1[0]}"

# 4) 确保testuser是评审人（/review 要求调用者是评审人）
api_request "POST" "/reviews/$R_ID_1/reviewers" "$TOKEN" '{"reviewerId":"testuser@example.com"}' > /dev/null 2>&1

# 5) 调用 /review 拒绝
RESPONSE=$(api_request_with_status "PUT" "/reviews/$R_ID_1/review" "$TOKEN" \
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

# 6) 验证 MR 状态同步变为 REJECTED
MR_DETAIL=$(api_request "GET" "/mr/$CREATED_MR_ID1" "$TOKEN")
MR_STATUS=$(echo "$MR_DETAIL" | jq -r '.reviewStatus // empty')
if [ "$MR_STATUS" == "COMMERCIAL_REVIEW_REJECTED" ]; then
  print_success "步骤1验证: 单分支拒绝后MR状态变为COMMERCIAL_REVIEW_REJECTED"
else
  print_failure "步骤1验证失败: MR状态为 $MR_STATUS"
  exit 1
fi

# 7) 验证拒绝后不重置规划商评日期（commit 619cb480 移除了该行为）
PLANNED_COMM_DATE=$(echo "$MR_DETAIL" | jq -r '.plannedCommercialReviewDate // empty')
if echo "$PLANNED_COMM_DATE" | grep -q "1970-01-01"; then
  print_failure "步骤1验证失败: 拒绝后不应重置规划商评日期为1970-01-01"
  exit 1
else
  print_success "步骤1验证: 拒绝后规划商评日期保持原值（未重置为1970-01-01）"
fi

echo ""

# =============================================================================
# 测试步骤 2: 多分支全部拒绝（3个分支）
# 自创建带3个 commercial 分支的 MR，完成前置流程后逐个拒绝所有分支。
# 全部拒绝后，MR 状态应变为 COMMERCIAL_REVIEW_REJECTED。
# =============================================================================
print_step "2" "多分支全部拒绝（3个分支）..."

# 1) 自创建带3个commercial分支的MR，全程可控
CREATED_MR_ID2=$(create_mr_with_3_commercial "02")
if [ -z "$CREATED_MR_ID2" ]; then
  print_failure "步骤2失败: 创建MR失败"
  exit 1
fi

# 2) 完成主干评审 + 创建导出版本，触发商分评审自动生成
setup_mr_for_commercial_review "$CREATED_MR_ID2" "crj02"

# 3) 获取3个商分评审ID，确认数量正确
COMM_REVIEW_IDS2=($(get_commercial_review_ids_with_retry "$CREATED_MR_ID2" 3))
if [ ${#COMM_REVIEW_IDS2[@]} -ne 3 ]; then
  print_failure "步骤2失败: 商分评审记录数量不对，期望3个，实际${#COMM_REVIEW_IDS2[@]}个"
  exit 1
fi

# 4) 逐个拒绝所有3个分支
for RID in "${COMM_REVIEW_IDS2[@]}"; do
  api_request "POST" "/reviews/$RID/reviewers" "$TOKEN" '{"reviewerId":"testuser@example.com"}' > /dev/null 2>&1
  RESPONSE=$(api_request_with_status "PUT" "/reviews/$RID/review" "$TOKEN" '{"status":"COMMERCIAL_REVIEW_REJECTED","content":"拒绝"}')
  HTTP_CODE=$(extract_http_code "$RESPONSE")
  if [ "$HTTP_CODE" != "200" ]; then
    print_failure "步骤2失败: 分支拒绝失败 HTTP=$HTTP_CODE"
    extract_response_body "$RESPONSE"
    exit 1
  fi
done

# 5) 验证MR状态
MR_DETAIL=$(api_request "GET" "/mr/$CREATED_MR_ID2" "$TOKEN")
FINAL_STATUS=$(echo "$MR_DETAIL" | jq -r '.reviewStatus // empty')
if [ "$FINAL_STATUS" == "COMMERCIAL_REVIEW_REJECTED" ]; then
  print_success "步骤2通过: 全部拒绝后MR状态变为COMMERCIAL_REVIEW_REJECTED"
else
  print_failure "步骤2失败: 全部拒绝后MR状态为 $FINAL_STATUS"
  exit 1
fi

echo ""

# =============================================================================
# 测试步骤 3: 多分支1通过1拒绝 → PARTIAL_APPROVED
# 【核心】自创建带2个 commercial 分支的 MR，1拒绝1通过，验证 PARTIAL_APPROVED。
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
# [2026-05-07] 评审通过后MR状态为CHECKING，需要mock Jenkins回调使其变为CHECK_PASS
MR3_URL=$(api_request "GET" "/mr/$CREATED_MR_ID3" "$TOKEN" | jq -r '.mrUrl // empty')
CHANGE_ID3=$(echo "$MR3_URL" | sed 's/.*change_id=//')
JENKINS_PAYLOAD3="{\"change_id\":\"$CHANGE_ID3\",\"result\":\"pass\"}"
api_request_with_status "POST" "/jenkins/patchset-check-result" "" "$JENKINS_PAYLOAD3" > /dev/null 2>&1

EXPORT_RESP=$(api_request_with_status "POST" "/export-versions" "$TOKEN" \
  "{\"branchType\":\"HIONE_MAIN\",\"exportStatus\":\"ALL_ALLOWED\",\"versionLink\":\"https://example.com/version/crj03\",\"remark\":\"https://example.com/test/crj03\",\"allowedMrUrls\":[\"$MR3_URL\"]}")
EXPORT_HTTP=$(extract_http_code "$EXPORT_RESP")
if [ "$EXPORT_HTTP" != "200" ] && [ "$EXPORT_HTTP" != "201" ]; then
  print_failure "步骤3失败: 创建版本准出失败 HTTP=$EXPORT_HTTP"
  extract_response_body "$EXPORT_RESP"
  exit 1
fi

# 4) 获取2个商分评审ID，确认数量正确
COMM_REVIEW_IDS3=($(get_commercial_review_ids_with_retry "$CREATED_MR_ID3" 2))
if [ ${#COMM_REVIEW_IDS3[@]} -ne 2 ]; then
  print_failure "步骤3失败: 商分评审记录数量不对，期望2个，实际${#COMM_REVIEW_IDS3[@]}个"
  exit 1
fi
R_ID_A="${COMM_REVIEW_IDS3[0]}"
R_ID_B="${COMM_REVIEW_IDS3[1]}"

# 5) 确保testuser是评审人（/review 要求调用者是评审人）
api_request "POST" "/reviews/$R_ID_A/reviewers" "$TOKEN" '{"reviewerId":"testuser@example.com"}' > /dev/null 2>&1
api_request "POST" "/reviews/$R_ID_B/reviewers" "$TOKEN" '{"reviewerId":"testuser@example.com"}' > /dev/null 2>&1

# 6) 第一个分支拒绝
RESPONSE=$(api_request_with_status "PUT" "/reviews/$R_ID_A/review" "$TOKEN" '{"status":"COMMERCIAL_REVIEW_REJECTED","content":"拒绝"}')
HTTP_CODE=$(extract_http_code "$RESPONSE")
if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤3失败: 第一个分支拒绝失败 HTTP=$HTTP_CODE"
  extract_response_body "$RESPONSE"
  exit 1
fi

# 7) 第二个分支通过
RESPONSE=$(api_request_with_status "PUT" "/reviews/$R_ID_B/review" "$TOKEN" '{"status":"COMMERCIAL_REVIEW_APPROVED","content":"通过"}')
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
