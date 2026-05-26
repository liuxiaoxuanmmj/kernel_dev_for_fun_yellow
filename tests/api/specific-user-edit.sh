#!/bin/bash

source "$(dirname "$0")/../common.sh"

TEST_USER_ID="A00000001"

print_header "特定用户编辑测试"

print_step 1 "登录获取Token"
token=$(ensure_user_and_login "testuser@example.com" "test123456" "testuser" "ADMINISTRATOR")
if [ -z "$token" ]; then
  print_failure "登录失败"
  exit 1
fi
print_success "登录成功"

print_step 2 "检查用户是否存在"
get_user_response=$(api_request "GET" "/users/${TEST_USER_ID}" "$token")

if echo "$get_user_response" | grep -q "id"; then
  print_success "用户 $TEST_USER_ID 存在"
else
  print_info "用户 $TEST_USER_ID 不存在，创建测试用户"
  create_response=$(api_request "POST" "/users" "$token" "{\"id\":\"${TEST_USER_ID}\",\"username\":\"testuser_a00000001\",\"email\":\"a00000001@example.com\",\"password\":\"test123456\",\"role\":\"DEVELOPER\"}")
  if echo "$create_response" | grep -q "id"; then
    print_success "用户 $TEST_USER_ID 创建成功"
  else
    print_failure "用户 $TEST_USER_ID 创建失败: $create_response"
    exit 1
  fi
fi

print_step 3 "编辑用户（使用PATCH方法）"
update_response=$(api_request "PATCH" "/users/${TEST_USER_ID}" "$token" '{"username":"testuser_a00000001_updated","role":"TESTER"}')

if echo "$update_response" | grep -q "testuser_a00000001_updated"; then
  print_success "编辑用户成功（使用PATCH方法）"
else
  print_failure "编辑用户失败: $update_response"
  exit 1
fi

print_step 4 "前端PATCH方法编辑用户"
frontend_update_response=$(api_request "PATCH" "/users/${TEST_USER_ID}" "$token" '{"username":"testuser_a00000001_frontend","email":"a00000001_frontend@example.com","role":"DEVELOPER"}')

if echo "$frontend_update_response" | grep -q "testuser_a00000001_frontend"; then
  print_success "前端编辑用户成功"
else
  print_failure "前端编辑用户失败: $frontend_update_response"
  exit 1
fi

print_test_passed "特定用户编辑测试"
exit 0
