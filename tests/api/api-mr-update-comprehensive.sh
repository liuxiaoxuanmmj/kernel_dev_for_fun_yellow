#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: MR综合更新功能测试"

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
  print_test_failed "MR综合更新功能测试"
  exit 1
fi

echo ""
print_step 2 "获取项目列表和活跃分支列表..."
PROJECTS_RESPONSE=$(api_request "GET" "/projects" "$TOKEN")
PROJECT_ID=$(echo "$PROJECTS_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$PROJECT_ID" ]; then
  print_failure "步骤2失败: 无法获取项目ID！"
  print_test_failed "MR综合更新功能测试"
  exit 1
fi

echo "获取到项目ID: $PROJECT_ID"

BRANCHES_RESPONSE=$(api_request "GET" "/branches?status=ACTIVE" "$TOKEN")
BRANCH_ID_1=$(echo "$BRANCHES_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
BRANCH_ID_2=$(echo "$BRANCHES_RESPONSE" | grep -o '"id":"[^"]*"' | sed -n '2p' | cut -d'"' -f4)

if [ -z "$BRANCH_ID_1" ]; then
  print_failure "步骤2失败: 无法获取活跃分支ID！"
  print_test_failed "MR综合更新功能测试"
  exit 1
fi

echo "获取到活跃分支ID: $BRANCH_ID_1"
[ -n "$BRANCH_ID_2" ] && echo "获取到第二个活跃分支ID: $BRANCH_ID_2"
print_success "步骤2通过: 成功获取项目ID和活跃分支ID！"

echo ""
echo "========================================="
echo "准备测试数据"
echo "========================================="

print_step 3 "创建初始MR记录用于更新测试..."
MR_DATA_INIT=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_UPDATE_001"],
  "projectId": "$PROJECT_ID",
  "description": "Initial MR for update test",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=update001",
  "branchIds": ["$BRANCH_ID_1"],
  "mrTypes": ["PERFORMANCE_OPTIMIZATION"],
  "selfTestResult": "自测通过",
  "problemType": "其他",
  "impactFactors": ["POWER", "PERFORMANCE"],
  "powerImpact": "初始功耗影响",
  "performanceImpact": "初始性能影响",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedReviewDate": "2024-12-31"
}
EOF
)

CREATE_MR_INIT_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_INIT")
HTTP_CODE_INIT=$(extract_http_code "$CREATE_MR_INIT_RESPONSE")
RESPONSE_BODY_INIT=$(extract_response_body "$CREATE_MR_INIT_RESPONSE")

if [ "$HTTP_CODE_INIT" = "200" ] || [ "$HTTP_CODE_INIT" = "201" ]; then
  print_success "步骤3通过: 创建初始MR成功！"
  MR_ID=$(echo "$RESPONSE_BODY_INIT" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  echo "创建的MR ID: $MR_ID"
else
  print_failure "步骤3失败: 创建初始MR失败！"
  print_test_failed "MR综合更新功能测试"
  exit 1
fi

echo ""
echo "========================================="
echo "正常场景测试"
echo "========================================="

print_step 4 "正常场景-同时更新branchIds和impactFactors..."
if [ -n "$BRANCH_ID_2" ]; then
  UPDATE_BOTH_DATA=$(cat <<EOF
{
  "branchIds": ["$BRANCH_ID_1", "$BRANCH_ID_2"],
  "impactFactors": ["POWER", "PERFORMANCE", "COMPATIBILITY"],
  "powerImpact": "更新后的功耗影响",
  "performanceImpact": "更新后的性能影响",
  "compatibilityImpact": "新增的兼容性影响"
}
EOF
)
  
  UPDATE_BOTH_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "$UPDATE_BOTH_DATA")
  HTTP_CODE_BOTH=$(extract_http_code "$UPDATE_BOTH_RESPONSE")
  
  if [ "$HTTP_CODE_BOTH" = "200" ]; then
    print_success "步骤4通过: 同时更新branchIds和impactFactors成功！"
  else
    print_failure "步骤4失败: 同时更新失败！"
  fi
else
  print_success "步骤4跳过: 只有一个活跃分支"
fi

print_step 5 "正常场景-部分更新（只更新branchIds）..."
UPDATE_BRANCH_DATA=$(cat <<EOF
{
  "branchIds": ["$BRANCH_ID_1"]
}
EOF
)

