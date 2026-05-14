#!/bin/bash
#
# =============================================================================
# 用户更新功能测试（自带数据、可重复执行、不依赖 seed）
#
# 职责：验证 PATCH /users 各种更新场景：
#   - 不传密码字段
#   - 传空密码
#   - 传有效新密码
#   - 修改角色
#   - 修改域账号（domainAccount）
#   - 清空域账号
#
# SOLID 原则：
#   - SRP：聚焦"用户更新"各场景
#   - 自包含：自带管理员和测试用户
# =============================================================================

source "$(dirname "$0")/../common.sh"

print_header "用户更新功能测试（含域账号）"

API_BASE_URL="http://localhost:3000/api"
TIMESTAMP=$(date +%s%N)
RAND=$(($RANDOM % 10000))

# ============================================================================
# 步骤1：注册唯一管理员
# ============================================================================
ADMIN_ID="admin_update_${TIMESTAMP}_${RAND}"
ADMIN_EMAIL="admin_update_${TIMESTAMP}_${RAND}@example.com"
ADMIN_PASSWORD="admin_pass_123"
ADMIN_USERNAME="管理员更新测试"

print_step 1 "注册测试管理员"
REGISTER_RESPONSE=$(curl -s -X POST "${API_BASE_URL}/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"id\":\"${ADMIN_ID}\",\"username\":\"${ADMIN_USERNAME}\",\"email\":\"${ADMIN_EMAIL}\",\"password\":\"${ADMIN_PASSWORD}\",\"role\":\"ADMINISTRATOR\"}")

if echo "$REGISTER_RESPONSE" | grep -q "\"id\""; then
  print_success "管理员注册成功"
else
  print_failure "管理员注册失败: $REGISTER_RESPONSE"
  print_test_failed "用户更新测试"
  exit 1
fi

# ============================================================================
# 步骤2：管理员登录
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
  print_test_failed "用户更新测试"
  exit 1
fi

# ============================================================================
# 步骤3：创建测试用户（带初始 domainAccount）
# ============================================================================
TEST_USER_ID="test_update_${TIMESTAMP}_${RAND}"
TEST_USERNAME="testupdateuser_${TIMESTAMP}"
TEST_EMAIL="testupdate_${TIMESTAMP}_${RAND}@example.com"
TEST_PASSWORD="original_password"
TEST_ROLE="DEVELOPER"
TEST_DOMAIN_ACCOUNT="domain_original_${TIMESTAMP}_${RAND}"

print_step 3 "创建测试用户"
CREATE_RESPONSE=$(api_request_with_status "POST" "/users" "$TOKEN" "{\"id\":\"${TEST_USER_ID}\",\"username\":\"${TEST_USERNAME}\",\"email\":\"${TEST_EMAIL}\",\"password\":\"${TEST_PASSWORD}\",\"role\":\"${TEST_ROLE}\",\"domainAccount\":\"${TEST_DOMAIN_ACCOUNT}\"}")
HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE")

if [ "$HTTP_CODE" = "201" ] || [ "$HTTP_CODE" = "200" ]; then
  print_success "测试用户创建成功"
else
  print_failure "测试用户创建失败，HTTP: $HTTP_CODE"
  print_test_failed "用户更新测试"
  exit 1
fi

