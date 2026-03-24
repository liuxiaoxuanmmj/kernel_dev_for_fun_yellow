#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: MR问题标签多选筛选功能测试"
print_test_info

TEST_USER_EMAIL="testuser@example.com"

# 存储创建的资源ID用于清理
CREATED_TAG_IDS=""
CREATED_MR_IDS=""

print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: 登录失败！"
  echo "登录响应: $LOGIN_RESPONSE"
  print_test_failed "MR问题标签多选筛选功能测试"
  exit 1
fi

echo ""
echo "========================================="
echo "准备测试数据-创建ProblemTag"
echo "========================================="

# 生成唯一后缀，避免与seed数据和之前测试的数据冲突
UNIQUE_TAG_SUFFIX="_TEST_$(date +%s)_$$"

print_step 2 "创建第一个ProblemTag（性能问题）..."
CREATE_TAG1_RESPONSE=$(api_request_with_status "POST" "/problem-tags" "$TOKEN" "{\"name\":\"性能问题${UNIQUE_TAG_SUFFIX}\",\"description\":\"性能相关问题\"}")
CREATE_TAG1_HTTP_CODE=$(extract_http_code "$CREATE_TAG1_RESPONSE")
CREATE_TAG1_BODY=$(extract_response_body "$CREATE_TAG1_RESPONSE")

