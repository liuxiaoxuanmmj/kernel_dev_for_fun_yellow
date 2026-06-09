#!/bin/bash
# ===========================================
# 构建任务重试接口测试
# ===========================================
# 测试范围:
# 1. retry 端点参数解析正确性
# 2. FeatureProtected 装饰器对 build:retry 生效
# 3. 管理员可直接访问，普通用户无权限被拦截
# 4. 并发安全: 使用唯一前缀隔离测试数据
# 5. 幂等设计: 多次重复运行均可成功

source "$(dirname "$0")/../common.sh"

TEST_NAME="api-builds-retry"
TEST_PREFIX="BR_$(date +%s%N | cut -b1-12)_$$"

print_header "测试用例: 构建任务重试接口测试"
print_info "测试前缀: $TEST_PREFIX (确保并发隔离)"

# ---------- 1. 管理员登录 ----------
print_step 1 "管理员登录获取Token..."
ADMIN_TOKEN=$(ensure_user_and_login "testuser@example.com" "test123456" "testuser" "ADMINISTRATOR")
if [ -z "$ADMIN_TOKEN" ]; then
  print_failure "步骤1失败: 管理员登录失败！"
  print_test_failed "构建任务重试接口测试"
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
  print_test_failed "构建任务重试接口测试"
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

# ---------- 3. 管理员调用 retry 接口（验证端点可访问） ----------
print_step 3 "管理员调用 builds/retry 接口（验证端点存在及参数解析）..."

RETRY_DATA='{"mrRecordIds":["999999999"]}'
RETRY_RESP=$(api_request_with_status "POST" "/builds/retry" "$ADMIN_TOKEN" "$RETRY_DATA")
RETRY_HTTP=$(extract_http_code "$RETRY_RESP")
RETRY_BODY=$(extract_response_body "$RETRY_RESP")

# Jenkins 未配置时返回 400，这是预期行为（非权限问题）
# 有权限访问时，HTTP 码不会是 403
if [ "$RETRY_HTTP" = "403" ]; then
  print_failure "步骤3失败: 管理员被403拦截，FeatureGuard对ADMINISTRATOR不应拦截！"
  print_test_failed "构建任务重试接口测试"
  exit 1
elif [ "$RETRY_HTTP" = "401" ]; then
  print_failure "步骤3失败: 管理员被401未认证拦截！"
  print_test_failed "构建任务重试接口测试"
  exit 1
elif [ "$RETRY_HTTP" = "400" ]; then
  # 400 可能是 "无 HIONE_DEV 分支" 或 "Jenkins配置不完整"，说明权限通过了
  print_success "步骤3通过: 管理员调用 retry 返回 400，权限校验通过（业务校验拒绝）！"
elif [ "$RETRY_HTTP" = "200" ] || [ "$RETRY_HTTP" = "201" ]; then
  print_success "步骤3通过: 管理员调用 retry 成功！"
else
  print_info "步骤3返回 HTTP $RETRY_HTTP，响应: $RETRY_BODY"
  # 只要不是 401/403，认为权限层面是通过的
  if [ "$RETRY_HTTP" != "401" ] && [ "$RETRY_HTTP" != "403" ]; then
    print_success "步骤3通过: 管理员未被权限拦截(HTTP $RETRY_HTTP)！"
  else
    print_failure "步骤3失败: 管理员调用 retry 异常！"
    print_test_failed "构建任务重试接口测试"
    exit 1
  fi
fi

# ---------- 4. 普通用户无权限调用 retry 接口 ----------
print_step 4 "普通用户调用 builds/retry 接口（验证无权限被拦截）..."

RETRY_RESP_DEV=$(api_request_with_status "POST" "/builds/retry" "$DEV_TOKEN" "$RETRY_DATA")
RETRY_HTTP_DEV=$(extract_http_code "$RETRY_RESP_DEV")
RETRY_BODY_DEV=$(extract_response_body "$RETRY_RESP_DEV")

if [ "$RETRY_HTTP_DEV" = "403" ]; then
  print_success "步骤4通过: 普通用户无 build:retry 权限被403拦截！"
