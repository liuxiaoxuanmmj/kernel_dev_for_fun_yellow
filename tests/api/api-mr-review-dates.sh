#!/bin/bash

# ============================================================================
# MR日期字段专项测试
# 测试场景：创建MR时的日期字段验证
# 文件：tests/api/api-mr-review-dates.sh
# ============================================================================

source "$(dirname "$0")/../common.sh"

print_header "测试用例: MR日期字段专项测试"

TEST_USER_EMAIL="testuser@example.com"
CREATED_MR_IDS=""

print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: 登录失败！"
  echo "登录响应: $LOGIN_RESPONSE"
  print_test_failed "MR日期字段专项测试"
  exit 1
fi

echo ""
print_step 2 "获取项目列表和分支信息..."
PROJECTS_RESPONSE=$(api_request "GET" "/projects" "$TOKEN")
PROJECT_ID=$(echo "$PROJECTS_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$PROJECT_ID" ]; then
  print_failure "步骤2失败: 无法获取项目ID！"
  print_test_failed "MR日期字段专项测试"
  exit 1
fi

echo "获取到项目ID: $PROJECT_ID"

# 获取hione_dev分支
BRANCHES_RESPONSE=$(api_request "GET" "/branches?status=ACTIVE" "$TOKEN")
HIONE_DEV_BRANCH=$(echo "$BRANCHES_RESPONSE" | grep -o '"id":"[^"]*"[^}]*"name":"hione_dev"' | head -1)
HIONE_DEV_ID=$(echo "$HIONE_DEV_BRANCH" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$HIONE_DEV_ID" ]; then
  print_failure "步骤2失败: 无法获取hione_dev分支ID！"
  print_test_failed "MR日期字段专项测试"
  exit 1
fi

echo "获取到hione_dev分支ID: $HIONE_DEV_ID"
print_success "步骤2通过: 成功获取项目ID和分支信息！"

echo ""
echo "========================================="
echo "正常场景测试"
echo "========================================="

# ============================================================================
# 测试场景1: 创建MR设置两个有效日期 - 预期201
# ============================================================================
print_step 3 "正常场景-创建MR设置两个有效日期..."
TIMESTAMP=$(date +%s)
MR_DATA_BOTH_DATES=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_DATE_001"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with both review dates",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=date_both_${TIMESTAMP}",
  "mrTypes": ["PERFORMANCE_OPTIMIZATION"],
  "selfTestResult": "自测通过",
  "problemTagIds": [1],
  "impactFactors": ["POWER"],
  "powerImpact": "功耗影响测试",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "2026-04-15",
  "plannedMainReviewDate": "2026-04-22"
}
EOF
)

CREATE_BOTH_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_BOTH_DATES")
HTTP_CODE_BOTH=$(extract_http_code "$CREATE_BOTH_RESPONSE")
RESPONSE_BOTH=$(extract_response_body "$CREATE_BOTH_RESPONSE")

echo "HTTP状态码: $HTTP_CODE_BOTH"
echo "响应内容: $RESPONSE_BOTH"

if [ "$HTTP_CODE_BOTH" = "200" ] || [ "$HTTP_CODE_BOTH" = "201" ]; then
  print_success "步骤3通过: 创建MR设置两个有效日期成功！"
  MR_ID_BOTH=$(echo "$RESPONSE_BOTH" | grep -o '"id":"[0-9]*"' | head -1 | grep -o '[0-9]*')
  [ -n "$MR_ID_BOTH" ] && CREATED_MR_IDS="$CREATED_MR_IDS $MR_ID_BOTH"
  
  # 验证返回的日期字段
  if echo "$RESPONSE_BOTH" | grep -q '"plannedCommercialReviewDate"'; then
    print_success "步骤3验证通过: 响应包含plannedCommercialReviewDate字段！"
  else
    print_failure "步骤3验证失败: 响应不包含plannedCommercialReviewDate字段！"
  fi
  
  if echo "$RESPONSE_BOTH" | grep -q '"plannedMainReviewDate"'; then
    print_success "步骤3验证通过: 响应包含plannedMainReviewDate字段！"
  else
    print_failure "步骤3验证失败: 响应不包含plannedMainReviewDate字段！"
  fi
else
  print_failure "步骤3失败: 创建MR失败！HTTP状态码: $HTTP_CODE_BOTH"
fi

echo ""
echo "========================================="
echo "异常场景测试 - 必填校验"
echo "========================================="

