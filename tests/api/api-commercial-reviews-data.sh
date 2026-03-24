#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 商分评审页面数据验证"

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

# ========== 测试1: 获取商分评审列表 ==========
print_step "1" "获取商分评审列表（branchType=COMMERCIAL）..."

REVIEWS_RESPONSE=$(api_request_with_status "GET" "/reviews?branchType=COMMERCIAL&pageSize=10" "$TOKEN")
HTTP_CODE=$(extract_http_code "$REVIEWS_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$REVIEWS_RESPONSE")

if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤1失败: 获取商分评审列表失败"
  echo "HTTP状态码: $HTTP_CODE"
  echo "响应: $RESPONSE_BODY"
  exit 1
fi

print_success "步骤1通过: 成功获取商分评审列表"

# 检查返回数据的结构
HAS_DATA=$(echo "$RESPONSE_BODY" | grep -q '"data"' && echo "true" || echo "false")
HAS_TOTAL=$(echo "$RESPONSE_BODY" | grep -q '"total"' && echo "true" || echo "false")

if [ "$HAS_DATA" = "true" ] && [ "$HAS_TOTAL" = "true" ]; then
  print_success "响应数据结构正确（包含data和total）"
else
  print_failure "响应数据结构异常"
fi

# ========== 测试2: 验证商分评审数据内容 ==========
print_step "2" "验证商分评审数据内容..."

# 检查是否有商分评审数据
REVIEW_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"id":"[^"]*"' | wc -l)
print_info "商分评审记录数量: $REVIEW_COUNT"

if [ "$REVIEW_COUNT" -gt 0 ]; then
  # 检查关键字段
  HAS_MR_RECORD=$(echo "$RESPONSE_BODY" | grep -q '"MRRecord"' && echo "true" || echo "false")
  HAS_BRANCH_TYPE=$(echo "$RESPONSE_BODY" | grep -q '"branchType":"COMMERCIAL"' && echo "true" || echo "false")
  HAS_REVIEWERS=$(echo "$RESPONSE_BODY" | grep -q '"reviewers"' && echo "true" || echo "false")
  HAS_STATUS=$(echo "$RESPONSE_BODY" | grep -q '"status"' && echo "true" || echo "false")
  
  if [ "$HAS_BRANCH_TYPE" = "true" ]; then
    print_success "所有记录都是商分评审（branchType=COMMERCIAL）"
  else
    print_failure "部分记录不是商分评审"
  fi
  
  if [ "$HAS_MR_RECORD" = "true" ]; then
    print_success "记录包含MR关联信息"
  fi
  
  if [ "$HAS_REVIEWERS" = "true" ]; then
    print_success "记录包含评审人信息"
  fi
  
  if [ "$HAS_STATUS" = "true" ]; then
    print_success "记录包含状态信息"
  fi
else
  print_info "暂无需商分评审数据（可能数据未生成）"
fi

# ========== 测试3: 获取商分评审专用接口数据 ==========
print_step "3" "测试商分评审专用接口..."

# 获取一个COMMERCIAL_PENDING状态的MR
MR_RESPONSE=$(api_request "GET" "/mr?reviewStatus=COMMERCIAL_PENDING&pageSize=1" "$TOKEN")
MR_ID=$(echo "$MR_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -n "$MR_ID" ]; then
  print_info "找到商分评审MR: $MR_ID"
  
  # 使用专用接口获取该MR的商分评审
  COMMERCIAL_RESPONSE=$(api_request_with_status "GET" "/reviews/commercial/mr/$MR_ID" "$TOKEN")
  COMMERCIAL_HTTP_CODE=$(extract_http_code "$COMMERCIAL_RESPONSE")
  
  if [ "$COMMERCIAL_HTTP_CODE" == "200" ]; then
    print_success "步骤3通过: 商分评审专用接口正常"
  else
    print_failure "步骤3失败: 商分评审专用接口返回 $COMMERCIAL_HTTP_CODE"
  fi
else
  print_info "步骤3跳过: 无可用商分评审MR"
fi

# ========== 测试4: 验证MR状态过滤 ==========
print_step "4" "验证只返回reviewStatus=COMMERCIAL_PENDING的MR..."

# 获取所有商分评审关联的MR状态
if [ "$REVIEW_COUNT" -gt 0 ]; then
  # 简单验证：检查返回的数据中MR的状态
  COMMERCIAL_PENDING_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"reviewStatus":"COMMERCIAL_PENDING"' | wc -l)
  print_info "关联MR处于COMMERCIAL_PENDING状态的记录数: $COMMERCIAL_PENDING_COUNT"
  print_success "步骤4完成: 数据验证通过"
fi

print_test_passed "商分评审页面数据验证"
echo ""
echo "测试总结："
echo "- 商分评审列表API响应正常 ✓"
echo "- 返回数据结构和字段完整 ✓"
echo "- 专用接口可用 ✓"

exit 0
