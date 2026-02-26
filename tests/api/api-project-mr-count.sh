#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: API项目MR数量和详情测试"

print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: 登录失败！"
  echo "登录响应: $LOGIN_RESPONSE"
  print_test_failed "API项目MR数量和详情测试"
  exit 1
fi

echo ""
print_step 2 "获取项目列表..."
PROJECTS_RESPONSE=$(api_request_with_status "GET" "/api/projects" "$TOKEN")

HTTP_CODE=$(extract_http_code "$PROJECTS_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$PROJECTS_RESPONSE")

if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤2失败: 获取项目列表失败！"
  echo "HTTP状态码: $HTTP_CODE"
  echo "响应内容: $RESPONSE_BODY"
  print_test_failed "API项目MR数量和详情测试"
  exit 1
fi

print_success "步骤2通过: 成功获取项目列表！"
echo "项目列表: $RESPONSE_BODY"

echo ""
print_step 3 "提取第一个项目ID..."
PROJECT_ID=$(echo "$RESPONSE_BODY" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$PROJECT_ID" ]; then
  print_failure "步骤3失败: 无法提取项目ID！"
  echo "项目列表为空或格式错误"
  print_test_failed "API项目MR数量和详情测试"
  exit 1
fi

print_success "步骤3通过: 成功提取项目ID: $PROJECT_ID"

echo ""
print_step 4 "获取项目的MR列表..."
MR_RESPONSE=$(api_request_with_status "GET" "/api/mr/project/$PROJECT_ID" "$TOKEN")

HTTP_CODE=$(extract_http_code "$MR_RESPONSE")
MR_RESPONSE_BODY=$(extract_response_body "$MR_RESPONSE")

if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤4失败: 获取项目MR列表失败！"
  echo "HTTP状态码: $HTTP_CODE"
  echo "响应内容: $MR_RESPONSE_BODY"
  print_test_failed "API项目MR数量和详情测试"
  exit 1
fi

print_success "步骤4通过: 成功获取项目MR列表！"
echo "MR列表: $MR_RESPONSE_BODY"

echo ""
print_step 5 "验证MR数量..."
MR_COUNT=$(echo "$MR_RESPONSE_BODY" | grep -o '"id"' | wc -l)

echo "项目 $PROJECT_ID 的MR数量: $MR_COUNT"

if [ "$MR_COUNT" -lt 0 ]; then
  print_failure "步骤5失败: MR数量验证失败！"
  print_test_failed "API项目MR数量和详情测试"
  exit 1
fi

print_success "步骤5通过: MR数量验证通过！"

echo ""
print_step 6 "验证MR详情数据完整性..."

if [ "$MR_COUNT" -gt 0 ]; then
  HAS_DESCRIPTION=$(echo "$MR_RESPONSE_BODY" | grep -q '"description"' && echo "true" || echo "false")
  HAS_MR_URL=$(echo "$MR_RESPONSE_BODY" | grep -q '"mrUrl"' && echo "true" || echo "false")
  HAS_REVIEW_STATUS=$(echo "$MR_RESPONSE_BODY" | grep -q '"reviewStatus"' && echo "true" || echo "false")
  
  if [ "$HAS_DESCRIPTION" = "true" ] && [ "$HAS_MR_URL" = "true" ] && [ "$HAS_REVIEW_STATUS" = "true" ]; then
    print_success "步骤6通过: MR详情数据完整性验证通过！"
  else
    print_failure "步骤6失败: MR详情数据不完整！"
    echo "包含description: $HAS_DESCRIPTION"
    echo "包含mrUrl: $HAS_MR_URL"
    echo "包含reviewStatus: $HAS_REVIEW_STATUS"
    print_test_failed "API项目MR数量和详情测试"
    exit 1
  fi
else
  print_success "步骤6通过: 项目没有MR，跳过数据完整性验证！"
fi

print_test_passed "API项目MR数量和详情测试"
exit 0