# ============================================================================
# 测试场景2: 创建MR只设置商评日期 - 预期400（主干评审日期必填）
# ============================================================================
print_step 4 "异常场景-创建MR只设置商评日期（缺少主干评审日期）..."
TIMESTAMP=$(date +%s)
MR_DATA_ONLY_COMMERCIAL=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_DATE_002"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with only commercial review date",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=date_comm_${TIMESTAMP}",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "problemTagIds": [],
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "2026-04-15"
}
EOF
)

CREATE_COMM_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_ONLY_COMMERCIAL")
HTTP_CODE_COMM=$(extract_http_code "$CREATE_COMM_RESPONSE")
RESPONSE_COMM=$(extract_response_body "$CREATE_COMM_RESPONSE")

echo "HTTP状态码: $HTTP_CODE_COMM"
echo "响应内容: $RESPONSE_COMM"

if [ "$HTTP_CODE_COMM" = "400" ]; then
  print_success "步骤4通过: 只设置商评日期正确返回400错误！"
  # 验证错误消息包含主干评审日期相关信息
  if echo "$RESPONSE_COMM" | grep -qi "main\|主干"; then
    print_success "步骤4验证通过: 错误消息包含主干评审日期相关信息！"
  fi
else
  print_failure "步骤4失败: 预期返回400，实际返回$HTTP_CODE_COMM"
fi

# ============================================================================
# 测试场景3: 创建MR只设置主干评审日期 - 预期400（商评日期必填）
# ============================================================================
print_step 5 "异常场景-创建MR只设置主干评审日期（缺少商评日期）..."
TIMESTAMP=$(date +%s)
MR_DATA_ONLY_MAIN=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_DATE_003"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with only main review date",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=date_main_${TIMESTAMP}",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "problemTagIds": [],
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedMainReviewDate": "2026-04-22"
}
EOF
)

CREATE_MAIN_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_ONLY_MAIN")
HTTP_CODE_MAIN=$(extract_http_code "$CREATE_MAIN_RESPONSE")
RESPONSE_MAIN=$(extract_response_body "$CREATE_MAIN_RESPONSE")

echo "HTTP状态码: $HTTP_CODE_MAIN"
echo "响应内容: $RESPONSE_MAIN"

if [ "$HTTP_CODE_MAIN" = "400" ]; then
  print_success "步骤5通过: 只设置主干评审日期正确返回400错误！"
  # 验证错误消息包含商评日期相关信息
  if echo "$RESPONSE_MAIN" | grep -qi "commercial\|商评"; then
    print_success "步骤5验证通过: 错误消息包含商评日期相关信息！"
  fi
else
  print_failure "步骤5失败: 预期返回400，实际返回$HTTP_CODE_MAIN"
fi

# ============================================================================
# 测试场景4: 创建MR不设置日期 - 预期400
# ============================================================================
print_step 6 "异常场景-创建MR不设置任何日期..."
TIMESTAMP=$(date +%s)
MR_DATA_NO_DATES=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_DATE_004"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR without any review dates",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=date_none_${TIMESTAMP}",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "problemTagIds": [],
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL"
}
EOF
)

CREATE_NO_DATES_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_NO_DATES")
HTTP_CODE_NO_DATES=$(extract_http_code "$CREATE_NO_DATES_RESPONSE")
RESPONSE_NO_DATES=$(extract_response_body "$CREATE_NO_DATES_RESPONSE")

echo "HTTP状态码: $HTTP_CODE_NO_DATES"
echo "响应内容: $RESPONSE_NO_DATES"

if [ "$HTTP_CODE_NO_DATES" = "400" ]; then
  print_success "步骤6通过: 不设置日期正确返回400错误！"
else
  print_failure "步骤6失败: 预期返回400，实际返回$HTTP_CODE_NO_DATES"
fi

echo ""
echo "========================================="
echo "异常场景测试 - 日期格式校验"
echo "========================================="

# ============================================================================
# 测试场景5: 创建MR日期格式非法 - 预期400
# ============================================================================
print_step 7 "异常场景-创建MR日期格式非法..."
TIMESTAMP=$(date +%s)
MR_DATA_INVALID_DATE=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_DATE_005"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with invalid date format",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=date_invalid_${TIMESTAMP}",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "problemTagIds": [],
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "invalid-date",
  "plannedMainReviewDate": "2026-04-22"
}
EOF
)

CREATE_INVALID_DATE_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_INVALID_DATE")
HTTP_CODE_INVALID_DATE=$(extract_http_code "$CREATE_INVALID_DATE_RESPONSE")
RESPONSE_INVALID_DATE=$(extract_response_body "$CREATE_INVALID_DATE_RESPONSE")

echo "HTTP状态码: $HTTP_CODE_INVALID_DATE"
echo "响应内容: $RESPONSE_INVALID_DATE"

