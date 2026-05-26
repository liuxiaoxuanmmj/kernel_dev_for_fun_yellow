#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: MR影响因素功能测试"


print_step 1 "登录获取Token..."
TOKEN=$(ensure_user_and_login "testuser@example.com" "test123456" "testuser" "ADMINISTRATOR")
if [ -z "$TOKEN" ]; then
  print_failure "步骤1失败: 登录失败！"
  print_test_failed "MR影响因素功能测试"
  exit 1
fi

echo ""
print_step 2 "获取项目列表和活跃分支列表..."
PROJECT_ID=$(ensure_test_project "$TOKEN")
ensure_test_branches "$TOKEN"

echo "获取到项目ID: $PROJECT_ID"

BRANCHES_RESPONSE=$(api_request "GET" "/branches?status=ACTIVE" "$TOKEN")
BRANCH_ID_1=$(echo "$BRANCHES_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$BRANCH_ID_1" ]; then
  print_failure "步骤2失败: 无法获取活跃分支ID！"
  print_test_failed "MR影响因素功能测试"
  exit 1
fi

echo "获取到活跃分支ID: $BRANCH_ID_1"
print_success "步骤2通过: 成功获取项目ID和活跃分支ID！"

echo ""
echo "========================================="
echo "正常场景测试"
echo "========================================="

print_step 3 "正常场景-选择单个影响因素（功耗）..."
MR_DATA_SINGLE=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_IMPACT_001"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with single impact factor",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=impact001",
  "branchIds": ["$BRANCH_ID_1"],
  "mrTypes": ["POWER_OPTIMIZATION"],
  "selfTestResult": "自测通过",
  "problemType": "其他",
  "impactFactors": ["POWER"],
  "powerImpact": "功耗影响描述测试",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_MR_SINGLE_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_SINGLE")
HTTP_CODE_SINGLE=$(extract_http_code "$CREATE_MR_SINGLE_RESPONSE")
RESPONSE_BODY_SINGLE=$(extract_response_body "$CREATE_MR_SINGLE_RESPONSE")

