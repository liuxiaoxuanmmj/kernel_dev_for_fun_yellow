#!/bin/bash

# 测试MR影响因素输入框修复
# 验证兼容性和一致性输入框不再重复显示

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

print_header "MR影响因素输入框修复测试"

# 测试用户信息
TEST_USERNAME="testuser@example.com"
TEST_PASSWORD="test123456"

# 1. 登录获取Token
print_step 1 "登录获取Token"
LOGIN_RESPONSE=$(curl -s -X POST "$API_BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"$TEST_USERNAME\",\"password\":\"$TEST_PASSWORD\"}")

TOKEN=$(extract_token "$LOGIN_RESPONSE")

if [ -z "$TOKEN" ]; then
  print_failure "登录失败"
  echo "$LOGIN_RESPONSE"
  exit 1
fi
print_success "登录成功"

# 2. 获取项目列表
print_step 2 "获取项目列表"
PROJECTS_RESPONSE=$(api_request GET "/projects" "$TOKEN")
PROJECT_ID=$(echo "$PROJECTS_RESPONSE" | grep -o '"id":"[0-9]*"' | head -1 | sed 's/"id":"\([0-9]*\)"/\1/')

if [ -z "$PROJECT_ID" ]; then
  print_failure "获取项目ID失败"
  echo "$PROJECTS_RESPONSE"
  exit 1
fi
print_success "获取项目ID: $PROJECT_ID"

# 获取动态日期并确保排班存在
SCHEDULE_DATE=$(get_test_isolated_date "api-mr-impact-factors-fix")
ensure_schedule_exists "$SCHEDULE_DATE" "$TOKEN"
MAIN_REVIEW_DATE=$(get_main_review_date "$SCHEDULE_DATE")
print_info "使用排班日期: $SCHEDULE_DATE"

# 3. 创建MR - 测试兼容性影响因素
print_step 3 "创建MR - 测试兼容性影响因素"
MR_URL="https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test_compatibility_$(date +%s)"
CREATE_RESPONSE=$(api_request POST "/mr" "$TOKEN" "{
  \"projectId\": \"$PROJECT_ID\",
  \"description\": \"测试兼容性影响因素 - $(date +%Y%m%d%H%M%S)\",
  \"mrUrl\": \"$MR_URL\",
  \"branchIds\": [\"1\"],
  \"mrTypes\": [\"BUGFIX\"],
  \"selfTestResult\": \"自测通过\",
  \"impactFactors\": [\"COMPATIBILITY\"],
  \"compatibilityImpact\": \"测试兼容性影响描述\",
  \"plannedCommercialReviewDate\": \"$SCHEDULE_DATE\",
  \"plannedMainReviewDate\": \"$MAIN_REVIEW_DATE\"
}")

MR_ID=$(echo "$CREATE_RESPONSE" | grep -o '"id":"[0-9]*"' | head -1 | grep -o '[0-9]*')

if [ -z "$MR_ID" ]; then
  print_failure "创建MR失败"
  echo "$CREATE_RESPONSE"
  exit 1
fi
print_success "创建MR成功，ID: $MR_ID"

# 4. 查询MR验证兼容性影响因素
print_step 4 "查询MR验证兼容性影响因素"
MR_DETAIL=$(api_request GET "/mr/$MR_ID" "$TOKEN")

COMPATIBILITY_IMPACT=$(echo "$MR_DETAIL" | grep -o '"compatibilityImpact":"[^"]*"' | grep -o '"[^"]*"$' | tr -d '"')

if [ "$COMPATIBILITY_IMPACT" = "测试兼容性影响描述" ]; then
  print_success "兼容性影响因素验证通过"
else
  print_failure "兼容性影响因素验证失败"
  echo "期望: 测试兼容性影响描述"
  echo "实际: $COMPATIBILITY_IMPACT"
fi

# 5. 创建MR - 测试一致性影响因素
print_step 5 "创建MR - 测试一致性影响因素"
MR_URL2="https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test_consistency_$(date +%s)"
CREATE_RESPONSE2=$(api_request POST "/mr" "$TOKEN" "{
  \"projectId\": \"$PROJECT_ID\",
  \"description\": \"测试一致性影响因素 - $(date +%Y%m%d%H%M%S)\",
  \"mrUrl\": \"$MR_URL2\",
  \"branchIds\": [\"1\"],
  \"mrTypes\": [\"BUGFIX\"],
  \"selfTestResult\": \"自测通过\",
  \"impactFactors\": [\"CONSISTENCY\"],
  \"consistencyImpact\": \"测试一致性影响描述\",
  \"plannedCommercialReviewDate\": \"$SCHEDULE_DATE\",
  \"plannedMainReviewDate\": \"$MAIN_REVIEW_DATE\"
}")

