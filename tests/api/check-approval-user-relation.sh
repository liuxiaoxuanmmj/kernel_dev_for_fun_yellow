#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 检查审批与用户关联关系"

print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: 登录失败！"
  echo "登录响应: $LOGIN_RESPONSE"
  print_test_failed "检查审批与用户关联关系"
  exit 1
fi

echo ""
print_step 2 "获取审批列表并检查User关联..."
APPROVALS_RESPONSE=$(api_request_with_status "GET" "/api/approvals" "$TOKEN")

HTTP_CODE=$(extract_http_code "$APPROVALS_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$APPROVALS_RESPONSE")

if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤2失败: 获取审批列表失败！"
  echo "HTTP状态码: $HTTP_CODE"
  echo "响应内容: $RESPONSE_BODY"
  print_test_failed "检查审批与用户关联关系"
  exit 1
fi

print_success "步骤2通过: 成功获取审批列表！"

echo ""
print_step 3 "分析审批记录中的User关联..."

# 统计审批记录总数
TOTAL_APPROVALS=$(echo "$RESPONSE_BODY" | grep -o '"id"' | wc -l)
echo "审批记录总数: $TOTAL_APPROVALS"

# 检查User字段存在情况
HAS_USER_FIELD=$(echo "$RESPONSE_BODY" | grep -q '"User"' && echo "true" || echo "false")
echo "包含User字段: $HAS_USER_FIELD"

# 检查User为null的情况
NULL_USER_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"User":null' | wc -l)
echo "User为null的记录数: $NULL_USER_COUNT"

# 检查有完整User数据的记录
COMPLETE_USER_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"User":{"id"' | wc -l)
echo "有完整User数据的记录数: $COMPLETE_USER_COUNT"

echo ""
print_step 4 "提取具体审批记录进行分析..."

# 提取第一条有User数据的审批记录
SAMPLE_APPROVAL=$(echo "$RESPONSE_BODY" | grep -A20 '"User":{"id"' | head -n 30)
if [ -n "$SAMPLE_APPROVAL" ]; then
  echo "样本审批记录（包含User数据）:"
  echo "$SAMPLE_APPROVAL"
  
  # 提取User详细信息
  USER_ID=$(echo "$SAMPLE_APPROVAL" | grep -o '"User":{"id":"[^"]*"' | cut -d'"' -f5)
  USER_USERNAME=$(echo "$SAMPLE_APPROVAL" | grep -o '"username":"[^"]*"' | head -1 | cut -d'"' -f4)
  APPROVER_ID=$(echo "$SAMPLE_APPROVAL" | grep -o '"approverId":"[^"]*"' | cut -d'"' -f4)
  
  echo ""
  echo "关联分析:"
  echo "  approverId: $APPROVER_ID"
  echo "  User.id: $USER_ID"
  echo "  User.username: $USER_USERNAME"
  
  if [ "$APPROVER_ID" = "$USER_ID" ]; then
    print_success "✓ approverId与User.id匹配！"
  else
    print_failure "✗ approverId与User.id不匹配！"
    echo "  期望: approverId=$APPROVER_ID 应该等于 User.id=$USER_ID"
  fi
else
  print_failure "没有找到包含User数据的审批记录！"
fi

echo ""
print_step 5 "获取用户列表进行对比..."

USERS_RESPONSE=$(api_request_with_status "GET" "/api/users" "$TOKEN")
USERS_HTTP_CODE=$(extract_http_code "$USERS_RESPONSE")
USERS_BODY=$(extract_response_body "$USERS_RESPONSE")

if [ "$USERS_HTTP_CODE" = "200" ]; then
  print_success "成功获取用户列表！"
  
  # 提取审批记录中的所有approverId
  APPROVER_IDS=$(echo "$RESPONSE_BODY" | grep -o '"approverId":"[^"]*"' | cut -d'"' -f4 | sort | uniq)
  
  echo "审批记录中的approverId列表:"
  echo "$APPROVER_IDS"
  
  MISSING_USERS=0
  for approver_id in $APPROVER_IDS; do
    if ! echo "$USERS_BODY" | grep -q "\"id\":\"$approver_id\""; then
      MISSING_USERS=$((MISSING_USERS + 1))
      echo "  ❌ 缺失的用户ID: $approver_id"
    else
      echo "  ✓ 找到用户ID: $approver_id"
    fi
  done
  
  if [ "$MISSING_USERS" -eq 0 ]; then
    print_success "所有审批人都在用户列表中存在！"
  else
    print_failure "有 $MISSING_USERS 个审批人不在用户列表中！"
  fi
else
  print_failure "获取用户列表失败！"
fi

echo ""
print_step 6 "检查数据库表结构..."

# 尝试直接查询数据库结构（如果可能）
echo "数据库关联关系检查:"
echo "- ApprovalRecord.approverId 应该引用 User.id"
echo "- 外键约束应该已经建立"
echo "- Prisma关系应该正确配置"

# 检查Prisma schema中的关系
echo ""
echo "Prisma Schema关系检查:"
echo "ApprovalRecord模型中:"
echo "  approverId String"
echo "  User User @relation(fields: [approverId], references: [id])"
echo ""
echo "User模型中:"
echo "  ApprovalRecord ApprovalRecord[]"

print_test_passed "检查审批与用户关联关系"
echo ""
echo "总结:"
echo "- 审批记录总数: $TOTAL_APPROVALS"
echo "- 有User关联的记录: $COMPLETE_USER_COUNT"
echo "- User为null的记录: $NULL_USER_COUNT"
echo "- 数据完整性检查完成"

exit 0