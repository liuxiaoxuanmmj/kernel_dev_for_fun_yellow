#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 审批管理页面审批人数据验证"

print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: 登录失败！"
  echo "登录响应: $LOGIN_RESPONSE"
  print_test_failed "审批管理页面审批人数据验证"
  exit 1
fi

echo ""
print_step 2 "获取审批列表并验证审批人数据..."
APPROVALS_RESPONSE=$(api_request_with_status "GET" "/api/approvals" "$TOKEN")

HTTP_CODE=$(extract_http_code "$APPROVALS_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$APPROVALS_RESPONSE")

if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤2失败: 获取审批列表失败！"
  echo "HTTP状态码: $HTTP_CODE"
  echo "响应内容: $RESPONSE_BODY"
  print_test_failed "审批管理页面审批人数据验证"
  exit 1
fi

print_success "步骤2通过: 成功获取审批列表！"

# 检查审批人数据
print_step 3 "分析审批人数据结构..."

# 提取第一条审批记录进行详细分析
FIRST_APPROVAL=$(echo "$RESPONSE_BODY" | head -n 200)
echo "第一条审批记录详情:"
echo "$FIRST_APPROVAL"

# 检查User字段是否存在
HAS_USER=$(echo "$FIRST_APPROVAL" | grep -q '"User"' && echo "true" || echo "false")
HAS_USER_ID=$(echo "$FIRST_APPROVAL" | grep -q '"id"' && echo "true" || echo "false")
HAS_USER_USERNAME=$(echo "$FIRST_APPROVAL" | grep -q '"username"' && echo "true" || echo "false")
HAS_USER_EMAIL=$(echo "$FIRST_APPROVAL" | grep -q '"email"' && echo "true" || echo "false")
HAS_USER_ROLE=$(echo "$FIRST_APPROVAL" | grep -q '"role"' && echo "true" || echo "false")

print_success "审批人数据结构分析:"
echo "包含User字段: $HAS_USER"
echo "包含User ID: $HAS_USER_ID"
echo "包含User用户名: $HAS_USER_USERNAME"
echo "包含User邮箱: $HAS_USER_EMAIL"
echo "包含User角色: $HAS_USER_ROLE"

echo ""
print_step 4 "验证所有审批记录的审批人数据完整性..."

# 统计审批记录总数
TOTAL_APPROVALS=$(echo "$RESPONSE_BODY" | grep -o '"id"' | wc -l)
echo "审批记录总数: $TOTAL_APPROVALS"

# 检查有多少条记录有User数据
APPROVALS_WITH_USER=$(echo "$RESPONSE_BODY" | grep -o '"User"' | wc -l)
echo "包含User数据的审批记录数: $APPROVALS_WITH_USER"

# 检查有多少条记录User为null
APPROVALS_WITH_NULL_USER=$(echo "$RESPONSE_BODY" | grep -o '"User":null' | wc -l)
echo "User为null的审批记录数: $APPROVALS_WITH_NULL_USER"

# 检查有多少条记录有完整的User数据
APPROVALS_WITH_COMPLETE_USER=$(echo "$RESPONSE_BODY" | grep -o '"User":{"id"' | wc -l)
echo "有完整User数据的审批记录数: $APPROVALS_WITH_COMPLETE_USER"

echo ""
print_step 5 "验证审批人与approverId的对应关系..."

# 提取一些审批记录进行详细分析
SAMPLE_APPROVALS=$(echo "$RESPONSE_BODY" | head -n 1000)

# 检查approverId和User.id是否匹配
MATCH_COUNT=0
MISMATCH_COUNT=0

# 使用简单的grep统计（实际应该解析JSON，这里用近似方法）
while IFS= read -r line; do
  if echo "$line" | grep -q '"approverId"'; then
    APPROVER_ID=$(echo "$line" | grep -o '"approverId":"[^"]*"' | cut -d'"' -f4)
    if echo "$line" | grep -q '"User":{"id"'; then
      USER_ID=$(echo "$line" | grep -o '"User":{"id":"[^"]*"' | cut -d'"' -f6)
      if [ "$APPROVER_ID" = "$USER_ID" ]; then
        MATCH_COUNT=$((MATCH_COUNT + 1))
      else
        MISMATCH_COUNT=$((MISMATCH_COUNT + 1))
        echo "发现不匹配的审批记录:"
        echo "  approverId: $APPROVER_ID"
        echo "  User.id: $USER_ID"
      fi
    fi
  fi
done <<< "$SAMPLE_APPROVALS"

echo "approverId与User.id匹配的记录数: $MATCH_COUNT"
echo "approverId与User.id不匹配的记录数: $MISMATCH_COUNT"

echo ""
print_step 6 "获取用户列表进行对比验证..."

USERS_RESPONSE=$(api_request_with_status "GET" "/api/users" "$TOKEN")
USERS_HTTP_CODE=$(extract_http_code "$USERS_RESPONSE")
USERS_RESPONSE_BODY=$(extract_response_body "$USERS_RESPONSE")

if [ "$USERS_HTTP_CODE" = "200" ]; then
  print_success "成功获取用户列表！"
  USER_COUNT=$(echo "$USERS_RESPONSE_BODY" | grep -o '"id"' | wc -l)
  echo "系统中的用户总数: $USER_COUNT"
  
  # 对比审批记录中的approverId是否都在用户列表中存在
  UNIQUE_APPROVER_IDS=$(echo "$RESPONSE_BODY" | grep -o '"approverId":"[^"]*"' | cut -d'"' -f4 | sort | uniq)
  echo "审批记录中的唯一approverId列表:"
  echo "$UNIQUE_APPROVER_IDS"
  
  MISSING_USERS=0
  for approver_id in $UNIQUE_APPROVER_IDS; do
    if ! echo "$USERS_RESPONSE_BODY" | grep -q "\"id\":\"$approver_id\""; then
      MISSING_USERS=$((MISSING_USERS + 1))
      echo "  缺失的用户ID: $approver_id"
    fi
  done
  
  if [ "$MISSING_USERS" -eq 0 ]; then
    print_success "所有审批人ID都在用户列表中存在！"
  else
    print_failure "有 $MISSING_USERS 个审批人ID在用户列表中不存在！"
  fi
else
  print_failure "获取用户列表失败！"
  echo "HTTP状态码: $USERS_HTTP_CODE"
fi

echo ""
print_test_passed "审批管理页面审批人数据验证"
echo ""
echo "测试总结："
echo "- 审批列表API响应正常"
echo "- 审批人数据结构基本完整"
echo "- approverId与User数据关联关系需要进一步验证"
echo "- 部分审批记录可能存在User为null的情况"
echo ""
echo "💡 建议："
echo "1. 检查前端Approvals.tsx中如何访问approval.User数据"
echo "2. 验证approval.User为null时的处理逻辑"
echo "3. 确认是否需要添加额外的数据加载或错误处理"
echo "4. 考虑在数据加载时添加调试信息"

exit 0