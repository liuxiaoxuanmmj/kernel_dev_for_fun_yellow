#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: API项目接口测试"

print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: 登录失败！"
  echo "登录响应: $LOGIN_RESPONSE"
  print_test_failed "API项目接口测试"
  exit 1
fi

echo ""
print_step 2 "访问项目接口（带详细错误信息）..."
PROJECTS_RESPONSE=$(api_request_with_status "GET" "/api/projects" "$TOKEN")

HTTP_CODE=$(extract_http_code "$PROJECTS_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$PROJECTS_RESPONSE")

echo "HTTP状态码: $HTTP_CODE"
echo "响应内容: $RESPONSE_BODY"

if [ "$HTTP_CODE" = "200" ]; then
  print_success "步骤2通过: 项目接口返回200状态码！"
else
  print_failure "步骤2失败: 项目接口返回非200状态码！"
  print_test_failed "API项目接口测试"
  exit 1
fi

print_test_passed "API项目接口测试"
exit 0
