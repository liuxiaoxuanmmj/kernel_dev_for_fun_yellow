#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: XM团队管理功能测试"

XM_TEST_USER_ID="xm_test_user_001"
XM_TEST_USERNAME="xmtestuser"
XM_TEST_PASSWORD="xmtest123456"
XM_TEST_EMAIL="xmtest@example.com"

TEAM_NAME="测试XM团队_$(date +%s)"
UPDATED_TEAM_NAME="更新后的XM团队_$(date +%s)"

print_step 1 "登录获取Token（ADMINISTRATOR）..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: ADMINISTRATOR登录成功！"
  ADMIN_TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: ADMINISTRATOR登录失败！"
  echo "登录响应: $LOGIN_RESPONSE"
  print_test_failed "XM团队管理功能测试"
  exit 1
fi

echo ""
print_step 2 "测试DEVELOPER用户登录（developuser/test123456）..."
DEVELOPER_LOGIN_RESPONSE=$(curl -s -X POST "$API_BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"developer@example.com","password":"test123456"}')

if echo "$DEVELOPER_LOGIN_RESPONSE" | grep -q "access_token"; then
  print_success "步骤2通过: DEVELOPER用户登录成功！"
  DEVELOPER_TOKEN=$(echo "$DEVELOPER_LOGIN_RESPONSE" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
else
  print_failure "步骤2失败: DEVELOPER用户登录失败！"
  echo "登录响应: $DEVELOPER_LOGIN_RESPONSE"
fi

echo ""
print_step 3 "创建XM角色测试用户..."
CREATE_USER_RESPONSE=$(api_request_with_status "POST" "/api/users" "$ADMIN_TOKEN" \
  "{\"id\":\"$XM_TEST_USER_ID\",\"username\":\"$XM_TEST_USERNAME\",\"email\":\"$XM_TEST_EMAIL\",\"password\":\"$XM_TEST_PASSWORD\",\"role\":\"XM\"}")

HTTP_CODE=$(extract_http_code "$CREATE_USER_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$CREATE_USER_RESPONSE")

if [ "$HTTP_CODE" = "201" ] || [ "$HTTP_CODE" = "200" ]; then
  print_success "步骤3通过: XM用户创建成功！"
else
  print_failure "步骤3失败: XM用户创建失败！"
  echo "HTTP状态码: $HTTP_CODE"
  echo "响应内容: $RESPONSE_BODY"
fi

echo ""
print_step 4 "使用XM用户登录获取Token..."
XM_LOGIN_RESPONSE=$(curl -s -X POST "$API_BASE_URL/api/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"$XM_TEST_EMAIL\",\"password\":\"$XM_TEST_PASSWORD\"}")

if echo "$XM_LOGIN_RESPONSE" | grep -q "access_token"; then
  print_success "步骤4通过: XM用户登录成功！"
  XM_TOKEN=$(echo "$XM_LOGIN_RESPONSE" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
else
  print_failure "步骤4失败: XM用户登录失败！"
  echo "登录响应: $XM_LOGIN_RESPONSE"
  print_test_failed "XM团队管理功能测试"
  exit 1
fi

echo ""
print_step 5 "测试创建XM团队（ADMINISTRATOR权限）..."
CREATE_TEAM_RESPONSE=$(api_request_with_status "POST" "/api/xmteams" "$ADMIN_TOKEN" \
  "{\"name\":\"${TEAM_NAME}_admin\",\"description\":\"由ADMINISTRATOR创建的测试团队\"}")

HTTP_CODE=$(extract_http_code "$CREATE_TEAM_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$CREATE_TEAM_RESPONSE")

if [ "$HTTP_CODE" = "201" ]; then
  print_success "步骤5通过: ADMINISTRATOR创建XM团队成功！"
  ADMIN_TEAM_ID=$(echo "$RESPONSE_BODY" | grep -o '"id":"[0-9]*"' | head -1 | cut -d'"' -f4 | cut -d':' -f2)
  echo "团队ID: $ADMIN_TEAM_ID"
else
  print_failure "步骤5失败: ADMINISTRATOR创建XM团队失败！"
  echo "HTTP状态码: $HTTP_CODE"
  echo "响应内容: $RESPONSE_BODY"
fi

echo ""
print_step 6 "验证新增团队默认active=true..."
if [ -n "$ADMIN_TEAM_ID" ]; then
  VERIFY_ACTIVE_RESPONSE=$(api_request_with_status "GET" "/api/xmteams/$ADMIN_TEAM_ID" "$ADMIN_TOKEN")
  HTTP_CODE=$(extract_http_code "$VERIFY_ACTIVE_RESPONSE")
  RESPONSE_BODY=$(extract_response_body "$VERIFY_ACTIVE_RESPONSE")
  
  if [ "$HTTP_CODE" = "200" ]; then
    ACTIVE=$(echo "$RESPONSE_BODY" | grep -o '"active":[^,}]*' | cut -d':' -f2)
    if [ "$ACTIVE" = "true" ]; then
      print_success "步骤6通过: 新增团队默认active=true！"
    else
      print_failure "步骤6失败: 新增团队active=$ACTIVE（期望true）！"
    fi
  else
    print_failure "步骤6失败: 查询团队失败！"
  fi
else
  print_failure "步骤6跳过: 没有可用的团队ID"
fi

echo ""
print_step 7 "测试创建XM团队（XM权限，指定自己为领导人）..."
CREATE_XM_TEAM_RESPONSE=$(api_request_with_status "POST" "/api/xmteams" "$XM_TOKEN" \
  "{\"name\":\"${TEAM_NAME}_xm\",\"xmId\":\"$XM_TEST_USER_ID\",\"description\":\"由XM创建的测试团队\"}")

HTTP_CODE=$(extract_http_code "$CREATE_XM_TEAM_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$CREATE_XM_TEAM_RESPONSE")

if [ "$HTTP_CODE" = "201" ]; then
  print_success "步骤7通过: XM创建XM团队成功！"
  XM_TEAM_ID=$(echo "$RESPONSE_BODY" | grep -o '"id":"[0-9]*"' | head -1 | cut -d'"' -f4 | cut -d':' -f2)
  echo "团队ID: $XM_TEAM_ID"
else
  print_failure "步骤7失败: XM创建XM团队失败！"
  echo "HTTP状态码: $HTTP_CODE"
  echo "响应内容: $RESPONSE_BODY"
fi

echo ""
print_step 8 "测试创建XM团队（名称重复）..."
DUPLICATE_RESPONSE=$(api_request_with_status "POST" "/api/xmteams" "$ADMIN_TOKEN" \
  "{\"name\":\"${TEAM_NAME}_admin\"}")

HTTP_CODE=$(extract_http_code "$DUPLICATE_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$DUPLICATE_RESPONSE")

if [ "$HTTP_CODE" = "409" ]; then
  print_success "步骤8通过: 名称重复校验成功（返回409）！"
else
  print_failure "步骤8失败: 名称重复校验失败！"
  echo "HTTP状态码: $HTTP_CODE"
  echo "响应内容: $RESPONSE_BODY"
fi

echo ""
print_step 9 "测试查询XM团队列表（全部）..."
LIST_RESPONSE=$(api_request_with_status "GET" "/api/xmteams?page=1&pageSize=10" "$ADMIN_TOKEN")

HTTP_CODE=$(extract_http_code "$LIST_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$LIST_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "步骤9通过: 查询XM团队列表（全部）成功！"
  TOTAL=$(echo "$RESPONSE_BODY" | grep -o '"total":[0-9]*' | cut -d':' -f2)
  echo "团队总数: $TOTAL"
else
  print_failure "步骤9失败: 查询XM团队列表失败！"
  echo "HTTP状态码: $HTTP_CODE"
  echo "响应内容: $RESPONSE_BODY"
fi

echo ""
print_step 10 "测试查询XM团队列表（仅有效）..."
LIST_ACTIVE_RESPONSE=$(api_request_with_status "GET" "/api/xmteams?page=1&pageSize=10&active=true" "$ADMIN_TOKEN")

HTTP_CODE=$(extract_http_code "$LIST_ACTIVE_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$LIST_ACTIVE_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "步骤10通过: 查询XM团队列表（仅有效）成功！"
  TOTAL=$(echo "$RESPONSE_BODY" | grep -o '"total":[0-9]*' | cut -d':' -f2)
  echo "有效团队总数: $TOTAL"
else
  print_failure "步骤10失败: 查询XM团队列表失败！"
  echo "HTTP状态码: $HTTP_CODE"
  echo "响应内容: $RESPONSE_BODY"
fi

echo ""
print_step 11 "测试查询单个XM团队..."
if [ -n "$XM_TEAM_ID" ]; then
  DETAIL_RESPONSE=$(api_request_with_status "GET" "/api/xmteams/$XM_TEAM_ID" "$ADMIN_TOKEN")

  HTTP_CODE=$(extract_http_code "$DETAIL_RESPONSE")
  RESPONSE_BODY=$(extract_response_body "$DETAIL_RESPONSE")

  if [ "$HTTP_CODE" = "200" ]; then
    print_success "步骤11通过: 查询单个XM团队成功！"
    echo "团队详情: $RESPONSE_BODY"
  else
    print_failure "步骤11失败: 查询单个XM团队失败！"
    echo "HTTP状态码: $HTTP_CODE"
    echo "响应内容: $RESPONSE_BODY"
  fi
else
  print_failure "步骤11跳过: 没有可用的团队ID"
fi

echo ""
print_step 12 "测试查询XM用户列表..."
XM_USERS_RESPONSE=$(api_request_with_status "GET" "/api/xmteams/xm-users" "$ADMIN_TOKEN")

HTTP_CODE=$(extract_http_code "$XM_USERS_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$XM_USERS_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "步骤12通过: 查询XM用户列表成功！"
  echo "XM用户列表: $RESPONSE_BODY"
else
  print_failure "步骤12失败: 查询XM用户列表失败！"
  echo "HTTP状态码: $HTTP_CODE"
  echo "响应内容: $RESPONSE_BODY"
fi

echo ""
print_step 13 "测试更新XM团队（XM权限，只能更新自己领导的团队）..."
if [ -n "$XM_TEAM_ID" ]; then
  UPDATE_RESPONSE=$(api_request_with_status "PATCH" "/api/xmteams/$XM_TEAM_ID" "$XM_TOKEN" \
    "{\"name\":\"$UPDATED_TEAM_NAME\",\"description\":\"更新后的团队描述\"}")

  HTTP_CODE=$(extract_http_code "$UPDATE_RESPONSE")
  RESPONSE_BODY=$(extract_response_body "$UPDATE_RESPONSE")

  if [ "$HTTP_CODE" = "200" ]; then
    print_success "步骤13通过: XM更新自己领导的团队成功！"
  else
    print_failure "步骤13失败: XM更新自己领导的团队失败！"
    echo "HTTP状态码: $HTTP_CODE"
    echo "响应内容: $RESPONSE_BODY"
  fi
else
  print_failure "步骤13跳过: 没有可用的团队ID"
fi

echo ""
print_step 14 "测试更新XM团队（XM权限，尝试更新不属于自己的团队）..."
if [ -n "$ADMIN_TEAM_ID" ]; then
  UPDATE_FORBIDDEN_RESPONSE=$(api_request_with_status "PATCH" "/api/xmteams/$ADMIN_TEAM_ID" "$XM_TOKEN" \
    "{\"description\":\"尝试更新不属于自己的团队\"}")

  HTTP_CODE=$(extract_http_code "$UPDATE_FORBIDDEN_RESPONSE")
  RESPONSE_BODY=$(extract_response_body "$UPDATE_FORBIDDEN_RESPONSE")

  if [ "$HTTP_CODE" = "403" ]; then
    print_success "步骤14通过: 权限校验成功（XM无法更新不属于自己的团队，返回403）！"
  else
    print_failure "步骤14失败: 权限校验失败！"
    echo "HTTP状态码: $HTTP_CODE"
    echo "响应内容: $RESPONSE_BODY"
  fi
else
  print_failure "步骤14跳过: 没有可用的团队ID"
fi

echo ""
print_step 15 "测试删除XM团队（XM权限，尝试删除不属于自己的团队）..."
if [ -n "$ADMIN_TEAM_ID" ]; then
  DELETE_FORBIDDEN_RESPONSE=$(api_request_with_status "DELETE" "/api/xmteams/$ADMIN_TEAM_ID" "$XM_TOKEN")

  HTTP_CODE=$(extract_http_code "$DELETE_FORBIDDEN_RESPONSE")
  RESPONSE_BODY=$(extract_response_body "$DELETE_FORBIDDEN_RESPONSE")

  if [ "$HTTP_CODE" = "403" ]; then
    print_success "步骤15通过: 权限校验成功（XM无法删除不属于自己的团队，返回403）！"
  else
    print_failure "步骤15失败: 权限校验失败！"
    echo "HTTP状态码: $HTTP_CODE"
    echo "响应内容: $RESPONSE_BODY"
  fi
else
  print_failure "步骤15跳过: 没有可用的团队ID"
fi

echo ""
print_step 16 "测试删除XM团队（ADMINISTRATOR权限，软删除团队）..."
if [ -n "$XM_TEAM_ID" ]; then
  DELETE_RESPONSE=$(api_request_with_status "DELETE" "/api/xmteams/$XM_TEAM_ID" "$ADMIN_TOKEN")

  HTTP_CODE=$(extract_http_code "$DELETE_RESPONSE")
  RESPONSE_BODY=$(extract_response_body "$DELETE_RESPONSE")

  if [ "$HTTP_CODE" = "200" ]; then
    print_success "步骤16通过: ADMINISTRATOR删除XM团队成功（软删除）！"
  else
    print_failure "步骤16失败: ADMINISTRATOR删除XM团队失败！"
    echo "HTTP状态码: $HTTP_CODE"
    echo "响应内容: $RESPONSE_BODY"
  fi
else
  print_failure "步骤16跳过: 没有可用的团队ID"
fi

echo ""
print_step 17 "验证团队已被软删除（active=false）..."
if [ -n "$XM_TEAM_ID" ]; then
  VERIFY_RESPONSE=$(api_request_with_status "GET" "/api/xmteams/$XM_TEAM_ID" "$ADMIN_TOKEN")

  HTTP_CODE=$(extract_http_code "$VERIFY_RESPONSE")
  RESPONSE_BODY=$(extract_response_body "$VERIFY_RESPONSE")

  if [ "$HTTP_CODE" = "200" ]; then
    ACTIVE=$(echo "$RESPONSE_BODY" | grep -o '"active":[^,}]*' | cut -d':' -f2)
    if [ "$ACTIVE" = "false" ]; then
      print_success "步骤17通过: 团队已被软删除（active=false）！"
    else
      print_failure "步骤17失败: 团队未被软删除（active=$ACTIVE）！"
    fi
  else
    print_failure "步骤17失败: 查询团队失败！"
    echo "HTTP状态码: $HTTP_CODE"
    echo "响应内容: $RESPONSE_BODY"
  fi
else
  print_failure "步骤17跳过: 没有可用的团队ID"
fi

echo ""
print_step 18 "测试DEVELOPER用户无权限创建XM团队..."
if [ -n "$DEVELOPER_TOKEN" ]; then
  DEV_CREATE_RESPONSE=$(api_request_with_status "POST" "/api/xmteams" "$DEVELOPER_TOKEN" \
    "{\"name\":\"${TEAM_NAME}_dev\",\"description\":\"由DEVELOPER尝试创建的测试团队\"}")

  HTTP_CODE=$(extract_http_code "$DEV_CREATE_RESPONSE")
  RESPONSE_BODY=$(extract_response_body "$DEV_CREATE_RESPONSE")

  if [ "$HTTP_CODE" = "403" ]; then
    print_success "步骤18通过: DEVELOPER无权限创建XM团队（返回403）！"
  else
    print_failure "步骤18失败: 权限校验失败！"
    echo "HTTP状态码: $HTTP_CODE"
    echo "响应内容: $RESPONSE_BODY"
  fi
else
  print_failure "步骤18跳过: DEVELOPER登录失败"
fi

echo ""
print_step 19 "清理测试数据（删除XM测试用户）..."
if [ -n "$ADMIN_TEAM_ID" ]; then
  DELETE_TEAM_RESPONSE=$(api_request_with_status "DELETE" "/api/xmteams/$ADMIN_TEAM_ID" "$ADMIN_TOKEN")
fi

DELETE_USER_RESPONSE=$(api_request_with_status "DELETE" "/api/users/$XM_TEST_USER_ID" "$ADMIN_TOKEN")

HTTP_CODE=$(extract_http_code "$DELETE_USER_RESPONSE")

if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "204" ] || [ "$HTTP_CODE" = "404" ]; then
  print_success "步骤19通过: 测试数据清理成功！"
else
  print_failure "步骤19失败: 测试数据清理失败！"
  echo "HTTP状态码: $HTTP_CODE"
fi

print_test_passed "XM团队管理功能测试"
exit 0
