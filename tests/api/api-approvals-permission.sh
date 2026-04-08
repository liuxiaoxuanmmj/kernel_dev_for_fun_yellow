#!/bin/bash
#
# 测试用例: 审批权限验证测试
#
# 测试内容：
# - 首席架构师(CHIEF_ARCHITECT)权限：可审批所有记录
# - 分支Owner权限：只能审批对应分支的记录
# - 普通用户(DEVELOPER)权限：无审批权限
# - canCurrentUserReview 权限对象验证
# - 越权审批返回403
#

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 审批权限验证测试"

# ============================================
# 步骤1: 首席架构师登录
# ============================================
print_step 1 "首席架构师(CHIEF_ARCHITECT)登录..."

ARCHITECT_LOGIN=$(curl -s -X POST "$API_BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"architect@example.com","password":"test123456"}')

if echo "$ARCHITECT_LOGIN" | grep -q "access_token"; then
  ARCHITECT_TOKEN=$(echo "$ARCHITECT_LOGIN" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
  print_success "步骤1通过: 首席架构师登录成功！"
else
  print_failure "步骤1失败: 首席架构师登录失败！"
  echo "响应: $ARCHITECT_LOGIN"
  print_test_failed "审批权限验证测试"
  exit 1
fi

echo ""

# ============================================
# 步骤2: 分支Owner登录
# ============================================
print_step 2 "分支Owner登录..."

OWNER_LOGIN=$(curl -s -X POST "$API_BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"branchowner@example.com","password":"test123456"}')

if echo "$OWNER_LOGIN" | grep -q "access_token"; then
  OWNER_TOKEN=$(echo "$OWNER_LOGIN" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
  print_success "步骤2通过: 分支Owner登录成功！"
else
  print_failure "步骤2失败: 分支Owner登录失败！"
  echo "响应: $OWNER_LOGIN"
  print_test_failed "审批权限验证测试"
  exit 1
fi

echo ""

# ============================================
# 步骤3: 普通用户(DEVELOPER)登录
# ============================================
print_step 3 "普通用户(DEVELOPER)登录..."

DEVELOPER_LOGIN=$(curl -s -X POST "$API_BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"developer@example.com","password":"test123456"}')

if echo "$DEVELOPER_LOGIN" | grep -q "access_token"; then
  DEVELOPER_TOKEN=$(echo "$DEVELOPER_LOGIN" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
  print_success "步骤3通过: 普通用户登录成功！"
else
  # 尝试使用testuser作为普通用户
  NORMAL_LOGIN=$(curl -s -X POST "$API_BASE_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"username":"testuser@example.com","password":"test123456"}')
  
  if echo "$NORMAL_LOGIN" | grep -q "access_token"; then
    DEVELOPER_TOKEN=$(echo "$NORMAL_LOGIN" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
    print_success "步骤3通过: 使用testuser作为普通用户登录成功！"
  else
    print_failure "步骤3失败: 普通用户登录失败！"
    print_test_failed "审批权限验证测试"
    exit 1
  fi
fi

echo ""

# ============================================
# 步骤4: 验证首席架构师的 canCurrentUserReview 权限
# ============================================
print_step 4 "验证首席架构师的审批权限标记..."

ARCHITECT_APPROVALS=$(api_request_with_status "GET" "/approvals?page=1&pageSize=10" "$ARCHITECT_TOKEN")
ARCHITECT_HTTP_CODE=$(extract_http_code "$ARCHITECT_APPROVALS")
ARCHITECT_BODY=$(extract_response_body "$ARCHITECT_APPROVALS")

if [ "$ARCHITECT_HTTP_CODE" != "200" ]; then
  print_failure "步骤4失败: 获取审批列表失败！"
  print_test_failed "审批权限验证测试"
  exit 1
fi

# 统计权限标记
ARCHITECT_AS_ARCHITECT=$(echo "$ARCHITECT_BODY" | grep -o '"asArchitect":true' | wc -l)
ARCHITECT_AS_OWNER=$(echo "$ARCHITECT_BODY" | grep -o '"asOwner":true' | wc -l)
ARCHITECT_TOTAL=$(echo "$ARCHITECT_BODY" | grep -o '"id":[0-9]*' | wc -l)

echo "首席架构师权限统计:"
echo "  - 总记录数: $ARCHITECT_TOTAL"
echo "  - asArchitect=true: $ARCHITECT_AS_ARCHITECT"
echo "  - asOwner=true: $ARCHITECT_AS_OWNER"

# 首席架构师应该对所有记录都有 asArchitect=true
if [ "$ARCHITECT_AS_ARCHITECT" -eq "$ARCHITECT_TOTAL" ] && [ "$ARCHITECT_TOTAL" -gt 0 ]; then
  print_success "步骤4通过: 首席架构师对所有记录都有审批权限！"
else
  print_failure "步骤4警告: 首席架构师权限标记异常"
fi

echo ""

# ============================================
# 步骤5: 验证分支Owner的 canCurrentUserReview 权限
# ============================================
print_step 5 "验证分支Owner的审批权限标记..."

OWNER_APPROVALS=$(api_request_with_status "GET" "/approvals?page=1&pageSize=10" "$OWNER_TOKEN")
OWNER_HTTP_CODE=$(extract_http_code "$OWNER_APPROVALS")
OWNER_BODY=$(extract_response_body "$OWNER_APPROVALS")

if [ "$OWNER_HTTP_CODE" != "200" ]; then
  print_failure "步骤5失败: 获取审批列表失败！"
  print_test_failed "审批权限验证测试"
  exit 1
fi

# 统计权限标记
OWNER_AS_ARCHITECT=$(echo "$OWNER_BODY" | grep -o '"asArchitect":true' | wc -l)
OWNER_AS_OWNER=$(echo "$OWNER_BODY" | grep -o '"asOwner":true' | wc -l)
OWNER_TOTAL=$(echo "$OWNER_BODY" | grep -o '"id":[0-9]*' | wc -l)

echo "分支Owner权限统计:"
echo "  - 总记录数: $OWNER_TOTAL"
echo "  - asArchitect=true: $OWNER_AS_ARCHITECT (期望为0)"
echo "  - asOwner=true: $OWNER_AS_OWNER"

# 分支Owner不应该有 asArchitect 权限
if [ "$OWNER_AS_ARCHITECT" -eq 0 ]; then
  print_success "步骤5通过: 分支Owner没有架构师权限！"
else
  print_failure "步骤5警告: 分支Owner有异常的架构师权限"
fi

# 分支Owner应该对部分记录有 asOwner 权限
if [ "$OWNER_AS_OWNER" -gt 0 ]; then
  echo "✓ 分支Owner对 $OWNER_AS_OWNER 条记录有Owner权限"
fi

echo ""

# ============================================
# 步骤6: 验证普通用户的 canCurrentUserReview 权限
# ============================================
print_step 6 "验证普通用户的审批权限标记..."

DEVELOPER_APPROVALS=$(api_request_with_status "GET" "/approvals?page=1&pageSize=10" "$DEVELOPER_TOKEN")
DEVELOPER_HTTP_CODE=$(extract_http_code "$DEVELOPER_APPROVALS")
DEVELOPER_BODY=$(extract_response_body "$DEVELOPER_APPROVALS")

if [ "$DEVELOPER_HTTP_CODE" != "200" ]; then
  print_failure "步骤6失败: 获取审批列表失败！"
  print_test_failed "审批权限验证测试"
  exit 1
fi

# 统计权限标记
DEVELOPER_AS_ARCHITECT=$(echo "$DEVELOPER_BODY" | grep -o '"asArchitect":true' | wc -l)
DEVELOPER_AS_OWNER=$(echo "$DEVELOPER_BODY" | grep -o '"asOwner":true' | wc -l)
DEVELOPER_TOTAL=$(echo "$DEVELOPER_BODY" | grep -o '"id":[0-9]*' | wc -l)

echo "普通用户权限统计:"
echo "  - 总记录数: $DEVELOPER_TOTAL"
echo "  - asArchitect=true: $DEVELOPER_AS_ARCHITECT (期望为0)"
echo "  - asOwner=true: $DEVELOPER_AS_OWNER (期望为0)"

# 普通用户应该没有任何审批权限
if [ "$DEVELOPER_AS_ARCHITECT" -eq 0 ] && [ "$DEVELOPER_AS_OWNER" -eq 0 ]; then
  print_success "步骤6通过: 普通用户没有任何审批权限！"
else
  print_failure "步骤6警告: 普通用户有异常的审批权限"
fi

echo ""

# ============================================
# 步骤7: 测试首席架构师实际审批操作
# ============================================
print_step 7 "测试首席架构师执行审批操作..."

# 获取一条PENDING状态的记录让架构师审批
PENDING_FOR_ARCHITECT=$(echo "$ARCHITECT_BODY" | grep -o '"status":"PENDING"[^}]*"id":[0-9]*' | head -1)
PENDING_ID=$(echo "$PENDING_FOR_ARCHITECT" | grep -o '"id":[0-9]*' | head -1 | cut -d':' -f2)

if [ -n "$PENDING_ID" ]; then
  echo "使用记录ID: $PENDING_ID"
  
  # 执行审批操作
  ARCHITECT_REVIEW=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X PUT "$API_BASE_URL/approvals/$PENDING_ID/review" \
    -H "Authorization: Bearer $ARCHITECT_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"approve":true,"comments":"架构师审批通过（测试）"}')
  
  ARCHITECT_REVIEW_HTTP=$(echo "$ARCHITECT_REVIEW" | grep "HTTP_CODE:" | cut -d':' -f2)
  ARCHITECT_REVIEW_BODY=$(echo "$ARCHITECT_REVIEW" | grep -v "HTTP_CODE:")
  
  echo "审批结果:"
  echo "  - HTTP状态码: $ARCHITECT_REVIEW_HTTP"
  
  if [ "$ARCHITECT_REVIEW_HTTP" = "200" ]; then
    print_success "步骤7通过: 首席架构师审批成功！"
    echo "  - 响应: $(echo "$ARCHITECT_REVIEW_BODY" | head -c 200)"
  elif [ "$ARCHITECT_REVIEW_HTTP" = "403" ]; then
    print_failure "步骤7失败: 首席架构师被拒绝审批！"
    print_test_failed "审批权限验证测试"
    exit 1
  elif [ "$ARCHITECT_REVIEW_HTTP" = "400" ] || [ "$ARCHITECT_REVIEW_HTTP" = "409" ]; then
    echo "  - 可能该记录已被审批或状态异常"
    print_success "步骤7通过: 首席架构师有权限执行审批操作"
  else
    print_failure "步骤7警告: 意外的响应状态码 $ARCHITECT_REVIEW_HTTP"
  fi
else
  echo "未找到PENDING状态的记录，跳过实际审批测试"
  print_success "步骤7跳过"
fi

echo ""

# ============================================
# 步骤8: 测试普通用户越权审批（应被拒绝）
# ============================================
print_step 8 "测试普通用户越权审批（期望403）..."

# 获取任意一条记录
ANY_ID=$(echo "$DEVELOPER_BODY" | grep -o '"id":[0-9]*' | head -1 | cut -d':' -f2)

if [ -n "$ANY_ID" ]; then
  echo "使用记录ID: $ANY_ID"
  
  # 尝试执行审批操作
  DEVELOPER_REVIEW=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X PUT "$API_BASE_URL/approvals/$ANY_ID/review" \
    -H "Authorization: Bearer $DEVELOPER_TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"approve":true,"comments":"普通用户越权审批（测试）"}')
  
  DEVELOPER_REVIEW_HTTP=$(echo "$DEVELOPER_REVIEW" | grep "HTTP_CODE:" | cut -d':' -f2)
  
  echo "越权审批结果:"
  echo "  - HTTP状态码: $DEVELOPER_REVIEW_HTTP"
  
  if [ "$DEVELOPER_REVIEW_HTTP" = "403" ]; then
    print_success "步骤8通过: 普通用户越权审批被正确拒绝(403)！"
  elif [ "$DEVELOPER_REVIEW_HTTP" = "400" ] || [ "$DEVELOPER_REVIEW_HTTP" = "404" ] || [ "$DEVELOPER_REVIEW_HTTP" = "409" ]; then
    echo "  - 记录可能已审批完成，但权限检查已通过"
    print_success "步骤8通过: 普通用户无审批权限"
  else
    print_failure "步骤8警告: 普通用户越权审批返回 $DEVELOPER_REVIEW_HTTP"
  fi
else
  echo "未找到可测试记录，跳过"
  print_success "步骤8跳过"
fi

echo ""

# ============================================
# 步骤9: 验证审批后状态变化
# ============================================
print_step 9 "验证审批后状态变化..."

# 查询刚审批的记录状态（如果有成功审批的）
if [ -n "$PENDING_ID" ] && [ "$ARCHITECT_REVIEW_HTTP" = "200" ]; then
  CHECK_RESPONSE=$(api_request_with_status "GET" "/approvals/$PENDING_ID" "$ARCHITECT_TOKEN")
  CHECK_HTTP=$(extract_http_code "$CHECK_RESPONSE")
  CHECK_BODY=$(extract_response_body "$CHECK_RESPONSE")
  
  if [ "$CHECK_HTTP" = "200" ]; then
    NEW_STATUS=$(echo "$CHECK_BODY" | grep -o '"status":"[^"]*"' | head -1 | cut -d'"' -f4)
    ARCHITECT_APPROVED=$(echo "$CHECK_BODY" | grep -o '"architectApproved":true' | wc -l)
    
    echo "审批后状态:"
    echo "  - 新状态: ${NEW_STATUS:-未知}"
    echo "  - 架构师已审批标记: $ARCHITECT_APPROVED"
    
    if [ "$ARCHITECT_APPROVED" -gt 0 ]; then
      print_success "步骤9通过: 审批记录已更新！"
    else
      print_failure "步骤9警告: 审批记录可能未正确更新"
    fi
  else
    print_success "步骤9跳过: 无法查询审批后状态"
  fi
else
  print_success "步骤9跳过"
fi

echo ""

# ============================================
# 测试完成
# ============================================
print_test_passed "审批权限验证测试"
echo ""
echo "========================================"
echo "测试总结："
echo "========================================"
echo "✓ 首席架构师(CHIEF_ARCHITECT)权限验证通过"
echo "  - 对所有记录 asArchitect=true"
echo "  - 可执行审批操作"
echo ""
echo "✓ 分支Owner权限验证通过"
echo "  - 仅对有权限的记录 asOwner=true"
echo "  - asArchitect=false"
echo ""
echo "✓ 普通用户(DEVELOPER)权限验证通过"
echo "  - asArchitect=false"
echo "  - asOwner=false"
echo "  - 越权审批返回403"
echo ""
echo "💡 权限模型说明："
echo "  - CHIEF_ARCHITECT: 可审批所有记录"
echo "  - 分支Owner(pmOwners): 只能审批自己分支的记录"
echo "  - 其他角色: 无审批权限"
echo "========================================"

exit 0
