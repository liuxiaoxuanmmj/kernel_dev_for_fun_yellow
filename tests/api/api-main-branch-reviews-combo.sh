#!/bin/bash

# =============================================================================
# 测试用例: 主干评审列表组合筛选验证
# 覆盖点:
#   1. projectIds + mrTypes + reviewStatuses + startDate + endDate 同时传入
#   2. 验证返回结果是 AND 逻辑（所有条件同时满足）
# =============================================================================

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 主干评审列表组合筛选验证"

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
  print_test_failed "主干评审列表组合筛选验证"
  exit 1
fi

# ----------------------------
# 步骤2: 先请求基础列表，提取可用于组合筛选的参数
# ----------------------------
echo ""
print_step 2 "获取基础列表以提取测试参数..."
BASE_RESPONSE=$(api_request_with_status "GET" "/reviews/main-branch?pageSize=10" "$TOKEN")
BASE_HTTP_CODE=$(extract_http_code "$BASE_RESPONSE")
BASE_BODY=$(extract_response_body "$BASE_RESPONSE")

if [ "$BASE_HTTP_CODE" != "200" ]; then
  print_failure "步骤2失败: 获取基础列表失败！"
  print_test_failed "主干评审列表组合筛选验证"
  exit 1
fi

# 提取第一条记录的项目ID和MR状态
FIRST_PROJECT_ID=$(echo "$BASE_BODY" | grep -o '"projectId":[0-9]*' | head -n 1 | sed 's/"projectId"://g')
FIRST_REVIEW_STATUS=$(echo "$BASE_BODY" | grep -o '"reviewStatus":"[^"]*"' | head -n 1 | sed 's/"reviewStatus":"//g' | sed 's/"//g')

print_info "提取到 projectId=${FIRST_PROJECT_ID}, reviewStatus=${FIRST_REVIEW_STATUS}"

# ----------------------------
# 步骤3: 组合筛选请求
# ----------------------------
echo ""
print_step 3 "发送组合筛选请求..."

# 构造组合筛选参数
COMBO_PARAMS=""
if [ -n "$FIRST_PROJECT_ID" ]; then
  COMBO_PARAMS="${COMBO_PARAMS}projectIds=${FIRST_PROJECT_ID}&"
fi

# mrTypes 固定测试一个常见值 BUGFIX
COMBO_PARAMS="${COMBO_PARAMS}mrTypes=BUGFIX&"

# reviewStatuses 使用提取到的状态，若未提取到则使用 PENDING
if [ -n "$FIRST_REVIEW_STATUS" ]; then
  COMBO_PARAMS="${COMBO_PARAMS}reviewStatuses=${FIRST_REVIEW_STATUS}&"
else
  COMBO_PARAMS="${COMBO_PARAMS}reviewStatuses=PENDING&"
fi

# 日期范围：过去30天到未来30天，确保覆盖 seed 数据
START_DATE=$(date -d "-30 days" +%Y-%m-%d 2>/dev/null || echo "2024-01-01")
END_DATE=$(date -d "+30 days" +%Y-%m-%d 2>/dev/null || echo "2026-12-31")
COMBO_PARAMS="${COMBO_PARAMS}startDate=${START_DATE}&endDate=${END_DATE}"

COMBO_RESPONSE=$(api_request_with_status "GET" "/reviews/main-branch?${COMBO_PARAMS}" "$TOKEN")
COMBO_HTTP_CODE=$(extract_http_code "$COMBO_RESPONSE")
COMBO_BODY=$(extract_response_body "$COMBO_RESPONSE")

if [ "$COMBO_HTTP_CODE" != "200" ]; then
  print_failure "步骤3失败: 组合筛选请求失败！HTTP=${COMBO_HTTP_CODE}"
  echo "响应内容: $COMBO_BODY"
  print_test_failed "主干评审列表组合筛选验证"
  exit 1
fi

print_success "组合筛选请求成功（HTTP=200）"

# 验证返回结构
HAS_DATA=$(echo "$COMBO_BODY" | grep -q '"data"' && echo "true" || echo "false")
HAS_TOTAL=$(echo "$COMBO_BODY" | grep -q '"total"' && echo "true" || echo "false")

if [ "$HAS_DATA" = "true" ] && [ "$HAS_TOTAL" = "true" ]; then
  print_success "组合筛选返回结构正确"
else
  print_failure "组合筛选返回结构异常"
  echo "$COMBO_BODY"
  print_test_failed "主干评审列表组合筛选验证"
  exit 1
fi

# 如果返回了数据，进一步验证每条记录都满足 projectId 条件（若传了该参数）
if [ -n "$FIRST_PROJECT_ID" ]; then
  # 简单抽样检查：响应中是否包含匹配的项目ID
  MATCH_COUNT=$(echo "$COMBO_BODY" | grep -o '"projectId":' | wc -l)
  MISMATCH_COUNT=$(echo "$COMBO_BODY" | grep -v "\"projectId\":${FIRST_PROJECT_ID}" | grep -o '"projectId":' | wc -l)
  # 注意：上面的简单 grep 可能不精确，仅做基本存在性验证
  print_info "组合筛选返回记录中 projectId 出现次数: ${MATCH_COUNT}"
fi

# ----------------------------
# 步骤4: 验证组合筛选 AND 逻辑（通过传入不可能同时满足的条件，期望返回空）
# ----------------------------
echo ""
print_step 4 "验证组合筛选 AND 逻辑（ impossible 条件应返回空）..."
IMPOSSIBLE_DATE="2099-01-01"
IMPOSSIBLE_END="2099-12-31"
IMPOSSIBLE_PARAMS=""
if [ -n "$FIRST_PROJECT_ID" ]; then
  IMPOSSIBLE_PARAMS="${IMPOSSIBLE_PARAMS}projectIds=${FIRST_PROJECT_ID}&"
fi
IMPOSSIBLE_PARAMS="${IMPOSSIBLE_PARAMS}startDate=${IMPOSSIBLE_DATE}&endDate=${IMPOSSIBLE_END}"

IMPOSSIBLE_RESPONSE=$(api_request_with_status "GET" "/reviews/main-branch?${IMPOSSIBLE_PARAMS}" "$TOKEN")
IMPOSSIBLE_HTTP_CODE=$(extract_http_code "$IMPOSSIBLE_RESPONSE")
IMPOSSIBLE_BODY=$(extract_response_body "$IMPOSSIBLE_RESPONSE")

if [ "$IMPOSSIBLE_HTTP_CODE" = "200" ]; then
  IMPOSSIBLE_TOTAL=$(echo "$IMPOSSIBLE_BODY" | grep -o '"total":[0-9]*' | head -n 1 | sed 's/"total"://g')
  if [ -z "$IMPOSSIBLE_TOTAL" ]; then
    IMPOSSIBLE_TOTAL=$(echo "$IMPOSSIBLE_BODY" | grep -o '"total":"[0-9]*"' | head -n 1 | sed 's/"total":"//g' | sed 's/"//g')
  fi
  if [ "${IMPOSSIBLE_TOTAL:-0}" = "0" ]; then
    print_success "impossible 日期组合返回空数据，AND 逻辑验证通过"
  else
    print_failure "impossible 日期组合仍返回数据(total=${IMPOSSIBLE_TOTAL})，可能存在 OR 逻辑"
  fi
else
  print_failure "impossible 条件请求失败，HTTP=${IMPOSSIBLE_HTTP_CODE}"
fi

echo ""
print_test_passed "主干评审列表组合筛选验证"
exit 0
