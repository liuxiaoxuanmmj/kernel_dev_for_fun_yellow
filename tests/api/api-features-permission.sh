#!/bin/bash
# ===========================================
# 功能权限管理接口测试
# ===========================================
# 测试范围:
# 1. 管理员查询功能点列表
# 2. 管理员获取功能点统计
# 3. 管理员设置功能点模块
# 4. 管理员查询用户授权列表
# 5. 管理员给用户授权/撤销
# 6. 管理员批量更新用户权限
# 7. 普通用户查询自己的权限
# 8. 非管理员访问管理接口被拦截
# 9. 并发安全: 使用唯一用户隔离
# 10. 幂等设计: 多次重复运行均可成功

source "$(dirname "$0")/../common.sh"

TEST_NAME="api-features-permission"
TEST_PREFIX="FP_$(date +%s%N | cut -b1-12)_$$"

print_header "测试用例: 功能权限管理接口测试"
print_info "测试前缀: $TEST_PREFIX (确保并发隔离)"

# ---------- 1. 管理员登录 ----------
print_step 1 "管理员登录获取Token..."
ADMIN_TOKEN=$(ensure_user_and_login "testuser@example.com" "test123456" "testuser" "ADMINISTRATOR")
if [ -z "$ADMIN_TOKEN" ]; then
  print_failure "步骤1失败: 管理员登录失败！"
  print_test_failed "功能权限管理接口测试"
  exit 1
fi
print_success "步骤1通过: 管理员登录成功！"

# ---------- 2. 创建普通测试用户 ----------
print_step 2 "创建普通测试用户..."
DEV_EMAIL="${TEST_PREFIX}_dev@test.com"
DEV_USERNAME="${TEST_PREFIX}_dev"
DEV_PASSWORD="test123456"

DEV_LOGIN_RESP=$(curl -s --connect-timeout 5 --max-time 10 -X POST "$API_BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"$DEV_EMAIL\",\"password\":\"$DEV_PASSWORD\"}")

