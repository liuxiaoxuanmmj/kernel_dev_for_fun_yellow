#!/bin/bash

# =============================================================================
# 测试用例: 商分评审提交/修改结论流程
#
# 【修复说明】2026-04-20
# 原实现依赖数据库中已有的 COMMERCIAL_PENDING 记录，通过 "uniq -c | awk '$1==1'"
# 筛选"只有一个商分评审"的 MR。但该过滤仅保证该 MR 在 PENDING 结果中出现1次，
# 不能保证 MR 总共只有1个 commercial 分支。若该 MR 实际有多个分支（其他分支为
# REJECTED/APPROVED 状态），则步骤1提交 APPROVED 后 MR 状态会变成
# COMMERCIAL_REVIEW_PARTIAL_APPROVED，导致断言失败。
#
# 修复策略：完全自包含。自创建测试 MR（恰好1个 commercial 分支），全程可控，
# 测试结束后 cleanup 删除，不依赖也不污染现有数据。
#
# 覆盖点:
#   1. 商分首次评审 /review 通过 → MR 状态同步为 APPROVED
#   2. 对已评审记录再次调用 /review → 409 Conflict
#   3. 修改结论 /modify-conclusion → REJECTED
#   4. 对 PENDING 记录调用 /modify-conclusion → 409 Conflict
# =============================================================================

source "$(dirname "$0")/../common.sh"

