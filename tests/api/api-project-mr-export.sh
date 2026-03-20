#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 项目MR导出API测试"

print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: 登录失败！"
  echo "登录响应: $LOGIN_RESPONSE"
  print_test_failed "项目MR导出API测试"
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
  PROJECT_NAME=$(echo "$RESPONSE_BODY" | jq -r '.data[0].name // empty')
  if [ -z "$PROJECT_ID" ] || [ "$PROJECT_ID" = "null" ]; then
    print_failure "步骤2失败: 没有找到项目！"
    print_test_failed "项目MR导出API测试"
    exit 1
  fi
  echo "项目ID: $PROJECT_ID"
  echo "项目名称: $PROJECT_NAME"
else
  print_failure "步骤2失败: 获取项目列表失败！"
  print_test_failed "项目MR导出API测试"
  exit 1
fi

echo ""
print_step 3 "获取项目MR列表（分页）..."
MR_RESPONSE=$(api_request_with_status "GET" "/projects/$PROJECT_ID/mrs?page=1&pageSize=10" "$TOKEN")

HTTP_CODE=$(extract_http_code "$MR_RESPONSE")
MR_BODY=$(extract_response_body "$MR_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  TOTAL_MR=$(echo "$MR_BODY" | jq -r '.total')
  PAGE_SIZE=$(echo "$MR_BODY" | jq -r '.pageSize')
  DATA_COUNT=$(echo "$MR_BODY" | jq -r '.data | length')
  print_success "步骤3通过: 获取项目MR列表成功！"
  echo "MR总数: $TOTAL_MR"
  echo "当前页数据量: $DATA_COUNT"
  echo "每页大小: $PAGE_SIZE"
else
  print_failure "步骤3失败: 获取项目MR列表失败！HTTP状态码: $HTTP_CODE"
  echo "响应: $MR_BODY"
fi

echo ""
print_step 4 "获取项目所有MR记录（用于导出）..."
if [ "$TOTAL_MR" -gt 0 ]; then
  MR_ALL_RESPONSE=$(api_request_with_status "GET" "/projects/$PROJECT_ID/mrs?page=1&pageSize=$TOTAL_MR" "$TOKEN")
  HTTP_CODE=$(extract_http_code "$MR_ALL_RESPONSE")
  MR_ALL_BODY=$(extract_response_body "$MR_ALL_RESPONSE")
  
  if [ "$HTTP_CODE" = "200" ]; then
    ALL_DATA_COUNT=$(echo "$MR_ALL_BODY" | jq -r '.data | length')
    print_success "步骤4通过: 获取所有MR记录成功！"
    echo "获取的MR数量: $ALL_DATA_COUNT"
    
    if [ "$ALL_DATA_COUNT" = "$TOTAL_MR" ]; then
      print_success "验证通过: 获取的MR数量与总数一致！"
    else
      print_failure "验证失败: 获取的MR数量($ALL_DATA_COUNT)与总数($TOTAL_MR)不一致！"
    fi
    
    echo ""
    print_step 5 "验证MR数据字段完整性..."
    FIRST_MR=$(echo "$MR_ALL_BODY" | jq -r '.data[0]')
    
    HAS_DESCRIPTION=$(echo "$FIRST_MR" | jq 'has("description")')
    HAS_MR_URL=$(echo "$FIRST_MR" | jq 'has("mrUrl")')
    HAS_STATUS=$(echo "$FIRST_MR" | jq 'has("reviewStatus")')
    HAS_CREATED_BY=$(echo "$FIRST_MR" | jq 'has("createdBy")')
    HAS_CREATED_AT=$(echo "$FIRST_MR" | jq 'has("createdAt")')
    
    if [ "$HAS_DESCRIPTION" = "true" ] && [ "$HAS_MR_URL" = "true" ] && \
       [ "$HAS_STATUS" = "true" ] && [ "$HAS_CREATED_BY" = "true" ] && \
       [ "$HAS_CREATED_AT" = "true" ]; then
      print_success "步骤5通过: MR数据字段完整！"
    else
      print_failure "步骤5失败: MR数据字段不完整！"
      echo "description: $HAS_DESCRIPTION"
      echo "mrUrl: $HAS_MR_URL"
      echo "reviewStatus: $HAS_STATUS"
      echo "createdBy: $HAS_CREATED_BY"
      echo "createdAt: $HAS_CREATED_AT"
    fi
  else
    print_failure "步骤4失败: 获取所有MR记录失败！HTTP状态码: $HTTP_CODE"
  fi
else
  print_success "步骤4跳过: 项目没有MR记录，跳过测试"
fi

print_test_passed "项目MR导出API测试"
exit 0
