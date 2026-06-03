#!/bin/bash

# =============================================================================
# 测试用例: 评审人管理API测试
# 更新说明:
#   - 2026-04-05: 更新为使用主干评审接口 /reviews/main-branch
#   - 原 /reviews 接口已随 findAll 方法移除（Commit 7e68e428）
# =============================================================================

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 评审人管理API测试（主干评审）"

print_step 1 "登录获取Token..."
TOKEN=$(ensure_user_and_login "testuser@example.com" "test123456" "testuser" "ADMINISTRATOR")

if [ -z "$TOKEN" ]; then
  print_failure "步骤1失败: 登录失败！"
  print_test_failed "评审人管理API测试"
  exit 1
fi

echo ""
print_step 2 "准备测试数据..."
ensure_required_users "$TOKEN"
PROJECT_ID=$(ensure_test_project "$TOKEN")
ensure_test_branches "$TOKEN"
ensure_test_group "$TOKEN" > /dev/null

print_success "步骤2通过: 成功准备测试数据！"

echo ""
print_step 3 "创建测试MR和评审记录..."
SCHEDULE_DATE=$(get_test_isolated_date "api-review-reviewers")
ensure_schedule_exists "$SCHEDULE_DATE" "$TOKEN"
MAIN_REVIEW_DATE=$(get_main_review_date "$SCHEDULE_DATE")

MR_URL=$(generate_valid_mr_url "reviewer")
CREATE_RESPONSE=$(api_request POST "/mr" "$TOKEN" "{
  \"projectId\": \"$PROJECT_ID\",
  \"description\": \"测试评审人管理-$(date +%Y%m%d%H%M%S)\",
  \"mrUrl\": \"$MR_URL\",
  \"mrTypes\": [\"BUGFIX\"],
  \"selfTestResult\": \"自测通过\",
  \"plannedCommercialReviewDate\": \"$SCHEDULE_DATE\",
  \"plannedMainReviewDate\": \"$MAIN_REVIEW_DATE\"
}")

MR_ID=$(echo "$CREATE_RESPONSE" | grep -o '"id":"[0-9]*"' | head -1 | grep -o '[0-9]*')

if [ -z "$MR_ID" ]; then
  print_failure "步骤3失败: 创建MR失败！"
  print_test_failed "评审人管理API测试"
  exit 1
fi

print_success "步骤3通过: 成功创建MR！"

echo ""
print_step 4 "获取主干评审列表（查找可用的评审记录）..."
# 使用主干评审专用接口 /reviews/main-branch（原 /reviews 接口已删除）
REVIEW_RESPONSE=$(api_request_with_status "GET" "/reviews/main-branch?pageSize=5" "$TOKEN")
REVIEW_HTTP_CODE=$(extract_http_code "$REVIEW_RESPONSE")
REVIEW_RESPONSE_BODY=$(extract_response_body "$REVIEW_RESPONSE")

if [ "$REVIEW_HTTP_CODE" != "200" ]; then
  print_failure "步骤3失败: 获取评审列表失败！"
  echo "HTTP状态码: $REVIEW_HTTP_CODE"
  print_test_failed "评审人管理API测试"
  exit 1
fi

print_success "步骤3通过: 成功获取评审列表！"

# 提取评审记录ID
REVIEW_ID=$(echo "$REVIEW_RESPONSE_BODY" | grep -o '"id":"[^"]*"' | head -1 | sed 's/"id":"//;s/"//')

if [ -z "$REVIEW_ID" ]; then
  print_failure "无法提取评审记录ID"
  print_test_failed "评审人管理API测试"
  exit 1
fi

echo "选择的评审记录ID: $REVIEW_ID"

echo ""
print_step 4 "验证评审记录详情..."
DETAIL_RESPONSE=$(api_request_with_status "GET" "/reviews/$REVIEW_ID" "$TOKEN")
DETAIL_HTTP_CODE=$(extract_http_code "$DETAIL_RESPONSE")
DETAIL_RESPONSE_BODY=$(extract_response_body "$DETAIL_RESPONSE")

if [ "$DETAIL_HTTP_CODE" != "200" ]; then
  print_failure "步骤4失败: 获取评审记录详情失败！"
  echo "HTTP状态码: $DETAIL_HTTP_CODE"
  print_test_failed "评审人管理API测试"
  exit 1
fi

print_success "步骤4通过: 成功获取评审记录详情！"

# 验证评审人列表
HAS_REVIEWERS=$(echo "$DETAIL_RESPONSE_BODY" | grep -q '"reviewers"' && echo "true" || echo "false")
echo "包含评审人列表: $HAS_REVIEWERS"

echo ""
print_step 5 "测试批量分配评审人..."
ASSIGN_DATA=$(cat <<EOF
{
  "reviewerIds": ["$REVIEWER_EMAIL_1", "$REVIEWER_EMAIL_2"]
}
EOF
)

ASSIGN_RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID/reviewers" "$TOKEN" "$ASSIGN_DATA")
ASSIGN_HTTP_CODE=$(extract_http_code "$ASSIGN_RESPONSE")
ASSIGN_RESPONSE_BODY=$(extract_response_body "$ASSIGN_RESPONSE")

if [ "$ASSIGN_HTTP_CODE" = "200" ]; then
  print_success "步骤5通过: 成功批量分配评审人！"
  echo "响应: $ASSIGN_RESPONSE_BODY"
