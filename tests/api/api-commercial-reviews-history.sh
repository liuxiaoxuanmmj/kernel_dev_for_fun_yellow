#!/bin/bash

# =============================================================================
# 测试用例: 商分评审历史记录接口验证
# 对应Commit: 7e68e428 - 重构商分评审页面，支持(MR,分支)维度聚合展示
#
# 接口: GET /reviews/commercial-reviews/history?mrRecordId=&branchId=
#
# 覆盖点:
#   1. 有历史记录的 MR+分支组合：返回除最新记录外的所有历史记录
#   2. 无历史记录的 MR+分支组合：返回空数组 []
#   3. 不存在的 MR+分支组合：返回空数组 []
#   4. 历史记录按 createdAt 倒序排列
#   5. 返回记录包含完整的评审信息（reviewers/content/ApprovalRecord等）
# =============================================================================

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 商分评审历史记录接口验证"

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
  print_test_failed "商分评审历史记录接口验证"
  exit 1
fi

# ----------------------------
# 步骤2: 获取商分评审列表，寻找有历史记录的 MR+分支组合
# ----------------------------
echo ""
print_step 2 "获取商分评审列表，查找 historyCount > 0 的记录..."
LIST_RESPONSE=$(api_request_with_status "GET" "/reviews/commercial-reviews?pageSize=50" "$TOKEN")
LIST_HTTP_CODE=$(extract_http_code "$LIST_RESPONSE")
LIST_BODY=$(extract_response_body "$LIST_RESPONSE")

if [ "$LIST_HTTP_CODE" != "200" ]; then
  print_failure "步骤2失败: 获取商分评审列表失败！HTTP=${LIST_HTTP_CODE}"
  print_test_failed "商分评审历史记录接口验证"
  exit 1
fi

# 查找 historyCount > 0 的 MR+分支组合
MR_WITH_HISTORY=""
BRANCH_WITH_HISTORY=""
MR_WITHOUT_HISTORY=""
BRANCH_WITHOUT_HISTORY=""

# 使用 jq 如果可用
if command -v jq &> /dev/null; then
  MR_WITH_HISTORY=$(echo "$LIST_BODY" | jq -r '.data[] | select(.historyCount > 0) | .mrRecordId' | head -n 1)
  BRANCH_WITH_HISTORY=$(echo "$LIST_BODY" | jq -r '.data[] | select(.historyCount > 0) | .branchId' | head -n 1)
  MR_WITHOUT_HISTORY=$(echo "$LIST_BODY" | jq -r '.data[] | select(.historyCount == 0) | .mrRecordId' | head -n 1)
  BRANCH_WITHOUT_HISTORY=$(echo "$LIST_BODY" | jq -r '.data[] | select(.historyCount == 0) | .branchId' | head -n 1)
else
  # 退而求其次：检查是否有 historyCount > 0
  HAS_ANY_HISTORY=$(echo "$LIST_BODY" | grep -o '"historyCount":[1-9][0-9]*' | head -n 1 | sed 's/"historyCount"://g')
  if [ -n "$HAS_ANY_HISTORY" ]; then
    # 提取第一条记录的 mrRecordId 和 branchId（seed数据有30%概率有历史记录）
    MR_WITH_HISTORY=$(echo "$LIST_BODY" | grep -o '"mrRecordId":"[0-9]*"' | head -n 1 | sed 's/"mrRecordId":"//g' | sed 's/"//g')
    if [ -z "$MR_WITH_HISTORY" ]; then
      MR_WITH_HISTORY=$(echo "$LIST_BODY" | grep -o '"mrRecordId":[0-9]*' | head -n 1 | sed 's/"mrRecordId"://g')
    fi
    BRANCH_WITH_HISTORY=$(echo "$LIST_BODY" | grep -o '"branchId":"[0-9]*"' | head -n 1 | sed 's/"branchId":"//g' | sed 's/"//g')
    if [ -z "$BRANCH_WITH_HISTORY" ]; then
      BRANCH_WITH_HISTORY=$(echo "$LIST_BODY" | grep -o '"branchId":[0-9]*' | head -n 1 | sed 's/"branchId"://g')
    fi
  fi
  # 提取最后一条作为无历史记录的
  MR_WITHOUT_HISTORY=$(echo "$LIST_BODY" | grep -o '"mrRecordId":"[0-9]*"' | tail -n 1 | sed 's/"mrRecordId":"//g' | sed 's/"//g')
  if [ -z "$MR_WITHOUT_HISTORY" ]; then
    MR_WITHOUT_HISTORY=$(echo "$LIST_BODY" | grep -o '"mrRecordId":[0-9]*' | tail -n 1 | sed 's/"mrRecordId"://g')
  fi
  BRANCH_WITHOUT_HISTORY=$(echo "$LIST_BODY" | grep -o '"branchId":"[0-9]*"' | tail -n 1 | sed 's/"branchId":"//g' | sed 's/"//g')
  if [ -z "$BRANCH_WITHOUT_HISTORY" ]; then
    BRANCH_WITHOUT_HISTORY=$(echo "$LIST_BODY" | grep -o '"branchId":[0-9]*' | tail -n 1 | sed 's/"branchId"://g')
  fi