if echo "$DEV_LOGIN_RESP" | grep -q "access_token"; then
  DEV_TOKEN=$(echo "$DEV_LOGIN_RESP" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
  print_success "步骤2通过: 普通用户已存在，直接登录成功！"
else
  CREATE_USER_RESP=$(api_request_with_status "POST" "/users" "$ADMIN_TOKEN" \
    "{\"username\":\"$DEV_USERNAME\",\"email\":\"$DEV_EMAIL\",\"password\":\"$DEV_PASSWORD\",\"role\":\"DEVELOPER\",\"id\":\"${TEST_PREFIX}_dev_id\"}")
  CREATE_USER_HTTP=$(extract_http_code "$CREATE_USER_RESP")
  if [ "$CREATE_USER_HTTP" = "200" ] || [ "$CREATE_USER_HTTP" = "201" ]; then
    print_success "步骤2通过: 普通用户创建成功！"
  else
    print_info "用户创建返回 HTTP $CREATE_USER_HTTP"
  fi

  DEV_LOGIN_RESP=$(curl -s --connect-timeout 5 --max-time 10 -X POST "$API_BASE_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d "{\"username\":\"$DEV_EMAIL\",\"password\":\"$DEV_PASSWORD\"}")
  DEV_TOKEN=$(echo "$DEV_LOGIN_RESP" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
fi

if [ -z "$DEV_TOKEN" ]; then
  print_failure "步骤2失败: 普通用户登录失败！"
  print_test_failed "功能权限管理接口测试"
  exit 1
fi

# ---------- 清理函数 ----------
CLEANUP_USER_ID="${DEV_USER_ID:-${TEST_PREFIX}_dev_id}"
cleanup() {
  print_info "执行测试数据清理..."
  if [ -n "$CLEANUP_USER_ID" ] && [ -n "$ADMIN_TOKEN" ]; then
    # 删除测试用户（级联删除 UserFeature 记录）
    curl -s --connect-timeout 3 --max-time 5 -X DELETE "$API_BASE_URL/users/$CLEANUP_USER_ID" \
      -H "Authorization: Bearer $ADMIN_TOKEN" > /dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

PASS_COUNT=0
FAIL_COUNT=0

# ---------- 3. 管理员查询功能点列表 ----------
print_step 3 "管理员查询功能点列表..."
LIST_RESP=$(api_request_with_status "GET" "/features?page=1&pageSize=10" "$ADMIN_TOKEN")
LIST_HTTP=$(extract_http_code "$LIST_RESP")
LIST_BODY=$(extract_response_body "$LIST_RESP")

if [ "$LIST_HTTP" = "200" ]; then
  if echo "$LIST_BODY" | grep -q '"data"'; then
    print_success "步骤3通过: 管理员查询功能点列表成功！"
    PASS_COUNT=$((PASS_COUNT + 1))
  else
    print_failure "步骤3失败: 响应缺少 data 字段！"
    FAIL_COUNT=$((FAIL_COUNT + 1))
  fi
else
  print_failure "步骤3失败: 查询功能点列表返回 HTTP $LIST_HTTP！"
  FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# ---------- 4. 管理员获取功能点统计 ----------
print_step 4 "管理员获取功能点统计..."
STAT_RESP=$(api_request_with_status "GET" "/features/statistics" "$ADMIN_TOKEN")
STAT_HTTP=$(extract_http_code "$STAT_RESP")
STAT_BODY=$(extract_response_body "$STAT_RESP")

if [ "$STAT_HTTP" = "200" ]; then
  if echo "$STAT_BODY" | grep -q '"total"' && echo "$STAT_BODY" | grep -q '"unassigned"'; then
    print_success "步骤4通过: 获取功能点统计成功！"
    PASS_COUNT=$((PASS_COUNT + 1))
  else
    print_failure "步骤4失败: 响应缺少 total/unassigned 字段！"
    FAIL_COUNT=$((FAIL_COUNT + 1))
  fi
else
  print_failure "步骤4失败: 获取统计返回 HTTP $STAT_HTTP！"
  FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# ---------- 5. 管理员按条件筛选功能点 ----------
print_step 5 "管理员按 featureKey 筛选功能点..."
FILTER_RESP=$(api_request_with_status "GET" "/features?featureKey=build&page=1&pageSize=5" "$ADMIN_TOKEN")
FILTER_HTTP=$(extract_http_code "$FILTER_RESP")

if [ "$FILTER_HTTP" = "200" ]; then
  print_success "步骤5通过: 按 featureKey 筛选成功！"
  PASS_COUNT=$((PASS_COUNT + 1))
else
  print_failure "步骤5失败: 筛选返回 HTTP $FILTER_HTTP！"
  FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# ---------- 6. 非管理员访问管理接口被拦截 ----------
print_step 6 "非管理员访问功能点列表被拦截..."
DEV_LIST_RESP=$(api_request_with_status "GET" "/features" "$DEV_TOKEN")
DEV_LIST_HTTP=$(extract_http_code "$DEV_LIST_RESP")

if [ "$DEV_LIST_HTTP" = "403" ]; then
  print_success "步骤6通过: 非管理员访问功能点列表被403拦截！"
  PASS_COUNT=$((PASS_COUNT + 1))
else
  print_failure "步骤6失败: 非管理员未被403拦截(HTTP $DEV_LIST_HTTP)！"
  FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# ---------- 7. 管理员给用户授权单个功能 ----------
print_step 7 "管理员给用户授权 build:create..."
GRANT_RESP=$(api_request_with_status "POST" "/user-features/$DEV_EMAIL/grant" "$ADMIN_TOKEN" \
  '{"featureKey":"build:create"}')
GRANT_HTTP=$(extract_http_code "$GRANT_RESP")

if [ "$GRANT_HTTP" = "200" ] || [ "$GRANT_HTTP" = "201" ]; then
  print_success "步骤7通过: 授权 build:create 成功！"
  PASS_COUNT=$((PASS_COUNT + 1))
else
  print_failure "步骤7失败: 授权返回 HTTP $GRANT_HTTP！"
  FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# ---------- 8. 普通用户查询自己的权限 ----------
print_step 8 "普通用户查询自己的功能权限..."
ME_RESP=$(api_request_with_status "GET" "/user-features/me" "$DEV_TOKEN")
ME_HTTP=$(extract_http_code "$ME_RESP")
ME_BODY=$(extract_response_body "$ME_RESP")

if [ "$ME_HTTP" = "200" ]; then
  if echo "$ME_BODY" | grep -q '"data"'; then
    if echo "$ME_BODY" | grep -q '"build:create"'; then
      print_success "步骤8通过: 普通用户查询到已授权的 build:create！"
      PASS_COUNT=$((PASS_COUNT + 1))
    else
      print_failure "步骤8失败: 普通用户未查询到 build:create！"
      FAIL_COUNT=$((FAIL_COUNT + 1))
    fi
  else
    print_failure "步骤8失败: 响应缺少 data 字段！"
    FAIL_COUNT=$((FAIL_COUNT + 1))
  fi
else
  print_failure "步骤8失败: 查询权限返回 HTTP $ME_HTTP！"
  FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# ---------- 9. 管理员批量更新用户权限 ----------
print_step 9 "管理员批量更新用户权限（授权build:retry + 撤销build:create）..."
BATCH_RESP=$(api_request_with_status "PUT" "/user-features/$DEV_EMAIL" "$ADMIN_TOKEN" \
  '{"permissions":[{"featureKey":"build:retry","isActive":true},{"featureKey":"build:create","isActive":false}]}')
BATCH_HTTP=$(extract_http_code "$BATCH_RESP")

if [ "$BATCH_HTTP" = "200" ]; then
  print_success "步骤9通过: 批量更新权限成功！"
  PASS_COUNT=$((PASS_COUNT + 1))
else
  print_failure "步骤9失败: 批量更新返回 HTTP $BATCH_HTTP！"
  FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# ---------- 10. 验证批量更新结果 ----------
print_step 10 "验证批量更新结果..."
ME_RESP2=$(api_request_with_status "GET" "/user-features/me" "$DEV_TOKEN")
ME_BODY2=$(extract_response_body "$ME_RESP2")

BUILD_RETRY_FOUND=$(echo "$ME_BODY2" | grep '"build:retry"' | wc -l)
BUILD_CREATE_FOUND=$(echo "$ME_BODY2" | grep '"build:create"' | wc -l)
BUILD_RETRY_FOUND=$(echo "$BUILD_RETRY_FOUND" | tr -d ' ')
BUILD_CREATE_FOUND=$(echo "$BUILD_CREATE_FOUND" | tr -d ' ')

if [ "$BUILD_RETRY_FOUND" -gt 0 ] && [ "$BUILD_CREATE_FOUND" -eq 0 ]; then
  print_success "步骤10通过: build:retry已授权，build:create已撤销！"
  PASS_COUNT=$((PASS_COUNT + 1))
else
  print_failure "步骤10失败: 权限状态不符合预期 (retry=$BUILD_RETRY_FOUND, create=$BUILD_CREATE_FOUND)！"
  FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# ---------- 11. 管理员查询用户授权详情 ----------
print_step 11 "管理员查询用户授权详情..."
DETAIL_RESP=$(api_request_with_status "GET" "/user-features/$DEV_EMAIL" "$ADMIN_TOKEN")
DETAIL_HTTP=$(extract_http_code "$DETAIL_RESP")
DETAIL_BODY=$(extract_response_body "$DETAIL_RESP")

if [ "$DETAIL_HTTP" = "200" ]; then
  if echo "$DETAIL_BODY" | grep -q '"user"' && echo "$DETAIL_BODY" | grep -q '"permissions"'; then
    print_success "步骤11通过: 查询用户授权详情成功！"
    PASS_COUNT=$((PASS_COUNT + 1))
  else
    print_failure "步骤11失败: 响应缺少 user/permissions 字段！"
    FAIL_COUNT=$((FAIL_COUNT + 1))
  fi
else
  print_failure "步骤11失败: 查询详情返回 HTTP $DETAIL_HTTP！"
  FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# ---------- 12. 管理员查询用户授权列表 ----------
print_step 12 "管理员查询用户授权列表..."
USER_FEAT_LIST=$(api_request_with_status "GET" "/user-features?page=1&pageSize=10&userEmail=$DEV_EMAIL" "$ADMIN_TOKEN")
USER_FEAT_HTTP=$(extract_http_code "$USER_FEAT_LIST")

if [ "$USER_FEAT_HTTP" = "200" ]; then
  print_success "步骤12通过: 查询用户授权列表成功！"
  PASS_COUNT=$((PASS_COUNT + 1))
else
  print_failure "步骤12失败: 查询列表返回 HTTP $USER_FEAT_HTTP！"
  FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# ---------- 13. 管理员撤销权限 ----------
print_step 13 "管理员撤销用户 build:retry 权限..."
REVOKE_RESP=$(api_request_with_status "POST" "/user-features/$DEV_EMAIL/revoke" "$ADMIN_TOKEN" \
  '{"featureKey":"build:retry"}')
REVOKE_HTTP=$(extract_http_code "$REVOKE_RESP")

if [ "$REVOKE_HTTP" = "200" ] || [ "$REVOKE_HTTP" = "201" ]; then
  print_success "步骤13通过: 撤销 build:retry 成功！"
  PASS_COUNT=$((PASS_COUNT + 1))
else
  print_failure "步骤13失败: 撤销返回 HTTP $REVOKE_HTTP！"
  FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# ---------- 14. 验证撤销后权限为空 ----------
print_step 14 "验证撤销后权限为空..."
ME_RESP3=$(api_request_with_status "GET" "/user-features/me" "$DEV_TOKEN")
ME_BODY3=$(extract_response_body "$ME_RESP3")

# data 数组为空或不存在 build:retry
if echo "$ME_BODY3" | grep -q '"data":\s*\[\]'; then
  print_success "步骤14通过: 撤销后权限列表为空！"
  PASS_COUNT=$((PASS_COUNT + 1))
elif echo "$ME_BODY3" | grep -q '"build:retry"'; then
  print_failure "步骤14失败: 撤销后仍存在 build:retry！"
  FAIL_COUNT=$((FAIL_COUNT + 1))
else
  print_success "步骤14通过: 撤销后未查询到 build:retry！"
  PASS_COUNT=$((PASS_COUNT + 1))
fi

# ---------- 15. 非管理员访问 user-features 管理接口被拦截 ----------
print_step 15 "非管理员访问用户授权列表被拦截..."
DEV_UF_LIST=$(api_request_with_status "GET" "/user-features" "$DEV_TOKEN")
DEV_UF_HTTP=$(extract_http_code "$DEV_UF_LIST")

if [ "$DEV_UF_HTTP" = "403" ]; then
  print_success "步骤15通过: 非管理员访问用户授权列表被403拦截！"
  PASS_COUNT=$((PASS_COUNT + 1))
else
  print_failure "步骤15失败: 非管理员未被403拦截(HTTP $DEV_UF_HTTP)！"
  FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# ---------- 汇总 ----------
echo ""
echo "========================================="
echo "测试结果汇总"
echo "========================================="
echo "通过: $PASS_COUNT"
echo "失败: $FAIL_COUNT"

if [ "$FAIL_COUNT" -eq 0 ]; then
  print_test_passed "功能权限管理接口测试"
  exit 0
else
  print_test_failed "功能权限管理接口测试"
  exit 1
fi
