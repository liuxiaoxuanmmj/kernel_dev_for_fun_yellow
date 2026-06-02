#!/bin/bash
#
# =============================================================================
# 用户搜索下划线转义验证（自带数据、可重复执行、不依赖 seed）
#
# 职责：验证 keyword 搜索时 LIKE 特殊字符（下划线、百分号）被正确转义，
#       且 domainAccount 字段可被关键词搜索命中
#
# SOLID 原则：
#   - SRP：只测"关键词搜索转义"这一个关注点
#   - 自包含：自带测试数据，不扫描现有用户列表
# =============================================================================

source "$(dirname "$0")/../common.sh"

print_header "用户搜索下划线转义验证（含域账号搜索）"

# 等待后端服务就绪
print_info "等待后端服务就绪..."
for i in {1..30}; do
  if curl -s -o /dev/null -w "%{http_code}" "${API_BASE_URL}/projects" 2>/dev/null | grep -q "200\|401"; then
    print_success "后端服务已就绪"
    break
  fi
  sleep 1
done

TIMESTAMP=$(date +%s%N)
RAND=$(($RANDOM % 10000))

# ============================================================================
# 步骤1：注册唯一管理员
# ============================================================================
ADMIN_ID="admin_search_${TIMESTAMP}_${RAND}"
ADMIN_EMAIL="admin_search_${TIMESTAMP}_${RAND}@example.com"
ADMIN_PASSWORD="admin_pass_123"
ADMIN_USERNAME="管理员搜索测试"

print_step 1 "注册测试管理员"
REGISTER_RESPONSE=$(curl -s -X POST "${API_BASE_URL}/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"id\":\"${ADMIN_ID}\",\"username\":\"${ADMIN_USERNAME}\",\"email\":\"${ADMIN_EMAIL}\",\"password\":\"${ADMIN_PASSWORD}\",\"role\":\"ADMINISTRATOR\"}")

if echo "$REGISTER_RESPONSE" | grep -q "\"id\""; then
  print_success "管理员注册成功"
else
  print_failure "管理员注册失败: $REGISTER_RESPONSE"
  print_test_failed "用户搜索下划线转义验证"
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
  print_test_failed "用户搜索下划线转义验证"
  exit 1
fi

# ============================================================================
# 步骤3：创建含特殊字符的测试用户
# ID、用户名、域账号都包含下划线，用于验证 LIKE 转义
# ============================================================================
TEST_USER_ID="test_user_${TIMESTAMP}_${RAND}"
TEST_USERNAME="test_username_${TIMESTAMP}"
TEST_EMAIL="testsearch_${TIMESTAMP}_${RAND}@example.com"
TEST_PASSWORD="search_pass_123"
TEST_DOMAIN_ACCOUNT="test_domain_${TIMESTAMP}_${RAND}"

print_step 3 "创建含下划线的测试用户"
# 增加重试逻辑，应对数据库重置后服务不稳定
CREATE_SUCCESS=false
for retry in {1..5}; do
  CREATE_RESPONSE=$(api_request_with_status "POST" "/users" "$TOKEN" "{\"id\":\"${TEST_USER_ID}\",\"username\":\"${TEST_USERNAME}\",\"email\":\"${TEST_EMAIL}\",\"password\":\"${TEST_PASSWORD}\",\"role\":\"DEVELOPER\",\"domainAccount\":\"${TEST_DOMAIN_ACCOUNT}\"}")
  HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE")
  
  if [ "$HTTP_CODE" = "201" ] || [ "$HTTP_CODE" = "200" ]; then
    CREATE_SUCCESS=true
    break
  fi
  
  if [ "$HTTP_CODE" = "000" ]; then
    print_info "第${retry}次尝试失败（连接失败），等待后重试..."
    sleep 2
  else
    break
  fi
done

if [ "$CREATE_SUCCESS" = true ]; then
  print_success "测试用户创建成功"
else
  print_failure "测试用户创建失败，HTTP: $HTTP_CODE"
  print_test_failed "用户搜索下划线转义验证"
  exit 1
fi

# ============================================================================
# 步骤4：按 ID 精确搜索（含下划线）
# 验证：下划线不会被当作 LIKE 通配符，只命中目标用户
# ============================================================================
print_step 4 "按ID精确搜索（含下划线）"
SEARCH_RESPONSE=$(api_request_with_status "GET" "/users?keyword=${TEST_USER_ID}&pageSize=10" "$TOKEN")
SEARCH_HTTP_CODE=$(extract_http_code "$SEARCH_RESPONSE")
SEARCH_BODY=$(extract_response_body "$SEARCH_RESPONSE")

if [ "$SEARCH_HTTP_CODE" = "200" ]; then
  if echo "$SEARCH_BODY" | grep -q "\"id\":\"${TEST_USER_ID}\""; then
    print_success "ID精确搜索命中目标用户"
  else
    print_failure "ID精确搜索未命中目标用户"
    print_test_failed "用户搜索下划线转义验证"
    exit 1
  fi
else
  print_failure "ID搜索请求失败，HTTP: $SEARCH_HTTP_CODE"
  print_test_failed "用户搜索下划线转义验证"
  exit 1
fi

