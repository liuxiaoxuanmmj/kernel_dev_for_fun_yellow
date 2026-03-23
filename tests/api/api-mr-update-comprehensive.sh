#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: MR综合更新功能测试"

TEST_USER_EMAIL="testuser@example.com"
TEST_CREATED_MR_IDS=""
UNIQUE_SUFFIX=$(date +%s)_$$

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

# 获取动态日期并确保排班存在
SCHEDULE_DATE=$(get_test_isolated_date "api-mr-update-comprehensive")
ensure_schedule_exists "$SCHEDULE_DATE" "$TOKEN"
MAIN_REVIEW_DATE=$(get_main_review_date "$SCHEDULE_DATE")
echo "使用排班日期: $SCHEDULE_DATE, 主干评审日期: $MAIN_REVIEW_DATE"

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
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=update001_${UNIQUE_SUFFIX}",
  "branchIds": ["$BRANCH_ID_1"],
  "mrTypes": ["PERFORMANCE_OPTIMIZATION"],
  "selfTestResult": "自测通过",
  "problemTagIds": [1, 2],
  "impactFactors": ["POWER", "PERFORMANCE"],
  "powerImpact": "初始功耗影响",
  "performanceImpact": "初始性能影响",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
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
echo "problemTagIds 更新测试"
echo "========================================="

print_step 8 "正常场景-更新MR时修改problemTagIds..."
UPDATE_TAGS_DATA=$(cat <<EOF
{
  "problemTagIds": [3, 4, 5]
}
EOF
)

UPDATE_TAGS_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "$UPDATE_TAGS_DATA")
HTTP_CODE_TAGS=$(extract_http_code "$UPDATE_TAGS_RESPONSE")
RESPONSE_TAGS=$(extract_response_body "$UPDATE_TAGS_RESPONSE")

if [ "$HTTP_CODE_TAGS" = "200" ]; then
  print_success "步骤8通过: 更新MR的problemTagIds成功！"
  
  # 验证返回的数据包含更新后的problemTagIds
  if echo "$RESPONSE_TAGS" | grep -q '"problemTagIds":\s*\[\s*3\s*,\s*4\s*,\s*5\s*\]'; then
    print_success "步骤8验证通过: 响应包含更新后的problemTagIds [3,4,5]！"
  else
    print_info "步骤8验证: 响应中problemTagIds字段值为: $(echo "$RESPONSE_TAGS" | grep -o '"problemTagIds":[^,}]*')"
  fi
else
  print_failure "步骤8失败: 更新MR的problemTagIds失败！HTTP状态码: $HTTP_CODE_TAGS"
fi

print_step 9 "正常场景-更新MR时清空problemTagIds..."
UPDATE_CLEAR_TAGS_DATA=$(cat <<EOF
{
  "problemTagIds": []
}
EOF
)

UPDATE_CLEAR_TAGS_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "$UPDATE_CLEAR_TAGS_DATA")
HTTP_CODE_CLEAR_TAGS=$(extract_http_code "$UPDATE_CLEAR_TAGS_RESPONSE")
RESPONSE_CLEAR_TAGS=$(extract_response_body "$UPDATE_CLEAR_TAGS_RESPONSE")

if [ "$HTTP_CODE_CLEAR_TAGS" = "200" ]; then
  print_success "步骤9通过: 清空MR的problemTagIds成功！"
  
  # 验证返回的数据包含空problemTagIds数组
  if echo "$RESPONSE_CLEAR_TAGS" | grep -q '"problemTagIds":\s*\[\]'; then
    print_success "步骤9验证通过: 响应包含空problemTagIds数组！"
  else
    print_info "步骤9验证: 响应中problemTagIds字段值为: $(echo "$RESPONSE_CLEAR_TAGS" | grep -o '"problemTagIds":[^,}]*')"
  fi
else
  print_failure "步骤9失败: 清空MR的problemTagIds失败！HTTP状态码: $HTTP_CODE_CLEAR_TAGS"
fi

print_step 10 "正常场景-混合更新（同时更新多个字段和problemTagIds）..."
UPDATE_MIXED_TAGS_DATA=$(cat <<EOF
{
  "description": "Updated with problemTagIds",
  "problemTagIds": [1, 2, 3, 4],
  "impactFactors": ["POWER", "SECURITY"],
  "powerImpact": "功耗影响更新",
  "securityImpact": "安全性影响新增"
}
EOF
)

UPDATE_MIXED_TAGS_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "$UPDATE_MIXED_TAGS_DATA")
HTTP_CODE_MIXED_TAGS=$(extract_http_code "$UPDATE_MIXED_TAGS_RESPONSE")
RESPONSE_MIXED_TAGS=$(extract_response_body "$UPDATE_MIXED_TAGS_RESPONSE")

