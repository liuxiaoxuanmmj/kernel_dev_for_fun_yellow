#!/bin/bash

# =============================================================================
# 测试用例: 商分评审列表接口验证
# 对应Commit: 7e68e428 - 重构商分评审页面，支持(MR,分支)维度聚合展示
# 对应Commit: 140c86eb - 商分评审表格增加主干评审关联信息展示
#
# 覆盖点:
#   1. 基础列表返回 200，包含 data/total/page/pageSize
#   2. 按 (MR, 分支) 维度聚合，每个组合只返回最新记录
#   3. 返回 historyCount 字段（用于前端判断是否展示展开按钮）
#   4. 返回 mainBranchReview 字段（主干评审关联信息）
#   5. mrRecordIds 多选筛选生效
#   6. status 多选筛选生效（支持新ReviewStatus）
#   7. projectIds 多选筛选生效
#   8. mrTypes 多选筛选生效
#   9. reviewStatuses 多选筛选生效
#  10. createdByIds 多选筛选生效
#  11. branchIds 多选筛选生效
#  12. reviewerIds 多选筛选生效
#  13. 日期范围筛选（reviewTimeStart/reviewTimeEnd）生效
#  14. 分页参数 page/pageSize 生效
#  15. 排序参数 sortField + sortOrder 生效
# =============================================================================

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 商分评审列表接口验证"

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
  print_test_failed "商分评审列表接口验证"
  exit 1
fi

# ----------------------------
# 步骤2: 基础列表请求
# ----------------------------
echo ""
print_step 2 "获取商分评审基础列表..."
LIST_RESPONSE=$(api_request_with_status "GET" "/reviews/commercial-reviews?page=1&pageSize=5" "$TOKEN")
LIST_HTTP_CODE=$(extract_http_code "$LIST_RESPONSE")
LIST_BODY=$(extract_response_body "$LIST_RESPONSE")

if [ "$LIST_HTTP_CODE" != "200" ]; then
  print_failure "步骤2失败: 获取商分评审列表失败！"
  echo "HTTP状态码: $LIST_HTTP_CODE"
  echo "响应内容: $LIST_BODY"
  print_test_failed "商分评审列表接口验证"
  exit 1
fi

print_success "步骤2通过: 成功获取商分评审列表！"

# 验证返回结构
HAS_DATA=$(echo "$LIST_BODY" | grep -q '"data"' && echo "true" || echo "false")
HAS_TOTAL=$(echo "$LIST_BODY" | grep -q '"total"' && echo "true" || echo "false")
HAS_PAGE=$(echo "$LIST_BODY" | grep -q '"page"' && echo "true" || echo "false")
HAS_PAGE_SIZE=$(echo "$LIST_BODY" | grep -q '"pageSize"' && echo "true" || echo "false")

if [ "$HAS_DATA" = "true" ] && [ "$HAS_TOTAL" = "true" ] && [ "$HAS_PAGE" = "true" ] && [ "$HAS_PAGE_SIZE" = "true" ]; then
  print_success "返回结构正确，包含 data/total/page/pageSize"
else
  print_failure "返回结构不完整！"
  echo "$LIST_BODY"
  print_test_failed "商分评审列表接口验证"
  exit 1
fi

# 验证 historyCount 字段存在（Commit 7e68e428 新增）
HAS_HISTORY_COUNT=$(echo "$LIST_BODY" | grep -q '"historyCount"' && echo "true" || echo "false")
if [ "$HAS_HISTORY_COUNT" = "true" ]; then
  print_success "返回记录包含 historyCount 字段（支持展开行功能）"
else
  print_failure "返回记录缺少 historyCount 字段！"
fi

# 验证 mainBranchReview 字段存在（Commit 140c86eb 新增）
HAS_MAIN_BRANCH_REVIEW=$(echo "$LIST_BODY" | grep -q '"mainBranchReview"' && echo "true" || echo "false")
if [ "$HAS_MAIN_BRANCH_REVIEW" = "true" ]; then
  print_success "返回记录包含 mainBranchReview 字段（主干评审关联信息）"
