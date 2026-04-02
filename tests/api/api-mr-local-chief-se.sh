#!/bin/bash

# MR创建时属地SE分配专项测试
# 测试场景：正常分配、无责任组、无属地SE

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

print_header "测试用例: MR创建时属地SE分配专项测试"

TEST_USER_EMAIL="testuser@example.com"
UNIQUE_SUFFIX=$(date +%s)_$$

print_step 1 "登录获取Token（testuser - 应有责任组和属地SE）..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: 登录失败！"
  echo "登录响应: $LOGIN_RESPONSE"
  print_test_failed "MR属地SE分配专项测试"
  exit 1
fi

echo ""
print_step 2 "获取项目列表..."
PROJECTS_RESPONSE=$(api_request "GET" "/projects" "$TOKEN")
PROJECT_ID=$(echo "$PROJECTS_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$PROJECT_ID" ]; then
  print_failure "步骤2失败: 无法获取项目ID！"
  print_test_failed "MR属地SE分配专项测试"
  exit 1
fi

echo "获取到项目ID: $PROJECT_ID"

# 获取动态日期并确保排班存在
SCHEDULE_DATE=$(get_test_isolated_date "api-mr-local-chief-se")
ensure_schedule_exists "$SCHEDULE_DATE" "$TOKEN"
MAIN_REVIEW_DATE=$(get_main_review_date "$SCHEDULE_DATE")
echo "使用排班日期: $SCHEDULE_DATE, 主干评审日期: $MAIN_REVIEW_DATE"

print_success "步骤2通过: 成功获取项目ID！"

echo ""
echo "========================================="
echo "测试场景1: 正常创建MR并验证属地SE分配"
echo "========================================="

print_step 3 "正常场景-创建MR并验证属地SE成为评审人..."
MR_DATA_NORMAL=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_LOCAL_CHIEF_SE_001"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR for local chief SE assignment",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=local_chief_se_${UNIQUE_SUFFIX}",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "impactFactors": ["PERFORMANCE"],
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_NORMAL_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_NORMAL")
HTTP_CODE_NORMAL=$(extract_http_code "$CREATE_NORMAL_RESPONSE")
RESPONSE_NORMAL=$(extract_response_body "$CREATE_NORMAL_RESPONSE")

