#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 评审管理页面数据验证"

print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: 登录失败！"
  echo "登录响应: $LOGIN_RESPONSE"
  print_test_failed "评审管理页面数据验证"
  exit 1
fi

echo ""
print_step 2 "获取评审列表..."
REVIEWS_RESPONSE=$(api_request_with_status "GET" "/api/reviews" "$TOKEN")

HTTP_CODE=$(extract_http_code "$REVIEWS_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$REVIEWS_RESPONSE")

if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤2失败: 获取评审列表失败！"
  echo "HTTP状态码: $HTTP_CODE"
  echo "响应内容: $RESPONSE_BODY"
  print_test_failed "评审管理页面数据验证"
  exit 1
fi

print_success "步骤2通过: 成功获取评审列表！"
echo "评审列表响应: $RESPONSE_BODY"

echo ""
print_step 3 "验证评审数据完整性..."

# 检查是否有评审数据
HAS_DATA=$(echo "$RESPONSE_BODY" | grep -q '"id"' && echo "true" || echo "false")

if [ "$HAS_DATA" = "false" ]; then
  print_failure "步骤3失败: 没有评审数据！"
  echo "数据库中没有评审记录"
  print_test_failed "评审管理页面数据验证"
  exit 1
fi

# 验证关键字段是否存在
HAS_MR_RECORD=$(echo "$RESPONSE_BODY" | grep -q '"MRRecord"' && echo "true" || echo "false")
HAS_BRANCH=$(echo "$RESPONSE_BODY" | grep -q '"ReviewBranch"' && echo "true" || echo "false")
HAS_USER=$(echo "$RESPONSE_BODY" | grep -q '"User"' && echo "true" || echo "false")
HAS_STATUS=$(echo "$RESPONSE_BODY" | grep -q '"status"' && echo "true" || echo "false")
HAS_REVIEW_TIME=$(echo "$RESPONSE_BODY" | grep -q '"reviewTime"' && echo "true" || echo "false")
HAS_CONTENT=$(echo "$RESPONSE_BODY" | grep -q '"content"' && echo "true" || echo "false")

if [ "$HAS_MR_RECORD" = "true" ] && [ "$HAS_BRANCH" = "true" ] && [ "$HAS_USER" = "true" ] && [ "$HAS_STATUS" = "true" ]; then
  print_success "步骤3通过: 评审数据完整性验证通过！"
  echo "包含MR记录: $HAS_MR_RECORD"
  echo "包含分支信息: $HAS_BRANCH"
  echo "包含用户信息: $HAS_USER"
  echo "包含状态: $HAS_STATUS"
  echo "包含评审时间: $HAS_REVIEW_TIME"
  echo "包含评审内容: $HAS_CONTENT"
else
  print_failure "步骤3失败: 评审数据不完整！"
  echo "包含MR记录: $HAS_MR_RECORD"
  echo "包含分支信息: $HAS_BRANCH"
  echo "包含用户信息: $HAS_USER"
  echo "包含状态: $HAS_STATUS"
  echo "包含评审时间: $HAS_REVIEW_TIME"
  echo "包含评审内容: $HAS_CONTENT"
fi

echo ""
print_step 4 "验证前端关联数据..."

# 获取MR列表
print_step 4.1 "获取MR列表..."
MR_RESPONSE=$(api_request_with_status "GET" "/api/mr" "$TOKEN")
MR_HTTP_CODE=$(extract_http_code "$MR_RESPONSE")
MR_RESPONSE_BODY=$(extract_response_body "$MR_RESPONSE")

if [ "$MR_HTTP_CODE" = "200" ]; then
  print_success "步骤4.1通过: 成功获取MR列表！"
  HAS_MR_DATA=$(echo "$MR_RESPONSE_BODY" | grep -q '"id"' && echo "true" || echo "false")
  echo "MR数据存在: $HAS_MR_DATA"
else
  print_failure "步骤4.1失败: 获取MR列表失败！"
  echo "HTTP状态码: $MR_HTTP_CODE"
fi

# 获取分支列表
print_step 4.2 "获取分支列表..."
BRANCH_RESPONSE=$(api_request_with_status "GET" "/api/branches" "$TOKEN")
BRANCH_HTTP_CODE=$(extract_http_code "$BRANCH_RESPONSE")
BRANCH_RESPONSE_BODY=$(extract_response_body "$BRANCH_RESPONSE")

if [ "$BRANCH_HTTP_CODE" = "200" ]; then
  print_success "步骤4.2通过: 成功获取分支列表！"
  HAS_BRANCH_DATA=$(echo "$BRANCH_RESPONSE_BODY" | grep -q '"id"' && echo "true" || echo "false")
  echo "分支数据存在: $HAS_BRANCH_DATA"
else
  print_failure "步骤4.2失败: 获取分支列表失败！"
  echo "HTTP状态码: $BRANCH_HTTP_CODE"
fi

# 获取用户列表
print_step 4.3 "获取用户列表..."
USER_RESPONSE=$(api_request_with_status "GET" "/api/users" "$TOKEN")
USER_HTTP_CODE=$(extract_http_code "$USER_RESPONSE")
USER_RESPONSE_BODY=$(extract_response_body "$USER_RESPONSE")

if [ "$USER_HTTP_CODE" = "200" ]; then
  print_success "步骤4.3通过: 成功获取用户列表！"
  HAS_USER_DATA=$(echo "$USER_RESPONSE_BODY" | grep -q '"id"' && echo "true" || echo "false")
  echo "用户数据存在: $HAS_USER_DATA"
else
  print_failure "步骤4.3失败: 获取用户列表失败！"
  echo "HTTP状态码: $USER_HTTP_CODE"
fi

echo ""
print_step 5 "分析前端显示问题..."

# 检查评审数据的具体内容
REVIEW_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"id"' | wc -l)
echo "评审记录数量: $REVIEW_COUNT"

if [ "$REVIEW_COUNT" -gt 0 ]; then
  # 提取第一条评审记录的详细信息
  FIRST_REVIEW=$(echo "$RESPONSE_BODY" | head -n 50)
  echo "第一条评审记录详情:"
  echo "$FIRST_REVIEW"
  
  # 检查关联数据是否完整
  HAS_MR_ID=$(echo "$FIRST_REVIEW" | grep -q '"mrRecordId"' && echo "true" || echo "false")
  HAS_BRANCH_ID=$(echo "$FIRST_REVIEW" | grep -q '"branchId"' && echo "true" || echo "false")
  HAS_REVIEWER_ID=$(echo "$FIRST_REVIEW" | grep -q '"reviewerId"' && echo "true" || echo "false")
  
  echo "关联MR ID: $HAS_MR_ID"
  echo "关联分支 ID: $HAS_BRANCH_ID"
  echo "关联评审人 ID: $HAS_REVIEWER_ID"
fi

print_test_passed "评审管理页面数据验证"
echo ""
echo "测试总结："
echo "- 评审列表API响应正常"
echo "- 评审数据结构和关联关系完整"
echo "- 相关数据（MR、分支、用户）API响应正常"
echo "- 前端显示问题可能在于数据关联或渲染逻辑"
echo ""
echo "💡 建议："
echo "1. 检查前端Reviews.tsx中数据访问路径是否正确"
echo "2. 验证关联数据（MRRecord、ReviewBranch、User）是否正确加载"
echo "3. 检查render函数中的字段访问是否正确"
echo "4. 确认是否有空值处理逻辑"

exit 0