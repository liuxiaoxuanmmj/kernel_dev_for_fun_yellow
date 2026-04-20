#!/bin/bash

# =============================================================================
# 测试用例: 商分评审拒绝流程（含多分支逻辑）
# 更新说明:
#   - 2026-04-19: 适配 commit 619cb480，/submit 替换为 /review
# =============================================================================

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 商分评审拒绝流程（含多分支逻辑）"

# ========== 测试准备 ==========
print_step "准备" "登录获取Token..."

LOGIN_RESPONSE=$(login_and_get_token)
if ! check_login_success "$LOGIN_RESPONSE"; then
  print_failure "登录失败"
  exit 1
fi
TOKEN=$(extract_token "$LOGIN_RESPONSE")

print_success "登录成功"

echo ""

# ========== 测试1: 单分支拒绝 ==========
print_step "1" "单分支商分评审拒绝..."

# 获取一个单分支的 COMMERCIAL_PENDING 记录
REVIEWS_RESP=$(api_request "GET" "/reviews/commercial-reviews?status=COMMERCIAL_PENDING&pageSize=100" "$TOKEN")
# 找只有一个商分评审的MR
REVIEW_ID1=$(echo "$REVIEWS_RESP" | jq -r '.data[0].id // empty')
MR_ID1=$(echo "$REVIEWS_RESP" | jq -r '.data[0].mrRecordId // empty')

if [ -z "$REVIEW_ID1" ]; then
  print_failure "没有可用的商分待评审记录"
  exit 1
fi

api_request "POST" "/reviews/$REVIEW_ID1/reviewers" "$TOKEN" '{"reviewerId":"testuser@example.com"}' > /dev/null 2>&1

RESPONSE=$(api_request_with_status "PUT" "/reviews/$REVIEW_ID1/review" "$TOKEN" '{"status":"COMMERCIAL_REVIEW_REJECTED","content":"代码存在问题，需要修改后重新评审"}')
HTTP_CODE=$(extract_http_code "$RESPONSE")
BODY=$(extract_response_body "$RESPONSE")

if [ "$HTTP_CODE" != "200" ]; then
  print_failure "步骤1失败: 拒绝提交失败 HTTP=$HTTP_CODE"
  echo "$BODY"
  exit 1
fi

REVIEW_STATUS=$(echo "$BODY" | jq -r '.status // empty')
if [ "$REVIEW_STATUS" != "COMMERCIAL_REVIEW_REJECTED" ]; then
  print_failure "步骤1失败: 评审状态未更新为拒绝: $REVIEW_STATUS"
  exit 1
fi
print_success "步骤1通过: 单分支拒绝成功"

# 验证MR状态
MR_DETAIL=$(api_request "GET" "/mr/$MR_ID1" "$TOKEN")
MR_STATUS=$(echo "$MR_DETAIL" | jq -r '.reviewStatus // empty')
if [ "$MR_STATUS" == "COMMERCIAL_REVIEW_REJECTED" ]; then
  print_success "步骤1验证: 单分支拒绝后MR状态变为COMMERCIAL_REVIEW_REJECTED"
else
  print_failure "步骤1验证失败: MR状态为 $MR_STATUS"
  exit 1
fi

# 验证拒绝后不重置规划商评日期（commit 619cb480 移除该行为）
PLANNED_COMM_DATE=$(echo "$MR_DETAIL" | jq -r '.plannedCommercialReviewDate // empty')
if echo "$PLANNED_COMM_DATE" | grep -q "1970-01-01"; then
  print_failure "步骤1验证失败: 拒绝后不应重置规划商评日期为1970-01-01"
  exit 1
else
  print_success "步骤1验证: 拒绝后规划商评日期保持原值（未重置为1970-01-01）"
fi

echo ""

# ========== 测试2: 多分支全部拒绝 ==========
print_step "2" "多分支全部拒绝..."

# 获取一个有多分支的 MR
MR_IDS=$(echo "$REVIEWS_RESP" | jq -r '.data[].mrRecordId' | sort | uniq -c | awk '$1 > 1 {print $2}')
MR_ID2=$(echo "$MR_IDS" | head -1)

