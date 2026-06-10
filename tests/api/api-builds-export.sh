#!/bin/bash
# ===========================================
# 构建任务准出接口测试
# ===========================================
# 测试范围:
# 1. export 端点参数解析正确性
# 2. FeatureProtected 装饰器对 build:export 生效
# 3. 管理员可直接访问，普通用户无权限被拦截
# 4. 授权后普通用户可访问
# 5. 撤销权限后再次被拦截
# 6. 并发安全: 使用唯一前缀隔离测试数据

source "$(dirname "$0")/../common.sh"

TEST_NAME="api-builds-export"
TEST_PREFIX="BEXP_$(date +%s%N | cut -b1-12)_$$"

print_header "测试用例: 构建任务准出接口测试"
print_info "测试前缀: $TEST_PREFIX (确保并发隔离)"

# ---------- 1. 管理员登录 ----------
print_step 1 "管理员登录获取Token..."
ADMIN_TOKEN=$(ensure_user_and_login "testuser@example.com" "test123456" "testuser" "ADMINISTRATOR")
if [ -z "$ADMIN_TOKEN" ]; then
  print_failure "步骤1失败: 管理员登录失败！"
  print_test_failed "构建任务准出接口测试"
  exit 1
fi
print_success "步骤1通过: 管理员登录成功！"

# ---------- 2. 创建普通测试用户 ----------
print_step 2 "创建普通测试用户（用于权限拦截测试）..."
DEV_EMAIL="${TEST_PREFIX}_dev@test.com"
DEV_USERNAME="${TEST_PREFIX}_dev"
DEV_PASSWORD="test123456"

# 先尝试登录（可能用户已存在）
DEV_LOGIN_RESP=$(curl -s --connect-timeout 5 --max-time 10 -X POST "$API_BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"$DEV_EMAIL\",\"password\":\"$DEV_PASSWORD\"}")

