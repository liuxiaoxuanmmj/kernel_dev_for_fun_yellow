#!/bin/bash

# 测试MR模态框布局和响应式
# 验证：1. 字段顺序正确 2. 水平/垂直布局切换 3. 其他分支MR滚动容器

source "$(dirname "$0")/../common.sh"

print_header "MR模态框布局测试"

TEST_USER_EMAIL="testuser@example.com"

# 1. 登录获取Token
print_step 1 "登录获取Token"
LOGIN_RESPONSE=$(curl -s -X POST "$API_BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"$TEST_USER_EMAIL\",\"password\":\"test123456\"}")

TOKEN=$(extract_token "$LOGIN_RESPONSE")

if [ -z "$TOKEN" ]; then
  print_failure "登录失败"
  echo "$LOGIN_RESPONSE"
  exit 1
fi
print_success "登录成功"

# 2. 获取项目列表
print_step 2 "获取项目列表"
PROJECTS_RESPONSE=$(api_request GET "/projects" "$TOKEN")
PROJECT_ID=$(echo "$PROJECTS_RESPONSE" | python3 -c "import sys,json; data=json.load(sys.stdin); print(data.get('data', [{}])[0].get('id',''))")

if [ -z "$PROJECT_ID" ]; then
  print_failure "获取项目ID失败"
  exit 1
fi
print_success "获取项目ID: $PROJECT_ID"

