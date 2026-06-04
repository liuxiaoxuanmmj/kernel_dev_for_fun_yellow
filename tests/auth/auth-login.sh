#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 用户登录功能测试"

UID_TAG=$(generate_unique_id)
TEST_EMAIL="${UID_TAG}@example.com"
TEST_PW="test123456"
TEST_USER="${UID_TAG}"
TEST_ROLE="ADMINISTRATOR"

cleanup() {
  :
}
trap cleanup EXIT

print_step 1 "测试登录接口..."
TOKEN=$(ensure_user_and_login "$TEST_EMAIL" "$TEST_PW" "$TEST_USER" "$TEST_ROLE")

if [ -n "$TOKEN" ]; then
  print_success "步骤1通过: 登录成功！"
  
  echo ""
  print_step 2 "测试获取当前用户信息..."
  USER_RESPONSE=$(api_request "GET" "/auth/me" "$TOKEN")
  
  echo "用户信息响应: $USER_RESPONSE"
  
  if echo "$USER_RESPONSE" | grep -q "$TEST_USER"; then
    print_success "步骤2通过: 获取用户信息成功！"
  else
    print_failure "步骤2失败: 获取用户信息失败！"
    print_test_failed "用户登录功能测试"
    exit 1
  fi
  
  echo ""
  print_step 3 "测试访问受保护的项目接口..."
  PROJECTS_RESPONSE=$(api_request "GET" "/projects" "$TOKEN")
  
  echo "项目列表响应: ${PROJECTS_RESPONSE:0:200}..."
  
  if echo "$PROJECTS_RESPONSE" | grep -q '"data"'; then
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
