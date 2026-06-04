#!/bin/bash
#
# =============================================================================
# 用户新增功能测试（自带数据、可重复执行、不依赖 seed）
#
# 职责：验证 POST /users 创建用户时 domainAccount 能正确保存到数据库
#
# SOLID 原则：
#   - SRP：只测"用户创建"这一件事
#   - 自包含：使用公共函数库管理测试数据，不依赖外部 seed 数据
# =============================================================================

source "$(dirname "$0")/../common.sh"

print_header "用户新增功能测试（含域账号）"

print_step 1 "管理员登录"
TOKEN=$(ensure_user_and_login "testuser@example.com" "test123456" "testuser" "ADMINISTRATOR")

if [ -z "$TOKEN" ]; then
  print_failure "登录失败，无法获取token"
  print_test_failed "用户新增测试"
  exit 1
fi

print_success "管理员登录成功"

# 生成唯一标识符用于测试
TEST_ID=$(generate_unique_id)
TEST_USER_ID="test_create_${TEST_ID}"
TEST_USERNAME="testcreateuser_${TEST_ID}"
TEST_EMAIL="testcreate_${TEST_ID}@test.com"
TEST_PASSWORD="create_password_123"
TEST_ROLE="TESTER"
TEST_DOMAIN_ACCOUNT="domain_${TEST_ID}"

# ============================================================================
# 步骤1：创建测试用户（带 domainAccount）
# ============================================================================
print_step 1 "新增用户（带域账号）"
CREATE_RESPONSE=$(api_request_with_status "POST" "/users" "$TOKEN" "{\"id\":\"${TEST_USER_ID}\",\"username\":\"${TEST_USERNAME}\",\"email\":\"${TEST_EMAIL}\",\"password\":\"${TEST_PASSWORD}\",\"role\":\"${TEST_ROLE}\",\"domainAccount\":\"${TEST_DOMAIN_ACCOUNT}\"}")
HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE")

if [ "$HTTP_CODE" = "201" ] || [ "$HTTP_CODE" = "200" ]; then
  print_success "用户新增成功"
else
  print_failure "用户新增失败，HTTP状态码: $HTTP_CODE"
  print_test_failed "用户新增测试"
  exit 1
fi

# ============================================================================
# 步骤2：验证用户创建成功（包含 domainAccount）
# ============================================================================
print_step 2 "验证用户信息（含域账号）"
GET_USER_RESPONSE=$(api_request "GET" "/users/${TEST_USER_ID}" "$TOKEN")
USER_ID=$(echo "$GET_USER_RESPONSE" | grep -o '"id":"[^"]*"' | head -n1 | cut -d'"' -f4)
USER_USERNAME=$(echo "$GET_USER_RESPONSE" | grep -o '"username":"[^"]*"' | head -n1 | cut -d'"' -f4)
USER_EMAIL=$(echo "$GET_USER_RESPONSE" | grep -o '"email":"[^"]*"' | head -n1 | cut -d'"' -f4)
USER_ROLE=$(echo "$GET_USER_RESPONSE" | grep -o '"role":"[^"]*"' | head -n1 | cut -d'"' -f4)
USER_DOMAIN_ACCOUNT=$(echo "$GET_USER_RESPONSE" | grep -o '"domainAccount":"[^"]*"' | head -n1 | cut -d'"' -f4)

if [ "$USER_ID" = "$TEST_USER_ID" ] && [ "$USER_USERNAME" = "$TEST_USERNAME" ] && [ "$USER_EMAIL" = "$TEST_EMAIL" ] && [ "$USER_ROLE" = "$TEST_ROLE" ]; then
  print_success "用户信息验证成功"
else
  print_failure "用户信息验证失败"
  print_test_failed "用户新增测试"
  exit 1
fi

if [ "$USER_DOMAIN_ACCOUNT" = "$TEST_DOMAIN_ACCOUNT" ]; then
  print_success "域账号验证成功: ${USER_DOMAIN_ACCOUNT}"
else
  print_failure "域账号验证失败，期望: ${TEST_DOMAIN_ACCOUNT}, 实际: ${USER_DOMAIN_ACCOUNT}"
  print_test_failed "用户新增测试"
  exit 1
fi

# ============================================================================
# 步骤3：使用新用户登录验证
# ============================================================================
print_step 3 "新用户登录验证"
NEW_USER_LOGIN_RESPONSE=$(curl -s -X POST "${API_BASE_URL}/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"${TEST_EMAIL}\",\"password\":\"${TEST_PASSWORD}\"}")

if check_login_success "$NEW_USER_LOGIN_RESPONSE"; then
  print_success "新用户登录成功"
else
  print_failure "新用户登录失败"
  print_test_failed "用户新增测试"
  exit 1
fi

# ============================================================================
# 步骤4：清理测试数据
# ============================================================================
print_step 4 "清理测试数据"
DELETE_USER_RESPONSE=$(api_request_with_status "DELETE" "/users/${TEST_USER_ID}" "$TOKEN")

if [ "$(extract_http_code "$DELETE_USER_RESPONSE")" = "200" ] || [ "$(extract_http_code "$DELETE_USER_RESPONSE")" = "204" ]; then
  print_success "测试用户清理成功"
else
  print_info "测试用户清理返回非200，可能已被删除或存在关联数据"
fi

print_test_passed "用户新增测试"
exit 0
