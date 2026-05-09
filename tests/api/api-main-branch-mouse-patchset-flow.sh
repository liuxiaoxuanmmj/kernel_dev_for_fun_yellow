#!/bin/bash
# =============================================================================
# 测试用例: 主干小白鼠补丁集校验流程端到端验证
#
# 对应Excel《评审流程测试.xlsx》中的"主干小白鼠补丁集校验流程测试"场景。
#
# 覆盖维度:
#   1. 是否有商分分支: 无商分 / 有商分
#   2. 主干评审状态: 评审通过 / 评审拒绝 / 仅带小白鼠
#   3. 补丁集校验结果: 检查通过 / 检查失败
#   4. HIONE主干准出情况: 全部准出 / 部分准出 / 全部拒绝
#
# 由于36个场景存在大量前置条件互斥（评审拒绝后不会触发补丁集校验和准出），
# 本测试聚焦于"实际可触发"的核心状态流转场景，覆盖Excel中的关键断言点:
#   - 评审拒绝/仅带小白鼠时，Jenkins回调被拦截，无准出记录
#   - 补丁集校验失败时，准出被拒绝，无准出记录
#   - 无商分 + 全部/部分/拒绝准出 → MR状态正确
#   - 有商分 + 全部/部分准出 → 商分评审自动创建（全部准出）/不创建（部分/拒绝）
#   - 有商分 + 全部拒绝 → MR状态为MOUSE_RELEASE_REJECTED
# =============================================================================

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 主干小白鼠补丁集校验流程端到端验证"

# =============================================================================
# 测试准备
# =============================================================================
print_step "准备" "登录并获取测试数据..."

LOGIN_RESPONSE=$(login_and_get_token)
if ! check_login_success "$LOGIN_RESPONSE"; then
  print_failure "登录失败"
  exit 1
fi
TOKEN=$(extract_token "$LOGIN_RESPONSE")
print_success "testuser 登录成功"

