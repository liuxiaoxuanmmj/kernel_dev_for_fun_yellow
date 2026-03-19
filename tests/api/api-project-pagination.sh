#!/bin/bash

source "$(dirname "$0")/../common.sh"

RESULT_FILE="$(dirname "$0")/../results/api-project-pagination.result"
mkdir -p "$(dirname "$0")/../results"
echo "" > "$RESULT_FILE"

print_header "测试用例: 项目列表分页API测试"
echo "测试时间: $(date '+%Y-%m-%d %H:%M:%S')" | tee -a "$RESULT_FILE"
echo "========================================" | tee -a "$RESULT_FILE"

print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "登录成功" | tee -a "$RESULT_FILE"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "登录失败" | tee -a "$RESULT_FILE"
  echo "登录响应: $LOGIN_RESPONSE" | tee -a "$RESULT_FILE"
  print_test_failed "项目列表分页API测试"
  exit 1
fi

print_step 2 "获取项目列表（默认分页）..."
RESPONSE=$(api_request "GET" "/projects" "$TOKEN")
echo "响应: $RESPONSE" >> "$RESULT_FILE"

if echo "$RESPONSE" | jq -e '.data != null and .total != null and .page != null' > /dev/null 2>&1; then
  TOTAL=$(echo "$RESPONSE" | jq -r '.total')
  PAGE=$(echo "$RESPONSE" | jq -r '.page')
  PAGE_SIZE=$(echo "$RESPONSE" | jq -r '.pageSize')
  DATA_COUNT=$(echo "$RESPONSE" | jq -r '.data | length')
  print_success "返回分页数据结构正确" | tee -a "$RESULT_FILE"
  echo "  总数: $TOTAL, 当前页: $PAGE, 每页数量: $PAGE_SIZE, 返回数据: $DATA_COUNT 条" | tee -a "$RESULT_FILE"
else
  print_failure "返回数据结构不正确" | tee -a "$RESULT_FILE"
  print_test_failed "项目列表分页API测试"
  exit 1
fi

print_step 3 "获取项目列表（指定分页参数 page=2, pageSize=5）..."
RESPONSE=$(api_request "GET" "/projects?page=2&pageSize=5" "$TOKEN")
echo "响应: $RESPONSE" >> "$RESULT_FILE"

if echo "$RESPONSE" | jq -e '.page == 2 and .pageSize == 5' > /dev/null 2>&1; then
  print_success "分页参数正确应用" | tee -a "$RESULT_FILE"
else
  print_failure "分页参数未正确应用" | tee -a "$RESULT_FILE"
fi

print_step 4 "获取项目MR列表（分页）..."
PROJECT_ID=$(echo "$RESPONSE" | jq -r '.data[0].id // empty')

if [ -n "$PROJECT_ID" ] && [ "$PROJECT_ID" != "null" ]; then
  echo "使用项目ID: $PROJECT_ID" | tee -a "$RESULT_FILE"
  
  RESPONSE=$(api_request "GET" "/projects/${PROJECT_ID}/mrs?page=1&pageSize=5" "$TOKEN")
  echo "响应: $RESPONSE" >> "$RESULT_FILE"
  
  if echo "$RESPONSE" | jq -e '.data != null and .total != null' > /dev/null 2>&1; then
    MR_TOTAL=$(echo "$RESPONSE" | jq -r '.total')
    MR_PAGE=$(echo "$RESPONSE" | jq -r '.page')
    MR_PAGE_SIZE=$(echo "$RESPONSE" | jq -r '.pageSize')
    print_success "项目MR列表分页功能正常" | tee -a "$RESULT_FILE"
    echo "  MR总数: $MR_TOTAL, 当前页: $MR_PAGE, 每页数量: $MR_PAGE_SIZE" | tee -a "$RESULT_FILE"
  else
    print_failure "项目MR列表分页功能异常" | tee -a "$RESULT_FILE"
  fi
else
  echo "跳过测试: 没有可用的项目" | tee -a "$RESULT_FILE"
fi

print_step 5 "验证项目数据包含mrCount和memberCount..."
RESPONSE=$(api_request "GET" "/projects?pageSize=1" "$TOKEN")
echo "响应: $RESPONSE" >> "$RESULT_FILE"

if echo "$RESPONSE" | jq -e '.data[0].mrCount != null and .data[0].memberCount != null' > /dev/null 2>&1; then
  MR_COUNT=$(echo "$RESPONSE" | jq -r '.data[0].mrCount')
  MEMBER_COUNT=$(echo "$RESPONSE" | jq -r '.data[0].memberCount')
  print_success "项目数据包含mrCount和memberCount字段" | tee -a "$RESULT_FILE"
  echo "  MR数量: $MR_COUNT, 成员数量: $MEMBER_COUNT" | tee -a "$RESULT_FILE"
else
  print_failure "项目数据缺少mrCount或memberCount字段" | tee -a "$RESULT_FILE"
fi

echo "" | tee -a "$RESULT_FILE"
echo "========================================" | tee -a "$RESULT_FILE"
echo "项目列表分页API测试完成" | tee -a "$RESULT_FILE"
echo "========================================" | tee -a "$RESULT_FILE"

print_test_passed "项目列表分页API测试"
exit 0
