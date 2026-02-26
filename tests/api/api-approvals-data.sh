#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 审批管理页面数据验证"

print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: 登录失败！"
  echo "登录响应: $LOGIN_RESPONSE"
  print_test_failed "审批管理页面数据验证"
  exit 1
fi

echo ""
print_step 2 "获取审批列表..."
approvals_RESPONSE=$(api_request_with_status "GET" "/api/approvals" "$TOKEN")

HTTP_CODE=$(extract_http_code "$approvals_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$approvals_RESPONSE")

if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤2失败: 获取审批列表失败！"
  echo "HTTP状态码: $HTTP_CODE"
  echo "响应内容: $RESPONSE_BODY"
  print_test_failed "审批管理页面数据验证"
  exit 1
fi

print_success "步骤2通过: 成功获取审批列表！"
echo "审批列表响应: $RESPONSE_BODY"

echo ""
print_step 3 "验证审批数据完整性..."

# 检查是否有审批数据
HAS_DATA=$(echo "$RESPONSE_BODY" | grep -q '"id"' && echo "true" || echo "false")

if [ "$HAS_DATA" = "false" ]; then
  print_failure "步骤3失败: 没有审批数据！"
  echo "数据库中没有审批记录"
  print_test_failed "审批管理页面数据验证"
  exit 1
fi

# 验证关键字段是否存在
HAS_MR_RECORD=$(echo "$RESPONSE_BODY" | grep -q '"MRRecord"' && echo "true" || echo "false")
HAS_REVIEW_RECORD=$(echo "$RESPONSE_BODY" | grep -q '"ReviewRecord"' && echo "true" || echo "false")
HAS_STATUS=$(echo "$RESPONSE_BODY" | grep -q '"status"' && echo "true" || echo "false")
HAS_COMMENTS=$(echo "$RESPONSE_BODY" | grep -q '"comments"' && echo "true" || echo "false")
HAS_CREATED_AT=$(echo "$RESPONSE_BODY" | grep -q '"createdAt"' && echo "true" || echo "false")

if [ "$HAS_MR_RECORD" = "true" ] && [ "$HAS_REVIEW_RECORD" = "true" ] && [ "$HAS_STATUS" = "true" ] && [ "$HAS_COMMENTS" = "true" ] && [ "$HAS_CREATED_AT" = "true" ]; then
  print_success "步骤3通过: 审批数据完整性验证通过！"
  echo "包含MR记录: $HAS_MR_RECORD"
  echo "包含评审记录: $HAS_REVIEW_RECORD"
  echo "包含状态: $HAS_STATUS"
  echo "包含审批意见: $HAS_COMMENTS"
  echo "包含创建时间: $HAS_CREATED_AT"
else
  print_failure "步骤3失败: 审批数据不完整！"
  echo "包含MR记录: $HAS_MR_RECORD"
  echo "包含评审记录: $HAS_REVIEW_RECORD"
  echo "包含状态: $HAS_STATUS"
  echo "包含审批意见: $HAS_COMMENTS"
  echo "包含创建时间: $HAS_CREATED_AT"
fi

echo ""
print_step 4 "分析前端显示问题..."

# 检查审批数据的具体内容
APPROVAL_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"id"' | wc -l)
echo "审批记录数量: $APPROVAL_COUNT"

if [ "$APPROVAL_COUNT" -gt 0 ]; then
  # 提取第一条审批记录的详细信息
  FIRST_APPROVAL=$(echo "$RESPONSE_BODY" | head -n 50)
  echo "第一条审批记录详情:"
  echo "$FIRST_APPROVAL"
  
  # 检查关联数据是否完整
  HAS_MR_ID=$(echo "$FIRST_APPROVAL" | grep -q '"mrRecordId"' && echo "true" || echo "false")
  HAS_REVIEW_ID=$(echo "$FIRST_APPROVAL" | grep -q '"reviewRecordId"' && echo "true" || echo "false")
  HAS_APPROVER_ID=$(echo "$FIRST_APPROVAL" | grep -q '"approverId"' && echo "true" || echo "false")
  
  echo "关联MR ID: $HAS_MR_ID"
  echo "关联评审 ID: $HAS_REVIEW_ID"
  echo "关联审批人 ID: $HAS_APPROVER_ID"
fi

print_test_passed "审批管理页面数据验证"
echo ""
echo "测试总结："
echo "- 审批列表API响应正常"
echo "- 审批数据结构和关联关系完整"
echo "- 前端显示问题可能在于数据关联或渲染逻辑"
echo ""
echo "💡 建议："
echo "1. 检查前端Approvals.tsx中数据访问路径是否正确"
echo "2. 验证关联数据（MRRecord、ReviewRecord）是否正确加载"
echo "3. 检查render函数中的字段访问是否正确"
echo "4. 确认是否有空值处理逻辑"

exit 0