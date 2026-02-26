#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "用户新增功能测试"

print_test_info

API_BASE_URL="http://localhost:3000/api"
TEST_USER_ID="test_create_user_$(date +%s)"
TEST_USERNAME="testcreateuser"
TEST_EMAIL="testcreate@example.com"
TEST_PASSWORD="create_password_123"
TEST_ROLE="TESTER"

print_step 1 "登录获取Token"
LOGIN_RESPONSE=$(curl -s -X POST "${API_BASE_URL}/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"testuser\",\"password\":\"test123456\"}")

TOKEN=$(extract_token "$LOGIN_RESPONSE")

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "登录成功"
else
  print_failure "登录失败"
  print_test_failed "用户新增测试"
  exit 1
fi

print_step 2 "新增用户"
CREATE_RESPONSE=$(api_request_with_status "POST" "/users" "$TOKEN" "{\"id\":\"${TEST_USER_ID}\",\"username\":\"${TEST_USERNAME}\",\"email\":\"${TEST_EMAIL}\",\"password\":\"${TEST_PASSWORD}\",\"role\":\"${TEST_ROLE}\"}")
HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE")

if [ "$HTTP_CODE" = "201" ] || [ "$HTTP_CODE" = "200" ]; then
  print_success "用户新增成功"
else
  print_failure "用户新增失败，HTTP状态码: $HTTP_CODE"
  print_test_failed "用户新增测试"
  exit 1
fi

print_step 3 "验证用户创建成功"
GET_USER_RESPONSE=$(api_request "GET" "/users/${TEST_USER_ID}" "$TOKEN")
USER_ID=$(echo "$GET_USER_RESPONSE" | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
USER_USERNAME=$(echo "$GET_USER_RESPONSE" | grep -o '"username":"[^"]*"' | cut -d'"' -f4)
USER_EMAIL=$(echo "$GET_USER_RESPONSE" | grep -o '"email":"[^"]*"' | cut -d'"' -f4)
USER_ROLE=$(echo "$GET_USER_RESPONSE" | grep -o '"role":"[^"]*"' | cut -d'"' -f4)

if [ "$USER_ID" = "$TEST_USER_ID" ] && [ "$USER_USERNAME" = "$TEST_USERNAME" ] && [ "$USER_EMAIL" = "$TEST_EMAIL" ] && [ "$USER_ROLE" = "$TEST_ROLE" ]; then
  print_success "用户信息验证成功"
else
  print_failure "用户信息验证失败"
  print_test_failed "用户新增测试"
  exit 1
fi

print_step 4 "使用新用户登录验证"
NEW_USER_LOGIN_RESPONSE=$(curl -s -X POST "${API_BASE_URL}/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"${TEST_USERNAME}\",\"password\":\"${TEST_PASSWORD}\"}")

if check_login_success "$NEW_USER_LOGIN_RESPONSE"; then
  print_success "新用户登录成功"
else
  print_failure "新用户登录失败"
  print_test_failed "用户新增测试"
  exit 1
fi

print_step 5 "清理测试数据"
DELETE_RESPONSE=$(api_request_with_status "DELETE" "/users/${TEST_USER_ID}" "$TOKEN")
HTTP_CODE=$(extract_http_code "$DELETE_RESPONSE")

if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "204" ]; then
  print_success "测试数据清理成功"
else
  print_failure "测试数据清理失败，HTTP状态码: $HTTP_CODE"
fi

print_test_passed "用户新增测试"

exit 0