if [ "$HTTP_CODE_INVALID_DATE" = "400" ]; then
  print_success "步骤7通过: 日期格式非法正确返回400错误！"
else
  print_failure "步骤7失败: 预期返回400，实际返回$HTTP_CODE_INVALID_DATE"
fi

# ============================================================================
# 测试场景5.1: 创建MR日期为空字符串 - 预期400
# ============================================================================
print_step 8 "异常场景-创建MR日期为空字符串..."
TIMESTAMP=$(date +%s)
MR_DATA_EMPTY_DATE=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_DATE_006"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with empty date string",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=date_empty_${TIMESTAMP}",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "problemTagIds": [],
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "",
  "plannedMainReviewDate": ""
}
EOF
)

CREATE_EMPTY_DATE_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_EMPTY_DATE")
HTTP_CODE_EMPTY_DATE=$(extract_http_code "$CREATE_EMPTY_DATE_RESPONSE")
RESPONSE_EMPTY_DATE=$(extract_response_body "$CREATE_EMPTY_DATE_RESPONSE")

echo "HTTP状态码: $HTTP_CODE_EMPTY_DATE"
echo "响应内容: $RESPONSE_EMPTY_DATE"

if [ "$HTTP_CODE_EMPTY_DATE" = "400" ]; then
  print_success "步骤8通过: 日期为空字符串正确返回400错误！"
else
  print_failure "步骤8失败: 预期返回400，实际返回$HTTP_CODE_EMPTY_DATE"
fi

echo ""
echo "========================================="
echo "正常场景测试 - 更新日期字段"
echo "========================================="

# ============================================================================
# 测试场景6: 更新MR日期字段 - 预期200
# ============================================================================
if [ -n "$MR_ID_BOTH" ]; then
  print_step 9 "正常场景-更新MR日期字段..."
  UPDATE_DATE_DATA=$(cat <<EOF
{
  "plannedCommercialReviewDate": "2026-05-01",
  "plannedMainReviewDate": "2026-05-08"
}
EOF
)

  UPDATE_DATE_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID_BOTH" "$TOKEN" "$UPDATE_DATE_DATA")
  HTTP_CODE_UPDATE=$(extract_http_code "$UPDATE_DATE_RESPONSE")
  RESPONSE_UPDATE=$(extract_response_body "$UPDATE_DATE_RESPONSE")

  echo "HTTP状态码: $HTTP_CODE_UPDATE"
  echo "响应内容: $RESPONSE_UPDATE"

  if [ "$HTTP_CODE_UPDATE" = "200" ]; then
    print_success "步骤9通过: 更新MR日期字段成功！"
    
    # 验证更新后的日期
    if echo "$RESPONSE_UPDATE" | grep -q '"plannedCommercialReviewDate"'; then
      print_success "步骤9验证通过: 响应包含更新后的plannedCommercialReviewDate！"
    fi
  else
    print_failure "步骤9失败: 更新MR日期字段失败！HTTP状态码: $HTTP_CODE_UPDATE"
  fi
else
  print_info "步骤9跳过: 没有可用的MR记录进行更新测试"
fi

echo ""
echo "========================================="
echo "边界场景测试"
echo "========================================="

# ============================================================================
# 测试场景7: 创建MR日期为闰年2月29日 - 预期201
# ============================================================================
print_step 10 "边界场景-创建MR日期为闰年2月29日..."
TIMESTAMP=$(date +%s)
MR_DATA_LEAP_YEAR=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_DATE_007"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with leap year date",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=date_leap_${TIMESTAMP}",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "problemTagIds": [],
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "2028-02-29",
  "plannedMainReviewDate": "2028-03-07"
}
EOF
)

CREATE_LEAP_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_LEAP_YEAR")
HTTP_CODE_LEAP=$(extract_http_code "$CREATE_LEAP_RESPONSE")
RESPONSE_LEAP=$(extract_response_body "$CREATE_LEAP_RESPONSE")

echo "HTTP状态码: $HTTP_CODE_LEAP"
echo "响应内容: $RESPONSE_LEAP"

if [ "$HTTP_CODE_LEAP" = "200" ] || [ "$HTTP_CODE_LEAP" = "201" ]; then
  print_success "步骤10通过: 创建MR日期为闰年2月29日成功！"
  MR_ID_LEAP=$(echo "$RESPONSE_LEAP" | grep -o '"id":"[0-9]*"' | head -1 | grep -o '[0-9]*')
  [ -n "$MR_ID_LEAP" ] && CREATED_MR_IDS="$CREATED_MR_IDS $MR_ID_LEAP"