if [ -n "$MR_ID2" ]; then
  # 获取该MR的所有商分评审
  COMM_REVIEWS=$(api_request "GET" "/reviews/commercial-reviews?mrRecordIds=$MR_ID2&pageSize=10" "$TOKEN")
  COMM_REVIEW_IDS=$(echo "$COMM_REVIEWS" | jq -r '.data[].id // empty')

  for RID in $COMM_REVIEW_IDS; do
    api_request "POST" "/reviews/${RID}/reviewers" "$TOKEN" '{"reviewerId":"testuser@example.com"}' > /dev/null 2>&1
    api_request_with_status "PUT" "/reviews/$RID/review" "$TOKEN" '{"status":"COMMERCIAL_REVIEW_REJECTED","content":"拒绝"}' > /dev/null 2>&1
  done

  MR_DETAIL=$(api_request "GET" "/mr/$MR_ID2" "$TOKEN")
  FINAL_STATUS=$(echo "$MR_DETAIL" | jq -r '.reviewStatus // empty')
  if [ "$FINAL_STATUS" == "COMMERCIAL_REVIEW_REJECTED" ]; then
    print_success "步骤2通过: 全部拒绝后MR状态变为COMMERCIAL_REVIEW_REJECTED"
  else
    print_failure "步骤2失败: 全部拒绝后MR状态为 $FINAL_STATUS"
    exit 1
  fi
else
  print_info "步骤2: 没有找到多分支MR，跳过"
fi

echo ""

# ========== 测试3: 多分支1通过1拒绝 → PARTIAL_APPROVED ==========
print_step "3" "构造1通过1拒绝场景，验证MR状态..."

if [ -n "$MR_ID2" ]; then
  # 重新找一个有多分支的 MR
  REVIEWS_RESP3=$(api_request "GET" "/reviews/commercial-reviews?status=COMMERCIAL_PENDING&pageSize=100" "$TOKEN")
  MR_IDS3=$(echo "$REVIEWS_RESP3" | jq -r '.data[].mrRecordId' | sort | uniq -c | awk '$1 > 1 {print $2}')
  MR_ID3=$(echo "$MR_IDS3" | head -1)

  if [ -n "$MR_ID3" ]; then
    COMM_REVIEWS3=$(api_request "GET" "/reviews/commercial-reviews?mrRecordIds=$MR_ID3&pageSize=10" "$TOKEN")
    R_ID_1=$(echo "$COMM_REVIEWS3" | jq -r '.data[0].id // empty')
    R_ID_2=$(echo "$COMM_REVIEWS3" | jq -r '.data[1].id // empty')

    if [ -n "$R_ID_1" ] && [ -n "$R_ID_2" ]; then
      # 第一个分支拒绝
      api_request "POST" "/reviews/$R_ID_1/reviewers" "$TOKEN" '{"reviewerId":"testuser@example.com"}' > /dev/null 2>&1
      api_request_with_status "PUT" "/reviews/$R_ID_1/review" "$TOKEN" '{"status":"COMMERCIAL_REVIEW_REJECTED","content":"拒绝"}' > /dev/null 2>&1

      # 第二个分支通过
      api_request "POST" "/reviews/$R_ID_2/reviewers" "$TOKEN" '{"reviewerId":"testuser@example.com"}' > /dev/null 2>&1
      api_request_with_status "PUT" "/reviews/$R_ID_2/review" "$TOKEN" '{"status":"COMMERCIAL_REVIEW_APPROVED","content":"通过"}' > /dev/null 2>&1

      MR_DETAIL=$(api_request "GET" "/mr/$MR_ID3" "$TOKEN")
      FINAL_STATUS=$(echo "$MR_DETAIL" | jq -r '.reviewStatus // empty')
      if [ "$FINAL_STATUS" == "COMMERCIAL_REVIEW_PARTIAL_APPROVED" ]; then
        print_success "步骤3通过: 1通过1拒绝后MR状态变为COMMERCIAL_REVIEW_PARTIAL_APPROVED"
      else
        print_failure "步骤3失败: 1通过1拒绝后MR状态为 $FINAL_STATUS"
        exit 1
      fi
    else
      print_info "步骤3: 无法获取两个商分评审ID，跳过"
    fi
  else
    print_info "步骤3: 没有多分支MR，跳过"
  fi
else
  print_info "步骤3: 没有多分支MR，跳过"
fi

echo ""

print_test_passed "商分评审拒绝流程测试"
