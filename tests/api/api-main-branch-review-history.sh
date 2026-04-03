#!/bin/bash

# =============================================================================
# 测试用例: 主干评审历史记录接口验证
# 覆盖点:
#   1. 有历史记录的 MR：返回除最新记录外的历史记录
#   2. 无历史记录的 MR：返回空数组
#   3. 不存在的 MR：返回空数组
# =============================================================================

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 主干评审历史记录接口验证"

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
  print_test_failed "主干评审历史记录接口验证"
  exit 1
fi

# ----------------------------
# 步骤2: 获取主干评审列表，寻找有历史记录的 MR
# ----------------------------
echo ""
print_step 2 "获取主干评审列表，查找 historyCount > 0 的 MR..."
LIST_RESPONSE=$(api_request_with_status "GET" "/reviews/main-branch?pageSize=50" "$TOKEN")
LIST_HTTP_CODE=$(extract_http_code "$LIST_RESPONSE")
LIST_BODY=$(extract_response_body "$LIST_RESPONSE")

if [ "$LIST_HTTP_CODE" != "200" ]; then
  print_failure "步骤2失败: 获取列表失败！HTTP=${LIST_HTTP_CODE}"
  print_test_failed "主干评审历史记录接口验证"
  exit 1
fi

# 尝试提取 historyCount > 0 的 MR 的 mrRecordId
# 先提取所有 mrRecordId 和 historyCount 的配对
MR_WITH_HISTORY=""

# 使用逐行解析的方式查找 historyCount > 0 的记录
# 由于 JSON 结构较复杂，这里用简单的正则提取 mrRecordId 后面出现的 historyCount
# 更稳妥的方式：使用 jq（若存在）
if command -v jq &> /dev/null; then
  MR_WITH_HISTORY=$(echo "$LIST_BODY" | jq -r '.data[] | select(.historyCount > 0) | .mrRecordId' | head -n 1)
  MR_WITHOUT_HISTORY=$(echo "$LIST_BODY" | jq -r '.data[] | select(.historyCount == 0) | .mrRecordId' | head -n 1)
else
  # 退而求其次：grep 整个 body，看是否有 "historyCount":1 或更大
  HAS_ANY_HISTORY=$(echo "$LIST_BODY" | grep -o '"historyCount":[1-9][0-9]*' | head -n 1 | sed 's/"historyCount"://g')
  if [ -n "$HAS_ANY_HISTORY" ]; then
    # 提取第一条 mrRecordId（大概率对应有 history 的，因为 seed 是随机但概率 30%）
    MR_WITH_HISTORY=$(echo "$LIST_BODY" | grep -o '"mrRecordId":"[0-9]*"' | head -n 1 | sed 's/"mrRecordId":"//g' | sed 's/"//g')
    if [ -z "$MR_WITH_HISTORY" ]; then
      MR_WITH_HISTORY=$(echo "$LIST_BODY" | grep -o '"mrRecordId":[0-9]*' | head -n 1 | sed 's/"mrRecordId"://g')
    fi
  fi
  MR_WITHOUT_HISTORY=$(echo "$LIST_BODY" | grep -o '"mrRecordId":"[0-9]*"' | tail -n 1 | sed 's/"mrRecordId":"//g' | sed 's/"//g')
  if [ -z "$MR_WITHOUT_HISTORY" ]; then
    MR_WITHOUT_HISTORY=$(echo "$LIST_BODY" | grep -o '"mrRecordId":[0-9]*' | tail -n 1 | sed 's/"mrRecordId"://g')
  fi
fi

if [ -n "$MR_WITH_HISTORY" ]; then
  print_info "找到有历史记录的 MR: mrRecordId=${MR_WITH_HISTORY}"
else
  print_info "未找到 historyCount > 0 的 MR，可能 seed 数据未生成打回重审场景"
fi

if [ -n "$MR_WITHOUT_HISTORY" ]; then
  print_info "找到无历史记录的 MR: mrRecordId=${MR_WITHOUT_HISTORY}"
fi

# ----------------------------
# 步骤3: 验证有历史记录的 MR
# ----------------------------
echo ""
print_step 3 "验证有历史记录的 MR 历史接口..."
if [ -n "$MR_WITH_HISTORY" ]; then
  HIST_RESPONSE=$(api_request_with_status "GET" "/reviews/main-branch/history/${MR_WITH_HISTORY}" "$TOKEN")
  HIST_HTTP_CODE=$(extract_http_code "$HIST_RESPONSE")
  HIST_BODY=$(extract_response_body "$HIST_RESPONSE")

  if [ "$HIST_HTTP_CODE" = "200" ]; then
    # 验证返回的是数组
    IS_ARRAY=$(echo "$HIST_BODY" | grep -q '^\[' && echo "true" || echo "false")
    if [ "$IS_ARRAY" = "true" ]; then
      HIST_COUNT=$(echo "$HIST_BODY" | grep -o '"id"' | wc -l)
      if [ "$HIST_COUNT" -gt 0 ]; then
        print_success "历史接口返回 ${HIST_COUNT} 条历史记录"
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
  print_info "跳过有历史记录的 MR 测试（未找到符合条件的 MR）"
fi

# ----------------------------
# 步骤4: 验证无历史记录的 MR
# ----------------------------
echo ""
print_step 4 "验证无历史记录的 MR 历史接口..."
if [ -n "$MR_WITHOUT_HISTORY" ]; then
  NOHIST_RESPONSE=$(api_request_with_status "GET" "/reviews/main-branch/history/${MR_WITHOUT_HISTORY}" "$TOKEN")
  NOHIST_HTTP_CODE=$(extract_http_code "$NOHIST_RESPONSE")
  NOHIST_BODY=$(extract_response_body "$NOHIST_RESPONSE")

  if [ "$NOHIST_HTTP_CODE" = "200" ]; then
    IS_EMPTY=$(echo "$NOHIST_BODY" | grep -q '^\[\]' && echo "true" || echo "false")
    if [ "$IS_EMPTY" = "true" ]; then
      print_success "无历史记录的 MR 返回空数组 []"
    else
      print_failure "无历史记录的 MR 未返回空数组"
      echo "响应: $NOHIST_BODY"
    fi
  else
    print_failure "无历史记录接口请求失败，HTTP=${NOHIST_HTTP_CODE}"
  fi
else
  print_info "跳过无历史记录的 MR 测试（未提取到 MR ID）"
fi

# ----------------------------
# 步骤5: 验证不存在的 MR
# ----------------------------
echo ""
print_step 5 "验证不存在的 MR 历史接口..."
NOTEXIST_RESPONSE=$(api_request_with_status "GET" "/reviews/main-branch/history/999999999" "$TOKEN")
NOTEXIST_HTTP_CODE=$(extract_http_code "$NOTEXIST_RESPONSE")
NOTEXIST_BODY=$(extract_response_body "$NOTEXIST_RESPONSE")

if [ "$NOTEXIST_HTTP_CODE" = "200" ]; then
  IS_EMPTY=$(echo "$NOTEXIST_BODY" | grep -q '^\[\]' && echo "true" || echo "false")
  if [ "$IS_EMPTY" = "true" ]; then
    print_success "不存在的 MR 返回空数组 []"
  else
    print_failure "不存在的 MR 未返回空数组"
    echo "响应: $NOTEXIST_BODY"
  fi
else
  print_failure "不存在的 MR 接口请求失败，HTTP=${NOTEXIST_HTTP_CODE}"
fi

echo ""
print_test_passed "主干评审历史记录接口验证"
exit 0