MR_ID2=$(echo "$CREATE_RESPONSE2" | grep -o '"id":"[0-9]*"' | head -1 | grep -o '[0-9]*')

if [ -z "$MR_ID2" ]; then
  print_failure "创建MR失败"
  echo "$CREATE_RESPONSE2"
  exit 1
fi
print_success "创建MR成功，ID: $MR_ID2"

# 6. 查询MR验证一致性影响因素
print_step 6 "查询MR验证一致性影响因素"
MR_DETAIL2=$(api_request GET "/mr/$MR_ID2" "$TOKEN")

CONSISTENCY_IMPACT=$(echo "$MR_DETAIL2" | grep -o '"consistencyImpact":"[^"]*"' | grep -o '"[^"]*"$' | tr -d '"')

if [ "$CONSISTENCY_IMPACT" = "测试一致性影响描述" ]; then
  print_success "一致性影响因素验证通过"
else
  print_failure "一致性影响因素验证失败"
  echo "期望: 测试一致性影响描述"
  echo "实际: $CONSISTENCY_IMPACT"
fi

# 7. 创建MR - 测试多个影响因素
print_step 7 "创建MR - 测试多个影响因素"
MR_URL3="https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test_multi_$(date +%s)"
CREATE_RESPONSE3=$(api_request POST "/mr" "$TOKEN" "{
  \"projectId\": \"$PROJECT_ID\",
  \"description\": \"测试多个影响因素 - $(date +%Y%m%d%H%M%S)\",
  \"mrUrl\": \"$MR_URL3\",
  \"branchIds\": [\"1\"],
  \"mrTypes\": [\"BUGFIX\"],
  \"selfTestResult\": \"自测通过\",
  \"impactFactors\": [\"COMPATIBILITY\", \"CONSISTENCY\", \"PERFORMANCE\"],
  \"compatibilityImpact\": \"兼容性影响\",
  \"consistencyImpact\": \"一致性影响\",
  \"performanceImpact\": \"性能影响\",
  \"plannedCommercialReviewDate\": \"$SCHEDULE_DATE\",
  \"plannedMainReviewDate\": \"$MAIN_REVIEW_DATE\"
}")

MR_ID3=$(echo "$CREATE_RESPONSE3" | grep -o '"id":"[0-9]*"' | head -1 | grep -o '[0-9]*')

if [ -z "$MR_ID3" ]; then
  print_failure "创建MR失败"
  echo "$CREATE_RESPONSE3"
  exit 1
fi
print_success "创建MR成功，ID: $MR_ID3"

# 8. 验证多个影响因素
print_step 8 "验证多个影响因素"
MR_DETAIL3=$(api_request GET "/mr/$MR_ID3" "$TOKEN")

COMPATIBILITY_IMPACT3=$(echo "$MR_DETAIL3" | grep -o '"compatibilityImpact":"[^"]*"' | grep -o '"[^"]*"$' | tr -d '"')
CONSISTENCY_IMPACT3=$(echo "$MR_DETAIL3" | grep -o '"consistencyImpact":"[^"]*"' | grep -o '"[^"]*"$' | tr -d '"')
PERFORMANCE_IMPACT3=$(echo "$MR_DETAIL3" | grep -o '"performanceImpact":"[^"]*"' | grep -o '"[^"]*"$' | tr -d '"')

if [ "$COMPATIBILITY_IMPACT3" = "兼容性影响" ] && [ "$CONSISTENCY_IMPACT3" = "一致性影响" ] && [ "$PERFORMANCE_IMPACT3" = "性能影响" ]; then
  print_success "多个影响因素验证通过"
else
  print_failure "多个影响因素验证失败"
  echo "兼容性: $COMPATIBILITY_IMPACT3"
  echo "一致性: $CONSISTENCY_IMPACT3"
  echo "性能: $PERFORMANCE_IMPACT3"
fi

# 9. 清理测试数据
print_step 9 "清理测试数据"
api_request DELETE "/mr/$MR_ID" "$TOKEN" > /dev/null
api_request DELETE "/mr/$MR_ID2" "$TOKEN" > /dev/null
api_request DELETE "/mr/$MR_ID3" "$TOKEN" > /dev/null
print_success "测试数据清理完成"

print_test_passed "MR影响因素输入框修复测试"
