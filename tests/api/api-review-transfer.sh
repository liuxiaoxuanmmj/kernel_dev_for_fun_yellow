#!/bin/bash

# =============================================================================
# 测试用例: 转他人评审功能
# 对应Commit: f9b02315 - 支持转他人评审
#
# 【修复说明】2026-04-20
# 步骤1原本使用 GET /reviews/main-branch?mrRecordIds=... 验证原记录内容，
# 但 transferReview() 的实现是"UPDATE旧记录 + CREATE新记录"，/main-branch 接口
# 返回的是每个 MR 下最新的记录（即新记录），导致查到的 content 是空的而非转移说明。
#
# 修复策略：步骤1验证改用 GET /reviews/:id 直接查询原记录（旧记录 ID 不变），
# 此时 content 已被更新为"转移评审至 xxx"，可正确验证。
#
# 步骤2原本创建的 MR 没有 otherMrUrls，导致创建导出版本后不会生成 commercial review。
# 修复策略：create_test_mr() 中增加 otherMrUrls 字段，且完整走通
# "主干评审通过 → 创建导出版本 → 获取 commercial review → 转移" 的流程。
#
# 覆盖点:
#   1. 主干评审转他人成功（旧记录更新转移说明，新记录替换评审人）
#   2. 商分评审转他人成功
#   3. 非评审人转移返回 403
#   4. 已评审记录转移返回 400
#   5. 新评审人已是评审人返回 400
#   6. 非最新记录转移返回 409
#   7. 新评审人不存在返回 404
#   8. 转移后 MR 状态不变
# =============================================================================

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 转他人评审功能"

# =============================================================================
# 测试准备：双用户登录 + 获取项目/分支信息
# =============================================================================
print_step "准备" "登录获取Token..."