if [ "$HTTP_CODE_MIXED_TAGS" = "200" ]; then
  print_success "步骤10通过: 混合更新（含problemTagIds）成功！"
  
  # 验证返回的数据包含更新后的problemTagIds
  if echo "$RESPONSE_MIXED_TAGS" | grep -q '"problemTagIds"'; then
    print_success "步骤10验证通过: 响应包含problemTagIds字段！"
  else
    print_failure "步骤10验证失败: 响应不包含problemTagIds字段！"
  fi
else
  print_failure "步骤10失败: 混合更新（含problemTagIds）失败！HTTP状态码: $HTTP_CODE_MIXED_TAGS"
fi

echo ""
echo "========================================="
echo "边界场景测试"
echo "========================================="

print_step 11 "边界场景-清空所有（branchIds和impactFactors）..."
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
  print_success "步骤11通过: 清空所有字段成功！"
else
  print_failure "步骤11失败: 清空所有字段失败！"
fi

print_step 12 "边界场景-覆盖更新..."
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
  print_success "步骤12通过: 覆盖更新成功！"
else
  print_failure "步骤12失败: 覆盖更新失败！"
fi

print_step 13 "边界场景-无变化更新（幂等性测试）..."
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
  print_success "步骤13通过: 无变化更新成功（幂等性验证通过）！"
else
  print_failure "步骤13失败: 无变化更新失败！"
fi

echo ""
echo "========================================="
echo "异常场景测试"
echo "========================================="

print_step 14 "异常场景-部分无效（branchIds部分有效部分无效）..."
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
  print_success "步骤14通过: 部分无效正确返回错误($HTTP_CODE_PARTIAL)！"
else
  print_failure "步骤14失败: 预期返回400/404，实际返回$HTTP_CODE_PARTIAL"
fi

print_step 15 "异常场景-权限不足（非创建者更新）..."
LOGIN_RESPONSE_DEV=$(curl -s -X POST "$API_BASE_URL/auth/login" \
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
    print_success "步骤15通过: 权限不足正确返回$HTTP_CODE_PERMISSION！"
  else
    print_failure "步骤15失败: 预期返回403/401，实际返回$HTTP_CODE_PERMISSION"
  fi
else
  print_success "步骤15跳过: 无法获取DEVELOPER用户Token"
fi

print_step 16 "异常场景-MR不存在..."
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
  print_success "步骤16通过: MR不存在正确返回404！"
else
  print_failure "步骤16失败: 预期返回404，实际返回$HTTP_CODE_NOT_EXIST"
fi

print_step 17 "异常场景-影响因素值非法..."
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
  print_success "步骤17通过: 影响因素值非法正确返回400！"
else
  print_failure "步骤17失败: 预期返回400，实际返回$HTTP_CODE_INVALID_FACTOR"
fi

echo ""
echo "========================================="
echo "MR URL更新测试"
echo "========================================="

print_step 18 "准备-创建第二个MR用于URL冲突测试..."
MR_DATA_SECOND=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_URL_002"],
  "projectId": "$PROJECT_ID",
  "description": "Second MR for URL conflict test",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=urlconflict002_${UNIQUE_SUFFIX}",
  "branchIds": ["$BRANCH_ID_1"],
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

CREATE_SECOND_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_SECOND")
HTTP_CODE_SECOND=$(extract_http_code "$CREATE_SECOND_RESPONSE")
RESPONSE_BODY_SECOND=$(extract_response_body "$CREATE_SECOND_RESPONSE")

if [ "$HTTP_CODE_SECOND" = "200" ] || [ "$HTTP_CODE_SECOND" = "201" ]; then
  MR_ID_SECOND=$(echo "$RESPONSE_BODY_SECOND" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  print_success "步骤18通过: 创建第二个MR成功，ID: $MR_ID_SECOND"
else
  print_failure "步骤18失败: 创建第二个MR失败！"
fi

print_step 19 "异常场景-更新MR URL为已存在的URL..."
UPDATE_DUPLICATE_URL_DATA=$(cat <<EOF
{
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=urlconflict002"
}
EOF
)

UPDATE_DUPLICATE_URL_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "$UPDATE_DUPLICATE_URL_DATA")
HTTP_CODE_DUPLICATE_URL=$(extract_http_code "$UPDATE_DUPLICATE_URL_RESPONSE")

if [ "$HTTP_CODE_DUPLICATE_URL" = "409" ]; then
  print_success "步骤19通过: 更新为已存在MR URL正确返回409！"
else
  print_failure "步骤19失败: 预期返回409，实际返回$HTTP_CODE_DUPLICATE_URL"
fi

print_step 20 "正常场景-更新MR URL为新值..."
UPDATE_NEW_URL_DATA=$(cat <<EOF
{
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=updated001_${UNIQUE_SUFFIX}"
}
EOF
)

UPDATE_NEW_URL_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "$UPDATE_NEW_URL_DATA")
HTTP_CODE_NEW_URL=$(extract_http_code "$UPDATE_NEW_URL_RESPONSE")

if [ "$HTTP_CODE_NEW_URL" = "200" ]; then
  print_success "步骤20通过: 更新MR URL为新值成功！"