# ============================================================================
# 步骤4：编辑用户（不传 password 字段）——模拟前端留空不修改密码
# ============================================================================
print_step 4 "编辑用户（不传密码字段）"
UPDATE_RESPONSE=$(api_request_with_status "PATCH" "/users/${TEST_USER_ID}" "$TOKEN" "{\"username\":\"${TEST_USERNAME}_updated1\"}")
HTTP_CODE=$(extract_http_code "$UPDATE_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "编辑成功（不传密码）"
else
  print_failure "编辑失败（不传密码），HTTP: $HTTP_CODE"
  print_test_failed "用户更新测试"
  exit 1
fi

# ============================================================================
# 步骤5：编辑用户（传空密码）——模拟前端清空密码框
# ============================================================================
print_step 5 "编辑用户（传空密码）"
UPDATE_RESPONSE=$(api_request_with_status "PATCH" "/users/${TEST_USER_ID}" "$TOKEN" "{\"username\":\"${TEST_USERNAME}_updated2\",\"password\":\"\"}")
HTTP_CODE=$(extract_http_code "$UPDATE_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "编辑成功（空密码）"
else
  print_failure "编辑失败（空密码），HTTP: $HTTP_CODE"
  print_test_failed "用户更新测试"
  exit 1
fi

# ============================================================================
# 步骤6：编辑用户（传有效新密码）
# ============================================================================
NEW_PASSWORD="new_password_123"
print_step 6 "编辑用户（传有效新密码）"
UPDATE_RESPONSE=$(api_request_with_status "PATCH" "/users/${TEST_USER_ID}" "$TOKEN" "{\"password\":\"${NEW_PASSWORD}\"}")
HTTP_CODE=$(extract_http_code "$UPDATE_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "密码修改成功"
else
  print_failure "密码修改失败，HTTP: $HTTP_CODE"
  print_test_failed "用户更新测试"
  exit 1
fi

# ============================================================================
# 步骤7：使用新密码登录验证
# ============================================================================
print_step 7 "使用新密码登录验证"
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

# ============================================================================
# 步骤8：修改用户角色
# ============================================================================
NEW_ROLE="TESTER"
print_step 8 "修改用户角色"
UPDATE_ROLE_RESPONSE=$(api_request_with_status "PATCH" "/users/${TEST_USER_ID}" "$TOKEN" "{\"role\":\"${NEW_ROLE}\"}")
HTTP_CODE=$(extract_http_code "$UPDATE_ROLE_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "角色修改成功"
else
  print_failure "角色修改失败，HTTP: $HTTP_CODE"
  print_test_failed "用户更新测试"
  exit 1
fi

# ============================================================================
# 步骤9：验证角色修改
# ============================================================================
print_step 9 "验证角色修改"
GET_USER_RESPONSE=$(api_request "GET" "/users/${TEST_USER_ID}" "$TOKEN")
USER_ROLE=$(echo "$GET_USER_RESPONSE" | grep -o '"role":"[^"]*"' | head -n1 | cut -d'"' -f4)

if [ "$USER_ROLE" = "$NEW_ROLE" ]; then
  print_success "角色验证成功: ${USER_ROLE}"
else
  print_failure "角色验证失败，期望: ${NEW_ROLE}, 实际: ${USER_ROLE}"
  print_test_failed "用户更新测试"
  exit 1
fi

# ============================================================================
# 步骤10：修改用户域账号
# ============================================================================
NEW_DOMAIN_ACCOUNT="domain_updated_${TIMESTAMP}_${RAND}"
print_step 10 "修改用户域账号"
UPDATE_DA_RESPONSE=$(api_request_with_status "PATCH" "/users/${TEST_USER_ID}" "$TOKEN" "{\"domainAccount\":\"${NEW_DOMAIN_ACCOUNT}\"}")
HTTP_CODE=$(extract_http_code "$UPDATE_DA_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "域账号修改成功"
else
  print_failure "域账号修改失败，HTTP: $HTTP_CODE"
  print_test_failed "用户更新测试"
  exit 1
fi

# ============================================================================
# 步骤11：验证域账号修改
# ============================================================================
print_step 11 "验证域账号修改"
GET_USER_RESPONSE=$(api_request "GET" "/users/${TEST_USER_ID}" "$TOKEN")
USER_DOMAIN_ACCOUNT=$(echo "$GET_USER_RESPONSE" | grep -o '"domainAccount":"[^"]*"' | head -n1 | cut -d'"' -f4)

if [ "$USER_DOMAIN_ACCOUNT" = "$NEW_DOMAIN_ACCOUNT" ]; then
  print_success "域账号验证成功: ${USER_DOMAIN_ACCOUNT}"
else
  print_failure "域账号验证失败，期望: ${NEW_DOMAIN_ACCOUNT}, 实际: ${USER_DOMAIN_ACCOUNT}"
  print_test_failed "用户更新测试"
  exit 1
fi

# ============================================================================
# 步骤12：清空域账号
# ============================================================================
print_step 12 "清空域账号"
UPDATE_CLEAR_DA_RESPONSE=$(api_request_with_status "PATCH" "/users/${TEST_USER_ID}" "$TOKEN" "{\"domainAccount\":\"\"}")
HTTP_CODE=$(extract_http_code "$UPDATE_CLEAR_DA_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "清空域账号成功"
else
  print_failure "清空域账号失败，HTTP: $HTTP_CODE"
  print_test_failed "用户更新测试"
  exit 1
fi

# ============================================================================
# 步骤13：验证域账号已清空
# ============================================================================
print_step 13 "验证域账号已清空"
GET_USER_RESPONSE=$(api_request "GET" "/users/${TEST_USER_ID}" "$TOKEN")
if echo "$GET_USER_RESPONSE" | grep -q '"domainAccount":null'; then
  print_success "域账号已清空（null）"
else
  USER_DOMAIN_ACCOUNT=$(echo "$GET_USER_RESPONSE" | grep -o '"domainAccount":"[^"]*"' | head -n1 | cut -d'"' -f4)
  if [ -z "$USER_DOMAIN_ACCOUNT" ]; then
    print_success "域账号已清空"
  else
    print_failure "域账号未清空，实际: ${USER_DOMAIN_ACCOUNT}"
    print_test_failed "用户更新测试"
    exit 1
  fi
fi

# ============================================================================
# 步骤14：清理测试数据（测试用户 + 管理员）
# ============================================================================
print_step 14 "清理测试数据"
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

print_test_passed "用户更新测试"
exit 0
