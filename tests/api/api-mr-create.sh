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
print_step 2 "获取项目列表和活跃分支列表..."
PROJECTS_RESPONSE=$(api_request "GET" "/projects" "$TOKEN")
PROJECT_ID=$(echo "$PROJECTS_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$PROJECT_ID" ]; then
  print_failure "步骤2失败: 无法获取项目ID！"
  echo "项目列表响应: $PROJECTS_RESPONSE"
  print_test_failed "API新增MR功能测试"
  exit 1
fi

echo "获取到项目ID: $PROJECT_ID"

BRANCHES_RESPONSE=$(api_request "GET" "/branches?status=ACTIVE" "$TOKEN")
BRANCH_ID_1=$(echo "$BRANCHES_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
BRANCH_ID_2=$(echo "$BRANCHES_RESPONSE" | grep -o '"id":"[^"]*"' | sed -n '2p' | cut -d'"' -f4)

if [ -z "$BRANCH_ID_1" ]; then
  print_failure "步骤2失败: 无法获取活跃分支ID！"
  echo "分支列表响应: $BRANCHES_RESPONSE"
  print_test_failed "API新增MR功能测试"
  exit 1
fi

echo "获取到活跃分支ID: $BRANCH_ID_1"
[ -n "$BRANCH_ID_2" ] && echo "获取到第二个活跃分支ID: $BRANCH_ID_2"
print_success "步骤2通过: 成功获取项目ID和活跃分支ID！"

echo ""
echo "========================================="
echo "正常场景测试"
echo "========================================="

print_step 3 "正常场景-使用有效branchIds创建MR..."
MR_DATA=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR999999"],
  "projectId": "$PROJECT_ID",
  "description": "Test new MR record with branchIds",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test123",
  "branchIds": ["$BRANCH_ID_1"],
  "mrTypes": ["PERFORMANCE_OPTIMIZATION"],
  "selfTestResult": "自测通过",
  "problemType": "PERFORMANCE",
  "impactFactors": ["POWER", "COMPATIBILITY"],
  "powerImpact": "功耗影响测试",
  "compatibilityImpact": "兼容性影响测试",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedReviewDate": "2024-12-31"
}
EOF
)

CREATE_MR_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA")
HTTP_CODE=$(extract_http_code "$CREATE_MR_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$CREATE_MR_RESPONSE")

echo "HTTP状态码: $HTTP_CODE"
echo "响应内容: $RESPONSE_BODY"

if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "201" ]; then
  print_success "步骤3通过: 使用branchIds创建MR成功！"
  MR_ID=$(echo "$RESPONSE_BODY" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  echo "创建的MR ID: $MR_ID"
else
  print_failure "步骤3失败: 创建MR失败！"
  print_test_failed "API新增MR功能测试"
  exit 1
fi

print_step 4 "正常场景-使用多个branchIds创建MR..."
if [ -n "$BRANCH_ID_2" ]; then
  MR_DATA_MULTI=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR888888"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with multiple branchIds",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test456",
  "branchIds": ["$BRANCH_ID_1", "$BRANCH_ID_2"],
  "mrTypes": ["FEATURE_COMPLETION"],
  "selfTestResult": "自测通过",
  "problemType": "其他",
  "impactFactors": ["PERFORMANCE", "SECURITY", "COMPATIBILITY", "CONSISTENCY"],
  "performanceImpact": "性能影响测试",
  "securityImpact": "安全性影响测试",
  "compatibilityImpact": "兼容性影响测试",
  "consistencyImpact": "一致性影响测试",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedReviewDate": "2024-12-31"
}
EOF
)
  
  CREATE_MR_MULTI_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_MULTI")
  HTTP_CODE_MULTI=$(extract_http_code "$CREATE_MR_MULTI_RESPONSE")
  
  if [ "$HTTP_CODE_MULTI" = "200" ] || [ "$HTTP_CODE_MULTI" = "201" ]; then
    print_success "步骤4通过: 使用多个branchIds创建MR成功！"
  else
    print_failure "步骤4失败: 使用多个branchIds创建MR失败！"
  fi
else
  print_success "步骤4跳过: 只有一个活跃分支，跳过多分支测试"
fi

print_step 5 "正常场景-选择全部5个影响因素..."
MR_DATA_ALL_FACTORS=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR777777"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with all impact factors",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test789",
  "branchIds": ["$BRANCH_ID_1"],
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "problemType": "2Cbeta",
  "impactFactors": ["POWER", "PERFORMANCE", "SECURITY", "COMPATIBILITY", "CONSISTENCY"],
  "powerImpact": "功耗影响描述",
  "performanceImpact": "性能影响描述",
  "securityImpact": "安全性影响描述",
  "compatibilityImpact": "兼容性影响描述",
  "consistencyImpact": "一致性影响描述",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedReviewDate": "2024-12-31"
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