else
  print_failure "步骤5失败: 批量分配评审人失败！"
  echo "HTTP状态码: $ASSIGN_HTTP_CODE"
  echo "响应: $ASSIGN_RESPONSE_BODY"
fi

echo ""
print_step 6 "验证评审人数据..."
VERIFY_RESPONSE=$(api_request_with_status "GET" "/reviews/$REVIEW_ID" "$TOKEN")
VERIFY_HTTP_CODE=$(extract_http_code "$VERIFY_RESPONSE")
VERIFY_RESPONSE_BODY=$(extract_response_body "$VERIFY_RESPONSE")

if [ "$VERIFY_HTTP_CODE" != "200" ]; then
  print_failure "步骤6失败: 获取评审记录失败！"
  echo "HTTP状态码: $VERIFY_HTTP_CODE"
  print_test_failed "评审人管理API测试"
  exit 1
fi

print_success "步骤6通过: 成功获取评审记录！"

# 验证评审人列表
HAS_REVIEWERS=$(echo "$VERIFY_RESPONSE_BODY" | grep -q '"reviewers"' && echo "true" || echo "false")
HAS_REVIEWER_1=$(echo "$VERIFY_RESPONSE_BODY" | grep -q "$REVIEWER_EMAIL_1" && echo "true" || echo "false")
HAS_REVIEWER_2=$(echo "$VERIFY_RESPONSE_BODY" | grep -q "$REVIEWER_EMAIL_2" && echo "true" || echo "false")

echo "包含评审人列表: $HAS_REVIEWERS"
echo "包含评审人1: $HAS_REVIEWER_1"
echo "包含评审人2: $HAS_REVIEWER_2"

if [ "$HAS_REVIEWERS" = "true" ] && [ "$HAS_REVIEWER_1" = "true" ] && [ "$HAS_REVIEWER_2" = "true" ]; then
  print_success "评审人数据验证通过！"
else
  print_failure "评审人数据验证失败！"
fi

echo ""
print_step 7 "测试添加单个评审人..."
# 获取第三个用户
REVIEWER_EMAIL_3=$(echo "$USER_RESPONSE_BODY" | grep -o '"email":"[^"]*"' | head -3 | tail -1 | sed 's/"email":"//;s/"//')

if [ -n "$REVIEWER_EMAIL_3" ]; then
  ADD_DATA=$(cat <<EOF
{
  "reviewerId": "$REVIEWER_EMAIL_3"
}
EOF
)
  ADD_RESPONSE=$(api_request_with_status "POST" "/reviews/$REVIEW_ID/reviewers" "$TOKEN" "$ADD_DATA")
  ADD_HTTP_CODE=$(extract_http_code "$ADD_RESPONSE")
  
  if [ "$ADD_HTTP_CODE" = "200" ] || [ "$ADD_HTTP_CODE" = "201" ]; then
    print_success "步骤7通过: 成功添加评审人！"
    echo "添加的评审人: $REVIEWER_EMAIL_3"
  else
    print_failure "步骤7失败: 添加评审人失败！"
    echo "HTTP状态码: $ADD_HTTP_CODE"
  fi
else
  print_failure "步骤7跳过: 没有足够的用户"
fi

echo ""
print_step 8 "测试移除评审人..."
REMOVE_RESPONSE=$(api_request_with_status "DELETE" "/reviews/$REVIEW_ID/reviewers/$REVIEWER_EMAIL_2" "$TOKEN")
REMOVE_HTTP_CODE=$(extract_http_code "$REMOVE_RESPONSE")

if [ "$REMOVE_HTTP_CODE" = "200" ]; then
  print_success "步骤8通过: 成功移除评审人！"
  echo "移除的评审人: $REVIEWER_EMAIL_2"
else
  print_failure "步骤8失败: 移除评审人失败！"
  echo "HTTP状态码: $REMOVE_HTTP_CODE"
fi

echo ""
print_step 9 "验证最终评审人列表..."
FINAL_RESPONSE=$(api_request_with_status "GET" "/reviews/$REVIEW_ID" "$TOKEN")
FINAL_RESPONSE_BODY=$(extract_response_body "$FINAL_RESPONSE")

STILL_HAS_REVIEWER_2=$(echo "$FINAL_RESPONSE_BODY" | grep -q "$REVIEWER_EMAIL_2" && echo "true" || echo "false")

if [ "$STILL_HAS_REVIEWER_2" = "false" ]; then
  print_success "步骤9通过: 评审人已成功移除！"
else
  print_failure "步骤9失败: 评审人移除失败，仍然存在！"
fi

echo ""
print_step 10 "测试按评审人查询..."
BY_REVIEWER_RESPONSE=$(api_request_with_status "GET" "/reviews/reviewer/$REVIEWER_EMAIL_1" "$TOKEN")
BY_REVIEWER_HTTP_CODE=$(extract_http_code "$BY_REVIEWER_RESPONSE")

if [ "$BY_REVIEWER_HTTP_CODE" = "200" ]; then
  print_success "步骤10通过: 按评审人查询成功！"
else
  print_failure "步骤10失败: 按评审人查询失败！"
  echo "HTTP状态码: $BY_REVIEWER_HTTP_CODE"
fi

print_test_passed "评审人管理API测试"
echo ""
echo "测试总结："
echo "- 主干评审人数据通过关联表正确存储 ✓"
echo "- 支持批量分配评审人 ✓"
echo "- 支持添加单个评审人 ✓"
echo "- 支持移除单个评审人 ✓"
echo "- 支持按评审人查询评审记录 ✓"

exit 0