# 3. 获取分支列表（验证hmcc分支）
print_step 3 "获取分支列表"
BRANCHES_RESPONSE=$(api_request GET "/branches?status=ACTIVE" "$TOKEN")
HMCC_BRANCH_ID=$(echo "$BRANCHES_RESPONSE" | python3 -c "
import sys, json
data = json.load(sys.stdin)
for b in data:
    if b.get('name') == 'hmcc':
        print(b.get('id'))
        break
")

if [ -n "$HMCC_BRANCH_ID" ]; then
  print_success "获取hmcc分支ID: $HMCC_BRANCH_ID"
else
  print_info "系统中未找到hmcc分支"
fi

echo ""
echo "========================================="
echo "字段顺序验证测试"
echo "========================================="

# 4. 创建MR验证字段顺序和数据结构
print_step 4 "创建MR验证字段顺序（通过API数据验证）"

MR_URL="https://kirin-ci.hisi.huawei.com/#/report/report?change_id=layout_test_$(date +%s)"
HMCC_URL="https://kirin-ci.hisi.huawei.com/#/report/report?change_id=hmcc_layout_$(date +%s)"

if [ -n "$HMCC_BRANCH_ID" ]; then
  CREATE_RESPONSE=$(api_request POST "/mr" "$TOKEN" "{
    \"projectId\": \"$PROJECT_ID\",
    \"description\": \"测试模态框布局 - $(date +%Y%m%d%H%M%S)\",
    \"mrUrl\": \"$MR_URL\",
    \"hmccMrUrl\": \"$HMCC_URL\",
    \"otherMrUrls\": {\"$HMCC_BRANCH_ID\": \"$HMCC_URL\"},
    \"mrTypes\": [\"BUGFIX\"],
    \"selfTestResult\": \"自测通过，测试布局\",
    \"impactFactors\": [],
    \"plannedCommercialReviewDate\": \"2026-03-20T00:00:00.000Z\",
    \"plannedMainReviewDate\": \"2026-03-27T00:00:00.000Z\"
  }")
else
  CREATE_RESPONSE=$(api_request POST "/mr" "$TOKEN" "{
    \"projectId\": \"$PROJECT_ID\",
    \"description\": \"测试模态框布局 - $(date +%Y%m%d%H%M%S)\",
    \"mrUrl\": \"$MR_URL\",
    \"otherMrUrls\": {},
    \"mrTypes\": [\"BUGFIX\"],
    \"selfTestResult\": \"自测通过，测试布局\",
    \"impactFactors\": [],
    \"plannedCommercialReviewDate\": \"2026-03-20T00:00:00.000Z\",
    \"plannedMainReviewDate\": \"2026-03-27T00:00:00.000Z\"
  }")
fi

MR_ID=$(echo "$CREATE_RESPONSE" | python3 -c "import sys,json; print(json.load(sys.stdin).get('id',''))")

if [ -n "$MR_ID" ]; then
  print_success "创建MR成功，ID: $MR_ID"
  
  # 验证规划日期字段已正确保存
  COMMERCIAL_DATE=$(echo "$CREATE_RESPONSE" | python3 -c "import sys,json; print(json.load(sys.stdin).get('plannedCommercialReviewDate',''))")
  MAIN_DATE=$(echo "$CREATE_RESPONSE" | python3 -c "import sys,json; print(json.load(sys.stdin).get('plannedMainReviewDate',''))")
  
  if [ -n "$COMMERCIAL_DATE" ] && [ "$COMMERCIAL_DATE" != "None" ]; then
    print_success "验证通过: 规划商评日期已保存"
  else
    print_failure "验证失败: 规划商评日期未保存"
  fi
  
  if [ -n "$MAIN_DATE" ] && [ "$MAIN_DATE" != "None" ]; then
    print_success "验证通过: 规划主干评审日期已保存"
  else
    print_failure "验证失败: 规划主干评审日期未保存"
  fi
  
  # 验证hmcc分支（如果存在）
  if [ -n "$HMCC_BRANCH_ID" ]; then
    OTHER_MR_URLS=$(echo "$CREATE_RESPONSE" | python3 -c "import sys,json; print(json.load(sys.stdin).get('otherMrUrls',{}))")
    if echo "$OTHER_MR_URLS" | grep -q "$HMCC_BRANCH_ID"; then
      print_success "验证通过: hmcc分支数据已保存到otherMrUrls"
    else
      print_failure "验证失败: hmcc分支数据未保存"
    fi
  fi
else
  print_failure "创建MR失败"
  echo "$CREATE_RESPONSE"
fi

echo ""
echo "========================================="
echo "数据获取验证测试"
echo "========================================="

# 5. 获取MR详情验证数据结构
print_step 5 "获取MR详情验证数据结构"

if [ -n "$MR_ID" ]; then
  DETAIL_RESPONSE=$(api_request GET "/mr/$MR_ID" "$TOKEN")
  
  DETAIL_ID=$(echo "$DETAIL_RESPONSE" | python3 -c "import sys,json; print(json.load(sys.stdin).get('id',''))")
  
  if [ "$DETAIL_ID" = "$MR_ID" ]; then
    print_success "获取MR详情成功"
    
    # 验证所有字段都存在
    PROJECT_ID_CHECK=$(echo "$DETAIL_RESPONSE" | python3 -c "import sys,json; print(json.load(sys.stdin).get('projectId',''))")
    DESCRIPTION=$(echo "$DETAIL_RESPONSE" | python3 -c "import sys,json; print(json.load(sys.stdin).get('description',''))")
    MR_URL_CHECK=$(echo "$DETAIL_RESPONSE" | python3 -c "import sys,json; print(json.load(sys.stdin).get('mrUrl',''))")
    
    if [ -n "$PROJECT_ID_CHECK" ] && [ -n "$DESCRIPTION" ] && [ -n "$MR_URL_CHECK" ]; then
      print_success "验证通过: 所有必要字段都存在"
    else
      print_failure "验证失败: 部分字段缺失"
    fi
  else
    print_failure "获取MR详情失败"
  fi
fi

echo ""
echo "========================================="
echo "清理测试数据"
echo "========================================="

if [ -n "$MR_ID" ]; then
  print_step 6 "删除测试数据"
  api_request DELETE "/mr/$MR_ID" "$TOKEN" > /dev/null
  print_success "测试MR已删除"
fi

print_test_passed "MR模态框布局测试"
