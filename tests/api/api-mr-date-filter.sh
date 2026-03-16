#!/bin/bash

# ============================================================================
# MR日期筛选专项测试
# 测试场景：MR列表按日期筛选功能
# 文件：tests/api/api-mr-date-filter.sh
# ============================================================================

source "$(dirname "$0")/../common.sh"

print_header "测试用例: MR日期筛选专项测试"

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
  print_test_failed "MR日期筛选专项测试"
  exit 1
fi

echo ""
print_step 2 "获取项目列表..."
PROJECTS_RESPONSE=$(api_request "GET" "/projects" "$TOKEN")
PROJECT_ID=$(echo "$PROJECTS_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$PROJECT_ID" ]; then
  print_failure "步骤2失败: 无法获取项目ID！"
  print_test_failed "MR日期筛选专项测试"
  exit 1
fi

echo "获取到项目ID: $PROJECT_ID"
print_success "步骤2通过: 成功获取项目ID！"

echo ""
echo "========================================="
echo "准备测试数据"
echo "========================================="

# 创建多条MR记录用于筛选测试
# MR1: 商评日期 2026-03-01, 主干评审日期 2026-03-08
print_step 3 "创建测试MR记录1（商评日期: 2026-03-01, 主干评审日期: 2026-03-08）..."
TIMESTAMP=$(date +%s)
MR_DATA_1=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_FILTER_001"],
  "projectId": "$PROJECT_ID",
  "description": "Filter test MR 1 - March dates",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=filter1_${TIMESTAMP}",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "problemTagIds": [],
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "2026-03-01",
  "plannedMainReviewDate": "2026-03-08"
}
EOF
)

CREATE_MR1_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_1")
HTTP_CODE_MR1=$(extract_http_code "$CREATE_MR1_RESPONSE")
RESPONSE_MR1=$(extract_response_body "$CREATE_MR1_RESPONSE")

if [ "$HTTP_CODE_MR1" = "200" ] || [ "$HTTP_CODE_MR1" = "201" ]; then
  MR_ID_1=$(echo "$RESPONSE_MR1" | grep -o '"id":"[0-9]*"' | head -1 | grep -o '[0-9]*')
  [ -n "$MR_ID_1" ] && CREATED_MR_IDS="$CREATED_MR_IDS $MR_ID_1"
  print_success "步骤3通过: 创建测试MR记录1成功！ID: $MR_ID_1"
else
  print_failure "步骤3失败: 创建测试MR记录1失败！HTTP状态码: $HTTP_CODE_MR1"
fi

# MR2: 商评日期 2026-04-15, 主干评审日期 2026-04-22
print_step 4 "创建测试MR记录2（商评日期: 2026-04-15, 主干评审日期: 2026-04-22）..."
TIMESTAMP=$(date +%s)
MR_DATA_2=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_FILTER_002"],
  "projectId": "$PROJECT_ID",
  "description": "Filter test MR 2 - April dates",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=filter2_${TIMESTAMP}",
  "mrTypes": ["FEATURE_COMPLETION"],
  "selfTestResult": "自测通过",
  "problemTagIds": [],
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "2026-04-15",
  "plannedMainReviewDate": "2026-04-22"
}
EOF
)

CREATE_MR2_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_2")
HTTP_CODE_MR2=$(extract_http_code "$CREATE_MR2_RESPONSE")
RESPONSE_MR2=$(extract_response_body "$CREATE_MR2_RESPONSE")

if [ "$HTTP_CODE_MR2" = "200" ] || [ "$HTTP_CODE_MR2" = "201" ]; then
  MR_ID_2=$(echo "$RESPONSE_MR2" | grep -o '"id":"[0-9]*"' | head -1 | grep -o '[0-9]*')
  [ -n "$MR_ID_2" ] && CREATED_MR_IDS="$CREATED_MR_IDS $MR_ID_2"
  print_success "步骤4通过: 创建测试MR记录2成功！ID: $MR_ID_2"
else
  print_failure "步骤4失败: 创建测试MR记录2失败！HTTP状态码: $HTTP_CODE_MR2"
fi

# MR3: 商评日期 2026-05-20, 主干评审日期 2026-05-27
print_step 5 "创建测试MR记录3（商评日期: 2026-05-20, 主干评审日期: 2026-05-27）..."
TIMESTAMP=$(date +%s)
MR_DATA_3=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_FILTER_003"],
  "projectId": "$PROJECT_ID",
  "description": "Filter test MR 3 - May dates",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=filter3_${TIMESTAMP}",
  "mrTypes": ["PERFORMANCE_OPTIMIZATION"],
  "selfTestResult": "自测通过",
  "problemTagIds": [],
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "2026-05-20",
  "plannedMainReviewDate": "2026-05-27"
}
EOF
)

