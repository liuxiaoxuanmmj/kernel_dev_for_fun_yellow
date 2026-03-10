#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: API新增MR功能测试"

# User主键已改为email，使用email作为用户标识
TEST_USER_EMAIL="testuser@example.com"

print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: 登录失败！"
  echo "登录响应: $LOGIN_RESPONSE"
  print_test_failed "API新增MR功能测试"
  exit 1
fi

echo ""
print_step 2 "获取项目列表（用于获取项目ID）..."
PROJECTS_RESPONSE=$(api_request "GET" "/api/projects" "$TOKEN")

PROJECT_ID=$(echo "$PROJECTS_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$PROJECT_ID" ]; then
  print_failure "步骤2失败: 无法获取项目ID！"
  echo "项目列表响应: $PROJECTS_RESPONSE"
  print_test_failed "API新增MR功能测试"
  exit 1
fi

echo "获取到项目ID: $PROJECT_ID"
print_success "步骤2通过: 成功获取项目ID！"

echo ""
print_step 3 "创建新MR记录..."
MR_DATA=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR999999"],
  "projectId": "$PROJECT_ID",
  "description": "Test new MR record description",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test123",
  "branchType": ["HIONE_DEV"],
  "mrType": ["1"],
  "selfTestResult": "自测通过",
  "problemType": "PERFORMANCE",
  "isPenetrationProblem": false,
  "createdBy": "$TEST_USER_EMAIL",
  "plannedReviewDate": "2024-12-31"
}
EOF
)

CREATE_MR_RESPONSE=$(api_request_with_status "POST" "/api/mr" "$TOKEN" "$MR_DATA")

HTTP_CODE=$(extract_http_code "$CREATE_MR_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$CREATE_MR_RESPONSE")

echo "HTTP状态码: $HTTP_CODE"
echo "响应内容: $RESPONSE_BODY"

if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "201" ]; then
  print_success "步骤3通过: 新增MR记录成功！"
  
  MR_ID=$(echo "$RESPONSE_BODY" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  echo "创建的MR ID: $MR_ID"
else
  print_failure "步骤3失败: 新增MR记录失败！"
  print_test_failed "API新增MR功能测试"
  exit 1
fi

echo ""
print_step 4 "查询刚创建的MR记录..."
GET_MR_RESPONSE=$(api_request_with_status "GET" "/api/mr/$MR_ID" "$TOKEN")

GET_HTTP_CODE=$(extract_http_code "$GET_MR_RESPONSE")
GET_RESPONSE_BODY=$(extract_response_body "$GET_MR_RESPONSE")

echo "HTTP状态码: $GET_HTTP_CODE"

if [ "$GET_HTTP_CODE" = "200" ]; then
  print_success "步骤4通过: 查询MR记录成功！"
  
  if echo "$GET_RESPONSE_BODY" | grep -q "Test new MR record description"; then
    print_success "步骤4验证通过: MR记录内容正确！"
  else
    print_failure "步骤4验证失败: MR记录内容不匹配！"
    print_test_failed "API新增MR功能测试"
    exit 1
  fi
else
  print_failure "步骤4失败: 查询MR记录失败！"
  print_test_failed "API新增MR功能测试"
  exit 1
fi

echo ""
print_step 5 "获取用户MR列表验证..."
# User主键已改为email，使用email查询用户MR列表
USER_MRS_RESPONSE=$(api_request_with_status "GET" "/api/mr/user/$TEST_USER_EMAIL" "$TOKEN")

USER_MRS_HTTP_CODE=$(extract_http_code "$USER_MRS_RESPONSE")

if [ "$USER_MRS_HTTP_CODE" = "200" ]; then
  print_success "步骤5通过: 获取用户MR列表成功！"
else
  print_failure "步骤5失败: 获取用户MR列表失败！"
  print_test_failed "API新增MR功能测试"
  exit 1
fi

print_test_passed "API新增MR功能测试"
exit 0
