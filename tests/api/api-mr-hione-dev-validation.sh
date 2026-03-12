#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: API MR hione_dev 分支验证测试"

TEST_USER_EMAIL="testuser@example.com"

print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: 登录失败！"
  echo "登录响应: $LOGIN_RESPONSE"
  print_test_failed "API MR hione_dev 分支验证测试"
  exit 1
fi

echo ""
print_step 2 "获取项目列表和分支信息..."
PROJECTS_RESPONSE=$(api_request "GET" "/projects" "$TOKEN")
PROJECT_ID=$(echo "$PROJECTS_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$PROJECT_ID" ]; then
  print_failure "步骤2失败: 无法获取项目ID！"
  print_test_failed "API MR hione_dev 分支验证测试"
  exit 1
fi

echo "获取到项目ID: $PROJECT_ID"

# 获取hione_dev分支
BRANCHES_RESPONSE=$(api_request "GET" "/branches?status=ACTIVE" "$TOKEN")
HIONE_DEV_BRANCH=$(echo "$BRANCHES_RESPONSE" | grep -o '"id":"[^"]*"[^}]*"name":"hione_dev"' | head -1)
HIONE_DEV_ID=$(echo "$HIONE_DEV_BRANCH" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

# 获取其他分支（非hione_dev）
OTHER_BRANCH_ID=$(echo "$BRANCHES_RESPONSE" | grep -o '"id":"[0-9]*"[^}]*"name":"hione_main"' | grep -o '"id":"[0-9]*"' | cut -d'"' -f4)
OTHER_BRANCH_NAME="hione_main"

if [ -z "$HIONE_DEV_ID" ]; then
  print_failure "步骤2失败: 无法获取hione_dev分支ID！"
  print_test_failed "API MR hione_dev 分支验证测试"
  exit 1
fi

echo "获取到hione_dev分支ID: $HIONE_DEV_ID"
[ -n "$OTHER_BRANCH_ID" ] && echo "获取到其他分支: $OTHER_BRANCH_NAME (ID: $OTHER_BRANCH_ID)"

print_success "步骤2通过: 成功获取项目和分支信息！"

echo ""
echo "========================================="
echo "hione_dev MR URL 校验测试"
echo "========================================="

print_step 3 "正常场景-有效的hione_dev MR URL（含change_id）..."
MR_DATA_VALID=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR100001"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with valid hione_dev URL",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=valid$(date +%s)001",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedReviewDate": "2024-12-31"
}
EOF
)

CREATE_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_VALID")
HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE")

if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "201" ]; then
  print_success "步骤3通过: 有效的hione_dev MR URL创建成功！"
  MR_ID=$(extract_response_body "$CREATE_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
else
  print_failure "步骤3失败: 有效的hione_dev MR URL创建失败！"
fi

print_step 4 "异常场景-hione_dev MR URL为空..."
MR_DATA_EMPTY_URL=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR100002"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with empty hione_dev URL",
  "mrUrl": "",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedReviewDate": "2024-12-31"
}
EOF
)

CREATE_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_EMPTY_URL")
HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE")

if [ "$HTTP_CODE" = "400" ]; then
  print_success "步骤4通过: 空的hione_dev MR URL正确返回400错误！"
else
  print_failure "步骤4失败: 预期返回400，实际返回$HTTP_CODE"
fi

print_step 5 "异常场景-hione_dev MR URL不含change_id..."
MR_DATA_NO_CHANGE_ID=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR100003"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR without change_id",
  "mrUrl": "https://example.com/some-url",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedReviewDate": "2024-12-31"
}
EOF
)

CREATE_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_NO_CHANGE_ID")
HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE")
RESPONSE=$(extract_response_body "$CREATE_RESPONSE")

if [ "$HTTP_CODE" = "400" ] && echo "$RESPONSE" | grep -q "change_id"; then
  print_success "步骤5通过: hione_dev MR URL不含change_id正确返回400错误并提示！"
else
  print_failure "步骤5失败: 预期返回400并包含change_id提示，实际返回$HTTP_CODE"
fi

print_step 6 "异常场景-hione_dev MR URL只有空格..."
MR_DATA_SPACE_URL=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR100004"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with space-only URL",
  "mrUrl": "   ",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedReviewDate": "2024-12-31"
}
EOF
)

CREATE_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_SPACE_URL")
HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE")

if [ "$HTTP_CODE" = "400" ]; then
  print_success "步骤6通过: 空格hione_dev MR URL正确返回400错误！"
else
  print_failure "步骤6失败: 预期返回400，实际返回$HTTP_CODE"
fi

echo ""
echo "========================================="
echo "其他分支MR URL 测试"
echo "========================================="

