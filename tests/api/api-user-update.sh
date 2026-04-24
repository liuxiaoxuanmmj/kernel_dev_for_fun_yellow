#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "用户更新功能测试"

print_test_info

API_BASE_URL="http://localhost:3000/api"
# 使用时间戳+随机数确保唯一性，避免多次执行冲突
TIMESTAMP=$(date +%s)
TEST_USER_ID="test_${TIMESTAMP}"
TEST_USERNAME="test_${TIMESTAMP}"
TEST_EMAIL="testupdate_${TIMESTAMP}@example.com"
TEST_PASSWORD="original_password"
NEW_PASSWORD="new_password_123"
NEW_ROLE="TESTER"

# 后端 auth/login 接口只支持 email 或 id（工号）登录，不支持 username
# 详见 backend/src/auth/auth.service.ts validateUser 方法：
#   - 包含@ → 按 email 查询
#   - 否则 → 按 id 查询
# 因此登录请求必须使用 email 而非 username

print_step 1 "登录并获取Token"
# 使用 email 登录（后端不支持 username 登录）
LOGIN_RESPONSE=$(curl -s -X POST "${API_BASE_URL}/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"${TEST_EMAIL}\",\"password\":\"${TEST_PASSWORD}\"}")

TOKEN=$(extract_token "$LOGIN_RESPONSE")

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "登录成功"
else
  print_failure "登录失败，请先创建测试用户"
  print_step 1.1 "创建测试用户"
  CREATE_RESPONSE=$(curl -s -X POST "${API_BASE_URL}/auth/register" \
    -H "Content-Type: application/json" \
    -d "{\"id\":\"${TEST_USER_ID}\",\"username\":\"${TEST_USERNAME}\",\"email\":\"${TEST_EMAIL}\",\"password\":\"${TEST_PASSWORD}\",\"role\":\"ADMINISTRATOR\"}")
  
  if echo "$CREATE_RESPONSE" | grep -q "\"id\""; then
    print_success "测试用户创建成功"
    print_step 1.2 "重新登录获取Token"
    # 使用 email 登录（后端不支持 username 登录）
    LOGIN_RESPONSE=$(curl -s -X POST "${API_BASE_URL}/auth/login" \
      -H "Content-Type: application/json" \
      -d "{\"username\":\"${TEST_EMAIL}\",\"password\":\"${TEST_PASSWORD}\"}")
    TOKEN=$(extract_token "$LOGIN_RESPONSE")
    
    if check_login_success "$LOGIN_RESPONSE"; then
      print_success "登录成功"
    else
      print_failure "登录失败"
      print_test_failed "用户更新测试"
      exit 1
    fi
  else
    print_failure "测试用户创建失败"
    print_test_failed "用户更新测试"
    exit 1
  fi
fi

print_step 2 "修改用户密码"
UPDATE_PASSWORD_RESPONSE=$(api_request_with_status "PATCH" "/users/${TEST_USER_ID}" "$TOKEN" "{\"password\":\"${NEW_PASSWORD}\"}")
HTTP_CODE=$(extract_http_code "$UPDATE_PASSWORD_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "密码修改成功"
else
  print_failure "密码修改失败，HTTP状态码: $HTTP_CODE"
  print_test_failed "用户更新测试"
  exit 1
fi

print_step 3 "使用新密码登录验证"
# 使用 email 登录验证新密码（后端不支持 username 登录）
NEW_LOGIN_RESPONSE=$(curl -s -X POST "${API_BASE_URL}/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"${TEST_EMAIL}\",\"password\":\"${NEW_PASSWORD}\"}")

if check_login_success "$NEW_LOGIN_RESPONSE"; then
  print_success "新密码登录成功"
else
  print_failure "新密码登录失败"
  print_test_failed "用户更新测试"
  exit 1
fi

print_step 4 "修改用户角色"
UPDATE_ROLE_RESPONSE=$(api_request_with_status "PATCH" "/users/${TEST_USER_ID}" "$TOKEN" "{\"role\":\"${NEW_ROLE}\"}")
HTTP_CODE=$(extract_http_code "$UPDATE_ROLE_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "角色修改成功"
else
  print_failure "角色修改失败，HTTP状态码: $HTTP_CODE"
  print_test_failed "用户更新测试"
  exit 1
fi

print_step 5 "验证角色修改成功"
GET_USER_RESPONSE=$(api_request "GET" "/users/${TEST_USER_ID}" "$TOKEN")
USER_ROLE=$(echo "$GET_USER_RESPONSE" | grep -o '"role":"[^"]*"' | cut -d'"' -f4)

if [ "$USER_ROLE" = "$NEW_ROLE" ]; then
  print_success "角色验证成功，当前角色: $USER_ROLE"
else
  print_failure "角色验证失败，期望: $NEW_ROLE，实际: $USER_ROLE"
  print_test_failed "用户更新测试"
  exit 1
fi

# 清理测试数据：删除测试用户，确保多次执行不残留
print_step 6 "清理测试数据"
DELETE_RESPONSE=$(api_request_with_status "DELETE" "/users/${TEST_USER_ID}" "$TOKEN")
HTTP_CODE=$(extract_http_code "$DELETE_RESPONSE")

if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "204" ]; then
  print_success "测试数据清理成功"
else
  print_failure "测试数据清理失败，HTTP状态码: $HTTP_CODE"
fi

print_test_passed "用户更新测试"

exit 0