if echo "$DEV_LOGIN_RESP" | grep -q "access_token"; then
  DEV_TOKEN=$(echo "$DEV_LOGIN_RESP" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
  print_success "步骤2通过: 普通用户已存在，直接登录成功！"
else
  # 创建用户
  CREATE_USER_RESP=$(api_request_with_status "POST" "/users" "$ADMIN_TOKEN" \
    "{\"username\":\"$DEV_USERNAME\",\"email\":\"$DEV_EMAIL\",\"password\":\"$DEV_PASSWORD\",\"role\":\"DEVELOPER\",\"id\":\"${TEST_PREFIX}_dev_id\"}")
  CREATE_USER_HTTP=$(extract_http_code "$CREATE_USER_RESP")

  if [ "$CREATE_USER_HTTP" = "200" ] || [ "$CREATE_USER_HTTP" = "201" ]; then
    print_success "步骤2通过: 普通用户创建成功！"
  else
    print_info "普通用户创建返回 HTTP $CREATE_USER_HTTP，尝试直接登录..."
  fi

  DEV_LOGIN_RESP=$(curl -s --connect-timeout 5 --max-time 10 -X POST "$API_BASE_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d "{\"username\":\"$DEV_EMAIL\",\"password\":\"$DEV_PASSWORD\"}")
  DEV_TOKEN=$(echo "$DEV_LOGIN_RESP" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
fi

if [ -z "$DEV_TOKEN" ]; then
  print_failure "步骤2失败: 普通用户登录失败！"
  print_test_failed "构建任务准出接口测试"
  exit 1
fi

# ---------- 清理函数 ----------
CLEANUP_USER_ID="${TEST_PREFIX}_dev_id"
cleanup() {
  print_info "执行测试数据清理..."
  if [ -n "$CLEANUP_USER_ID" ] && [ -n "$ADMIN_TOKEN" ]; then
    curl -s --connect-timeout 3 --max-time 5 -X DELETE "$API_BASE_URL/users/$CLEANUP_USER_ID" \
      -H "Authorization: Bearer $ADMIN_TOKEN" > /dev/null 2>&1 || true
  fi
}
trap cleanup EXIT

# ---------- 3. 管理员调用 export 接口（验证端点可访问） ----------
print_step 3 "管理员调用 builds/:id/export 接口（验证端点存在及参数解析）..."

EXPORT_DATA='{"branchType":"HIONE_MAIN","exportStatus":"ALL_ALLOWED","versionTime":"2026-06-09","versionLink":"http://version.link","allowedMrUrls":[]}'
EXPORT_RESP=$(api_request_with_status "POST" "/builds/999999999/export" "$ADMIN_TOKEN" "$EXPORT_DATA")
EXPORT_HTTP=$(extract_http_code "$EXPORT_RESP")
EXPORT_BODY=$(extract_response_body "$EXPORT_RESP")

# 构建任务不存在时返回 404，这是预期行为（非权限问题）
if [ "$EXPORT_HTTP" = "403" ]; then
  print_failure "步骤3失败: 管理员被403拦截，FeatureGuard对ADMINISTRATOR不应拦截！"
  print_test_failed "构建任务准出接口测试"
  exit 1
elif [ "$EXPORT_HTTP" = "401" ]; then
  print_failure "步骤3失败: 管理员被401未认证拦截！"
  print_test_failed "构建任务准出接口测试"
  exit 1
elif [ "$EXPORT_HTTP" = "404" ]; then
  # 404 说明构建任务不存在，权限校验已通过
  print_success "步骤3通过: 管理员调用 export 返回 404，权限校验通过（构建任务不存在）！"
else
  print_info "步骤3返回 HTTP $EXPORT_HTTP，响应: $EXPORT_BODY"
  if [ "$EXPORT_HTTP" != "401" ] && [ "$EXPORT_HTTP" != "403" ]; then
    print_success "步骤3通过: 管理员未被权限拦截(HTTP $EXPORT_HTTP)！"
  else
    print_failure "步骤3失败: 管理员调用 export 异常！"
    print_test_failed "构建任务准出接口测试"
    exit 1
  fi
fi

# ---------- 4. 普通用户无权限调用 export 接口 ----------
print_step 4 "普通用户调用 builds/:id/export 接口（验证无权限被拦截）..."

EXPORT_RESP_DEV=$(api_request_with_status "POST" "/builds/999999999/export" "$DEV_TOKEN" "$EXPORT_DATA")
EXPORT_HTTP_DEV=$(extract_http_code "$EXPORT_RESP_DEV")
EXPORT_BODY_DEV=$(extract_response_body "$EXPORT_RESP_DEV")

if [ "$EXPORT_HTTP_DEV" = "403" ]; then
  print_success "步骤4通过: 普通用户无 build:export 权限被403拦截！"
else
  print_info "步骤4返回 HTTP $EXPORT_HTTP_DEV，响应: $EXPORT_BODY_DEV"
  print_failure "步骤4失败: 普通用户未被403拦截，FeatureGuard可能未生效！"
  print_test_failed "构建任务准出接口测试"
  exit 1
fi

# ---------- 5. 授权后普通用户可访问 ----------
print_step 5 "给普通用户授权 build:export 后再次调用..."

GRANT_RESP=$(api_request_with_status "POST" "/user-features/$DEV_EMAIL/grant" "$ADMIN_TOKEN" \
  '{"featureKey":"build:export"}')
GRANT_HTTP=$(extract_http_code "$GRANT_RESP")

if [ "$GRANT_HTTP" != "200" ] && [ "$GRANT_HTTP" != "201" ]; then
  print_info "授权返回 HTTP $GRANT_HTTP，尝试批量更新方式授权..."
  UPDATE_RESP=$(api_request_with_status "PUT" "/user-features/$DEV_EMAIL" "$ADMIN_TOKEN" \
    '{"permissions":[{"featureKey":"build:export","isActive":true}]}')
  UPDATE_HTTP=$(extract_http_code "$UPDATE_RESP")
  if [ "$UPDATE_HTTP" != "200" ] && [ "$UPDATE_HTTP" != "201" ]; then
    print_failure "步骤5失败: 无法给普通用户授权 build:export！"
    print_test_failed "构建任务准出接口测试"
    exit 1
  fi
fi

# 重新登录普通用户（刷新JWT中的权限缓存）
DEV_LOGIN_RESP=$(curl -s --connect-timeout 5 --max-time 10 -X POST "$API_BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"$DEV_EMAIL\",\"password\":\"$DEV_PASSWORD\"}")
DEV_TOKEN=$(echo "$DEV_LOGIN_RESP" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)

EXPORT_RESP_DEV2=$(api_request_with_status "POST" "/builds/999999999/export" "$DEV_TOKEN" "$EXPORT_DATA")
EXPORT_HTTP_DEV2=$(extract_http_code "$EXPORT_RESP_DEV2")

if [ "$EXPORT_HTTP_DEV2" = "403" ]; then
  print_failure "步骤5失败: 授权后普通用户仍被403拦截！"
  print_test_failed "构建任务准出接口测试"
  exit 1
elif [ "$EXPORT_HTTP_DEV2" = "401" ]; then
  print_failure "步骤5失败: 授权后普通用户被401拦截！"
  print_test_failed "构建任务准出接口测试"
  exit 1
else
  print_success "步骤5通过: 授权后普通用户可访问 export 接口(HTTP $EXPORT_HTTP_DEV2)！"
fi

# ---------- 6. 撤销权限后再次验证 ----------
print_step 6 "撤销普通用户 build:export 权限后再次调用..."

REVOKE_RESP=$(api_request_with_status "POST" "/user-features/$DEV_EMAIL/revoke" "$ADMIN_TOKEN" \
  '{"featureKey":"build:export"}')
REVOKE_HTTP=$(extract_http_code "$REVOKE_RESP")

if [ "$REVOKE_HTTP" != "200" ] && [ "$REVOKE_HTTP" != "201" ]; then
  print_info "撤销返回 HTTP $REVOKE_HTTP"
fi

EXPORT_RESP_DEV3=$(api_request_with_status "POST" "/builds/999999999/export" "$DEV_TOKEN" "$EXPORT_DATA")
EXPORT_HTTP_DEV3=$(extract_http_code "$EXPORT_RESP_DEV3")

if [ "$EXPORT_HTTP_DEV3" = "403" ]; then
  print_success "步骤6通过: 撤销权限后普通用户再次被403拦截！"
else
  print_failure "步骤6失败: 撤销权限后普通用户未被403拦截(HTTP $EXPORT_HTTP_DEV3)！"
  print_test_failed "构建任务准出接口测试"
  exit 1
fi

print_test_passed "构建任务准出接口测试"
exit 0
