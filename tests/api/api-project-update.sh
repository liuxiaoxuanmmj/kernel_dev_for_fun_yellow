#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 项目更新API测试"

print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: 登录失败！"
  echo "登录响应: $LOGIN_RESPONSE"
  print_test_failed "项目更新API测试"
  exit 1
fi

echo ""
print_step 2 "获取项目列表..."
PROJECTS_RESPONSE=$(api_request_with_status "GET" "/projects?page=1&pageSize=1" "$TOKEN")

HTTP_CODE=$(extract_http_code "$PROJECTS_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$PROJECTS_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "步骤2通过: 获取项目列表成功！"
  PROJECT_ID=$(echo "$RESPONSE_BODY" | jq -r '.data[0].id // empty')
  if [ -z "$PROJECT_ID" ] || [ "$PROJECT_ID" = "null" ]; then
    print_failure "步骤2失败: 没有找到项目！"
    print_test_failed "项目更新API测试"
    exit 1
  fi
  echo "项目ID: $PROJECT_ID"
else
  print_failure "步骤2失败: 获取项目列表失败！"
  print_test_failed "项目更新API测试"
  exit 1
fi

echo ""
print_step 3 "获取用户列表..."
USERS_RESPONSE=$(api_request_with_status "GET" "/users" "$TOKEN")

HTTP_CODE=$(extract_http_code "$USERS_RESPONSE")
USERS_BODY=$(extract_response_body "$USERS_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "步骤3通过: 获取用户列表成功！"
  USER_EMAIL=$(echo "$USERS_BODY" | jq -r '.data[0].email // empty')
  if [ -z "$USER_EMAIL" ] || [ "$USER_EMAIL" = "null" ]; then
    print_failure "步骤3失败: 没有找到用户！"
    print_test_failed "项目更新API测试"
    exit 1
  fi
  echo "用户邮箱: $USER_EMAIL"
else
  print_failure "步骤3失败: 获取用户列表失败！"
  print_test_failed "项目更新API测试"
  exit 1
fi

echo ""
print_step 4 "测试更新项目名称..."
UPDATE_DATA=$(cat <<EOF
{
  "name": "测试项目-更新名称"
}
EOF
)

UPDATE_RESPONSE=$(api_request_with_status "PUT" "/projects/$PROJECT_ID" "$TOKEN" "$UPDATE_DATA")
HTTP_CODE=$(extract_http_code "$UPDATE_RESPONSE")
UPDATE_BODY=$(extract_response_body "$UPDATE_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  UPDATED_NAME=$(echo "$UPDATE_BODY" | jq -r '.name')
  if [ "$UPDATED_NAME" = "测试项目-更新名称" ]; then
    print_success "步骤4通过: 更新项目名称成功！"
  else
    print_failure "步骤4失败: 项目名称未正确更新！"
    echo "响应: $UPDATE_BODY"
  fi
else
  print_failure "步骤4失败: 更新项目名称失败！HTTP状态码: $HTTP_CODE"
  echo "响应: $UPDATE_BODY"
fi

echo ""
print_step 5 "测试更新项目描述..."
UPDATE_DATA=$(cat <<EOF
{
  "description": "这是更新后的项目描述"
}
EOF
)

UPDATE_RESPONSE=$(api_request_with_status "PUT" "/projects/$PROJECT_ID" "$TOKEN" "$UPDATE_DATA")
HTTP_CODE=$(extract_http_code "$UPDATE_RESPONSE")
UPDATE_BODY=$(extract_response_body "$UPDATE_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "步骤5通过: 更新项目描述成功！"
else
  print_failure "步骤5失败: 更新项目描述失败！HTTP状态码: $HTTP_CODE"
fi

echo ""
print_step 6 "测试更新项目负责人(使用email)..."
UPDATE_DATA=$(cat <<EOF
{
  "ownerId": "$USER_EMAIL"
}
EOF
)

UPDATE_RESPONSE=$(api_request_with_status "PUT" "/projects/$PROJECT_ID" "$TOKEN" "$UPDATE_DATA")
HTTP_CODE=$(extract_http_code "$UPDATE_RESPONSE")
UPDATE_BODY=$(extract_response_body "$UPDATE_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "步骤6通过: 更新项目负责人成功！"
else
  print_failure "步骤6失败: 更新项目负责人失败！HTTP状态码: $HTTP_CODE"
  echo "响应: $UPDATE_BODY"
fi

echo ""
print_step 7 "测试更新项目状态为INACTIVE..."
UPDATE_DATA=$(cat <<EOF
{
  "status": "INACTIVE"
}
EOF
)

UPDATE_RESPONSE=$(api_request_with_status "PUT" "/projects/$PROJECT_ID" "$TOKEN" "$UPDATE_DATA")
HTTP_CODE=$(extract_http_code "$UPDATE_RESPONSE")
UPDATE_BODY=$(extract_response_body "$UPDATE_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  UPDATED_STATUS=$(echo "$UPDATE_BODY" | jq -r '.status')
  if [ "$UPDATED_STATUS" = "INACTIVE" ]; then
    print_success "步骤7通过: 更新项目状态为INACTIVE成功！"
  else
    print_failure "步骤7失败: 项目状态未正确更新！期望INACTIVE，实际$UPDATED_STATUS"
  fi
else
  print_failure "步骤7失败: 更新项目状态失败！HTTP状态码: $HTTP_CODE"
fi

echo ""
print_step 8 "测试更新项目状态为ACTIVE..."
UPDATE_DATA=$(cat <<EOF
{
  "status": "ACTIVE"
}
EOF
)

UPDATE_RESPONSE=$(api_request_with_status "PUT" "/projects/$PROJECT_ID" "$TOKEN" "$UPDATE_DATA")
HTTP_CODE=$(extract_http_code "$UPDATE_RESPONSE")
UPDATE_BODY=$(extract_response_body "$UPDATE_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  UPDATED_STATUS=$(echo "$UPDATE_BODY" | jq -r '.status')
  if [ "$UPDATED_STATUS" = "ACTIVE" ]; then
    print_success "步骤8通过: 更新项目状态为ACTIVE成功！"
  else
    print_failure "步骤8失败: 项目状态未正确更新！期望ACTIVE，实际$UPDATED_STATUS"
  fi
else
  print_failure "步骤8失败: 更新项目状态失败！HTTP状态码: $HTTP_CODE"
fi

echo ""
print_step 9 "测试使用不存在的email更新负责人..."
UPDATE_DATA=$(cat <<EOF
{
  "ownerId": "nonexistent@example.com"
}
EOF
)

UPDATE_RESPONSE=$(api_request_with_status "PUT" "/projects/$PROJECT_ID" "$TOKEN" "$UPDATE_DATA")
HTTP_CODE=$(extract_http_code "$UPDATE_RESPONSE")

if [ "$HTTP_CODE" = "404" ] || [ "$HTTP_CODE" = "400" ]; then
  print_success "步骤9通过: 使用不存在的email更新负责人被正确拒绝！"
else
  print_failure "步骤9失败: 应该返回404或400，实际返回HTTP状态码: $HTTP_CODE"
fi

print_test_passed "项目更新API测试"
exit 0
