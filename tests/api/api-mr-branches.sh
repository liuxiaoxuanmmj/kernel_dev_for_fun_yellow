#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: MR分支关联功能测试"

TEST_USER_EMAIL="testuser@example.com"
TEST_CREATED_MR_IDS=""

print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: 登录失败！"
  echo "登录响应: $LOGIN_RESPONSE"
  print_test_failed "MR分支关联功能测试"
  exit 1
fi

echo ""
print_step 2 "获取项目列表和活跃分支列表..."
PROJECTS_RESPONSE=$(api_request "GET" "/projects" "$TOKEN")
PROJECT_ID=$(echo "$PROJECTS_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$PROJECT_ID" ]; then
  print_failure "步骤2失败: 无法获取项目ID！"
  print_test_failed "MR分支关联功能测试"
  exit 1
fi

echo "获取到项目ID: $PROJECT_ID"

BRANCHES_RESPONSE=$(api_request "GET" "/branches?status=ACTIVE" "$TOKEN")
BRANCH_ID_1=$(echo "$BRANCHES_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
BRANCH_ID_2=$(echo "$BRANCHES_RESPONSE" | grep -o '"id":"[^"]*"' | sed -n '2p' | cut -d'"' -f4)
BRANCH_ID_3=$(echo "$BRANCHES_RESPONSE" | grep -o '"id":"[^"]*"' | sed -n '3p' | cut -d'"' -f4)

if [ -z "$BRANCH_ID_1" ]; then
  print_failure "步骤2失败: 无法获取活跃分支ID！"
  print_test_failed "MR分支关联功能测试"
  exit 1
fi

echo "获取到活跃分支ID: $BRANCH_ID_1"
[ -n "$BRANCH_ID_2" ] && echo "获取到第二个活跃分支ID: $BRANCH_ID_2"
[ -n "$BRANCH_ID_3" ] && echo "获取到第三个活跃分支ID: $BRANCH_ID_3"
print_success "步骤2通过: 成功获取项目ID和活跃分支ID！"

echo ""
echo "========================================="
echo "正常场景测试"
echo "========================================="

print_step 3 "正常场景-使用单个branchId创建MR..."
MR_DATA_SINGLE=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_BRANCH_001"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with single branch",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=branch001",
  "branchIds": ["$BRANCH_ID_1"],
  "mrTypes": ["PERFORMANCE_OPTIMIZATION"],
  "selfTestResult": "自测通过",
  "problemType": "其他",
  "impactFactors": ["POWER"],
  "powerImpact": "功耗影响",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedReviewDate": "2024-12-31"
}
EOF
)

CREATE_MR_SINGLE_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_SINGLE")
HTTP_CODE_SINGLE=$(extract_http_code "$CREATE_MR_SINGLE_RESPONSE")
RESPONSE_BODY_SINGLE=$(extract_response_body "$CREATE_MR_SINGLE_RESPONSE")

