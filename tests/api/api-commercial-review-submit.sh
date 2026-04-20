#!/bin/bash

# =============================================================================
# 测试用例: 商分评审提交/修改结论流程
# 更新说明:
#   - 2026-04-19: 适配 commit 619cb480，/submit 拆分为 /review、/modify-conclusion
# =============================================================================

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 商分评审提交/修改结论流程"

# ========== 测试准备 ==========
print_step "准备" "登录获取Token..."

LOGIN_RESPONSE=$(login_and_get_token)
if ! check_login_success "$LOGIN_RESPONSE"; then
  print_failure "登录失败"
  exit 1
fi
TOKEN=$(extract_token "$LOGIN_RESPONSE")

# 获取SE用户Token（用于主干评审，如果需要）
SE_LOGIN_RESPONSE=$(curl -s -X POST "$API_BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"seuser@example.com","password":"test123456"}')
SE_TOKEN=$(echo "$SE_LOGIN_RESPONSE" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)

print_success "登录成功"

# ========== 获取一个商分待评审记录 ==========
print_step "准备" "获取商分待评审记录..."

# 使用商分评审列表接口获取一个只有一个商分分支的 COMMERCIAL_PENDING 记录
REVIEWS_RESPONSE=$(api_request "GET" "/reviews/commercial-reviews?status=COMMERCIAL_PENDING&pageSize=50" "$TOKEN")
# 找只有一个商分评审的MR（避免其他分支状态干扰）
SINGLE_MR_ID=$(echo "$REVIEWS_RESPONSE" | jq -r '.data[].mrRecordId' | sort | uniq -c | awk '$1 == 1 {print $2}' | head -1)

if [ -z "$SINGLE_MR_ID" ]; then
  print_failure "没有可用的单分支商分待评审记录"
  exit 1
fi

COMM_REVIEW_ID1=$(echo "$REVIEWS_RESPONSE" | jq -r --arg mr "$SINGLE_MR_ID" '.data[] | select(.mrRecordId == $mr) | .id' | head -1)
MR_ID1=$SINGLE_MR_ID

if [ -z "$COMM_REVIEW_ID1" ] || [ "$COMM_REVIEW_ID1" = "null" ]; then
  print_failure "没有可用的商分待评审记录"
  exit 1
fi

print_success "找到商分待评审记录: Review=$COMM_REVIEW_ID1, MR=$MR_ID1"

# 将当前用户添加为评审人
api_request "POST" "/reviews/$COMM_REVIEW_ID1/reviewers" "$TOKEN" '{"reviewerId":"testuser@example.com"}' > /dev/null 2>&1

echo ""

# ========== 测试1: 首次评审（/review）通过 ==========
print_step "1" "提交商分首次评审（/review）通过..."

RESPONSE=$(api_request_with_status "PUT" "/reviews/$COMM_REVIEW_ID1/review" "$TOKEN" '{"status":"COMMERCIAL_REVIEW_APPROVED","content":"代码质量符合要求，同意通过商分评审"}')
HTTP_CODE=$(extract_http_code "$RESPONSE")
BODY=$(extract_response_body "$RESPONSE")

if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤1失败: 商分评审提交失败 HTTP=$HTTP_CODE"
  echo "$BODY"
  exit 1
fi

REVIEW_STATUS=$(echo "$BODY" | jq -r '.status // empty')
if [ "$REVIEW_STATUS" != "COMMERCIAL_REVIEW_APPROVED" ]; then
  print_failure "步骤1失败: 评审状态未正确更新: $REVIEW_STATUS"
  exit 1
fi
print_success "首次评审通过成功，状态: $REVIEW_STATUS"

# 验证MR状态同步更新
MR_DETAIL=$(api_request "GET" "/mr/$MR_ID1" "$TOKEN")
MR_STATUS=$(echo "$MR_DETAIL" | jq -r '.reviewStatus // empty')
if [ "$MR_STATUS" != "COMMERCIAL_REVIEW_APPROVED" ]; then
  print_failure "步骤1失败: MR状态未同步更新: $MR_STATUS"
  exit 1
fi
print_success "MR状态同步更新为: $MR_STATUS"

echo ""

# ========== 测试2: 对已评审记录调用 /review 返回 409 ==========
print_step "2" "测试对已评审记录调用 /review 返回 409..."

RESPONSE=$(api_request_with_status "PUT" "/reviews/$COMM_REVIEW_ID1/review" "$TOKEN" '{"status":"COMMERCIAL_REVIEW_APPROVED","content":"重复提交"}')
HTTP_CODE=$(extract_http_code "$RESPONSE")

if [ "$HTTP_CODE" == "409" ]; then
  print_success "步骤2通过: 已评审记录再次调用 /review 正确返回 409 Conflict"
else
  print_failure "步骤2失败: 预期返回409，实际返回 $HTTP_CODE"
  exit 1
fi

echo ""

# ========== 测试3: 修改结论（/modify-conclusion）==========
print_step "3" "测试修改结论（/modify-conclusion）..."

# 修改结论需要是同一分支下的最新记录
# 首次评审通过后原记录已不是最新（但这里首次评审直接update了原记录，所以ID不变）
# 对于商分，首次评审和修改结论都会创建新记录
# 获取最新记录ID
LATEST_REVIEWS=$(api_request "GET" "/reviews/commercial-reviews?mrRecordIds=$MR_ID1&pageSize=1" "$TOKEN")
LATEST_REVIEW_ID=$(echo "$LATEST_REVIEWS" | jq -r '.data[0].id // empty')

if [ -z "$LATEST_REVIEW_ID" ]; then
  print_failure "步骤3失败: 无法获取最新商分评审记录"
  exit 1
fi

RESPONSE=$(api_request_with_status "PUT" "/reviews/$LATEST_REVIEW_ID/modify-conclusion" "$TOKEN" '{"status":"COMMERCIAL_REVIEW_REJECTED","content":"改为拒绝"}')
HTTP_CODE=$(extract_http_code "$RESPONSE")
BODY=$(extract_response_body "$RESPONSE")

if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤3失败: 修改结论失败 HTTP=$HTTP_CODE"
  echo "$BODY"
  exit 1
fi

REVIEW_STATUS=$(echo "$BODY" | jq -r '.status // empty')
if [ "$REVIEW_STATUS" != "COMMERCIAL_REVIEW_REJECTED" ]; then
  print_failure "步骤3失败: 修改结论后状态未正确更新: $REVIEW_STATUS"
  exit 1
fi
print_success "修改结论成功，状态: $REVIEW_STATUS"

echo ""

# ========== 测试4: 对 PENDING 记录调用 /modify-conclusion 返回 409 ==========
print_step "4" "测试对 PENDING 记录调用 /modify-conclusion 返回 409..."

# 获取另一个 COMMERCIAL_PENDING 的记录
REVIEWS_RESPONSE2=$(api_request "GET" "/reviews/commercial-reviews?status=COMMERCIAL_PENDING&pageSize=1" "$TOKEN")
COMM_REVIEW_ID4=$(echo "$REVIEWS_RESPONSE2" | jq -r '.data[0].id // empty')

if [ -z "$COMM_REVIEW_ID4" ]; then
  print_info "步骤4: 没有额外的 COMMERCIAL_PENDING 记录，跳过"
else
  api_request "POST" "/reviews/$COMM_REVIEW_ID4/reviewers" "$TOKEN" '{"reviewerId":"testuser@example.com"}' > /dev/null 2>&1
  RESPONSE=$(api_request_with_status "PUT" "/reviews/$COMM_REVIEW_ID4/modify-conclusion" "$TOKEN" '{"status":"COMMERCIAL_REVIEW_APPROVED","content":"直接修改结论"}')
  HTTP_CODE=$(extract_http_code "$RESPONSE")

  if [ "$HTTP_CODE" == "409" ]; then
    print_success "步骤4通过: PENDING 记录调用 /modify-conclusion 正确返回 409 Conflict"
  else
    print_failure "步骤4失败: 预期返回409，实际返回 $HTTP_CODE"
    exit 1
  fi
fi

echo ""

print_test_passed "商分评审提交/修改结论流程测试"