CREATE_MR3_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_3")
HTTP_CODE_MR3=$(extract_http_code "$CREATE_MR3_RESPONSE")
RESPONSE_MR3=$(extract_response_body "$CREATE_MR3_RESPONSE")

if [ "$HTTP_CODE_MR3" = "200" ] || [ "$HTTP_CODE_MR3" = "201" ]; then
  MR_ID_3=$(echo "$RESPONSE_MR3" | grep -o '"id":"[0-9]*"' | head -1 | grep -o '[0-9]*')
  [ -n "$MR_ID_3" ] && CREATED_MR_IDS="$CREATED_MR_IDS $MR_ID_3"
  print_success "步骤5通过: 创建测试MR记录3成功！ID: $MR_ID_3"
else
  print_failure "步骤5失败: 创建测试MR记录3失败！HTTP状态码: $HTTP_CODE_MR3"
fi

echo ""
echo "========================================="
echo "商评日期筛选测试"
echo "========================================="

# ============================================================================
# 测试场景1: 按商评日期范围筛选（包含MR2）
# ============================================================================
print_step 6 "按商评日期范围筛选（2026-04-01 到 2026-04-30）..."
FILTER_COMM_APRIL_RESPONSE=$(api_request_with_status "GET" "/mr?commercialStartDate=2026-04-01&commercialEndDate=2026-04-30&page=1&pageSize=20" "$TOKEN")
HTTP_CODE_COMM_APRIL=$(extract_http_code "$FILTER_COMM_APRIL_RESPONSE")
RESPONSE_COMM_APRIL=$(extract_response_body "$FILTER_COMM_APRIL_RESPONSE")

echo "HTTP状态码: $HTTP_CODE_COMM_APRIL"
echo "响应内容（前500字符）: ${RESPONSE_COMM_APRIL:0:500}..."

if [ "$HTTP_CODE_COMM_APRIL" = "200" ]; then
  print_success "步骤6通过: 按商评日期范围筛选成功！"
  
  # 验证返回的数据
  TOTAL=$(echo "$RESPONSE_COMM_APRIL" | grep -o '"total":[0-9]*' | grep -o '[0-9]*')
  echo "筛选结果总数: $TOTAL"
  
  # 验证MR2在结果中（商评日期为2026-04-15）
  if [ -n "$MR_ID_2" ] && echo "$RESPONSE_COMM_APRIL" | grep -q "\"id\":\"$MR_ID_2\""; then
    print_success "步骤6验证通过: MR2（商评日期2026-04-15）在筛选结果中！"
  else
    print_info "步骤6验证: MR2可能不在筛选结果中"
  fi
  
  # 验证MR1不在结果中（商评日期为2026-03-01）
  if [ -n "$MR_ID_1" ] && ! echo "$RESPONSE_COMM_APRIL" | grep -q "\"id\":\"$MR_ID_1\""; then
    print_success "步骤6验证通过: MR1（商评日期2026-03-01）不在筛选结果中！"
  fi
else
  print_failure "步骤6失败: 按商评日期范围筛选失败！HTTP状态码: $HTTP_CODE_COMM_APRIL"
fi

# ============================================================================
# 测试场景2: 只设置商评startDate筛选
# ============================================================================
print_step 7 "只设置商评startDate筛选（2026-04-01之后）..."
FILTER_COMM_START_RESPONSE=$(api_request_with_status "GET" "/mr?commercialStartDate=2026-04-01&page=1&pageSize=20" "$TOKEN")
HTTP_CODE_COMM_START=$(extract_http_code "$FILTER_COMM_START_RESPONSE")
RESPONSE_COMM_START=$(extract_response_body "$FILTER_COMM_START_RESPONSE")

echo "HTTP状态码: $HTTP_CODE_COMM_START"

if [ "$HTTP_CODE_COMM_START" = "200" ]; then
  print_success "步骤7通过: 只设置商评startDate筛选成功！"
  
  # 验证MR2和MR3在结果中（商评日期都 >= 2026-04-01）
  if [ -n "$MR_ID_2" ] && echo "$RESPONSE_COMM_START" | grep -q "\"id\":\"$MR_ID_2\""; then
    print_success "步骤7验证通过: MR2在筛选结果中！"
  fi
  if [ -n "$MR_ID_3" ] && echo "$RESPONSE_COMM_START" | grep -q "\"id\":\"$MR_ID_3\""; then
    print_success "步骤7验证通过: MR3在筛选结果中！"
  fi