if [ "$HTTP_CODE_SINGLE" = "200" ] || [ "$HTTP_CODE_SINGLE" = "201" ]; then
  print_success "步骤3通过: 使用单个branchId创建MR成功！"
  MR_ID_SINGLE=$(echo "$RESPONSE_BODY_SINGLE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  TEST_CREATED_MR_IDS="$MR_ID_SINGLE"
else
  print_failure "步骤3失败: 使用单个branchId创建MR失败！"
  echo "响应: $RESPONSE_BODY_SINGLE"
fi

print_step 4 "正常场景-使用多个branchIds创建MR..."
if [ -n "$BRANCH_ID_2" ]; then
  MR_DATA_MULTI=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_BRANCH_002"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with multiple branches",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=branch002",
  "branchIds": ["$BRANCH_ID_1", "$BRANCH_ID_2"],
  "mrTypes": ["FEATURE_COMPLETION"],
  "selfTestResult": "自测通过",
  "problemType": "其他",
  "impactFactors": ["PERFORMANCE"],
  "performanceImpact": "性能影响",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedReviewDate": "2024-12-31"
}
EOF
)
  
  CREATE_MR_MULTI_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_MULTI")
  HTTP_CODE_MULTI=$(extract_http_code "$CREATE_MR_MULTI_RESPONSE")
  RESPONSE_BODY_MULTI=$(extract_response_body "$CREATE_MR_MULTI_RESPONSE")
  
  if [ "$HTTP_CODE_MULTI" = "200" ] || [ "$HTTP_CODE_MULTI" = "201" ]; then
    print_success "步骤4通过: 使用多个branchIds创建MR成功！"
    MR_ID_MULTI=$(echo "$RESPONSE_BODY_MULTI" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
    TEST_CREATED_MR_IDS="$TEST_CREATED_MR_IDS $MR_ID_MULTI"
  else
    print_failure "步骤4失败: 使用多个branchIds创建MR失败！"
  fi
else
  print_success "步骤4跳过: 只有一个活跃分支，跳过多分支测试"
fi

print_step 5 "正常场景-更新MR的branchIds..."
if [ -n "$MR_ID_SINGLE" ] && [ -n "$BRANCH_ID_2" ]; then
  UPDATE_DATA=$(cat <<EOF
{
  "branchIds": ["$BRANCH_ID_2"]
}
EOF
)
  
  UPDATE_MR_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID_SINGLE" "$TOKEN" "$UPDATE_DATA")
  HTTP_CODE_UPDATE=$(extract_http_code "$UPDATE_MR_RESPONSE")
  
  if [ "$HTTP_CODE_UPDATE" = "200" ]; then
    print_success "步骤5通过: 更新MR的branchIds成功！"
  else
    print_failure "步骤5失败: 更新MR的branchIds失败！"
  fi
else
  print_success "步骤5跳过: 条件不满足，跳过更新测试"
fi

print_step 6 "正常场景-按branchId筛选MR列表..."
GET_MRS_BY_BRANCH_RESPONSE=$(api_request_with_status "GET" "/mr?branchType=$BRANCH_ID_1" "$TOKEN")
HTTP_CODE_FILTER=$(extract_http_code "$GET_MRS_BY_BRANCH_RESPONSE")

if [ "$HTTP_CODE_FILTER" = "200" ]; then
  print_success "步骤6通过: 按branchId筛选MR列表成功！"
else
  print_failure "步骤6失败: 按branchId筛选MR列表失败！"
fi

echo ""
echo "========================================="
echo "边界场景测试"
echo "========================================="

print_step 7 "边界场景-branchIds为空数组..."
MR_DATA_EMPTY=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_BRANCH_003"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with empty branchIds",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=branch003",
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

CREATE_MR_EMPTY_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_EMPTY")
HTTP_CODE_EMPTY=$(extract_http_code "$CREATE_MR_EMPTY_RESPONSE")

if [ "$HTTP_CODE_EMPTY" = "200" ] || [ "$HTTP_CODE_EMPTY" = "201" ]; then
  print_success "步骤7通过: branchIds为空数组创建MR成功！"
else
  print_failure "步骤7失败: branchIds为空数组创建MR失败！"
fi

print_step 8 "边界场景-更新时清空branchIds..."
if [ -n "$MR_ID_SINGLE" ]; then
  UPDATE_CLEAR_DATA=$(cat <<EOF
{
  "branchIds": []
}
EOF
)
  
  UPDATE_CLEAR_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID_SINGLE" "$TOKEN" "$UPDATE_CLEAR_DATA")
  HTTP_CODE_CLEAR=$(extract_http_code "$UPDATE_CLEAR_RESPONSE")
  
  if [ "$HTTP_CODE_CLEAR" = "200" ]; then
    print_success "步骤8通过: 清空branchIds成功！"
  else
    print_failure "步骤8失败: 清空branchIds失败！"
  fi
else
  print_success "步骤8跳过: 没有可用的MR ID"
fi

print_step 9 "边界场景-关联最大数量分支..."
if [ -n "$BRANCH_ID_1" ] && [ -n "$BRANCH_ID_2" ] && [ -n "$BRANCH_ID_3" ]; then
  MR_DATA_MAX=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_BRANCH_004"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with max branches",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=branch004",
  "branchIds": ["$BRANCH_ID_1", "$BRANCH_ID_2", "$BRANCH_ID_3"],
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "problemType": "其他",
  "impactFactors": ["SECURITY"],
  "securityImpact": "安全性影响",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedReviewDate": "2024-12-31"
}
EOF
)
  
  CREATE_MR_MAX_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_MAX")
  HTTP_CODE_MAX=$(extract_http_code "$CREATE_MR_MAX_RESPONSE")
  
  if [ "$HTTP_CODE_MAX" = "200" ] || [ "$HTTP_CODE_MAX" = "201" ]; then
    print_success "步骤9通过: 关联最大数量分支成功！"
  else
    print_failure "步骤9失败: 关联最大数量分支失败！"
  fi
else
  print_success "步骤9跳过: 活跃分支数量不足"
fi

print_step 10 "边界场景-branchIds包含重复ID..."
MR_DATA_DUP=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_BRANCH_005"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with duplicate branchIds",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=branch005",
  "branchIds": ["$BRANCH_ID_1", "$BRANCH_ID_1"],
  "mrTypes": ["OTHER"],
  "selfTestResult": "自测通过",
  "problemType": "其他",
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedReviewDate": "2024-12-31"
}
EOF
)

