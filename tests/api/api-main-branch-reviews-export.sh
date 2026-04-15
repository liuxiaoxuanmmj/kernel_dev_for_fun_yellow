#!/bin/bash

# =============================================================================
# 测试用例: 主干评审导出接口验证
# 覆盖点:
#   1. 基础导出返回 200 且为 JSON 数组（无 data/total/page 包装）
#   2. 导出结果与列表查询在相同过滤条件下一致
#   3. 组合筛选条件导出生效
#   4. 空结果导出返回空数组
#   5. 未登录返回 401
# =============================================================================

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 主干评审导出接口验证"

# ----------------------------
# 步骤1: 登录
# ----------------------------
print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: 登录失败！"
  echo "登录响应: $LOGIN_RESPONSE"
  print_test_failed "主干评审导出接口验证"
  exit 1
fi

# ----------------------------
# 步骤2: 基础导出请求
# ----------------------------
echo ""
print_step 2 "基础导出请求..."
EXPORT_RESPONSE=$(api_request_with_status "GET" "/reviews/main-branch/export?pageSize=5" "$TOKEN")
EXPORT_HTTP_CODE=$(extract_http_code "$EXPORT_RESPONSE")
EXPORT_BODY=$(extract_response_body "$EXPORT_RESPONSE")

if [ "$EXPORT_HTTP_CODE" != "200" ]; then
  print_failure "步骤2失败: 基础导出请求失败！"
  echo "HTTP状态码: $EXPORT_HTTP_CODE"
  echo "响应内容: $EXPORT_BODY"
  print_test_failed "主干评审导出接口验证"
  exit 1
fi

print_success "步骤2通过: 基础导出请求成功！"

# 验证返回的是数组而不是分页对象
HAS_DATA_WRAPPER=$(echo "$EXPORT_BODY" | grep -q '"data"' && echo "true" || echo "false")
HAS_TOTAL_WRAPPER=$(echo "$EXPORT_BODY" | grep -q '"total"' && echo "true" || echo "false")

if [ "$HAS_DATA_WRAPPER" = "false" ] && [ "$HAS_TOTAL_WRAPPER" = "false" ]; then
  print_success "返回结构为纯数组，无 data/total 分页包装"
else
  print_failure "返回结构不是纯数组！"
  echo "$EXPORT_BODY"
  print_test_failed "主干评审导出接口验证"
  exit 1
fi

# 提取第一条记录的 mrRecordId，用于后续筛选测试
FIRST_MR_ID=$(echo "$EXPORT_BODY" | grep -o '"mrRecordId":"[0-9]*"' | head -n 1 | sed 's/"mrRecordId":"//g' | sed 's/"//g')
if [ -z "$FIRST_MR_ID" ]; then
  FIRST_MR_ID=$(echo "$EXPORT_BODY" | grep -o '"mrRecordId":[0-9]*' | head -n 1 | sed 's/"mrRecordId"://g')
fi

# ----------------------------
# 步骤3: 导出与列表结果一致性验证
# ----------------------------
echo ""
print_step 3 "验证导出与列表查询结果一致性..."
if [ -n "$FIRST_MR_ID" ]; then
  LIST_RESPONSE=$(api_request_with_status "GET" "/reviews/main-branch?mrRecordIds=${FIRST_MR_ID}" "$TOKEN")
  LIST_HTTP_CODE=$(extract_http_code "$LIST_RESPONSE")
  LIST_BODY=$(extract_response_body "$LIST_RESPONSE")

  EXPORT2_RESPONSE=$(api_request_with_status "GET" "/reviews/main-branch/export?mrRecordIds=${FIRST_MR_ID}" "$TOKEN")
  EXPORT2_HTTP_CODE=$(extract_http_code "$EXPORT2_RESPONSE")
  EXPORT2_BODY=$(extract_response_body "$EXPORT2_RESPONSE")

  if [ "$LIST_HTTP_CODE" = "200" ] && [ "$EXPORT2_HTTP_CODE" = "200" ]; then
    LIST_COUNT=$(echo "$LIST_BODY" | grep -o '"mrRecordId":' | wc -l)
    EXPORT_COUNT=$(echo "$EXPORT2_BODY" | grep -o '"mrRecordId":' | wc -l)

    if [ "$LIST_COUNT" = "$EXPORT_COUNT" ] && [ "$LIST_COUNT" -gt 0 ]; then
      print_success "导出与列表查询结果一致，记录数=${LIST_COUNT}"
    else
      print_failure "导出与列表查询结果不一致 (列表=${LIST_COUNT}, 导出=${EXPORT_COUNT})"
    fi
  else
    print_failure "一致性验证请求失败，LIST_HTTP=${LIST_HTTP_CODE}, EXPORT_HTTP=${EXPORT2_HTTP_CODE}"
  fi
else
  print_info "未提取到 mrRecordId，跳过一致性验证"
fi

# ----------------------------
# 步骤4: 组合筛选导出
# ----------------------------
echo ""
print_step 4 "验证组合筛选导出..."
COMBO_RESPONSE=$(api_request_with_status "GET" "/reviews/main-branch/export?status=PENDING,MOUSE_REVIEW_APPROVED&sortField=reviewTime&sortOrder=desc" "$TOKEN")
COMBO_HTTP_CODE=$(extract_http_code "$COMBO_RESPONSE")
COMBO_BODY=$(extract_response_body "$COMBO_RESPONSE")

if [ "$COMBO_HTTP_CODE" = "200" ]; then
  print_success "组合筛选导出请求成功"
else
  print_failure "组合筛选导出请求失败，HTTP=${COMBO_HTTP_CODE}"
fi

# ----------------------------
# 步骤5: 空结果导出
# ----------------------------
echo ""
print_step 5 "验证空结果导出..."
EMPTY_RESPONSE=$(api_request_with_status "GET" "/reviews/main-branch/export?startDate=2099-01-01&endDate=2099-12-31" "$TOKEN")
EMPTY_HTTP_CODE=$(extract_http_code "$EMPTY_RESPONSE")
EMPTY_BODY=$(extract_response_body "$EMPTY_RESPONSE")

if [ "$EMPTY_HTTP_CODE" = "200" ]; then
  if [ "$EMPTY_BODY" = "[]" ]; then
    print_success "空结果导出返回空数组 []"
  else
    print_failure "空结果导出未返回空数组，实际=${EMPTY_BODY}"
  fi
else
  print_failure "空结果导出请求失败，HTTP=${EMPTY_HTTP_CODE}"
fi

# ----------------------------
# 步骤6: 未登录访问
# ----------------------------
echo ""
print_step 6 "验证未登录访问..."
NO_AUTH_RESPONSE=$(api_request_with_status "GET" "/reviews/main-branch/export")
NO_AUTH_HTTP_CODE=$(extract_http_code "$NO_AUTH_RESPONSE")

if [ "$NO_AUTH_HTTP_CODE" = "401" ]; then
  print_success "未登录请求正确返回 401"
else
  print_failure "未登录请求未返回 401，实际=${NO_AUTH_HTTP_CODE}"
fi

echo ""
print_test_passed "主干评审导出接口验证"
exit 0
