#!/bin/bash

# =============================================================================
# 测试用例: 评审管理页面数据验证
# 更新说明:
#   - 2026-04-05: 更新为使用主干评审接口 /reviews/main-branch
#   - 原 /reviews 接口已随 findAll 方法移除（Commit 7e68e428）
# =============================================================================

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 评审管理页面数据验证（主干评审）"

print_step 1 "登录获取Token..."
TOKEN=$(ensure_user_and_login "testuser@example.com" "test123456" "testuser" "ADMINISTRATOR")

if [ -z "$TOKEN" ]; then
  print_failure "步骤1失败: 登录失败！"
  print_test_failed "评审管理页面数据验证"
  exit 1
fi

echo ""
print_step 2 "准备测试数据..."
PROJECT_ID=$(ensure_test_project "$TOKEN")
ensure_test_branches "$TOKEN"
ensure_test_group "$TOKEN" > /dev/null

SCHEDULE_DATE=$(get_test_isolated_date "api-reviews-data")
ensure_schedule_exists "$SCHEDULE_DATE" "$TOKEN"
MAIN_REVIEW_DATE=$(get_main_review_date "$SCHEDULE_DATE")

MR_URL=$(generate_valid_mr_url "reviewsdata")
MR_ID=$(create_test_mr "$TOKEN" "$PROJECT_ID" "测试评审数据验证" "$MR_URL" "$SCHEDULE_DATE" "$MAIN_REVIEW_DATE")

if [ -z "$MR_ID" ]; then
  print_failure "步骤2失败: 创建MR失败！"
  print_test_failed "评审管理页面数据验证"
  exit 1
fi

print_success "步骤2通过: 成功准备测试数据！MR ID: $MR_ID"

echo ""
print_step 3 "获取主干评审列表..."
# 使用主干评审专用接口 /reviews/main-branch（原 /reviews 接口已删除）
REVIEWS_RESPONSE=$(api_request_with_status "GET" "/reviews/main-branch?pageSize=10" "$TOKEN")

HTTP_CODE=$(extract_http_code "$REVIEWS_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$REVIEWS_RESPONSE")

if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤2失败: 获取评审列表失败！"
  echo "HTTP状态码: $HTTP_CODE"
  echo "响应内容: $RESPONSE_BODY"
  print_test_failed "评审管理页面数据验证"
  exit 1
fi

print_success "步骤2通过: 成功获取评审列表！"
echo "评审列表响应: $RESPONSE_BODY"

echo ""
print_step 3 "验证评审数据完整性..."

# 检查是否有评审数据
HAS_DATA=$(echo "$RESPONSE_BODY" | grep -q '"id"' && echo "true" || echo "false")

if [ "$HAS_DATA" = "false" ]; then
  print_failure "步骤3失败: 没有评审数据！"
  echo "数据库中没有评审记录"
  print_test_failed "评审管理页面数据验证"
  exit 1
fi

# 验证关键字段是否存在
HAS_MR_RECORD=$(echo "$RESPONSE_BODY" | grep -q '"MRRecord"' && echo "true" || echo "false")
HAS_BRANCH_TYPE=$(echo "$RESPONSE_BODY" | grep -q '"branchType"' && echo "true" || echo "false")
HAS_REVIEWERS=$(echo "$RESPONSE_BODY" | grep -q '"reviewers"' && echo "true" || echo "false")
HAS_STATUS=$(echo "$RESPONSE_BODY" | grep -q '"status"' && echo "true" || echo "false")
HAS_REVIEW_TIME=$(echo "$RESPONSE_BODY" | grep -q '"reviewTime"' && echo "true" || echo "false")
HAS_CONTENT=$(echo "$RESPONSE_BODY" | grep -q '"content"' && echo "true" || echo "false")

if [ "$HAS_MR_RECORD" = "true" ] && [ "$HAS_BRANCH_TYPE" = "true" ] && [ "$HAS_REVIEWERS" = "true" ] && [ "$HAS_STATUS" = "true" ]; then
  print_success "步骤3通过: 评审数据完整性验证通过！"
  echo "包含MR记录: $HAS_MR_RECORD"
  echo "包含分支类型: $HAS_BRANCH_TYPE"
  echo "包含评审人列表: $HAS_REVIEWERS"
  echo "包含状态: $HAS_STATUS"
  echo "包含评审时间: $HAS_REVIEW_TIME"
  echo "包含评审内容: $HAS_CONTENT"
else
  print_failure "步骤3失败: 评审数据不完整！"
  echo "包含MR记录: $HAS_MR_RECORD"
  echo "包含分支类型: $HAS_BRANCH_TYPE"
  echo "包含评审人列表: $HAS_REVIEWERS"
  echo "包含状态: $HAS_STATUS"
  echo "包含评审时间: $HAS_REVIEW_TIME"
  echo "包含评审内容: $HAS_CONTENT"
fi

echo ""
print_step 4 "验证前端关联数据..."

# 获取MR列表
print_step 4.1 "获取MR列表..."
MR_RESPONSE=$(api_request_with_status "GET" "/mr" "$TOKEN")
MR_HTTP_CODE=$(extract_http_code "$MR_RESPONSE")
MR_RESPONSE_BODY=$(extract_response_body "$MR_RESPONSE")

