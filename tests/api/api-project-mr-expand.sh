#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: API项目MR超过10个展开功能测试"

print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: 登录失败！"
  echo "登录响应: $LOGIN_RESPONSE"
  print_test_failed "API项目MR超过10个展开功能测试"
  exit 1
fi

echo ""
print_step 2 "获取项目列表..."
PROJECTS_RESPONSE=$(api_request_with_status "GET" "/api/projects" "$TOKEN")

HTTP_CODE=$(extract_http_code "$PROJECTS_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$PROJECTS_RESPONSE")

if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤2失败: 获取项目列表失败！"
  echo "HTTP状态码: $HTTP_CODE"
  echo "响应内容: $RESPONSE_BODY"
  print_test_failed "API项目MR超过10个展开功能测试"
  exit 1
fi

print_success "步骤2通过: 成功获取项目列表！"

echo ""
print_step 3 "查找MR数量超过10个的项目..."

# 遍历所有项目，查找MR数量超过10个的项目
PROJECT_IDS=$(echo "$RESPONSE_BODY" | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
TARGET_PROJECT_ID=""
TARGET_PROJECT_NAME=""
TARGET_MR_COUNT=0

for projectId in $PROJECT_IDS; do
  echo "检查项目ID: $projectId 的MR数量..."
  MR_RESPONSE=$(api_request_with_status "GET" "/api/mr/project/$projectId" "$TOKEN")
  MR_HTTP_CODE=$(extract_http_code "$MR_RESPONSE")
  MR_RESPONSE_BODY=$(extract_response_body "$MR_RESPONSE")
  
  if [ "$MR_HTTP_CODE" = "200" ]; then
    MR_COUNT=$(echo "$MR_RESPONSE_BODY" | grep -o '"id"' | wc -l)
    echo "项目 $projectId 的MR数量: $MR_COUNT"
    
    if [ "$MR_COUNT" -gt 10 ]; then
      TARGET_PROJECT_ID="$projectId"
      TARGET_MR_COUNT="$MR_COUNT"
      # 提取项目名称
      TARGET_PROJECT_NAME=$(echo "$RESPONSE_BODY" | grep -A5 "\"id\":\"$projectId\"" | grep -o '"name":"[^"]*"' | head -1 | cut -d'"' -f4)
      print_success "找到MR数量超过10个的项目: $TARGET_PROJECT_NAME (ID: $TARGET_PROJECT_ID, MR数量: $TARGET_MR_COUNT)"
      break
    fi
  else
    echo "获取项目 $projectId 的MR列表失败，跳过..."
  fi
done

if [ -z "$TARGET_PROJECT_ID" ]; then
  print_failure "步骤3失败: 未找到MR数量超过10个的项目！"
  echo "所有项目的MR数量都不超过10个，无法测试分页功能"
  print_test_failed "API项目MR超过10个展开功能测试"
  exit 1
fi

print_success "步骤3通过: 找到目标项目！"

echo ""
print_step 4 "验证项目MR详情数据..."
MR_RESPONSE=$(api_request_with_status "GET" "/api/mr/project/$TARGET_PROJECT_ID" "$TOKEN")
MR_HTTP_CODE=$(extract_http_code "$MR_RESPONSE")
MR_RESPONSE_BODY=$(extract_response_body "$MR_RESPONSE")

if [ "$MR_HTTP_CODE" != "200" ]; then
  print_failure "步骤4失败: 获取项目MR详情失败！"
  echo "HTTP状态码: $MR_HTTP_CODE"
  print_test_failed "API项目MR超过10个展开功能测试"
  exit 1
fi

# 验证MR数据完整性
HAS_DESCRIPTION=$(echo "$MR_RESPONSE_BODY" | grep -q '"description"' && echo "true" || echo "false")
HAS_MR_URL=$(echo "$MR_RESPONSE_BODY" | grep -q '"mrUrl"' && echo "true" || echo "false")
HAS_REVIEW_STATUS=$(echo "$MR_RESPONSE_BODY" | grep -q '"reviewStatus"' && echo "true" || echo "false")
HAS_CREATED_BY=$(echo "$MR_RESPONSE_BODY" | grep -q '"createdBy"' && echo "true" || echo "false")
HAS_CREATED_AT=$(echo "$MR_RESPONSE_BODY" | grep -q '"createdAt"' && echo "true" || echo "false")

if [ "$HAS_DESCRIPTION" = "true" ] && [ "$HAS_MR_URL" = "true" ] && [ "$HAS_REVIEW_STATUS" = "true" ] && [ "$HAS_CREATED_BY" = "true" ] && [ "$HAS_CREATED_AT" = "true" ]; then
  print_success "步骤4通过: 项目MR数据完整性验证通过！"
else
  print_failure "步骤4失败: 项目MR数据不完整！"
  echo "包含description: $HAS_DESCRIPTION"
  echo "包含mrUrl: $HAS_MR_URL"
  echo "包含reviewStatus: $HAS_REVIEW_STATUS"
  echo "包含createdBy: $HAS_CREATED_BY"
  echo "包含createdAt: $HAS_CREATED_AT"
  print_test_failed "API项目MR超过10个展开功能测试"
  exit 1
fi

echo ""
print_step 5 "验证后端返回的arOrDtsNumbers字段..."
HAS_AR_OR_DTS_NUMBERS=$(echo "$MR_RESPONSE_BODY" | grep -q '"arOrDtsNumbers"' && echo "true" || echo "false")

if [ "$HAS_AR_OR_DTS_NUMBERS" = "true" ]; then
  print_success "步骤5通过: 后端返回了arOrDtsNumbers字段！"
else
  print_failure "步骤5失败: 后端未返回arOrDtsNumbers字段！"
  echo "这将导致前端MR详情展开功能异常"
  print_test_failed "API项目MR超过10个展开功能测试"
  exit 1
fi

print_test_passed "API项目MR超过10个展开功能测试"
echo ""
echo "测试总结："
echo "- 找到MR数量超过10个的项目: $TARGET_PROJECT_NAME (ID: $TARGET_PROJECT_ID)"
echo "- 项目MR数量: $TARGET_MR_COUNT"
echo "- 后端API返回数据完整，包含所有必要字段"
echo "- 前端应该能够正确展开并显示MR详情列表"
echo "- 分页功能应该正常工作"
echo ""
echo "💡 提示：请在浏览器中访问 http://localhost:8080/projects 页面"
echo "💡 找到项目 '$TARGET_PROJECT_NAME'，点击MR数量按钮验证展开功能"
echo "💡 验证分页组件是否正常显示，以及MR详情是否正确展示"

exit 0
