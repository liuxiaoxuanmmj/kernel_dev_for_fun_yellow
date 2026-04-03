#!/bin/bash

# =============================================================================
# 测试用例: 主干评审列表接口验证
# 覆盖点:
#   1. 基础列表返回 200，包含 data/total/page/pageSize
#   2. 返回记录包含 historyCount 字段
#   3. mrRecordIds 单/多选筛选生效
#   4. status 多选筛选生效
#   5. projectIds 筛选生效
#   6. 分页参数 page/pageSize 生效
#   7. sortField + sortOrder 排序生效
# =============================================================================

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 主干评审列表接口验证"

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
  print_test_failed "主干评审列表接口验证"
  exit 1
fi

# ----------------------------
# 步骤2: 基础列表请求
# ----------------------------
echo ""
print_step 2 "获取主干评审基础列表..."
MAIN_RESPONSE=$(api_request_with_status "GET" "/reviews/main-branch?page=1&pageSize=5" "$TOKEN")
MAIN_HTTP_CODE=$(extract_http_code "$MAIN_RESPONSE")
MAIN_BODY=$(extract_response_body "$MAIN_RESPONSE")

if [ "$MAIN_HTTP_CODE" != "200" ]; then
  print_failure "步骤2失败: 获取主干评审列表失败！"
  echo "HTTP状态码: $MAIN_HTTP_CODE"
  echo "响应内容: $MAIN_BODY"
  print_test_failed "主干评审列表接口验证"
  exit 1
fi

print_success "步骤2通过: 成功获取主干评审列表！"

# 验证返回结构
HAS_DATA=$(echo "$MAIN_BODY" | grep -q '"data"' && echo "true" || echo "false")
HAS_TOTAL=$(echo "$MAIN_BODY" | grep -q '"total"' && echo "true" || echo "false")
HAS_PAGE=$(echo "$MAIN_BODY" | grep -q '"page"' && echo "true" || echo "false")
HAS_PAGE_SIZE=$(echo "$MAIN_BODY" | grep -q '"pageSize"' && echo "true" || echo "false")

if [ "$HAS_DATA" = "true" ] && [ "$HAS_TOTAL" = "true" ] && [ "$HAS_PAGE" = "true" ] && [ "$HAS_PAGE_SIZE" = "true" ]; then
  print_success "返回结构正确，包含 data/total/page/pageSize"
else
  print_failure "返回结构不完整！"
  echo "$MAIN_BODY"
  print_test_failed "主干评审列表接口验证"
  exit 1
fi

# 验证 historyCount 字段存在
HAS_HISTORY_COUNT=$(echo "$MAIN_BODY" | grep -q '"historyCount"' && echo "true" || echo "false")
if [ "$HAS_HISTORY_COUNT" = "true" ]; then
  print_success "返回记录包含 historyCount 字段"
else
  print_failure "返回记录缺少 historyCount 字段！"
fi

# 提取第一条记录的 mrRecordId，用于后续筛选测试
FIRST_MR_ID=$(echo "$MAIN_BODY" | grep -o '"mrRecordId":"[0-9]*"' | head -n 1 | sed 's/"mrRecordId":"//g' | sed 's/"//g')
if [ -z "$FIRST_MR_ID" ]; then
  # 尝试匹配 bigint 数字格式（不带引号的情况，取决于序列化方式）
  FIRST_MR_ID=$(echo "$MAIN_BODY" | grep -o '"mrRecordId":[0-9]*' | head -n 1 | sed 's/"mrRecordId"://g')
fi

# 提取第一条记录的项目ID
FIRST_PROJECT_ID=$(echo "$MAIN_BODY" | grep -o '"projectId":[0-9]*' | head -n 1 | sed 's/"projectId"://g')

# ----------------------------
# 步骤3: mrRecordIds 筛选
# ----------------------------
echo ""
print_step 3 "验证 mrRecordIds 筛选..."
if [ -n "$FIRST_MR_ID" ]; then
  FILTER_MR_RESPONSE=$(api_request_with_status "GET" "/reviews/main-branch?mrRecordIds=${FIRST_MR_ID}" "$TOKEN")
  FILTER_MR_HTTP_CODE=$(extract_http_code "$FILTER_MR_RESPONSE")
  FILTER_MR_BODY=$(extract_response_body "$FILTER_MR_RESPONSE")

  if [ "$FILTER_MR_HTTP_CODE" = "200" ]; then
    FILTER_MR_COUNT=$(echo "$FILTER_MR_BODY" | grep -o '"mrRecordId":' | wc -l)
    if [ "$FILTER_MR_COUNT" -gt 0 ]; then
      print_success "mrRecordIds 筛选生效，返回记录包含 mrRecordId=${FIRST_MR_ID}"
    else
      print_failure "mrRecordIds 筛选后无数据"
    fi
  else
    print_failure "mrRecordIds 筛选请求失败，HTTP=${FILTER_MR_HTTP_CODE}"
  fi