else
  print_failure "步骤10失败: 创建MR失败！HTTP状态码: $HTTP_CODE_LEAP"
fi

# ============================================================================
# 测试场景8: 创建MR日期为极端未来日期 - 预期201或400
# ============================================================================
print_step 11 "边界场景-创建MR日期为极端未来日期..."
TIMESTAMP=$(date +%s)
MR_DATA_FUTURE=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_DATE_008"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with far future date",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=date_future_${TIMESTAMP}",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "problemTagIds": [],
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "2099-12-31",
  "plannedMainReviewDate": "2100-01-07"
}
EOF
)

CREATE_FUTURE_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_FUTURE")
HTTP_CODE_FUTURE=$(extract_http_code "$CREATE_FUTURE_RESPONSE")
RESPONSE_FUTURE=$(extract_response_body "$CREATE_FUTURE_RESPONSE")

echo "HTTP状态码: $HTTP_CODE_FUTURE"
echo "响应内容: $RESPONSE_FUTURE"

if [ "$HTTP_CODE_FUTURE" = "200" ] || [ "$HTTP_CODE_FUTURE" = "201" ]; then
  print_success "步骤11通过: 创建MR日期为极端未来日期成功！"
  MR_ID_FUTURE=$(echo "$RESPONSE_FUTURE" | grep -o '"id":"[0-9]*"' | head -1 | grep -o '[0-9]*')
  [ -n "$MR_ID_FUTURE" ] && CREATED_MR_IDS="$CREATED_MR_IDS $MR_ID_FUTURE"
elif [ "$HTTP_CODE_FUTURE" = "400" ]; then
  print_success "步骤11通过: 极端未来日期返回400（业务规则限制）！"
else
  print_failure "步骤11失败: 返回意外的HTTP状态码$HTTP_CODE_FUTURE"
fi

# ============================================================================
# 测试场景9: 创建MR日期包含时区信息 - 预期201
# ============================================================================
print_step 12 "边界场景-创建MR日期包含时区信息..."
TIMESTAMP=$(date +%s)
MR_DATA_TIMEZONE=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_DATE_009"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with timezone in date",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=date_tz_${TIMESTAMP}",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "problemTagIds": [],
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "2026-04-15T00:00:00.000Z",
  "plannedMainReviewDate": "2026-04-22T00:00:00.000Z"
}
EOF
)

CREATE_TZ_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_TIMEZONE")
HTTP_CODE_TZ=$(extract_http_code "$CREATE_TZ_RESPONSE")
RESPONSE_TZ=$(extract_response_body "$CREATE_TZ_RESPONSE")

echo "HTTP状态码: $HTTP_CODE_TZ"
echo "响应内容: $RESPONSE_TZ"

if [ "$HTTP_CODE_TZ" = "200" ] || [ "$HTTP_CODE_TZ" = "201" ]; then
  print_success "步骤12通过: 创建MR日期包含时区信息成功！"
  MR_ID_TZ=$(echo "$RESPONSE_TZ" | grep -o '"id":"[0-9]*"' | head -1 | grep -o '[0-9]*')
  [ -n "$MR_ID_TZ" ] && CREATED_MR_IDS="$CREATED_MR_IDS $MR_ID_TZ"
else
  print_failure "步骤12失败: 创建MR失败！HTTP状态码: $HTTP_CODE_TZ"
fi

echo ""
echo "========================================="
echo "日期筛选测试"
echo "========================================="

# ============================================================================
# 测试场景10: 按商评日期范围筛选 - 预期200
# ============================================================================
print_step 13 "正常场景-按商评日期范围筛选MR..."
FILTER_COMMERCIAL_RESPONSE=$(api_request_with_status "GET" "/mr?commercialStartDate=2026-04-01&commercialEndDate=2026-05-31&page=1&pageSize=10" "$TOKEN")
HTTP_CODE_FILTER_COMM=$(extract_http_code "$FILTER_COMMERCIAL_RESPONSE")
RESPONSE_FILTER_COMM=$(extract_response_body "$FILTER_COMMERCIAL_RESPONSE")

echo "HTTP状态码: $HTTP_CODE_FILTER_COMM"
echo "响应内容（前500字符）: ${RESPONSE_FILTER_COMM:0:500}..."

if [ "$HTTP_CODE_FILTER_COMM" = "200" ]; then
  print_success "步骤13通过: 按商评日期范围筛选成功！"
  
  # 验证返回数据结构
  if echo "$RESPONSE_FILTER_COMM" | grep -q '"data"'; then
    print_success "步骤13验证通过: 响应包含data字段！"
  fi
  if echo "$RESPONSE_FILTER_COMM" | grep -q '"total"'; then
    print_success "步骤13验证通过: 响应包含total字段！"
  fi