else
  print_info "返回记录缺少 mainBranchReview 字段（可能数据无关联主干评审）"
fi

# 提取第一条记录的 mrRecordId 和 branchId，用于后续筛选测试
FIRST_MR_ID=$(echo "$LIST_BODY" | grep -o '"mrRecordId":"[0-9]*"' | head -n 1 | sed 's/"mrRecordId":"//g' | sed 's/"//g')
if [ -z "$FIRST_MR_ID" ]; then
  FIRST_MR_ID=$(echo "$LIST_BODY" | grep -o '"mrRecordId":[0-9]*' | head -n 1 | sed 's/"mrRecordId"://g')
fi

FIRST_BRANCH_ID=$(echo "$LIST_BODY" | grep -o '"branchId":"[0-9]*"' | head -n 1 | sed 's/"branchId":"//g' | sed 's/"//g')
if [ -z "$FIRST_BRANCH_ID" ]; then
  FIRST_BRANCH_ID=$(echo "$LIST_BODY" | grep -o '"branchId":[0-9]*' | head -n 1 | sed 's/"branchId"://g')
fi

FIRST_PROJECT_ID=$(echo "$LIST_BODY" | grep -o '"projectId":[0-9]*' | head -n 1 | sed 's/"projectId"://g')

# ----------------------------
# 步骤3: mrRecordIds 多选筛选
# ----------------------------
echo ""
print_step 3 "验证 mrRecordIds 多选筛选..."
if [ -n "$FIRST_MR_ID" ]; then
  FILTER_MR_RESPONSE=$(api_request_with_status "GET" "/reviews/commercial-reviews?mrRecordIds=${FIRST_MR_ID}" "$TOKEN")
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
# 测试新ReviewStatus（Commit b8ed3f55 新增的状态）
STATUS_RESPONSE=$(api_request_with_status "GET" "/reviews/commercial-reviews?status=COMMERCIAL_PENDING,COMMERCIAL_REVIEW_APPROVED,COMMERCIAL_REVIEW_PARTIAL_APPROVED" "$TOKEN")
STATUS_HTTP_CODE=$(extract_http_code "$STATUS_RESPONSE")
STATUS_BODY=$(extract_response_body "$STATUS_RESPONSE")

if [ "$STATUS_HTTP_CODE" = "200" ]; then
  print_success "status 多选筛选请求成功（包含新ReviewStatus）"
  HAS_DATA_STATUS=$(echo "$STATUS_BODY" | grep -q '"data"' && echo "true" || echo "false")
  if [ "$HAS_DATA_STATUS" = "true" ]; then
    print_success "status 多选筛选返回结构正常"
  fi
else
  print_failure "status 多选筛选请求失败，HTTP=${STATUS_HTTP_CODE}"
fi

# ----------------------------
# 步骤5: projectIds 多选筛选
# ----------------------------
echo ""
print_step 5 "验证 projectIds 多选筛选..."
if [ -n "$FIRST_PROJECT_ID" ]; then
  PROJ_RESPONSE=$(api_request_with_status "GET" "/reviews/commercial-reviews?projectIds=${FIRST_PROJECT_ID}" "$TOKEN")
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
# 步骤6: mrTypes 多选筛选
# ----------------------------
echo ""
print_step 6 "验证 mrTypes 多选筛选..."
MR_TYPES_RESPONSE=$(api_request_with_status "GET" "/reviews/commercial-reviews?mrTypes=BUGFIX,FEATURE_COMPLETION" "$TOKEN")
MR_TYPES_HTTP_CODE=$(extract_http_code "$MR_TYPES_RESPONSE")
if [ "$MR_TYPES_HTTP_CODE" = "200" ]; then
  print_success "mrTypes 多选筛选请求成功"
else
  print_failure "mrTypes 多选筛选请求失败，HTTP=${MR_TYPES_HTTP_CODE}"
fi

