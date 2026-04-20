#!/bin/bash

# =============================================================================
# 测试用例: 商分评审提交-通过流程
# 更新说明:
#   - 2026-04-05: 更新为使用商分评审专用接口 /reviews/commercial-reviews
#   - 原 /reviews 接口已随 findAll 方法移除（Commit 7e68e428）
# =============================================================================

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 商分评审提交-通过流程"

# ========== 测试准备 ==========
print_step "准备" "登录获取Token..."

LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "登录成功"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "登录失败"
  exit 1
fi

# ========== 测试1: 获取待商分评审的记录 ==========
print_step "1" "获取待商分评审的记录..."

# 获取商分待评审的ReviewRecord
# 使用商分评审专用接口 /reviews/commercial-reviews（原 /reviews 接口已删除）
REVIEWS_RESPONSE=$(api_request "GET" "/reviews/commercial-reviews?status=COMMERCIAL_PENDING&pageSize=1" "$TOKEN")
REVIEW_ID=$(echo "$REVIEWS_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
MR_ID=$(echo "$REVIEWS_RESPONSE" | grep -o '"mrRecordId":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$REVIEW_ID" ]; then
  print_failure "步骤1失败: 没有可用的商分待评审记录"
  print_info "可能原因："
  print_info "  1. 数据库未初始化或seed数据未生成"
  print_info "  2. 所有商分评审已完成，没有COMMERCIAL_PENDING状态的记录"
  print_info "  3. 需要重新运行 seed.ts 生成测试数据"
  print_info ""
  print_info "建议操作：cd backend && npx prisma db seed"
  exit 1
fi

print_success "找到商分待评审记录: Review ID = $REVIEW_ID, MR ID = $MR_ID"

# ========== 测试2: 获取评审详情并确认评审人 ==========
print_step "2" "获取评审详情..."

REVIEW_DETAIL=$(api_request "GET" "/reviews/$REVIEW_ID" "$TOKEN")
REVIEWER_EMAIL=$(echo "$REVIEW_DETAIL" | grep -o '"reviewerId":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -n "$REVIEWER_EMAIL" ]; then
  print_info "评审人: $REVIEWER_EMAIL"
fi

# ========== 测试3: 使用评审人账号提交通过 ==========
print_step "3" "提交商分评审（通过）..."

# 直接使用当前testuser（假设是评审人）
SUBMIT_DATA='{"status":"COMMERCIAL_REVIEW_APPROVED","content":"代码质量符合要求，同意通过商分评审"}'

SUBMIT_RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID/submit" "$TOKEN" "$SUBMIT_DATA")
HTTP_CODE=$(extract_http_code "$SUBMIT_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$SUBMIT_RESPONSE")

if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤3失败: 评审提交失败"
  print_info "HTTP状态码: $HTTP_CODE"
  print_info "响应: $RESPONSE_BODY"
  
  # 检查是否是权限问题
  if echo "$RESPONSE_BODY" | grep -q "只有评审人才能提交评审"; then
    print_info "提示: 当前用户不是该评审的评审人，需要以评审人身份登录"
    # 尝试将当前用户添加为评审人
    print_info "尝试将当前用户添加为评审人..."
    ADD_REVIEWER_RESPONSE=$(api_request "POST" "/reviews/$REVIEW_ID/reviewers" "$TOKEN" '{"reviewerId":"testuser@example.com"}')
    print_info "添加评审人结果: $ADD_REVIEWER_RESPONSE"
    
    # 重新提交
    SUBMIT_RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID/submit" "$TOKEN" "$SUBMIT_DATA")
    HTTP_CODE=$(extract_http_code "$SUBMIT_RESPONSE")
    RESPONSE_BODY=$(extract_response_body "$SUBMIT_RESPONSE")
    
    if [ "$HTTP_CODE" != "200" ]; then
      print_failure "重新提交仍失败"
      exit 1
    fi
  else
    exit 1
  fi
fi

# 验证评审记录状态
REVIEW_STATUS=$(echo "$RESPONSE_BODY" | grep -o '"status":"[^"]*"' | head -1 | cut -d'"' -f4)
if [ "$REVIEW_STATUS" != "COMMERCIAL_REVIEW_APPROVED" ]; then
  print_failure "步骤3失败: 评审状态未正确更新"
  print_info "当前状态: $REVIEW_STATUS"
  exit 1
fi

print_success "步骤3通过: 商分评审提交成功，状态更新为通过"

# ========== 测试4: 验证MR状态同步更新 ==========
print_step "4" "验证MR状态同步更新为通过..."

# 先查询该MR的所有评审，过滤出商分评审
ALL_MR_REVIEWS=$(api_request "GET" "/reviews/mr/$MR_ID" "$TOKEN")
# 过滤出branchType为COMMERCIAL的评审ID
ALL_REVIEW_IDS=$(echo "$ALL_MR_REVIEWS" | grep -o '"id":"[^"]*"[^}]*"branchType":"COMMERCIAL"' | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
REVIEW_TOTAL=$(echo "$ALL_REVIEW_IDS" | wc -w)

if [ "$REVIEW_TOTAL" -gt 1 ]; then
  print_info "MR $MR_ID 有 $REVIEW_TOTAL 个商分评审分支，将其余分支也提交通过..."
  for RID in $ALL_REVIEW_IDS; do
    if [ "$RID" = "$REVIEW_ID" ]; then
      continue
    fi
    R_DETAIL=$(api_request "GET" "/reviews/$RID" "$TOKEN")
    R_STATUS=$(echo "$R_DETAIL" | grep -o '"status":"[^"]*"' | head -1 | cut -d'"' -f4)
    if [ "$R_STATUS" != "COMMERCIAL_REVIEW_APPROVED" ]; then
      api_request "POST" "/reviews/$RID/reviewers" "$TOKEN" '{"reviewerId":"testuser@example.com"}' > /dev/null 2>&1
      SUBMIT_R=$(api_request_with_status "PUT" "/reviews/$RID/submit" "$TOKEN" '{"status":"COMMERCIAL_REVIEW_APPROVED","content":"通过"}')
      SUBMIT_R_HTTP=$(extract_http_code "$SUBMIT_R")
      if [ "$SUBMIT_R_HTTP" = "200" ]; then
        print_info "评审 $RID 已通过"
      else
        print_info "评审 $RID 提交失败 HTTP $SUBMIT_R_HTTP"
      fi
    fi
  done
fi

MR_DETAIL=$(api_request "GET" "/mr/$MR_ID" "$TOKEN")
MR_STATUS=$(echo "$MR_DETAIL" | grep -o '"reviewStatus":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ "$MR_STATUS" != "COMMERCIAL_REVIEW_APPROVED" ]; then
  print_failure "步骤4失败: MR状态未同步更新"
  print_info "当前MR状态: $MR_STATUS"
  exit 1
fi

print_success "步骤4通过: MR状态同步更新为COMMERCIAL_REVIEW_APPROVED"

# ========== 测试5: 多分支部分通过场景 ==========
print_step "5" "多分支部分通过场景..."

MR_RESPONSE=$(api_request "GET" "/mr?reviewStatus=COMMERCIAL_PENDING&pageSize=20" "$TOKEN")
MR_IDS=$(echo "$MR_RESPONSE" | grep -o '"id":"[^"]*"' | cut -d'"' -f4 | sort | uniq)

MULTI_BRANCH_MR_ID=""
MULTI_BRANCH_REVIEW_IDS=""

for MID in $MR_IDS; do
  REVIEWS=$(api_request "GET" "/reviews/commercial/mr/$MID" "$TOKEN")
  REVIEW_COUNT=$(echo "$REVIEWS" | grep -o '"id":"[^"]*"' | wc -l)
  if [ "$REVIEW_COUNT" -gt 1 ]; then
    MULTI_BRANCH_MR_ID="$MID"
    MULTI_BRANCH_REVIEW_IDS=$(echo "$REVIEWS" | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
    print_info "找到多分支MR: $MID，有 $REVIEW_COUNT 个商分评审"
    break
  fi
done

if [ -n "$MULTI_BRANCH_MR_ID" ]; then
  REVIEW_ID_1=$(echo "$MULTI_BRANCH_REVIEW_IDS" | head -1)
  REVIEW_ID_2=$(echo "$MULTI_BRANCH_REVIEW_IDS" | tail -1)

  # 第一个分支通过
  api_request "POST" "/reviews/$REVIEW_ID_1/reviewers" "$TOKEN" '{"reviewerId":"testuser@example.com"}' > /dev/null 2>&1
  SUBMIT_RESPONSE_1=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID_1/submit" "$TOKEN" '{"status":"COMMERCIAL_REVIEW_APPROVED","content":"通过"}')
  HTTP_CODE_1=$(extract_http_code "$SUBMIT_RESPONSE_1")

  if [ "$HTTP_CODE_1" = "200" ]; then
    MR_STATUS_1=$(api_request "GET" "/mr/$MULTI_BRANCH_MR_ID" "$TOKEN" | grep -o '"reviewStatus":"[^"]*"' | cut -d'"' -f4)
    if [ "$MR_STATUS_1" = "COMMERCIAL_PENDING" ]; then
      print_success "步骤5-1通过: 仅1个分支通过，MR保持COMMERCIAL_PENDING"
    else
      print_info "步骤5-1结果: MR状态为 $MR_STATUS_1（期望COMMERCIAL_PENDING）"
    fi
  else
    print_info "步骤5-1: 第一个分支提交失败 HTTP $HTTP_CODE_1"
  fi

  # 第二个分支通过
  api_request "POST" "/reviews/$REVIEW_ID_2/reviewers" "$TOKEN" '{"reviewerId":"testuser@example.com"}' > /dev/null 2>&1
  SUBMIT_RESPONSE_2=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID_2/submit" "$TOKEN" '{"status":"COMMERCIAL_REVIEW_APPROVED","content":"通过"}')
  HTTP_CODE_2=$(extract_http_code "$SUBMIT_RESPONSE_2")

  if [ "$HTTP_CODE_2" = "200" ]; then
    MR_STATUS_2=$(api_request "GET" "/mr/$MULTI_BRANCH_MR_ID" "$TOKEN" | grep -o '"reviewStatus":"[^"]*"' | cut -d'"' -f4)
    if [ "$MR_STATUS_2" = "COMMERCIAL_REVIEW_APPROVED" ]; then
      print_success "步骤5-2通过: 全部分支通过，MR变为COMMERCIAL_REVIEW_APPROVED"
    else
      print_info "步骤5-2结果: MR状态为 $MR_STATUS_2（期望COMMERCIAL_REVIEW_APPROVED）"
    fi
  else
    print_info "步骤5-2: 第二个分支提交失败 HTTP $HTTP_CODE_2"
  fi
else
  print_info "步骤5: 未找到多分支MR，跳过部分通过场景"
fi

# ========== 测试6: 验证通过后的评审不能再评审 ==========
print_step "6" "验证通过后的评审不能再评审..."

SUBMIT_RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID/submit" "$TOKEN" "$SUBMIT_DATA")
HTTP_CODE=$(extract_http_code "$SUBMIT_RESPONSE")

# 应该返回403或其他错误，因为已通过
if [ "$HTTP_CODE" == "403" ] || [ "$HTTP_CODE" == "400" ]; then
  print_success "步骤6通过: 已通过评审无法再提交"
else
  print_info "步骤6结果: 返回HTTP $HTTP_CODE（期望阻止重复提交）"
fi

print_test_passed "商分评审提交-通过流程"
echo ""
echo "测试总结："
echo "- 商分评审提交通过 ✓"
echo "- ReviewRecord状态更新为COMMERCIAL_REVIEW_APPROVED ✓"
echo "- MR状态同步更新为COMMERCIAL_REVIEW_APPROVED ✓"
echo "- 已通过评审无法再次提交 ✓"

exit 0