print_step 6 "边界场景-branchIds为空数组..."
MR_DATA_EMPTY_BRANCH=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR666666"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with empty branchIds",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test000",
  "branchIds": [],
  "mrTypes": ["OTHER"],
  "selfTestResult": "自测通过",
  "problemType": "其他",
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedReviewDate": "2024-12-31"
}
EOF
)

CREATE_MR_EMPTY_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_EMPTY_BRANCH")
HTTP_CODE_EMPTY=$(extract_http_code "$CREATE_MR_EMPTY_RESPONSE")

if [ "$HTTP_CODE_EMPTY" = "200" ] || [ "$HTTP_CODE_EMPTY" = "201" ]; then
  print_success "步骤6通过: branchIds为空数组创建MR成功！"
else
  print_failure "步骤6失败: branchIds为空数组创建MR失败！"
fi

print_step 7 "边界场景-影响描述输入最大长度字符..."
LONG_TEXT=$(printf 'A%.0s' {1..500})
MR_DATA_LONG=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR555555"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with long impact description",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test111",
  "branchIds": ["$BRANCH_ID_1"],
  "mrTypes": ["PERFORMANCE_OPTIMIZATION"],
  "selfTestResult": "自测通过",
  "problemType": "weekly必解",
  "impactFactors": ["COMPATIBILITY", "CONSISTENCY"],
  "compatibilityImpact": "$LONG_TEXT",
  "consistencyImpact": "$LONG_TEXT",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedReviewDate": "2024-12-31"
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

print_step 8 "异常场景-branchIds包含不存在的ID..."
MR_DATA_INVALID_ID=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR444444"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with invalid branchId",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test222",
  "branchIds": ["999999999"],
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "problemType": "其他",
  "impactFactors": ["POWER"],
  "powerImpact": "功耗影响",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedReviewDate": "2024-12-31"
}
EOF
)

CREATE_MR_INVALID_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_INVALID_ID")
HTTP_CODE_INVALID=$(extract_http_code "$CREATE_MR_INVALID_RESPONSE")

if [ "$HTTP_CODE_INVALID" = "400" ] || [ "$HTTP_CODE_INVALID" = "404" ]; then
  print_success "步骤8通过: branchIds包含不存在的ID正确返回错误($HTTP_CODE_INVALID)！"
else
  print_failure "步骤8失败: 预期返回400/404，实际返回$HTTP_CODE_INVALID"
fi

print_step 9 "异常场景-影响因素值非法..."
MR_DATA_INVALID_FACTOR=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR333333"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with invalid impact factor",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test333",
  "branchIds": ["$BRANCH_ID_1"],
  "mrTypes": ["OTHER"],
  "selfTestResult": "自测通过",
  "problemType": "其他",
  "impactFactors": ["INVALID_FACTOR"],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedReviewDate": "2024-12-31"
}
EOF
)

CREATE_MR_INVALID_FACTOR_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_INVALID_FACTOR")
HTTP_CODE_INVALID_FACTOR=$(extract_http_code "$CREATE_MR_INVALID_FACTOR_RESPONSE")

if [ "$HTTP_CODE_INVALID_FACTOR" = "400" ]; then
  print_success "步骤9通过: 影响因素值非法正确返回400错误！"
else
  print_failure "步骤9失败: 预期返回400，实际返回$HTTP_CODE_INVALID_FACTOR"
fi

echo ""
print_step 10 "查询MR记录验证..."
GET_MR_RESPONSE=$(api_request_with_status "GET" "/mr/$MR_ID" "$TOKEN")
GET_HTTP_CODE=$(extract_http_code "$GET_MR_RESPONSE")
GET_RESPONSE_BODY=$(extract_response_body "$GET_MR_RESPONSE")

if [ "$GET_HTTP_CODE" = "200" ]; then
  print_success "步骤10通过: 查询MR记录成功！"
  
  if echo "$GET_RESPONSE_BODY" | grep -q "branchIds"; then
    print_success "步骤10验证通过: MR记录包含branchIds字段！"
  else
    print_failure "步骤10验证失败: MR记录不包含branchIds字段！"
  fi
  
  if echo "$GET_RESPONSE_BODY" | grep -q "compatibilityImpact"; then
    print_success "步骤10验证通过: MR记录包含compatibilityImpact字段！"
  else
    print_failure "步骤10验证失败: MR记录不包含compatibilityImpact字段！"
  fi
else
  print_failure "步骤10失败: 查询MR记录失败！"
fi

echo ""
print_step 11 "获取用户MR列表验证..."
USER_MRS_RESPONSE=$(api_request_with_status "GET" "/mr/user/$TEST_USER_EMAIL" "$TOKEN")
USER_MRS_HTTP_CODE=$(extract_http_code "$USER_MRS_RESPONSE")

if [ "$USER_MRS_HTTP_CODE" = "200" ]; then
  print_success "步骤11通过: 获取用户MR列表成功！"
else
  print_failure "步骤11失败: 获取用户MR列表失败！"
fi

print_test_passed "API新增MR功能测试"
exit 0