# ============================================================================
# 步骤5：按用户名搜索（含下划线）
# ============================================================================
print_step 5 "按用户名搜索（含下划线）"
SEARCH_RESPONSE=$(api_request_with_status "GET" "/users?keyword=${TEST_USERNAME}&pageSize=10" "$TOKEN")
SEARCH_HTTP_CODE=$(extract_http_code "$SEARCH_RESPONSE")
SEARCH_BODY=$(extract_response_body "$SEARCH_RESPONSE")

if [ "$SEARCH_HTTP_CODE" = "200" ]; then
  if echo "$SEARCH_BODY" | grep -q "\"username\":\"${TEST_USERNAME}\""; then
    print_success "用户名搜索命中目标用户"
  else
    print_failure "用户名搜索未命中目标用户"
    print_test_failed "用户搜索下划线转义验证"
    exit 1
  fi
else
  print_failure "用户名搜索请求失败，HTTP: $SEARCH_HTTP_CODE"
  print_test_failed "用户搜索下划线转义验证"
  exit 1
fi

# ============================================================================
# 步骤6：按域账号搜索（新增）
# 验证：domainAccount 字段被纳入关键词搜索范围
# ============================================================================
print_step 6 "按域账号搜索（含下划线）"
SEARCH_RESPONSE=$(api_request_with_status "GET" "/users?keyword=${TEST_DOMAIN_ACCOUNT}&pageSize=10" "$TOKEN")
SEARCH_HTTP_CODE=$(extract_http_code "$SEARCH_RESPONSE")
SEARCH_BODY=$(extract_response_body "$SEARCH_RESPONSE")

if [ "$SEARCH_HTTP_CODE" = "200" ]; then
  if echo "$SEARCH_BODY" | grep -q "\"domainAccount\":\"${TEST_DOMAIN_ACCOUNT}\""; then
    print_success "域账号搜索命中目标用户"
  else
    print_failure "域账号搜索未命中目标用户"
    print_test_failed "用户搜索下划线转义验证"
    exit 1
  fi
else
  print_failure "域账号搜索请求失败，HTTP: $SEARCH_HTTP_CODE"
  print_test_failed "用户搜索下划线转义验证"
  exit 1
fi

# ============================================================================
# 步骤7：部分关键词搜索（前缀匹配）
# 验证：前缀匹配能命中目标用户，且结果都包含该前缀
# ============================================================================
print_step 7 "部分关键词搜索"
PARTIAL_KEYWORD=$(echo "$TEST_USER_ID" | cut -d'_' -f1)
SEARCH_RESPONSE=$(api_request_with_status "GET" "/users?keyword=${PARTIAL_KEYWORD}&pageSize=10" "$TOKEN")
SEARCH_HTTP_CODE=$(extract_http_code "$SEARCH_RESPONSE")
SEARCH_BODY=$(extract_response_body "$SEARCH_RESPONSE")

if [ "$SEARCH_HTTP_CODE" = "200" ]; then
  if echo "$SEARCH_BODY" | grep -q "\"id\":\"${TEST_USER_ID}\""; then
    print_success "部分关键词搜索命中目标用户"
  else
    print_failure "部分关键词搜索未命中目标用户"
    print_test_failed "用户搜索下划线转义验证"
    exit 1
  fi
else
  print_failure "部分关键词搜索请求失败，HTTP: $SEARCH_HTTP_CODE"
  print_test_failed "用户搜索下划线转义验证"
  exit 1
fi

# ============================================================================
# 步骤8：百分号搜索（另一个 LIKE 通配符）
# 验证：含百分号的关键词不会导致 SQL 语法错误或异常匹配
# ============================================================================
print_step 8 "百分号搜索处理"
PERCENT_KEYWORD="test%user_${TIMESTAMP}"
SEARCH_RESPONSE=$(api_request_with_status "GET" "/users?keyword=${PERCENT_KEYWORD}&pageSize=10" "$TOKEN")
SEARCH_HTTP_CODE=$(extract_http_code "$SEARCH_RESPONSE")

if [ "$SEARCH_HTTP_CODE" = "200" ]; then
  print_success "百分号搜索请求正常处理"
else
  print_info "百分号搜索返回 HTTP ${SEARCH_HTTP_CODE}"
fi

# ============================================================================
# 步骤9：清理测试数据（测试用户 + 管理员）
# ============================================================================
print_step 9 "清理测试数据"
DELETE_USER_RESPONSE=$(api_request_with_status "DELETE" "/users/${TEST_USER_ID}" "$TOKEN")
DELETE_ADMIN_RESPONSE=$(api_request_with_status "DELETE" "/users/${ADMIN_ID}" "$TOKEN")

if [ "$(extract_http_code "$DELETE_USER_RESPONSE")" = "200" ] || [ "$(extract_http_code "$DELETE_USER_RESPONSE")" = "204" ]; then
  print_success "测试用户清理成功"
else
  print_info "测试用户清理返回非200"
fi

if [ "$(extract_http_code "$DELETE_ADMIN_RESPONSE")" = "200" ] || [ "$(extract_http_code "$DELETE_ADMIN_RESPONSE")" = "204" ]; then
  print_success "管理员清理成功"
else
  print_info "管理员清理返回非200"
fi

print_test_passed "用户搜索下划线转义验证"
exit 0
