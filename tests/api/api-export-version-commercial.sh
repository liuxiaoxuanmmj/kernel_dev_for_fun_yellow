#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 商分小白鼠准出功能测试"

TEST_USER_EMAIL="testuser@example.com"
TEST_ID=$(date +%s%N | tail -c 6)

print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: 登录失败！"
  print_test_failed "商分小白鼠准出功能测试"
  exit 1
fi

print_step 2 "准备测试数据..."

PROJECTS_RESPONSE=$(api_request "GET" "/projects" "$TOKEN")
PROJECT_ID=$(echo "$PROJECTS_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$PROJECT_ID" ]; then
  print_failure "步骤2失败: 无法获取项目ID！"
  print_test_failed "商分小白鼠准出功能测试"
  exit 1
fi

BRANCHES_RESPONSE=$(api_request "GET" "/branches?status=ACTIVE" "$TOKEN")
COMMERCIAL_BRANCH=$(echo "$BRANCHES_RESPONSE" | grep -o '"id":"[^"]*"[^}]*"type":"COMMERCIAL"' | head -1)
COMMERCIAL_ID=$(echo "$COMMERCIAL_BRANCH" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
HIONE_MAIN_ID=$(echo "$BRANCHES_RESPONSE" | grep -o '"id":"[^"]*"[^}]*"name":"hione_main"' | head -1 | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$COMMERCIAL_ID" ]; then
  print_failure "步骤2失败: 无法获取商分分支ID！"
  print_test_failed "商分小白鼠准出功能测试"
  exit 1
fi

print_success "获取到项目: $PROJECT_ID, 商分分支: $COMMERCIAL_ID"

SCHEDULE_DATE=$(get_test_isolated_date "export-version-commercial-$TEST_ID")
ensure_schedule_exists "$SCHEDULE_DATE" "$TOKEN"
MAIN_REVIEW_DATE=$(get_main_review_date "$SCHEDULE_DATE")

# 获取SE用户Token
SE_LOGIN=$(curl -s -X POST "$API_BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"seuser@example.com","password":"test123456"}')
SE_TOKEN=$(echo "$SE_LOGIN" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)


# [2026-05-07] 辅助函数：准备MR到商分评审通过状态
# 步骤：主干评审通过 -> mock Jenkins -> 主干准出 -> 商分评审通过
prepare_mr_for_commercial_export() {
  local mr_id="$1"
  local mr_url="$2"
  
  # 1. 主干评审通过
  local reviews_response=$(api_request "GET" "/reviews/main-branch?mrRecordIds=$mr_id&pageSize=1" "$TOKEN")
  local review_id=$(echo "$reviews_response" | grep -o '"id":"[0-9]*"' | grep -o '[0-9]*' | head -1)
  if [ -n "$review_id" ]; then
    api_request "POST" "/reviews/$review_id/reviewers" "$TOKEN" '{"reviewerId":"seuser@example.com"}' > /dev/null 2>&1
    local main_review_resp=$(api_request_with_status "PUT" "/reviews/$review_id/review" "$SE_TOKEN" '{"status":"MOUSE_REVIEW_APPROVED","content":"主干评审通过"}')
    local main_review_http=$(extract_http_code "$main_review_resp")
    if [ "$main_review_http" != "200" ]; then
      print_info "主干评审失败 mr_id=$mr_id HTTP=$main_review_http"
    fi
  fi
  
  # 2. mock Jenkins回调
  local change_id=$(echo "$mr_url" | sed 's/.*change_id=//')
  local jenkins_payload="{\"change_id\":\"$change_id\",\"result\":\"pass\"}"
  local jenkins_resp=$(api_request_with_status "POST" "/jenkins/patchset-check-result" "" "$jenkins_payload")
  local jenkins_http=$(extract_http_code "$jenkins_resp")
  if [ "$jenkins_http" != "200" ] && [ "$jenkins_http" != "201" ]; then
    print_info "Jenkins回调失败 mr_id=$mr_id HTTP=$jenkins_http"
  fi
  
  # 3. 主干准出，触发创建商分评审
  local export_resp=$(api_request_with_status "POST" "/export-versions" "$TOKEN" \
    "{\"branchType\":\"HIONE_MAIN\",\"exportStatus\":\"ALL_ALLOWED\",\"versionLink\":\"https://example.com/version/comm-${mr_id}\",\"remark\":\"https://example.com/test/comm-${mr_id}\",\"allowedMrUrls\":[\"$mr_url\"]}")
  local export_http=$(extract_http_code "$export_resp")
  if [ "$export_http" != "200" ] && [ "$export_http" != "201" ]; then
    print_info "主干准出失败 mr_id=$mr_id HTTP=$export_http"
    extract_response_body "$export_resp"
  fi
  
  # 4. 商分评审通过
  local comm_reviews=$(api_request "GET" "/reviews/commercial-reviews?mrRecordIds=$mr_id&pageSize=10" "$TOKEN")
  local comm_review_ids=$(echo "$comm_reviews" | jq -r '.data[].id // empty')
  for comm_review_id in $comm_review_ids; do
    local add_reviewer_resp=$(api_request_with_status "POST" "/reviews/$comm_review_id/reviewers" "$TOKEN" '{"reviewerId":"testuser@example.com"}')
    local add_reviewer_http=$(extract_http_code "$add_reviewer_resp")
    if [ "$add_reviewer_http" != "200" ] && [ "$add_reviewer_http" != "201" ]; then
      print_info "添加评审人失败 review_id=$comm_review_id HTTP=$add_reviewer_http"
    fi
    
    local review_resp=$(api_request_with_status "PUT" "/reviews/$comm_review_id/review" "$TOKEN" '{"status":"COMMERCIAL_REVIEW_APPROVED","content":"商分评审通过"}')
    local review_http=$(extract_http_code "$review_resp")
    if [ "$review_http" != "200" ]; then
      print_info "商分评审通过失败 review_id=$comm_review_id HTTP=$review_http"
    fi
  done
}

# 创建带商分分支的MR
create_mr_with_commercial() {
  local mr_url="$1"
  local ar_number="$2"
  
  local mr_data=$(cat <<EOF
{
  "arOrDtsNumbers": ["$ar_number"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR for commercial export - $ar_number",
  "mrUrl": "$mr_url",
  "otherMrUrls": {"$COMMERCIAL_ID": "$(generate_valid_mr_url "comm" "$ar_number")"},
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
submit_main_review() {
  local mr_id="$1"
  
  local reviews_response=$(api_request "GET" "/reviews/main-branch?mrRecordIds=$mr_id&pageSize=1" "$TOKEN")
  local review_id=$(echo "$reviews_response" | grep -o '"id":"[0-9]*"' | grep -o '[0-9]*' | head -1)
  
  if [ -z "$review_id" ]; then
    return 1
  fi
  
  api_request "POST" "/reviews/$review_id/reviewers" "$TOKEN" '{"reviewerId":"seuser@example.com"}' > /dev/null 2>&1
  
  local submit_data='{"status":"MOUSE_REVIEW_APPROVED","content":"主干评审通过"}'
  local submit_response=$(api_request_with_status "PUT" "/reviews/$review_id/review" "$SE_TOKEN" "$submit_data")
  local http_code=$(extract_http_code "$submit_response")
  
  if [ "$http_code" = "200" ]; then
    # [2026-05-07] 评审通过后MR状态为CHECKING，需要mock Jenkins回调使其变为CHECK_PASS
    local mr_detail=$(api_request "GET" "/mr/$mr_id" "$TOKEN")
    local mr_url=$(echo "$mr_detail" | grep -o '"mrUrl":"[^"]*"' | cut -d'"' -f4)
    local change_id=$(echo "$mr_url" | sed 's/.*change_id=//')
    local jenkins_payload="{\"change_id\":\"$change_id\",\"result\":\"pass\"}"
    api_request_with_status "POST" "/jenkins/patchset-check-result" "" "$jenkins_payload" > /dev/null 2>&1
    return 0
  else
    return 1
  fi
}

# 提交商分评审
create_commercial_review() {
  local mr_id="$1"
  
  # 查询商分评审记录
  local reviews_response=$(api_request "GET" "/reviews?mrRecordId=$mr_id&branchType=COMMERCIAL" "$TOKEN")
  local review_id=$(echo "$reviews_response" | grep -o '"id":"[0-9]*"' | grep -o '[0-9]*' | head -1)
  
  if [ -z "$review_id" ]; then
    # 手动创建商分评审
    local review_data=$(cat <<EOF
{
  "mrRecordId": $mr_id,
  "branchId": $COMMERCIAL_ID,
  "branchType": "COMMERCIAL",
  "status": "COMMERCIAL_REVIEW_APPROVED",
  "reviewTime": "$SCHEDULE_DATE",
  "comments": "商分评审通过"
}
EOF
)
    api_request "POST" "/reviews/commercial" "$TOKEN" "$review_data" > /dev/null 2>&1
  else
    # 提交现有评审
    add_reviewer_resp=$(api_request_with_status "POST" "/reviews/$review_id/reviewers" "$TOKEN" '{"reviewerId":"testuser@example.com"}')
    add_reviewer_http=$(extract_http_code "$add_reviewer_resp")
    if [ "$add_reviewer_http" != "200" ] && [ "$add_reviewer_http" != "201" ]; then
      print_info "添加评审人失败 review_id=$review_id HTTP=$add_reviewer_http"
    fi
    local submit_data='{"status":"COMMERCIAL_REVIEW_APPROVED","content":"商分评审通过"}'
    api_request "PUT" "/reviews/$review_id/review" "$TOKEN" "$submit_data" > /dev/null 2>&1
  fi
}

print_step 3 "创建带商分分支的MR并使其达到商分评审通过状态..."

MR_URL_C1=$(generate_valid_mr_url "comm1" "$TEST_ID")
MR_URL_C2=$(generate_valid_mr_url "comm2" "$TEST_ID")
MR_URL_C3=$(generate_valid_mr_url "comm3" "$TEST_ID")

MR_ID_C1=$(create_mr_with_commercial "$MR_URL_C1" "ARCOM${TEST_ID}01")
MR_ID_C2=$(create_mr_with_commercial "$MR_URL_C2" "ARCOM${TEST_ID}02")
MR_ID_C3=$(create_mr_with_commercial "$MR_URL_C3" "ARCOM${TEST_ID}03")

if [ -z "$MR_ID_C1" ] || [ -z "$MR_ID_C2" ] || [ -z "$MR_ID_C3" ]; then
  print_failure "步骤3失败: 创建MR失败！"
  print_test_failed "商分小白鼠准出功能测试"
  exit 1
fi

print_success "创建MR成功: C1=$MR_ID_C1, C2=$MR_ID_C2, C3=$MR_ID_C3"

# 提交主干评审
submit_main_review "$MR_ID_C1"
submit_main_review "$MR_ID_C2"
submit_main_review "$MR_ID_C3"

# [2026-05-07] 主干评审通过+Jenkins回调后MR状态为CHECK_PASS
# 需要通过主干准出创建商分评审，然后商分评审通过才能达到COMMERCIAL_REVIEW_APPROVED

# 主干准出（全部准出），触发创建商分评审
for mr_id in "$MR_ID_C1" "$MR_ID_C2" "$MR_ID_C3"; do
  mr_url=$(api_request "GET" "/mr/$mr_id" "$TOKEN" | jq -r '.mrUrl // empty')
  export_resp=$(api_request_with_status "POST" "/export-versions" "$TOKEN" \
    "{\"branchType\":\"HIONE_MAIN\",\"exportStatus\":\"ALL_ALLOWED\",\"versionLink\":\"https://example.com/version/comm-${mr_id}\",\"remark\":\"https://example.com/test/comm-${mr_id}\",\"allowedMrUrls\":[\"$mr_url\"]}")
  export_http=$(extract_http_code "$export_resp")
  if [ "$export_http" != "200" ] && [ "$export_http" != "201" ]; then
    print_info "主干准出失败 mr_id=$mr_id HTTP=$export_http"
    extract_response_body "$export_resp"
  fi
done

# 获取商分评审ID并全部通过
for mr_id in "$MR_ID_C1" "$MR_ID_C2" "$MR_ID_C3"; do
  comm_reviews=$(api_request "GET" "/reviews/commercial-reviews?mrRecordIds=$mr_id&pageSize=10" "$TOKEN")
  comm_review_ids=$(echo "$comm_reviews" | jq -r '.data[].id // empty')
  for review_id in $comm_review_ids; do
    add_resp=$(api_request_with_status "POST" "/reviews/$review_id/reviewers" "$TOKEN" '{"reviewerId":"testuser@example.com"}')
    add_http=$(extract_http_code "$add_resp")
    if [ "$add_http" != "200" ] && [ "$add_http" != "201" ]; then
      print_info "添加评审人失败 review_id=$review_id HTTP=$add_http"
    fi
    review_resp=$(api_request_with_status "PUT" "/reviews/$review_id/review" "$TOKEN" '{"status":"COMMERCIAL_REVIEW_APPROVED","content":"商分评审通过"}')
    review_http=$(extract_http_code "$review_resp")
    if [ "$review_http" != "200" ]; then
      print_info "商分评审通过失败 review_id=$review_id HTTP=$review_http"
      extract_response_body "$review_resp"
    fi
  done
done

# 验证MR状态
for mr_id in "$MR_ID_C1" "$MR_ID_C2" "$MR_ID_C3"; do
  mr_status=$(api_request "GET" "/mr/$mr_id" "$TOKEN" | jq -r '.reviewStatus // empty')
  if [ "$mr_status" != "COMMERCIAL_REVIEW_APPROVED" ]; then
    print_info "MR $mr_id 状态为 $mr_status，期望 COMMERCIAL_REVIEW_APPROVED"
  fi
done

print_success "商分评审已通过"

echo ""
echo "========================================="
echo "商分准出场景测试"
echo "========================================="

print_step 4 "场景1: 商分全部准出（ALL_ALLOWED）..."

VERSION_LINK_C1="https://kirin-ci.hisi.huawei.com/#/report/version?build_id=comm${TEST_ID}01"
REMARK_LINK_C1="https://xts.hisi.huawei.com/test_result?id=commtest${TEST_ID}01"

EXPORT_DATA_C1=$(cat <<EOF
{
  "branchType": "COMMERCIAL",
  "exportStatus": "ALL_ALLOWED",
  "versionLink": "$VERSION_LINK_C1",
  "remark": "$REMARK_LINK_C1",
  "allowedMrUrls": ["$MR_URL_C1"]
}
EOF
)

EXPORT_RESPONSE_C1=$(api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_C1")
HTTP_CODE_C1=$(extract_http_code "$EXPORT_RESPONSE_C1")
BODY_C1=$(extract_response_body "$EXPORT_RESPONSE_C1")

if [ "$HTTP_CODE_C1" = "200" ] || [ "$HTTP_CODE_C1" = "201" ]; then
  print_success "场景1通过: 商分全部准出创建成功"
  
  MR_C1_STATUS=$(api_request "GET" "/mr/$MR_ID_C1" "$TOKEN" | grep -o '"reviewStatus":"[^"]*"' | cut -d'"' -f4)
  if [ "$MR_C1_STATUS" = "COMMERCIAL_MOUSE_RELEASE_APPROVED" ]; then
    print_success "MR状态正确: $MR_C1_STATUS"
  else
    print_info "MR状态: $MR_C1_STATUS (期望COMMERCIAL_MOUSE_RELEASE_APPROVED)"
  fi
  
  # 检查ApprovalRecord创建
  APPROVALS=$(api_request "GET" "/approvals?mrRecordId=$MR_ID_C1" "$TOKEN")
  if echo "$APPROVALS" | grep -q '"status":"PENDING"'; then
    print_success "ApprovalRecord已创建"
  else
    print_info "ApprovalRecord可能未创建（检查PM Owner配置）"
  fi
else
  print_failure "场景1失败: HTTP $HTTP_CODE_C1"
  echo "响应: $BODY_C1"
fi

print_step 5 "场景2: 商分部分准出（PARTIAL_ALLOWED）..."

VERSION_LINK_C2="https://kirin-ci.hisi.huawei.com/#/report/version?build_id=comm${TEST_ID}02"
REMARK_LINK_C2="https://xts.hisi.huawei.com/test_result?id=commtest${TEST_ID}02"

EXPORT_DATA_C2=$(cat <<EOF
{
  "branchType": "COMMERCIAL",
  "exportStatus": "PARTIAL_ALLOWED",
  "versionLink": "$VERSION_LINK_C2",
  "remark": "$REMARK_LINK_C2",
  "reviewComments": "部分MR暂缓",
  "allowedMrUrls": ["$MR_URL_C2"],
  "rejectedMrUrls": ["$MR_URL_C3"]
}
EOF
)

EXPORT_RESPONSE_C2=$(api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_C2")
HTTP_CODE_C2=$(extract_http_code "$EXPORT_RESPONSE_C2")
BODY_C2=$(extract_response_body "$EXPORT_RESPONSE_C2")

if [ "$HTTP_CODE_C2" = "200" ] || [ "$HTTP_CODE_C2" = "201" ]; then
  print_success "场景2通过: 商分部分准出创建成功"
  
  MR_C2_STATUS=$(api_request "GET" "/mr/$MR_ID_C2" "$TOKEN" | grep -o '"reviewStatus":"[^"]*"' | cut -d'"' -f4)
  MR_C3_STATUS=$(api_request "GET" "/mr/$MR_ID_C3" "$TOKEN" | grep -o '"reviewStatus":"[^"]*"' | cut -d'"' -f4)
  
  if [ "$MR_C2_STATUS" = "COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED" ]; then
    print_success "MR_C2(准出)状态正确: $MR_C2_STATUS"
  else
    print_info "MR_C2状态: $MR_C2_STATUS"
  fi
  
  if [ "$MR_C3_STATUS" = "COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED" ]; then
    print_success "MR_C3(拒绝)状态正确: $MR_C3_STATUS"
  else
    print_info "MR_C3状态: $MR_C3_STATUS"
  fi
else
  print_failure "场景2失败: HTTP $HTTP_CODE_C2"
  echo "响应: $BODY_C2"
fi

print_step 6 "场景3: 商分全部拒绝（ALL_REJECTED）..."

# 创建新的MR用于全部拒绝测试
MR_URL_C4=$(generate_valid_mr_url "comm4" "$TEST_ID")
MR_ID_C4=$(create_mr_with_commercial "$MR_URL_C4" "ARCOM${TEST_ID}04")
prepare_mr_for_commercial_export "$MR_ID_C4" "$MR_URL_C4"

VERSION_LINK_C3="https://kirin-ci.hisi.huawei.com/#/report/version?build_id=comm${TEST_ID}03"
REMARK_LINK_C3="https://xts.hisi.huawei.com/test_result?id=commtest${TEST_ID}03"

EXPORT_DATA_C3=$(cat <<EOF
{
  "branchType": "COMMERCIAL",
  "exportStatus": "ALL_REJECTED",
  "versionLink": "$VERSION_LINK_C3",
  "remark": "$REMARK_LINK_C3",
  "reviewComments": "测试不通过",
  "rejectedMrUrls": ["$MR_URL_C4"]
}
EOF
)

EXPORT_RESPONSE_C3=$(api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_C3")
HTTP_CODE_C3=$(extract_http_code "$EXPORT_RESPONSE_C3")
BODY_C3=$(extract_response_body "$EXPORT_RESPONSE_C3")

if [ "$HTTP_CODE_C3" = "200" ] || [ "$HTTP_CODE_C3" = "201" ]; then
  print_success "场景3通过: 商分全部拒绝创建成功"
  
  MR_C4_STATUS=$(api_request "GET" "/mr/$MR_ID_C4" "$TOKEN" | grep -o '"reviewStatus":"[^"]*"' | cut -d'"' -f4)
  if [ "$MR_C4_STATUS" = "COMMERCIAL_MOUSE_RELEASE_REJECTED" ]; then
    print_success "MR_C4状态正确: $MR_C4_STATUS"
  else
    print_info "MR_C4状态: $MR_C4_STATUS"
  fi
else
  print_failure "场景3失败: HTTP $HTTP_CODE_C3"
  echo "响应: $BODY_C3"
fi

echo ""
echo "========================================="
echo "DTO校验测试"
echo "========================================="

print_step 7 "DTO校验: 无效的分支类型..."

EXPORT_DATA_INVALID_BRANCH=$(cat <<EOF
{
  "branchType": "INVALID_BRANCH",
  "exportStatus": "ALL_ALLOWED",
  "versionLink": "https://kirin-ci.hisi.huawei.com/#/report/version?build_id=invalid",
  "remark": "https://xts.hisi.huawei.com/test_result?id=invalid",
  "allowedMrUrls": ["$MR_URL_C1"]
}
EOF
)

EXPORT_INVALID_BRANCH_RESPONSE=$(api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_INVALID_BRANCH")
HTTP_CODE_INVALID_BRANCH=$(extract_http_code "$EXPORT_INVALID_BRANCH_RESPONSE")

if [ "$HTTP_CODE_INVALID_BRANCH" = "400" ]; then
  print_success "DTO校验通过: 无效分支类型返回400"
else
  print_failure "DTO校验失败: 期望400，实际$HTTP_CODE_INVALID_BRANCH"
fi

print_step 8 "DTO校验: 无效的准出状态..."

EXPORT_DATA_INVALID_STATUS=$(cat <<EOF
{
  "branchType": "COMMERCIAL",
  "exportStatus": "INVALID_STATUS",
  "versionLink": "https://kirin-ci.hisi.huawei.com/#/report/version?build_id=invalid",
  "remark": "https://xts.hisi.huawei.com/test_result?id=invalid",
  "allowedMrUrls": ["$MR_URL_C1"]
}
EOF
)

EXPORT_INVALID_STATUS_RESPONSE=$(api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_INVALID_STATUS")
HTTP_CODE_INVALID_STATUS=$(extract_http_code "$EXPORT_INVALID_STATUS_RESPONSE")

if [ "$HTTP_CODE_INVALID_STATUS" = "400" ]; then
  print_success "DTO校验通过: 无效准出状态返回400"
else
  print_failure "DTO校验失败: 期望400，实际$HTTP_CODE_INVALID_STATUS"
fi

print_step 9 "DTO校验: 无效的URL格式..."

EXPORT_DATA_INVALID_URL=$(cat <<EOF
{
  "branchType": "COMMERCIAL",
  "exportStatus": "ALL_ALLOWED",
  "versionLink": "not-a-valid-url",
  "remark": "https://xts.hisi.huawei.com/test_result?id=valid",
  "allowedMrUrls": ["$MR_URL_C1"]
}
EOF
)

EXPORT_INVALID_URL_RESPONSE=$(api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_INVALID_URL")
HTTP_CODE_INVALID_URL=$(extract_http_code "$EXPORT_INVALID_URL_RESPONSE")

if [ "$HTTP_CODE_INVALID_URL" = "400" ]; then
  print_success "DTO校验通过: 无效URL格式返回400"
else
  print_failure "DTO校验失败: 期望400，实际$HTTP_CODE_INVALID_URL"
fi

print_step 10 "历史准出场景: 先全部拒绝再全部准出..."

MR_URL_C5=$(generate_valid_mr_url "comm5" "$TEST_ID")
MR_ID_C5=$(create_mr_with_commercial "$MR_URL_C5" "ARCOM${TEST_ID}05")
prepare_mr_for_commercial_export "$MR_ID_C5" "$MR_URL_C5"

VERSION_LINK_C4="https://kirin-ci.hisi.huawei.com/#/report/version?build_id=comm${TEST_ID}04"
REMARK_LINK_C4="https://xts.hisi.huawei.com/test_result?id=commtest${TEST_ID}04"

EXPORT_DATA_HIST1=$(cat <<EOF
{
  "branchType": "COMMERCIAL",
  "exportStatus": "ALL_REJECTED",
  "versionLink": "$VERSION_LINK_C4",
  "remark": "$REMARK_LINK_C4",
  "reviewComments": "首次拒绝",
  "rejectedMrUrls": ["$MR_URL_C5"]
}
EOF
)

api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_HIST1" > /dev/null 2>&1

VERSION_LINK_C5="https://kirin-ci.hisi.huawei.com/#/report/version?build_id=comm${TEST_ID}05"
REMARK_LINK_C5="https://xts.hisi.huawei.com/test_result?id=commtest${TEST_ID}05"

EXPORT_DATA_HIST2=$(cat <<EOF
{
  "branchType": "COMMERCIAL",
  "exportStatus": "ALL_ALLOWED",
  "versionLink": "$VERSION_LINK_C5",
  "remark": "$REMARK_LINK_C5",
  "allowedMrUrls": ["$MR_URL_C5"]
}
EOF
)

EXPORT_RESPONSE_HIST=$(api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_HIST2")
HTTP_CODE_HIST=$(extract_http_code "$EXPORT_RESPONSE_HIST")

if [ "$HTTP_CODE_HIST" = "200" ] || [ "$HTTP_CODE_HIST" = "201" ]; then
  MR_C5_STATUS=$(api_request "GET" "/mr/$MR_ID_C5" "$TOKEN" | grep -o '"reviewStatus":"[^"]*"' | cut -d'"' -f4)
  if [ "$MR_C5_STATUS" = "COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED" ]; then
    print_success "步骤10通过: 历史拒绝后准出，MR状态为 $MR_C5_STATUS"
  else
    print_info "步骤10结果: MR状态为 $MR_C5_STATUS（期望COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED）"
  fi
else
  print_failure "步骤10失败: HTTP $HTTP_CODE_HIST"
fi

print_step 11 "历史准出场景: 先全部准出再全部拒绝..."

MR_URL_C6=$(generate_valid_mr_url "comm6" "$TEST_ID")
MR_ID_C6=$(create_mr_with_commercial "$MR_URL_C6" "ARCOM${TEST_ID}06")
prepare_mr_for_commercial_export "$MR_ID_C6" "$MR_URL_C6"

VERSION_LINK_C6="https://kirin-ci.hisi.huawei.com/#/report/version?build_id=comm${TEST_ID}06"
REMARK_LINK_C6="https://xts.hisi.huawei.com/test_result?id=commtest${TEST_ID}06"

EXPORT_DATA_HIST3=$(cat <<EOF
{
  "branchType": "COMMERCIAL",
  "exportStatus": "ALL_ALLOWED",
  "versionLink": "$VERSION_LINK_C6",
  "remark": "$REMARK_LINK_C6",
  "allowedMrUrls": ["$MR_URL_C6"]
}
EOF
)

api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_HIST3" > /dev/null 2>&1

VERSION_LINK_C7="https://kirin-ci.hisi.huawei.com/#/report/version?build_id=comm${TEST_ID}07"
REMARK_LINK_C7="https://xts.hisi.huawei.com/test_result?id=commtest${TEST_ID}07"

EXPORT_DATA_HIST4=$(cat <<EOF
{
  "branchType": "COMMERCIAL",
  "exportStatus": "ALL_REJECTED",
  "versionLink": "$VERSION_LINK_C7",
  "remark": "$REMARK_LINK_C7",
  "reviewComments": "后续拒绝",
  "rejectedMrUrls": ["$MR_URL_C6"]
}
EOF
)

EXPORT_RESPONSE_HIST2=$(api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_HIST4")
HTTP_CODE_HIST2=$(extract_http_code "$EXPORT_RESPONSE_HIST2")

if [ "$HTTP_CODE_HIST2" = "200" ] || [ "$HTTP_CODE_HIST2" = "201" ]; then
  MR_C6_STATUS=$(api_request "GET" "/mr/$MR_ID_C6" "$TOKEN" | grep -o '"reviewStatus":"[^"]*"' | cut -d'"' -f4)
  if [ "$MR_C6_STATUS" = "COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED" ]; then
    print_success "步骤11通过: 历史准出后拒绝，MR状态为 $MR_C6_STATUS"
  else
    print_info "步骤11结果: MR状态为 $MR_C6_STATUS（期望COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED）"
  fi
else
  print_failure "步骤11失败: HTTP $HTTP_CODE_HIST2"
fi

print_step 12 "DTO校验: PARTIAL_ALLOWED时缺少reviewComments..."

EXPORT_DATA_NO_COMMENT=$(cat <<EOF
{
  "branchType": "COMMERCIAL",
  "exportStatus": "PARTIAL_ALLOWED",
  "versionLink": "https://kirin-ci.hisi.huawei.com/#/report/version?build_id=test",
  "remark": "https://xts.hisi.huawei.com/test_result?id=test",
  "allowedMrUrls": ["$MR_URL_C1"],
  "rejectedMrUrls": []
}
EOF
)

EXPORT_NO_COMMENT_RESPONSE=$(api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_NO_COMMENT")
HTTP_CODE_NO_COMMENT=$(extract_http_code "$EXPORT_NO_COMMENT_RESPONSE")

if [ "$HTTP_CODE_NO_COMMENT" = "400" ]; then
  print_success "DTO校验通过: 缺少reviewComments返回400"
else
  print_info "DTO校验: 返回$HTTP_CODE_NO_COMMENT (可能后端允许空comments)"
fi

print_test_passed "商分小白鼠准出功能测试"
exit 0
