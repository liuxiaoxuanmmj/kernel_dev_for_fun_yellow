#!/bin/bash

# 测试MR权限控制
# 验证ADMINISTRATOR可以编辑所有MR，其他用户只能编辑自己的MR

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

print_header "MR权限控制测试"

# 测试用户信息
ADMIN_USERNAME="testuser@example.com"
ADMIN_PASSWORD="test123456"
DEVELOPER_USERNAME="developer@example.com"
DEVELOPER_PASSWORD="test123456"

# 1. ADMINISTRATOR用户登录
print_step 1 "ADMINISTRATOR用户登录"
ADMIN_LOGIN=$(curl -s -X POST "$API_BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"$ADMIN_USERNAME\",\"password\":\"$ADMIN_PASSWORD\"}")

ADMIN_TOKEN=$(extract_token "$ADMIN_LOGIN")

if [ -z "$ADMIN_TOKEN" ]; then
  print_failure "ADMINISTRATOR登录失败"
  echo "$ADMIN_LOGIN"
  exit 1
fi
print_success "ADMINISTRATOR登录成功"

# 2. DEVELOPER用户登录
print_step 2 "DEVELOPER用户登录"
DEV_LOGIN=$(curl -s -X POST "$API_BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"$DEVELOPER_USERNAME\",\"password\":\"$DEVELOPER_PASSWORD\"}")

DEV_TOKEN=$(extract_token "$DEV_LOGIN")

if [ -z "$DEV_TOKEN" ]; then
  print_failure "DEVELOPER登录失败"
  echo "$DEV_LOGIN"
  exit 1
fi
print_success "DEVELOPER登录成功"

# 3. 获取用户信息
print_step 3 "获取用户信息"
ADMIN_INFO=$(api_request GET "/auth/me" "$ADMIN_TOKEN")
ADMIN_ID=$(echo "$ADMIN_INFO" | grep -o '"id":"[^"]*"' | head -1 | grep -o '"[^"]*"$' | tr -d '"')
ADMIN_ROLE=$(echo "$ADMIN_INFO" | grep -o '"role":"[^"]*"' | head -1 | grep -o '"[^"]*"$' | tr -d '"')

DEV_INFO=$(api_request GET "/auth/me" "$DEV_TOKEN")
DEV_ID=$(echo "$DEV_INFO" | grep -o '"id":"[^"]*"' | head -1 | grep -o '"[^"]*"$' | tr -d '"')
DEV_ROLE=$(echo "$DEV_INFO" | grep -o '"role":"[^"]*"' | head -1 | grep -o '"[^"]*"$' | tr -d '"')

print_success "ADMINISTRATOR ID: $ADMIN_ID, 角色: $ADMIN_ROLE"
print_success "DEVELOPER ID: $DEV_ID, 角色: $DEV_ROLE"

# 4. 获取项目列表
print_step 4 "获取项目列表"
PROJECTS_RESPONSE=$(api_request GET "/projects" "$ADMIN_TOKEN")
PROJECT_ID=$(echo "$PROJECTS_RESPONSE" | grep -o '"id":"[0-9]*"' | head -1 | sed 's/"id":"\([0-9]*\)"/\1/')

if [ -z "$PROJECT_ID" ]; then
  print_failure "获取项目ID失败"
  echo "$PROJECTS_RESPONSE"
  exit 1
fi
print_success "获取项目ID: $PROJECT_ID"

# 获取动态日期并确保排班存在
SCHEDULE_DATE=$(get_test_isolated_date "api-mr-permission")
ensure_schedule_exists "$SCHEDULE_DATE" "$ADMIN_TOKEN"
MAIN_REVIEW_DATE=$(get_main_review_date "$SCHEDULE_DATE")
print_info "使用排班日期: $SCHEDULE_DATE"

# 5. DEVELOPER创建MR
print_step 5 "DEVELOPER创建MR"
MR_URL="https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test_permission_$(date +%s)"
CREATE_RESPONSE=$(api_request POST "/mr" "$DEV_TOKEN" "{
  \"projectId\": \"$PROJECT_ID\",
  \"description\": \"DEVELOPER创建的MR - $(date +%Y%m%d%H%M%S)\",
  \"mrUrl\": \"$MR_URL\",
  \"branchIds\": [\"1\"],
  \"mrTypes\": [\"BUGFIX\"],
  \"selfTestResult\": \"自测通过\",
  \"plannedCommercialReviewDate\": \"$SCHEDULE_DATE\",
  \"plannedMainReviewDate\": \"$MAIN_REVIEW_DATE\"
}")

MR_ID=$(echo "$CREATE_RESPONSE" | grep -o '"id":"[0-9]*"' | head -1 | grep -o '[0-9]*')

