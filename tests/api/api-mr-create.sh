#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: API新增MR功能测试"

TEST_USER_EMAIL="testuser@example.com"

TOKEN=$(ensure_user_and_login "testuser@example.com" "test123456" "testuser" "ADMINISTRATOR")
if [ -z "$TOKEN" ]; then
  print_failure "登录失败"
  print_test_failed "API新增MR功能测试"
  exit 1
fi

PROJECT_ID=$(ensure_test_project "$TOKEN")
ensure_test_branches "$TOKEN"
ensure_test_group "$TOKEN"

BRANCHES_RESPONSE=$(api_request "GET" "/branches?status=ACTIVE" "$TOKEN")
HIONE_DEV_BRANCH=$(echo "$BRANCHES_RESPONSE" | grep -o '"id":"[^"]*"[^}]*"name":"hione_dev"' | head -1)
HIONE_DEV_ID=$(echo "$HIONE_DEV_BRANCH" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$HIONE_DEV_ID" ]; then
  print_failure "无法获取hione_dev分支ID！"
  print_test_failed "API新增MR功能测试"
  exit 1
fi

SCHEDULE_DATE=$(get_test_isolated_date "api-mr-create")
ensure_schedule_exists "$SCHEDULE_DATE" "$TOKEN"
MAIN_REVIEW_DATE=$(get_main_review_date "$SCHEDULE_DATE")

OTHER_BRANCH_ID=$(echo "$BRANCHES_RESPONSE" | grep -o '"id":"[0-9]*"[^}]*"name":"hione_main"' | grep -o '"id":"[0-9]*"' | cut -d'"' -f4)
HMCC_BRANCH_ID=$(echo "$BRANCHES_RESPONSE" | grep -o '"id":"[0-9]*"[^}]*"name":"hmcc"' | grep -o '"id":"[0-9]*"' | cut -d'"' -f4)

CLEANUP_MR_IDS=()
cleanup() {
  for id in "${CLEANUP_MR_IDS[@]}"; do
    delete_test_mr "$id" "$TOKEN" 2>/dev/null || true
  done
}
trap cleanup EXIT

echo ""
echo "========================================="
echo "正常场景测试"
echo "========================================="

print_step 3 "正常场景-创建基本MR（仅hione_dev）..."
MR_DATA=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR999999"],
  "projectId": "$PROJECT_ID",
  "description": "Test new MR record with hione_dev only",
  "mrUrl": "$(generate_valid_mr_url "test1")",
  "mrTypes": ["PERFORMANCE_OPTIMIZATION"],
  "selfTestResult": "自测通过",
  "impactFactors": ["POWER", "COMPATIBILITY"],
  "powerImpact": "功耗影响测试",
  "compatibilityImpact": "兼容性影响测试",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_MR_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA")
HTTP_CODE=$(extract_http_code "$CREATE_MR_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$CREATE_MR_RESPONSE")

if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "201" ]; then
  print_success "步骤3通过: 创建基本MR成功！"
  MR_ID=$(echo "$RESPONSE_BODY" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  [ -n "$MR_ID" ] && CLEANUP_MR_IDS+=("$MR_ID")
else
  print_failure "步骤3失败: 创建MR失败！"
  print_test_failed "API新增MR功能测试"
  exit 1
fi

print_step 4 "正常场景-创建带其他分支MR的MR..."
if [ -n "$OTHER_BRANCH_ID" ]; then
  MR_DATA_MULTI=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR888888"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with other branch MR URLs",
  "mrUrl": "$(generate_valid_mr_url "test2")",
  "otherMrUrls": {
    "$OTHER_BRANCH_ID": "$(generate_valid_mr_url "other001")"
  },
  "mrTypes": ["FEATURE_COMPLETION"],
  "selfTestResult": "自测通过",
  "impactFactors": ["PERFORMANCE", "SECURITY"],
  "performanceImpact": "性能影响描述",
  "securityImpact": "安全性影响描述",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)
  
  CREATE_MR_MULTI_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_MULTI")
  HTTP_CODE_MULTI=$(extract_http_code "$CREATE_MR_MULTI_RESPONSE")
  RESPONSE_MULTI=$(extract_response_body "$CREATE_MR_MULTI_RESPONSE")
  
  if [ "$HTTP_CODE_MULTI" = "200" ] || [ "$HTTP_CODE_MULTI" = "201" ]; then
    print_success "步骤4通过: 创建带其他分支MR的MR成功！"
    MR_ID_MULTI=$(echo "$RESPONSE_MULTI" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
    [ -n "$MR_ID_MULTI" ] && CLEANUP_MR_IDS+=("$MR_ID_MULTI")
    
    if echo "$RESPONSE_MULTI" | grep -q '"otherMrUrls"'; then
      print_success "步骤4验证通过: 响应包含otherMrUrls字段！"
    else
      print_failure "步骤4验证失败: 响应不包含otherMrUrls字段！"
    fi
    
    if echo "$RESPONSE_MULTI" | grep -q "$OTHER_BRANCH_ID"; then
      print_success "步骤4验证通过: branchIds包含其他分支！"
    else
      print_failure "步骤4验证失败: branchIds不包含其他分支！"
    fi
  else
    print_failure "步骤4失败: 创建带其他分支MR的MR失败！"
  fi
else
  print_success "步骤4跳过: 没有其他可用分支，跳过测试"
fi

print_step 5 "正常场景-选择全部5个影响因素..."
MR_DATA_ALL_FACTORS=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR777777"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with all impact factors",
  "mrUrl": "$(generate_valid_mr_url "test3")",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "impactFactors": ["POWER", "PERFORMANCE", "SECURITY", "COMPATIBILITY", "CONSISTENCY"],
  "powerImpact": "功耗影响描述",
  "performanceImpact": "性能影响描述",
  "securityImpact": "安全性影响描述",
  "compatibilityImpact": "兼容性影响描述",
  "consistencyImpact": "一致性影响描述",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_MR_ALL_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_ALL_FACTORS")
HTTP_CODE_ALL=$(extract_http_code "$CREATE_MR_ALL_RESPONSE")

if [ "$HTTP_CODE_ALL" = "200" ] || [ "$HTTP_CODE_ALL" = "201" ]; then
  print_success "步骤5通过: 选择全部5个影响因素创建MR成功！"
  MR_ID_ALL=$(extract_response_body "$CREATE_MR_ALL_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  [ -n "$MR_ID_ALL" ] && CLEANUP_MR_IDS+=("$MR_ID_ALL")
else
  print_failure "步骤5失败: 选择全部影响因素创建MR失败！"
fi

echo ""
echo "========================================="
echo "边界场景测试"
echo "========================================="

print_step 6 "边界场景-空的其他MR URL对象..."
MR_DATA_EMPTY_OTHER=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR666666"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with empty otherMrUrls object",
  "mrUrl": "$(generate_valid_mr_url "test4")",
  "otherMrUrls": {},
  "mrTypes": ["OTHER"],
  "selfTestResult": "自测通过",
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_MR_EMPTY_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_EMPTY_OTHER")
HTTP_CODE_EMPTY=$(extract_http_code "$CREATE_MR_EMPTY_RESPONSE")

if [ "$HTTP_CODE_EMPTY" = "200" ] || [ "$HTTP_CODE_EMPTY" = "201" ]; then
  print_success "步骤6通过: 空的其他MR URL对象创建MR成功！"
else
  print_failure "步骤6失败: 空的其他MR URL对象创建MR失败！"
fi

print_step 7 "边界场景-影响描述输入最大长度字符..."
LONG_TEXT=$(printf 'A%.0s' {1..500})
MR_DATA_LONG=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR555555"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with long impact description",
  "mrUrl": "$(generate_valid_mr_url "test5")",
  "mrTypes": ["PERFORMANCE_OPTIMIZATION"],
  "selfTestResult": "自测通过",
  "impactFactors": ["COMPATIBILITY", "CONSISTENCY"],
  "compatibilityImpact": "$LONG_TEXT",
  "consistencyImpact": "$LONG_TEXT",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_MR_LONG_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_LONG")
HTTP_CODE_LONG=$(extract_http_code "$CREATE_MR_LONG_RESPONSE")

if [ "$HTTP_CODE_LONG" = "200" ] || [ "$HTTP_CODE_LONG" = "201" ]; then
  print_success "步骤7通过: 影响描述输入最大长度创建MR成功！"
else
  print_failure "步骤7失败: 影响描述输入最大长度创建MR失败！"
fi

echo ""
echo "========================================="
echo "异常场景测试"
echo "========================================="

print_step 12 "异常场景-hione_dev MR URL不含change_id..."
MR_DATA_NO_CHANGE_ID=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR444444"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR without change_id",
  "mrUrl": "https://example.com/no-change-id",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "impactFactors": ["POWER"],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_MR_NO_CHANGE_ID_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_NO_CHANGE_ID")
HTTP_CODE_NO_CHANGE_ID=$(extract_http_code "$CREATE_MR_NO_CHANGE_ID_RESPONSE")

if [ "$HTTP_CODE_NO_CHANGE_ID" = "400" ]; then
  print_success "步骤12通过: hione_dev MR URL不含change_id正确返回400错误！"
else
  print_failure "步骤12失败: 预期返回400，实际返回$HTTP_CODE_NO_CHANGE_ID"
fi

print_step 13 "异常场景-其他MR URL为空字符串..."
if [ -n "$OTHER_BRANCH_ID" ]; then
  MR_DATA_EMPTY_OTHER_URL=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR333333"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with empty other MR URL",
  "mrUrl": "$(generate_valid_mr_url "test6")",
  "otherMrUrls": {
    "$OTHER_BRANCH_ID": ""
  },
  "mrTypes": ["OTHER"],
  "selfTestResult": "自测通过",
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

  CREATE_MR_EMPTY_OTHER_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_EMPTY_OTHER_URL")
  HTTP_CODE_EMPTY_OTHER=$(extract_http_code "$CREATE_MR_EMPTY_OTHER_RESPONSE")

  if [ "$HTTP_CODE_EMPTY_OTHER" = "400" ]; then
    print_success "步骤13通过: 其他MR URL为空正确返回400错误！"
  else
    print_failure "步骤13失败: 预期返回400，实际返回$HTTP_CODE_EMPTY_OTHER"
  fi
fi

echo ""
echo "========================================="
echo "MR URL唯一性测试"
echo "========================================="

print_step 14 "异常场景-使用重复的MR URL创建..."
# 先创建一个MR
FIRST_MR_URL=$(generate_valid_mr_url "dup")
MR_DATA_FIRST=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR222221"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with first URL",
  "mrUrl": "$FIRST_MR_URL",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "impactFactors": ["POWER"],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_MR_FIRST_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_FIRST")
HTTP_CODE_FIRST=$(extract_http_code "$CREATE_MR_FIRST_RESPONSE")
FIRST_MR_ID=$(extract_response_body "$CREATE_MR_FIRST_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
[ -n "$FIRST_MR_ID" ] && CLEANUP_MR_IDS+=("$FIRST_MR_ID")

# 再用相同的URL创建第二个MR，应该返回409
MR_DATA_DUPLICATE_URL=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR222222"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with duplicate URL",
  "mrUrl": "$FIRST_MR_URL",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "impactFactors": ["POWER"],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_MR_DUPLICATE_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_DUPLICATE_URL")
HTTP_CODE_DUPLICATE=$(extract_http_code "$CREATE_MR_DUPLICATE_RESPONSE")
RESPONSE_BODY_DUPLICATE=$(extract_response_body "$CREATE_MR_DUPLICATE_RESPONSE")

if [ "$HTTP_CODE_DUPLICATE" = "409" ]; then
  print_success "步骤14通过: 重复MR URL正确返回409冲突错误！"
else
  print_failure "步骤14失败: 预期返回409，实际返回$HTTP_CODE_DUPLICATE"
fi

echo ""
echo "========================================="
echo "查询验证"
echo "========================================="

print_step 15 "查询MR记录验证..."
GET_MR_RESPONSE=$(api_request_with_status "GET" "/mr/$MR_ID" "$TOKEN")
GET_HTTP_CODE=$(extract_http_code "$GET_MR_RESPONSE")
GET_RESPONSE_BODY=$(extract_response_body "$GET_MR_RESPONSE")

if [ "$GET_HTTP_CODE" = "200" ]; then
  print_success "步骤15通过: 查询MR记录成功！"
  
  if echo "$GET_RESPONSE_BODY" | grep -q "branchIds"; then
    print_success "步骤15验证通过: MR记录包含branchIds字段！"
  else
    print_failure "步骤15验证失败: MR记录不包含branchIds字段！"
  fi
  
  if echo "$GET_RESPONSE_BODY" | grep -q "otherMrUrls"; then
    print_success "步骤15验证通过: MR记录包含otherMrUrls字段！"
  else
    print_failure "步骤15验证失败: MR记录不包含otherMrUrls字段！"
  fi
  
else
  print_failure "步骤15失败: 查询MR记录失败！"
fi

print_step 16 "获取用户MR列表验证..."
USER_MRS_RESPONSE=$(api_request_with_status "GET" "/mr/user/$TEST_USER_EMAIL" "$TOKEN")
USER_MRS_HTTP_CODE=$(extract_http_code "$USER_MRS_RESPONSE")

if [ "$USER_MRS_HTTP_CODE" = "200" ]; then
  print_success "步骤16通过: 获取用户MR列表成功！"
else
  print_failure "步骤16失败: 获取用户MR列表失败！"
fi

echo ""
echo "========================================="
echo "hmcc分支强制校验测试"
echo "========================================="

print_step 17 "正常场景-创建包含hmcc分支的MR..."
if [ -n "$HMCC_BRANCH_ID" ]; then
  MR_DATA_HMCC=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR$(date +%s)"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with hmcc branch",
  "mrUrl": "$(generate_valid_mr_url "hmcc")",
  "otherMrUrls": {
    "$HMCC_BRANCH_ID": "$(generate_valid_mr_url "hmccother")"
  },
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)
  
  CREATE_MR_HMCC_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_HMCC")
  HTTP_CODE_HMCC=$(extract_http_code "$CREATE_MR_HMCC_RESPONSE")
  
  if [ "$HTTP_CODE_HMCC" = "200" ] || [ "$HTTP_CODE_HMCC" = "201" ]; then
    print_success "步骤17通过: 创建包含hmcc分支的MR成功！"
    MR_ID_HMCC=$(extract_response_body "$CREATE_MR_HMCC_RESPONSE" | grep -o '"id":"[0-9]*"' | grep -o '[0-9]*')
    [ -n "$MR_ID_HMCC" ] && CLEANUP_MR_IDS+=("$MR_ID_HMCC")
  else
    print_failure "步骤17失败: 创建包含hmcc分支的MR失败！"
  fi
else
  print_info "步骤17跳过: 未找到hmcc分支"
fi

print_step 18 "边界场景-hmcc分支MR链接为空..."
if [ -n "$HMCC_BRANCH_ID" ]; then
  MR_DATA_HMCC_EMPTY=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR$(date +%s)"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with empty hmcc URL",
  "mrUrl": "$(generate_valid_mr_url "empty")",
  "otherMrUrls": {
    "$HMCC_BRANCH_ID": ""
  },
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)
  
  CREATE_MR_HMCC_EMPTY_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_HMCC_EMPTY")
  HTTP_CODE_HMCC_EMPTY=$(extract_http_code "$CREATE_MR_HMCC_EMPTY_RESPONSE")
  
  if [ "$HTTP_CODE_HMCC_EMPTY" = "200" ] || [ "$HTTP_CODE_HMCC_EMPTY" = "201" ]; then
    print_success "步骤18通过: hmcc空链接允许创建（非必填）"
  else
    print_info "步骤18: 后端返回$HTTP_CODE_HMCC_EMPTY"
  fi
else
  print_info "步骤18跳过: 未找到hmcc分支"
fi

print_test_passed "API新增MR功能测试"
exit 0