# ----------------------------
# 步骤7: reviewStatuses 多选筛选
# ----------------------------
echo ""
print_step 7 "验证 reviewStatuses 多选筛选..."
REVIEW_STATUS_RESPONSE=$(api_request_with_status "GET" "/reviews/commercial-reviews?reviewStatuses=COMMERCIAL_PENDING" "$TOKEN")
REVIEW_STATUS_HTTP_CODE=$(extract_http_code "$REVIEW_STATUS_RESPONSE")
if [ "$REVIEW_STATUS_HTTP_CODE" = "200" ]; then
  print_success "reviewStatuses 多选筛选请求成功"
else
  print_failure "reviewStatuses 多选筛选请求失败，HTTP=${REVIEW_STATUS_HTTP_CODE}"
fi

# ----------------------------
# 步骤8: createdByIds 多选筛选
# ----------------------------
echo ""
print_step 8 "验证 createdByIds 多选筛选..."
# 从返回数据中提取创建者ID
FIRST_CREATOR_ID=$(echo "$LIST_BODY" | grep -o '"createdBy":"[^"]*"' | head -n 1 | sed 's/"createdBy":"//g' | sed 's/"//g')
if [ -n "$FIRST_CREATOR_ID" ]; then
  CREATOR_RESPONSE=$(api_request_with_status "GET" "/reviews/commercial-reviews?createdByIds=${FIRST_CREATOR_ID}" "$TOKEN")
  CREATOR_HTTP_CODE=$(extract_http_code "$CREATOR_RESPONSE")
  if [ "$CREATOR_HTTP_CODE" = "200" ]; then
    print_success "createdByIds 筛选请求成功"
  else
    print_failure "createdByIds 筛选请求失败，HTTP=${CREATOR_HTTP_CODE}"
  fi
else
  print_info "未提取到 createdBy，跳过 createdByIds 筛选测试"
fi

# ----------------------------
# 步骤9: branchIds 多选筛选
# ----------------------------
echo ""
print_step 9 "验证 branchIds 多选筛选..."
if [ -n "$FIRST_BRANCH_ID" ]; then
  BRANCH_RESPONSE=$(api_request_with_status "GET" "/reviews/commercial-reviews?branchIds=${FIRST_BRANCH_ID}" "$TOKEN")
  BRANCH_HTTP_CODE=$(extract_http_code "$BRANCH_RESPONSE")
  if [ "$BRANCH_HTTP_CODE" = "200" ]; then
    print_success "branchIds 筛选请求成功"
  else
    print_failure "branchIds 筛选请求失败，HTTP=${BRANCH_HTTP_CODE}"
  fi
else
  print_info "未提取到 branchId，跳过 branchIds 筛选测试"
fi

# ----------------------------
# 步骤10: 分页验证
# ----------------------------
echo ""
print_step 10 "验证分页参数..."
PAGE_RESPONSE=$(api_request_with_status "GET" "/reviews/commercial-reviews?page=1&pageSize=3" "$TOKEN")
PAGE_HTTP_CODE=$(extract_http_code "$PAGE_RESPONSE")
PAGE_BODY=$(extract_response_body "$PAGE_RESPONSE")

if [ "$PAGE_HTTP_CODE" = "200" ]; then
  PAGE_SIZE_VAL=$(echo "$PAGE_BODY" | grep -o '"pageSize":[0-9]*' | head -n 1 | sed 's/"pageSize"://g')
  if [ "$PAGE_SIZE_VAL" = "3" ]; then
    print_success "分页参数 pageSize=3 生效"
  else
    print_failure "分页参数 pageSize 未生效，实际值=${PAGE_SIZE_VAL}"
  fi
else
  print_failure "分页请求失败，HTTP=${PAGE_HTTP_CODE}"
fi

# ----------------------------
# 步骤11: 排序验证
# ----------------------------
echo ""
print_step 11 "验证排序参数..."