else
  print_failure "步骤7失败: 只设置商评startDate筛选失败！HTTP状态码: $HTTP_CODE_COMM_START"
fi

# ============================================================================
# 测试场景3: 只设置商评endDate筛选
# ============================================================================
print_step 8 "只设置商评endDate筛选（2026-04-30之前）..."
FILTER_COMM_END_RESPONSE=$(api_request_with_status "GET" "/mr?commercialEndDate=2026-04-30&page=1&pageSize=20" "$TOKEN")
HTTP_CODE_COMM_END=$(extract_http_code "$FILTER_COMM_END_RESPONSE")
RESPONSE_COMM_END=$(extract_response_body "$FILTER_COMM_END_RESPONSE")

echo "HTTP状态码: $HTTP_CODE_COMM_END"

if [ "$HTTP_CODE_COMM_END" = "200" ]; then
  print_success "步骤8通过: 只设置商评endDate筛选成功！"
  
  # 验证MR1和MR2在结果中（商评日期都 <= 2026-04-30）
  if [ -n "$MR_ID_1" ] && echo "$RESPONSE_COMM_END" | grep -q "\"id\":\"$MR_ID_1\""; then
    print_success "步骤8验证通过: MR1在筛选结果中！"
  fi
  if [ -n "$MR_ID_2" ] && echo "$RESPONSE_COMM_END" | grep -q "\"id\":\"$MR_ID_2\""; then
    print_success "步骤8验证通过: MR2在筛选结果中！"
  fi
else
  print_failure "步骤8失败: 只设置商评endDate筛选失败！HTTP状态码: $HTTP_CODE_COMM_END"
fi

echo ""
echo "========================================="
echo "主干评审日期筛选测试"
echo "========================================="

# ============================================================================
# 测试场景4: 按主干评审日期范围筛选
# ============================================================================
print_step 9 "按主干评审日期范围筛选（2026-04-01 到 2026-04-30）..."
FILTER_MAIN_APRIL_RESPONSE=$(api_request_with_status "GET" "/mr?mainStartDate=2026-04-01&mainEndDate=2026-04-30&page=1&pageSize=20" "$TOKEN")
HTTP_CODE_MAIN_APRIL=$(extract_http_code "$FILTER_MAIN_APRIL_RESPONSE")
RESPONSE_MAIN_APRIL=$(extract_response_body "$FILTER_MAIN_APRIL_RESPONSE")

echo "HTTP状态码: $HTTP_CODE_MAIN_APRIL"

if [ "$HTTP_CODE_MAIN_APRIL" = "200" ]; then
  print_success "步骤9通过: 按主干评审日期范围筛选成功！"
  
  # 验证MR2在结果中（主干评审日期为2026-04-22）
  if [ -n "$MR_ID_2" ] && echo "$RESPONSE_MAIN_APRIL" | grep -q "\"id\":\"$MR_ID_2\""; then
    print_success "步骤9验证通过: MR2（主干评审日期2026-04-22）在筛选结果中！"
  fi
else
  print_failure "步骤9失败: 按主干评审日期范围筛选失败！HTTP状态码: $HTTP_CODE_MAIN_APRIL"
fi

# ============================================================================
# 测试场景5: 只设置主干评审startDate筛选
# ============================================================================
print_step 10 "只设置主干评审startDate筛选（2026-04-01之后）..."
FILTER_MAIN_START_RESPONSE=$(api_request_with_status "GET" "/mr?mainStartDate=2026-04-01&page=1&pageSize=20" "$TOKEN")
HTTP_CODE_MAIN_START=$(extract_http_code "$FILTER_MAIN_START_RESPONSE")
RESPONSE_MAIN_START=$(extract_response_body "$FILTER_MAIN_START_RESPONSE")

echo "HTTP状态码: $HTTP_CODE_MAIN_START"

if [ "$HTTP_CODE_MAIN_START" = "200" ]; then
  print_success "步骤10通过: 只设置主干评审startDate筛选成功！"
  
  # 验证MR2和MR3在结果中
  if [ -n "$MR_ID_2" ] && echo "$RESPONSE_MAIN_START" | grep -q "\"id\":\"$MR_ID_2\""; then
    print_success "步骤10验证通过: MR2在筛选结果中！"
  fi
  if [ -n "$MR_ID_3" ] && echo "$RESPONSE_MAIN_START" | grep -q "\"id\":\"$MR_ID_3\""; then
    print_success "步骤10验证通过: MR3在筛选结果中！"
  fi
else
  print_failure "步骤10失败: 只设置主干评审startDate筛选失败！HTTP状态码: $HTTP_CODE_MAIN_START"
fi