if [ -z "$MR_ID" ]; then
  print_failure "创建MR失败"
  echo "$CREATE_RESPONSE"
  exit 1
fi
print_success "DEVELOPER创建MR成功，ID: $MR_ID"

# 6. 验证MR创建人
print_step 6 "验证MR创建人"
MR_DETAIL=$(api_request GET "/mr/$MR_ID" "$ADMIN_TOKEN")
CREATED_BY=$(echo "$MR_DETAIL" | grep -o '"createdBy":"[^"]*"' | head -1 | grep -o '"[^"]*"$' | tr -d '"')

if [ "$CREATED_BY" = "$DEV_ID" ]; then
  print_success "MR创建人验证通过: $CREATED_BY"
else
  print_failure "MR创建人不匹配"
  echo "期望: $DEV_ID"
  echo "实际: $CREATED_BY"
fi

# 7. 测试DEVELOPER编辑自己的MR（应该成功）
print_step 7 "测试DEVELOPER编辑自己的MR（应该成功）"
UPDATE_RESPONSE=$(api_request_with_status PUT "/mr/$MR_ID" "$DEV_TOKEN" "{
  \"description\": \"DEVELOPER编辑自己的MR - 已修改\"
}")

HTTP_CODE=$(extract_http_code "$UPDATE_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$UPDATE_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  print_success "DEVELOPER编辑自己的MR成功 (HTTP $HTTP_CODE)"
else
  print_failure "DEVELOPER编辑自己的MR失败 (HTTP $HTTP_CODE)"
  echo "$RESPONSE_BODY"
fi

# 8. 测试ADMINISTRATOR编辑其他人的MR（应该成功）
print_step 8 "测试ADMINISTRATOR编辑其他人的MR（应该成功）"
UPDATE_RESPONSE2=$(api_request_with_status PUT "/mr/$MR_ID" "$ADMIN_TOKEN" "{
  \"description\": \"ADMINISTRATOR编辑其他人的MR - 已修改\"
}")

HTTP_CODE2=$(extract_http_code "$UPDATE_RESPONSE2")
RESPONSE_BODY2=$(extract_response_body "$UPDATE_RESPONSE2")

if [ "$HTTP_CODE2" = "200" ]; then
  print_success "ADMINISTRATOR编辑其他人的MR成功 (HTTP $HTTP_CODE2)"
else
  print_failure "ADMINISTRATOR编辑其他人的MR失败 (HTTP $HTTP_CODE2)"
  echo "$RESPONSE_BODY2"
fi

# 9. 创建ADMINISTRATOR的MR
print_step 9 "创建ADMINISTRATOR的MR"
MR_URL2="https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test_admin_$(date +%s)"
CREATE_RESPONSE2=$(api_request POST "/mr" "$ADMIN_TOKEN" "{
  \"projectId\": \"$PROJECT_ID\",
  \"description\": \"ADMINISTRATOR创建的MR - $(date +%Y%m%d%H%M%S)\",
  \"mrUrl\": \"$MR_URL2\",
  \"branchIds\": [\"1\"],
  \"mrTypes\": [\"BUGFIX\"],
  \"selfTestResult\": \"自测通过\",
  \"plannedCommercialReviewDate\": \"$SCHEDULE_DATE\",
  \"plannedMainReviewDate\": \"$MAIN_REVIEW_DATE\"
}")

MR_ID2=$(echo "$CREATE_RESPONSE2" | grep -o '"id":"[0-9]*"' | head -1 | grep -o '[0-9]*')

if [ -z "$MR_ID2" ]; then
  print_failure "创建MR失败"
  echo "$CREATE_RESPONSE2"
  exit 1
fi
print_success "ADMINISTRATOR创建MR成功，ID: $MR_ID2"

# 10. 测试DEVELOPER尝试编辑ADMINISTRATOR的MR（应该失败，返回403）
print_step 10 "测试DEVELOPER尝试编辑ADMINISTRATOR的MR（应该失败）"
UPDATE_RESPONSE3=$(api_request_with_status PUT "/mr/$MR_ID2" "$DEV_TOKEN" "{
  \"description\": \"DEVELOPER尝试编辑ADMINISTRATOR的MR\"
}")

HTTP_CODE3=$(extract_http_code "$UPDATE_RESPONSE3")
RESPONSE_BODY3=$(extract_response_body "$UPDATE_RESPONSE3")

if [ "$HTTP_CODE3" = "403" ]; then
  print_success "DEVELOPER编辑ADMINISTRATOR的MR被拒绝 (HTTP $HTTP_CODE3)"
elif [ "$HTTP_CODE3" = "200" ]; then
  print_failure "DEVELOPER不应该能编辑ADMINISTRATOR的MR (HTTP $HTTP_CODE3)"
else
  print_failure "意外的HTTP状态码: $HTTP_CODE3"
  echo "$RESPONSE_BODY3"
fi

# 11. 测试DEVELOPER删除自己的MR（应该成功）
print_step 11 "测试DEVELOPER删除自己的MR（应该成功）"
DELETE_RESPONSE=$(api_request_with_status DELETE "/mr/$MR_ID" "$DEV_TOKEN" "")

HTTP_CODE4=$(extract_http_code "$DELETE_RESPONSE")

if [ "$HTTP_CODE4" = "200" ]; then
  print_success "DEVELOPER删除自己的MR成功 (HTTP $HTTP_CODE4)"
else
  print_failure "DEVELOPER删除自己的MR失败 (HTTP $HTTP_CODE4)"
fi

# 12. 创建新的MR用于测试删除权限
print_step 12 "创建新的MR用于测试删除权限"
MR_URL3="https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test_delete_$(date +%s)"
CREATE_RESPONSE3=$(api_request POST "/mr" "$DEV_TOKEN" "{
  \"projectId\": \"$PROJECT_ID\",
  \"description\": \"DEVELOPER创建的MR用于删除测试 - $(date +%Y%m%d%H%M%S)\",
  \"mrUrl\": \"$MR_URL3\",
  \"branchIds\": [\"1\"],
  \"mrTypes\": [\"BUGFIX\"],
  \"selfTestResult\": \"自测通过\",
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

# 13. 测试ADMINISTRATOR删除其他人的MR（应该成功）
print_step 13 "测试ADMINISTRATOR删除其他人的MR（应该成功）"
DELETE_RESPONSE2=$(api_request_with_status DELETE "/mr/$MR_ID3" "$ADMIN_TOKEN" "")

HTTP_CODE5=$(extract_http_code "$DELETE_RESPONSE2")

if [ "$HTTP_CODE5" = "200" ]; then
  print_success "ADMINISTRATOR删除其他人的MR成功 (HTTP $HTTP_CODE5)"
else
  print_failure "ADMINISTRATOR删除其他人的MR失败 (HTTP $HTTP_CODE5)"
fi

# 14. 创建新的MR用于测试DEVELOPER删除ADMINISTRATOR的MR
print_step 14 "创建新的MR用于测试DEVELOPER删除ADMINISTRATOR的MR"
MR_URL4="https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test_delete2_$(date +%s)"
CREATE_RESPONSE4=$(api_request POST "/mr" "$ADMIN_TOKEN" "{
  \"projectId\": \"$PROJECT_ID\",
  \"description\": \"ADMINISTRATOR创建的MR用于删除测试 - $(date +%Y%m%d%H%M%S)\",
  \"mrUrl\": \"$MR_URL4\",
  \"branchIds\": [\"1\"],
  \"mrTypes\": [\"BUGFIX\"],
  \"selfTestResult\": \"自测通过\",
  \"plannedCommercialReviewDate\": \"$SCHEDULE_DATE\",
  \"plannedMainReviewDate\": \"$MAIN_REVIEW_DATE\"
}")

MR_ID4=$(echo "$CREATE_RESPONSE4" | grep -o '"id":"[0-9]*"' | head -1 | grep -o '[0-9]*')

if [ -z "$MR_ID4" ]; then
  print_failure "创建MR失败"
  echo "$CREATE_RESPONSE4"
  exit 1
fi
print_success "创建MR成功，ID: $MR_ID4"

# 15. 测试DEVELOPER尝试删除ADMINISTRATOR的MR（应该失败，返回403）
print_step 15 "测试DEVELOPER尝试删除ADMINISTRATOR的MR（应该失败）"
DELETE_RESPONSE3=$(api_request_with_status DELETE "/mr/$MR_ID4" "$DEV_TOKEN" "")

HTTP_CODE6=$(extract_http_code "$DELETE_RESPONSE3")

if [ "$HTTP_CODE6" = "403" ]; then
  print_success "DEVELOPER删除ADMINISTRATOR的MR被拒绝 (HTTP $HTTP_CODE6)"
elif [ "$HTTP_CODE6" = "200" ]; then
  print_failure "DEVELOPER不应该能删除ADMINISTRATOR的MR (HTTP $HTTP_CODE6)"
else
  print_failure "意外的HTTP状态码: $HTTP_CODE6"
fi

# 16. 清理测试数据
print_step 16 "清理测试数据"
api_request DELETE "/mr/$MR_ID2" "$ADMIN_TOKEN" > /dev/null
api_request DELETE "/mr/$MR_ID4" "$ADMIN_TOKEN" > /dev/null
print_success "测试数据清理完成"

print_test_passed "MR权限控制测试"
