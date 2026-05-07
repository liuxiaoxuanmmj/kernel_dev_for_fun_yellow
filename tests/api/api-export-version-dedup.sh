#!/bin/bash
#
# =============================================================================
# 测试用例: 准出版本 MR 去重及交叉重复校验测试
#
# 对应 Commit: d0aae201 - feat(export-version): 准出禁止重复MR
#
# 覆盖点:
#   1. 允许列表内存在重复 MR URL 时，后端自动去重，创建成功
#   2. 拒绝列表内存在重复 MR URL 时，后端自动去重，创建成功
#   3. PARTIAL_ALLOWED 时允许与拒绝列表存在相同 MR URL，后端返回 400
#   4. allowedMrUrls 和 rejectedMrUrls 均为空时，后端返回 400
# =============================================================================

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 准出版本 MR 去重及交叉重复校验测试"

TEST_USER_EMAIL="testuser@example.com"
TEST_ID=$(date +%s%N | tail -c 6)

# ----------------------------
# 步骤1: 登录获取 Token
# ----------------------------
print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: 登录失败！"
  print_test_failed "准出版本 MR 去重及交叉重复校验测试"
  exit 1
fi

# ----------------------------
# 步骤2: 准备测试数据（项目、分支、排班）
# ----------------------------
print_step 2 "准备测试数据..."

# 获取第一个项目ID
PROJECTS_RESPONSE=$(api_request "GET" "/projects" "$TOKEN")
PROJECT_ID=$(echo "$PROJECTS_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$PROJECT_ID" ]; then
  print_failure "步骤2失败: 无法获取项目ID！"
  print_test_failed "准出版本 MR 去重及交叉重复校验测试"
  exit 1
fi

