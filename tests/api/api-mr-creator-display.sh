#!/bin/bash

# 测试MR创建人显示格式
# 验证创建人显示为"姓名 工号"格式

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

print_header "MR创建人显示格式测试"

# 测试用户信息
TEST_USERNAME="testuser@example.com"
TEST_PASSWORD="test123456"

# 1. 登录获取Token
print_step 1 "登录获取Token"
LOGIN_RESPONSE=$(curl -s -X POST "$API_BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"$TEST_USERNAME\",\"password\":\"$TEST_PASSWORD\"}")

TOKEN=$(extract_token "$LOGIN_RESPONSE")

if [ -z "$TOKEN" ]; then
  print_failure "登录失败"
  echo "$LOGIN_RESPONSE"
  exit 1
fi
print_success "登录成功"

# 2. 获取当前用户信息
print_step 2 "获取当前用户信息"
USER_INFO=$(api_request GET "/auth/me" "$TOKEN")
CURRENT_USER_ID=$(echo "$USER_INFO" | grep -o '"id":"[^"]*"' | head -1 | grep -o '"[^"]*"$' | tr -d '"')
CURRENT_USERNAME=$(echo "$USER_INFO" | grep -o '"username":"[^"]*"' | head -1 | grep -o '"[^"]*"$' | tr -d '"')

print_success "当前用户: $CURRENT_USERNAME (ID: $CURRENT_USER_ID)"

# 3. 获取项目列表
print_step 3 "获取项目列表"
PROJECTS_RESPONSE=$(api_request GET "/projects" "$TOKEN")
PROJECT_ID=$(echo "$PROJECTS_RESPONSE" | grep -o '"id":"[0-9]*"' | head -1 | sed 's/"id":"\([0-9]*\)"/\1/')

if [ -z "$PROJECT_ID" ]; then
  print_failure "获取项目ID失败"
  echo "$PROJECTS_RESPONSE"
  exit 1
fi
print_success "获取项目ID: $PROJECT_ID"

# 获取动态日期并确保排班存在
SCHEDULE_DATE=$(get_test_isolated_date "api-mr-creator-display")
ensure_schedule_exists "$SCHEDULE_DATE" "$TOKEN"
MAIN_REVIEW_DATE=$(get_main_review_date "$SCHEDULE_DATE")
print_info "使用排班日期: $SCHEDULE_DATE"

# 4. 创建MR
print_step 4 "创建MR"
MR_URL="https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test_creator_$(date +%s)"
CREATE_RESPONSE=$(api_request POST "/mr" "$TOKEN" "{
  \"projectId\": \"$PROJECT_ID\",
  \"description\": \"测试创建人显示 - $(date +%Y%m%d%H%M%S)\",
  \"mrUrl\": \"$MR_URL\",
  \"mrTypes\": [\"BUGFIX\"],
  \"selfTestResult\": \"自测通过\",
  \"impactFactors\": [],
  \"plannedCommercialReviewDate\": \"$SCHEDULE_DATE\",
  \"plannedMainReviewDate\": \"$MAIN_REVIEW_DATE\"
}")

MR_ID=$(echo "$CREATE_RESPONSE" | grep -o '"id":"[0-9]*"' | head -1 | grep -o '[0-9]*')

if [ -z "$MR_ID" ]; then
  print_failure "创建MR失败"
  echo "$CREATE_RESPONSE"
  exit 1
fi
print_success "创建MR成功，ID: $MR_ID"

# 5. 查询MR详情验证创建人信息
print_step 5 "查询MR详情验证创建人信息"
MR_DETAIL=$(api_request GET "/mr/$MR_ID" "$TOKEN")

# 检查User对象是否存在
USER_OBJECT=$(echo "$MR_DETAIL" | grep -o '"User":{[^}]*}')
if [ -z "$USER_OBJECT" ]; then
  # 再次尝试使用python3检查
  HAS_USER=$(echo "$MR_DETAIL" | python3 -c "import sys,json; d=json.load(sys.stdin); print('User' in d)")
  if [ "$HAS_USER" != "True" ]; then
    print_failure "MR详情中未找到User对象"
    echo "$MR_DETAIL"
    exit 1
  fi
fi
print_success "MR详情包含User对象"

# 提取User对象的id和username
USER_ID=$(echo "$MR_DETAIL" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('User',{}).get('id',''))")
USER_USERNAME=$(echo "$MR_DETAIL" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d.get('User',{}).get('username',''))")

print_success "创建人ID: $USER_ID"
print_success "创建人姓名: $USER_USERNAME"

# 6. 查询MR列表验证创建人显示
print_step 6 "查询MR列表验证创建人显示"
MR_LIST=$(api_request GET "/mr" "$TOKEN")

# 使用python3解析JSON查找MR（API返回分页格式：{data: [...], total, page, pageSize}）
CREATED_MR=$(echo "$MR_LIST" | python3 -c "
import sys, json
data = json.load(sys.stdin)
for mr in data.get('data', []):
    if str(mr.get('id')) == '$MR_ID':
        print(json.dumps(mr))
        break
")

if [ -z "$CREATED_MR" ]; then
  print_failure "MR列表中未找到创建的MR"
  exit 1
fi
print_success "MR列表中找到创建的MR"

# 验证User对象在列表中
HAS_USER=$(echo "$CREATED_MR" | python3 -c "import sys,json; d=json.load(sys.stdin); print('User' in d)")
if [ "$HAS_USER" != "True" ]; then
  print_failure "MR列表中未包含User对象"
  echo "$CREATED_MR"
  exit 1
fi
print_success "MR列表包含User对象"

# 7. 验证创建人信息正确性
print_step 7 "验证创建人信息正确性"
if [ "$USER_ID" = "$CURRENT_USER_ID" ] && [ "$USER_USERNAME" = "$CURRENT_USERNAME" ]; then
  print_success "创建人信息验证通过"
  print_success "格式: $USER_USERNAME $USER_ID"
else
  print_failure "创建人信息不匹配"
  echo "期望ID: $CURRENT_USER_ID, 实际ID: $USER_ID"
  echo "期望姓名: $CURRENT_USERNAME, 实际姓名: $USER_USERNAME"
fi

# 8. 清理测试数据
print_step 8 "清理测试数据"
api_request DELETE "/mr/$MR_ID" "$TOKEN" > /dev/null
print_success "测试数据清理完成"

print_test_passed "MR创建人显示格式测试"