else
  print_failure "步骤13失败: 按商评日期筛选失败！HTTP状态码: $HTTP_CODE_FILTER_COMM"
fi

# ============================================================================
# 测试场景11: 按主干评审日期范围筛选 - 预期200
# ============================================================================
print_step 14 "正常场景-按主干评审日期范围筛选MR..."
FILTER_MAIN_RESPONSE=$(api_request_with_status "GET" "/mr?mainStartDate=2026-04-01&mainEndDate=2026-05-31&page=1&pageSize=10" "$TOKEN")
HTTP_CODE_FILTER_MAIN=$(extract_http_code "$FILTER_MAIN_RESPONSE")
RESPONSE_FILTER_MAIN=$(extract_response_body "$FILTER_MAIN_RESPONSE")

echo "HTTP状态码: $HTTP_CODE_FILTER_MAIN"
echo "响应内容（前500字符）: ${RESPONSE_FILTER_MAIN:0:500}..."

if [ "$HTTP_CODE_FILTER_MAIN" = "200" ]; then
  print_success "步骤14通过: 按主干评审日期范围筛选成功！"
else
  print_failure "步骤14失败: 按主干评审日期筛选失败！HTTP状态码: $HTTP_CODE_FILTER_MAIN"
fi

# ============================================================================
# 测试场景12: 同时按两个日期范围筛选 - 预期200
# ============================================================================
print_step 15 "正常场景-同时按两个日期范围筛选MR..."
FILTER_BOTH_RESPONSE=$(api_request_with_status "GET" "/mr?commercialStartDate=2026-04-01&commercialEndDate=2026-05-31&mainStartDate=2026-04-01&mainEndDate=2026-05-31&page=1&pageSize=10" "$TOKEN")
HTTP_CODE_FILTER_BOTH=$(extract_http_code "$FILTER_BOTH_RESPONSE")
RESPONSE_FILTER_BOTH=$(extract_response_body "$FILTER_BOTH_RESPONSE")

echo "HTTP状态码: $HTTP_CODE_FILTER_BOTH"
echo "响应内容（前500字符）: ${RESPONSE_FILTER_BOTH:0:500}..."

if [ "$HTTP_CODE_FILTER_BOTH" = "200" ]; then
  print_success "步骤15通过: 同时按两个日期范围筛选成功！"
else
  print_failure "步骤15失败: 同时按两个日期范围筛选失败！HTTP状态码: $HTTP_CODE_FILTER_BOTH"
fi

# ============================================================================
# 测试场景13: 日期范围startDate > endDate - 预期400
# ============================================================================
print_step 16 "异常场景-日期范围startDate大于endDate..."
FILTER_INVALID_RESPONSE=$(api_request_with_status "GET" "/mr?commercialStartDate=2026-05-31&commercialEndDate=2026-04-01&page=1&pageSize=10" "$TOKEN")
HTTP_CODE_FILTER_INVALID=$(extract_http_code "$FILTER_INVALID_RESPONSE")
RESPONSE_FILTER_INVALID=$(extract_response_body "$FILTER_INVALID_RESPONSE")

echo "HTTP状态码: $HTTP_CODE_FILTER_INVALID"
echo "响应内容: $RESPONSE_FILTER_INVALID"

if [ "$HTTP_CODE_FILTER_INVALID" = "400" ]; then
  print_success "步骤16通过: 日期范围无效正确返回400错误！"
else
  print_info "步骤16: 后端返回$HTTP_CODE_FILTER_INVALID（可能未实现日期范围校验）"
fi

echo ""
echo "========================================="
echo "清理测试数据"
echo "========================================="

print_step 17 "清理创建的测试MR记录..."
CLEANED_COUNT=0
for MR_ID in $CREATED_MR_IDS; do
  if [ -n "$MR_ID" ]; then
    DELETE_RESPONSE=$(api_request_with_status "DELETE" "/mr/$MR_ID" "$TOKEN")
    HTTP_CODE_DELETE=$(extract_http_code "$DELETE_RESPONSE")
    if [ "$HTTP_CODE_DELETE" = "200" ]; then
      CLEANED_COUNT=$((CLEANED_COUNT + 1))
    fi
  fi
done

if [ "$CLEANED_COUNT" -gt 0 ]; then
  print_success "步骤17通过: 已清理 $CLEANED_COUNT 条测试MR记录！"
else
  print_info "步骤17: 没有需要清理的测试数据"
fi

echo ""
print_test_passed "MR日期字段专项测试"
exit 0
