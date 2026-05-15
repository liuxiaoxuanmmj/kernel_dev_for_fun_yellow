#!/bin/bash
#
# =============================================================================
# 用户新增功能测试（自带数据、可重复执行、不依赖 seed）
#
# 职责：验证 POST /users 创建用户时 domainAccount 能正确保存到数据库
#
# SOLID 原则：
#   - SRP：只测"用户创建"这一件事
#   - 自包含：自带管理员，不依赖外部 seed 数据
# =============================================================================

source "$(dirname "$0")/../common.sh"

print_header "用户新增功能测试（含域账号）"

API_BASE_URL="http://localhost:3000/api"
TIMESTAMP=$(date +%s%N)
RAND=$(($RANDOM % 10000))

# ============================================================================
# 步骤1：注册唯一管理员（自带数据，不依赖 seed）
# ============================================================================
ADMIN_ID="admin_create_${TIMESTAMP}_${RAND}"
ADMIN_EMAIL="admin_create_${TIMESTAMP}_${RAND}@example.com"
ADMIN_PASSWORD="admin_pass_123"
ADMIN_USERNAME="管理员创建测试"

print_step 1 "注册测试管理员"
REGISTER_RESPONSE=$(curl -s -X POST "${API_BASE_URL}/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"id\":\"${ADMIN_ID}\",\"username\":\"${ADMIN_USERNAME}\",\"email\":\"${ADMIN_EMAIL}\",\"password\":\"${ADMIN_PASSWORD}\",\"role\":\"ADMINISTRATOR\"}")

if echo "$REGISTER_RESPONSE" | grep -q "\"id\""; then
  print_success "管理员注册成功"
else
  print_failure "管理员注册失败: $REGISTER_RESPONSE"
  print_test_failed "用户新增测试"
  exit 1
fi

# ============================================================================
# 步骤2：管理员登录获取 Token
# ============================================================================
print_step 2 "管理员登录"
LOGIN_RESPONSE=$(curl -s -X POST "${API_BASE_URL}/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"${ADMIN_EMAIL}\",\"password\":\"${ADMIN_PASSWORD}\"}")

TOKEN=$(extract_token "$LOGIN_RESPONSE")

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "管理员登录成功"
else
  print_failure "管理员登录失败"
  print_test_failed "用户新增测试"
  exit 1
fi

# ============================================================================
# 步骤3：创建测试用户（带 domainAccount）
# ============================================================================
TEST_USER_ID="test_create_${TIMESTAMP}_${RAND}"
TEST_USERNAME="testcreateuser_${TIMESTAMP}"
TEST_EMAIL="testcreate_${TIMESTAMP}_${RAND}@example.com"
TEST_PASSWORD="create_password_123"
TEST_ROLE="TESTER"
TEST_DOMAIN_ACCOUNT="domain_${TIMESTAMP}_${RAND}"

print_step 3 "新增用户（带域账号）"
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
# 步骤4：验证用户创建成功（包含 domainAccount）
# ============================================================================
print_step 4 "验证用户信息（含域账号）"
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
# 步骤5：使用新用户登录验证
# ============================================================================
print_step 5 "新用户登录验证"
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
# 步骤6：清理测试数据（测试用户 + 管理员）
# ============================================================================
print_step 6 "清理测试数据"
DELETE_USER_RESPONSE=$(api_request_with_status "DELETE" "/users/${TEST_USER_ID}" "$TOKEN")
DELETE_ADMIN_RESPONSE=$(api_request_with_status "DELETE" "/users/${ADMIN_ID}" "$TOKEN")

if [ "$(extract_http_code "$DELETE_USER_RESPONSE")" = "200" ] || [ "$(extract_http_code "$DELETE_USER_RESPONSE")" = "204" ]; then
  print_success "测试用户清理成功"
else
  print_info "测试用户清理返回非200，可能已被删除或存在关联数据"
fi

if [ "$(extract_http_code "$DELETE_ADMIN_RESPONSE")" = "200" ] || [ "$(extract_http_code "$DELETE_ADMIN_RESPONSE")" = "204" ]; then
  print_success "管理员清理成功"
else
  print_info "管理员清理返回非200，可能已被删除或存在关联数据"
fi

print_test_passed "用户新增测试"
exit 0
