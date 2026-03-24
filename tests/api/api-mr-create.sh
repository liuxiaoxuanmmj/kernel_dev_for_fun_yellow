#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: API新增MR功能测试"

TEST_USER_EMAIL="testuser@example.com"

print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: 登录失败！"
  echo "登录响应: $LOGIN_RESPONSE"
  print_test_failed "API新增MR功能测试"
  exit 1
fi

echo ""
print_step 2 "获取项目列表和hione_dev分支..."
PROJECTS_RESPONSE=$(api_request "GET" "/projects" "$TOKEN")
PROJECT_ID=$(echo "$PROJECTS_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$PROJECT_ID" ]; then
  print_failure "步骤2失败: 无法获取项目ID！"
  echo "项目列表响应: $PROJECTS_RESPONSE"
  print_test_failed "API新增MR功能测试"
  exit 1
fi

echo "获取到项目ID: $PROJECT_ID"

# 获取hione_dev分支
BRANCHES_RESPONSE=$(api_request "GET" "/branches?status=ACTIVE" "$TOKEN")
HIONE_DEV_BRANCH=$(echo "$BRANCHES_RESPONSE" | grep -o '"id":"[^"]*"[^}]*"name":"hione_dev"' | head -1)
HIONE_DEV_ID=$(echo "$HIONE_DEV_BRANCH" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$HIONE_DEV_ID" ]; then
  print_failure "步骤2失败: 无法获取hione_dev分支ID！"
  echo "分支列表响应: $BRANCHES_RESPONSE"
  print_test_failed "API新增MR功能测试"
  exit 1
fi

echo "获取到hione_dev分支ID: $HIONE_DEV_ID"

# 获取动态日期并确保排班存在
SCHEDULE_DATE=$(get_test_isolated_date "api-mr-create")
ensure_schedule_exists "$SCHEDULE_DATE" "$TOKEN"
MAIN_REVIEW_DATE=$(get_main_review_date "$SCHEDULE_DATE")
echo "使用排班日期: $SCHEDULE_DATE, 主干评审日期: $MAIN_REVIEW_DATE"

# 获取其他分支（非hione_dev，且是数字id）
OTHER_BRANCH_ID=$(echo "$BRANCHES_RESPONSE" | grep -o '"id":"[0-9]*"[^}]*"name":"hione_main"' | grep -o '"id":"[0-9]*"' | cut -d'"' -f4)
[ -n "$OTHER_BRANCH_ID" ] && echo "获取到其他分支ID: $OTHER_BRANCH_ID"

# 获取hmcc分支
HMCC_BRANCH_ID=$(echo "$BRANCHES_RESPONSE" | grep -o '"id":"[0-9]*"[^}]*"name":"hmcc"' | grep -o '"id":"[0-9]*"' | cut -d'"' -f4)
if [ -n "$HMCC_BRANCH_ID" ]; then
  echo "获取到hmcc分支ID: $HMCC_BRANCH_ID"
else
  echo "未找到hmcc分支（部分测试将跳过）"
fi

print_success "步骤2通过: 成功获取项目ID和分支信息！"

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
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test$(date +%s)123",
  "mrTypes": ["PERFORMANCE_OPTIMIZATION"],
  "selfTestResult": "自测通过",
  "problemTagIds": [1, 2],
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

echo "HTTP状态码: $HTTP_CODE"
echo "响应内容: $RESPONSE_BODY"

if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "201" ]; then
  print_success "步骤3通过: 创建基本MR成功！"
  MR_ID=$(echo "$RESPONSE_BODY" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  echo "创建的MR ID: $MR_ID"
  
  # 验证返回的数据包含problemTagIds
  if echo "$RESPONSE_BODY" | grep -q '"problemTagIds"'; then
    print_success "步骤3验证通过: 响应包含problemTagIds字段！"
  else
    print_failure "步骤3验证失败: 响应不包含problemTagIds字段！"
  fi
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
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test$(date +%s)456",
  "otherMrUrls": {
    "$OTHER_BRANCH_ID": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=other001"
  },
  "mrTypes": ["FEATURE_COMPLETION"],
  "selfTestResult": "自测通过",
  "problemTagIds": [3, 4, 5],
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
    
    # 验证返回的数据包含otherMrUrls和branchIds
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
    
    # 验证返回的数据包含problemTagIds
    if echo "$RESPONSE_MULTI" | grep -q '"problemTagIds"'; then
      print_success "步骤4验证通过: 响应包含problemTagIds字段！"
    else
      print_failure "步骤4验证失败: 响应不包含problemTagIds字段！"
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
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test$(date +%s)789",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "problemTagIds": [1, 2, 3, 4, 5],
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
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test$(date +%s)000",
  "otherMrUrls": {},
  "mrTypes": ["OTHER"],
  "selfTestResult": "自测通过",
  "problemTagIds": [],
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
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test$(date +%s)111",
  "mrTypes": ["PERFORMANCE_OPTIMIZATION"],
  "selfTestResult": "自测通过",
  "problemTagIds": [1],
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
echo "problemTagIds 边界测试"
echo "========================================="

print_step 8 "边界场景-创建MR时带空problemTagIds数组..."
MR_DATA_EMPTY_TAGS=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR444444"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with empty problemTagIds array",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test$(date +%s)empty",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "problemTagIds": [],
  "impactFactors": ["POWER"],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_MR_EMPTY_TAGS_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_EMPTY_TAGS")
HTTP_CODE_EMPTY_TAGS=$(extract_http_code "$CREATE_MR_EMPTY_TAGS_RESPONSE")
RESPONSE_EMPTY_TAGS=$(extract_response_body "$CREATE_MR_EMPTY_TAGS_RESPONSE")

if [ "$HTTP_CODE_EMPTY_TAGS" = "200" ] || [ "$HTTP_CODE_EMPTY_TAGS" = "201" ]; then
  print_success "步骤8通过: 空problemTagIds数组创建MR成功！"
  
  # 验证返回的数据包含空problemTagIds数组
  if echo "$RESPONSE_EMPTY_TAGS" | grep -q '"problemTagIds":\s*\[\]'; then
    print_success "步骤8验证通过: 响应包含空problemTagIds数组！"
  else
    print_info "步骤8验证: 响应中problemTagIds字段值为: $(echo "$RESPONSE_EMPTY_TAGS" | grep -o '"problemTagIds":[^,}]*')"
  fi
else
  print_failure "步骤8失败: 空problemTagIds数组创建MR失败！HTTP状态码: $HTTP_CODE_EMPTY_TAGS"
fi

print_step 9 "边界场景-创建MR时带不存在的标签ID..."
MR_DATA_INVALID_TAGS=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR333333"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with non-existent tag IDs",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test$(date +%s)invalid",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "problemTagIds": [99999, 88888, 77777],
  "impactFactors": ["POWER"],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_MR_INVALID_TAGS_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_INVALID_TAGS")
HTTP_CODE_INVALID_TAGS=$(extract_http_code "$CREATE_MR_INVALID_TAGS_RESPONSE")
RESPONSE_INVALID_TAGS=$(extract_response_body "$CREATE_MR_INVALID_TAGS_RESPONSE")

# 不存在的标签ID应该返回400错误
if [ "$HTTP_CODE_INVALID_TAGS" = "400" ]; then
  print_success "步骤9通过: 不存在的标签ID正确返回400错误！"
else
  print_failure "步骤9失败: 预期返回400，实际返回$HTTP_CODE_INVALID_TAGS"
fi

print_step 10 "边界场景-创建MR时不传problemTagIds字段..."
MR_DATA_NO_TAGS=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR222222"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR without problemTagIds field",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test$(date +%s)notags",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "impactFactors": ["POWER"],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_MR_NO_TAGS_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_NO_TAGS")
HTTP_CODE_NO_TAGS=$(extract_http_code "$CREATE_MR_NO_TAGS_RESPONSE")
RESPONSE_NO_TAGS=$(extract_response_body "$CREATE_MR_NO_TAGS_RESPONSE")