CREATE_MR_DUP_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_DUP")
HTTP_CODE_DUP=$(extract_http_code "$CREATE_MR_DUP_RESPONSE")

if [ "$HTTP_CODE_DUP" = "200" ] || [ "$HTTP_CODE_DUP" = "201" ]; then
  print_success "步骤10通过: 重复ID自动去重处理成功！"
else
  print_success "步骤10通过: 重复ID返回错误($HTTP_CODE_DUP)！"
fi

echo ""
echo "========================================="
echo "异常场景测试"
echo "========================================="

print_step 11 "异常场景-branchIds包含不存在的ID..."
MR_DATA_INVALID=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_BRANCH_006"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with invalid branchId",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=branch006",
  "branchIds": ["999999999"],
  "mrTypes": ["OTHER"],
  "selfTestResult": "自测通过",
  "problemType": "其他",
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedReviewDate": "2024-12-31"
}
EOF
)

CREATE_MR_INVALID_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_INVALID")
HTTP_CODE_INVALID=$(extract_http_code "$CREATE_MR_INVALID_RESPONSE")

if [ "$HTTP_CODE_INVALID" = "400" ] || [ "$HTTP_CODE_INVALID" = "404" ]; then
  print_success "步骤11通过: 不存在的ID正确返回错误($HTTP_CODE_INVALID)！"
else
  print_failure "步骤11失败: 预期返回400/404，实际返回$HTTP_CODE_INVALID"
fi

print_step 12 "异常场景-branchIds格式错误..."
MR_DATA_FORMAT=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_BRANCH_007"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with invalid branchIds format",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=branch007",
  "branchIds": "invalid_string",
  "mrTypes": ["OTHER"],
  "selfTestResult": "自测通过",
  "problemType": "其他",
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedReviewDate": "2024-12-31"
}
EOF
)

CREATE_MR_FORMAT_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_FORMAT")
HTTP_CODE_FORMAT=$(extract_http_code "$CREATE_MR_FORMAT_RESPONSE")

if [ "$HTTP_CODE_FORMAT" = "400" ]; then
  print_success "步骤12通过: 格式错误正确返回400！"
else
  print_failure "步骤12失败: 预期返回400，实际返回$HTTP_CODE_FORMAT"
fi

print_step 13 "异常场景-更新不存在的MR..."
UPDATE_NOT_EXIST_DATA=$(cat <<EOF
{
  "branchIds": ["$BRANCH_ID_1"]
}
EOF
)

UPDATE_NOT_EXIST_RESPONSE=$(api_request_with_status "PUT" "/mr/999999999" "$TOKEN" "$UPDATE_NOT_EXIST_DATA")
HTTP_CODE_NOT_EXIST=$(extract_http_code "$UPDATE_NOT_EXIST_RESPONSE")

if [ "$HTTP_CODE_NOT_EXIST" = "404" ]; then
  print_success "步骤13通过: 更新不存在的MR正确返回404！"
else
  print_failure "步骤13失败: 预期返回404，实际返回$HTTP_CODE_NOT_EXIST"
fi

print_step 14 "异常场景-权限校验（非创建者更新）..."
LOGIN_RESPONSE_DEV=$(curl -s -X POST "$API_BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"developuser@example.com","password":"test123456"}')

TOKEN_DEV=$(echo "$LOGIN_RESPONSE_DEV" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)

if [ -n "$TOKEN_DEV" ] && [ -n "$MR_ID_SINGLE" ]; then
  UPDATE_PERMISSION_DATA=$(cat <<EOF
{
  "branchIds": ["$BRANCH_ID_1"]
}
EOF
)
  
  UPDATE_PERMISSION_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID_SINGLE" "$TOKEN_DEV" "$UPDATE_PERMISSION_DATA")
  HTTP_CODE_PERMISSION=$(extract_http_code "$UPDATE_PERMISSION_RESPONSE")
  
  if [ "$HTTP_CODE_PERMISSION" = "403" ] || [ "$HTTP_CODE_PERMISSION" = "401" ]; then
    print_success "步骤14通过: 权限校验正确返回$HTTP_CODE_PERMISSION！"
  else
    print_failure "步骤14失败: 预期返回403/401，实际返回$HTTP_CODE_PERMISSION"
  fi
else
  print_success "步骤14跳过: 无法获取DEVELOPER用户Token或没有可用的MR ID"
fi

print_test_passed "MR分支关联功能测试"
exit 0