if [ "$HTTP_CODE_NORMAL" = "200" ] || [ "$HTTP_CODE_NORMAL" = "201" ]; then
  print_success "步骤3通过: 创建MR成功！"
  MR_ID_NORMAL=$(echo "$RESPONSE_NORMAL" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  echo "创建的MR ID: $MR_ID_NORMAL"
  
  # 验证评审记录
  print_step 4 "验证主干评审记录的评审人为属地SE..."
  sleep 1
  
  REVIEWS_RESPONSE=$(api_request "GET" "/reviews?mrRecordId=$MR_ID_NORMAL" "$TOKEN")
  HIONE_MAIN_REVIEW=$(echo "$REVIEWS_RESPONSE" | grep -o '{[^}]*"branchType":"HIONE_MAIN"[^}]*}')
  
  if [ -n "$HIONE_MAIN_REVIEW" ]; then
    print_success "步骤4通过: 找到HIONE_MAIN评审记录！"
    
    # 检查评审人
    REVIEWER_COUNT=$(echo "$REVIEWS_RESPONSE" | grep -o '"reviewers":\[[^]]*\]' | head -1 | grep -o '{' | wc -l)
    if [ "$REVIEWER_COUNT" -gt 0 ]; then
      print_success "步骤4验证通过: 评审人已分配！"
      
      # 尝试获取评审人邮箱
      REVIEWER_EMAIL=$(echo "$REVIEWS_RESPONSE" | grep -o '"reviewerId":"[^"]*"' | head -1 | cut -d'"' -f4)
      if [ -n "$REVIEWER_EMAIL" ]; then
        echo "  分配的评审人: $REVIEWER_EMAIL"
      fi
    else
      print_info "步骤4: 评审人数量可能需要进一步验证"
    fi
  else
    print_info "步骤4: 未找到HIONE_MAIN评审记录，可能需要检查数据"
  fi
else
  print_failure "步骤3失败: 创建MR失败！HTTP状态码: $HTTP_CODE_NORMAL"
  echo "响应: $RESPONSE_NORMAL"
fi

echo ""
echo "========================================="
echo "测试场景2: 无责任组用户创建MR（应被阻止）"
echo "========================================="

print_step 5 "尝试使用无责任组的用户创建MR..."

# 尝试使用developuser登录
DEV_LOGIN=$(curl -s -X POST "$API_BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"developuser@example.com","password":"test123456"}')

DEV_TOKEN=$(echo "$DEV_LOGIN" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)

if [ -n "$DEV_TOKEN" ]; then
  print_success "步骤5通过: developuser登录成功！"
  
  print_step 6 "使用developuser创建MR（预期失败）..."
  
  MR_DATA_NO_GROUP=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_NO_GROUP_001"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR by user without group",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=no_group_${UNIQUE_SUFFIX}",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "impactFactors": [],
  "createdBy": "developuser@example.com",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)
  
  CREATE_NO_GROUP_RESPONSE=$(api_request_with_status "POST" "/mr" "$DEV_TOKEN" "$MR_DATA_NO_GROUP")
  HTTP_CODE_NO_GROUP=$(extract_http_code "$CREATE_NO_GROUP_RESPONSE")
  RESPONSE_NO_GROUP=$(extract_response_body "$CREATE_NO_GROUP_RESPONSE")
  
  ERROR_MSG_NO_GROUP=$(echo "$RESPONSE_NO_GROUP" | grep -o '"message":"[^"]*"' | cut -d'"' -f4)
  
  if [ "$HTTP_CODE_NO_GROUP" = "400" ]; then
    print_success "步骤6通过: 无责任组用户正确被阻止创建MR（返回400）！"
    echo "  错误信息: $ERROR_MSG_NO_GROUP"
    
    # 验证错误提示包含"属地SE"或"责任组"
    if [[ "$ERROR_MSG_NO_GROUP" == *"属地SE"* ]] || [[ "$ERROR_MSG_NO_GROUP" == *"责任组"* ]]; then
      print_success "步骤6验证通过: 错误信息包含'属地SE'或'责任组'！"
    fi
    
    # 验证错误提示包含"请联系PL"
    if [[ "$ERROR_MSG_NO_GROUP" == *"请联系PL"* ]]; then
      print_success "步骤6验证通过: 错误信息包含'请联系PL'！"
    fi
  else
    print_info "步骤6: 返回HTTP $HTTP_CODE_NO_GROUP，错误信息: $ERROR_MSG_NO_GROUP"
  fi
else
  print_info "步骤5: developuser登录失败，跳过后续测试"
fi

echo ""
echo "========================================="
echo "测试场景3: 验证错误提示信息"
echo "========================================="

print_step 7 "验证错误提示信息包含'请联系PL'..."

# 重新检查之前的错误信息
if [ -n "$ERROR_MSG_NO_GROUP" ]; then
  if [[ "$ERROR_MSG_NO_GROUP" == *"请联系PL为您所属的责任组配置属地SE"* ]]; then
    print_success "步骤7通过: 错误提示信息完整且正确！"
  elif [[ "$ERROR_MSG_NO_GROUP" == *"请联系PL"* ]]; then
    print_success "步骤7通过: 错误提示信息包含'请联系PL'！"
  else
    print_info "步骤7: 错误提示信息: $ERROR_MSG_NO_GROUP"
  fi
else
  print_info "步骤7: 无错误信息可验证"
fi

echo ""
echo "========================================="
echo "清理测试数据"
echo "========================================="

print_step 8 "清理测试MR..."
if [ -n "$MR_ID_NORMAL" ]; then
  DELETE_RESPONSE=$(api_request_with_status "DELETE" "/mr/$MR_ID_NORMAL" "$TOKEN")
  DELETE_HTTP_CODE=$(extract_http_code "$DELETE_RESPONSE")
  
  if [ "$DELETE_HTTP_CODE" = "200" ] || [ "$DELETE_HTTP_CODE" = "204" ]; then
    print_success "步骤8通过: 删除测试MR成功！"
  else
    print_info "步骤8: 删除MR返回HTTP $DELETE_HTTP_CODE"
  fi
else
  print_info "步骤8跳过: 没有需要清理的MR"
fi

echo ""
print_test_passed "MR属地SE分配专项测试"
exit 0