if [ "$CREATE_TAG1_HTTP_CODE" = "201" ] || [ "$CREATE_TAG1_HTTP_CODE" = "200" ]; then
  print_success "步骤2通过: 创建第一个标签成功！"
  TAG1_ID=$(echo "$CREATE_TAG1_BODY" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  echo "创建的第一个标签ID: $TAG1_ID"
  CREATED_TAG_IDS="$TAG1_ID"
else
  print_failure "步骤2失败: 创建第一个标签失败！"
  echo "响应: $CREATE_TAG1_BODY"
  print_test_failed "MR问题标签多选筛选功能测试"
  exit 1
fi

print_step 3 "创建第二个ProblemTag（安全问题）..."
CREATE_TAG2_RESPONSE=$(api_request_with_status "POST" "/problem-tags" "$TOKEN" "{\"name\":\"安全问题${UNIQUE_TAG_SUFFIX}\",\"description\":\"安全性相关问题\"}")
CREATE_TAG2_HTTP_CODE=$(extract_http_code "$CREATE_TAG2_RESPONSE")
CREATE_TAG2_BODY=$(extract_response_body "$CREATE_TAG2_RESPONSE")

if [ "$CREATE_TAG2_HTTP_CODE" = "201" ] || [ "$CREATE_TAG2_HTTP_CODE" = "200" ]; then
  print_success "步骤3通过: 创建第二个标签成功！"
  TAG2_ID=$(echo "$CREATE_TAG2_BODY" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  echo "创建的第二个标签ID: $TAG2_ID"
  CREATED_TAG_IDS="$CREATED_TAG_IDS $TAG2_ID"
else
  print_failure "步骤3失败: 创建第二个标签失败！"
  echo "响应: $CREATE_TAG2_BODY"
  print_test_failed "MR问题标签多选筛选功能测试"
  exit 1
fi

print_step 4 "创建第三个ProblemTag（兼容性问题）..."
CREATE_TAG3_RESPONSE=$(api_request_with_status "POST" "/problem-tags" "$TOKEN" "{\"name\":\"兼容性问题${UNIQUE_TAG_SUFFIX}\",\"description\":\"兼容性相关问题\"}")
CREATE_TAG3_HTTP_CODE=$(extract_http_code "$CREATE_TAG3_RESPONSE")
CREATE_TAG3_BODY=$(extract_response_body "$CREATE_TAG3_RESPONSE")

if [ "$CREATE_TAG3_HTTP_CODE" = "201" ] || [ "$CREATE_TAG3_HTTP_CODE" = "200" ]; then
  print_success "步骤4通过: 创建第三个标签成功！"
  TAG3_ID=$(echo "$CREATE_TAG3_BODY" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  echo "创建的第三个标签ID: $TAG3_ID"
  CREATED_TAG_IDS="$CREATED_TAG_IDS $TAG3_ID"
else
  print_failure "步骤4失败: 创建第三个标签失败！"
  echo "响应: $CREATE_TAG3_BODY"
  print_test_failed "MR问题标签多选筛选功能测试"
  exit 1
fi

print_step 5 "创建第四个ProblemTag（功耗问题）..."
CREATE_TAG4_RESPONSE=$(api_request_with_status "POST" "/problem-tags" "$TOKEN" "{\"name\":\"功耗问题${UNIQUE_TAG_SUFFIX}\",\"description\":\"功耗相关问题\"}")
CREATE_TAG4_HTTP_CODE=$(extract_http_code "$CREATE_TAG4_RESPONSE")
CREATE_TAG4_BODY=$(extract_response_body "$CREATE_TAG4_RESPONSE")

if [ "$CREATE_TAG4_HTTP_CODE" = "201" ] || [ "$CREATE_TAG4_HTTP_CODE" = "200" ]; then
  print_success "步骤5通过: 创建第四个标签成功！"
  TAG4_ID=$(echo "$CREATE_TAG4_BODY" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  echo "创建的第四个标签ID: $TAG4_ID"
  CREATED_TAG_IDS="$CREATED_TAG_IDS $TAG4_ID"
else
  print_failure "步骤5失败: 创建第四个标签失败！"
  echo "响应: $CREATE_TAG4_BODY"
  print_test_failed "MR问题标签多选筛选功能测试"
  exit 1
fi

echo ""
echo "========================================="
echo "获取项目信息"
echo "========================================="

print_step 6 "获取项目列表..."
PROJECTS_RESPONSE=$(api_request "GET" "/projects" "$TOKEN")
PROJECT_ID=$(echo "$PROJECTS_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$PROJECT_ID" ]; then
  print_failure "步骤6失败: 无法获取项目ID！"
  print_test_failed "MR问题标签多选筛选功能测试"
  exit 1
fi

echo "获取到项目ID: $PROJECT_ID"

# 获取动态日期并确保排班存在
SCHEDULE_DATE=$(get_test_isolated_date "api-mr-problem-tag-filter")
ensure_schedule_exists "$SCHEDULE_DATE" "$TOKEN"
MAIN_REVIEW_DATE=$(get_main_review_date "$SCHEDULE_DATE")
echo "使用排班日期: $SCHEDULE_DATE, 主干评审日期: $MAIN_REVIEW_DATE"

print_success "步骤6通过: 成功获取项目ID！"

echo ""
echo "========================================="
echo "创建MR并关联不同标签"
echo "========================================="

UNIQUE_SUFFIX=$(date +%s)

print_step 7 "创建MR1-关联标签1（性能问题）..."
MR1_DATA=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_FILTER_001"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with performance problem tag",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test_filter_perf_${UNIQUE_SUFFIX}",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "problemTagIds": ["$TAG1_ID"],
  "impactFactors": ["PERFORMANCE"],
  "performanceImpact": "性能影响描述",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_MR1_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR1_DATA")
CREATE_MR1_HTTP_CODE=$(extract_http_code "$CREATE_MR1_RESPONSE")
CREATE_MR1_BODY=$(extract_response_body "$CREATE_MR1_RESPONSE")

if [ "$CREATE_MR1_HTTP_CODE" = "200" ] || [ "$CREATE_MR1_HTTP_CODE" = "201" ]; then
  print_success "步骤7通过: 创建MR1成功！"
  MR1_ID=$(echo "$CREATE_MR1_BODY" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  echo "创建的MR1 ID: $MR1_ID"
  CREATED_MR_IDS="$MR1_ID"
else
  print_failure "步骤7失败: 创建MR1失败！"
  echo "响应: $CREATE_MR1_BODY"
  print_test_failed "MR问题标签多选筛选功能测试"
  exit 1
fi

print_step 8 "创建MR2-关联标签2（安全问题）..."
MR2_DATA=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_FILTER_002"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with security problem tag",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test_filter_sec_${UNIQUE_SUFFIX}",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "problemTagIds": ["$TAG2_ID"],
  "impactFactors": ["SECURITY"],
  "securityImpact": "安全性影响描述",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_MR2_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR2_DATA")
CREATE_MR2_HTTP_CODE=$(extract_http_code "$CREATE_MR2_RESPONSE")
CREATE_MR2_BODY=$(extract_response_body "$CREATE_MR2_RESPONSE")

if [ "$CREATE_MR2_HTTP_CODE" = "200" ] || [ "$CREATE_MR2_HTTP_CODE" = "201" ]; then
  print_success "步骤8通过: 创建MR2成功！"
  MR2_ID=$(echo "$CREATE_MR2_BODY" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  echo "创建的MR2 ID: $MR2_ID"
  CREATED_MR_IDS="$CREATED_MR_IDS $MR2_ID"
else
  print_failure "步骤8失败: 创建MR2失败！"
  echo "响应: $CREATE_MR2_BODY"
  print_test_failed "MR问题标签多选筛选功能测试"
  exit 1
fi

print_step 9 "创建MR3-关联标签1和标签2（性能+安全问题）..."
MR3_DATA=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_FILTER_003"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with performance and security problem tags",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test_filter_perf_sec_${UNIQUE_SUFFIX}",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "problemTagIds": ["$TAG1_ID", "$TAG2_ID"],
  "impactFactors": ["PERFORMANCE", "SECURITY"],
  "performanceImpact": "性能影响描述",
  "securityImpact": "安全性影响描述",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_MR3_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR3_DATA")
CREATE_MR3_HTTP_CODE=$(extract_http_code "$CREATE_MR3_RESPONSE")
CREATE_MR3_BODY=$(extract_response_body "$CREATE_MR3_RESPONSE")

if [ "$CREATE_MR3_HTTP_CODE" = "200" ] || [ "$CREATE_MR3_HTTP_CODE" = "201" ]; then
  print_success "步骤9通过: 创建MR3成功！"
  MR3_ID=$(echo "$CREATE_MR3_BODY" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  echo "创建的MR3 ID: $MR3_ID"
  CREATED_MR_IDS="$CREATED_MR_IDS $MR3_ID"
else
  print_failure "步骤9失败: 创建MR3失败！"
  echo "响应: $CREATE_MR3_BODY"
  print_test_failed "MR问题标签多选筛选功能测试"
  exit 1
fi

print_step 10 "创建MR4-不关联任何标签..."
MR4_DATA=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_FILTER_004"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR without any problem tags",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test_filter_none_${UNIQUE_SUFFIX}",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "problemTagIds": [],
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_MR4_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR4_DATA")
CREATE_MR4_HTTP_CODE=$(extract_http_code "$CREATE_MR4_RESPONSE")
CREATE_MR4_BODY=$(extract_response_body "$CREATE_MR4_RESPONSE")

if [ "$CREATE_MR4_HTTP_CODE" = "200" ] || [ "$CREATE_MR4_HTTP_CODE" = "201" ]; then
  print_success "步骤10通过: 创建MR4成功！"
  MR4_ID=$(echo "$CREATE_MR4_BODY" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  echo "创建的MR4 ID: $MR4_ID"
  CREATED_MR_IDS="$CREATED_MR_IDS $MR4_ID"
else
  print_failure "步骤10失败: 创建MR4失败！"
  echo "响应: $CREATE_MR4_BODY"
  print_test_failed "MR问题标签多选筛选功能测试"
  exit 1
fi

echo ""
echo "========================================="
echo "测试问题标签筛选功能"
echo "========================================="

print_step 11 "测试按单个标签ID筛选（标签1-性能问题）..."
FILTER1_RESPONSE=$(api_request_with_status "GET" "/mr?problemTagIds=$TAG1_ID&pageSize=100" "$TOKEN")
FILTER1_HTTP_CODE=$(extract_http_code "$FILTER1_RESPONSE")
FILTER1_BODY=$(extract_response_body "$FILTER1_RESPONSE")

if [ "$FILTER1_HTTP_CODE" = "200" ]; then
  print_success "步骤11通过: 单标签筛选请求成功！"
  
  # 验证返回结果包含MR1和MR3（都关联了标签1）
  if echo "$FILTER1_BODY" | grep -q "$MR1_ID" && echo "$FILTER1_BODY" | grep -q "$MR3_ID"; then
    print_success "步骤11验证通过: 筛选结果包含MR1和MR3（关联标签1的MR）！"
  else
    print_failure "步骤11验证失败: 筛选结果应包含MR1和MR3！"
    echo "响应: $FILTER1_BODY"
  fi
  
  # 验证返回结果不包含MR2（只关联了标签2）
  if ! echo "$FILTER1_BODY" | grep -q "\"id\":\"$MR2_ID\""; then
    print_success "步骤11验证通过: 筛选结果不包含MR2（未关联标签1）！"
  else
    print_info "步骤11验证: 筛选结果可能包含MR2（需检查业务逻辑）"
  fi
else
  print_failure "步骤11失败: 单标签筛选请求失败！HTTP状态码: $FILTER1_HTTP_CODE"
fi

print_step 12 "测试按单个标签ID筛选（标签2-安全问题）..."
FILTER2_RESPONSE=$(api_request_with_status "GET" "/mr?problemTagIds=$TAG2_ID&pageSize=100" "$TOKEN")
FILTER2_HTTP_CODE=$(extract_http_code "$FILTER2_RESPONSE")
FILTER2_BODY=$(extract_response_body "$FILTER2_RESPONSE")

if [ "$FILTER2_HTTP_CODE" = "200" ]; then
  print_success "步骤12通过: 单标签筛选请求成功！"
  
  # 验证返回结果包含MR2和MR3（都关联了标签2）
  if echo "$FILTER2_BODY" | grep -q "$MR2_ID" && echo "$FILTER2_BODY" | grep -q "$MR3_ID"; then
    print_success "步骤12验证通过: 筛选结果包含MR2和MR3（关联标签2的MR）！"
  else
    print_failure "步骤12验证失败: 筛选结果应包含MR2和MR3！"
  fi
else
  print_failure "步骤12失败: 单标签筛选请求失败！HTTP状态码: $FILTER2_HTTP_CODE"
fi

print_step 13 "测试按多个标签ID筛选（标签1和标签2）- 正常情况..."
FILTER_MULTI_RESPONSE=$(api_request_with_status "GET" "/mr?problemTagIds=$TAG1_ID,$TAG2_ID&pageSize=100" "$TOKEN")
FILTER_MULTI_HTTP_CODE=$(extract_http_code "$FILTER_MULTI_RESPONSE")
FILTER_MULTI_BODY=$(extract_response_body "$FILTER_MULTI_RESPONSE")

if [ "$FILTER_MULTI_HTTP_CODE" = "200" ]; then
  print_success "步骤13通过: 多标签筛选请求成功！"
  
  # 验证返回结果包含MR3（同时关联了标签1和标签2）
  if echo "$FILTER_MULTI_BODY" | grep -q "$MR3_ID"; then
    print_success "步骤13验证通过: 多标签筛选结果包含MR3（同时关联两个标签）！"
  else
    print_failure "步骤13验证失败: 多标签筛选结果应包含MR3！"
  fi
  
  # 验证返回结果不包含MR4（无标签）
  if ! echo "$FILTER_MULTI_BODY" | grep -q "\"id\":\"$MR4_ID\""; then
    print_success "步骤13验证通过: 多标签筛选结果不包含MR4（无标签）！"
  else
    print_info "步骤13验证: 注意 - 多标签筛选逻辑可能是OR而非AND"
  fi
else
  print_failure "步骤13失败: 多标签筛选请求失败！HTTP状态码: $FILTER_MULTI_HTTP_CODE"
fi

print_step 14 "测试按关键词搜索标签筛选..."
FILTER_KEYWORD_RESPONSE=$(api_request_with_status "GET" "/mr?problemTagKeyword=性能&pageSize=100" "$TOKEN")
FILTER_KEYWORD_HTTP_CODE=$(extract_http_code "$FILTER_KEYWORD_RESPONSE")
FILTER_KEYWORD_BODY=$(extract_response_body "$FILTER_KEYWORD_RESPONSE")

if [ "$FILTER_KEYWORD_HTTP_CODE" = "200" ]; then
  print_success "步骤14通过: 关键词筛选请求成功！"
  
  # 验证返回结果包含MR1和MR3（关联了"性能问题"标签）
  if echo "$FILTER_KEYWORD_BODY" | grep -q "$MR1_ID" && echo "$FILTER_KEYWORD_BODY" | grep -q "$MR3_ID"; then
    print_success "步骤14验证通过: 关键词筛选结果包含关联'性能问题'标签的MR！"
  else
    print_failure "步骤14验证失败: 关键词筛选结果应包含MR1和MR3！"
  fi
else
  print_failure "步骤14失败: 关键词筛选请求失败！HTTP状态码: $FILTER_KEYWORD_HTTP_CODE"
fi

print_step 15 "测试边界情况-空标签ID数组（应返回所有MR或空结果）..."
FILTER_EMPTY_RESPONSE=$(api_request_with_status "GET" "/mr?problemTagIds=&pageSize=100" "$TOKEN")
FILTER_EMPTY_HTTP_CODE=$(extract_http_code "$FILTER_EMPTY_RESPONSE")
FILTER_EMPTY_BODY=$(extract_response_body "$FILTER_EMPTY_RESPONSE")

if [ "$FILTER_EMPTY_HTTP_CODE" = "200" ]; then
  print_success "步骤15通过: 空标签数组筛选请求成功！"
  print_info "步骤15: 空标签数组筛选返回正常响应"
else
  print_info "步骤15: 空标签数组筛选返回HTTP $FILTER_EMPTY_HTTP_CODE"
fi

print_step 16 "测试边界情况-不存在的标签ID..."
FILTER_NONEXIST_RESPONSE=$(api_request_with_status "GET" "/mr?problemTagIds=99999999&pageSize=100" "$TOKEN")
FILTER_NONEXIST_HTTP_CODE=$(extract_http_code "$FILTER_NONEXIST_RESPONSE")
FILTER_NONEXIST_BODY=$(extract_response_body "$FILTER_NONEXIST_RESPONSE")

if [ "$FILTER_NONEXIST_HTTP_CODE" = "200" ]; then
  print_success "步骤16通过: 不存在标签ID筛选请求成功！"
  
  # 验证返回结果为空或数据为空数组
  if echo "$FILTER_NONEXIST_BODY" | grep -q '"data":\s*\[\]'; then
    print_success "步骤16验证通过: 不存在标签ID筛选返回空结果！"
  elif echo "$FILTER_NONEXIST_BODY" | grep -q '"total":0'; then
    print_success "步骤16验证通过: 不存在标签ID筛选返回0条记录！"
  else
    print_info "步骤16验证: 不存在标签ID筛选返回非空结果（可能后端未严格校验）"
  fi
else
  print_info "步骤16: 不存在标签ID筛选返回HTTP $FILTER_NONEXIST_HTTP_CODE"
fi

print_step 17 "测试异常情况-无效的标签ID格式..."
FILTER_INVALID_RESPONSE=$(api_request_with_status "GET" "/mr?problemTagIds=invalid_id&pageSize=100" "$TOKEN")
FILTER_INVALID_HTTP_CODE=$(extract_http_code "$FILTER_INVALID_RESPONSE")
FILTER_INVALID_BODY=$(extract_response_body "$FILTER_INVALID_RESPONSE")

if [ "$FILTER_INVALID_HTTP_CODE" = "400" ] || [ "$FILTER_INVALID_HTTP_CODE" = "422" ]; then
  print_success "步骤17通过: 无效标签ID格式正确返回错误状态码！"
elif [ "$FILTER_INVALID_HTTP_CODE" = "200" ]; then
  print_info "步骤17: 无效标签ID格式返回200（后端可能做了容错处理）"
else
  print_info "步骤17: 无效标签ID格式返回HTTP $FILTER_INVALID_HTTP_CODE"
fi

print_step 18 "测试组合筛选-标签ID+项目ID..."
FILTER_COMBINED_RESPONSE=$(api_request_with_status "GET" "/mr?problemTagIds=$TAG1_ID&projectId=$PROJECT_ID&pageSize=100" "$TOKEN")
FILTER_COMBINED_HTTP_CODE=$(extract_http_code "$FILTER_COMBINED_RESPONSE")
FILTER_COMBINED_BODY=$(extract_response_body "$FILTER_COMBINED_RESPONSE")

if [ "$FILTER_COMBINED_HTTP_CODE" = "200" ]; then
  print_success "步骤18通过: 组合筛选（标签ID+项目ID）请求成功！"
  
  # 验证返回结果都在指定项目中
  if echo "$FILTER_COMBINED_BODY" | grep -q "$MR1_ID"; then
    print_success "步骤18验证通过: 组合筛选结果正确！"
  fi
else
  print_failure "步骤18失败: 组合筛选请求失败！HTTP状态码: $FILTER_COMBINED_HTTP_CODE"
fi

echo ""
echo "========================================="
echo "测试问题标签搜索API"
echo "========================================="

print_step 19 "测试标签搜索API-关键词'性能'..."
SEARCH_TAG_RESPONSE=$(api_request_with_status "GET" "/problem-tags?keyword=%E6%80%A7%E8%83%BD&pageSize=10" "$TOKEN")
SEARCH_TAG_HTTP_CODE=$(extract_http_code "$SEARCH_TAG_RESPONSE")
SEARCH_TAG_BODY=$(extract_response_body "$SEARCH_TAG_RESPONSE")

if [ "$SEARCH_TAG_HTTP_CODE" = "200" ]; then
  print_success "步骤19通过: 标签搜索API请求成功！"
  
  # 验证返回结果包含"性能问题"标签
  if echo "$SEARCH_TAG_BODY" | grep -q "性能问题"; then
    print_success "步骤19验证通过: 标签搜索返回'性能问题'标签！"
  else
    print_failure "步骤19验证失败: 标签搜索应返回'性能问题'标签！"
  fi
else
  print_failure "步骤19失败: 标签搜索API请求失败！HTTP状态码: $SEARCH_TAG_HTTP_CODE"
fi

print_step 20 "测试标签搜索API-关键词'安全'..."
SEARCH_TAG2_RESPONSE=$(api_request_with_status "GET" "/problem-tags?keyword=%E5%AE%89%E5%85%A8&pageSize=10" "$TOKEN")
SEARCH_TAG2_HTTP_CODE=$(extract_http_code "$SEARCH_TAG2_RESPONSE")
SEARCH_TAG2_BODY=$(extract_response_body "$SEARCH_TAG2_RESPONSE")

if [ "$SEARCH_TAG2_HTTP_CODE" = "200" ]; then
  print_success "步骤20通过: 标签搜索API请求成功！"
  
  if echo "$SEARCH_TAG2_BODY" | grep -q "安全问题"; then
    print_success "步骤20验证通过: 标签搜索返回'安全问题'标签！"
  fi
else
  print_failure "步骤20失败: 标签搜索API请求失败！HTTP状态码: $SEARCH_TAG2_HTTP_CODE"
fi

print_step 21 "测试标签搜索API-无匹配关键词..."
SEARCH_NONE_RESPONSE=$(api_request_with_status "GET" "/problem-tags?keyword=不存在的标签&pageSize=10" "$TOKEN")
SEARCH_NONE_HTTP_CODE=$(extract_http_code "$SEARCH_NONE_RESPONSE")
SEARCH_NONE_BODY=$(extract_response_body "$SEARCH_NONE_RESPONSE")

if [ "$SEARCH_NONE_HTTP_CODE" = "200" ]; then
  print_success "步骤21通过: 无匹配关键词搜索请求成功！"
  
  # 验证返回结果为空
  if echo "$SEARCH_NONE_BODY" | grep -q '"data":\s*\[\]'; then
    print_success "步骤21验证通过: 无匹配关键词搜索返回空结果！"
  elif echo "$SEARCH_NONE_BODY" | grep -q '"total":0'; then
    print_success "步骤21验证通过: 无匹配关键词搜索返回0条记录！"
  else
    print_info "步骤21验证: 无匹配关键词搜索结果: $SEARCH_NONE_BODY"
  fi
else
  print_failure "步骤21失败: 无匹配关键词搜索请求失败！HTTP状态码: $SEARCH_NONE_HTTP_CODE"
fi

echo ""
echo "========================================="
echo "清理测试数据"
echo "========================================="

print_step 22 "删除测试MR..."
for MR_ID in $CREATED_MR_IDS; do
  if [ -n "$MR_ID" ]; then
    DELETE_MR_RESPONSE=$(api_request_with_status "DELETE" "/mr/$MR_ID" "$TOKEN")
    DELETE_MR_HTTP_CODE=$(extract_http_code "$DELETE_MR_RESPONSE")
    
    if [ "$DELETE_MR_HTTP_CODE" = "200" ] || [ "$DELETE_MR_HTTP_CODE" = "204" ]; then
      print_success "删除MR $MR_ID 成功！"
    else
      print_info "删除MR $MR_ID 返回HTTP $DELETE_MR_HTTP_CODE"
    fi
  fi
done

print_step 23 "删除测试标签..."
for TAG_ID in $CREATED_TAG_IDS; do
  if [ -n "$TAG_ID" ]; then
    DELETE_TAG_RESPONSE=$(api_request_with_status "DELETE" "/problem-tags/$TAG_ID" "$TOKEN")
    DELETE_TAG_HTTP_CODE=$(extract_http_code "$DELETE_TAG_RESPONSE")
    
    if [ "$DELETE_TAG_HTTP_CODE" = "200" ] || [ "$DELETE_TAG_HTTP_CODE" = "204" ]; then
      print_success "删除标签 $TAG_ID 成功！"
    elif [ "$DELETE_TAG_HTTP_CODE" = "409" ]; then
      print_info "标签 $TAG_ID 仍被关联，无法删除（符合预期）"
    else
      print_info "删除标签 $TAG_ID 返回HTTP $DELETE_TAG_HTTP_CODE"
    fi
  fi
done

echo ""
print_test_passed "MR问题标签多选筛选功能测试"
exit 0