# 获取SE用户Token（作为评审人执行转移操作）
SE_LOGIN_RESPONSE=$(curl -s -X POST "$API_BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"seuser@example.com","password":"test123456"}')

if ! echo "$SE_LOGIN_RESPONSE" | grep -q "access_token"; then
  print_failure "准备失败: SE用户(seuser)登录失败！"
  print_test_failed "转他人评审功能测试"
  exit 1
fi
SE_TOKEN=$(echo "$SE_LOGIN_RESPONSE" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
print_success "SE用户(seuser)登录成功"

# 获取普通测试用户Token（用于创建 MR 和查询验证）
LOGIN_RESPONSE=$(login_and_get_token)
if ! check_login_success "$LOGIN_RESPONSE"; then
  print_failure "准备失败: 测试用户(testuser)登录失败！"
  print_test_failed "转他人评审功能测试"
  exit 1
fi
TESTER_TOKEN=$(extract_token "$LOGIN_RESPONSE")
print_success "测试用户(testuser)登录成功"

# 获取项目信息（创建 MR 需要 projectId）
PROJECTS=$(api_request "GET" "/projects" "$TESTER_TOKEN")
PROJECT_ID=$(echo "$PROJECTS" | jq -r '.data[0].id // empty')

if [ -z "$PROJECT_ID" ] || [ "$PROJECT_ID" = "null" ]; then
  print_failure "无法获取项目ID"
  exit 1
fi

# 获取一个 COMMERCIAL 分支（步骤2需要创建带商分的 MR）
BRANCHES=$(api_request "GET" "/branches?pageSize=100" "$TESTER_TOKEN")
COMMERCIAL_BRANCH_ID=$(echo "$BRANCHES" | jq -r '.data[] | select(.type=="COMMERCIAL") | .id' | head -1)
if [ -z "$COMMERCIAL_BRANCH_ID" ] || [ "$COMMERCIAL_BRANCH_ID" = "null" ]; then
  print_failure "无法获取COMMERCIAL分支ID"
  exit 1
fi
print_success "使用COMMERCIAL分支: $COMMERCIAL_BRANCH_ID"

# 使用基于测试名称的隔离日期，确保与其他测试的排班不冲突
SCHEDULE_DATE=$(get_test_isolated_date "api-review-transfer")
ensure_schedule_exists "$SCHEDULE_DATE" "$TESTER_TOKEN"
MAIN_DATE=$(get_main_review_date "$SCHEDULE_DATE")
print_success "使用排班日期: $SCHEDULE_DATE, 主干日期: $MAIN_DATE"

# =============================================================================
# 辅助函数：创建测试MR（默认带1个commercial分支）
# 参数: $1=suffix（用于生成唯一URL，避免冲突）
# 返回: MR ID
# =============================================================================
create_test_mr() {
  local suffix="$1"
  local url=$(generate_valid_mr_url "trf${suffix}")
  local comm_url=$(generate_valid_mr_url "trfcomm${suffix}")
  local data="{\"arOrDtsNumbers\":[\"AR_TRF_${suffix}\"],\"projectId\":\"$PROJECT_ID\",\"description\":\"转他人测试MR-${suffix}\",\"mrUrl\":\"$url\",\"mrTypes\":[\"BUGFIX\"],\"selfTestResult\":\"自测通过\",\"plannedCommercialReviewDate\":\"${SCHEDULE_DATE}T00:00:00.000Z\",\"plannedMainReviewDate\":\"${MAIN_DATE}T00:00:00.000Z\",\"otherMrUrls\":{\"$COMMERCIAL_BRANCH_ID\":\"$comm_url\"}}"
  local resp=$(api_request_with_status "POST" "/mr" "$TESTER_TOKEN" "$data")
  extract_response_body "$resp" | jq -r '.id // empty'
}

# =============================================================================
# 辅助函数：获取MR的主干评审ID
# 创建MR后会自动生成 HIONE_MAIN 类型的 ReviewRecord
# =============================================================================
get_main_review_id() {
  local mr_id="$1"
  local resp=$(api_request "GET" "/reviews/main-branch?mrRecordIds=${mr_id}&pageSize=1" "$TESTER_TOKEN")
  echo "$resp" | jq -r '.data[0].id // empty'
}

# =============================================================================
# 辅助函数：获取MR的商分评审ID
# 注意：商分评审记录只有在"完成主干评审 + 创建导出版本"后才会自动生成
# =============================================================================
get_commercial_review_id() {
  local mr_id="$1"
  local resp=$(api_request "GET" "/reviews/commercial-reviews?mrRecordIds=${mr_id}&pageSize=1" "$TESTER_TOKEN")
  echo "$resp" | jq -r '.data[0].id // empty'
}

# =============================================================================
# 辅助函数：为指定评审记录添加评审人
# 参数: $1=review_id, $2=reviewer_id（默认 seuser@example.com）
# =============================================================================
add_reviewer() {
  local review_id="$1"
  local reviewer_id="${2:-seuser@example.com}"
  api_request "POST" "/reviews/${review_id}/reviewers" "$SE_TOKEN" "{\"reviewerId\":\"${reviewer_id}\"}" > /dev/null 2>&1
}

echo ""

# =============================================================================
# 测试步骤 1: 主干评审转他人成功
# transferReview() 实现：UPDATE旧记录（content=转移说明, reviewTime=now）+
#                       CREATE新记录（status不变, reviewers替换为新评审人）
# 验证点：
#   - 新记录状态为 PENDING
#   - 新记录 reviewers 包含 developer@example.com
#   - 原记录（旧ID）content 包含"转移评审至"
# =============================================================================
print_step "1" "测试主干评审转他人成功..."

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

# 执行转移：seuser → developer@example.com
RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID1/transfer" "$SE_TOKEN" \
  "{\"newReviewerId\":\"developer@example.com\"}")
HTTP_CODE=$(extract_http_code "$RESPONSE")
BODY=$(extract_response_body "$RESPONSE")

if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤1失败: 转移评审失败 HTTP=$HTTP_CODE"
  echo "$BODY"
  exit 1
fi

NEW_REVIEW_STATUS=$(echo "$BODY" | jq -r '.status // empty')
if [ "$NEW_REVIEW_STATUS" != "PENDING" ]; then
  print_failure "步骤1失败: 新记录状态不是 PENDING: $NEW_REVIEW_STATUS"
  exit 1
fi

# 验证新记录 reviewers 包含 developer
HAS_NEW_REVIEWER=$(echo "$BODY" | jq '[.reviewers[]?.reviewerId] | contains(["developer@example.com"])')
if [ "$HAS_NEW_REVIEWER" != "true" ]; then
  print_failure "步骤1失败: 新记录评审人未正确替换"
  exit 1
fi

# 【关键】验证原记录 content 含转移说明
# 注意：/main-branch 接口返回的是每个 MR 下的最新记录（即新记录），
#       必须用 /reviews/:id 直接查原记录（旧ID），此时 content 已被更新
ORIG_RECORD=$(api_request "GET" "/reviews/$REVIEW_ID1" "$TESTER_TOKEN")
ORIG_CONTENT=$(echo "$ORIG_RECORD" | jq -r '.content // empty')
if ! echo "$ORIG_CONTENT" | grep -q "转移评审至"; then
  print_failure "步骤1失败: 原记录 content 不含转移说明: $ORIG_CONTENT"
  exit 1
fi

print_success "主干评审转他人成功，新记录状态: $NEW_REVIEW_STATUS"

echo ""

# =============================================================================
# 测试步骤 2: 商分评审转他人成功
# 商分评审需通过版本准出自动创建，完整流程：
#   完成主干评审 → 创建版本准出 → 获取商分评审 → 转移
# =============================================================================
print_step "2" "测试商分评审转他人成功..."

MR_ID2=$(create_test_mr "02")
if [ -z "$MR_ID2" ]; then
  print_failure "创建MR失败"
  exit 1
fi

# 1) 完成主干评审（MOUSE_REVIEW_APPROVED）
MAIN_REVIEW_ID2=$(get_main_review_id "$MR_ID2")
add_reviewer "$MAIN_REVIEW_ID2"
api_request "PUT" "/reviews/$MAIN_REVIEW_ID2/review" "$SE_TOKEN" \
  '{"status":"MOUSE_REVIEW_APPROVED","content":"通过"}' > /dev/null 2>&1

# [2026-05-07] 评审通过后MR状态为CHECKING，需要mock Jenkins回调使其变为CHECK_PASS
MR2_URL=$(api_request "GET" "/mr/$MR_ID2" "$TESTER_TOKEN" | jq -r '.mrUrl // empty')
CHANGE_ID2=$(echo "$MR2_URL" | sed 's/.*change_id=//')
JENKINS_PAYLOAD2="{\"change_id\":\"$CHANGE_ID2\",\"result\":\"pass\"}"
api_request_with_status "POST" "/jenkins/patchset-check-result" "" "$JENKINS_PAYLOAD2" > /dev/null 2>&1

# 2) 创建版本准出（触发商分评审记录创建）
EXPORT_RESP=$(api_request_with_status "POST" "/export-versions" "$TESTER_TOKEN" \
  "{\"branchType\":\"HIONE_MAIN\",\"exportStatus\":\"ALL_ALLOWED\",\"versionLink\":\"https://example.com/version/trf02\",\"remark\":\"https://example.com/test/trf02\",\"allowedMrUrls\":[\"$MR2_URL\"]}")
EXPORT_HTTP=$(extract_http_code "$EXPORT_RESP")
if [ "$EXPORT_HTTP" != "200" ] && [ "$EXPORT_HTTP" != "201" ]; then
  print_failure "步骤2失败: 创建版本准出失败 HTTP=$EXPORT_HTTP"
  extract_response_body "$EXPORT_RESP"
  exit 1
fi

# 3) 获取商分评审ID
COMM_REVIEW_ID2=$(get_commercial_review_id "$MR_ID2")
if [ -z "$COMM_REVIEW_ID2" ]; then
  print_failure "未找到商分评审记录"
  exit 1
fi

# 4) 将 seuser 添加为商分评审人（版本准出创建的评审人可能不是 seuser）
api_request "PUT" "/reviews/$COMM_REVIEW_ID2/reviewers" "$TESTER_TOKEN" \
  '{"reviewerIds":["seuser@example.com"]}' > /dev/null 2>&1

# 5) 转移给 developer@example.com
RESPONSE=$(api_request_with_status "PUT" "/reviews/$COMM_REVIEW_ID2/transfer" "$SE_TOKEN" \
  "{\"newReviewerId\":\"developer@example.com\"}")
HTTP_CODE=$(extract_http_code "$RESPONSE")
BODY=$(extract_response_body "$RESPONSE")

if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤2失败: 商分评审转移失败 HTTP=$HTTP_CODE"
  echo "$BODY"
  exit 1
fi

NEW_REVIEW_STATUS=$(echo "$BODY" | jq -r '.status // empty')
if [ "$NEW_REVIEW_STATUS" != "COMMERCIAL_PENDING" ]; then
  print_failure "步骤2失败: 新记录状态不是 COMMERCIAL_PENDING: $NEW_REVIEW_STATUS"
  exit 1
fi
print_success "商分评审转他人成功，新记录状态: $NEW_REVIEW_STATUS"

echo ""

# =============================================================================
# 测试步骤 3: 非评审人转移返回 403
# 只有当前评审人才能执行转移操作
# =============================================================================
print_step "3" "测试非评审人转移返回 403..."

MR_ID3=$(create_test_mr "03")
REVIEW_ID3=$(get_main_review_id "$MR_ID3")
add_reviewer "$REVIEW_ID3"

# testuser 不是评审人，用 testuser 的 Token 调用应返回 403
RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID3/transfer" "$TESTER_TOKEN" \
  "{\"newReviewerId\":\"developer@example.com\"}")
HTTP_CODE=$(extract_http_code "$RESPONSE")

if [ "$HTTP_CODE" == "403" ]; then
  print_success "步骤3通过: 非评审人转移正确返回 403 Forbidden"
else
  print_failure "步骤3失败: 预期返回403，实际返回 $HTTP_CODE"
  exit 1
fi

echo ""

# =============================================================================
# 测试步骤 4: 已评审记录转移返回 400
# 只有 PENDING / COMMERCIAL_PENDING 状态的记录才能转移
# =============================================================================
print_step "4" "测试已评审记录转移返回 400..."

MR_ID4=$(create_test_mr "04")
REVIEW_ID4=$(get_main_review_id "$MR_ID4")
add_reviewer "$REVIEW_ID4"

# 先评审通过
api_request "PUT" "/reviews/$REVIEW_ID4/review" "$SE_TOKEN" \
  "{\"status\":\"MOUSE_REVIEW_APPROVED\",\"content\":\"通过\"}" > /dev/null 2>&1

# 对已评审记录转移
RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID4/transfer" "$SE_TOKEN" \
  "{\"newReviewerId\":\"developer@example.com\"}")
HTTP_CODE=$(extract_http_code "$RESPONSE")

if [ "$HTTP_CODE" == "400" ]; then
  print_success "步骤4通过: 已评审记录转移正确返回 400 Bad Request"
else
  print_failure "步骤4失败: 预期返回400，实际返回 $HTTP_CODE"
  exit 1
fi

echo ""

# =============================================================================
# 测试步骤 5: 新评审人已是评审人返回 400
# 若目标用户已是当前评审人之一，转移无意义，应拒绝
# =============================================================================
print_step "5" "测试新评审人已是评审人返回 400..."

MR_ID5=$(create_test_mr "05")
REVIEW_ID5=$(get_main_review_id "$MR_ID5")
add_reviewer "$REVIEW_ID5" "seuser@example.com"
add_reviewer "$REVIEW_ID5" "testuser@example.com"

# 尝试转移给 testuser（已是评审人）
RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID5/transfer" "$SE_TOKEN" \
  "{\"newReviewerId\":\"testuser@example.com\"}")
HTTP_CODE=$(extract_http_code "$RESPONSE")

if [ "$HTTP_CODE" == "400" ]; then
  print_success "步骤5通过: 新评审人已是评审人正确返回 400 Bad Request"
else
  print_failure "步骤5失败: 预期返回400，实际返回 $HTTP_CODE"
  exit 1
fi

echo ""

# =============================================================================
# 测试步骤 6: 非最新记录转移返回 409
# transferReview() 会创建新记录，旧记录 ID 不再是最新。
# 用旧 ID 再次转移应返回 409 Conflict。
# =============================================================================
print_step "6" "测试非最新记录转移返回 409..."

MR_ID6=$(create_test_mr "06")
REVIEW_ID6=$(get_main_review_id "$MR_ID6")
add_reviewer "$REVIEW_ID6"

# 第一次转移成功
RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID6/transfer" "$SE_TOKEN" \
  "{\"newReviewerId\":\"developer@example.com\"}")
HTTP_CODE=$(extract_http_code "$RESPONSE")
if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤6失败: 首次转移失败 HTTP=$HTTP_CODE"
  exit 1
fi

# 用旧 ID 再次转移 → 旧记录已不是最新，应返回 409
RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID6/transfer" "$SE_TOKEN" \
  "{\"newReviewerId\":\"testuser@example.com\"}")
HTTP_CODE=$(extract_http_code "$RESPONSE")

if [ "$HTTP_CODE" == "409" ]; then
  print_success "步骤6通过: 非最新记录转移正确返回 409 Conflict"
else
  print_failure "步骤6失败: 预期返回409，实际返回 $HTTP_CODE"
  exit 1
fi

echo ""

# =============================================================================
# 测试步骤 7: 新评审人不存在返回 404
# =============================================================================
print_step "7" "测试新评审人不存在返回 404..."

MR_ID7=$(create_test_mr "07")
REVIEW_ID7=$(get_main_review_id "$MR_ID7")
add_reviewer "$REVIEW_ID7"

RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID7/transfer" "$SE_TOKEN" \
  "{\"newReviewerId\":\"notexist999@example.com\"}")
HTTP_CODE=$(extract_http_code "$RESPONSE")

if [ "$HTTP_CODE" == "404" ]; then
  print_success "步骤7通过: 新评审人不存在正确返回 404 Not Found"
else
  print_failure "步骤7失败: 预期返回404，实际返回 $HTTP_CODE"
  exit 1
fi

echo ""

# =============================================================================
# 测试步骤 8: 转移后 MR 状态不变
# transferReview() 只操作 ReviewRecord，不修改 MR 的 reviewStatus
# =============================================================================
print_step "8" "测试转移后 MR 状态不变..."

MR_ID8=$(create_test_mr "08")
REVIEW_ID8=$(get_main_review_id "$MR_ID8")
add_reviewer "$REVIEW_ID8"

# 记录转移前的 MR 状态
MR_DETAIL=$(api_request "GET" "/mr/$MR_ID8" "$TESTER_TOKEN")
STATUS_BEFORE=$(echo "$MR_DETAIL" | jq -r '.reviewStatus // empty')

# 执行转移
RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID8/transfer" "$SE_TOKEN" \
  "{\"newReviewerId\":\"developer@example.com\"}")
HTTP_CODE=$(extract_http_code "$RESPONSE")
if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤8失败: 转移评审失败 HTTP=$HTTP_CODE"
  exit 1
fi

# 验证转移后 MR 状态不变
MR_DETAIL=$(api_request "GET" "/mr/$MR_ID8" "$TESTER_TOKEN")
STATUS_AFTER=$(echo "$MR_DETAIL" | jq -r '.reviewStatus // empty')

if [ "$STATUS_BEFORE" == "$STATUS_AFTER" ]; then
  print_success "步骤8通过: 转移后 MR 状态未变化 ($STATUS_AFTER)"
else
  print_failure "步骤8失败: 转移前后 MR 状态不一致: $STATUS_BEFORE -> $STATUS_AFTER"
  exit 1
fi

echo ""

print_test_passed "转他人评审功能测试"
echo ""
echo "测试总结："
echo "- 主干评审转他人成功 ✓"
echo "- 商分评审转他人成功 ✓"
echo "- 非评审人转移返回 403 ✓"
echo "- 已评审记录转移返回 400 ✓"
echo "- 新评审人已是评审人返回 400 ✓"
echo "- 非最新记录转移返回 409 ✓"
echo "- 新评审人不存在返回 404 ✓"
echo "- 转移后 MR 状态不变 ✓"

exit 0