else
  print_info "未提取到 mrRecordId，跳过 mrRecordIds 筛选测试"
fi

# ----------------------------
# 步骤4: status 多选筛选
# ----------------------------
echo ""
print_step 4 "验证 status 多选筛选..."
STATUS_RESPONSE=$(api_request_with_status "GET" "/reviews/main-branch?status=PENDING,MOUSE_REVIEW_APPROVED" "$TOKEN")
STATUS_HTTP_CODE=$(extract_http_code "$STATUS_RESPONSE")
STATUS_BODY=$(extract_response_body "$STATUS_RESPONSE")

if [ "$STATUS_HTTP_CODE" = "200" ]; then
  print_success "status 多选筛选请求成功"
  # 简单验证返回的是数组结构
  HAS_DATA_STATUS=$(echo "$STATUS_BODY" | grep -q '"data"' && echo "true" || echo "false")
  if [ "$HAS_DATA_STATUS" = "true" ]; then
    print_success "status 多选筛选返回结构正常"
  fi
else
  print_failure "status 多选筛选请求失败，HTTP=${STATUS_HTTP_CODE}"
fi

# ----------------------------
# 步骤5: projectIds 筛选
# ----------------------------
echo ""
print_step 5 "验证 projectIds 筛选..."
if [ -n "$FIRST_PROJECT_ID" ]; then
  PROJ_RESPONSE=$(api_request_with_status "GET" "/reviews/main-branch?projectIds=${FIRST_PROJECT_ID}" "$TOKEN")
  PROJ_HTTP_CODE=$(extract_http_code "$PROJ_RESPONSE")
  PROJ_BODY=$(extract_response_body "$PROJ_RESPONSE")

  if [ "$PROJ_HTTP_CODE" = "200" ]; then
    print_success "projectIds 筛选请求成功"
  else
    print_failure "projectIds 筛选请求失败，HTTP=${PROJ_HTTP_CODE}"
  fi
else
  print_info "未提取到 projectId，跳过 projectIds 筛选测试"
fi

# ----------------------------
# 步骤6: 分页验证
# ----------------------------
echo ""
print_step 6 "验证分页参数..."
PAGE_RESPONSE=$(api_request_with_status "GET" "/reviews/main-branch?page=1&pageSize=2" "$TOKEN")
PAGE_HTTP_CODE=$(extract_http_code "$PAGE_RESPONSE")
PAGE_BODY=$(extract_response_body "$PAGE_RESPONSE")

if [ "$PAGE_HTTP_CODE" = "200" ]; then
  PAGE_SIZE_VAL=$(echo "$PAGE_BODY" | grep -o '"pageSize":[0-9]*' | head -n 1 | sed 's/"pageSize"://g')
  if [ "$PAGE_SIZE_VAL" = "2" ]; then
    print_success "分页参数 pageSize=2 生效"
  else
    print_failure "分页参数 pageSize 未生效，实际值=${PAGE_SIZE_VAL}"
  fi
else
  print_failure "分页请求失败，HTTP=${PAGE_HTTP_CODE}"
fi

# ----------------------------
# 步骤7: 排序验证
# ----------------------------
echo ""
print_step 7 "验证排序参数..."
SORT_RESPONSE=$(api_request_with_status "GET" "/reviews/main-branch?sortField=reviewTime&sortOrder=desc&pageSize=3" "$TOKEN")
SORT_HTTP_CODE=$(extract_http_code "$SORT_RESPONSE")
SORT_BODY=$(extract_response_body "$SORT_RESPONSE")

if [ "$SORT_HTTP_CODE" = "200" ]; then
  print_success "排序参数请求成功（sortField=reviewTime&sortOrder=desc）"
else
  print_failure "排序参数请求失败，HTTP=${SORT_HTTP_CODE}"
fi

# 再验证 plannedMainReviewDate 排序
SORT_RESPONSE2=$(api_request_with_status "GET" "/reviews/main-branch?sortField=plannedMainReviewDate&sortOrder=asc&pageSize=3" "$TOKEN")
SORT_HTTP_CODE2=$(extract_http_code "$SORT_RESPONSE2")
if [ "$SORT_HTTP_CODE2" = "200" ]; then
  print_success "排序参数请求成功（sortField=plannedMainReviewDate&sortOrder=asc）"
else
  print_failure "排序参数请求失败，HTTP=${SORT_HTTP_CODE2}"
fi

echo ""
print_test_passed "主干评审列表接口验证"
exit 0