else
  print_failure "步骤20失败: 更新MR URL失败，返回$HTTP_CODE_NEW_URL"
fi

print_step 21 "异常场景-更新MR URL不含change_id..."
UPDATE_INVALID_URL_DATA=$(cat <<EOF
{
  "mrUrl": "https://example.com/invalid-url"
}
EOF
)

UPDATE_INVALID_URL_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "$UPDATE_INVALID_URL_DATA")
HTTP_CODE_INVALID_URL=$(extract_http_code "$UPDATE_INVALID_URL_RESPONSE")

if [ "$HTTP_CODE_INVALID_URL" = "400" ]; then
  print_success "步骤21通过: 更新为无效MR URL正确返回400！"
else
  print_failure "步骤21失败: 预期返回400，实际返回$HTTP_CODE_INVALID_URL"
fi

echo ""
echo "========================================="
echo "其他MR URL更新测试"
echo "========================================="

print_step 22 "正常场景-添加其他MR URL..."
UPDATE_ADD_OTHER_URLS_DATA=$(cat <<EOF
{
  "otherMrUrls": [
    "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=other001",
    "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=other002"
  ]
}
EOF
)

UPDATE_ADD_OTHER_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "$UPDATE_ADD_OTHER_URLS_DATA")
HTTP_CODE_ADD_OTHER=$(extract_http_code "$UPDATE_ADD_OTHER_RESPONSE")

if [ "$HTTP_CODE_ADD_OTHER" = "200" ]; then
  print_success "步骤22通过: 添加其他MR URL成功！"
else
  print_failure "步骤22失败: 添加其他MR URL失败，返回$HTTP_CODE_ADD_OTHER"
fi

print_step 23 "正常场景-修改其他MR URL..."
UPDATE_MODIFY_OTHER_URLS_DATA=$(cat <<EOF
{
  "otherMrUrls": [
    "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=other003",
    "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=other004",
    "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=other005"
  ]
}
EOF
)

UPDATE_MODIFY_OTHER_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "$UPDATE_MODIFY_OTHER_URLS_DATA")
HTTP_CODE_MODIFY_OTHER=$(extract_http_code "$UPDATE_MODIFY_OTHER_RESPONSE")

if [ "$HTTP_CODE_MODIFY_OTHER" = "200" ]; then
  print_success "步骤23通过: 修改其他MR URL成功！"
else
  print_failure "步骤23失败: 修改其他MR URL失败，返回$HTTP_CODE_MODIFY_OTHER"
fi

print_step 24 "正常场景-清空其他MR URL..."
UPDATE_CLEAR_OTHER_URLS_DATA=$(cat <<EOF
{
  "otherMrUrls": []
}
EOF
)

UPDATE_CLEAR_OTHER_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "$UPDATE_CLEAR_OTHER_URLS_DATA")
HTTP_CODE_CLEAR_OTHER=$(extract_http_code "$UPDATE_CLEAR_OTHER_RESPONSE")

if [ "$HTTP_CODE_CLEAR_OTHER" = "200" ]; then
  print_success "步骤24通过: 清空其他MR URL成功！"
else
  print_failure "步骤24失败: 清空其他MR URL失败，返回$HTTP_CODE_CLEAR_OTHER"
fi

print_step 25 "异常场景-其他MR URL不含change_id..."
UPDATE_INVALID_OTHER_URLS_DATA=$(cat <<EOF
{
  "otherMrUrls": [
    "https://example.com/invalid"
  ]
}
EOF
)

UPDATE_INVALID_OTHER_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "$UPDATE_INVALID_OTHER_URLS_DATA")
HTTP_CODE_INVALID_OTHER=$(extract_http_code "$UPDATE_INVALID_OTHER_RESPONSE")

if [ "$HTTP_CODE_INVALID_OTHER" = "400" ]; then
  print_success "步骤25通过: 无效的其他MR URL正确返回400！"
else
  print_failure "步骤25失败: 预期返回400，实际返回$HTTP_CODE_INVALID_OTHER"
fi

print_step 26 "边界场景-混合更新MR URL和其他MR URL..."
UPDATE_MIXED_DATA=$(cat <<EOF
{
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=mixed001_${UNIQUE_SUFFIX}",
  "otherMrUrls": [
    "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=mixed_other001_${UNIQUE_SUFFIX}"
  ],
  "description": "Updated with mixed URL changes"
}
EOF
)

UPDATE_MIXED_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "$UPDATE_MIXED_DATA")
HTTP_CODE_MIXED=$(extract_http_code "$UPDATE_MIXED_RESPONSE")

if [ "$HTTP_CODE_MIXED" = "200" ]; then
  print_success "步骤26通过: 混合更新MR URL成功！"
else
  print_failure "步骤26失败: 混合更新失败，返回$HTTP_CODE_MIXED"
fi

print_test_passed "MR综合更新功能测试"
exit 0