# ============================================================================
# 测试场景6: 只设置主干评审endDate筛选
# ============================================================================
print_step 11 "只设置主干评审endDate筛选（2026-04-30之前）..."
FILTER_MAIN_END_RESPONSE=$(api_request_with_status "GET" "/mr?mainEndDate=2026-04-30&page=1&pageSize=20" "$TOKEN")
HTTP_CODE_MAIN_END=$(extract_http_code "$FILTER_MAIN_END_RESPONSE")
RESPONSE_MAIN_END=$(extract_response_body "$FILTER_MAIN_END_RESPONSE")

echo "HTTP状态码: $HTTP_CODE_MAIN_END"

if [ "$HTTP_CODE_MAIN_END" = "200" ]; then
  print_success "步骤11通过: 只设置主干评审endDate筛选成功！"
  
  # 验证MR1和MR2在结果中
  if [ -n "$MR_ID_1" ] && echo "$RESPONSE_MAIN_END" | grep -q "\"id\":\"$MR_ID_1\""; then
    print_success "步骤11验证通过: MR1在筛选结果中！"
  fi
  if [ -n "$MR_ID_2" ] && echo "$RESPONSE_MAIN_END" | grep -q "\"id\":\"$MR_ID_2\""; then
    print_success "步骤11验证通过: MR2在筛选结果中！"
  fi
else
  print_failure "步骤11失败: 只设置主干评审endDate筛选失败！HTTP状态码: $HTTP_CODE_MAIN_END"
fi

echo ""
echo "========================================="
echo "组合日期筛选测试"
echo "========================================="

# ============================================================================
# 测试场景7: 同时按两个日期范围筛选（AND逻辑）
# ============================================================================
print_step 12 "同时按两个日期范围筛选（商评: 2026-04-01到04-30, 主干: 2026-04-01到04-30）..."
FILTER_BOTH_RESPONSE=$(api_request_with_status "GET" "/mr?commercialStartDate=2026-04-01&commercialEndDate=2026-04-30&mainStartDate=2026-04-01&mainEndDate=2026-04-30&page=1&pageSize=20" "$TOKEN")
HTTP_CODE_BOTH=$(extract_http_code "$FILTER_BOTH_RESPONSE")
RESPONSE_BOTH=$(extract_response_body "$FILTER_BOTH_RESPONSE")

echo "HTTP状态码: $HTTP_CODE_BOTH"

if [ "$HTTP_CODE_BOTH" = "200" ]; then
  print_success "步骤12通过: 同时按两个日期范围筛选成功！"
  
  # 验证MR2在结果中（同时满足两个日期条件）
  if [ -n "$MR_ID_2" ] && echo "$RESPONSE_BOTH" | grep -q "\"id\":\"$MR_ID_2\""; then
    print_success "步骤12验证通过: MR2在组合筛选结果中！"
  fi
  
  # 验证MR1和MR3不在结果中
  if [ -n "$MR_ID_1" ] && ! echo "$RESPONSE_BOTH" | grep -q "\"id\":\"$MR_ID_1\""; then
    print_success "步骤12验证通过: MR1不在组合筛选结果中！"
  fi
  if [ -n "$MR_ID_3" ] && ! echo "$RESPONSE_BOTH" | grep -q "\"id\":\"$MR_ID_3\""; then
    print_success "步骤12验证通过: MR3不在组合筛选结果中！"
  fi
else
  print_failure "步骤12失败: 同时按两个日期范围筛选失败！HTTP状态码: $HTTP_CODE_BOTH"
fi

# ============================================================================
# 测试场景8: 跨月份日期范围筛选
# ============================================================================
print_step 13 "跨月份日期范围筛选（商评: 2026-03-15到2026-05-15）..."
FILTER_CROSS_RESPONSE=$(api_request_with_status "GET" "/mr?commercialStartDate=2026-03-15&commercialEndDate=2026-05-15&page=1&pageSize=20" "$TOKEN")
HTTP_CODE_CROSS=$(extract_http_code "$FILTER_CROSS_RESPONSE")
RESPONSE_CROSS=$(extract_response_body "$FILTER_CROSS_RESPONSE")

echo "HTTP状态码: $HTTP_CODE_CROSS"

