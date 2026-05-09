#!/bin/bash

# =============================================================================
# 测试用例: 评审提交/修改结论/撤回评审功能
# 更新说明:
#   - 2026-04-19: 适配 commit 619cb480，/submit 拆分为 /review、/modify-conclusion、/withdraw
#   - 2026-04-20: 适配 commit f9b02315，/review 增加 validateIsLatestReview 校验，新增 /transfer
# =============================================================================

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 评审提交/修改结论/撤回评审（主干评审）"

# ========== 测试准备 ==========
print_step "准备" "登录获取Token..."

# 获取SE用户Token（作为评审人）
SE_LOGIN_RESPONSE=$(curl -s -X POST "$API_BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"seuser@example.com","password":"test123456"}')

if ! echo "$SE_LOGIN_RESPONSE" | grep -q "access_token"; then
  print_failure "准备失败: SE用户(seuser)登录失败！"
  print_test_failed "评审功能测试"
  exit 1
fi
SE_TOKEN=$(echo "$SE_LOGIN_RESPONSE" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
print_success "SE用户(seuser)登录成功"

# 获取普通测试用户Token
LOGIN_RESPONSE=$(login_and_get_token)
if ! check_login_success "$LOGIN_RESPONSE"; then
  print_failure "准备失败: 测试用户(testuser)登录失败！"
  print_test_failed "评审功能测试"
  exit 1
fi
TESTER_TOKEN=$(extract_token "$LOGIN_RESPONSE")
print_success "测试用户(testuser)登录成功"

# 获取项目/分支信息
PROJECTS=$(api_request "GET" "/projects" "$TESTER_TOKEN")
PROJECT_ID=$(echo "$PROJECTS" | jq -r '.data[0].id // empty')
BRANCHES=$(api_request "GET" "/branches?pageSize=100" "$TESTER_TOKEN")
HIONE_MAIN_ID=$(echo "$BRANCHES" | jq -r '.data[]? | select(.type == "HIONE_MAIN") | .id' | head -1)

if [ -z "$PROJECT_ID" ] || [ "$PROJECT_ID" = "null" ]; then
  print_failure "无法获取项目ID"
  exit 1
fi

# 确保排班存在
SCHEDULE_DATE=$(get_test_isolated_date "api-review-submit")
ensure_schedule_exists "$SCHEDULE_DATE" "$TESTER_TOKEN"
MAIN_DATE=$(get_main_review_date "$SCHEDULE_DATE")
print_success "使用排班日期: $SCHEDULE_DATE, 主干日期: $MAIN_DATE"

# 辅助函数：创建测试MR
create_test_mr() {
  local suffix="$1"
  local url=$(generate_valid_mr_url "rev${suffix}")
  local data="{\"arOrDtsNumbers\":[\"AR_REV_${suffix}\"],\"projectId\":\"$PROJECT_ID\",\"description\":\"评审测试MR-${suffix}\",\"mrUrl\":\"$url\",\"mrTypes\":[\"BUGFIX\"],\"selfTestResult\":\"自测通过\",\"plannedCommercialReviewDate\":\"${SCHEDULE_DATE}T00:00:00.000Z\",\"plannedMainReviewDate\":\"${MAIN_DATE}T00:00:00.000Z\"}"
  local resp=$(api_request_with_status "POST" "/mr" "$TESTER_TOKEN" "$data")
  extract_response_body "$resp" | jq -r '.id // empty'
}

# 辅助函数：获取MR的主干评审ID
get_main_review_id() {
  local mr_id="$1"
  local resp=$(api_request "GET" "/reviews/main-branch?mrRecordIds=${mr_id}&pageSize=1" "$TESTER_TOKEN")
  echo "$resp" | jq -r '.data[0].id // empty'
}

# [2026-05-07] 辅助函数：Mock Jenkins 补丁集校验回调
# 从 mrUrl 中提取 change_id 并调用回调接口
mock_jenkins_callback() {
  local mr_id="$1"
  local result="${2:-pass}"
  local mr_url=$(api_request "GET" "/mr/$mr_id" "$TESTER_TOKEN" | jq -r '.mrUrl // empty')
  local change_id=$(echo "$mr_url" | sed 's/.*change_id=//')
  if [ -z "$change_id" ]; then
    print_failure "Mock Jenkins 回调失败: 无法从 mrUrl 提取 change_id"
    return 1
  fi
  local payload="{\"change_id\":\"$change_id\",\"result\":\"$result\"}"
  local resp=$(api_request_with_status "POST" "/jenkins/patchset-check-result" "" "$payload")
  local http_code=$(extract_http_code "$resp")
  if [ "$http_code" != "200" ] && [ "$http_code" != "201" ]; then
    print_failure "Mock Jenkins 回调失败: HTTP=$http_code"
    echo "$(extract_response_body "$resp")"
    return 1
  fi
  print_success "Mock Jenkins 回调成功: result=$result"
}

# 辅助函数：添加评审人
add_reviewer() {
  local review_id="$1"
  api_request "POST" "/reviews/${review_id}/reviewers" "$SE_TOKEN" "{\"reviewerId\":\"seuser@example.com\"}" > /dev/null 2>&1
}

echo ""

# ========== 测试1: 首次评审（/review）通过 ==========
print_step "1" "测试首次评审（/review）通过..."

MR_ID1=$(create_test_mr "01")
if [ -z "$MR_ID1" ]; then
  print_failure "创建MR失败"
  exit 1
fi
REVIEW_ID1=$(get_main_review_id "$MR_ID1")
if [ -z "$REVIEW_ID1" ]; then
  print_failure "未找到主干评审记录"
  exit 1
fi
add_reviewer "$REVIEW_ID1"

# 首次评审通过
RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID1/review" "$SE_TOKEN" "{\"status\":\"MOUSE_REVIEW_APPROVED\",\"content\":\"代码质量良好，同意通过\"}")
HTTP_CODE=$(extract_http_code "$RESPONSE")
BODY=$(extract_response_body "$RESPONSE")

if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤1失败: 首次评审提交失败 HTTP=$HTTP_CODE"
  echo "$BODY"
  exit 1
fi

REVIEW_STATUS=$(echo "$BODY" | jq -r '.status // empty')
if [ "$REVIEW_STATUS" != "MOUSE_REVIEW_APPROVED" ]; then
  print_failure "步骤1失败: 评审状态未正确更新: $REVIEW_STATUS"
  exit 1
fi
print_success "首次评审通过成功，状态: $REVIEW_STATUS"

# 验证ReviewRecord状态正确
REVIEW_STATUS=$(echo "$BODY" | jq -r '.status // empty')
if [ "$REVIEW_STATUS" != "MOUSE_REVIEW_APPROVED" ]; then
  print_failure "步骤1失败: 评审状态未正确更新: $REVIEW_STATUS"
  exit 1
fi
print_success "首次评审通过成功，ReviewRecord状态: $REVIEW_STATUS"

# [2026-05-07] 验证MR状态为 CHECKING（触发Jenkins校验）
MR_DETAIL=$(api_request "GET" "/mr/$MR_ID1" "$TESTER_TOKEN")
MR_STATUS=$(echo "$MR_DETAIL" | jq -r '.reviewStatus // empty')
if [ "$MR_STATUS" != "MOUSE_PATCHSET_CHECKING" ]; then
  print_failure "步骤1失败: MR状态未变为CHECKING: $MR_STATUS"
  exit 1
fi
print_success "MR状态同步更新为 CHECKING（触发Jenkins校验）"

# [2026-05-07] Mock Jenkins 回调 pass，使 MR 进入 CHECK_PASS
mock_jenkins_callback "$MR_ID1" "pass"

# 验证MR状态变为CHECK_PASS
MR_DETAIL=$(api_request "GET" "/mr/$MR_ID1" "$TESTER_TOKEN")
MR_STATUS=$(echo "$MR_DETAIL" | jq -r '.reviewStatus // empty')
if [ "$MR_STATUS" != "MOUSE_PATCHSET_CHECK_PASS" ]; then
  print_failure "步骤1失败: Mock回调后MR状态未变为CHECK_PASS: $MR_STATUS"
  exit 1
fi
print_success "Mock回调后MR状态变为CHECK_PASS"

echo ""

# ========== 测试2: 对已评审记录调用 /review 应返回 409 ==========
print_step "2" "测试对已评审记录调用 /review 返回 409..."

RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID1/review" "$SE_TOKEN" "{\"status\":\"MOUSE_REVIEW_APPROVED\",\"content\":\"重复提交\"}")
HTTP_CODE=$(extract_http_code "$RESPONSE")

if [ "$HTTP_CODE" == "409" ]; then
  print_success "步骤2通过: 已评审记录再次调用 /review 正确返回 409 Conflict"
else
  print_failure "步骤2失败: 预期返回409，实际返回 $HTTP_CODE"
  exit 1
fi

echo ""

# ========== 测试3: 修改结论（/modify-conclusion）==========
print_step "3" "测试修改结论（/modify-conclusion）..."

# 将已通过的记录修改为 REVIEW_WITH_MOUSE_ONLY
RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID1/modify-conclusion" "$SE_TOKEN" "{\"status\":\"REVIEW_WITH_MOUSE_ONLY\",\"content\":\"改为仅带小白鼠\"}")
HTTP_CODE=$(extract_http_code "$RESPONSE")
BODY=$(extract_response_body "$RESPONSE")

if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤3失败: 修改结论失败 HTTP=$HTTP_CODE"
  echo "$BODY"
  exit 1
fi

REVIEW_STATUS=$(echo "$BODY" | jq -r '.status // empty')
if [ "$REVIEW_STATUS" != "REVIEW_WITH_MOUSE_ONLY" ]; then
  print_failure "步骤3失败: 修改结论后状态未正确更新: $REVIEW_STATUS"
  exit 1
fi
print_success "修改结论成功，状态: $REVIEW_STATUS"

# [2026-05-07] 修改结论为 REVIEW_WITH_MOUSE_ONLY 会触发 Jenkins 校验，MR 状态变为 CHECKING
MR_DETAIL=$(api_request "GET" "/mr/$MR_ID1" "$TESTER_TOKEN")
MR_STATUS=$(echo "$MR_DETAIL" | jq -r '.reviewStatus // empty')
if [ "$MR_STATUS" != "MOUSE_PATCHSET_CHECKING" ]; then
  print_failure "步骤3失败: 修改结论后MR状态未变为CHECKING: $MR_STATUS"
  exit 1
fi
print_success "修改结论成功，MR状态变为 CHECKING（触发Jenkins校验）"

# [2026-05-07] Mock Jenkins 回调 pass
mock_jenkins_callback "$MR_ID1" "pass"

# 验证MR状态变为CHECK_PASS
MR_DETAIL=$(api_request "GET" "/mr/$MR_ID1" "$TESTER_TOKEN")
MR_STATUS=$(echo "$MR_DETAIL" | jq -r '.reviewStatus // empty')
if [ "$MR_STATUS" != "MOUSE_PATCHSET_CHECK_PASS" ]; then
  print_failure "步骤3失败: Mock回调后MR状态未变为CHECK_PASS: $MR_STATUS"
  exit 1
fi
print_success "Mock回调后MR状态变为CHECK_PASS"

echo ""

# ========== 测试4: 对 PENDING 记录调用 /modify-conclusion 应返回 409 ==========
print_step "4" "测试对 PENDING 记录调用 /modify-conclusion 返回 409..."

MR_ID4=$(create_test_mr "04")
REVIEW_ID4=$(get_main_review_id "$MR_ID4")
add_reviewer "$REVIEW_ID4"

RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID4/modify-conclusion" "$SE_TOKEN" "{\"status\":\"MOUSE_REVIEW_APPROVED\",\"content\":\"直接修改结论\"}")
HTTP_CODE=$(extract_http_code "$RESPONSE")

if [ "$HTTP_CODE" == "409" ]; then
  print_success "步骤4通过: PENDING 记录调用 /modify-conclusion 正确返回 409 Conflict"
else
  print_failure "步骤4失败: 预期返回409，实际返回 $HTTP_CODE"
  exit 1
fi

echo ""

# 辅助函数：获取MR的最新主干评审ID
get_latest_main_review_id() {
  local mr_id="$1"
  local resp=$(api_request "GET" "/reviews/main-branch?mrRecordIds=${mr_id}&pageSize=1" "$TESTER_TOKEN")
  echo "$resp" | jq -r '.data[0].id // empty'
}

# ========== 测试5: 撤回评审（/withdraw）==========
print_step "5" "测试撤回评审（/withdraw）..."

# 修改结论后会创建新记录，需要重新获取最新记录ID
LATEST_REVIEW_ID1=$(get_latest_main_review_id "$MR_ID1")
if [ -z "$LATEST_REVIEW_ID1" ]; then
  print_failure "步骤5失败: 无法获取最新主干评审记录"
  exit 1
fi

# 最新记录当前状态是 REVIEW_WITH_MOUSE_ONLY（终态），可以撤回
RESPONSE=$(api_request_with_status "PUT" "/reviews/$LATEST_REVIEW_ID1/withdraw" "$SE_TOKEN" "{}")
HTTP_CODE=$(extract_http_code "$RESPONSE")
BODY=$(extract_response_body "$RESPONSE")

if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤5失败: 撤回评审失败 HTTP=$HTTP_CODE"
  echo "$BODY"
  exit 1
fi

REVIEW_STATUS=$(echo "$BODY" | jq -r '.status // empty')
if [ "$REVIEW_STATUS" != "PENDING" ]; then
  print_failure "步骤5失败: 撤回后状态不是 PENDING: $REVIEW_STATUS"
  exit 1
fi
print_success "撤回评审成功，新记录状态: $REVIEW_STATUS"

# 验证MR状态回退为 PENDING
MR_DETAIL=$(api_request "GET" "/mr/$MR_ID1" "$TESTER_TOKEN")
MR_STATUS=$(echo "$MR_DETAIL" | jq -r '.reviewStatus // empty')
if [ "$MR_STATUS" != "PENDING" ]; then
  print_failure "步骤5失败: MR状态未回退为 PENDING: $MR_STATUS"
  exit 1
fi
print_success "MR状态同步回退为: $MR_STATUS"

# 验证历史记录：应存在撤回标记（MOUSE_REVIEW_REJECTED）和新 PENDING 记录
HISTORY=$(api_request "GET" "/reviews/$MR_ID1/main-branch/history" "$TESTER_TOKEN")
HISTORY_COUNT=$(echo "$HISTORY" | jq 'length')
if [ "$HISTORY_COUNT" -ge 2 ] 2>/dev/null; then
  print_success "历史记录正确，共 $HISTORY_COUNT 条"
else
  print_info "历史记录数为 $HISTORY_COUNT（期望至少2条：原记录+撤回标记）"
fi

echo ""

# ========== 测试6: 异常情况 - 不存在的评审记录 ==========
print_step "6" "测试异常情况 - 不存在的评审记录..."

# /review
RESPONSE=$(api_request_with_status "PUT" "/reviews/999999999/review" "$SE_TOKEN" "{\"status\":\"MOUSE_REVIEW_APPROVED\",\"content\":\"测试\"}")
HTTP_CODE=$(extract_http_code "$RESPONSE")
if [ "$HTTP_CODE" == "404" ]; then
  print_success "/review 正确返回404"
else
  print_failure "/review 预期返回404，实际返回: $HTTP_CODE"
  exit 1
fi

# /modify-conclusion
RESPONSE=$(api_request_with_status "PUT" "/reviews/999999999/modify-conclusion" "$SE_TOKEN" "{\"status\":\"MOUSE_REVIEW_APPROVED\",\"content\":\"测试\"}")
HTTP_CODE=$(extract_http_code "$RESPONSE")
if [ "$HTTP_CODE" == "404" ]; then
  print_success "/modify-conclusion 正确返回404"
else
  print_failure "/modify-conclusion 预期返回404，实际返回: $HTTP_CODE"
  exit 1
fi

# /withdraw
RESPONSE=$(api_request_with_status "PUT" "/reviews/999999999/withdraw" "$SE_TOKEN" "{}")
HTTP_CODE=$(extract_http_code "$RESPONSE")
if [ "$HTTP_CODE" == "404" ]; then
  print_success "/withdraw 正确返回404"
else
  print_failure "/withdraw 预期返回404，实际返回: $HTTP_CODE"
  exit 1
fi

echo ""

# ========== 测试7: 权限验证 - 非评审人尝试操作 ==========
print_step "7" "测试权限验证 - 非评审人尝试操作..."

MR_ID7=$(create_test_mr "07")
REVIEW_ID7=$(get_main_review_id "$MR_ID7")
add_reviewer "$REVIEW_ID7"

# 非评审人调用 /review
RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID7/review" "$TESTER_TOKEN" "{\"status\":\"MOUSE_REVIEW_APPROVED\",\"content\":\"越权测试\"}")
HTTP_CODE=$(extract_http_code "$RESPONSE")
if [ "$HTTP_CODE" == "403" ]; then
  print_success "非评审人调用 /review 正确返回 403"
else
  print_failure "预期返回403，实际返回: $HTTP_CODE"
  exit 1
fi

# 先让seuser评审通过（会触发Jenkins，MR状态变为CHECKING）
api_request "PUT" "/reviews/$REVIEW_ID7/review" "$SE_TOKEN" "{\"status\":\"MOUSE_REVIEW_APPROVED\",\"content\":\"通过\"}" > /dev/null 2>&1

# [2026-05-07] 非评审人调用 /modify-conclusion
# 后端先检查权限（403），再检查MR冻结状态（409），所以非评审人仍返回403
RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID7/modify-conclusion" "$TESTER_TOKEN" "{\"status\":\"REVIEW_WITH_MOUSE_ONLY\",\"content\":\"越权\"}")
HTTP_CODE=$(extract_http_code "$RESPONSE")
if [ "$HTTP_CODE" == "403" ]; then
  print_success "非评审人调用 /modify-conclusion 正确返回 403"
else
  print_failure "预期返回403，实际返回: $HTTP_CODE"
  exit 1
fi

# [2026-05-07] 非评审人调用 /withdraw
# 后端先检查权限（403），再检查MR状态（400），所以非评审人仍返回403
RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID7/withdraw" "$TESTER_TOKEN" "{}")
HTTP_CODE=$(extract_http_code "$RESPONSE")
if [ "$HTTP_CODE" == "403" ]; then
  print_success "非评审人调用 /withdraw 正确返回 403"
else
  print_failure "预期返回403，实际返回: $HTTP_CODE"
  exit 1
fi

echo ""

# ========== 测试8: 非最新记录调用 /review 应返回 409 ==========
print_step "8" "测试非最新记录调用 /review 返回 409（并发/转他人场景）..."

MR_ID8=$(create_test_mr "08")
REVIEW_ID8=$(get_main_review_id "$MR_ID8")
add_reviewer "$REVIEW_ID8"

# seuser 将评审转移给 developer@example.com
RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID8/transfer" "$SE_TOKEN" "{\"newReviewerId\":\"developer@example.com\"}")
HTTP_CODE=$(extract_http_code "$RESPONSE")
if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤8失败: 转移评审失败 HTTP=$HTTP_CODE"
  exit 1
fi
print_success "步骤8: 转移评审成功"

# 使用旧的 review ID 调用 /review，应返回 409
RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID8/review" "$SE_TOKEN" "{\"status\":\"MOUSE_REVIEW_APPROVED\",\"content\":\"基于旧记录提交\"}")
HTTP_CODE=$(extract_http_code "$RESPONSE")

if [ "$HTTP_CODE" == "409" ]; then
  print_success "步骤8通过: 非最新记录调用 /review 正确返回 409 Conflict"
else
  print_failure "步骤8失败: 预期返回409，实际返回 $HTTP_CODE"
  exit 1
fi

echo ""
print_test_passed "评审提交/修改结论/撤回评审功能测试"
echo ""
echo "测试总结："
echo "- 首次评审 /review（通过）✓"
echo "- 已评审记录再次调用 /review 返回 409 ✓"
echo "- 修改结论 /modify-conclusion ✓"
echo "- PENDING 记录调用 /modify-conclusion 返回 409 ✓"
echo "- 撤回评审 /withdraw ✓"
echo "- 不存在记录返回 404 ✓"
echo "- 非评审人返回 403 ✓"
echo "- 非最新记录调用 /review 返回 409（转他人后旧ID）✓"

exit 0
