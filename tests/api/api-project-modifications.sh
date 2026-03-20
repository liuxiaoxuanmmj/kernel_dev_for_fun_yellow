#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 项目管理页面修改功能测试"

print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: 登录失败！"
  echo "登录响应: $LOGIN_RESPONSE"
  print_test_failed "项目管理页面修改功能测试"
  exit 1
fi

echo ""
print_step 2 "获取用户列表..."
USERS_RESPONSE=$(api_request_with_status "GET" "/users" "$TOKEN")

HTTP_CODE=$(extract_http_code "$USERS_RESPONSE")
USERS_BODY=$(extract_response_body "$USERS_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "步骤2通过: 获取用户列表成功！"
  
  if echo "$USERS_BODY" | jq -e '.[0] | .username and .email and .id' >/dev/null 2>&1; then
    print_success "用户列表包含username、email和id字段！"
  else
    print_failure "用户列表缺少必要字段！"
  fi
else
  print_failure "步骤2失败: 获取用户列表失败！HTTP状态码: $HTTP_CODE"
fi

echo ""
print_step 3 "创建测试项目..."
TIMESTAMP=$(date +%s)
PROJECT_NAME="测试项目_${TIMESTAMP}"
CREATE_DATA=$(cat <<EOF
{
  "name": "${PROJECT_NAME}",
  "description": "测试项目描述",
  "ownerId": "testuser@example.com"
}
EOF
)

CREATE_RESPONSE=$(api_request_with_status "POST" "/projects" "$TOKEN" "$CREATE_DATA")
HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE")
CREATE_BODY=$(extract_response_body "$CREATE_RESPONSE")

if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "201" ]; then
  print_success "步骤3通过: 创建项目成功！"
  PROJECT_ID=$(echo "$CREATE_BODY" | jq -r '.id')
  echo "项目ID: $PROJECT_ID"
else
  print_failure "步骤3失败: 创建项目失败！HTTP状态码: $HTTP_CODE"
  echo "响应: $CREATE_BODY"
  print_test_failed "项目管理页面修改功能测试"
  exit 1
fi

echo ""
print_step 4 "更新项目状态为INACTIVE..."
UPDATE_DATA=$(cat <<EOF
{
  "name": "${PROJECT_NAME}_已更新",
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
    print_success "步骤4通过: 项目状态已更新为INACTIVE！"
  else
    print_failure "步骤4失败: 项目状态未正确更新！期望INACTIVE，实际$UPDATED_STATUS"
  fi
else
  print_failure "步骤4失败: 更新项目状态失败！HTTP状态码: $HTTP_CODE"
fi

echo ""
print_step 5 "更新项目状态为ACTIVE..."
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
    print_success "步骤5通过: 项目状态已更新为ACTIVE！"
  else
    print_failure "步骤5失败: 项目状态未正确更新！期望ACTIVE，实际$UPDATED_STATUS"
  fi
else
  print_failure "步骤5失败: 更新项目状态失败！HTTP状态码: $HTTP_CODE"
fi

echo ""
print_step 6 "验证MR列表API..."
MR_RESPONSE=$(api_request_with_status "GET" "/projects/$PROJECT_ID/mrs?page=1&pageSize=10" "$TOKEN")
HTTP_CODE=$(extract_http_code "$MR_RESPONSE")
MR_BODY=$(extract_response_body "$MR_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "步骤6通过: MR列表API正常！"
  
  if echo "$MR_BODY" | jq -e '.data' >/dev/null 2>&1; then
    print_success "MR列表返回data字段！"
  else
    print_failure "MR列表缺少data字段！"
  fi
else
  print_failure "步骤6失败: MR列表API异常！HTTP状态码: $HTTP_CODE"
fi

echo ""
print_step 7 "创建无MR项目并测试删除..."
PROJECT_NO_MR_NAME="无MR项目_${TIMESTAMP}"
CREATE_NO_MR_DATA=$(cat <<EOF
{
  "name": "${PROJECT_NO_MR_NAME}",
  "description": "测试删除功能"
}
EOF
)

CREATE_NO_MR_RESPONSE=$(api_request_with_status "POST" "/projects" "$TOKEN" "$CREATE_NO_MR_DATA")
HTTP_CODE=$(extract_http_code "$CREATE_NO_MR_RESPONSE")
CREATE_NO_MR_BODY=$(extract_response_body "$CREATE_NO_MR_RESPONSE")

if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "201" ]; then
  PROJECT_NO_MR_ID=$(echo "$CREATE_NO_MR_BODY" | jq -r '.id')
  print_success "创建无MR项目成功！ID: $PROJECT_NO_MR_ID"
  
  DELETE_RESPONSE=$(api_request_with_status "DELETE" "/projects/$PROJECT_NO_MR_ID" "$TOKEN")
  HTTP_CODE=$(extract_http_code "$DELETE_RESPONSE")
  
  if [ "$HTTP_CODE" = "200" ]; then
    print_success "步骤7通过: 无MR项目删除成功！"
  else
    print_failure "步骤7失败: 无MR项目删除失败！HTTP状态码: $HTTP_CODE"
  fi
else
  print_failure "步骤7失败: 创建无MR项目失败！HTTP状态码: $HTTP_CODE"
fi

echo ""
print_step 8 "清理测试数据..."
DELETE_RESPONSE=$(api_request_with_status "DELETE" "/projects/$PROJECT_ID" "$TOKEN")
HTTP_CODE=$(extract_http_code "$DELETE_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "步骤8通过: 测试数据清理成功！"
else
  print_info "步骤8: 测试项目清理（可能因关联MR无法删除）"
fi

print_test_passed "项目管理页面修改功能测试"
exit 0