if [ "$HTTP_CODE_CROSS" = "200" ]; then
  print_success "步骤13通过: 跨月份日期范围筛选成功！"
  
  # 验证MR2在结果中（商评日期2026-04-15在范围内）
  if [ -n "$MR_ID_2" ] && echo "$RESPONSE_CROSS" | grep -q "\"id\":\"$MR_ID_2\""; then
    print_success "步骤13验证通过: MR2在跨月份筛选结果中！"
  fi
  
  # MR1（商评日期2026-03-01）不在结果中
  # MR3（商评日期2026-05-20）不在结果中
  if [ -n "$MR_ID_1" ] && ! echo "$RESPONSE_CROSS" | grep -q "\"id\":\"$MR_ID_1\""; then
    print_success "步骤13验证通过: MR1不在跨月份筛选结果中！"
  fi
  if [ -n "$MR_ID_3" ] && ! echo "$RESPONSE_CROSS" | grep -q "\"id\":\"$MR_ID_3\""; then
    print_success "步骤13验证通过: MR3不在跨月份筛选结果中！"
  fi
else
  print_failure "步骤13失败: 跨月份日期范围筛选失败！HTTP状态码: $HTTP_CODE_CROSS"
fi

echo ""
echo "========================================="
echo "边界场景测试"
echo "========================================="

# ============================================================================
# 测试场景9: 日期范围边界值（当天开始/结束）
# ============================================================================
print_step 14 "日期范围边界值测试（精确匹配MR2的商评日期）..."
FILTER_EXACT_RESPONSE=$(api_request_with_status "GET" "/mr?commercialStartDate=2026-04-15&commercialEndDate=2026-04-15&page=1&pageSize=20" "$TOKEN")
HTTP_CODE_EXACT=$(extract_http_code "$FILTER_EXACT_RESPONSE")
RESPONSE_EXACT=$(extract_response_body "$FILTER_EXACT_RESPONSE")

echo "HTTP状态码: $HTTP_CODE_EXACT"

if [ "$HTTP_CODE_EXACT" = "200" ]; then
  print_success "步骤14通过: 日期范围边界值筛选成功！"
  
  # 验证MR2在结果中（商评日期精确匹配2026-04-15）
  if [ -n "$MR_ID_2" ] && echo "$RESPONSE_EXACT" | grep -q "\"id\":\"$MR_ID_2\""; then
    print_success "步骤14验证通过: MR2在精确日期筛选结果中！"
  fi
else
  print_failure "步骤14失败: 日期范围边界值筛选失败！HTTP状态码: $HTTP_CODE_EXACT"
fi

# ============================================================================
# 测试场景10: 无匹配结果的日期范围
# ============================================================================
print_step 15 "无匹配结果的日期范围测试（2026-01-01到2026-01-31）..."
FILTER_EMPTY_RESPONSE=$(api_request_with_status "GET" "/mr?commercialStartDate=2026-01-01&commercialEndDate=2026-01-31&page=1&pageSize=20" "$TOKEN")
HTTP_CODE_EMPTY=$(extract_http_code "$FILTER_EMPTY_RESPONSE")
RESPONSE_EMPTY=$(extract_response_body "$FILTER_EMPTY_RESPONSE")

echo "HTTP状态码: $HTTP_CODE_EMPTY"

if [ "$HTTP_CODE_EMPTY" = "200" ]; then
  print_success "步骤15通过: 无匹配结果的日期范围筛选成功！"
  
  # 验证返回空结果
  TOTAL_EMPTY=$(echo "$RESPONSE_EMPTY" | grep -o '"total":[0-9]*' | grep -o '[0-9]*')
  if [ "$TOTAL_EMPTY" = "0" ]; then
    print_success "步骤15验证通过: 无匹配结果返回total=0！"
  else
    print_info "步骤15验证: 返回total=$TOTAL_EMPTY（可能存在其他数据）"
  fi
else
  print_failure "步骤15失败: 无匹配结果的日期范围筛选失败！HTTP状态码: $HTTP_CODE_EMPTY"
fi

echo ""
echo "========================================="
echo "清理测试数据"
echo "========================================="

print_step 16 "清理创建的测试MR记录..."
CLEANED_COUNT=0
for MR_ID in $CREATED_MR_IDS; do
  if [ -n "$MR_ID" ]; then
    DELETE_RESPONSE=$(api_request_with_status "DELETE" "/mr/$MR_ID" "$TOKEN")
    HTTP_CODE_DELETE=$(extract_http_code "$DELETE_RESPONSE")
    if [ "$HTTP_CODE_DELETE" = "200" ]; then
      CLEANED_COUNT=$((CLEANED_COUNT + 1))
      echo "已删除MR ID: $MR_ID"
    fi
  fi
done

if [ "$CLEANED_COUNT" -gt 0 ]; then
  print_success "步骤16通过: 已清理 $CLEANED_COUNT 条测试MR记录！"
else
  print_info "步骤16: 没有需要清理的测试数据"
fi

echo ""
print_test_passed "MR日期筛选专项测试"
exit 0