# SE用户Token（用于主干评审）
SE_LOGIN=$(curl -s -X POST "$API_BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"seuser@example.com","password":"test123456"}')
SE_TOKEN=$(echo "$SE_LOGIN" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
if [ -z "$SE_TOKEN" ]; then
  print_failure "SE用户登录失败"
  exit 1
fi
print_success "seuser 登录成功"

# 获取项目ID
PROJECTS=$(api_request "GET" "/projects" "$TOKEN")
PROJECT_ID=$(echo "$PROJECTS" | jq -r '.data[0].id // empty')
if [ -z "$PROJECT_ID" ] || [ "$PROJECT_ID" = "null" ]; then
  print_failure "无法获取项目ID"
  exit 1
fi

# 获取分支
BRANCHES=$(api_request "GET" "/branches?pageSize=100" "$TOKEN")
COMMERCIAL_BRANCH_ID=$(echo "$BRANCHES" | jq -r '.data[]? | select(.type == "COMMERCIAL") | .id' | head -1)
HIONE_MAIN_ID=$(echo "$BRANCHES" | jq -r '.data[]? | select(.type == "HIONE_MAIN") | .id' | head -1)

# 隔离日期
SCHEDULE_DATE=$(get_test_isolated_date "api-mouse-patchset-flow")
ensure_schedule_exists "$SCHEDULE_DATE" "$TOKEN"
MAIN_DATE=$(get_main_review_date "$SCHEDULE_DATE")
print_success "测试数据准备完成: 项目=$PROJECT_ID, 商分=$COMMERCIAL_BRANCH_ID, 排班=$SCHEDULE_DATE"

# =============================================================================
# 辅助函数
# =============================================================================

# 创建MR（无商分）
create_mr_no_commercial() {
  local suffix="$1"
  local url=$(generate_valid_mr_url "mpf${suffix}")
  local data="{\"arOrDtsNumbers\":[\"AR_MPF_${suffix}\"],\"projectId\":\"$PROJECT_ID\",\"description\":\"补丁集流程测试MR-无商分-${suffix}\",\"mrUrl\":\"$url\",\"mrTypes\":[\"BUGFIX\"],\"selfTestResult\":\"自测通过\",\"plannedCommercialReviewDate\":\"${SCHEDULE_DATE}T00:00:00.000Z\",\"plannedMainReviewDate\":\"${MAIN_DATE}T00:00:00.000Z\"}"
  local resp=$(api_request_with_status "POST" "/mr" "$TOKEN" "$data")
  extract_response_body "$resp" | jq -r '.id // empty'
}

# 创建MR（有商分）
create_mr_with_commercial() {
  local suffix="$1"
  local url=$(generate_valid_mr_url "mpf${suffix}")
  local comm_url=$(generate_valid_mr_url "mpfcomm${suffix}")
  local data="{\"arOrDtsNumbers\":[\"AR_MPF_${suffix}\"],\"projectId\":\"$PROJECT_ID\",\"description\":\"补丁集流程测试MR-有商分-${suffix}\",\"mrUrl\":\"$url\",\"mrTypes\":[\"BUGFIX\"],\"selfTestResult\":\"自测通过\",\"plannedCommercialReviewDate\":\"${SCHEDULE_DATE}T00:00:00.000Z\",\"plannedMainReviewDate\":\"${MAIN_DATE}T00:00:00.000Z\",\"otherMrUrls\":{\"$COMMERCIAL_BRANCH_ID\":\"$comm_url\"}}"
  local resp=$(api_request_with_status "POST" "/mr" "$TOKEN" "$data")
  extract_response_body "$resp" | jq -r '.id // empty'
}

# 获取主干评审ID
get_main_review_id() {
  local mr_id="$1"
  local resp=$(api_request "GET" "/reviews/main-branch?mrRecordIds=${mr_id}&pageSize=1" "$TOKEN")
  echo "$resp" | jq -r '.data[0].id // empty'
}

# 提交主干评审（首次评审）
submit_main_review() {
  local review_id="$1"
  local status="$2"
  api_request "POST" "/reviews/${review_id}/reviewers" "$TOKEN" '{"reviewerId":"seuser@example.com"}' > /dev/null 2>&1
  local resp=$(api_request_with_status "PUT" "/reviews/${review_id}/review" "$SE_TOKEN" "{\"status\":\"${status}\",\"content\":\"主干评审${status}\"}")
  local http_code=$(extract_http_code "$resp")
  if [ "$http_code" != "200" ]; then
    return 1
  fi
  return 0
}

# Mock Jenkins回调
mock_jenkins_callback() {
  local mr_id="$1"
  local result="${2:-pass}"
  local reason="${3:-}"
  local mr_url=$(api_request "GET" "/mr/$mr_id" "$TOKEN" | jq -r '.mrUrl // empty')
  local change_id=$(echo "$mr_url" | sed 's/.*change_id=//')
  local payload
  if [ -n "$reason" ]; then
    payload="{\"change_id\":\"$change_id\",\"result\":\"$result\",\"reason\":\"$reason\"}"
  else
    payload="{\"change_id\":\"$change_id\",\"result\":\"$result\"}"
  fi
  api_request_with_status "POST" "/jenkins/patchset-check-result" "" "$payload"
}

# 创建版本准出
create_export_version() {
  local status="$1"       # ALL_ALLOWED / PARTIAL_ALLOWED / ALL_REJECTED
  local allowed="$2"      # JSON array string of MR URLs
  local rejected="$3"     # JSON array string of MR URLs
  local version_link="$4"
  # [2026-05-08] 修复：allowed 为空时必须设为 []，否则生成非法 JSON（如 "allowedMrUrls":,）
  # 导致后端 ValidationPipe 解析 DTO 失败，返回 500 Internal Server Error
  if [ -z "$allowed" ]; then
    allowed="[]"
  fi
  local data="{\"branchType\":\"HIONE_MAIN\",\"exportStatus\":\"$status\",\"versionLink\":\"$version_link\",\"remark\":\"https://xts.hisi.huawei.com/test_result?id=mpf\",\"allowedMrUrls\":$allowed"
  if [ -n "$rejected" ]; then
    data="$data,\"rejectedMrUrls\":$rejected"
  fi
  data="$data}"
  api_request_with_status "POST" "/export-versions" "$TOKEN" "$data"
}

# 获取MR状态
get_mr_status() {
  local mr_id="$1"
  local resp=$(api_request "GET" "/mr/$mr_id" "$TOKEN")
  echo "$resp" | jq -r '.reviewStatus // empty'
}

# 获取商分评审记录数
get_commercial_review_count() {
  local mr_id="$1"
  local resp=$(api_request "GET" "/reviews/commercial-reviews?mrRecordIds=${mr_id}&pageSize=10" "$TOKEN")
  echo "$resp" | jq -r '.total // 0'
}

# 清理函数
CREATED_MR_IDS=()
cleanup() {
  for id in "${CREATED_MR_IDS[@]}"; do
    if [ -n "$id" ]; then
      api_request "DELETE" "/mr/$id" "$TOKEN" > /dev/null 2>&1
    fi
  done
}
trap cleanup EXIT

echo ""

# =============================================================================
# 场景组A: 无商分分支
# =============================================================================
echo "========================================="
echo "场景组A: 无商分分支"
echo "========================================="

# ---------- A1: 评审通过 + 补丁集校验通过 + 全部准出 ----------
print_step "A1" "无商分 + 评审通过 + 补丁集通过 + 全部准出"
MR_A1=$(create_mr_no_commercial "A1")
if [ -z "$MR_A1" ]; then print_failure "创建MR失败"; exit 1; fi
CREATED_MR_IDS+=("$MR_A1")

REVIEW_A1=$(get_main_review_id "$MR_A1")
submit_main_review "$REVIEW_A1" "MOUSE_REVIEW_APPROVED"

# 评审通过后MR状态应为CHECKING，mock Jenkins回调使其变为CHECK_PASS
JENKINS_RESP_A1=$(mock_jenkins_callback "$MR_A1" "pass")
JENKINS_HTTP_A1=$(extract_http_code "$JENKINS_RESP_A1")
# [2026-05-08] Jenkins 补丁集校验回调接口在成功时可能返回 200 或 201，
# 需同时兼容两种状态码（与 api-review-submit.sh 保持一致）
if [ "$JENKINS_HTTP_A1" != "200" ] && [ "$JENKINS_HTTP_A1" != "201" ]; then
  print_failure "A1: Jenkins回调失败 HTTP=$JENKINS_HTTP_A1"
  exit 1
fi

# 验证补丁集校验通过
STATUS_A1=$(get_mr_status "$MR_A1")
if [ "$STATUS_A1" = "MOUSE_PATCHSET_CHECK_PASS" ]; then
  print_success "A1: 补丁集校验通过后MR状态为MOUSE_PATCHSET_CHECK_PASS"
else
  print_failure "A1: 预期MOUSE_PATCHSET_CHECK_PASS，实际$STATUS_A1"
  exit 1
fi

# 创建全部准出
MR_URL_A1=$(api_request "GET" "/mr/$MR_A1" "$TOKEN" | jq -r '.mrUrl // empty')
EXPORT_RESP_A1=$(create_export_version "ALL_ALLOWED" "[\"$MR_URL_A1\"]" "" "https://kirin-ci.hisi.huawei.com/#/report/version?build_id=mpfA1")
EXPORT_HTTP_A1=$(extract_http_code "$EXPORT_RESP_A1")
if [ "$EXPORT_HTTP_A1" != "200" ] && [ "$EXPORT_HTTP_A1" != "201" ]; then
  print_failure "A1: 准出创建失败 HTTP=$EXPORT_HTTP_A1"
  exit 1
fi

# 验证MR状态
STATUS_A1_FINAL=$(get_mr_status "$MR_A1")
if [ "$STATUS_A1_FINAL" = "MOUSE_RELEASE_APPROVED" ]; then
  print_success "A1: 全部准出后MR状态为MOUSE_RELEASE_APPROVED ✓"
else
  print_failure "A1: 预期MOUSE_RELEASE_APPROVED，实际$STATUS_A1_FINAL"
  exit 1
fi

# 验证无商分评审
COMM_COUNT_A1=$(get_commercial_review_count "$MR_A1")
if [ "$COMM_COUNT_A1" = "0" ]; then
  print_success "A1: 无商分评审（符合预期）✓"
else
  print_failure "A1: 不应有商分评审，实际$COMM_COUNT_A1"
  exit 1
fi

echo ""

# ---------- A2: 评审通过 + 补丁集校验通过 + 部分准出 ----------
print_step "A2" "无商分 + 评审通过 + 补丁集通过 + 部分准出"
MR_A2=$(create_mr_no_commercial "A2")
if [ -z "$MR_A2" ]; then print_failure "创建MR失败"; exit 1; fi
CREATED_MR_IDS+=("$MR_A2")

REVIEW_A2=$(get_main_review_id "$MR_A2")
submit_main_review "$REVIEW_A2" "MOUSE_REVIEW_APPROVED"
mock_jenkins_callback "$MR_A2" "pass" > /dev/null 2>&1

MR_URL_A2=$(api_request "GET" "/mr/$MR_A2" "$TOKEN" | jq -r '.mrUrl // empty')
# 部分准出：allowed为空，rejected有值（构造一个额外的MR一起准出）
MR_A2_EXTRA=$(create_mr_no_commercial "A2E")
CREATED_MR_IDS+=("$MR_A2_EXTRA")
REVIEW_A2E=$(get_main_review_id "$MR_A2_EXTRA")
submit_main_review "$REVIEW_A2E" "MOUSE_REVIEW_APPROVED"
mock_jenkins_callback "$MR_A2_EXTRA" "pass" > /dev/null 2>&1
MR_URL_A2E=$(api_request "GET" "/mr/$MR_A2_EXTRA" "$TOKEN" | jq -r '.mrUrl // empty')

EXPORT_RESP_A2=$(create_export_version "PARTIAL_ALLOWED" "[\"$MR_URL_A2\"]" "[\"$MR_URL_A2E\"]" "https://kirin-ci.hisi.huawei.com/#/report/version?build_id=mpfA2")
EXPORT_HTTP_A2=$(extract_http_code "$EXPORT_RESP_A2")
if [ "$EXPORT_HTTP_A2" != "200" ] && [ "$EXPORT_HTTP_A2" != "201" ]; then
  print_failure "A2: 准出创建失败 HTTP=$EXPORT_HTTP_A2"
  exit 1
fi

STATUS_A2=$(get_mr_status "$MR_A2")
if [ "$STATUS_A2" = "MOUSE_RELEASE_APPROVED" ] || [ "$STATUS_A2" = "MOUSE_RELEASE_PARTIAL_APPROVED" ]; then
  print_success "A2: 部分准出后被允许MR状态为$STATUS_A2 ✓"
else
  print_failure "A2: 预期MOUSE_RELEASE_APPROVED/PARTIAL_APPROVED，实际$STATUS_A2"
  exit 1
fi

echo ""

# ---------- A3: 评审通过 + 补丁集校验通过 + 全部拒绝 ----------
print_step "A3" "无商分 + 评审通过 + 补丁集通过 + 全部拒绝"
MR_A3=$(create_mr_no_commercial "A3")
if [ -z "$MR_A3" ]; then print_failure "创建MR失败"; exit 1; fi
CREATED_MR_IDS+=("$MR_A3")

REVIEW_A3=$(get_main_review_id "$MR_A3")
submit_main_review "$REVIEW_A3" "MOUSE_REVIEW_APPROVED"
mock_jenkins_callback "$MR_A3" "pass" > /dev/null 2>&1

MR_URL_A3=$(api_request "GET" "/mr/$MR_A3" "$TOKEN" | jq -r '.mrUrl // empty')
EXPORT_RESP_A3=$(create_export_version "ALL_REJECTED" "" "[\"$MR_URL_A3\"]" "https://kirin-ci.hisi.huawei.com/#/report/version?build_id=mpfA3")
EXPORT_HTTP_A3=$(extract_http_code "$EXPORT_RESP_A3")
if [ "$EXPORT_HTTP_A3" != "200" ] && [ "$EXPORT_HTTP_A3" != "201" ]; then
  print_failure "A3: 准出创建失败 HTTP=$EXPORT_HTTP_A3"
  exit 1
fi

STATUS_A3=$(get_mr_status "$MR_A3")
if [ "$STATUS_A3" = "MOUSE_RELEASE_REJECTED" ]; then
  print_success "A3: 全部拒绝后MR状态为MOUSE_RELEASE_REJECTED ✓"
else
  print_failure "A3: 预期MOUSE_RELEASE_REJECTED，实际$STATUS_A3"
  exit 1
fi

echo ""

# ---------- A4: 评审通过 + 补丁集校验失败 + 尝试准出 ----------
print_step "A4" "无商分 + 评审通过 + 补丁集失败 + 尝试准出应被拒绝"
MR_A4=$(create_mr_no_commercial "A4")
if [ -z "$MR_A4" ]; then print_failure "创建MR失败"; exit 1; fi
CREATED_MR_IDS+=("$MR_A4")

REVIEW_A4=$(get_main_review_id "$MR_A4")
submit_main_review "$REVIEW_A4" "MOUSE_REVIEW_APPROVED"
mock_jenkins_callback "$MR_A4" "fail" "编译失败" > /dev/null 2>&1

# 验证补丁集校验失败
STATUS_A4=$(get_mr_status "$MR_A4")
if [ "$STATUS_A4" = "MOUSE_PATCHSET_CHECK_FAIL" ]; then
  print_success "A4: 补丁集校验失败后MR状态为MOUSE_PATCHSET_CHECK_FAIL ✓"
else
  print_failure "A4: 预期MOUSE_PATCHSET_CHECK_FAIL，实际$STATUS_A4"
  exit 1
fi

# 尝试准出（应被拒绝）
MR_URL_A4=$(api_request "GET" "/mr/$MR_A4" "$TOKEN" | jq -r '.mrUrl // empty')
EXPORT_RESP_A4=$(create_export_version "ALL_ALLOWED" "[\"$MR_URL_A4\"]" "" "https://kirin-ci.hisi.huawei.com/#/report/version?build_id=mpfA4")
EXPORT_HTTP_A4=$(extract_http_code "$EXPORT_RESP_A4")
if [ "$EXPORT_HTTP_A4" = "400" ]; then
  print_success "A4: 补丁集校验失败时准出被拒绝(400) ✓"
else
  print_failure "A4: 预期准出被拒绝400，实际HTTP=$EXPORT_HTTP_A4"
  exit 1
fi

echo ""

# ---------- A5: 评审拒绝 + Jenkins回调被拦截 ----------
print_step "A5" "无商分 + 评审拒绝 + Jenkins回调应被拦截"
MR_A5=$(create_mr_no_commercial "A5")
if [ -z "$MR_A5" ]; then print_failure "创建MR失败"; exit 1; fi
CREATED_MR_IDS+=("$MR_A5")

REVIEW_A5=$(get_main_review_id "$MR_A5")
submit_main_review "$REVIEW_A5" "MOUSE_REVIEW_REJECTED"

# 验证MR状态为拒绝
STATUS_A5=$(get_mr_status "$MR_A5")
if [ "$STATUS_A5" = "MOUSE_REVIEW_REJECTED" ]; then
  print_success "A5: 主干评审拒绝后MR状态为MOUSE_REVIEW_REJECTED ✓"
else
  print_failure "A5: 预期MOUSE_REVIEW_REJECTED，实际$STATUS_A5"
  exit 1
fi

# Jenkins回调应被拦截
JENKINS_RESP_A5=$(mock_jenkins_callback "$MR_A5" "pass")
JENKINS_HTTP_A5=$(extract_http_code "$JENKINS_RESP_A5")
if [ "$JENKINS_HTTP_A5" = "400" ]; then
  print_success "A5: 评审拒绝后Jenkins回调被拦截(400) ✓"
else
  print_failure "A5: 预期Jenkins回调被拦截400，实际HTTP=$JENKINS_HTTP_A5"
  exit 1
fi

# 尝试准出应被拒绝
MR_URL_A5=$(api_request "GET" "/mr/$MR_A5" "$TOKEN" | jq -r '.mrUrl // empty')
EXPORT_RESP_A5=$(create_export_version "ALL_ALLOWED" "[\"$MR_URL_A5\"]" "" "https://kirin-ci.hisi.huawei.com/#/report/version?build_id=mpfA5")
EXPORT_HTTP_A5=$(extract_http_code "$EXPORT_RESP_A5")
if [ "$EXPORT_HTTP_A5" = "400" ]; then
  print_success "A5: 评审拒绝后准出被拒绝(400) ✓"
else
  print_failure "A5: 预期准出被拒绝400，实际HTTP=$EXPORT_HTTP_A5"
  exit 1
fi

echo ""

# ---------- A6: 仅带小白鼠 + 补丁集校验通过 + 全部准出 ----------
print_step "A6" "无商分 + 仅带小白鼠 + 补丁集通过 + 全部准出"
MR_A6=$(create_mr_no_commercial "A6")
if [ -z "$MR_A6" ]; then print_failure "创建MR失败"; exit 1; fi
CREATED_MR_IDS+=("$MR_A6")

REVIEW_A6=$(get_main_review_id "$MR_A6")
submit_main_review "$REVIEW_A6" "REVIEW_WITH_MOUSE_ONLY"
mock_jenkins_callback "$MR_A6" "pass" > /dev/null 2>&1

STATUS_A6_CHECK=$(get_mr_status "$MR_A6")
if [ "$STATUS_A6_CHECK" = "MOUSE_PATCHSET_CHECK_PASS" ]; then
  print_success "A6: 仅带小白鼠后补丁集校验通过，MR状态为MOUSE_PATCHSET_CHECK_PASS ✓"
else
  print_failure "A6: 预期MOUSE_PATCHSET_CHECK_PASS，实际$STATUS_A6_CHECK"
  exit 1
fi

MR_URL_A6=$(api_request "GET" "/mr/$MR_A6" "$TOKEN" | jq -r '.mrUrl // empty')
EXPORT_RESP_A6=$(create_export_version "ALL_ALLOWED" "[\"$MR_URL_A6\"]" "" "https://kirin-ci.hisi.huawei.com/#/report/version?build_id=mpfA6")
EXPORT_HTTP_A6=$(extract_http_code "$EXPORT_RESP_A6")
if [ "$EXPORT_HTTP_A6" != "200" ] && [ "$EXPORT_HTTP_A6" != "201" ]; then
  print_failure "A6: 准出创建失败 HTTP=$EXPORT_HTTP_A6"
  exit 1
fi

STATUS_A6=$(get_mr_status "$MR_A6")
if [ "$STATUS_A6" = "MOUSE_RELEASE_APPROVED" ]; then
  print_success "A6: 全部准出后MR状态为MOUSE_RELEASE_APPROVED ✓"
else
  print_failure "A6: 预期MOUSE_RELEASE_APPROVED，实际$STATUS_A6"
  exit 1
fi

# 验证无商分评审
COMM_COUNT_A6=$(get_commercial_review_count "$MR_A6")
if [ "$COMM_COUNT_A6" = "0" ]; then
  print_success "A6: 仅带小白鼠不创建商分评审 ✓"
else
  print_failure "A6: 不应有商分评审，实际$COMM_COUNT_A6"
  exit 1
fi

echo ""

# ---------- A7: 仅带小白鼠 + 补丁集校验通过 + 全部拒绝 ----------
print_step "A7" "无商分 + 仅带小白鼠 + 补丁集通过 + 全部拒绝"
MR_A7=$(create_mr_no_commercial "A7")
if [ -z "$MR_A7" ]; then print_failure "创建MR失败"; exit 1; fi
CREATED_MR_IDS+=("$MR_A7")

REVIEW_A7=$(get_main_review_id "$MR_A7")
submit_main_review "$REVIEW_A7" "REVIEW_WITH_MOUSE_ONLY"
mock_jenkins_callback "$MR_A7" "pass" > /dev/null 2>&1

MR_URL_A7=$(api_request "GET" "/mr/$MR_A7" "$TOKEN" | jq -r '.mrUrl // empty')
EXPORT_RESP_A7=$(create_export_version "ALL_REJECTED" "" "[\"$MR_URL_A7\"]" "https://kirin-ci.hisi.huawei.com/#/report/version?build_id=mpfA7")
EXPORT_HTTP_A7=$(extract_http_code "$EXPORT_RESP_A7")
if [ "$EXPORT_HTTP_A7" != "200" ] && [ "$EXPORT_HTTP_A7" != "201" ]; then
  print_failure "A7: 准出创建失败 HTTP=$EXPORT_HTTP_A7"
  exit 1
fi

STATUS_A7=$(get_mr_status "$MR_A7")
if [ "$STATUS_A7" = "MOUSE_RELEASE_REJECTED" ]; then
  print_success "A7: 全部拒绝后MR状态为MOUSE_RELEASE_REJECTED ✓"
else
  print_failure "A7: 预期MOUSE_RELEASE_REJECTED，实际$STATUS_A7"
  exit 1
fi

echo ""

# ---------- A8: 仅带小白鼠 + 补丁集校验失败 + 尝试准出 ----------
print_step "A8" "无商分 + 仅带小白鼠 + 补丁集失败 + 尝试准出应被拒绝"
MR_A8=$(create_mr_no_commercial "A8")
if [ -z "$MR_A8" ]; then print_failure "创建MR失败"; exit 1; fi
CREATED_MR_IDS+=("$MR_A8")

REVIEW_A8=$(get_main_review_id "$MR_A8")
submit_main_review "$REVIEW_A8" "REVIEW_WITH_MOUSE_ONLY"
mock_jenkins_callback "$MR_A8" "fail" "编译失败" > /dev/null 2>&1

STATUS_A8=$(get_mr_status "$MR_A8")
if [ "$STATUS_A8" = "MOUSE_PATCHSET_CHECK_FAIL" ]; then
  print_success "A8: 仅带小白鼠后补丁集校验失败，MR状态为MOUSE_PATCHSET_CHECK_FAIL ✓"
else
  print_failure "A8: 预期MOUSE_PATCHSET_CHECK_FAIL，实际$STATUS_A8"
  exit 1
fi

MR_URL_A8=$(api_request "GET" "/mr/$MR_A8" "$TOKEN" | jq -r '.mrUrl // empty')
EXPORT_RESP_A8=$(create_export_version "ALL_ALLOWED" "[\"$MR_URL_A8\"]" "" "https://kirin-ci.hisi.huawei.com/#/report/version?build_id=mpfA8")
EXPORT_HTTP_A8=$(extract_http_code "$EXPORT_RESP_A8")
if [ "$EXPORT_HTTP_A8" = "400" ]; then
  print_success "A8: 补丁集校验失败时准出被拒绝(400) ✓"
else
  print_failure "A8: 预期准出被拒绝400，实际HTTP=$EXPORT_HTTP_A8"
  exit 1
fi

echo ""

# =============================================================================
# 场景组B: 有商分分支
# =============================================================================
echo "========================================="
echo "场景组B: 有商分分支"
echo "========================================="

if [ -z "$COMMERCIAL_BRANCH_ID" ] || [ "$COMMERCIAL_BRANCH_ID" = "null" ]; then
  print_info "无可用商分分支，跳过场景组B"
else

  # ---------- B1: 评审通过 + 补丁集通过 + 全部准出 → 创建商分评审 ----------
  print_step "B1" "有商分 + 评审通过 + 补丁集通过 + 全部准出 → 商分待评审"
  MR_B1=$(create_mr_with_commercial "B1")
  if [ -z "$MR_B1" ]; then print_failure "创建MR失败"; exit 1; fi
  CREATED_MR_IDS+=("$MR_B1")

  REVIEW_B1=$(get_main_review_id "$MR_B1")
  submit_main_review "$REVIEW_B1" "MOUSE_REVIEW_APPROVED"
  mock_jenkins_callback "$MR_B1" "pass" > /dev/null 2>&1

  MR_URL_B1=$(api_request "GET" "/mr/$MR_B1" "$TOKEN" | jq -r '.mrUrl // empty')
  EXPORT_RESP_B1=$(create_export_version "ALL_ALLOWED" "[\"$MR_URL_B1\"]" "" "https://kirin-ci.hisi.huawei.com/#/report/version?build_id=mpfB1")
  EXPORT_HTTP_B1=$(extract_http_code "$EXPORT_RESP_B1")
  if [ "$EXPORT_HTTP_B1" != "200" ] && [ "$EXPORT_HTTP_B1" != "201" ]; then
    print_failure "B1: 准出创建失败 HTTP=$EXPORT_HTTP_B1"
    exit 1
  fi

  STATUS_B1=$(get_mr_status "$MR_B1")
  if [ "$STATUS_B1" = "COMMERCIAL_PENDING" ]; then
    print_success "B1: 全部准出后MR状态为COMMERCIAL_PENDING ✓"
  else
    print_failure "B1: 预期COMMERCIAL_PENDING，实际$STATUS_B1"
    exit 1
  fi

  COMM_COUNT_B1=$(get_commercial_review_count "$MR_B1")
  if [ "$COMM_COUNT_B1" -gt 0 ]; then
    print_success "B1: 商分评审已自动创建，数量=$COMM_COUNT_B1 ✓"
  else
    print_failure "B1: 应有商分评审，实际$COMM_COUNT_B1"
    exit 1
  fi

  echo ""

  # ---------- B2: 评审通过 + 补丁集通过 + 部分准出 ----------
  print_step "B2" "有商分 + 评审通过 + 补丁集通过 + 部分准出"
  MR_B2=$(create_mr_with_commercial "B2")
  if [ -z "$MR_B2" ]; then print_failure "创建MR失败"; exit 1; fi
  CREATED_MR_IDS+=("$MR_B2")

  REVIEW_B2=$(get_main_review_id "$MR_B2")
  submit_main_review "$REVIEW_B2" "MOUSE_REVIEW_APPROVED"
  mock_jenkins_callback "$MR_B2" "pass" > /dev/null 2>&1

  # 额外创建一个有商分的MR用于部分准出的拒绝方
  MR_B2_EXTRA=$(create_mr_with_commercial "B2E")
  CREATED_MR_IDS+=("$MR_B2_EXTRA")
  REVIEW_B2E=$(get_main_review_id "$MR_B2_EXTRA")
  submit_main_review "$REVIEW_B2E" "MOUSE_REVIEW_APPROVED"
  mock_jenkins_callback "$MR_B2_EXTRA" "pass" > /dev/null 2>&1

  MR_URL_B2=$(api_request "GET" "/mr/$MR_B2" "$TOKEN" | jq -r '.mrUrl // empty')
  MR_URL_B2E=$(api_request "GET" "/mr/$MR_B2_EXTRA" "$TOKEN" | jq -r '.mrUrl // empty')
  EXPORT_RESP_B2=$(create_export_version "PARTIAL_ALLOWED" "[\"$MR_URL_B2\"]" "[\"$MR_URL_B2E\"]" "https://kirin-ci.hisi.huawei.com/#/report/version?build_id=mpfB2")
  EXPORT_HTTP_B2=$(extract_http_code "$EXPORT_RESP_B2")
  if [ "$EXPORT_HTTP_B2" != "200" ] && [ "$EXPORT_HTTP_B2" != "201" ]; then
    print_failure "B2: 准出创建失败 HTTP=$EXPORT_HTTP_B2"
    exit 1
  fi

  STATUS_B2=$(get_mr_status "$MR_B2")
  # 部分准出时被允许的MR（有商分）→ 先设为MOUSE_RELEASE_APPROVED，然后创建商分评审后变为COMMERCIAL_PENDING
  if [ "$STATUS_B2" = "COMMERCIAL_PENDING" ]; then
    print_success "B2: 部分准出后被允许MR状态为COMMERCIAL_PENDING（已创建商分评审）✓"
  else
    print_failure "B2: 预期COMMERCIAL_PENDING，实际$STATUS_B2"
    exit 1
  fi

  # 验证部分准出时也创建了商分评审
  COMM_COUNT_B2=$(get_commercial_review_count "$MR_B2")
  if [ "$COMM_COUNT_B2" -gt 0 ]; then
    print_success "B2: 部分准出时商分评审已自动创建，数量=$COMM_COUNT_B2 ✓"
  else
    print_failure "B2: 部分准出时应有商分评审，实际$COMM_COUNT_B2"
    exit 1
  fi

  echo ""

  # ---------- B3: 评审通过 + 补丁集通过 + 全部拒绝 ----------
  print_step "B3" "有商分 + 评审通过 + 补丁集通过 + 全部拒绝"
  MR_B3=$(create_mr_with_commercial "B3")
  if [ -z "$MR_B3" ]; then print_failure "创建MR失败"; exit 1; fi
  CREATED_MR_IDS+=("$MR_B3")

  REVIEW_B3=$(get_main_review_id "$MR_B3")
  submit_main_review "$REVIEW_B3" "MOUSE_REVIEW_APPROVED"
  mock_jenkins_callback "$MR_B3" "pass" > /dev/null 2>&1

  MR_URL_B3=$(api_request "GET" "/mr/$MR_B3" "$TOKEN" | jq -r '.mrUrl // empty')
  EXPORT_RESP_B3=$(create_export_version "ALL_REJECTED" "" "[\"$MR_URL_B3\"]" "https://kirin-ci.hisi.huawei.com/#/report/version?build_id=mpfB3")
  EXPORT_HTTP_B3=$(extract_http_code "$EXPORT_RESP_B3")
  if [ "$EXPORT_HTTP_B3" != "200" ] && [ "$EXPORT_HTTP_B3" != "201" ]; then
    print_failure "B3: 准出创建失败 HTTP=$EXPORT_HTTP_B3"
    exit 1
  fi

  STATUS_B3=$(get_mr_status "$MR_B3")
  if [ "$STATUS_B3" = "MOUSE_RELEASE_REJECTED" ]; then
    print_success "B3: 全部拒绝后MR状态为MOUSE_RELEASE_REJECTED ✓"
  else
    print_failure "B3: 预期MOUSE_RELEASE_REJECTED，实际$STATUS_B3"
    exit 1
  fi

  # 全部拒绝时不应创建商分评审
  COMM_COUNT_B3=$(get_commercial_review_count "$MR_B3")
  if [ "$COMM_COUNT_B3" = "0" ]; then
    print_success "B3: 全部拒绝时不创建商分评审 ✓"
  else
    print_failure "B3: 全部拒绝时不应创建商分评审，实际$COMM_COUNT_B3"
    exit 1
  fi

  echo ""

  # ---------- B4: 评审通过 + 补丁集校验失败 + 尝试准出 ----------
  print_step "B4" "有商分 + 评审通过 + 补丁集失败 + 尝试准出应被拒绝"
  MR_B4=$(create_mr_with_commercial "B4")
  if [ -z "$MR_B4" ]; then print_failure "创建MR失败"; exit 1; fi
  CREATED_MR_IDS+=("$MR_B4")

  REVIEW_B4=$(get_main_review_id "$MR_B4")
  submit_main_review "$REVIEW_B4" "MOUSE_REVIEW_APPROVED"
  mock_jenkins_callback "$MR_B4" "fail" "编译失败" > /dev/null 2>&1

  STATUS_B4=$(get_mr_status "$MR_B4")
  if [ "$STATUS_B4" = "MOUSE_PATCHSET_CHECK_FAIL" ]; then
    print_success "B4: 补丁集校验失败后MR状态为MOUSE_PATCHSET_CHECK_FAIL ✓"
  else
    print_failure "B4: 预期MOUSE_PATCHSET_CHECK_FAIL，实际$STATUS_B4"
    exit 1
  fi

  MR_URL_B4=$(api_request "GET" "/mr/$MR_B4" "$TOKEN" | jq -r '.mrUrl // empty')
  EXPORT_RESP_B4=$(create_export_version "ALL_ALLOWED" "[\"$MR_URL_B4\"]" "" "https://kirin-ci.hisi.huawei.com/#/report/version?build_id=mpfB4")
  EXPORT_HTTP_B4=$(extract_http_code "$EXPORT_RESP_B4")
  if [ "$EXPORT_HTTP_B4" = "400" ]; then
    print_success "B4: 补丁集校验失败时准出被拒绝(400) ✓"
  else
    print_failure "B4: 预期准出被拒绝400，实际HTTP=$EXPORT_HTTP_B4"
    exit 1
  fi

  echo ""

  # ---------- B5: 评审拒绝 + Jenkins回调被拦截 ----------
  print_step "B5" "有商分 + 评审拒绝 + Jenkins回调应被拦截"
  MR_B5=$(create_mr_with_commercial "B5")
  if [ -z "$MR_B5" ]; then print_failure "创建MR失败"; exit 1; fi
  CREATED_MR_IDS+=("$MR_B5")

  REVIEW_B5=$(get_main_review_id "$MR_B5")
  submit_main_review "$REVIEW_B5" "MOUSE_REVIEW_REJECTED"

  JENKINS_RESP_B5=$(mock_jenkins_callback "$MR_B5" "pass")
  JENKINS_HTTP_B5=$(extract_http_code "$JENKINS_RESP_B5")
  if [ "$JENKINS_HTTP_B5" = "400" ]; then
    print_success "B5: 评审拒绝后Jenkins回调被拦截(400) ✓"
  else
    print_failure "B5: 预期Jenkins回调被拦截400，实际HTTP=$JENKINS_HTTP_B5"
    exit 1
  fi

  echo ""

  # ---------- B6: 仅带小白鼠 + 补丁集通过 + 全部准出（不创建商分评审） ----------
  print_step "B6" "有商分 + 仅带小白鼠 + 补丁集通过 + 全部准出 → 不创建商分评审"
  MR_B6=$(create_mr_with_commercial "B6")
  if [ -z "$MR_B6" ]; then print_failure "创建MR失败"; exit 1; fi
  CREATED_MR_IDS+=("$MR_B6")

  REVIEW_B6=$(get_main_review_id "$MR_B6")
  submit_main_review "$REVIEW_B6" "REVIEW_WITH_MOUSE_ONLY"
  mock_jenkins_callback "$MR_B6" "pass" > /dev/null 2>&1

  MR_URL_B6=$(api_request "GET" "/mr/$MR_B6" "$TOKEN" | jq -r '.mrUrl // empty')
  EXPORT_RESP_B6=$(create_export_version "ALL_ALLOWED" "[\"$MR_URL_B6\"]" "" "https://kirin-ci.hisi.huawei.com/#/report/version?build_id=mpfB6")
  EXPORT_HTTP_B6=$(extract_http_code "$EXPORT_RESP_B6")
  if [ "$EXPORT_HTTP_B6" != "200" ] && [ "$EXPORT_HTTP_B6" != "201" ]; then
    print_failure "B6: 准出创建失败 HTTP=$EXPORT_HTTP_B6"
    exit 1
  fi

  STATUS_B6=$(get_mr_status "$MR_B6")
  if [ "$STATUS_B6" = "MOUSE_RELEASE_APPROVED" ]; then
    print_success "B6: 全部准出后MR状态为MOUSE_RELEASE_APPROVED ✓"
  else
    print_failure "B6: 预期MOUSE_RELEASE_APPROVED，实际$STATUS_B6"
    exit 1
  fi

  COMM_COUNT_B6=$(get_commercial_review_count "$MR_B6")
  if [ "$COMM_COUNT_B6" = "0" ]; then
    print_success "B6: 仅带小白鼠时不创建商分评审 ✓"
  else
    print_failure "B6: 仅带小白鼠不应创建商分评审，实际$COMM_COUNT_B6"
    exit 1
  fi

  echo ""

  # ---------- B7: 仅带小白鼠 + 补丁集校验失败 + 尝试准出 ----------
  print_step "B7" "有商分 + 仅带小白鼠 + 补丁集失败 + 尝试准出应被拒绝"
  MR_B7=$(create_mr_with_commercial "B7")
  if [ -z "$MR_B7" ]; then print_failure "创建MR失败"; exit 1; fi
  CREATED_MR_IDS+=("$MR_B7")

  REVIEW_B7=$(get_main_review_id "$MR_B7")
  submit_main_review "$REVIEW_B7" "REVIEW_WITH_MOUSE_ONLY"
  mock_jenkins_callback "$MR_B7" "fail" "编译失败" > /dev/null 2>&1

  STATUS_B7=$(get_mr_status "$MR_B7")
  if [ "$STATUS_B7" = "MOUSE_PATCHSET_CHECK_FAIL" ]; then
    print_success "B7: 仅带小白鼠后补丁集校验失败，MR状态为MOUSE_PATCHSET_CHECK_FAIL ✓"
  else
    print_failure "B7: 预期MOUSE_PATCHSET_CHECK_FAIL，实际$STATUS_B7"
    exit 1
  fi

  MR_URL_B7=$(api_request "GET" "/mr/$MR_B7" "$TOKEN" | jq -r '.mrUrl // empty')
  EXPORT_RESP_B7=$(create_export_version "ALL_ALLOWED" "[\"$MR_URL_B7\"]" "" "https://kirin-ci.hisi.huawei.com/#/report/version?build_id=mpfB7")
  EXPORT_HTTP_B7=$(extract_http_code "$EXPORT_RESP_B7")
  if [ "$EXPORT_HTTP_B7" = "400" ]; then
    print_success "B7: 补丁集校验失败时准出被拒绝(400) ✓"
  else
    print_failure "B7: 预期准出被拒绝400，实际HTTP=$EXPORT_HTTP_B7"
    exit 1
  fi

  echo ""
fi

# =============================================================================
# 场景组C: 边界与异常场景
# =============================================================================
echo "========================================="
echo "场景组C: 边界与异常场景"
echo "========================================="

# ---------- C1: Jenkins回调非法result参数 ----------
print_step "C1" "Jenkins回调非法result参数应返回400"
MR_C1=$(create_mr_no_commercial "C1")
CREATED_MR_IDS+=("$MR_C1")
REVIEW_C1=$(get_main_review_id "$MR_C1")
submit_main_review "$REVIEW_C1" "MOUSE_REVIEW_APPROVED"

MR_URL_C1=$(api_request "GET" "/mr/$MR_C1" "$TOKEN" | jq -r '.mrUrl // empty')
CHANGE_ID_C1=$(echo "$MR_URL_C1" | sed 's/.*change_id=//')
JENKINS_RESP_C1=$(api_request_with_status "POST" "/jenkins/patchset-check-result" "" "{\"change_id\":\"$CHANGE_ID_C1\",\"result\":\"invalid\"}")
JENKINS_HTTP_C1=$(extract_http_code "$JENKINS_RESP_C1")
if [ "$JENKINS_HTTP_C1" = "400" ]; then
  print_success "C1: 非法result参数返回400 ✓"
else
  print_failure "C1: 预期400，实际HTTP=$JENKINS_HTTP_C1"
  exit 1
fi

echo ""

# ---------- C2: Jenkins回调fail时缺少reason ----------
print_step "C2" "Jenkins回调fail时缺少reason应返回400"
MR_C2=$(create_mr_no_commercial "C2")
CREATED_MR_IDS+=("$MR_C2")
REVIEW_C2=$(get_main_review_id "$MR_C2")
submit_main_review "$REVIEW_C2" "MOUSE_REVIEW_APPROVED"

MR_URL_C2=$(api_request "GET" "/mr/$MR_C2" "$TOKEN" | jq -r '.mrUrl // empty')
CHANGE_ID_C2=$(echo "$MR_URL_C2" | sed 's/.*change_id=//')
JENKINS_RESP_C2=$(api_request_with_status "POST" "/jenkins/patchset-check-result" "" "{\"change_id\":\"$CHANGE_ID_C2\",\"result\":\"fail\"}")
JENKINS_HTTP_C2=$(extract_http_code "$JENKINS_RESP_C2")
if [ "$JENKINS_HTTP_C2" = "400" ]; then
  print_success "C2: fail缺少reason返回400 ✓"
else
  print_failure "C2: 预期400，实际HTTP=$JENKINS_HTTP_C2"
  exit 1
fi

echo ""

# ---------- C3: 不存在的change_id回调返回404 ----------
print_step "C3" "不存在的change_id回调返回404"
JENKINS_RESP_C3=$(api_request_with_status "POST" "/jenkins/patchset-check-result" "" '{"change_id":"non-existent-change-id-12345","result":"pass"}')
JENKINS_HTTP_C3=$(extract_http_code "$JENKINS_RESP_C3")
if [ "$JENKINS_HTTP_C3" = "404" ]; then
  print_success "C3: 不存在的change_id返回404 ✓"
else
  print_failure "C3: 预期404，实际HTTP=$JENKINS_HTTP_C3"
  exit 1
fi

echo ""

print_test_passed "主干小白鼠补丁集校验流程端到端验证"
exit 0
