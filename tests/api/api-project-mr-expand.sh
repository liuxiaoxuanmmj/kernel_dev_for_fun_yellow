#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: API项目MR超过10个展开功能测试"

print_step 1 "登录获取Token..."
TOKEN=$(ensure_user_and_login "testuser@example.com" "test123456" "testuser" "ADMINISTRATOR")

if [ -z "$TOKEN" ]; then
  print_failure "步骤1失败: 登录失败！"
  print_test_failed "API项目MR超过10个展开功能测试"
  exit 1
fi

echo ""
print_step 2 "准备测试数据..."
PROJECT_ID=$(ensure_test_project "$TOKEN")
ensure_test_branches "$TOKEN"
ensure_test_group "$TOKEN" > /dev/null

print_success "步骤2通过: 成功准备测试数据！"

echo ""
print_step 3 "创建测试MR数据（超过10个）..."
SCHEDULE_DATE=$(get_test_isolated_date "api-project-mr-expand")
ensure_schedule_exists "$SCHEDULE_DATE" "$TOKEN"
MAIN_REVIEW_DATE=$(get_main_review_date "$SCHEDULE_DATE")

MR_IDS=()
for i in {1..15}; do
  MR_URL=$(generate_valid_mr_url "expand$i")
  CREATE_RESPONSE=$(api_request POST "/mr" "$TOKEN" "{
    \"projectId\": \"$PROJECT_ID\",
    \"description\": \"测试MR展开功能-$i-$(date +%Y%m%d%H%M%S)\",
    \"mrUrl\": \"$MR_URL\",
    \"mrTypes\": [\"BUGFIX\"],
    \"selfTestResult\": \"自测通过\",
    \"plannedCommercialReviewDate\": \"$SCHEDULE_DATE\",
    \"plannedMainReviewDate\": \"$MAIN_REVIEW_DATE\"
  }")
  MR_ID=$(echo "$CREATE_RESPONSE" | grep -o '"id":"[0-9]*"' | head -1 | grep -o '[0-9]*')
  if [ -n "$MR_ID" ]; then
    MR_IDS+=("$MR_ID")
  fi
done

if [ ${#MR_IDS[@]} -lt 10 ]; then
  print_failure "步骤3失败: 创建的MR数量不足！"
  print_test_failed "API项目MR超过10个展开功能测试"
  exit 1
fi

print_success "步骤3通过: 成功创建${#MR_IDS[@]}个MR！"

echo ""
print_step 4 "验证项目MR详情数据..."
MR_RESPONSE=$(api_request_with_status "GET" "/mr/project/$PROJECT_ID" "$TOKEN")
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
print_step 5 "验证MR数量..."
MR_COUNT=$(echo "$MR_RESPONSE_BODY" | grep -o '"id"' | wc -l)

if [ "$MR_COUNT" -ge 10 ]; then
  print_success "步骤5通过: MR数量验证通过（$MR_COUNT个MR）！"
else
  print_failure "步骤5失败: MR数量不足！"
  print_test_failed "API项目MR超过10个展开功能测试"
  exit 1
fi

echo ""
print_step 6 "清理测试数据..."
for mr_id in "${MR_IDS[@]}"; do
  delete_test_mr "$mr_id" "$TOKEN" 2>/dev/null || true
done
print_success "步骤6通过: 测试数据清理完成！"

print_test_passed "API项目MR超过10个展开功能测试"
exit 0
