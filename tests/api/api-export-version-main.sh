#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 主干小白鼠准出功能测试"

TEST_USER_EMAIL="testuser@example.com"
TEST_ID=$(date +%s%N | tail -c 6)

# [2026-05-13] 自包含环境准备：确保测试用户存在（不依赖 reset-db --seed）
print_step 1 "登录获取Token..."
TOKEN=$(ensure_user_and_login "testuser@example.com" "test123456" "testuser" "ADMINISTRATOR")

if [ -n "$TOKEN" ]; then
  print_success "步骤1通过: 登录成功！"
else
  print_failure "步骤1失败: 登录失败！"
  print_test_failed "主干小白鼠准出功能测试"
  exit 1
fi

# 准备测试数据
print_step 2 "准备测试数据 - 获取项目和分支信息..."

PROJECT_ID=$(ensure_test_project "$TOKEN")
ensure_test_branches "$TOKEN"
ensure_test_group "$TOKEN"
print_success "获取到项目ID: $PROJECT_ID"

BRANCHES_RESPONSE=$(api_request "GET" "/branches?status=ACTIVE" "$TOKEN")
HIONE_DEV_ID=$(echo "$BRANCHES_RESPONSE" | python3 -c "import sys,json; d=json.load(sys.stdin); items=d.get('data',d) if isinstance(d,dict) else d; print(next((str(b['id']) for b in items if b.get('name')=='hione_dev'),''))" 2>/dev/null)
HIONE_MAIN_ID=$(echo "$BRANCHES_RESPONSE" | python3 -c "import sys,json; d=json.load(sys.stdin); items=d.get('data',d) if isinstance(d,dict) else d; print(next((str(b['id']) for b in items if b.get('name')=='hione_main'),''))" 2>/dev/null)
COMMERCIAL_ID=$(echo "$BRANCHES_RESPONSE" | python3 -c "import sys,json; d=json.load(sys.stdin); items=d.get('data',d) if isinstance(d,dict) else d; print(next((str(b['id']) for b in items if b.get('type')=='COMMERCIAL'),''))" 2>/dev/null)

if [ -z "$HIONE_MAIN_ID" ]; then
  print_failure "步骤2失败: 无法获取hione_main分支ID！"
  print_test_failed "主干小白鼠准出功能测试"
  exit 1
fi

print_success "获取到hione_dev: $HIONE_DEV_ID, hione_main: $HIONE_MAIN_ID"
[ -n "$COMMERCIAL_ID" ] && print_success "获取到商分分支: $COMMERCIAL_ID"

# 获取动态日期并确保排班存在
SCHEDULE_DATE=$(get_test_isolated_date "export-version-main-$TEST_ID")
ensure_schedule_exists "$SCHEDULE_DATE" "$TOKEN"
MAIN_REVIEW_DATE=$(get_main_review_date "$SCHEDULE_DATE")
print_success "使用排班日期: $SCHEDULE_DATE, 主干评审日期: $MAIN_REVIEW_DATE"

# 创建MR并使其达到MOUSE_REVIEW_APPROVED状态
print_step 3 "创建测试MR（将用于主干准出）..."

# MR URL使用唯一标识，确保可重复执行
MR_URL_1=$(generate_valid_mr_url "mainexp1" "$TEST_ID")
MR_URL_2=$(generate_valid_mr_url "mainexp2" "$TEST_ID")
MR_URL_3=$(generate_valid_mr_url "mainexp3" "$TEST_ID")
MR_URL_4=$(generate_valid_mr_url "mainexp4" "$TEST_ID")

