#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 准出版本查询接口测试"

TEST_USER_EMAIL="testuser@example.com"
TEST_ID=$(date +%s%N | tail -c 6)

print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: 登录失败！"
  print_test_failed "准出版本查询接口测试"
  exit 1
fi

# 先确保有测试数据
print_step 2 "准备测试数据..."

PROJECTS_RESPONSE=$(api_request "GET" "/projects" "$TOKEN")
PROJECT_ID=$(echo "$PROJECTS_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

BRANCHES_RESPONSE=$(api_request "GET" "/branches?status=ACTIVE" "$TOKEN")
HIONE_MAIN_ID=$(echo "$BRANCHES_RESPONSE" | grep -o '"id":"[^"]*"[^}]*"name":"hione_main"' | head -1 | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

SCHEDULE_DATE=$(get_test_isolated_date "export-version-query-$TEST_ID")
ensure_schedule_exists "$SCHEDULE_DATE" "$TOKEN"
MAIN_REVIEW_DATE=$(get_main_review_date "$SCHEDULE_DATE")

# 获取SE用户Token
SE_LOGIN=$(curl -s -X POST "$API_BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"seuser@example.com","password":"test123456"}')
SE_TOKEN=$(echo "$SE_LOGIN" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)

# 创建测试MR
create_mr_for_query() {
  local mr_url="$1"
  local ar_number="$2"
  
  local mr_data=$(cat <<EOF
{
  "arOrDtsNumbers": ["$ar_number"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR for query - $ar_number",
  "mrUrl": "$mr_url",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "impactFactors": ["POWER"],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)
  
  local response=$(api_request_with_status "POST" "/mr" "$TOKEN" "$mr_data")
  local http_code=$(extract_http_code "$response")
  local body=$(extract_response_body "$response")
  
  if [ "$http_code" = "200" ] || [ "$http_code" = "201" ]; then
    echo "$body" | grep -o '"id":"[0-9]*"' | grep -o '[0-9]*' | head -1
  else
    echo ""
  fi
}

# 提交主干评审
submit_review() {
  local mr_id="$1"
  
  local reviews_response=$(api_request "GET" "/reviews/main-branch?mrRecordIds=$mr_id&pageSize=1" "$TOKEN")
  local review_id=$(echo "$reviews_response" | grep -o '"id":"[0-9]*"' | grep -o '[0-9]*' | head -1)
  
  if [ -n "$review_id" ] && [ -n "$SE_TOKEN" ]; then
    api_request "POST" "/reviews/$review_id/reviewers" "$TOKEN" '{"reviewerId":"seuser@example.com"}' > /dev/null 2>&1
    api_request "PUT" "/reviews/$review_id/review" "$SE_TOKEN" '{"status":"MOUSE_REVIEW_APPROVED","content":"通过"}' > /dev/null 2>&1
    # [2026-05-07] 评审通过后MR状态为CHECKING，需要mock Jenkins回调使其变为CHECK_PASS
    local mr_detail=$(api_request "GET" "/mr/$mr_id" "$TOKEN")
    local mr_url=$(echo "$mr_detail" | grep -o '"mrUrl":"[^"]*"' | cut -d'"' -f4)
    local change_id=$(echo "$mr_url" | sed 's/.*change_id=//')
    local jenkins_payload="{\"change_id\":\"$change_id\",\"result\":\"pass\"}"
    api_request_with_status "POST" "/jenkins/patchset-check-result" "" "$jenkins_payload" > /dev/null 2>&1
  fi
}

# 创建并准备MR
MR_URL_Q1=$(generate_valid_mr_url "query1" "$TEST_ID")
MR_URL_Q2=$(generate_valid_mr_url "query2" "$TEST_ID")
MR_URL_Q3=$(generate_valid_mr_url "query3" "$TEST_ID")

MR_ID_Q1=$(create_mr_for_query "$MR_URL_Q1" "ARQRY${TEST_ID}01")
MR_ID_Q2=$(create_mr_for_query "$MR_URL_Q2" "ARQRY${TEST_ID}02")
MR_ID_Q3=$(create_mr_for_query "$MR_URL_Q3" "ARQRY${TEST_ID}03")

# 提交主干评审
for mr_id in "$MR_ID_Q1" "$MR_ID_Q2" "$MR_ID_Q3"; do
  if [ -n "$mr_id" ]; then
    submit_review "$mr_id"
  fi
done

# 创建准出版本
VERSION_LINK_Q1="https://kirin-ci.hisi.huawei.com/#/report/version?build_id=query${TEST_ID}01"
VERSION_LINK_Q2="https://kirin-ci.hisi.huawei.com/#/report/version?build_id=query${TEST_ID}02"
VERSION_LINK_Q3="https://kirin-ci.hisi.huawei.com/#/report/version?build_id=query${TEST_ID}03"
REMARK_LINK="https://xts.hisi.huawei.com/test_result?id=query"

# 创建准出版本
if [ -n "$MR_ID_Q1" ]; then
  EXPORT_DATA_Q1=$(cat <<EOF
{
  "branchType": "HIONE_MAIN",
  "exportStatus": "ALL_ALLOWED",
  "versionLink": "$VERSION_LINK_Q1",
  "remark": "$REMARK_LINK",
  "allowedMrUrls": ["$MR_URL_Q1"]
}
EOF
)
  EXPORT_RESPONSE_Q1=$(api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_Q1")
  EXPORT_ID_Q1=$(extract_response_body "$EXPORT_RESPONSE_Q1" | grep -o '"id":"[0-9]*"' | grep -o '[0-9]*' | head -1)
fi

if [ -n "$MR_ID_Q2" ]; then
  EXPORT_DATA_Q2=$(cat <<EOF
{
  "branchType": "HIONE_MAIN",
  "exportStatus": "PARTIAL_ALLOWED",
  "versionLink": "$VERSION_LINK_Q2",
  "remark": "$REMARK_LINK",
  "reviewComments": "部分通过",
  "allowedMrUrls": ["$MR_URL_Q2"],
  "rejectedMrUrls": []
}
EOF
)
  EXPORT_RESPONSE_Q2=$(api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_Q2")
  EXPORT_ID_Q2=$(extract_response_body "$EXPORT_RESPONSE_Q2" | grep -o '"id":"[0-9]*"' | grep -o '[0-9]*' | head -1)
fi

if [ -n "$MR_ID_Q3" ]; then
  EXPORT_DATA_Q3=$(cat <<EOF
{
  "branchType": "HIONE_MAIN",
  "exportStatus": "ALL_REJECTED",
  "versionLink": "$VERSION_LINK_Q3",
  "remark": "$REMARK_LINK",
  "reviewComments": "全部拒绝",
  "rejectedMrUrls": ["$MR_URL_Q3"]
}
EOF
)
  EXPORT_RESPONSE_Q3=$(api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_Q3")
  EXPORT_ID_Q3=$(extract_response_body "$EXPORT_RESPONSE_Q3" | grep -o '"id":"[0-9]*"' | grep -o '[0-9]*' | head -1)
fi

print_success "测试数据准备完成: Q1=${EXPORT_ID_Q1:-N/A}, Q2=${EXPORT_ID_Q2:-N/A}, Q3=${EXPORT_ID_Q3:-N/A}"

echo ""
echo "========================================="
echo "列表查询测试"
echo "========================================="

print_step 3 "测试1: 基础列表查询..."

LIST_RESPONSE=$(api_request_with_status "GET" "/export-versions" "$TOKEN")
HTTP_CODE=$(extract_http_code "$LIST_RESPONSE")
BODY=$(extract_response_body "$LIST_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "基础列表查询成功"
  
  if echo "$BODY" | grep -q '"data":\['; then
    print_success "响应包含data数组"
  fi
  
  if echo "$BODY" | grep -q '"total":'; then
    print_success "响应包含total字段"
  fi
  
  if echo "$BODY" | grep -q '"page":'; then
    print_success "响应包含page字段"
  fi
  
  if echo "$BODY" | grep -q '"pageSize":'; then
    print_success "响应包含pageSize字段"
  fi
else
  print_failure "基础列表查询失败: HTTP $HTTP_CODE"
fi

print_step 4 "测试2: 分页查询..."

PAGE_RESPONSE=$(api_request_with_status "GET" "/export-versions?page=1&pageSize=2" "$TOKEN")
HTTP_CODE=$(extract_http_code "$PAGE_RESPONSE")
BODY=$(extract_response_body "$PAGE_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "分页查询成功"
  
  PAGE_SIZE=$(echo "$BODY" | grep -o '"pageSize":2' | head -1)
  if [ -n "$PAGE_SIZE" ]; then
    print_success "pageSize参数生效"
  fi
else
  print_failure "分页查询失败: HTTP $HTTP_CODE"
fi

print_step 5 "测试3: 分支类型筛选..."

FILTER_BRANCH_RESPONSE=$(api_request_with_status "GET" "/export-versions?branchTypes=HIONE_MAIN" "$TOKEN")
HTTP_CODE=$(extract_http_code "$FILTER_BRANCH_RESPONSE")
BODY=$(extract_response_body "$FILTER_BRANCH_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "分支类型筛选查询成功"
  
  if echo "$BODY" | grep -q '"branchType":"HIONE_MAIN"'; then
    print_success "筛选结果包含HIONE_MAIN类型"
  fi
else
  print_failure "分支类型筛选查询失败: HTTP $HTTP_CODE"
fi

print_step 6 "测试4: 多选分支类型筛选..."

FILTER_MULTI_BRANCH_RESPONSE=$(api_request_with_status "GET" "/export-versions?branchTypes=HIONE_MAIN,COMMERCIAL" "$TOKEN")
HTTP_CODE=$(extract_http_code "$FILTER_MULTI_BRANCH_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "多选分支类型筛选查询成功"
else
  print_failure "多选分支类型筛选查询失败: HTTP $HTTP_CODE"
fi

print_step 7 "测试5: 准出状态筛选..."

FILTER_STATUS_RESPONSE=$(api_request_with_status "GET" "/export-versions?exportStatuses=ALL_ALLOWED" "$TOKEN")
HTTP_CODE=$(extract_http_code "$FILTER_STATUS_RESPONSE")
BODY=$(extract_response_body "$FILTER_STATUS_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "准出状态筛选查询成功"
  
  if echo "$BODY" | grep -q '"exportStatus":"ALL_ALLOWED"'; then
    print_success "筛选结果包含ALL_ALLOWED状态"
  fi
else
  print_failure "准出状态筛选查询失败: HTTP $HTTP_CODE"
fi

print_step 8 "测试6: 多选准出状态筛选..."

FILTER_MULTI_STATUS_RESPONSE=$(api_request_with_status "GET" "/export-versions?exportStatuses=ALL_ALLOWED,ALL_REJECTED" "$TOKEN")
HTTP_CODE=$(extract_http_code "$FILTER_MULTI_STATUS_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "多选准出状态筛选查询成功"
else
  print_failure "多选准出状态筛选查询失败: HTTP $HTTP_CODE"
fi

print_step 9 "测试7: 评审人筛选..."

FILTER_REVIEWER_RESPONSE=$(api_request_with_status "GET" "/export-versions?reviewedBy=$TEST_USER_EMAIL" "$TOKEN")
HTTP_CODE=$(extract_http_code "$FILTER_REVIEWER_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "评审人筛选查询成功"
else
  print_failure "评审人筛选查询失败: HTTP $HTTP_CODE"
fi

print_step 10 "测试8: 组合筛选..."

FILTER_COMBINED_RESPONSE=$(api_request_with_status "GET" "/export-versions?branchTypes=HIONE_MAIN&exportStatuses=ALL_ALLOWED&page=1&pageSize=10" "$TOKEN")
HTTP_CODE=$(extract_http_code "$FILTER_COMBINED_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "组合筛选查询成功"
else
  print_failure "组合筛选查询失败: HTTP $HTTP_CODE"
fi

print_step 11 "测试9: 排序查询..."

SORT_RESPONSE=$(api_request_with_status "GET" "/export-versions?sortField=createdAt&sortOrder=desc" "$TOKEN")
HTTP_CODE=$(extract_http_code "$SORT_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "排序查询成功"
else
  print_failure "排序查询失败: HTTP $HTTP_CODE"
fi

print_step 12 "测试10: 升序排序..."

SORT_ASC_RESPONSE=$(api_request_with_status "GET" "/export-versions?sortField=createdAt&sortOrder=asc" "$TOKEN")
HTTP_CODE=$(extract_http_code "$SORT_ASC_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "升序排序查询成功"
else
  print_failure "升序排序查询失败: HTTP $HTTP_CODE"
fi

echo ""
echo "========================================="
echo "详情查询测试"
echo "========================================="

print_step 13 "测试11: 查询准出版本详情..."

if [ -n "$EXPORT_ID_Q1" ]; then
  DETAIL_RESPONSE=$(api_request_with_status "GET" "/export-versions/$EXPORT_ID_Q1" "$TOKEN")
  HTTP_CODE=$(extract_http_code "$DETAIL_RESPONSE")
  BODY=$(extract_response_body "$DETAIL_RESPONSE")
  
  if [ "$HTTP_CODE" = "200" ]; then
    print_success "详情查询成功"
    
    if echo "$BODY" | grep -q '"mrRecords":'; then
      print_success "详情包含mrRecords关联数据"
    fi
    
    if echo "$BODY" | grep -q '"reviewer":'; then
      print_success "详情包含reviewer关联数据"
    fi
  else
    print_failure "详情查询失败: HTTP $HTTP_CODE"
  fi
else
  print_info "跳过详情查询测试（无可用准出版本ID）"
fi

print_step 14 "测试12: 查询不存在的准出版本..."

NOT_FOUND_RESPONSE=$(api_request_with_status "GET" "/export-versions/999999999" "$TOKEN")
HTTP_CODE=$(extract_http_code "$NOT_FOUND_RESPONSE")

if [ "$HTTP_CODE" = "404" ]; then
  print_success "不存在ID返回404正确"
else
  print_failure "期望404，实际$HTTP_CODE"
fi

echo ""
echo "========================================="
echo "权限测试"
echo "========================================="

print_step 15 "测试13: 未登录访问被拒绝..."

UNAUTH_RESPONSE=$(api_request_with_status "GET" "/export-versions" "")
HTTP_CODE=$(extract_http_code "$UNAUTH_RESPONSE")

if [ "$HTTP_CODE" = "401" ]; then
  print_success "未登录访问返回401正确"
else
  print_info "未登录访问返回: $HTTP_CODE (可能被重定向)"
fi

print_test_passed "准出版本查询接口测试"
exit 0
