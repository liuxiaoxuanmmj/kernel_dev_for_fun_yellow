#!/bin/bash

# 测试用例: 创建/编辑责任组时 PL/SE 自动加入成员列表
# 自包含: 先注册用户和创建组，再验证，最后清理

set -e

source "$(dirname "$0")/../common.sh"

BASE_URL="${BASE_URL:-http://localhost:3000/api}"

# 生成随机后缀避免冲突
RANDOM_SUFFIX=$(date +%s%N | cut -c1-6)
PL_EMAIL="auto_pl_${RANDOM_SUFFIX}@test.com"
SE_EMAIL="auto_se_${RANDOM_SUFFIX}@test.com"
MEMBER_EMAIL="auto_member_${RANDOM_SUFFIX}@test.com"
GROUP_NAME="自测-PLSE自动成员组-${RANDOM_SUFFIX}"

print_header "测试用例: PL/SE 自动加入成员列表"
echo "测试时间: $(date '+%Y-%m-%d %H:%M:%S')"
echo "BASE_URL: $BASE_URL"
echo "========================================"

# 1. 登录
print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)
if ! check_login_success "$LOGIN_RESPONSE"; then
  print_failure "登录失败"
  print_test_failed "PL/SE 自动加入成员测试"
  exit 1
fi
TOKEN=$(extract_token "$LOGIN_RESPONSE")
print_success "登录成功"

# 2. 注册测试用户（PL、SE、普通成员）
print_step 2 "注册测试用户..."

PL_RESPONSE=$(curl -s -X POST "$API_BASE_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"auto_pl_${RANDOM_SUFFIX}\",\"email\":\"${PL_EMAIL}\",\"password\":\"test123456\",\"role\":\"PL\"}")
PL_ID=$(echo "$PL_RESPONSE" | jq -r '.id // empty')
if [ -z "$PL_ID" ]; then
  print_failure "PL测试用户注册失败: $PL_RESPONSE"
  print_test_failed "PL/SE 自动加入成员测试"
  exit 1
fi
print_success "PL测试用户已注册: $PL_EMAIL (id=$PL_ID)"

SE_RESPONSE=$(curl -s -X POST "$API_BASE_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"auto_se_${RANDOM_SUFFIX}\",\"email\":\"${SE_EMAIL}\",\"password\":\"test123456\",\"role\":\"SE\"}")
SE_ID=$(echo "$SE_RESPONSE" | jq -r '.id // empty')
if [ -z "$SE_ID" ]; then
  print_failure "SE测试用户注册失败: $SE_RESPONSE"
  # 清理
  curl -s -X DELETE "$API_BASE_URL/users/$PL_ID" -H "Authorization: Bearer $TOKEN" > /dev/null 2>&1 || true
  print_test_failed "PL/SE 自动加入成员测试"
  exit 1
fi
print_success "SE测试用户已注册: $SE_EMAIL (id=$SE_ID)"

MEMBER_RESPONSE=$(curl -s -X POST "$API_BASE_URL/auth/register" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"auto_member_${RANDOM_SUFFIX}\",\"email\":\"${MEMBER_EMAIL}\",\"password\":\"test123456\",\"role\":\"DEVELOPER\"}")
MEMBER_ID=$(echo "$MEMBER_RESPONSE" | jq -r '.id // empty')
if [ -z "$MEMBER_ID" ]; then
  print_failure "成员测试用户注册失败: $MEMBER_RESPONSE"
  # 清理
  curl -s -X DELETE "$API_BASE_URL/users/$PL_ID" -H "Authorization: Bearer $TOKEN" > /dev/null 2>&1 || true
  curl -s -X DELETE "$API_BASE_URL/users/$SE_ID" -H "Authorization: Bearer $TOKEN" > /dev/null 2>&1 || true
  print_test_failed "PL/SE 自动加入成员测试"
  exit 1
fi
print_success "成员测试用户已注册: $MEMBER_EMAIL (id=$MEMBER_ID)"

# 3. 创建测试组（指定PL和SE）
print_step 3 "创建测试责任组（带PL和SE）..."
CREATE_RESPONSE=$(api_request "POST" "/groups" "$TOKEN" \
  "{\"name\":\"${GROUP_NAME}\",\"plId\":\"${PL_EMAIL}\",\"seId\":\"${SE_EMAIL}\",\"description\":\"测试PL/SE自动加入成员\"}")

echo "创建响应: $CREATE_RESPONSE"
GROUP_ID=$(echo "$CREATE_RESPONSE" | jq -r '.id // empty')

if [ -z "$GROUP_ID" ]; then
  print_failure "创建责任组失败"
  echo "$CREATE_RESPONSE"
  # 清理用户
  curl -s -X DELETE "$API_BASE_URL/users/$PL_ID" -H "Authorization: Bearer $TOKEN" > /dev/null 2>&1 || true
  curl -s -X DELETE "$API_BASE_URL/users/$SE_ID" -H "Authorization: Bearer $TOKEN" > /dev/null 2>&1 || true
  curl -s -X DELETE "$API_BASE_URL/users/$MEMBER_ID" -H "Authorization: Bearer $TOKEN" > /dev/null 2>&1 || true
  print_test_failed "PL/SE 自动加入成员测试"
  exit 1
