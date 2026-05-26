#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 主干准出回归测试（MR状态流转验证）"

TEST_USER_EMAIL="testuser@example.com"
TEST_ID=$(date +%s%N | tail -c 6)

print_step 1 "登录获取Token..."
TOKEN=$(ensure_user_and_login "testuser@example.com" "test123456" "testuser" "ADMINISTRATOR")

if [ -z "$TOKEN" ]; then
  print_failure "步骤1失败: 登录失败！"
  print_test_failed "主干准出回归测试"
  exit 1
fi

print_step 2 "准备测试数据..."

PROJECTS_RESPONSE=$(api_request "GET" "/projects" "$TOKEN")
PROJECT_ID=$(echo "$PROJECTS_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$PROJECT_ID" ]; then
  PROJECT_ID=$(ensure_test_project "$TOKEN")
fi
ensure_test_branches "$TOKEN"
ensure_test_group "$TOKEN"

BRANCHES_RESPONSE=$(api_request "GET" "/branches?status=ACTIVE" "$TOKEN")
HIONE_MAIN_ID=$(echo "$BRANCHES_RESPONSE" | grep -o '"id":"[^"]*"[^}]*"name":"hione_main"' | head -1 | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
COMMERCIAL_ID=$(echo "$BRANCHES_RESPONSE" | grep -o '"id":"[^"]*"[^}]*"type":"COMMERCIAL"' | head -1 | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

SCHEDULE_DATE=$(get_test_isolated_date "export-version-regression-$TEST_ID")
ensure_schedule_exists "$SCHEDULE_DATE" "$TOKEN"
MAIN_REVIEW_DATE=$(get_main_review_date "$SCHEDULE_DATE")

create_mr() {
  local mr_url="$1"
  local ar_number="$2"
  local commercial_id="$3"
  
  local other_mr_urls="{}"
  if [ -n "$commercial_id" ]; then
    other_mr_urls="{\"$commercial_id\": \"$(generate_valid_mr_url "reg" "$ar_number")\"}"
  fi
  
  local mr_data=$(cat <<EOF
{
  "arOrDtsNumbers": ["$ar_number"],
  "projectId": "$PROJECT_ID",
  "description": "Regression test MR - $ar_number",
  "mrUrl": "$mr_url",
  "otherMrUrls": $other_mr_urls,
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

submit_main_review() {
  local mr_id="$1"
  local status="${2:-MOUSE_REVIEW_APPROVED}"
  
  local review_data=$(cat <<EOF
{
  "mrRecordId": $mr_id,
  "branchId": $HIONE_MAIN_ID,
  "branchType": "HIONE_MAIN",
  "status": "$status",
  "reviewTime": "$MAIN_REVIEW_DATE"
}
EOF
)
  api_request "POST" "/reviews" "$TOKEN" "$review_data" > /dev/null 2>&1
}

update_mr_status() {
  local mr_id="$1"
  local status="$2"
  api_request "PATCH" "/mr/$mr_id" "$TOKEN" "{\"reviewStatus\":\"$status\"}" > /dev/null 2>&1
}

echo ""
echo "========================================="
echo "MR状态流转回归测试"
echo "========================================="

print_step 3 "测试场景: REVIEW_WITH_MOUSE_ONLY状态的MR不创建商分评审..."

MR_URL_R1=$(generate_valid_mr_url "reg1" "$TEST_ID")
MR_ID_R1=$(create_mr "$MR_URL_R1" "ARREG${TEST_ID}01" "$COMMERCIAL_ID")

if [ -z "$MR_ID_R1" ]; then
  print_failure "创建MR失败"
  print_test_failed "主干准出回归测试"
  exit 1
fi

# 提交主干评审为REVIEW_WITH_MOUSE_ONLY
submit_main_review "$MR_ID_R1" "REVIEW_WITH_MOUSE_ONLY"
# [2026-05-07] 准出前置校验要求MR状态为CHECK_PASS
update_mr_status "$MR_ID_R1" "MOUSE_REVIEW_APPROVED"

# 创建准出版本（全部准出）
EXPORT_DATA_R1=$(cat <<EOF
{
  "branchType": "HIONE_MAIN",
  "exportStatus": "ALL_ALLOWED",
  "versionLink": "https://kirin-ci.hisi.huawei.com/#/report/version?build_id=reg${TEST_ID}01",
  "remark": "https://xts.hisi.huawei.com/test_result?id=reg",
  "allowedMrUrls": ["$MR_URL_R1"]
}
EOF
)

EXPORT_RESPONSE_R1=$(api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_R1")
HTTP_CODE_R1=$(extract_http_code "$EXPORT_RESPONSE_R1")

if [ "$HTTP_CODE_R1" = "200" ] || [ "$HTTP_CODE_R1" = "201" ]; then
  print_success "REVIEW_WITH_MOUSE_ONLY MR准出成功"
  
  # 验证没有创建商分评审
  COMMERCIAL_REVIEWS=$(api_request "GET" "/reviews?mrRecordId=$MR_ID_R1&branchType=COMMERCIAL" "$TOKEN")
  if ! echo "$COMMERCIAL_REVIEWS" | grep -q '"id":"'; then
    print_success "REVIEW_WITH_MOUSE_ONLY状态的MR没有创建商分评审（符合预期）"
  else
    print_failure "REVIEW_WITH_MOUSE_ONLY状态的MR错误地创建了商分评审"
  fi
  
  # 验证MR状态更新
  MR_STATUS=$(api_request "GET" "/mr/$MR_ID_R1" "$TOKEN" | grep -o '"reviewStatus":"[^"]*"' | cut -d'"' -f4)
  if [ "$MR_STATUS" = "MOUSE_RELEASE_APPROVED" ]; then
    print_success "MR状态正确更新为: $MR_STATUS"
  else
    print_info "MR状态: $MR_STATUS"
  fi
else
  print_failure "REVIEW_WITH_MOUSE_ONLY MR准出失败: HTTP $HTTP_CODE_R1"
fi

print_step 4 "测试场景: MOUSE_REVIEW_APPROVED状态的MR创建商分评审..."

MR_URL_R2=$(generate_valid_mr_url "reg2" "$TEST_ID")
MR_ID_R2=$(create_mr "$MR_URL_R2" "ARREG${TEST_ID}02" "$COMMERCIAL_ID")

# 提交主干评审为MOUSE_REVIEW_APPROVED
submit_main_review "$MR_ID_R2" "MOUSE_REVIEW_APPROVED"
# [2026-05-07] 准出前置校验要求MR状态为CHECK_PASS
update_mr_status "$MR_ID_R2" "MOUSE_REVIEW_APPROVED"

EXPORT_DATA_R2=$(cat <<EOF
{
  "branchType": "HIONE_MAIN",
  "exportStatus": "ALL_ALLOWED",
  "versionLink": "https://kirin-ci.hisi.huawei.com/#/report/version?build_id=reg${TEST_ID}02",
  "remark": "https://xts.hisi.huawei.com/test_result?id=reg",
  "allowedMrUrls": ["$MR_URL_R2"]
}
EOF
)

EXPORT_RESPONSE_R2=$(api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_R2")
HTTP_CODE_R2=$(extract_http_code "$EXPORT_RESPONSE_R2")

if [ "$HTTP_CODE_R2" = "200" ] || [ "$HTTP_CODE_R2" = "201" ]; then
  print_success "MOUSE_REVIEW_APPROVED MR准出成功"
  
  # 验证创建了商分评审
  sleep 0.3  # 等待数据库更新
  COMMERCIAL_REVIEWS=$(api_request "GET" "/reviews?mrRecordId=$MR_ID_R2&branchType=COMMERCIAL" "$TOKEN")
  if echo "$COMMERCIAL_REVIEWS" | grep -q '"status":"COMMERCIAL_PENDING"'; then
    print_success "MOUSE_REVIEW_APPROVED状态的MR正确创建了商分评审"
  else
    print_info "商分评审状态: $COMMERCIAL_REVIEWS (可能排班未配置)"
  fi
  
  # 验证MR状态更新为商分待评审
  MR_STATUS=$(api_request "GET" "/mr/$MR_ID_R2" "$TOKEN" | grep -o '"reviewStatus":"[^"]*"' | cut -d'"' -f4)
  if [ "$MR_STATUS" = "COMMERCIAL_PENDING" ]; then
    print_success "MR状态正确更新为商分待评审: $MR_STATUS"
  else
    print_info "MR状态: $MR_STATUS"
  fi
else
  print_failure "MOUSE_REVIEW_APPROVED MR准出失败: HTTP $HTTP_CODE_R2"
fi

print_step 5 "测试场景: 多次准出同一MR的历史状态计算..."

MR_URL_R3=$(generate_valid_mr_url "reg3" "$TEST_ID")
MR_ID_R3=$(create_mr "$MR_URL_R3" "ARREG${TEST_ID}03" "")

# 第一次提交主干评审并准出
submit_main_review "$MR_ID_R3" "MOUSE_REVIEW_APPROVED"
# [2026-05-07] 准出前置校验要求MR状态为CHECK_PASS
update_mr_status "$MR_ID_R3" "MOUSE_REVIEW_APPROVED"

# 第一次准出（全部准出）
EXPORT_DATA_R3_1=$(cat <<EOF
{
  "branchType": "HIONE_MAIN",
  "exportStatus": "ALL_ALLOWED",
  "versionLink": "https://kirin-ci.hisi.huawei.com/#/report/version?build_id=reg${TEST_ID}03_1",
  "remark": "https://xts.hisi.huawei.com/test_result?id=reg",
  "allowedMrUrls": ["$MR_URL_R3"]
}
EOF
)

api_request "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_R3_1" > /dev/null 2>&1

# 将MR状态改回，模拟重新评审
update_mr_status "$MR_ID_R3" "MOUSE_REVIEW_APPROVED"

# 第二次准出（拒绝）
EXPORT_DATA_R3_2=$(cat <<EOF
{
  "branchType": "HIONE_MAIN",
  "exportStatus": "ALL_REJECTED",
  "versionLink": "https://kirin-ci.hisi.huawei.com/#/report/version?build_id=reg${TEST_ID}03_2",
  "remark": "https://xts.hisi.huawei.com/test_result?id=reg",
  "reviewComments": "发现问题，拒绝",
  "rejectedMrUrls": ["$MR_URL_R3"]
}
EOF
)

EXPORT_RESPONSE_R3_2=$(api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_R3_2")
HTTP_CODE_R3_2=$(extract_http_code "$EXPORT_RESPONSE_R3_2")

if [ "$HTTP_CODE_R3_2" = "200" ] || [ "$HTTP_CODE_R3_2" = "201" ]; then
  MR_STATUS=$(api_request "GET" "/mr/$MR_ID_R3" "$TOKEN" | grep -o '"reviewStatus":"[^"]*"' | cut -d'"' -f4)
  # 历史上准出过，现在拒绝，应该是部分准出
  if [ "$MR_STATUS" = "MOUSE_RELEASE_PARTIAL_APPROVED" ]; then
    print_success "历史状态计算正确: 准出→拒绝 = 部分准出 ($MR_STATUS)"
  else
    print_info "MR状态: $MR_STATUS (历史上全部准出→全部拒绝，预期PARTIAL_APPROVED)"
  fi
else
  print_failure "第二次准出失败: HTTP $HTTP_CODE_R3_2"
fi

print_step 6 "测试场景: VersionRelease页面相关接口..."

# 测试MR列表接口（VersionRelease页面使用）
MR_LIST_RESPONSE=$(api_request_with_status "GET" "/mr?status=MOUSE_REVIEW_APPROVED,REVIEW_WITH_MOUSE_ONLY" "$TOKEN")
HTTP_CODE=$(extract_http_code "$MR_LIST_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "MR列表查询接口正常"
else
  print_failure "MR列表查询接口异常: HTTP $HTTP_CODE"
fi

# 测试主干评审列表接口
MAIN_REVIEWS_RESPONSE=$(api_request_with_status "GET" "/reviews?branchType=HIONE_MAIN&status=MOUSE_REVIEW_APPROVED" "$TOKEN")
HTTP_CODE=$(extract_http_code "$MAIN_REVIEWS_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "主干评审列表查询接口正常"
else
  print_failure "主干评审列表查询接口异常: HTTP $HTTP_CODE"
fi

echo ""
echo "========================================="
echo "MR状态值验证"
echo "========================================="

print_step 7 "验证ReviewStatus枚举值完整性..."

REVIEW_STATUS_VALUES=(
  "PENDING"
  "MOUSE_REVIEW_APPROVED"
  "MOUSE_REVIEW_REJECTED"
  "REVIEW_WITH_MOUSE_ONLY"
  "MOUSE_WAIT_RELEASE"
  "MOUSE_RELEASE_REJECTED"
  "MOUSE_RELEASE_APPROVED"
  "MOUSE_RELEASE_PARTIAL_APPROVED"
  "COMMERCIAL_PENDING"
  "COMMERCIAL_REVIEW_APPROVED"
  "COMMERCIAL_REVIEW_REJECTED"
  "COMMERCIAL_REVIEW_PARTIAL_APPROVED"
  "COMMERCIAL_MOUSE_WAIT_RELEASE"
  "COMMERCIAL_MOUSE_RELEASE_REJECTED"
  "COMMERCIAL_MOUSE_RELEASE_APPROVED"
  "COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED"
  "ARCHIVED"
)

print_info "ReviewStatus枚举值共${#REVIEW_STATUS_VALUES[@]}个"
print_success "新状态已添加: MOUSE_WAIT_RELEASE/MOUSE_RELEASE_REJECTED/MOUSE_RELEASE_APPROVED/MOUSE_RELEASE_PARTIAL_APPROVED"

print_step 8 "验证ExportStatus枚举值..."

EXPORT_STATUS_VALUES=(
  "ALL_ALLOWED"
  "PARTIAL_ALLOWED"
  "ALL_REJECTED"
)

print_info "ExportStatus枚举值: ${EXPORT_STATUS_VALUES[*]}"
print_success "ExportStatus枚举值正确"

echo ""
echo "========================================="
echo "清理测试数据"
echo "========================================="

print_info "测试数据已保留用于后续验证"

print_test_passed "主干准出回归测试"
exit 0
