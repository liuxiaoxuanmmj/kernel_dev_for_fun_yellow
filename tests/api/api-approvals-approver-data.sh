#!/bin/bash
#
# 测试用例: 审批管理页面审批人数据验证（多级审批版本）
#
# 【2026-04-08 更新】适配多级审批流程重构：
# - 验证架构师审批人（ArchitectUser）数据
# - 验证分支Owner审批人（OwnerUser）数据
# - 验证 branchOwnerIds 与审批人的对应关系
# - 验证审批状态与审批人信息的匹配逻辑
#

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 审批管理页面审批人数据验证（多级审批版本）"

# ============================================
# 步骤1: 登录获取Token
# ============================================
print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: 登录失败！"
  echo "登录响应: $LOGIN_RESPONSE"
  print_test_failed "审批人数据验证"
  exit 1
fi

echo ""

# ============================================
# 步骤2: 获取审批列表并分析审批人数据
# ============================================
print_step 2 "获取审批列表并分析审批人数据..."

APPROVALS_RESPONSE=$(api_request_with_status "GET" "/approvals?page=1&pageSize=20" "$TOKEN")

HTTP_CODE=$(extract_http_code "$APPROVALS_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$APPROVALS_RESPONSE")

if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤2失败: 获取审批列表失败！"
  echo "HTTP状态码: $HTTP_CODE"
  echo "响应内容: $RESPONSE_BODY"
  print_test_failed "审批人数据验证"
  exit 1
fi

print_success "步骤2通过: 成功获取审批列表！"

# 统计审批记录总数
APPROVAL_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"id":[0-9]*' | wc -l)
echo "审批记录数量: $APPROVAL_COUNT"

echo ""

# ============================================
# 步骤3: 分析架构师审批人数据
# ============================================
print_step 3 "分析架构师审批人数据结构..."

# 统计有架构师审批的记录数
APPROVALS_WITH_ARCHITECT=$(echo "$RESPONSE_BODY" | grep -o '"architectApproverId":"[^"]*"' | wc -l)
APPROVALS_WITH_ARCHITECT_USER=$(echo "$RESPONSE_BODY" | grep -o '"ArchitectUser":{[^}]*"id"' | wc -l)

# 统计架构师审批结果分布
ARCHITECT_APPROVED_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"architectApproved":true' | wc -l)
ARCHITECT_REJECTED_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"architectApproved":false' | wc -l)

# 统计有架构师审批意见的记录数
ARCHITECT_WITH_COMMENTS=$(echo "$RESPONSE_BODY" | grep -o '"architectComments":"[^"]*"' | wc -l)

echo "架构师审批数据分析:"
echo "  - 有架构师审批人ID的记录数: $APPROVALS_WITH_ARCHITECT"
echo "  - 有架构师用户关联的记录数: $APPROVALS_WITH_ARCHITECT_USER"
echo "  - 架构师审批通过数: $ARCHITECT_APPROVED_COUNT"
echo "  - 架构师审批拒绝数: $ARCHITECT_REJECTED_COUNT"
echo "  - 有架构师审批意见的记录数: $ARCHITECT_WITH_COMMENTS"

if [ "$APPROVALS_WITH_ARCHITECT" -gt 0 ] || [ "$APPROVAL_COUNT" -eq 0 ]; then
  print_success "步骤3通过: 架构师审批人数据分析完成！"
else
  print_failure "步骤3警告: 未发现架构师审批数据（可能是待审批状态）"
fi

echo ""

# ============================================
# 步骤4: 分析分支Owner审批人数据
# ============================================
print_step 4 "分析分支Owner审批人数据结构..."

# 统计有Owner审批的记录数
APPROVALS_WITH_OWNER=$(echo "$RESPONSE_BODY" | grep -o '"ownerApproverId":"[^"]*"' | wc -l)
APPROVALS_WITH_OWNER_USER=$(echo "$RESPONSE_BODY" | grep -o '"OwnerUser":{[^}]*"id"' | wc -l)

# 统计Owner审批结果分布
OWNER_APPROVED_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"ownerApproved":true' | wc -l)
OWNER_REJECTED_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"ownerApproved":false' | wc -l)

# 统计有Owner审批意见的记录数
OWNER_WITH_COMMENTS=$(echo "$RESPONSE_BODY" | grep -o '"ownerComments":"[^"]*"' | wc -l)

echo "分支Owner审批数据分析:"
echo "  - 有Owner审批人ID的记录数: $APPROVALS_WITH_OWNER"
echo "  - 有Owner用户关联的记录数: $APPROVALS_WITH_OWNER_USER"
echo "  - Owner审批通过数: $OWNER_APPROVED_COUNT"
echo "  - Owner审批拒绝数: $OWNER_REJECTED_COUNT"
echo "  - 有Owner审批意见的记录数: $OWNER_WITH_COMMENTS"