fi
print_success "责任组创建成功，ID: $GROUP_ID"

# 4. 验证成员列表包含PL和SE
print_step 4 "验证成员列表包含PL和SE..."
MEMBERS_RESPONSE=$(api_request "GET" "/groups/$GROUP_ID/members" "$TOKEN")
echo "成员响应: $MEMBERS_RESPONSE"

PL_FOUND=$(echo "$MEMBERS_RESPONSE" | jq -e "[.[] | select(.email == \"${PL_EMAIL}\")] | length > 0" 2>/dev/null || echo "false")
SE_FOUND=$(echo "$MEMBERS_RESPONSE" | jq -e "[.[] | select(.email == \"${SE_EMAIL}\")] | length > 0" 2>/dev/null || echo "false")

if [ "$PL_FOUND" = "true" ] && [ "$SE_FOUND" = "true" ]; then
  print_success "PL和SE已自动加入成员列表"
else
  print_failure "PL或SE未在成员列表中"
  echo "$MEMBERS_RESPONSE"
  # 清理
  api_request "DELETE" "/groups/$GROUP_ID" "$TOKEN" > /dev/null 2>&1 || true
  curl -s -X DELETE "$API_BASE_URL/users/$PL_ID" -H "Authorization: Bearer $TOKEN" > /dev/null 2>&1 || true
  curl -s -X DELETE "$API_BASE_URL/users/$SE_ID" -H "Authorization: Bearer $TOKEN" > /dev/null 2>&1 || true
  curl -s -X DELETE "$API_BASE_URL/users/$MEMBER_ID" -H "Authorization: Bearer $TOKEN" > /dev/null 2>&1 || true
  print_test_failed "PL/SE 自动加入成员测试"
  exit 1
fi

# 5. 更新组并传入 memberIds
print_step 5 "更新责任组并传入 memberIds..."
UPDATE_RESPONSE=$(api_request "PATCH" "/groups/$GROUP_ID" "$TOKEN" \
  "{\"memberIds\":[\"${MEMBER_EMAIL}\"]}")
echo "更新响应: $UPDATE_RESPONSE"

# 6. 验证更新后成员列表（应包含新成员 + PL + SE）
print_step 6 "验证更新后成员列表..."
MEMBERS_RESPONSE=$(api_request "GET" "/groups/$GROUP_ID/members" "$TOKEN")
echo "成员响应: $MEMBERS_RESPONSE"

NEW_MEMBER_FOUND=$(echo "$MEMBERS_RESPONSE" | jq -e "[.[] | select(.email == \"${MEMBER_EMAIL}\")] | length > 0" 2>/dev/null || echo "false")
PL_STILL_FOUND=$(echo "$MEMBERS_RESPONSE" | jq -e "[.[] | select(.email == \"${PL_EMAIL}\")] | length > 0" 2>/dev/null || echo "false")
SE_STILL_FOUND=$(echo "$MEMBERS_RESPONSE" | jq -e "[.[] | select(.email == \"${SE_EMAIL}\")] | length > 0" 2>/dev/null || echo "false")

if [ "$NEW_MEMBER_FOUND" = "true" ] && [ "$PL_STILL_FOUND" = "true" ] && [ "$SE_STILL_FOUND" = "true" ]; then
  print_success "更新后成员列表包含新成员、PL和SE"
else
  print_failure "更新后成员列表不完整"
  echo "$MEMBERS_RESPONSE"
  # 清理
  api_request "DELETE" "/groups/$GROUP_ID" "$TOKEN" > /dev/null 2>&1 || true
  curl -s -X DELETE "$API_BASE_URL/users/$PL_ID" -H "Authorization: Bearer $TOKEN" > /dev/null 2>&1 || true
  curl -s -X DELETE "$API_BASE_URL/users/$SE_ID" -H "Authorization: Bearer $TOKEN" > /dev/null 2>&1 || true
  curl -s -X DELETE "$API_BASE_URL/users/$MEMBER_ID" -H "Authorization: Bearer $TOKEN" > /dev/null 2>&1 || true
  print_test_failed "PL/SE 自动加入成员测试"
  exit 1
fi

# 7. 清理测试数据
print_step 7 "清理测试数据..."
api_request "DELETE" "/groups/$GROUP_ID" "$TOKEN" > /dev/null 2>&1 || true
curl -s -X DELETE "$API_BASE_URL/users/$PL_ID" -H "Authorization: Bearer $TOKEN" > /dev/null 2>&1 || true
curl -s -X DELETE "$API_BASE_URL/users/$SE_ID" -H "Authorization: Bearer $TOKEN" > /dev/null 2>&1 || true
curl -s -X DELETE "$API_BASE_URL/users/$MEMBER_ID" -H "Authorization: Bearer $TOKEN" > /dev/null 2>&1 || true
print_success "测试数据已清理"

echo ""
echo "========================================"
print_test_passed "PL/SE 自动加入成员测试"
echo "========================================"
exit 0