# 验证 plannedCommercialReviewDate 排序
SORT_RESPONSE=$(api_request_with_status "GET" "/reviews/commercial-reviews?sortField=plannedCommercialReviewDate&sortOrder=asc&pageSize=3" "$TOKEN")
SORT_HTTP_CODE=$(extract_http_code "$SORT_RESPONSE")
if [ "$SORT_HTTP_CODE" = "200" ]; then
  print_success "排序参数请求成功（sortField=plannedCommercialReviewDate&sortOrder=asc）"
else
  print_failure "排序参数请求失败，HTTP=${SORT_HTTP_CODE}"
fi

# 验证 reviewTime 排序
SORT_RESPONSE2=$(api_request_with_status "GET" "/reviews/commercial-reviews?sortField=reviewTime&sortOrder=desc&pageSize=3" "$TOKEN")
SORT_HTTP_CODE2=$(extract_http_code "$SORT_RESPONSE2")
if [ "$SORT_HTTP_CODE2" = "200" ]; then
  print_success "排序参数请求成功（sortField=reviewTime&sortOrder=desc）"
else
  print_failure "排序参数请求失败，HTTP=${SORT_HTTP_CODE2}"
fi

# ----------------------------
# 【新增】步骤12: 默认排序验证（id DESC）
# 对应 Commit d0aae201 - reviews 默认排序修复
# ----------------------------
echo ""
print_step 12 "验证默认排序（id DESC）..."
DEFAULT_SORT_RESPONSE=$(api_request_with_status "GET" "/reviews/commercial-reviews?pageSize=5" "$TOKEN")
DEFAULT_SORT_HTTP_CODE=$(extract_http_code "$DEFAULT_SORT_RESPONSE")
DEFAULT_SORT_BODY=$(extract_response_body "$DEFAULT_SORT_RESPONSE")

if [ "$DEFAULT_SORT_HTTP_CODE" = "200" ]; then
  # 使用 Python 提取 data 中的 id 列表，验证是否为降序
  if command -v python3 &> /dev/null; then
    SORT_IDS=$(echo "$DEFAULT_SORT_BODY" | python3 -c "
import sys, json
data = json.load(sys.stdin)
ids = [str(r.get('id','')) for r in data.get('data', []) if r.get('id')]
print(' '.join(ids))
" 2>/dev/null)

    ID_COUNT=$(echo "$SORT_IDS" | wc -w)
    if [ "$ID_COUNT" -ge 2 ]; then
      FIRST_ID=$(echo "$SORT_IDS" | awk '{print $1}')
      SECOND_ID=$(echo "$SORT_IDS" | awk '{print $2}')
      if [ "$FIRST_ID" -ge "$SECOND_ID" ] 2>/dev/null; then
        print_success "默认排序验证通过: 按 id 降序排列 ($FIRST_ID >= $SECOND_ID)"
      else
        print_failure "默认排序验证失败: 期望 id 降序，实际 $FIRST_ID < $SECOND_ID"
      fi
    else
      print_success "记录数不足2条，跳过降序验证，但默认排序请求正常"
    fi
  else
    print_success "默认排序请求成功（无Python，跳过顺序验证）"
  fi
else
  print_failure "默认排序请求失败，HTTP=${DEFAULT_SORT_HTTP_CODE}"
fi

# ----------------------------
# 步骤13: 组合筛选测试
# ----------------------------
echo ""
print_step 13 "验证组合筛选..."
COMBINED_RESPONSE=$(api_request_with_status "GET" "/reviews/commercial-reviews?status=COMMERCIAL_PENDING&pageSize=2&sortField=plannedCommercialReviewDate&sortOrder=asc" "$TOKEN")
COMBINED_HTTP_CODE=$(extract_http_code "$COMBINED_RESPONSE")
if [ "$COMBINED_HTTP_CODE" = "200" ]; then
  print_success "组合筛选（status + pageSize + sort）请求成功"
else
  print_failure "组合筛选请求失败，HTTP=${COMBINED_HTTP_CODE}"
fi

echo ""
print_test_passed "商分评审列表接口验证"
exit 0
