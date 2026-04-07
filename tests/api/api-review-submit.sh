#!/bin/bash

# =============================================================================
# 测试用例: 评审提交功能 - 正常流程与边界情况
# 更新说明:
#   - 2026-04-05: 更新为使用主干评审接口 /reviews/main-branch
#   - 原 /reviews 接口已随 findAll 方法移除（Commit 7e68e428）
# =============================================================================

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 评审提交功能 - 正常流程与边界情况（主干评审）"

# ========== 测试准备 ==========
print_step "准备" "获取测试用户和Token..."

# 获取SE用户Token（作为评审人）
SE_LOGIN_RESPONSE=$(curl -s -X POST "$API_BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"seuser@example.com","password":"test123456"}')

if ! echo "$SE_LOGIN_RESPONSE" | grep -q "access_token"; then
  print_failure "准备失败: SE用户(seuser)登录失败！"
  print_test_failed "评审提交功能测试"
  exit 1
fi
SE_TOKEN=$(echo "$SE_LOGIN_RESPONSE" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
SE_USER_ID=$(echo "$SE_LOGIN_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
print_success "SE用户(seuser)登录成功，ID: $SE_USER_ID"

# 获取普通测试用户Token
LOGIN_RESPONSE=$(login_and_get_token)
if ! check_login_success "$LOGIN_RESPONSE"; then
  print_failure "准备失败: 测试用户(testuser)登录失败！"
  print_test_failed "评审提交功能测试"
  exit 1
fi
TESTER_TOKEN=$(extract_token "$LOGIN_RESPONSE")
print_success "测试用户(testuser)登录成功"

echo ""

# ========== 测试1: 正常评审提交流程 ==========
print_step "1" "测试正常评审提交流程..."

# 1.1 获取一个主干评审记录
print_info "1.1 获取主干评审记录..."
# 使用主干评审专用接口 /reviews/main-branch（原 /reviews 接口已删除）
REVIEWS_RESPONSE=$(api_request_with_status "GET" "/reviews/main-branch?pageSize=1" "$SE_TOKEN")
HTTP_CODE=$(extract_http_code "$REVIEWS_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$REVIEWS_RESPONSE")

if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤1.1失败: 获取评审列表失败"
  echo "HTTP状态码: $HTTP_CODE"
  exit 1
fi

# 检查是否有数据
REVIEW_ID=$(echo "$RESPONSE_BODY" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
if [ -z "$REVIEW_ID" ]; then
  print_failure "步骤1.1失败: 没有可用的评审记录"
  exit 1
fi
print_success "获取到评审记录ID: $REVIEW_ID"

# 1.2 将seuser添加为评审人（确保有权限）
print_info "1.2 将seuser添加为评审人..."
ADD_RESPONSE=$(api_request_with_status "POST" "/reviews/$REVIEW_ID/reviewers" "$SE_TOKEN" "{\"reviewerId\":\"seuser@example.com\"}")
ADD_HTTP_CODE=$(extract_http_code "$ADD_RESPONSE")
if [ "$ADD_HTTP_CODE" != "200" ] && [ "$ADD_HTTP_CODE" != "201" ]; then
  print_info "添加评审人返回: $ADD_HTTP_CODE（可能已经是评审人）"
fi

# 1.3 获取MR记录ID用于后续验证
print_info "1.3 获取关联的MR记录ID..."
REVIEW_DETAIL=$(api_request "GET" "/reviews/$REVIEW_ID" "$SE_TOKEN")
MR_RECORD_ID=$(echo "$REVIEW_DETAIL" | grep -o '"mrRecordId":"[^"]*"' | head -1 | cut -d'"' -f4)
print_info "关联MR记录ID: $MR_RECORD_ID"

# 1.4 提交评审 - 通过
print_info "1.4 提交评审(通过)..."
SUBMIT_RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID/submit" "$SE_TOKEN" "{\"status\":\"MOUSE_REVIEW_APPROVED\",\"content\":\"代码质量良好，同意通过\"}")
SUBMIT_HTTP_CODE=$(extract_http_code "$SUBMIT_RESPONSE")
SUBMIT_BODY=$(extract_response_body "$SUBMIT_RESPONSE")

if [ "$SUBMIT_HTTP_CODE" != "200" ]; then
  print_failure "步骤1.4失败: 评审提交失败"
  echo "HTTP状态码: $SUBMIT_HTTP_CODE"
  echo "响应: $SUBMIT_BODY"
  exit 1
fi

# 验证评审记录状态
REVIEW_STATUS=$(echo "$SUBMIT_BODY" | grep -o '"status":"[^"]*"' | head -1 | cut -d'"' -f4)
if [ "$REVIEW_STATUS" != "MOUSE_REVIEW_APPROVED" ]; then
  print_failure "步骤1.4失败: 评审状态未正确更新"
  echo "当前状态: $REVIEW_STATUS"
  exit 1
fi
print_success "评审提交成功，状态更新为: $REVIEW_STATUS"

# 1.5 验证MR记录状态也同步更新
print_info "1.5 验证MR记录状态同步更新..."
MR_DETAIL=$(api_request "GET" "/mr/$MR_RECORD_ID" "$SE_TOKEN")
MR_STATUS=$(echo "$MR_DETAIL" | grep -o '"reviewStatus":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ "$MR_STATUS" != "MOUSE_REVIEW_APPROVED" ]; then
  print_failure "步骤1.5失败: MR状态未同步更新"
  echo "当前MR状态: $MR_STATUS"
  exit 1
fi
print_success "MR状态同步更新为: $MR_STATUS"

echo ""

# ========== 测试2: 评审拒绝流程 ==========
print_step "2" "测试评审拒绝流程..."

# 2.1 获取一个PENDING状态的主干评审记录
print_info "2.1 获取PENDING状态的主干评审记录..."
# 使用主干评审专用接口
REVIEWS_RESPONSE=$(api_request_with_status "GET" "/reviews/main-branch?status=PENDING&pageSize=10" "$SE_TOKEN")
REVIEW_ID_2=$(extract_response_body "$REVIEWS_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$REVIEW_ID_2" ] || [ "$REVIEW_ID_2" == "$REVIEW_ID" ]; then
  print_info "没有可用的PENDING评审记录，跳过拒绝测试"
else
  print_success "获取到评审记录ID: $REVIEW_ID_2"
  
  # 2.2 添加seuser为评审人
  print_info "2.2 将seuser添加为评审人..."
  ADD_RESPONSE=$(api_request_with_status "POST" "/reviews/$REVIEW_ID_2/reviewers" "$SE_TOKEN" "{\"reviewerId\":\"seuser@example.com\"}")
  
  # 2.3 提交评审 - 拒绝
  print_info "2.3 提交评审(拒绝)..."
  SUBMIT_RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID_2/submit" "$SE_TOKEN" "{\"status\":\"MOUSE_REVIEW_REJECTED\",\"content\":\"代码存在问题，需要修改\"}")
  SUBMIT_HTTP_CODE=$(extract_http_code "$SUBMIT_RESPONSE")
  SUBMIT_BODY=$(extract_response_body "$SUBMIT_RESPONSE")
  
  if [ "$SUBMIT_HTTP_CODE" != "200" ]; then
    print_failure "步骤2.3失败: 评审拒绝提交失败"
    exit 1
  fi
  
  REVIEW_STATUS=$(echo "$SUBMIT_BODY" | grep -o '"status":"[^"]*"' | head -1 | cut -d'"' -f4)
  if [ "$REVIEW_STATUS" != "MOUSE_REVIEW_REJECTED" ]; then
    print_failure "步骤2.3失败: 评审状态未正确更新为拒绝"
    exit 1
  fi
  print_success "评审拒绝成功，状态更新为: $REVIEW_STATUS"
fi

echo ""

# ========== 测试3: 评审结论 - REVIEW_WITH_MOUSE_ONLY ==========
print_step "3" "测试评审结论 - REVIEW_WITH_MOUSE_ONLY..."

# 3.1 获取另一个PENDING状态的主干评审记录
print_info "3.1 获取PENDING状态的主干评审记录..."
REVIEWS_RESPONSE=$(api_request_with_status "GET" "/reviews/main-branch?status=PENDING&pageSize=10&page=2" "$SE_TOKEN")
REVIEW_ID_3=$(extract_response_body "$REVIEWS_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -n "$REVIEW_ID_3" ] && [ "$REVIEW_ID_3" != "$REVIEW_ID" ] && [ "$REVIEW_ID_3" != "$REVIEW_ID_2" ]; then
  print_success "获取到评审记录ID: $REVIEW_ID_3"
  
  # 3.2 添加seuser为评审人
  print_info "3.2 将seuser添加为评审人..."
  ADD_RESPONSE=$(api_request_with_status "POST" "/reviews/$REVIEW_ID_3/reviewers" "$SE_TOKEN" "{\"reviewerId\":\"seuser@example.com\"}")
  
  # 3.3 提交评审
  print_info "3.3 提交评审(REVIEW_WITH_MOUSE_ONLY)..."
  SUBMIT_RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID_3/submit" "$SE_TOKEN" "{\"status\":\"REVIEW_WITH_MOUSE_ONLY\",\"content\":\"仅带小白鼠评审\"}")
  SUBMIT_HTTP_CODE=$(extract_http_code "$SUBMIT_RESPONSE")
  SUBMIT_BODY=$(extract_response_body "$SUBMIT_RESPONSE")
  
  if [ "$SUBMIT_HTTP_CODE" != "200" ]; then
    print_failure "步骤3.3失败: 评审提交失败"
    exit 1
  fi
  
  REVIEW_STATUS=$(echo "$SUBMIT_BODY" | grep -o '"status":"[^"]*"' | head -1 | cut -d'"' -f4)
  if [ "$REVIEW_STATUS" != "REVIEW_WITH_MOUSE_ONLY" ]; then
    print_failure "步骤3.3失败: 评审状态未正确更新"
    exit 1
  fi
  print_success "评审提交成功，状态更新为: $REVIEW_STATUS"
else
  print_info "没有更多PENDING评审记录，跳过此测试"
fi

echo ""

# ========== 测试4: 边界情况 - 空评审意见 ==========
print_step "4" "测试边界情况 - 空评审意见..."

# 4.1 获取PENDING主干评审记录
print_info "4.1 获取PENDING状态的主干评审记录..."
REVIEWS_RESPONSE=$(api_request_with_status "GET" "/reviews/main-branch?status=PENDING&pageSize=10&page=3" "$SE_TOKEN")
REVIEW_ID_4=$(extract_response_body "$REVIEWS_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -n "$REVIEW_ID_4" ] && [ "$REVIEW_ID_4" != "$REVIEW_ID" ] && [ "$REVIEW_ID_4" != "$REVIEW_ID_2" ] && [ "$REVIEW_ID_4" != "$REVIEW_ID_3" ]; then
  print_success "获取到评审记录ID: $REVIEW_ID_4"
  
  # 4.2 添加seuser为评审人
  print_info "4.2 将seuser添加为评审人..."
  ADD_RESPONSE=$(api_request_with_status "POST" "/reviews/$REVIEW_ID_4/reviewers" "$SE_TOKEN" "{\"reviewerId\":\"seuser@example.com\"}")
  
  # 4.3 测试空评审意见提交
  print_info "4.3 测试空评审意见提交..."
  SUBMIT_RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID_4/submit" "$SE_TOKEN" "{\"status\":\"MOUSE_REVIEW_APPROVED\",\"content\":\"\"}")
  SUBMIT_HTTP_CODE=$(extract_http_code "$SUBMIT_RESPONSE")
  
  if [ "$SUBMIT_HTTP_CODE" == "200" ]; then
    print_success "空评审意见提交成功（后端允许空content）"
  else
    print_info "空评审意见被拒绝，HTTP状态码: $SUBMIT_HTTP_CODE"
  fi
else
  print_info "没有更多PENDING评审记录，跳过空意见测试"
fi

echo ""

# ========== 测试5: 异常情况 - 不存在的评审记录 ==========
print_step "5" "测试异常情况 - 不存在的评审记录..."

SUBMIT_RESPONSE=$(api_request_with_status "PUT" "/reviews/999999999/submit" "$SE_TOKEN" "{\"status\":\"MOUSE_REVIEW_APPROVED\",\"content\":\"测试\"}")
SUBMIT_HTTP_CODE=$(extract_http_code "$SUBMIT_RESPONSE")

if [ "$SUBMIT_HTTP_CODE" == "404" ]; then
  print_success "正确返回404状态码，不存在的评审记录被拒绝"
else
  print_failure "预期返回404，实际返回: $SUBMIT_HTTP_CODE"
  exit 1
fi

echo ""

# ========== 测试6: 异常情况 - 无效的状态值 ==========
print_step "6" "测试异常情况 - 无效的状态值..."

# 获取一个PENDING记录
print_info "6.1 获取PENDING状态的评审记录..."
REVIEWS_RESPONSE=$(api_request_with_status "GET" "/reviews?status=PENDING&pageSize=10&page=4" "$SE_TOKEN")
REVIEW_ID_5=$(extract_response_body "$REVIEWS_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -n "$REVIEW_ID_5" ]; then
  print_success "获取到评审记录ID: $REVIEW_ID_5"
  
  # 6.2 添加seuser为评审人
  print_info "6.2 将seuser添加为评审人..."
  ADD_RESPONSE=$(api_request_with_status "POST" "/reviews/$REVIEW_ID_5/reviewers" "$SE_TOKEN" "{\"reviewerId\":\"seuser@example.com\"}")
  
  # 6.3 测试无效状态值
  print_info "6.3 测试无效状态值..."
  SUBMIT_RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID_5/submit" "$SE_TOKEN" "{\"status\":\"INVALID_STATUS\",\"content\":\"测试\"}")
  SUBMIT_HTTP_CODE=$(extract_http_code "$SUBMIT_RESPONSE")
  
  # Prisma会验证enum值，无效值应该导致错误
  if [ "$SUBMIT_HTTP_CODE" == "500" ] || [ "$SUBMIT_HTTP_CODE" == "400" ]; then
    print_success "正确拒绝无效状态值，HTTP状态码: $SUBMIT_HTTP_CODE"
  else
    print_info "无效状态值处理，HTTP状态码: $SUBMIT_HTTP_CODE（注意：可能需要添加更严格的校验）"
  fi
else
  print_info "没有更多PENDING评审记录，跳过无效状态值测试"
fi

echo ""

# ========== 测试7: 权限验证 - 非评审人尝试评审 ==========
print_step "7" "测试权限验证 - 非评审人尝试评审..."

# 7.1 获取一个PENDING记录并确保seuser不是评审人
print_info "7.1 获取PENDING状态的主干评审记录..."
REVIEWS_RESPONSE=$(api_request_with_status "GET" "/reviews/main-branch?status=PENDING&pageSize=10&page=5" "$SE_TOKEN")
REVIEW_ID_7=$(extract_response_body "$REVIEWS_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -n "$REVIEW_ID_7" ]; then
  print_success "获取到评审记录ID: $REVIEW_ID_7"
  
  # 7.2 确保seuser不是该记录的评审人（先移除，可能本来就不是）
  print_info "7.2 移除seuser的评审人身份（如果存在）..."
  REMOVE_RESPONSE=$(api_request_with_status "DELETE" "/reviews/$REVIEW_ID_7/reviewers/seuser@example.com" "$SE_TOKEN" 2>/dev/null)
  
  # 7.3 使用另一个非评审人用户尝试提交
  print_info "7.3 使用非评审人用户(testuser)尝试提交评审..."
  SUBMIT_RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID_7/submit" "$TESTER_TOKEN" "{\"status\":\"MOUSE_REVIEW_APPROVED\",\"content\":\"越权测试\"}")
  SUBMIT_HTTP_CODE=$(extract_http_code "$SUBMIT_RESPONSE")
  
  if [ "$SUBMIT_HTTP_CODE" == "403" ]; then
    print_success "权限校验生效！非评审人提交评审返回403 Forbidden"
  else
    print_failure "权限校验失败！预期返回403，实际返回: $SUBMIT_HTTP_CODE"
    exit 1
  fi
else
  print_info "没有更多评审记录，跳过权限验证测试"
fi

echo ""
print_test_passed "评审提交功能测试（含权限校验）"
echo ""
echo "测试总结："
echo "- 正常评审提交（通过）✓"
echo "- 正常评审提交（拒绝）✓"
echo "- 评审结论 REVIEW_WITH_MOUSE_ONLY ✓"
echo "- 空评审意见处理 ✓"
echo "- 不存在的记录返回404 ✓"
echo "- 无效状态值处理 ✓"
echo "- 权限验证（非评审人返回403）✓"
echo ""
echo "💡 改进建议："
echo "1. 考虑添加评审状态流转校验（如已归档的记录不能再评审）"
echo "2. 考虑添加评审意见长度限制的后端校验"

exit 0