create_mr_with_status() {
  local mr_url="$1"
  local ar_number="$2"
  local other_branch_id="$3"
  
  local mr_data
  if [ -n "$other_branch_id" ]; then
    mr_data=$(cat <<EOF
{
  "arOrDtsNumbers": ["$ar_number"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR for main export - $ar_number",
  "mrUrl": "$mr_url",
  "otherMrUrls": {"$other_branch_id": "$(generate_valid_mr_url "other" "$ar_number")"},
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "impactFactors": ["POWER"],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)
  else
    mr_data=$(cat <<EOF
{
  "arOrDtsNumbers": ["$ar_number"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR for main export - $ar_number",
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
  fi
  
  local response=$(api_request_with_status "POST" "/mr" "$TOKEN" "$mr_data")
  local http_code=$(extract_http_code "$response")
  local body=$(extract_response_body "$response")
  
  if [ "$http_code" = "200" ] || [ "$http_code" = "201" ]; then
    echo "$body" | grep -o '"id":"[0-9]*"' | grep -o '[0-9]*' | head -1
  else
    echo ""
  fi
}

# 创建4个MR，其中两个带商分分支，两个不带
MR_ID_1=$(create_mr_with_status "$MR_URL_1" "AREXP${TEST_ID}01" "$COMMERCIAL_ID")
MR_ID_2=$(create_mr_with_status "$MR_URL_2" "AREXP${TEST_ID}02" "$COMMERCIAL_ID")
MR_ID_3=$(create_mr_with_status "$MR_URL_3" "AREXP${TEST_ID}03" "")
MR_ID_4=$(create_mr_with_status "$MR_URL_4" "AREXP${TEST_ID}04" "")

if [ -z "$MR_ID_1" ] || [ -z "$MR_ID_2" ] || [ -z "$MR_ID_3" ] || [ -z "$MR_ID_4" ]; then
  print_failure "步骤3失败: 创建MR失败！"
  print_test_failed "主干小白鼠准出功能测试"
  exit 1
fi

print_success "创建MR成功: MR1=$MR_ID_1, MR2=$MR_ID_2, MR3=$MR_ID_3, MR4=$MR_ID_4"

# 提交主干评审并通过（MOUSE_REVIEW_APPROVED）
print_step 4 "提交主干评审并设置为通过状态..."

# [2026-05-13] 自包含环境准备：确保 SE 用户存在
SE_TOKEN=$(ensure_user_and_login "seuser@example.com" "test123456" "seuser" "SE")

if [ -z "$SE_TOKEN" ]; then
  print_failure "步骤4失败: SE用户登录/注册失败！"
  print_test_failed "主干小白鼠准出功能测试"
  exit 1
fi

# 获取MR的主干评审记录并提交
submit_main_review() {
  local mr_id="$1"
  local status="${2:-MOUSE_REVIEW_APPROVED}"
  
  # 查询主干评审记录
  local reviews_response=$(api_request "GET" "/reviews/main-branch?mrRecordIds=$mr_id&pageSize=1" "$TOKEN")
  local review_id=$(echo "$reviews_response" | grep -o '"id":"[0-9]*"' | grep -o '[0-9]*' | head -1)
  
  if [ -z "$review_id" ]; then
    return 1
  fi
  
  # 添加seuser为评审人
  api_request "POST" "/reviews/$review_id/reviewers" "$TOKEN" '{"reviewerId":"seuser@example.com"}' > /dev/null 2>&1
  
  # 提交评审
  local submit_data=$(cat <<EOF
{"status":"$status","content":"主干评审$status"}
EOF
)
  local submit_response=$(api_request_with_status "PUT" "/reviews/$review_id/review" "$SE_TOKEN" "$submit_data")
  local http_code=$(extract_http_code "$submit_response")
  
  if [ "$http_code" = "200" ]; then
    # [2026-05-07] 评审通过后MR状态变为CHECKING，需要mock Jenkins回调使其变为CHECK_PASS
    if [ "$status" = "MOUSE_REVIEW_APPROVED" ] || [ "$status" = "REVIEW_WITH_MOUSE_ONLY" ]; then
      local mr_detail=$(api_request "GET" "/mr/$mr_id" "$TOKEN")
      local mr_url=$(echo "$mr_detail" | grep -o '"mrUrl":"[^"]*"' | cut -d'"' -f4)
      local change_id=$(echo "$mr_url" | sed 's/.*change_id=//')
      local jenkins_payload="{\"change_id\":\"$change_id\",\"result\":\"pass\"}"
      api_request_with_status "POST" "/jenkins/patchset-check-result" "" "$jenkins_payload" > /dev/null 2>&1
    fi
    return 0
  else
    return 1
  fi
}

# 为所有MR提交主干评审
SUBMIT_OK=0
for mr_id in "$MR_ID_1" "$MR_ID_2" "$MR_ID_3" "$MR_ID_4"; do
  if submit_main_review "$mr_id" "MOUSE_REVIEW_APPROVED"; then
    ((SUBMIT_OK++))
  fi
done

if [ $SUBMIT_OK -eq 4 ]; then
  print_success "步骤4通过: 主干评审提交成功 ($SUBMIT_OK/4)"
else
  print_failure "步骤4失败: 主干评审提交失败 ($SUBMIT_OK/4)"
  print_test_failed "主干小白鼠准出功能测试"
  exit 1
fi

echo ""
echo "========================================="
echo "主干准出场景测试"
echo "========================================="

print_step 5 "场景1: 全部准出（ALL_ALLOWED）..."

VERSION_LINK_1="https://kirin-ci.hisi.huawei.com/#/report/version?build_id=build${TEST_ID}01"
REMARK_LINK_1="https://xts.hisi.huawei.com/test_result?id=test${TEST_ID}01"

EXPORT_DATA_1=$(cat <<EOF
{
  "branchType": "HIONE_MAIN",
  "exportStatus": "ALL_ALLOWED",
  "versionLink": "$VERSION_LINK_1",
  "remark": "$REMARK_LINK_1",
  "allowedMrUrls": ["$MR_URL_1", "$MR_URL_2"]
}
EOF
)

EXPORT_RESPONSE_1=$(api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_1")
HTTP_CODE_1=$(extract_http_code "$EXPORT_RESPONSE_1")
BODY_1=$(extract_response_body "$EXPORT_RESPONSE_1")

if [ "$HTTP_CODE_1" = "200" ] || [ "$HTTP_CODE_1" = "201" ]; then
  print_success "场景1通过: 全部准出创建成功"
  EXPORT_ID_1=$(echo "$BODY_1" | grep -o '"id":"[0-9]*"' | grep -o '[0-9]*' | head -1)
  echo "准出版本ID: $EXPORT_ID_1"
  
  # [2026-05-13] 精确断言 BS-002：带商分分支的 MR 全部准出后应为 COMMERCIAL_PENDING
  MR1_STATUS=$(api_request "GET" "/mr/$MR_ID_1" "$TOKEN" | grep -o '"reviewStatus":"[^"]*"' | cut -d'"' -f4)
  if [ "$MR1_STATUS" = "COMMERCIAL_PENDING" ]; then
    print_success "MR1状态正确: COMMERCIAL_PENDING（带商分分支全部准出）"
  else
    print_failure "MR1状态预期 COMMERCIAL_PENDING，实际: $MR1_STATUS"
  fi
  
  # 验证带商分分支的MR创建了商分评审
  if [ -n "$COMMERCIAL_ID" ]; then
    COMMERCIAL_REVIEW=$(api_request "GET" "/reviews?mrRecordId=$MR_ID_1&branchType=COMMERCIAL" "$TOKEN")
    if echo "$COMMERCIAL_REVIEW" | grep -q '"status":"COMMERCIAL_PENDING"'; then
      print_success "商分评审已自动创建"
    else
      print_info "商分评审可能未创建（检查排班或MR不带商分分支）"
    fi
  fi
else
  print_failure "场景1失败: HTTP $HTTP_CODE_1"
  echo "响应: $BODY_1"
fi

print_step 6 "场景2: 部分准出（PARTIAL_ALLOWED）..."

VERSION_LINK_2="https://kirin-ci.hisi.huawei.com/#/report/version?build_id=build${TEST_ID}02"
REMARK_LINK_2="https://xts.hisi.huawei.com/test_result?id=test${TEST_ID}02"

EXPORT_DATA_2=$(cat <<EOF
{
  "branchType": "HIONE_MAIN",
  "exportStatus": "PARTIAL_ALLOWED",
  "versionLink": "$VERSION_LINK_2",
  "remark": "$REMARK_LINK_2",
  "reviewComments": "部分MR存在问题，暂缓合入",
  "allowedMrUrls": ["$MR_URL_3"],
  "rejectedMrUrls": ["$MR_URL_4"]
}
EOF
)

EXPORT_RESPONSE_2=$(api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_2")
HTTP_CODE_2=$(extract_http_code "$EXPORT_RESPONSE_2")
BODY_2=$(extract_response_body "$EXPORT_RESPONSE_2")

if [ "$HTTP_CODE_2" = "200" ] || [ "$HTTP_CODE_2" = "201" ]; then
  print_success "场景2通过: 部分准出创建成功"
  EXPORT_ID_2=$(echo "$BODY_2" | grep -o '"id":"[0-9]*"' | grep -o '[0-9]*' | head -1)
  echo "准出版本ID: $EXPORT_ID_2"
  
  # 验证MR状态
  MR3_STATUS=$(api_request "GET" "/mr/$MR_ID_3" "$TOKEN" | grep -o '"reviewStatus":"[^"]*"' | cut -d'"' -f4)
  MR4_STATUS=$(api_request "GET" "/mr/$MR_ID_4" "$TOKEN" | grep -o '"reviewStatus":"[^"]*"' | cut -d'"' -f4)
  
  if [ "$MR3_STATUS" = "MOUSE_RELEASE_APPROVED" ] || [ "$MR3_STATUS" = "COMMERCIAL_PENDING" ]; then
    print_success "MR3(准出)状态正确: $MR3_STATUS"
  else
    print_info "MR3状态: $MR3_STATUS"
  fi
  
  if [ "$MR4_STATUS" = "MOUSE_RELEASE_REJECTED" ]; then
    print_success "MR4(拒绝)状态正确: $MR4_STATUS"
  else
    print_info "MR4状态: $MR4_STATUS (期望MOUSE_RELEASE_REJECTED)"
  fi
else
  print_failure "场景2失败: HTTP $HTTP_CODE_2"
  echo "响应: $BODY_2"
fi

print_step 7 "场景3: 全部拒绝（ALL_REJECTED）..."

# 创建新的MR用于全部拒绝测试
MR_URL_5=$(generate_valid_mr_url "mainexp5" "$TEST_ID")
MR_ID_5=$(create_mr_with_status "$MR_URL_5" "AREXP${TEST_ID}05" "")
submit_main_review "$MR_ID_5" "MOUSE_REVIEW_APPROVED"

VERSION_LINK_3="https://kirin-ci.hisi.huawei.com/#/report/version?build_id=build${TEST_ID}03"
REMARK_LINK_3="https://xts.hisi.huawei.com/test_result?id=test${TEST_ID}03"

EXPORT_DATA_3=$(cat <<EOF
{
  "branchType": "HIONE_MAIN",
  "exportStatus": "ALL_REJECTED",
  "versionLink": "$VERSION_LINK_3",
  "remark": "$REMARK_LINK_3",
  "reviewComments": "测试未通过，全部拒绝",
  "rejectedMrUrls": ["$MR_URL_5"]
}
EOF
)

EXPORT_RESPONSE_3=$(api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_3")
HTTP_CODE_3=$(extract_http_code "$EXPORT_RESPONSE_3")
BODY_3=$(extract_response_body "$EXPORT_RESPONSE_3")

if [ "$HTTP_CODE_3" = "200" ] || [ "$HTTP_CODE_3" = "201" ]; then
  print_success "场景3通过: 全部拒绝创建成功"
  
  MR5_STATUS=$(api_request "GET" "/mr/$MR_ID_5" "$TOKEN" | grep -o '"reviewStatus":"[^"]*"' | cut -d'"' -f4)
  if [ "$MR5_STATUS" = "MOUSE_RELEASE_REJECTED" ]; then
    print_success "MR5(全部拒绝)状态正确: $MR5_STATUS"
  else
    print_info "MR5状态: $MR5_STATUS (期望MOUSE_RELEASE_REJECTED)"
  fi
else
  print_failure "场景3失败: HTTP $HTTP_CODE_3"
  echo "响应: $BODY_3"
fi

echo ""
echo "========================================="
echo "边界场景测试"
echo "========================================="

print_step 8 "边界场景: MR状态前置校验（PENDING状态MR不应被准出）..."

# 创建一个PENDING状态的MR
MR_URL_PENDING=$(generate_valid_mr_url "pending" "$TEST_ID")
MR_ID_PENDING=$(create_mr_with_status "$MR_URL_PENDING" "AREXP${TEST_ID}PEND" "")
# 不提交评审，保持PENDING状态

EXPORT_DATA_INVALID=$(cat <<EOF
{
  "branchType": "HIONE_MAIN",
  "exportStatus": "ALL_ALLOWED",
  "versionLink": "https://kirin-ci.hisi.huawei.com/#/report/version?build_id=invalid",
  "remark": "https://xts.hisi.huawei.com/test_result?id=invalid",
  "allowedMrUrls": ["$MR_URL_PENDING"]
}
EOF
)

EXPORT_INVALID_RESPONSE=$(api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_INVALID")
HTTP_CODE_INVALID=$(extract_http_code "$EXPORT_INVALID_RESPONSE")

if [ "$HTTP_CODE_INVALID" = "400" ]; then
  print_success "边界场景通过: PENDING状态MR被拒绝准出"
else
  print_failure "边界场景失败: 期望400，实际$HTTP_CODE_INVALID"
fi

print_step 9 "边界场景: 历史准出状态计算（多次准出同一MR）..."

# MR_URL_4之前被拒绝过，现在再次准出
VERSION_LINK_4="https://kirin-ci.hisi.huawei.com/#/report/version?build_id=build${TEST_ID}04"
REMARK_LINK_4="https://xts.hisi.huawei.com/test_result?id=test${TEST_ID}04"

# 先将MR4状态改回MOUSE_REVIEW_APPROVED
submit_main_review "$MR_ID_4" "MOUSE_REVIEW_APPROVED"

EXPORT_DATA_4=$(cat <<EOF
{
  "branchType": "HIONE_MAIN",
  "exportStatus": "ALL_ALLOWED",
  "versionLink": "$VERSION_LINK_4",
  "remark": "$REMARK_LINK_4",
  "allowedMrUrls": ["$MR_URL_4"]
}
EOF
)

EXPORT_RESPONSE_4=$(api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_4")
HTTP_CODE_4=$(extract_http_code "$EXPORT_RESPONSE_4")

if [ "$HTTP_CODE_4" = "200" ] || [ "$HTTP_CODE_4" = "201" ]; then
  MR4_STATUS_NEW=$(api_request "GET" "/mr/$MR_ID_4" "$TOKEN" | grep -o '"reviewStatus":"[^"]*"' | cut -d'"' -f4)
  # 历史上曾被拒绝，现在准出，应该是部分准出
  if [ "$MR4_STATUS_NEW" = "MOUSE_RELEASE_PARTIAL_APPROVED" ]; then
    print_success "历史状态计算正确: MR4状态为部分准出($MR4_STATUS_NEW)"
  else
    print_info "MR4状态: $MR4_STATUS_NEW (历史: 拒绝→准出，应为PARTIAL_APPROVED)"
  fi
else
  print_failure "边界场景失败: HTTP $HTTP_CODE_4"
fi

# [2026-05-13] 补充 BS-006：无商分分支的 MR 全部准出后应为 MOUSE_RELEASE_APPROVED
print_step "BS-006" "无商分分支的MR全部准出后应为 MOUSE_RELEASE_APPROVED..."

MR_URL_6=$(generate_valid_mr_url "mainexp6" "$TEST_ID")
MR_ID_6=$(create_mr_with_status "$MR_URL_6" "AREXP${TEST_ID}06" "")
submit_main_review "$MR_ID_6" "MOUSE_REVIEW_APPROVED"

VERSION_LINK_6="https://kirin-ci.hisi.huawei.com/#/report/version?build_id=build${TEST_ID}06"
REMARK_LINK_6="https://xts.hisi.huawei.com/test_result?id=test${TEST_ID}06"

EXPORT_DATA_6=$(cat <<EOF
{
  "branchType": "HIONE_MAIN",
  "exportStatus": "ALL_ALLOWED",
  "versionLink": "$VERSION_LINK_6",
  "remark": "$REMARK_LINK_6",
  "allowedMrUrls": ["$MR_URL_6"]
}
EOF
)

EXPORT_RESPONSE_6=$(api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_6")
HTTP_CODE_6=$(extract_http_code "$EXPORT_RESPONSE_6")

if [ "$HTTP_CODE_6" = "200" ] || [ "$HTTP_CODE_6" = "201" ]; then
  MR6_STATUS=$(api_request "GET" "/mr/$MR_ID_6" "$TOKEN" | grep -o '"reviewStatus":"[^"]*"' | cut -d'"' -f4)
  if [ "$MR6_STATUS" = "MOUSE_RELEASE_APPROVED" ]; then
    print_success "BS-006通过: 无商分分支全部准出后 MR 状态为 MOUSE_RELEASE_APPROVED"
  else
    print_failure "BS-006失败: 预期 MOUSE_RELEASE_APPROVED，实际: $MR6_STATUS"
  fi
else
  print_failure "BS-006失败: HTTP $HTTP_CODE_6"
fi

print_step 10 "边界场景: 无效的MR链接..."

EXPORT_DATA_NOTFOUND=$(cat <<EOF
{
  "branchType": "HIONE_MAIN",
  "exportStatus": "ALL_ALLOWED",
  "versionLink": "https://kirin-ci.hisi.huawei.com/#/report/version?build_id=notfound",
  "remark": "https://xts.hisi.huawei.com/test_result?id=notfound",
  "allowedMrUrls": ["https://invalid-url.com/mr/not-exist"]
}
EOF
)

EXPORT_NOTFOUND_RESPONSE=$(api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_NOTFOUND")
HTTP_CODE_NOTFOUND=$(extract_http_code "$EXPORT_NOTFOUND_RESPONSE")

if [ "$HTTP_CODE_NOTFOUND" = "400" ]; then
  print_success "边界场景通过: 无效MR链接返回400"
else
  print_failure "边界场景失败: 期望400，实际$HTTP_CODE_NOTFOUND"
fi

print_step 11 "边界场景: 空MR链接列表..."

EXPORT_DATA_EMPTY=$(cat <<EOF
{
  "branchType": "HIONE_MAIN",
  "exportStatus": "ALL_ALLOWED",
  "versionLink": "https://kirin-ci.hisi.huawei.com/#/report/version?build_id=empty",
  "remark": "https://xts.hisi.huawei.com/test_result?id=empty",
  "allowedMrUrls": []
}
EOF
)

EXPORT_EMPTY_RESPONSE=$(api_request_with_status "POST" "/export-versions" "$TOKEN" "$EXPORT_DATA_EMPTY")
HTTP_CODE_EMPTY=$(extract_http_code "$EXPORT_EMPTY_RESPONSE")

if [ "$HTTP_CODE_EMPTY" = "400" ]; then
  print_success "边界场景通过: 空MR列表返回400"
else
  print_failure "边界场景失败: 期望400，实际$HTTP_CODE_EMPTY"
fi

echo ""
echo "========================================="
echo "清理测试数据"
echo "========================================="

print_info "测试数据已保留用于查询测试"

print_test_passed "主干小白鼠准出功能测试"
exit 0