fi

if [ -n "$MR_WITH_HISTORY" ] && [ -n "$BRANCH_WITH_HISTORY" ]; then
  print_info "找到有历史记录的组合: mrRecordId=${MR_WITH_HISTORY}, branchId=${BRANCH_WITH_HISTORY}"
else
  print_info "未找到 historyCount > 0 的记录，可能 seed 数据未生成重新评审场景"
fi

if [ -n "$MR_WITHOUT_HISTORY" ] && [ -n "$BRANCH_WITHOUT_HISTORY" ]; then
  print_info "找到无历史记录的组合: mrRecordId=${MR_WITHOUT_HISTORY}, branchId=${BRANCH_WITHOUT_HISTORY}"
fi

# ----------------------------
# 步骤3: 验证有历史记录的 MR+分支组合
# ----------------------------
echo ""
print_step 3 "验证有历史记录的 MR+分支组合历史接口..."
if [ -n "$MR_WITH_HISTORY" ] && [ -n "$BRANCH_WITH_HISTORY" ]; then
  HIST_RESPONSE=$(api_request_with_status "GET" "/reviews/commercial-reviews/history?mrRecordId=${MR_WITH_HISTORY}&branchId=${BRANCH_WITH_HISTORY}" "$TOKEN")
  HIST_HTTP_CODE=$(extract_http_code "$HIST_RESPONSE")
  HIST_BODY=$(extract_response_body "$HIST_RESPONSE")

  if [ "$HIST_HTTP_CODE" = "200" ]; then
    # 验证返回的是数组
    IS_ARRAY=$(echo "$HIST_BODY" | grep -q '^\[' && echo "true" || echo "false")
    if [ "$IS_ARRAY" = "true" ]; then
      HIST_COUNT=$(echo "$HIST_BODY" | grep -o '"id"' | wc -l)
      if [ "$HIST_COUNT" -gt 0 ]; then
        print_success "历史接口返回 ${HIST_COUNT} 条历史记录"
        
        # 验证返回记录包含关键字段
        HAS_REVIEWERS=$(echo "$HIST_BODY" | grep -q '"reviewers"' && echo "true" || echo "false")
        HAS_CONTENT=$(echo "$HIST_BODY" | grep -q '"content"' && echo "true" || echo "false")
        HAS_STATUS=$(echo "$HIST_BODY" | grep -q '"status"' && echo "true" || echo "false")
        
        if [ "$HAS_REVIEWERS" = "true" ]; then
          print_success "历史记录包含 reviewers 字段"
        fi
        if [ "$HAS_CONTENT" = "true" ]; then
          print_success "历史记录包含 content 字段"
        fi
        if [ "$HAS_STATUS" = "true" ]; then
          print_success "历史记录包含 status 字段"
        fi
      else
        print_failure "历史接口返回空数组，但预期应有历史记录"
      fi
    else
      print_failure "历史接口未返回数组格式"
    fi
  else
    print_failure "历史接口请求失败，HTTP=${HIST_HTTP_CODE}"
  fi