if [ -n "$OTHER_BRANCH_ID" ]; then
  print_step 7 "正常场景-添加其他分支MR URL..."
  MR_DATA_OTHER=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR100005"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with other branch URL",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=main$(date +%s)005",
  "otherMrUrls": {
    "$OTHER_BRANCH_ID": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=other005"
  },
  "mrTypes": ["FEATURE_COMPLETION"],
  "selfTestResult": "自测通过",
  "impactFactors": ["PERFORMANCE"],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedReviewDate": "2024-12-31"
}
EOF
)
  
  CREATE_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_OTHER")
  HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE")
  RESPONSE=$(extract_response_body "$CREATE_RESPONSE")
  
  if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "201" ]; then
    print_success "步骤7通过: 添加其他分支MR URL成功！"
    MR_ID_OTHER=$(echo "$RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
    
    # 验证返回的branchIds包含hione_dev和其他分支
    if echo "$RESPONSE" | grep -q "$HIONE_DEV_ID" && echo "$RESPONSE" | grep -q "$OTHER_BRANCH_ID"; then
      print_success "步骤7验证通过: branchIds包含hione_dev和其他分支！"
    else
      print_failure "步骤7验证失败: branchIds未包含所有预期分支！"
    fi
  else
    print_failure "步骤7失败: 添加其他分支MR URL失败！"
  fi

  print_step 8 "异常场景-其他分支MR URL为空..."
  MR_DATA_EMPTY_OTHER=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR100006"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with empty other branch URL",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=main$(date +%s)006",
  "otherMrUrls": {
    "$OTHER_BRANCH_ID": ""
  },
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedReviewDate": "2024-12-31"
}
EOF
)
  
  CREATE_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_EMPTY_OTHER")
  HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE")
  
  if [ "$HTTP_CODE" = "400" ]; then
    print_success "步骤8通过: 其他分支MR URL为空正确返回400错误！"
  else
    print_failure "步骤8失败: 预期返回400，实际返回$HTTP_CODE"
  fi

  print_step 9 "异常场景-其他分支MR URL选择hione_dev分支..."
  MR_DATA_HIONE_OTHER=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR100007"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with hione_dev in otherMrUrls",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=main$(date +%s)007",
  "otherMrUrls": {
    "$HIONE_DEV_ID": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=other007"
  },
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedReviewDate": "2024-12-31"
}
EOF
)
  
  CREATE_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_HIONE_OTHER")
  HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE")
  RESPONSE=$(extract_response_body "$CREATE_RESPONSE")
  
  if [ "$HTTP_CODE" = "400" ] && echo "$RESPONSE" | grep -q "hione_dev"; then
    print_success "步骤9通过: 其他MR URL选择hione_dev分支正确返回400错误并提示！"
  else
    print_failure "步骤9失败: 预期返回400并包含hione_dev提示，实际返回$HTTP_CODE"
  fi

  print_step 10 "正常场景-其他分支MR URL不校验change_id格式..."
  MR_DATA_NO_CHANGE_OTHER=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR100008"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with other branch URL without change_id",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=main$(date +%s)008",
  "otherMrUrls": {
    "$OTHER_BRANCH_ID": "https://example.com/some-mr-url"
  },
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "impactFactors": [],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedReviewDate": "2024-12-31"
}
EOF
)
  
  CREATE_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_NO_CHANGE_OTHER")
  HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE")
  
  if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "201" ]; then
    print_success "步骤10通过: 其他分支MR URL不强制要求change_id！"
  else
    print_failure "步骤10失败: 其他分支MR URL不应校验change_id，实际返回$HTTP_CODE"
  fi
else
  print_info "步骤7-10: 跳过，因为没有其他可用分支"
fi

echo ""
echo "========================================="
echo "编辑MR 测试"
echo "========================================="

if [ -n "$MR_ID" ]; then
  print_step 11 "正常场景-编辑MR更新hione_dev MR URL..."
  UPDATE_DATA=$(cat <<EOF
{
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=updated$(date +%s)001"
}
EOF
)
  
  UPDATE_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "$UPDATE_DATA")
  HTTP_CODE=$(extract_http_code "$UPDATE_RESPONSE")
  
  if [ "$HTTP_CODE" = "200" ]; then
    print_success "步骤11通过: 编辑MR更新hione_dev MR URL成功！"
  else
    print_failure "步骤11失败: 编辑MR更新失败，返回$HTTP_CODE"
  fi

  if [ -n "$OTHER_BRANCH_ID" ]; then
    print_step 12 "正常场景-编辑MR添加其他分支MR URL..."
    UPDATE_DATA=$(cat <<EOF
{
  "otherMrUrls": {
    "$OTHER_BRANCH_ID": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=other_updated"
  }
}
EOF
)
    
    UPDATE_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "$UPDATE_DATA")
    HTTP_CODE=$(extract_http_code "$UPDATE_RESPONSE")
    RESPONSE=$(extract_response_body "$UPDATE_RESPONSE")
    
    if [ "$HTTP_CODE" = "200" ]; then
      print_success "步骤12通过: 编辑MR添加其他分支MR URL成功！"
      
      # 验证branchIds更新
      if echo "$RESPONSE" | grep -q "$OTHER_BRANCH_ID"; then
        print_success "步骤12验证通过: branchIds已更新包含其他分支！"
      else
        print_failure "步骤12验证失败: branchIds未包含其他分支！"
      fi
    else
      print_failure "步骤12失败: 编辑MR添加其他分支失败，返回$HTTP_CODE"
    fi
  fi
else
  print_info "步骤11-12: 跳过，因为没有可编辑的MR"
fi

echo ""
echo "========================================="
echo "清理测试数据"
echo "========================================="

if [ -n "$MR_ID" ]; then
  print_step 13 "删除测试创建的MR..."
  DELETE_RESPONSE=$(api_request_with_status "DELETE" "/mr/$MR_ID" "$TOKEN")
  HTTP_CODE=$(extract_http_code "$DELETE_RESPONSE")
  
  if [ "$HTTP_CODE" = "200" ]; then
    print_success "步骤13通过: 删除测试MR成功！"
  else
    print_info "步骤13: 删除测试MR返回$HTTP_CODE（可能已被删除）"
  fi
fi

if [ -n "$MR_ID_OTHER" ]; then
  DELETE_RESPONSE=$(api_request_with_status "DELETE" "/mr/$MR_ID_OTHER" "$TOKEN")
  HTTP_CODE=$(extract_http_code "$DELETE_RESPONSE")
  
  if [ "$HTTP_CODE" = "200" ]; then
    print_success "删除其他测试MR成功！"
  fi
fi

print_test_passed "API MR hione_dev 分支验证测试"
exit 0