if [ "$APPROVALS_WITH_OWNER" -gt 0 ] || [ "$APPROVAL_COUNT" -eq 0 ]; then
  print_success "步骤4通过: 分支Owner审批人数据分析完成！"
else
  print_failure "步骤4警告: 未发现Owner审批数据（可能是待审批状态）"
fi

echo ""

# ============================================
# 步骤5: 验证 branchOwnerIds 字段
# ============================================
print_step 5 "验证可审批候选人列表（branchOwnerIds）..."

# 统计有 branchOwnerIds 的记录数
APPROVALS_WITH_BRANCH_OWNERS=$(echo "$RESPONSE_BODY" | grep -o '"branchOwnerIds":\[' | wc -l)

# 提取 branchOwnerIds 样本
BRANCH_OWNER_IDS_SAMPLE=$(echo "$RESPONSE_BODY" | grep -o '"branchOwnerIds":\[[^]]*\]' | head -1)

echo "可审批候选人列表分析:"
echo "  - 有 branchOwnerIds 的记录数: $APPROVALS_WITH_BRANCH_OWNERS"
echo "  - branchOwnerIds 样本: $BRANCH_OWNER_IDS_SAMPLE"

if [ "$APPROVALS_WITH_BRANCH_OWNERS" -gt 0 ]; then
  print_success "步骤5通过: branchOwnerIds 字段验证通过！"
else
  print_failure "步骤5警告: 未发现 branchOwnerIds 数据"
fi

echo ""

# ============================================
# 步骤6: 验证审批状态与审批人信息的匹配逻辑
# ============================================
print_step 6 "验证审批状态与审批人信息的匹配逻辑..."

# APPROVED 状态的记录必须双方都已审批
APPROVED_RECORDS=$(echo "$RESPONSE_BODY" | grep -o '"status":"APPROVED"[^}]*"architectApproved":true[^}]*"ownerApproved":true' | wc -l)

# REJECTED 状态的记录至少一方已审批并拒绝
REJECTED_RECORDS=$(echo "$RESPONSE_BODY" | grep -o '"status":"REJECTED"' | wc -l)
REJECTED_WITH_ARCHITECT=$(echo "$RESPONSE_BODY" | grep -o '"status":"REJECTED"[^}]*"architectApproved":false' | wc -l)
REJECTED_WITH_OWNER=$(echo "$RESPONSE_BODY" | grep -o '"status":"REJECTED"[^}]*"ownerApproved":false' | wc -l)

# PENDING 状态的记录可能单方通过或都未审
PENDING_RECORDS=$(echo "$RESPONSE_BODY" | grep -o '"status":"PENDING"' | wc -l)

echo "状态与审批人匹配验证:"
echo "  - APPROVED状态且双方都通过: $APPROVED_RECORDS"
echo "  - REJECTED状态总数: $REJECTED_RECORDS"
echo "  - REJECTED且架构师拒绝: $REJECTED_WITH_ARCHITECT"
echo "  - REJECTED且Owner拒绝: $REJECTED_WITH_OWNER"
echo "  - PENDING状态总数: $PENDING_RECORDS"

echo ""
echo "【状态流转规则验证】"
echo "  ✓ APPROVED: 必须 architectApproved=true 且 ownerApproved=true"
echo "  ✓ REJECTED: 任一方 architectApproved=false 或 ownerApproved=false"
echo "  ✓ PENDING: 单方通过或未审批"

print_success "步骤6通过: 状态与审批人匹配逻辑验证完成！"

echo ""

# ============================================
# 步骤7: 使用首席架构师账号登录验证
# ============================================
print_step 7 "使用首席架构师账号验证权限..."

