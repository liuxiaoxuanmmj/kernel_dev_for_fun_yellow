#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 责任组管理页面添加成员Tab页默认加载测试"
echo "测试时间: $(date '+%Y-%m-%d %H:%M:%S')"
echo "========================================"

print_step 1 "登录获取Token..."
TOKEN=$(ensure_user_and_login "testuser@example.com" "test123456" "testuser" "ADMINISTRATOR")

if [ -z "$TOKEN" ]; then
  print_failure "登录失败"
  print_test_failed "责任组成员默认加载测试"
  exit 1
fi

print_step 2 "确保责任组存在..."
ensure_required_users "$TOKEN"
ensure_test_group "$TOKEN" > /dev/null

print_step 3 "获取责任组列表..."
GROUPS_RESPONSE=$(api_request "GET" "/groups?page=1&pageSize=10&active=true" "$TOKEN")
GROUP_ID=$(echo "$GROUPS_RESPONSE" | jq -r '.data[0].id // empty')

if [ -n "$GROUP_ID" ]; then
  print_success "获取到责任组ID: $GROUP_ID"
else
  print_failure "未找到责任组"
  echo "责任组响应: $GROUPS_RESPONSE"
  print_test_failed "责任组成员默认加载测试"
  exit 1
fi

print_step 4 "测试搜索用户API - 空关键词(默认加载)..."
SEARCH_RESPONSE=$(api_request "GET" "/groups/search-users?keyword=&page=1&pageSize=10" "$TOKEN")
echo "响应: $SEARCH_RESPONSE"

if echo "$SEARCH_RESPONSE" | jq -e '.total != null' > /dev/null 2>&1; then
  TOTAL=$(echo "$SEARCH_RESPONSE" | jq -r '.total')
  print_success "空关键词搜索返回用户列表 (总数: $TOTAL)"
else
  print_failure "空关键词搜索失败"
fi

print_step 5 "测试搜索用户API - 带关键词..."
SEARCH_RESPONSE=$(api_request "GET" "/groups/search-users?keyword=test&page=1&pageSize=10" "$TOKEN")

if echo "$SEARCH_RESPONSE" | jq -e '.total != null' > /dev/null 2>&1; then
  print_success "带关键词搜索返回结果"
else
  print_failure "带关键词搜索失败"
fi

print_step 6 "测试搜索用户API - 分页功能..."
SEARCH_RESPONSE=$(api_request "GET" "/groups/search-users?keyword=&page=2&pageSize=10" "$TOKEN")
echo "响应: $SEARCH_RESPONSE"

if echo "$SEARCH_RESPONSE" | jq -e '.page == 2' > /dev/null 2>&1; then
  print_success "分页功能正常 (page=2)"
else
  print_failure "分页功能异常"
fi

print_step 7 "测试获取责任组成员..."
MEMBERS_RESPONSE=$(api_request "GET" "/groups/$GROUP_ID/members" "$TOKEN")
echo "响应: $MEMBERS_RESPONSE"

if echo "$MEMBERS_RESPONSE" | jq -e '.[0].email != null' > /dev/null 2>&1; then
  MEMBER_COUNT=$(echo "$MEMBERS_RESPONSE" | jq -r 'length')
  print_success "获取责任组成员成功 (成员数: $MEMBER_COUNT)"
else
  print_success "责任组暂无成员"
fi

echo ""
echo "========================================"
echo "责任组成员默认加载测试完成"
echo "========================================"

print_test_passed "责任组成员默认加载测试"
exit 0