elif [ "$RETRY_HTTP_DEV" = "401" ]; then
  print_failure "步骤4失败: 普通用户被401拦截（应为403）！"
  print_test_failed "构建任务重试接口测试"
  exit 1
else
  print_info "步骤4返回 HTTP $RETRY_HTTP_DEV，响应: $RETRY_BODY_DEV"
  print_failure "步骤4失败: 普通用户未被403拦截，FeatureGuard可能未生效！"
  print_test_failed "构建任务重试接口测试"
  exit 1
fi

# ---------- 5. 授权后普通用户可访问 ----------
print_step 5 "给普通用户授权 build:retry 后再次调用..."

GRANT_RESP=$(api_request_with_status "POST" "/user-features/$DEV_EMAIL/grant" "$ADMIN_TOKEN" \
  '{"featureKey":"build:retry"}')
GRANT_HTTP=$(extract_http_code "$GRANT_RESP")

if [ "$GRANT_HTTP" != "200" ] && [ "$GRANT_HTTP" != "201" ]; then
  print_info "授权返回 HTTP $GRANT_HTTP，尝试批量更新方式授权..."
  UPDATE_RESP=$(api_request_with_status "PUT" "/user-features/$DEV_EMAIL" "$ADMIN_TOKEN" \
    '{"permissions":[{"featureKey":"build:retry","isActive":true}]}')
  UPDATE_HTTP=$(extract_http_code "$UPDATE_RESP")
  if [ "$UPDATE_HTTP" != "200" ] && [ "$UPDATE_HTTP" != "201" ]; then
    print_failure "步骤5失败: 无法给普通用户授权 build:retry！"
    print_test_failed "构建任务重试接口测试"
    exit 1
  fi
fi

# 重新登录普通用户（刷新JWT中的权限缓存，如果有的话）
DEV_LOGIN_RESP=$(curl -s --connect-timeout 5 --max-time 10 -X POST "$API_BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"$DEV_EMAIL\",\"password\":\"$DEV_PASSWORD\"}")
DEV_TOKEN=$(echo "$DEV_LOGIN_RESP" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)

RETRY_RESP_DEV2=$(api_request_with_status "POST" "/builds/retry" "$DEV_TOKEN" "$RETRY_DATA")
RETRY_HTTP_DEV2=$(extract_http_code "$RETRY_RESP_DEV2")

if [ "$RETRY_HTTP_DEV2" = "403" ]; then
  print_failure "步骤5失败: 授权后普通用户仍被403拦截！"
  print_test_failed "构建任务重试接口测试"
  exit 1
elif [ "$RETRY_HTTP_DEV2" = "401" ]; then
  print_failure "步骤5失败: 授权后普通用户被401拦截！"
  print_test_failed "构建任务重试接口测试"
  exit 1
else
  # 权限通过后，业务层可能返回 400（无分支/Jenkins配置等），这是预期行为
  print_success "步骤5通过: 授权后普通用户可访问 retry 接口(HTTP $RETRY_HTTP_DEV2)！"
fi

# ---------- 6. 撤销权限后再次验证 ----------
print_step 6 "撤销普通用户 build:retry 权限后再次调用..."

REVOKE_RESP=$(api_request_with_status "POST" "/user-features/$DEV_EMAIL/revoke" "$ADMIN_TOKEN" \
  '{"featureKey":"build:retry"}')
REVOKE_HTTP=$(extract_http_code "$REVOKE_RESP")

if [ "$REVOKE_HTTP" != "200" ] && [ "$REVOKE_HTTP" != "201" ]; then
  print_info "撤销返回 HTTP $REVOKE_HTTP"
fi

RETRY_RESP_DEV3=$(api_request_with_status "POST" "/builds/retry" "$DEV_TOKEN" "$RETRY_DATA")
RETRY_HTTP_DEV3=$(extract_http_code "$RETRY_RESP_DEV3")

if [ "$RETRY_HTTP_DEV3" = "403" ]; then
  print_success "步骤6通过: 撤销权限后普通用户再次被403拦截！"
else
  print_failure "步骤6失败: 撤销权限后普通用户未被403拦截(HTTP $RETRY_HTTP_DEV3)！"
  print_test_failed "构建任务重试接口测试"
  exit 1
fi

print_test_passed "构建任务重试接口测试"
exit 0