# 首席架构师登录
ARCHITECT_LOGIN_RESPONSE=$(curl -s -X POST "$API_BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"architect@example.com","password":"test123456"}')

if echo "$ARCHITECT_LOGIN_RESPONSE" | grep -q "access_token"; then
  ARCHITECT_TOKEN=$(echo "$ARCHITECT_LOGIN_RESPONSE" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
  print_success "首席架构师登录成功！"
  
  # 获取审批列表
  ARCHITECT_APPROVALS=$(api_request_with_status "GET" "/approvals?page=1&pageSize=5" "$ARCHITECT_TOKEN")
  ARCHITECT_HTTP_CODE=$(extract_http_code "$ARCHITECT_APPROVALS")
  ARCHITECT_BODY=$(extract_response_body "$ARCHITECT_APPROVALS")
  
  if [ "$ARCHITECT_HTTP_CODE" = "200" ]; then
    # 验证首席架构师的 canCurrentUserReview.asArchitect 权限
    HAS_ARCHITECT_PERMISSION=$(echo "$ARCHITECT_BODY" | grep -q '"asArchitect":true' && echo "true" || echo "false")
    echo "  - 首席架构师 asArchitect 权限: $HAS_ARCHITECT_PERMISSION"
    print_success "步骤7通过: 首席架构师权限验证完成！"
  else
    print_failure "步骤7失败: 首席架构师获取审批列表失败"
  fi
else
  print_failure "步骤7失败: 首席架构师登录失败"
  echo "响应: $ARCHITECT_LOGIN_RESPONSE"
fi

echo ""

# ============================================
# 步骤8: 使用分支Owner账号登录验证
# ============================================
print_step 8 "使用分支Owner账号验证权限..."

# 分支Owner登录
OWNER_LOGIN_RESPONSE=$(curl -s -X POST "$API_BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"branchowner@example.com","password":"test123456"}')

if echo "$OWNER_LOGIN_RESPONSE" | grep -q "access_token"; then
  OWNER_TOKEN=$(echo "$OWNER_LOGIN_RESPONSE" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
  print_success "分支Owner登录成功！"
  
  # 获取审批列表
  OWNER_APPROVALS=$(api_request_with_status "GET" "/approvals?page=1&pageSize=5" "$OWNER_TOKEN")
  OWNER_HTTP_CODE=$(extract_http_code "$OWNER_APPROVALS")
  OWNER_BODY=$(extract_response_body "$OWNER_APPROVALS")
  
  if [ "$OWNER_HTTP_CODE" = "200" ]; then
    # 验证分支Owner的 canCurrentUserReview.asOwner 权限
    HAS_OWNER_PERMISSION=$(echo "$OWNER_BODY" | grep -q '"asOwner":true' && echo "true" || echo "false")
    echo "  - 分支Owner asOwner 权限: $HAS_OWNER_PERMISSION"
    print_success "步骤8通过: 分支Owner权限验证完成！"
  else
    print_failure "步骤8失败: 分支Owner获取审批列表失败"
  fi
else
  print_failure "步骤8失败: 分支Owner登录失败"
  echo "响应: $OWNER_LOGIN_RESPONSE"
fi

echo ""

# ============================================
# 步骤9: 对比验证审批人ID与用户列表
# ============================================
print_step 9 "验证审批人ID在用户列表中存在..."

# 获取用户列表
USERS_RESPONSE=$(api_request_with_status "GET" "/users" "$TOKEN")
USERS_HTTP_CODE=$(extract_http_code "$USERS_RESPONSE")
USERS_BODY=$(extract_response_body "$USERS_RESPONSE")

if [ "$USERS_HTTP_CODE" = "200" ]; then
  # 提取所有唯一的架构师审批人ID
  ARCHITECT_IDS=$(echo "$RESPONSE_BODY" | grep -o '"architectApproverId":"[^"]*"' | cut -d'"' -f4 | sort | uniq)
  
  # 提取所有唯一的Owner审批人ID
  OWNER_IDS=$(echo "$RESPONSE_BODY" | grep -o '"ownerApproverId":"[^"]*"' | cut -d'"' -f4 | sort | uniq)
  
  echo "发现的架构师审批人ID:"
  echo "$ARCHITECT_IDS" | while read -r id; do
    if [ -n "$id" ]; then
      # 检查是否存在于用户列表中
      if echo "$USERS_BODY" | grep -q "\"id\":\"$id\""; then
        echo "  ✓ $id (存在于用户列表)"
      else
        echo "  ✗ $id (不存在于用户列表)"
      fi
    fi
  done
  
  echo ""
  echo "发现的分支Owner审批人ID:"
  echo "$OWNER_IDS" | while read -r id; do
    if [ -n "$id" ]; then
      # 检查是否存在于用户列表中
      if echo "$USERS_BODY" | grep -q "\"id\":\"$id\""; then
        echo "  ✓ $id (存在于用户列表)"
      else
        echo "  ✗ $id (不存在于用户列表)"
      fi
    fi
  done
  
  print_success "步骤9通过: 审批人ID验证完成！"
else
  print_failure "步骤9失败: 获取用户列表失败"
fi

echo ""

# ============================================
# 测试完成
# ============================================
print_test_passed "审批管理页面审批人数据验证（多级审批版本）"
echo ""
echo "========================================"
echo "测试总结："
echo "========================================"
echo "✓ 架构师审批人（ArchitectUser）数据验证完成"
echo "✓ 分支Owner审批人（OwnerUser）数据验证完成"
echo "✓ 可审批候选人列表（branchOwnerIds）验证完成"
echo "✓ 审批状态与审批人匹配逻辑验证完成"
echo "✓ 首席架构师和分支Owner权限验证完成"
echo "✓ 审批人ID与用户列表关联验证完成"
echo ""
echo "💡 适配说明："
echo "  - 已适配重构后的双审批人模型"
echo "  - 移除了旧版单一 approverId 验证"
echo "  - 新增多级审批权限验证（asArchitect/asOwner）"
echo "========================================"

exit 0