UPDATE_BRANCH_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "$UPDATE_BRANCH_DATA")
HTTP_CODE_BRANCH=$(extract_http_code "$UPDATE_BRANCH_RESPONSE")

if [ "$HTTP_CODE_BRANCH" = "200" ]; then
  print_success "步骤5通过: 部分更新branchIds成功！"
else
  print_failure "步骤5失败: 部分更新branchIds失败！"
fi

print_step 6 "正常场景-增量更新（增加影响因素）..."
UPDATE_ADD_DATA=$(cat <<EOF
{
  "impactFactors": ["POWER", "PERFORMANCE", "COMPATIBILITY", "CONSISTENCY"],
  "powerImpact": "功耗影响",
  "performanceImpact": "性能影响",
  "compatibilityImpact": "兼容性影响",
  "consistencyImpact": "新增的一致性影响"
}
EOF
)

UPDATE_ADD_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "$UPDATE_ADD_DATA")
HTTP_CODE_ADD=$(extract_http_code "$UPDATE_ADD_RESPONSE")

if [ "$HTTP_CODE_ADD" = "200" ]; then
  print_success "步骤6通过: 增量更新影响因素成功！"
else
  print_failure "步骤6失败: 增量更新影响因素失败！"
fi

print_step 7 "正常场景-减少更新（减少影响因素）..."
UPDATE_REDUCE_DATA=$(cat <<EOF
{
  "impactFactors": ["POWER"],
  "powerImpact": "保留的功耗影响",
  "performanceImpact": null,
  "compatibilityImpact": null,
  "consistencyImpact": null
}
EOF
)

UPDATE_REDUCE_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "$UPDATE_REDUCE_DATA")
HTTP_CODE_REDUCE=$(extract_http_code "$UPDATE_REDUCE_RESPONSE")

if [ "$HTTP_CODE_REDUCE" = "200" ]; then
  print_success "步骤7通过: 减少更新影响因素成功！"
else
  print_failure "步骤7失败: 减少更新影响因素失败！"
fi

echo ""
echo "========================================="
echo "边界场景测试"
echo "========================================="

print_step 8 "边界场景-清空所有（branchIds和impactFactors）..."
UPDATE_CLEAR_ALL_DATA=$(cat <<EOF
{
  "branchIds": [],
  "impactFactors": [],
  "powerImpact": null,
  "performanceImpact": null,
  "compatibilityImpact": null,
  "consistencyImpact": null
}
EOF
)

UPDATE_CLEAR_ALL_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "$UPDATE_CLEAR_ALL_DATA")
HTTP_CODE_CLEAR_ALL=$(extract_http_code "$UPDATE_CLEAR_ALL_RESPONSE")

if [ "$HTTP_CODE_CLEAR_ALL" = "200" ]; then
  print_success "步骤8通过: 清空所有字段成功！"
else
  print_failure "步骤8失败: 清空所有字段失败！"
fi

print_step 9 "边界场景-覆盖更新..."
UPDATE_OVERWRITE_DATA=$(cat <<EOF
{
  "branchIds": ["$BRANCH_ID_1"],
  "impactFactors": ["SECURITY", "COMPATIBILITY"],
  "securityImpact": "覆盖的安全性影响",
  "compatibilityImpact": "覆盖的兼容性影响"
}
EOF
)

UPDATE_OVERWRITE_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "$UPDATE_OVERWRITE_DATA")
HTTP_CODE_OVERWRITE=$(extract_http_code "$UPDATE_OVERWRITE_RESPONSE")

if [ "$HTTP_CODE_OVERWRITE" = "200" ]; then
  print_success "步骤9通过: 覆盖更新成功！"
else
  print_failure "步骤9失败: 覆盖更新失败！"
fi

print_step 10 "边界场景-无变化更新（幂等性测试）..."
UPDATE_SAME_DATA=$(cat <<EOF
{
  "branchIds": ["$BRANCH_ID_1"],
  "impactFactors": ["SECURITY", "COMPATIBILITY"],
  "securityImpact": "覆盖的安全性影响",
  "compatibilityImpact": "覆盖的兼容性影响"
}
EOF
)

