#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 项目删除API测试"

print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: 登录失败！"
  echo "登录响应: $LOGIN_RESPONSE"
  print_test_failed "项目删除API测试"
  exit 1
fi

echo ""
print_step 2 "创建一个新项目用于删除测试..."
CREATE_DATA=$(cat <<EOF
{
  "name": "测试删除项目-$(date +%s)",
  "description": "这是一个用于测试删除功能的项目"
}
EOF
)

CREATE_RESPONSE=$(api_request_with_status "POST" "/projects" "$TOKEN" "$CREATE_DATA")
HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE")
CREATE_BODY=$(extract_response_body "$CREATE_RESPONSE")

if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "201" ]; then
  print_success "步骤2通过: 创建测试项目成功！"
  PROJECT_ID=$(echo "$CREATE_BODY" | jq -r '.id')
  echo "创建的项目ID: $PROJECT_ID"
else
  print_failure "步骤2失败: 创建测试项目失败！HTTP状态码: $HTTP_CODE"
  echo "响应: $CREATE_BODY"
  print_test_failed "项目删除API测试"
  exit 1
fi

echo ""
print_step 3 "测试删除无MR关联的项目..."
DELETE_RESPONSE=$(api_request_with_status "DELETE" "/projects/$PROJECT_ID" "$TOKEN")
HTTP_CODE=$(extract_http_code "$DELETE_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "步骤3通过: 删除无MR关联的项目成功！"
else
  print_failure "步骤3失败: 删除无MR关联的项目失败！HTTP状态码: $HTTP_CODE"
  DELETE_BODY=$(extract_response_body "$DELETE_RESPONSE")
  echo "响应: $DELETE_BODY"
fi

echo ""
print_step 4 "获取一个有MR关联的项目..."
PROJECTS_RESPONSE=$(api_request_with_status "GET" "/projects?page=1&pageSize=20" "$TOKEN")

HTTP_CODE=$(extract_http_code "$PROJECTS_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$PROJECTS_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "步骤4通过: 获取项目列表成功！"
  
  PROJECT_WITH_MR=$(echo "$RESPONSE_BODY" | jq -r '.data[] | select(.mrCount > 0) | .id' | head -1)
  
  if [ -n "$PROJECT_WITH_MR" ] && [ "$PROJECT_WITH_MR" != "null" ]; then
    echo "找到有MR关联的项目ID: $PROJECT_WITH_MR"
    
    echo ""
    print_step 5 "测试删除有MR关联的项目（应该被拒绝）..."
    DELETE_RESPONSE=$(api_request_with_status "DELETE" "/projects/$PROJECT_WITH_MR" "$TOKEN")
    HTTP_CODE=$(extract_http_code "$DELETE_RESPONSE")
    DELETE_BODY=$(extract_response_body "$DELETE_RESPONSE")
    
    if [ "$HTTP_CODE" = "400" ]; then
      print_success "步骤5通过: 删除有MR关联的项目被正确拒绝！"
      echo "错误信息: $(echo "$DELETE_BODY" | jq -r '.message // .error')"
    else
      print_failure "步骤5失败: 应该返回400，实际返回HTTP状态码: $HTTP_CODE"
      echo "响应: $DELETE_BODY"
    fi
  else
    print_success "步骤5跳过: 没有找到有MR关联的项目，跳过此测试"
  fi
else
  print_failure "步骤4失败: 获取项目列表失败！"
  print_test_failed "项目删除API测试"
  exit 1
fi

print_test_passed "项目删除API测试"
exit 0