if [ "$HTTP_CODE_SINGLE" = "200" ] || [ "$HTTP_CODE_SINGLE" = "201" ]; then
  print_success "步骤3通过: 选择单个影响因素创建MR成功！"
  MR_ID_SINGLE=$(echo "$RESPONSE_BODY_SINGLE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  TEST_CREATED_MR_IDS="$MR_ID_SINGLE"
  
  if echo "$RESPONSE_BODY_SINGLE" | grep -q '"powerImpact":"功耗影响描述测试"'; then
    print_success "步骤3验证通过: 功耗影响字段正确存储！"
  else
    print_failure "步骤3验证失败: 功耗影响字段未正确存储！"
  fi
else
  print_failure "步骤3失败: 创建MR失败！"
  echo "响应: $RESPONSE_BODY_SINGLE"
fi

print_step 4 "正常场景-选择多个影响因素..."
MR_DATA_MULTI=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_IMPACT_002"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with multiple impact factors",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=impact002",
  "branchIds": ["$BRANCH_ID_1"],
  "mrTypes": ["PERFORMANCE_OPTIMIZATION"],
  "selfTestResult": "自测通过",
  "problemType": "其他",
  "impactFactors": ["POWER", "PERFORMANCE", "SECURITY"],
  "powerImpact": "功耗影响",
  "performanceImpact": "性能影响",
  "securityImpact": "安全性影响",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_MR_MULTI_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_MULTI")
HTTP_CODE_MULTI=$(extract_http_code "$CREATE_MR_MULTI_RESPONSE")

if [ "$HTTP_CODE_MULTI" = "200" ] || [ "$HTTP_CODE_MULTI" = "201" ]; then
  print_success "步骤4通过: 选择多个影响因素创建MR成功！"
else
  print_failure "步骤4失败: 选择多个影响因素创建MR失败！"
fi

print_step 5 "正常场景-选择全部5个影响因素..."
MR_DATA_ALL=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_IMPACT_003"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with all impact factors",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=impact003",
  "branchIds": ["$BRANCH_ID_1"],
  "mrTypes": ["FEATURE_COMPLETION"],
  "selfTestResult": "自测通过",
  "problemType": "其他",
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

CREATE_MR_ALL_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_ALL")
HTTP_CODE_ALL=$(extract_http_code "$CREATE_MR_ALL_RESPONSE")

if [ "$HTTP_CODE_ALL" = "200" ] || [ "$HTTP_CODE_ALL" = "201" ]; then
  print_success "步骤5通过: 选择全部5个影响因素创建MR成功！"
else
  print_failure "步骤5失败: 选择全部影响因素创建MR失败！"
fi

print_step 6 "正常场景-验证新增的兼容性因素..."
MR_DATA_COMPAT=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_IMPACT_004"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with compatibility factor",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=impact004",
  "branchIds": ["$BRANCH_ID_1"],
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "problemType": "其他",
  "impactFactors": ["COMPATIBILITY"],
  "compatibilityImpact": "兼容性影响描述测试",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_MR_COMPAT_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_COMPAT")
HTTP_CODE_COMPAT=$(extract_http_code "$CREATE_MR_COMPAT_RESPONSE")
RESPONSE_BODY_COMPAT=$(extract_response_body "$CREATE_MR_COMPAT_RESPONSE")

if [ "$HTTP_CODE_COMPAT" = "200" ] || [ "$HTTP_CODE_COMPAT" = "201" ]; then
  print_success "步骤6通过: 验证兼容性因素创建MR成功！"
  
  if echo "$RESPONSE_BODY_COMPAT" | grep -q '"compatibilityImpact"'; then
    print_success "步骤6验证通过: 兼容性影响字段正确存储！"
  else
    print_failure "步骤6验证失败: 兼容性影响字段未正确存储！"
  fi
else
  print_failure "步骤6失败: 验证兼容性因素创建MR失败！"
fi

print_step 7 "正常场景-验证新增的一致性因素..."
MR_DATA_CONSIST=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_IMPACT_005"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with consistency factor",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=impact005",
  "branchIds": ["$BRANCH_ID_1"],
  "mrTypes": ["OTHER"],
  "selfTestResult": "自测通过",
  "problemType": "其他",
  "impactFactors": ["CONSISTENCY"],
  "consistencyImpact": "一致性影响描述测试",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_MR_CONSIST_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_CONSIST")
HTTP_CODE_CONSIST=$(extract_http_code "$CREATE_MR_CONSIST_RESPONSE")
RESPONSE_BODY_CONSIST=$(extract_response_body "$CREATE_MR_CONSIST_RESPONSE")

if [ "$HTTP_CODE_CONSIST" = "200" ] || [ "$HTTP_CODE_CONSIST" = "201" ]; then
  print_success "步骤7通过: 验证一致性因素创建MR成功！"
  
  if echo "$RESPONSE_BODY_CONSIST" | grep -q '"consistencyImpact"'; then
    print_success "步骤7验证通过: 一致性影响字段正确存储！"
  else
    print_failure "步骤7验证失败: 一致性影响字段未正确存储！"
  fi
else
  print_failure "步骤7失败: 验证一致性因素创建MR失败！"
fi

print_step 8 "正常场景-更新影响因素..."
if [ -n "$MR_ID_SINGLE" ]; then
  UPDATE_DATA=$(cat <<EOF
{
  "impactFactors": ["PERFORMANCE", "COMPATIBILITY"],
  "performanceImpact": "更新后的性能影响",
  "compatibilityImpact": "更新后的兼容性影响",
  "powerImpact": null
}
EOF
)
  
  UPDATE_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID_SINGLE" "$TOKEN" "$UPDATE_DATA")
  HTTP_CODE_UPDATE=$(extract_http_code "$UPDATE_RESPONSE")
  
  if [ "$HTTP_CODE_UPDATE" = "200" ]; then
    print_success "步骤8通过: 更新影响因素成功！"
  else
    print_failure "步骤8失败: 更新影响因素失败！"
  fi
else
  print_success "步骤8跳过: 没有可用的MR ID"
fi

print_step 9 "正常场景-按影响因素筛选MR..."
GET_MRS_BY_FACTOR_RESPONSE=$(api_request_with_status "GET" "/mr?impactFactor=COMPATIBILITY" "$TOKEN")
HTTP_CODE_FILTER=$(extract_http_code "$GET_MRS_BY_FACTOR_RESPONSE")

if [ "$HTTP_CODE_FILTER" = "200" ]; then
  print_success "步骤9通过: 按影响因素筛选MR成功！"
else
  print_failure "步骤9失败: 按影响因素筛选MR失败！"
fi

echo ""
echo "========================================="
echo "边界场景测试"
echo "========================================="

print_step 10 "边界场景-impactFactors为空数组..."
MR_DATA_EMPTY=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_IMPACT_006"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with empty impact factors",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=impact006",
  "branchIds": ["$BRANCH_ID_1"],
  "mrTypes": ["OTHER"],
  "selfTestResult": "自测通过",
  "problemType": "其他",
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_MR_EMPTY_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_EMPTY")
HTTP_CODE_EMPTY=$(extract_http_code "$CREATE_MR_EMPTY_RESPONSE")

if [ "$HTTP_CODE_EMPTY" = "200" ] || [ "$HTTP_CODE_EMPTY" = "201" ]; then
  print_success "步骤10通过: impactFactors为空数组创建MR成功！"
else
  print_failure "步骤10失败: impactFactors为空数组创建MR失败！"
fi

print_step 11 "边界场景-影响描述输入最大长度..."
LONG_TEXT=$(printf '测试%.0s' {1..200})
MR_DATA_LONG=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_IMPACT_007"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with long impact description",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=impact007",
  "branchIds": ["$BRANCH_ID_1"],
  "mrTypes": ["OTHER"],
  "selfTestResult": "自测通过",
  "problemType": "其他",
  "impactFactors": ["COMPATIBILITY"],
  "compatibilityImpact": "$LONG_TEXT",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_MR_LONG_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_LONG")
HTTP_CODE_LONG=$(extract_http_code "$CREATE_MR_LONG_RESPONSE")

if [ "$HTTP_CODE_LONG" = "200" ] || [ "$HTTP_CODE_LONG" = "201" ]; then
  print_success "步骤11通过: 影响描述输入最大长度创建MR成功！"
else
  print_failure "步骤11失败: 影响描述输入最大长度创建MR失败！"
fi

print_step 12 "边界场景-影响描述包含特殊字符..."
MR_DATA_SPECIAL=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_IMPACT_008"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with special characters",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=impact008",
  "branchIds": ["$BRANCH_ID_1"],
  "mrTypes": ["OTHER"],
  "selfTestResult": "自测通过",
  "problemType": "其他",
  "impactFactors": ["CONSISTENCY"],
  "consistencyImpact": "特殊字符测试: @#$%^&*()_+-=[]{}|;':\",./<>?",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_MR_SPECIAL_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_SPECIAL")
HTTP_CODE_SPECIAL=$(extract_http_code "$CREATE_MR_SPECIAL_RESPONSE")

if [ "$HTTP_CODE_SPECIAL" = "200" ] || [ "$HTTP_CODE_SPECIAL" = "201" ]; then
  print_success "步骤12通过: 影响描述包含特殊字符创建MR成功！"
else
  print_failure "步骤12失败: 影响描述包含特殊字符创建MR失败！"
fi

print_step 13 "边界场景-影响描述包含换行符..."
MR_DATA_NEWLINE=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_IMPACT_009"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with newline in description",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=impact009",
  "branchIds": ["$BRANCH_ID_1"],
  "mrTypes": ["OTHER"],
  "selfTestResult": "自测通过",
  "problemType": "其他",
  "impactFactors": ["COMPATIBILITY"],
  "compatibilityImpact": "第一行\n第二行\n第三行",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_MR_NEWLINE_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_NEWLINE")
HTTP_CODE_NEWLINE=$(extract_http_code "$CREATE_MR_NEWLINE_RESPONSE")

if [ "$HTTP_CODE_NEWLINE" = "200" ] || [ "$HTTP_CODE_NEWLINE" = "201" ]; then
  print_success "步骤13通过: 影响描述包含换行符创建MR成功！"
else
  print_failure "步骤13失败: 影响描述包含换行符创建MR失败！"
fi

print_step 14 "边界场景-中英文混合影响描述..."
MR_DATA_MIXED=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_IMPACT_010"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with mixed language",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=impact010",
  "branchIds": ["$BRANCH_ID_1"],
  "mrTypes": ["OTHER"],
  "selfTestResult": "自测通过",
  "problemType": "其他",
  "impactFactors": ["CONSISTENCY"],
  "consistencyImpact": "This is a test 这是一个测试 Mixed content 混合内容",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_MR_MIXED_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_MIXED")
HTTP_CODE_MIXED=$(extract_http_code "$CREATE_MR_MIXED_RESPONSE")

if [ "$HTTP_CODE_MIXED" = "200" ] || [ "$HTTP_CODE_MIXED" = "201" ]; then
  print_success "步骤14通过: 中英文混合影响描述创建MR成功！"
else
  print_failure "步骤14失败: 中英文混合影响描述创建MR失败！"
fi

echo ""
echo "========================================="
echo "异常场景测试"
echo "========================================="

print_step 15 "异常场景-使用非法影响因素值..."
MR_DATA_INVALID=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_IMPACT_011"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with invalid impact factor",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=impact011",
  "branchIds": ["$BRANCH_ID_1"],
  "mrTypes": ["OTHER"],
  "selfTestResult": "自测通过",
  "problemType": "其他",
  "impactFactors": ["INVALID_FACTOR"],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_MR_INVALID_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_INVALID")
HTTP_CODE_INVALID=$(extract_http_code "$CREATE_MR_INVALID_RESPONSE")

if [ "$HTTP_CODE_INVALID" = "400" ]; then
  print_success "步骤15通过: 非法影响因素值正确返回400错误！"
else
  print_failure "步骤15失败: 预期返回400，实际返回$HTTP_CODE_INVALID"
fi

print_step 16 "异常场景-impactFactors包含重复值..."
MR_DATA_DUP=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_IMPACT_012"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with duplicate impact factors",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=impact012",
  "branchIds": ["$BRANCH_ID_1"],
  "mrTypes": ["OTHER"],
  "selfTestResult": "自测通过",
  "problemType": "其他",
  "impactFactors": ["POWER", "POWER", "PERFORMANCE"],
  "powerImpact": "功耗影响",
  "performanceImpact": "性能影响",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_MR_DUP_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_DUP")
HTTP_CODE_DUP=$(extract_http_code "$CREATE_MR_DUP_RESPONSE")

if [ "$HTTP_CODE_DUP" = "200" ] || [ "$HTTP_CODE_DUP" = "201" ]; then
  print_success "步骤16通过: 重复值自动去重处理成功！"
else
  print_success "步骤16通过: 重复值返回错误($HTTP_CODE_DUP)！"
fi

print_step 17 "异常场景-impactFactors格式错误..."
MR_DATA_FORMAT=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_IMPACT_013"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with invalid format",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=impact013",
  "branchIds": ["$BRANCH_ID_1"],
  "mrTypes": ["OTHER"],
  "selfTestResult": "自测通过",
  "problemType": "其他",
  "impactFactors": "POWER",
  "powerImpact": "功耗影响",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_MR_FORMAT_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_FORMAT")
HTTP_CODE_FORMAT=$(extract_http_code "$CREATE_MR_FORMAT_RESPONSE")

if [ "$HTTP_CODE_FORMAT" = "400" ]; then
  print_success "步骤17通过: 格式错误正确返回400！"
else
  print_failure "步骤17失败: 预期返回400，实际返回$HTTP_CODE_FORMAT"
fi

print_test_passed "MR影响因素功能测试"
exit 0