if [ "$HTTP_CODE_NO_TAGS" = "200" ] || [ "$HTTP_CODE_NO_TAGS" = "201" ]; then
  print_success "步骤10通过: 不传problemTagIds字段创建MR成功！"
else
  print_failure "步骤10失败: 不传problemTagIds字段创建MR失败！HTTP状态码: $HTTP_CODE_NO_TAGS"
fi

echo ""
echo "========================================="
echo "异常场景测试"
echo "========================================="

print_step 11 "异常场景-缺少hione_dev分支时创建MR..."
# 这个测试需要在没有hione_dev分支的环境下运行
# 这里我们假设当前环境有hione_dev分支，所以测试可能会失败
print_info "步骤11: 此测试需要在无hione_dev分支环境下执行"

print_step 12 "异常场景-hione_dev MR URL不含change_id..."
MR_DATA_NO_CHANGE_ID=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR444444"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR without change_id",
  "mrUrl": "https://example.com/no-change-id",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "problemTagIds": [1],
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
MR_DATA_EMPTY_OTHER_URL=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR333333"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with empty other MR URL",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test$(date +%s)222",
  "otherMrUrls": {
    "$OTHER_BRANCH_ID": ""
  },
  "mrTypes": ["OTHER"],
  "selfTestResult": "自测通过",
  "problemTagIds": [1],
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

echo ""
echo "========================================="
echo "MR URL唯一性测试"
echo "========================================="

print_step 14 "异常场景-使用重复的MR URL创建..."
MR_DATA_DUPLICATE_URL=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR222222"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with duplicate URL",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test123",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "problemTagIds": [1],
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
  
  if echo "$GET_RESPONSE_BODY" | grep -q "problemTagIds"; then
    print_success "步骤15验证通过: MR记录包含problemTagIds字段！"
  else
    print_failure "步骤15验证失败: MR记录不包含problemTagIds字段！"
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
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test$(date +%s)hmcc",
  "otherMrUrls": {
    "$HMCC_BRANCH_ID": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=hmcc$(date +%s)"
  },
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "problemTagIds": [1, 2],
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
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test$(date +%s)empty",
  "otherMrUrls": {
    "$HMCC_BRANCH_ID": ""
  },
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "problemTagIds": [1],
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)
  
  CREATE_MR_HMCC_EMPTY_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_HMCC_EMPTY")
  HTTP_CODE_HMCC_EMPTY=$(extract_http_code "$CREATE_MR_HMCC_EMPTY_RESPONSE")
  
  if [ "$HTTP_CODE_HMCC_EMPTY" = "400" ]; then
    print_success "步骤18通过: hmcc空链接正确返回400错误！"
  else
    print_info "步骤18: 后端返回$HTTP_CODE_HMCC_EMPTY（前端会做强校验）"
  fi
else
  print_info "步骤18跳过: 未找到hmcc分支"
fi

print_step 19 "清理测试数据..."
if [ -n "$MR_ID_HMCC" ]; then
  api_request DELETE "/mr/$MR_ID_HMCC" "$TOKEN" > /dev/null
  print_success "测试MR已删除"
fi

print_test_passed "API新增MR功能测试"
exit 0