retry_api_request() {
  local max_retries=8
  local retry_delay=1
  local result=""
  for i in $(seq 1 $max_retries); do
    result=$(api_request_with_status "$@")
    local http_code=$(extract_http_code "$result")
    if [ "$http_code" != "000" ] && [ "$http_code" != "" ] && [ "$http_code" != "500" ] && [ "$http_code" != "502" ] && [ "$http_code" != "503" ]; then
      echo "$result"
      return 0
    fi
    sleep $retry_delay
  done
  echo "$result"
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

print_header "测试用例: 商分评审提交/修改结论流程"

# =============================================================================
# 测试数据声明（用于 cleanup）
# =============================================================================
TEST_MR_ID=""       # 步骤1/2/3 使用的 MR（1个 commercial 分支）
TEST_MR_ID2=""      # 步骤4 使用的 MR（1个 commercial 分支，保持 PENDING）

# =============================================================================
# 清理函数：测试结束后删除自创建的 MR，避免污染数据库
# trap EXIT 确保无论测试成功或失败都会执行
# =============================================================================
cleanup() {
  if [ -n "$TEST_MR_ID" ]; then
    api_request "DELETE" "/mr/$TEST_MR_ID" "$TOKEN" > /dev/null 2>&1
  fi
  if [ -n "$TEST_MR_ID2" ]; then
    api_request "DELETE" "/mr/$TEST_MR_ID2" "$TOKEN" > /dev/null 2>&1
  fi
}
trap cleanup EXIT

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

# 获取 SE 用户 Token，用于完成主干评审
SE_LOGIN_RESPONSE=$(curl -s -X POST "$API_BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"seuser@example.com","password":"test123456"}')
SE_TOKEN=$(echo "$SE_LOGIN_RESPONSE" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)

print_success "登录成功"

# 获取项目信息（创建 MR 需要 projectId）
PROJECTS=$(api_request "GET" "/projects" "$TOKEN")
PROJECT_ID=$(echo "$PROJECTS" | jq -r '.data[0].id // empty')
if [ -z "$PROJECT_ID" ] || [ "$PROJECT_ID" = "null" ]; then
  print_failure "无法获取项目ID"
  exit 1
fi

# 获取一个 COMMERCIAL 分支（创建 MR 的 otherMrUrls 需要）
BRANCHES=$(api_request "GET" "/branches?pageSize=100" "$TOKEN")
COMMERCIAL_BRANCH_ID=$(echo "$BRANCHES" | jq -r '.data[] | select(.type=="COMMERCIAL") | .id' | head -1)
if [ -z "$COMMERCIAL_BRANCH_ID" ] || [ "$COMMERCIAL_BRANCH_ID" = "null" ]; then
  print_failure "无法获取COMMERCIAL分支ID"
  exit 1
fi

# 使用基于测试名称的隔离日期，确保与其他测试的排班不冲突
SCHEDULE_DATE=$(get_test_isolated_date "api-commercial-review-submit")
ensure_schedule_exists "$SCHEDULE_DATE" "$TOKEN"
MAIN_DATE=$(get_main_review_date "$SCHEDULE_DATE")
print_success "测试数据准备完成: 项目=$PROJECT_ID, 分支=$COMMERCIAL_BRANCH_ID, 排班=$SCHEDULE_DATE"

echo ""

# =============================================================================
# 辅助函数：创建带1个commercial分支的测试MR
# 参数: $1=suffix（用于生成唯一URL，避免冲突）
# 返回: MR ID
# =============================================================================
create_test_mr() {
  local suffix="$1"
  local url=$(generate_valid_mr_url "crs${suffix}")
  local comm_url=$(generate_valid_mr_url "crscomm${suffix}")
  local data="{\"arOrDtsNumbers\":[\"AR_CRS_${suffix}\"],\"projectId\":\"$PROJECT_ID\",\"description\":\"商分提交测试MR-${suffix}\",\"mrUrl\":\"$url\",\"mrTypes\":[\"BUGFIX\"],\"selfTestResult\":\"自测通过\",\"plannedCommercialReviewDate\":\"${SCHEDULE_DATE}T00:00:00.000Z\",\"plannedMainReviewDate\":\"${MAIN_DATE}T00:00:00.000Z\",\"otherMrUrls\":{\"$COMMERCIAL_BRANCH_ID\":\"$comm_url\"}}"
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
# 辅助函数：获取MR的商分评审ID
# 注意：商分评审记录只有在"完成主干评审 + 创建导出版本"后才会自动生成
# =============================================================================
get_commercial_review_id() {
  local mr_id="$1"
  local resp=$(api_request "GET" "/reviews/commercial-reviews?mrRecordIds=${mr_id}&pageSize=1" "$TOKEN")
  echo "$resp" | jq -r '.data[0].id // empty'
}

# =============================================================================
# 辅助函数：完成指定MR的完整前置流程，使其进入商分待评审状态
#   1. 完成主干评审（MOUSE_REVIEW_APPROVED）
#   2. 创建导出版本，触发 commercial review 自动创建
#   3. 获取 commercial review ID
#   4. 将 testuser 添加为评审人
# 参数: $1=MR_ID, $2=suffix（用于版本链接）
# 返回: commercial review ID
# =============================================================================
LAST_COMM_REVIEW_ID=""

setup_mr_for_commercial_review() {
  local mr_id="$1"
  local suffix="$2"
  LAST_COMM_REVIEW_ID=""

  # 1) 找到主干评审记录并添加评审人
  local main_review_id=$(get_main_review_id "$mr_id")
  if [ -z "$main_review_id" ]; then
    print_failure "准备失败: MR=$mr_id 未找到主干评审记录"
    return 1
  fi
  api_request "POST" "/reviews/$main_review_id/reviewers" "$TOKEN" '{"reviewerId":"seuser@example.com"}' > /dev/null 2>&1

  # 2) 完成主干评审
  local resp=$(retry_until_success "PUT" "/reviews/$main_review_id/review" "$SE_TOKEN" '{"status":"MOUSE_REVIEW_APPROVED","content":"主干评审通过"}')
  local http_code=$(extract_http_code "$resp")
  if [ "$http_code" != "200" ]; then
    print_failure "准备失败: 主干评审提交失败 HTTP=$http_code"
    extract_response_body "$resp"
    return 1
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
    return 1
  fi

  # 4) 获取自动创建的商分评审记录（重试等待）
  local comm_review_id=""
  for i in $(seq 1 15); do
    comm_review_id=$(get_commercial_review_id "$mr_id")
    if [ -n "$comm_review_id" ]; then
      break
    fi
    sleep 2
  done
  if [ -z "$comm_review_id" ]; then
    print_failure "准备失败: 未找到商分评审记录"
    return 1
  fi

  # 5) 将 testuser 添加为评审人（/review 和 /modify-conclusion 都要求调用者是评审人）
  api_request "POST" "/reviews/$comm_review_id/reviewers" "$TOKEN" '{"reviewerId":"testuser@example.com"}' > /dev/null 2>&1

  LAST_COMM_REVIEW_ID="$comm_review_id"
  return 0
}

# =============================================================================
# 测试步骤 1: 提交商分首次评审（/review）通过
# 预期: review 状态 = COMMERCIAL_REVIEW_APPROVED, MR 状态 = COMMERCIAL_REVIEW_APPROVED
# 关键: 因为只有1个 commercial 分支，全部通过后 MR 必然为 APPROVED
# =============================================================================
print_step "1" "提交商分首次评审（/review）通过..."

TEST_MR_ID=$(create_test_mr "01")
if [ -z "$TEST_MR_ID" ]; then
  print_failure "步骤1失败: 创建MR失败"
  exit 1
fi

setup_mr_for_commercial_review "$TEST_MR_ID" "crs01"
COMM_REVIEW_ID1="$LAST_COMM_REVIEW_ID"
if [ -z "$COMM_REVIEW_ID1" ]; then
  print_failure "步骤1失败: 商分评审记录创建失败"
  exit 1
fi

RESPONSE=$(retry_api_request "PUT" "/reviews/$COMM_REVIEW_ID1/review" "$TOKEN" \
  '{"status":"COMMERCIAL_REVIEW_APPROVED","content":"代码质量符合要求，同意通过商分评审"}')
HTTP_CODE=$(extract_http_code "$RESPONSE")
BODY=$(extract_response_body "$RESPONSE")

if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤1失败: 商分评审提交失败 HTTP=$HTTP_CODE"
  echo "$BODY"
  exit 1
fi

REVIEW_STATUS=$(echo "$BODY" | jq -r '.status // empty')
if [ "$REVIEW_STATUS" != "COMMERCIAL_REVIEW_APPROVED" ]; then
  print_failure "步骤1失败: 评审状态未正确更新: $REVIEW_STATUS"
  exit 1
fi
print_success "首次评审通过成功，状态: $REVIEW_STATUS"

# 验证 MR 状态同步更新（单分支全部通过 → 整体 APPROVED）
MR_DETAIL=$(api_request "GET" "/mr/$TEST_MR_ID" "$TOKEN")
MR_STATUS=$(echo "$MR_DETAIL" | jq -r '.reviewStatus // empty')
if [ "$MR_STATUS" != "COMMERCIAL_REVIEW_APPROVED" ]; then
  print_failure "步骤1失败: MR状态未同步更新: $MR_STATUS"
  exit 1
fi
print_success "MR状态同步更新为: $MR_STATUS"

echo ""

# =============================================================================
# 测试步骤 2: 对已评审记录调用 /review 返回 409
# 后端校验: review() 方法会检查 status 必须为 PENDING/COMMERCIAL_PENDING，
#           已评审记录会抛出 ConflictException
# =============================================================================
print_step "2" "测试对已评审记录调用 /review 返回 409..."

RESPONSE=$(retry_api_request "PUT" "/reviews/$COMM_REVIEW_ID1/review" "$TOKEN" \
  '{"status":"COMMERCIAL_REVIEW_APPROVED","content":"重复提交"}')
HTTP_CODE=$(extract_http_code "$RESPONSE")

if [ "$HTTP_CODE" == "409" ]; then
  print_success "步骤2通过: 已评审记录再次调用 /review 正确返回 409 Conflict"
else
  print_failure "步骤2失败: 预期返回409，实际返回 $HTTP_CODE"
  exit 1
fi

echo ""

# =============================================================================
# 测试步骤 3: 修改结论（/modify-conclusion）
# 注意: 商分首次评审是直接 update 原记录（不是 create 新记录），
#       因此 COMM_REVIEW_ID1 仍是该分支最新记录。
#       modify-conclusion 会 create 新记录承载新结论，原记录保留历史状态。
# =============================================================================
print_step "3" "测试修改结论（/modify-conclusion）..."

LATEST_REVIEW_ID="$COMM_REVIEW_ID1"

if [ -z "$LATEST_REVIEW_ID" ]; then
  print_failure "步骤3失败: 无法获取最新商分评审记录"
  exit 1
fi

RESPONSE=$(retry_api_request "PUT" "/reviews/$LATEST_REVIEW_ID/modify-conclusion" "$TOKEN" \
  '{"status":"COMMERCIAL_REVIEW_REJECTED","content":"改为拒绝"}')
HTTP_CODE=$(extract_http_code "$RESPONSE")
BODY=$(extract_response_body "$RESPONSE")

if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤3失败: 修改结论失败 HTTP=$HTTP_CODE"
  echo "$BODY"
  exit 1
fi

REVIEW_STATUS=$(echo "$BODY" | jq -r '.status // empty')
if [ "$REVIEW_STATUS" != "COMMERCIAL_REVIEW_REJECTED" ]; then
  print_failure "步骤3失败: 修改结论后状态未正确更新: $REVIEW_STATUS"
  exit 1
fi
print_success "修改结论成功，状态: $REVIEW_STATUS"

# 验证 MR 状态同步变为 REJECTED（单分支从 APPROVED 改为 REJECTED → 整体 REJECTED）
MR_DETAIL=$(api_request "GET" "/mr/$TEST_MR_ID" "$TOKEN")
MR_STATUS=$(echo "$MR_DETAIL" | jq -r '.reviewStatus // empty')
if [ "$MR_STATUS" != "COMMERCIAL_REVIEW_REJECTED" ]; then
  print_failure "步骤3失败: MR状态未同步更新为REJECTED: $MR_STATUS"
  exit 1
fi
print_success "MR状态同步更新为: $MR_STATUS"

echo ""

# =============================================================================
# 测试步骤 4: 对 PENDING 记录调用 /modify-conclusion 返回 409
# 需要另一个仍处于 COMMERCIAL_PENDING 状态的记录。
# 最可靠的方式：自创建第二个 MR，完成前置流程，但不提交评审。
# =============================================================================
print_step "4" "测试对 PENDING 记录调用 /modify-conclusion 返回 409..."

TEST_MR_ID2=$(create_test_mr "02")
if [ -z "$TEST_MR_ID2" ]; then
  print_failure "步骤4失败: 创建MR2失败"
  exit 1
fi

setup_mr_for_commercial_review "$TEST_MR_ID2" "crs02"
COMM_REVIEW_ID4="$LAST_COMM_REVIEW_ID"
if [ -z "$COMM_REVIEW_ID4" ]; then
  print_failure "步骤4失败: 商分评审记录创建失败"
  exit 1
fi

# 此时 COMM_REVIEW_ID4 的状态是 COMMERCIAL_PENDING，直接调用 modify-conclusion 应返回 409
RESPONSE=$(retry_api_request "PUT" "/reviews/$COMM_REVIEW_ID4/modify-conclusion" "$TOKEN" \
  '{"status":"COMMERCIAL_REVIEW_APPROVED","content":"直接修改结论"}')
HTTP_CODE=$(extract_http_code "$RESPONSE")

if [ "$HTTP_CODE" == "409" ]; then
  print_success "步骤4通过: PENDING 记录调用 /modify-conclusion 正确返回 409 Conflict"
else
  print_failure "步骤4失败: 预期返回409，实际返回 $HTTP_CODE"
  exit 1
fi

echo ""

print_test_passed "商分评审提交/修改结论流程测试"