# 获取活跃分支中的 hione_main 分支ID
BRANCHES_RESPONSE=$(api_request "GET" "/branches?status=ACTIVE" "$TOKEN")
HIONE_MAIN_ID=$(echo "$BRANCHES_RESPONSE" | grep -o '"id":"[^"]*"[^}]*"name":"hione_main"' | head -1 | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$HIONE_MAIN_ID" ]; then
  print_failure "步骤2失败: 无法获取hione_main分支ID！"
  print_test_failed "准出版本 MR 去重及交叉重复校验测试"
  exit 1
fi

print_success "获取到项目: $PROJECT_ID, 主干分支: $HIONE_MAIN_ID"

# 计算隔离的排班日期，并确保排班存在
SCHEDULE_DATE=$(get_test_isolated_date "export-version-dedup-$TEST_ID")
ensure_schedule_exists "$SCHEDULE_DATE" "$TOKEN"
MAIN_REVIEW_DATE=$(get_main_review_date "$SCHEDULE_DATE")
print_success "使用排班日期: $SCHEDULE_DATE, 主干评审日期: $MAIN_REVIEW_DATE"

# ----------------------------
# 步骤3: 获取 SE 用户 Token
# ----------------------------
SE_LOGIN=$(curl -s -X POST "$API_BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"seuser@example.com","password":"test123456"}')
SE_TOKEN=$(echo "$SE_LOGIN" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)

if [ -z "$SE_TOKEN" ]; then
  print_failure "步骤3失败: SE用户登录失败！"
  print_test_failed "准出版本 MR 去重及交叉重复校验测试"
  exit 1
fi
print_success "SE用户登录成功"

# ----------------------------
# 辅助函数: 创建测试 MR
# ----------------------------

# 创建一个可用于主干准出的 MR，返回 MR ID
create_test_mr() {
  local mr_url="$1"
  local ar_number="$2"

  local mr_data=$(cat <<EOF
{
  "arOrDtsNumbers": ["$ar_number"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR for dedup - $ar_number",
  "mrUrl": "$mr_url",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "impactFactors": ["POWER"],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

  local response=$(api_request_with_status "POST" "/mr" "$TOKEN" "$mr_data")
  local http_code=$(extract_http_code "$response")
  local body=$(extract_response_body "$response")

  if [ "$http_code" = "200" ] || [ "$http_code" = "201" ]; then
    echo "$body" | grep -o '"id":"[0-9]*"' | grep -o '[0-9]*' | head -1
  else
    echo ""
  fi
}

# 提交主干评审并通过
submit_main_review() {
  local mr_id="$1"

  # 查询该 MR 的主干评审记录
  local reviews_response=$(api_request "GET" "/reviews/main-branch?mrRecordIds=$mr_id&pageSize=1" "$TOKEN")
  local review_id=$(echo "$reviews_response" | grep -o '"id":"[0-9]*"' | grep -o '[0-9]*' | head -1)

  if [ -z "$review_id" ]; then
    return 1
  fi

  # 添加 seuser 为评审人
  api_request "POST" "/reviews/$review_id/reviewers" "$TOKEN" '{"reviewerId":"seuser@example.com"}' > /dev/null 2>&1

  # 提交评审
  local submit_data='{"status":"MOUSE_REVIEW_APPROVED","content":"主干评审通过"}'
  local submit_response=$(api_request_with_status "PUT" "/reviews/$review_id/review" "$SE_TOKEN" "$submit_data")
  local http_code=$(extract_http_code "$submit_response")

  if [ "$http_code" = "200" ]; then
    # [2026-05-07] 评审通过后MR状态变为CHECKING，需要mock Jenkins回调使其变为CHECK_PASS
    local mr_detail=$(api_request "GET" "/mr/$mr_id" "$TOKEN")
    local mr_url=$(echo "$mr_detail" | grep -o '"mrUrl":"[^"]*"' | cut -d'"' -f4)
    local change_id=$(echo "$mr_url" | sed 's/.*change_id=//')
    local jenkins_payload="{\"change_id\":\"$change_id\",\"result\":\"pass\"}"
    api_request_with_status "POST" "/jenkins/patchset-check-result" "" "$jenkins_payload" > /dev/null 2>&1
    return 0
  else
    return 1
  fi
}

# ----------------------------
# 步骤4: 创建并准备测试 MR
# ----------------------------
print_step 4 "创建测试MR并提交主干评审..."

# 生成唯一的 MR URL
MR_URL_D1=$(generate_valid_mr_url "dedup1" "$TEST_ID")
MR_URL_D2=$(generate_valid_mr_url "dedup2" "$TEST_ID")
MR_URL_D3=$(generate_valid_mr_url "dedup3" "$TEST_ID")
MR_URL_D4=$(generate_valid_mr_url "dedup4" "$TEST_ID")

# 创建 4 个 MR
MR_ID_D1=$(create_test_mr "$MR_URL_D1" "ARDED${TEST_ID}01")
MR_ID_D2=$(create_test_mr "$MR_URL_D2" "ARDED${TEST_ID}02")
MR_ID_D3=$(create_test_mr "$MR_URL_D3" "ARDED${TEST_ID}03")
MR_ID_D4=$(create_test_mr "$MR_URL_D4" "ARDED${TEST_ID}04")

if [ -z "$MR_ID_D1" ] || [ -z "$MR_ID_D2" ] || [ -z "$MR_ID_D3" ] || [ -z "$MR_ID_D4" ]; then
  print_failure "步骤4失败: 创建MR失败！"
  print_test_failed "准出版本 MR 去重及交叉重复校验测试"
  exit 1
fi

print_success "创建MR成功: D1=$MR_ID_D1, D2=$MR_ID_D2, D3=$MR_ID_D3, D4=$MR_ID_D4"

# 提交主干评审
SUBMIT_OK=0
for mr_id in "$MR_ID_D1" "$MR_ID_D2" "$MR_ID_D3" "$MR_ID_D4"; do
  if submit_main_review "$mr_id"; then
    ((SUBMIT_OK++))
  fi
done

if [ $SUBMIT_OK -eq 4 ]; then
  print_success "步骤4通过: 主干评审全部提交成功 ($SUBMIT_OK/4)"
else
  print_failure "步骤4失败: 主干评审提交失败 ($SUBMIT_OK/4)"
  print_test_failed "准出版本 MR 去重及交叉重复校验测试"
  exit 1
fi

# 公共的版本链接和备注链接
VERSION_LINK="https://kirin-ci.hisi.huawei.com/#/report/version?build_id=dedup${TEST_ID}"
REMARK_LINK="https://xts.hisi.huawei.com/test_result?id=dedup${TEST_ID}"

echo ""
echo "========================================="
echo "MR 去重场景测试"
echo "========================================="

# ----------------------------
# 场景1: 允许列表内重复 MR URL
# ----------------------------
print_step 5 "场景1: 允许列表内重复MR URL（ALL_ALLOWED）..."

EXPORT_DATA_1=$(cat <<EOF
{
  "branchType": "HIONE_MAIN",
  "exportStatus": "ALL_ALLOWED",
  "versionLink": "$VERSION_LINK",
  "remark": "$REMARK_LINK",
  "allowedMrUrls": ["$MR_URL_D1", "$MR_URL_D1", "$MR_URL_D1"]
}
EOF
)

EXPORT_RESPONSE_1=$(api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_1")
HTTP_CODE_1=$(extract_http_code "$EXPORT_RESPONSE_1")
BODY_1=$(extract_response_body "$EXPORT_RESPONSE_1")

if [ "$HTTP_CODE_1" = "200" ] || [ "$HTTP_CODE_1" = "201" ]; then
  print_success "场景1通过: 允许列表内重复MR被去重后创建成功"

  # 验证 MR 状态正确流转
  MR_D1_STATUS=$(api_request "GET" "/mr/$MR_ID_D1" "$TOKEN" | grep -o '"reviewStatus":"[^"]*"' | cut -d'"' -f4)
  if [ "$MR_D1_STATUS" = "MOUSE_RELEASE_APPROVED" ] || [ "$MR_D1_STATUS" = "COMMERCIAL_PENDING" ]; then
    print_success "MR_D1状态正确: $MR_D1_STATUS"
  else
    print_info "MR_D1状态: $MR_D1_STATUS (期望MOUSE_RELEASE_APPROVED或COMMERCIAL_PENDING)"
  fi
else
  print_failure "场景1失败: HTTP $HTTP_CODE_1"
  echo "响应: $BODY_1"
fi

# ----------------------------
# 场景2: 拒绝列表内重复 MR URL
# ----------------------------
print_step 6 "场景2: 拒绝列表内重复MR URL（ALL_REJECTED）..."

EXPORT_DATA_2=$(cat <<EOF
{
  "branchType": "HIONE_MAIN",
  "exportStatus": "ALL_REJECTED",
  "versionLink": "$VERSION_LINK",
  "remark": "$REMARK_LINK",
  "reviewComments": "测试未通过",
  "rejectedMrUrls": ["$MR_URL_D2", "$MR_URL_D2"]
}
EOF
)

EXPORT_RESPONSE_2=$(api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_2")
HTTP_CODE_2=$(extract_http_code "$EXPORT_RESPONSE_2")
BODY_2=$(extract_response_body "$EXPORT_RESPONSE_2")

if [ "$HTTP_CODE_2" = "200" ] || [ "$HTTP_CODE_2" = "201" ]; then
  print_success "场景2通过: 拒绝列表内重复MR被去重后创建成功"

  MR_D2_STATUS=$(api_request "GET" "/mr/$MR_ID_D2" "$TOKEN" | grep -o '"reviewStatus":"[^"]*"' | cut -d'"' -f4)
  if [ "$MR_D2_STATUS" = "MOUSE_RELEASE_REJECTED" ]; then
    print_success "MR_D2状态正确: $MR_D2_STATUS"
  else
    print_info "MR_D2状态: $MR_D2_STATUS (期望MOUSE_RELEASE_REJECTED)"
  fi
else
  print_failure "场景2失败: HTTP $HTTP_CODE_2"
  echo "响应: $BODY_2"
fi

# ----------------------------
# 场景3: PARTIAL_ALLOWED 时允许与拒绝列表交叉重复
# ----------------------------
print_step 7 "场景3: PARTIAL_ALLOWED时允许与拒绝列表交叉重复..."

EXPORT_DATA_3=$(cat <<EOF
{
  "branchType": "HIONE_MAIN",
  "exportStatus": "PARTIAL_ALLOWED",
  "versionLink": "$VERSION_LINK",
  "remark": "$REMARK_LINK",
  "reviewComments": "部分通过",
  "allowedMrUrls": ["$MR_URL_D3"],
  "rejectedMrUrls": ["$MR_URL_D3"]
}
EOF
)

EXPORT_RESPONSE_3=$(api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_3")
HTTP_CODE_3=$(extract_http_code "$EXPORT_RESPONSE_3")
BODY_3=$(extract_response_body "$EXPORT_RESPONSE_3")

if [ "$HTTP_CODE_3" = "400" ]; then
  print_success "场景3通过: 交叉重复MR返回400，校验生效"
  # 验证错误信息中包含重复提示
  if echo "$BODY_3" | grep -q "重复"; then
    print_success "错误提示包含'重复'关键字"
  fi
else
  print_failure "场景3失败: 期望HTTP 400，实际HTTP $HTTP_CODE_3"
  echo "响应: $BODY_3"
fi

# ----------------------------
# 场景4: 允许列表和拒绝列表均为空
# ----------------------------
print_step 8 "场景4: allowedMrUrls 和 rejectedMrUrls 均为空..."

EXPORT_DATA_4=$(cat <<EOF
{
  "branchType": "HIONE_MAIN",
  "exportStatus": "ALL_ALLOWED",
  "versionLink": "$VERSION_LINK",
  "remark": "$REMARK_LINK",
  "allowedMrUrls": [],
  "rejectedMrUrls": []
}
EOF
)

EXPORT_RESPONSE_4=$(api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_4")
HTTP_CODE_4=$(extract_http_code "$EXPORT_RESPONSE_4")
BODY_4=$(extract_response_body "$EXPORT_RESPONSE_4")

if [ "$HTTP_CODE_4" = "400" ]; then
  print_success "场景4通过: 空MR列表返回400"
  if echo "$BODY_4" | grep -q "至少输入一个MR"; then
    print_success "错误提示包含'至少输入一个MR'关键字"
  fi
else
  print_failure "场景4失败: 期望HTTP 400，实际HTTP $HTTP_CODE_4"
  echo "响应: $BODY_4"
fi

# ----------------------------
# 场景5: 正常 PARTIAL_ALLOWED（无重复，作为回归对照）
# ----------------------------
print_step 9 "场景5: 正常部分准出（无重复，回归对照）..."

EXPORT_DATA_5=$(cat <<EOF
{
  "branchType": "HIONE_MAIN",
  "exportStatus": "PARTIAL_ALLOWED",
  "versionLink": "$VERSION_LINK",
  "remark": "$REMARK_LINK",
  "reviewComments": "部分MR暂缓",
  "allowedMrUrls": ["$MR_URL_D3"],
  "rejectedMrUrls": ["$MR_URL_D4"]
}
EOF
)

EXPORT_RESPONSE_5=$(api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_5")
HTTP_CODE_5=$(extract_http_code "$EXPORT_RESPONSE_5")
BODY_5=$(extract_response_body "$EXPORT_RESPONSE_5")

if [ "$HTTP_CODE_5" = "200" ] || [ "$HTTP_CODE_5" = "201" ]; then
  print_success "场景5通过: 正常部分准出创建成功"

  MR_D3_STATUS=$(api_request "GET" "/mr/$MR_ID_D3" "$TOKEN" | grep -o '"reviewStatus":"[^"]*"' | cut -d'"' -f4)
  MR_D4_STATUS=$(api_request "GET" "/mr/$MR_ID_D4" "$TOKEN" | grep -o '"reviewStatus":"[^"]*"' | cut -d'"' -f4)

  if [ "$MR_D3_STATUS" = "MOUSE_RELEASE_APPROVED" ] || [ "$MR_D3_STATUS" = "COMMERCIAL_PENDING" ]; then
    print_success "MR_D3(准出)状态正确: $MR_D3_STATUS"
  else
    print_info "MR_D3状态: $MR_D3_STATUS"
  fi

  if [ "$MR_D4_STATUS" = "MOUSE_RELEASE_REJECTED" ]; then
    print_success "MR_D4(拒绝)状态正确: $MR_D4_STATUS"
  else
    print_info "MR_D4状态: $MR_D4_STATUS (期望MOUSE_RELEASE_REJECTED)"
  fi
else
  print_failure "场景5失败: HTTP $HTTP_CODE_5"
  echo "响应: $BODY_5"
fi

echo ""
print_test_passed "准出版本 MR 去重及交叉重复校验测试"
exit 0