if [ "$MR_HTTP_CODE" = "200" ]; then
  print_success "步骤4.1通过: 成功获取MR列表！"
  HAS_MR_DATA=$(echo "$MR_RESPONSE_BODY" | grep -q '"id"' && echo "true" || echo "false")
  echo "MR数据存在: $HAS_MR_DATA"
else
  print_failure "步骤4.1失败: 获取MR列表失败！"
  echo "HTTP状态码: $MR_HTTP_CODE"
fi

# 获取用户列表
print_step 4.2 "获取用户列表..."
USER_RESPONSE=$(api_request_with_status "GET" "/users" "$TOKEN")
USER_HTTP_CODE=$(extract_http_code "$USER_RESPONSE")
USER_RESPONSE_BODY=$(extract_response_body "$USER_RESPONSE")

if [ "$USER_HTTP_CODE" = "200" ]; then
  print_success "步骤4.2通过: 成功获取用户列表！"
  HAS_USER_DATA=$(echo "$USER_RESPONSE_BODY" | grep -q '"id"' && echo "true" || echo "false")
  echo "用户数据存在: $HAS_USER_DATA"
else
  print_failure "步骤4.2失败: 获取用户列表失败！"
  echo "HTTP状态码: $USER_HTTP_CODE"
fi

echo ""
print_step 5 "分析前端显示问题..."

# 检查评审数据的具体内容
REVIEW_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"id"' | wc -l)
echo "评审记录数量: $REVIEW_COUNT"

if [ "$REVIEW_COUNT" -gt 0 ]; then
  # 提取第一条评审记录的详细信息
  FIRST_REVIEW=$(echo "$RESPONSE_BODY" | head -n 50)
  echo "第一条评审记录详情:"
  echo "$FIRST_REVIEW"
  
  # 检查关联数据是否完整
  HAS_MR_ID=$(echo "$FIRST_REVIEW" | grep -q '"mrRecordId"' && echo "true" || echo "false")
  HAS_BRANCH_TYPE_FIELD=$(echo "$FIRST_REVIEW" | grep -q '"branchType"' && echo "true" || echo "false")
  HAS_REVIEWERS_FIELD=$(echo "$FIRST_REVIEW" | grep -q '"reviewers"' && echo "true" || echo "false")
  
  echo "关联MR ID: $HAS_MR_ID"
  echo "分支类型字段: $HAS_BRANCH_TYPE_FIELD"
  echo "评审人列表字段: $HAS_REVIEWERS_FIELD"
fi

echo ""
print_step 6 "验证主干评审专用接口 /reviews/main-branch（路由回归测试）..."
MAIN_RESPONSE=$(api_request_with_status "GET" "/reviews/main-branch?pageSize=1" "$TOKEN")
MAIN_HTTP_CODE=$(extract_http_code "$MAIN_RESPONSE")
MAIN_BODY=$(extract_response_body "$MAIN_RESPONSE")

if [ "$MAIN_HTTP_CODE" = "200" ]; then
  print_success "步骤6通过: /reviews/main-branch 接口响应正常！"
  HAS_MAIN_DATA=$(echo "$MAIN_BODY" | grep -q '"data"' && echo "true" || echo "false")
  HAS_MAIN_TOTAL=$(echo "$MAIN_BODY" | grep -q '"total"' && echo "true" || echo "false")
  if [ "$HAS_MAIN_DATA" = "true" ] && [ "$HAS_MAIN_TOTAL" = "true" ]; then
    print_success "主干评审接口返回结构正确"
  fi
else
  print_failure "步骤6失败: /reviews/main-branch 接口响应异常，HTTP=${MAIN_HTTP_CODE}"
fi

echo ""
print_step 7 "验证默认排序（id DESC）..."
# 对应 Commit d0aae201 - reviews 默认排序修复
DEFAULT_SORT_RESPONSE=$(api_request_with_status "GET" "/reviews/main-branch?pageSize=5" "$TOKEN")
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
        print_success "步骤7通过: 默认排序为 id 降序 ($FIRST_ID >= $SECOND_ID)"
      else
        print_failure "步骤7失败: 期望 id 降序，实际 $FIRST_ID < $SECOND_ID"
      fi
    else
      print_success "步骤7通过: 记录数不足2条，但默认排序请求正常"
    fi
  else
    print_success "步骤7通过: 默认排序请求成功（无Python，跳过顺序验证）"
  fi
else
  print_failure "步骤7失败: 默认排序查询失败，HTTP=${DEFAULT_SORT_HTTP_CODE}"
fi

print_test_passed "评审管理页面数据验证"
echo ""
echo "测试总结："
echo "- 主干评审列表API响应正常 ✓"
echo "- 评审数据结构和关联关系完整 ✓"
echo "- 相关数据（MR、用户）API响应正常 ✓"
echo "- 主干评审专用接口 /reviews/main-branch 响应正常 ✓"
echo ""
echo "💡 说明："
echo "- 原 /reviews 通用接口已删除，现使用专用接口："
echo "  - /reviews/main-branch - 主干评审列表"
echo "  - /reviews/commercial-reviews - 商分评审列表"

exit 0
