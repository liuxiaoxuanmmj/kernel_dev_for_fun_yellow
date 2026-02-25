#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 用户登录功能测试"
print_test_info

print_step 1 "测试登录接口..."
LOGIN_RESPONSE=$(login_and_get_token)
echo "登录响应: $LOGIN_RESPONSE"

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
  echo "获取到的Token: ${TOKEN:0:50}..."
  
  echo ""
  print_step 2 "测试获取当前用户信息..."
  USER_RESPONSE=$(api_request "GET" "/api/auth/me" "$TOKEN")
  
  echo "用户信息响应: $USER_RESPONSE"
  
  if echo "$USER_RESPONSE" | grep -q "$TEST_USERNAME"; then
    print_success "步骤2通过: 获取用户信息成功！"
  else
    print_failure "步骤2失败: 获取用户信息失败！"
    print_test_failed "用户登录功能测试"
    exit 1
  fi
  
  echo ""
  print_step 3 "测试访问受保护的项目接口..."
  PROJECTS_RESPONSE=$(api_request "GET" "/api/projects" "$TOKEN")
  
  echo "项目列表响应: ${PROJECTS_RESPONSE:0:200}..."
  
  if echo "$PROJECTS_RESPONSE" | grep -q "name"; then
    print_success "步骤3通过: 访问项目列表成功！"
  else
    print_failure "步骤3失败: 访问项目列表失败！"
    print_test_failed "用户登录功能测试"
    exit 1
  fi
  
  print_test_passed "用户登录功能测试"
  exit 0
  
else
  print_failure "步骤1失败: 登录失败！！"
  print_test_failed "用户登录功能测试"
  exit 1
fi