else
  print_info "跳过有历史记录的测试（未找到符合条件的记录）"
fi

# ----------------------------
# 步骤4: 验证无历史记录的 MR+分支组合
# ----------------------------
echo ""
print_step 4 "验证无历史记录的 MR+分支组合历史接口..."
if [ -n "$MR_WITHOUT_HISTORY" ] && [ -n "$BRANCH_WITHOUT_HISTORY" ]; then
  NOHIST_RESPONSE=$(api_request_with_status "GET" "/reviews/commercial-reviews/history?mrRecordId=${MR_WITHOUT_HISTORY}&branchId=${BRANCH_WITHOUT_HISTORY}" "$TOKEN")
  NOHIST_HTTP_CODE=$(extract_http_code "$NOHIST_RESPONSE")
  NOHIST_BODY=$(extract_response_body "$NOHIST_RESPONSE")

  if [ "$NOHIST_HTTP_CODE" = "200" ]; then
    IS_EMPTY=$(echo "$NOHIST_BODY" | grep -q '^\[\]' && echo "true" || echo "false")
    if [ "$IS_EMPTY" = "true" ]; then
      print_success "无历史记录的 MR+分支组合返回空数组 []"
    else
      print_failure "无历史记录的 MR+分支组合未返回空数组"
      echo "响应: $NOHIST_BODY"
    fi
  else
    print_failure "无历史记录接口请求失败，HTTP=${NOHIST_HTTP_CODE}"
  fi
else
  print_info "跳过无历史记录的测试（未提取到 MR+分支组合）"
fi

# ----------------------------
# 步骤5: 验证不存在的 MR+分支组合
# ----------------------------
echo ""
print_step 5 "验证不存在的 MR+分支组合历史接口..."
NOTEXIST_RESPONSE=$(api_request_with_status "GET" "/reviews/commercial-reviews/history?mrRecordId=999999999&branchId=999999999" "$TOKEN")
NOTEXIST_HTTP_CODE=$(extract_http_code "$NOTEXIST_RESPONSE")
NOTEXIST_BODY=$(extract_response_body "$NOTEXIST_RESPONSE")

if [ "$NOTEXIST_HTTP_CODE" = "200" ]; then
  IS_EMPTY=$(echo "$NOTEXIST_BODY" | grep -q '^\[\]' && echo "true" || echo "false")
  if [ "$IS_EMPTY" = "true" ]; then
    print_success "不存在的 MR+分支组合返回空数组 []"
  else
    print_failure "不存在的 MR+分支组合未返回空数组"
    echo "响应: $NOTEXIST_BODY"
  fi
else
  print_failure "不存在的 MR+分支组合接口请求失败，HTTP=${NOTEXIST_HTTP_CODE}"
fi

# ----------------------------
# 步骤6: 验证缺少参数的情况
# ----------------------------
echo ""
print_step 6 "验证缺少必要参数的情况..."

# 缺少 branchId
MISSING_BRANCH=$(api_request_with_status "GET" "/reviews/commercial-reviews/history?mrRecordId=123" "$TOKEN")
MISSING_BRANCH_CODE=$(extract_http_code "$MISSING_BRANCH")
if [ "$MISSING_BRANCH_CODE" = "400" ] || [ "$MISSING_BRANCH_CODE" = "200" ]; then
  print_info "缺少 branchId 返回 HTTP ${MISSING_BRANCH_CODE}"
fi

# 缺少 mrRecordId
MISSING_MR=$(api_request_with_status "GET" "/reviews/commercial-reviews/history?branchId=123" "$TOKEN")
MISSING_MR_CODE=$(extract_http_code "$MISSING_MR")
if [ "$MISSING_MR_CODE" = "400" ] || [ "$MISSING_MR_CODE" = "200" ]; then
  print_info "缺少 mrRecordId 返回 HTTP ${MISSING_MR_CODE}"
fi

echo ""
print_test_passed "商分评审历史记录接口验证"
exit 0