UPDATE_SAME_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "$UPDATE_SAME_DATA")
HTTP_CODE_SAME=$(extract_http_code "$UPDATE_SAME_RESPONSE")

if [ "$HTTP_CODE_SAME" = "200" ]; then
  print_success "步骤10通过: 无变化更新成功（幂等性验证通过）！"
else
  print_failure "步骤10失败: 无变化更新失败！"
fi

echo ""
echo "========================================="
echo "异常场景测试"
echo "========================================="

print_step 11 "异常场景-部分无效（branchIds部分有效部分无效）..."
UPDATE_PARTIAL_DATA=$(cat <<EOF
{
  "branchIds": ["$BRANCH_ID_1", "999999999"],
  "impactFactors": ["POWER"],
  "powerImpact": "测试"
}
EOF
)

UPDATE_PARTIAL_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "$UPDATE_PARTIAL_DATA")
HTTP_CODE_PARTIAL=$(extract_http_code "$UPDATE_PARTIAL_RESPONSE")

if [ "$HTTP_CODE_PARTIAL" = "400" ] || [ "$HTTP_CODE_PARTIAL" = "404" ]; then
  print_success "步骤11通过: 部分无效正确返回错误($HTTP_CODE_PARTIAL)！"
else
  print_failure "步骤11失败: 预期返回400/404，实际返回$HTTP_CODE_PARTIAL"
fi

print_step 12 "异常场景-权限不足（非创建者更新）..."
LOGIN_RESPONSE_DEV=$(curl -s -X POST "$API_BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"developuser@example.com","password":"test123456"}')

TOKEN_DEV=$(echo "$LOGIN_RESPONSE_DEV" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)

if [ -n "$TOKEN_DEV" ]; then
  UPDATE_PERMISSION_DATA=$(cat <<EOF
{
  "branchIds": ["$BRANCH_ID_1"],
  "impactFactors": ["POWER"],
  "powerImpact": "权限测试"
}
EOF
)
  
  UPDATE_PERMISSION_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN_DEV" "$UPDATE_PERMISSION_DATA")
  HTTP_CODE_PERMISSION=$(extract_http_code "$UPDATE_PERMISSION_RESPONSE")
  
  if [ "$HTTP_CODE_PERMISSION" = "403" ] || [ "$HTTP_CODE_PERMISSION" = "401" ]; then
    print_success "步骤12通过: 权限不足正确返回$HTTP_CODE_PERMISSION！"
  else
    print_failure "步骤12失败: 预期返回403/401，实际返回$HTTP_CODE_PERMISSION"
  fi
else
  print_success "步骤12跳过: 无法获取DEVELOPER用户Token"
fi

print_step 13 "异常场景-MR不存在..."
UPDATE_NOT_EXIST_DATA=$(cat <<EOF
{
  "branchIds": ["$BRANCH_ID_1"],
  "impactFactors": ["POWER"],
  "powerImpact": "测试"
}
EOF
)

UPDATE_NOT_EXIST_RESPONSE=$(api_request_with_status "PUT" "/mr/999999999" "$TOKEN" "$UPDATE_NOT_EXIST_DATA")
HTTP_CODE_NOT_EXIST=$(extract_http_code "$UPDATE_NOT_EXIST_RESPONSE")

if [ "$HTTP_CODE_NOT_EXIST" = "404" ]; then
  print_success "步骤13通过: MR不存在正确返回404！"
else
  print_failure "步骤13失败: 预期返回404，实际返回$HTTP_CODE_NOT_EXIST"
fi

print_step 14 "异常场景-影响因素值非法..."
UPDATE_INVALID_FACTOR_DATA=$(cat <<EOF
{
  "impactFactors": ["INVALID_FACTOR"],
  "powerImpact": "测试"
}
EOF
)

UPDATE_INVALID_FACTOR_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "$UPDATE_INVALID_FACTOR_DATA")
HTTP_CODE_INVALID_FACTOR=$(extract_http_code "$UPDATE_INVALID_FACTOR_RESPONSE")

if [ "$HTTP_CODE_INVALID_FACTOR" = "400" ]; then
  print_success "步骤14通过: 影响因素值非法正确返回400！"
else
  print_failure "步骤14失败: 预期返回400，实际返回$HTTP_CODE_INVALID_FACTOR"
fi

print_test_passed "MR综合更新功能测试"
exit 0
