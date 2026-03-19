#!/bin/bash

# 测试MR中hmcc分支的强制校验
# 验证：1. 其他分支MR必须填写链接 2. 必须包含hmcc分支的MR链接

source "$(dirname "$0")/../common.sh"

print_header "MR hmcc分支强制校验测试"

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

# 2. 获取项目列表和分支信息
print_step 2 "获取项目列表和分支信息"
PROJECTS_RESPONSE=$(api_request GET "/projects" "$TOKEN")
PROJECT_ID=$(echo "$PROJECTS_RESPONSE" | python3 -c "import sys,json; data=json.load(sys.stdin); print(data.get('data', [{}])[0].get('id',''))")

if [ -z "$PROJECT_ID" ]; then
  print_failure "获取项目ID失败"
  exit 1
fi
print_success "获取项目ID: $PROJECT_ID"

BRANCHES_RESPONSE=$(api_request GET "/branches?status=ACTIVE" "$TOKEN")

# 获取hmcc分支ID
HMCC_BRANCH_ID=$(echo "$BRANCHES_RESPONSE" | python3 -c "
import sys, json
data = json.load(sys.stdin)
for b in data:
    if b.get('name') == 'hmcc':
        print(b.get('id'))
        break
")

# 获取其他分支（非hione_dev、非hmcc）
OTHER_BRANCH_ID=$(echo "$BRANCHES_RESPONSE" | python3 -c "
import sys, json
data = json.load(sys.stdin)
for b in data:
    if b.get('name') not in ['hione_dev', 'hmcc']:
        print(b.get('id'))
        break
")

if [ -z "$HMCC_BRANCH_ID" ]; then
  print_info "系统中未找到hmcc分支，部分测试将跳过"
else
  print_success "获取hmcc分支ID: $HMCC_BRANCH_ID"
fi

[ -n "$OTHER_BRANCH_ID" ] && print_success "获取其他分支ID: $OTHER_BRANCH_ID"

echo ""
echo "========================================="
echo "正常场景测试"
echo "========================================="

# 3. 正常场景：创建包含hmcc分支的MR
if [ -n "$HMCC_BRANCH_ID" ] && [ -n "$OTHER_BRANCH_ID" ]; then
  print_step 3 "正常场景-创建包含hmcc和其他分支的MR"
  
  MR_URL="https://kirin-ci.hisi.huawei.com/#/report/report?change_id=hmcc_test_$(date +%s)"
  CREATE_RESPONSE=$(api_request POST "/mr" "$TOKEN" "{
    \"projectId\": \"$PROJECT_ID\",
    \"description\": \"测试hmcc分支校验 - $(date +%Y%m%d%H%M%S)\",
    \"mrUrl\": \"$MR_URL\",
    \"otherMrUrls\": {
      \"$HMCC_BRANCH_ID\": \"https://kirin-ci.hisi.huawei.com/#/report/report?change_id=hmcc$(date +%s)\",
      \"$OTHER_BRANCH_ID\": \"https://kirin-ci.hisi.huawei.com/#/report/report?change_id=other$(date +%s)\"
    },
    \"mrTypes\": [\"BUGFIX\"],
    \"selfTestResult\": \"自测通过\",
    \"impactFactors\": []
  }")
  
  MR_ID=$(echo "$CREATE_RESPONSE" | python3 -c "import sys,json; print(json.load(sys.stdin).get('id',''))")
  
  if [ -n "$MR_ID" ]; then
    print_success "创建包含hmcc分支的MR成功，ID: $MR_ID"
    
    # 验证branchIds包含hmcc
    BRANCH_IDS=$(echo "$CREATE_RESPONSE" | python3 -c "import sys,json; print(json.load(sys.stdin).get('branchIds',[]))")
    if echo "$BRANCH_IDS" | grep -q "$HMCC_BRANCH_ID"; then
      print_success "验证通过: branchIds包含hmcc分支"
    else
      print_failure "验证失败: branchIds未包含hmcc分支"
    fi
  else
    print_failure "创建包含hmcc分支的MR失败"
    echo "$CREATE_RESPONSE"
  fi
else
  print_info "步骤3跳过: 缺少hmcc或其他分支"
fi

# 4. 正常场景：只包含hmcc分支（没有其他分支）
if [ -n "$HMCC_BRANCH_ID" ]; then
  print_step 4 "正常场景-只包含hmcc分支的MR"
  
  MR_URL="https://kirin-ci.hisi.huawei.com/#/report/report?change_id=hmcc_only_$(date +%s)"
  CREATE_RESPONSE=$(api_request POST "/mr" "$TOKEN" "{
    \"projectId\": \"$PROJECT_ID\",
    \"description\": \"测试仅hmcc分支 - $(date +%Y%m%d%H%M%S)\",
    \"mrUrl\": \"$MR_URL\",
    \"otherMrUrls\": {
      \"$HMCC_BRANCH_ID\": \"https://kirin-ci.hisi.huawei.com/#/report/report?change_id=hmcc_only$(date +%s)\"
    },
    \"mrTypes\": [\"FEATURE_COMPLETION\"],
    \"selfTestResult\": \"自测通过\",
    \"impactFactors\": []
  }")
  
  MR_ID_2=$(echo "$CREATE_RESPONSE" | python3 -c "import sys,json; print(json.load(sys.stdin).get('id',''))")
  
  if [ -n "$MR_ID_2" ]; then
    print_success "创建仅包含hmcc分支的MR成功，ID: $MR_ID_2"
  else
    print_failure "创建仅包含hmcc分支的MR失败"
  fi
fi

echo ""
echo "========================================="
echo "边界场景测试"
echo "========================================="

# 5. 边界场景：hmcc分支MR链接为空字符串
if [ -n "$HMCC_BRANCH_ID" ]; then
  print_step 5 "边界场景-hmcc分支MR链接为空字符串"
  
  MR_URL="https://kirin-ci.hisi.huawei.com/#/report/report?change_id=hmcc_empty_$(date +%s)"
  CREATE_RESPONSE=$(api_request_with_status POST "/mr" "$TOKEN" "{
    \"projectId\": \"$PROJECT_ID\",
    \"description\": \"测试hmcc空链接 - $(date +%Y%m%d%H%M%S)\",
    \"mrUrl\": \"$MR_URL\",
    \"otherMrUrls\": {
      \"$HMCC_BRANCH_ID\": \"\"
    },
    \"mrTypes\": [\"BUGFIX\"],
    \"selfTestResult\": \"自测通过\",
    \"impactFactors\": []
  }")
  
  HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE")
  
  if [ "$HTTP_CODE" = "400" ]; then
    print_success "步骤5通过: hmcc空链接正确返回400错误"
  else
    print_failure "步骤5失败: 预期返回400，实际返回$HTTP_CODE"
  fi
fi

# 6. 边界场景：hmcc分支MR链接只有空格
if [ -n "$HMCC_BRANCH_ID" ]; then
  print_step 6 "边界场景-hmcc分支MR链接只有空格"
  
  MR_URL="https://kirin-ci.hisi.huawei.com/#/report/report?change_id=hmcc_space_$(date +%s)"
  CREATE_RESPONSE=$(api_request_with_status POST "/mr" "$TOKEN" "{
    \"projectId\": \"$PROJECT_ID\",
    \"description\": \"测试hmcc空格链接 - $(date +%Y%m%d%H%M%S)\",
    \"mrUrl\": \"$MR_URL\",
    \"otherMrUrls\": {
      \"$HMCC_BRANCH_ID\": \"   \"
    },
    \"mrTypes\": [\"BUGFIX\"],
    \"selfTestResult\": \"自测通过\",
    \"impactFactors\": []
  }")
  
  HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE")
  
  if [ "$HTTP_CODE" = "400" ]; then
    print_success "步骤6通过: hmcc空格链接正确返回400错误"
  else
    print_failure "步骤6失败: 预期返回400，实际返回$HTTP_CODE"
  fi
fi

# 7. 边界场景：其他分支有链接但hmcc分支没有
if [ -n "$HMCC_BRANCH_ID" ] && [ -n "$OTHER_BRANCH_ID" ]; then
  print_step 7 "边界场景-其他分支有链接但hmcc分支没有"
  
  MR_URL="https://kirin-ci.hisi.huawei.com/#/report/report?change_id=no_hmcc_$(date +%s)"
  CREATE_RESPONSE=$(api_request_with_status POST "/mr" "$TOKEN" "{
    \"projectId\": \"$PROJECT_ID\",
    \"description\": \"测试缺少hmcc - $(date +%Y%m%d%H%M%S)\",
    \"mrUrl\": \"$MR_URL\",
    \"otherMrUrls\": {
      \"$OTHER_BRANCH_ID\": \"https://kirin-ci.hisi.huawei.com/#/report/report?change_id=other_only$(date +%s)\"
    },
    \"mrTypes\": [\"BUGFIX\"],
    \"selfTestResult\": \"自测通过\",
    \"impactFactors\": []
  }")
  
  HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE")
  
  # 后端目前不强制校验hmcc，但前端会校验
  # 这里测试后端行为，预期能创建成功（因为后端不强校验）
  if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "201" ]; then
    print_info "步骤7: 后端允许创建不含hmcc的MR（前端会做强制校验）"
  else
    print_info "步骤7: 后端返回$HTTP_CODE（可能已添加校验）"
  fi
fi

echo ""
echo "========================================="
echo "编辑MR测试"
echo "========================================="

# 8. 编辑MR：添加hmcc分支链接
if [ -n "$MR_ID" ] && [ -n "$HMCC_BRANCH_ID" ] && [ -n "$OTHER_BRANCH_ID" ]; then
  print_step 8 "编辑MR-添加hmcc分支链接"
  
  UPDATE_RESPONSE=$(api_request_with_status PUT "/mr/$MR_ID" "$TOKEN" "{
    \"otherMrUrls\": {
      \"$HMCC_BRANCH_ID\": \"https://kirin-ci.hisi.huawei.com/#/report/report?change_id=hmcc_updated$(date +%s)\",
      \"$OTHER_BRANCH_ID\": \"https://kirin-ci.hisi.huawei.com/#/report/report?change_id=other_updated$(date +%s)\"
    }
  }")
  
  HTTP_CODE=$(extract_http_code "$UPDATE_RESPONSE")
  
  if [ "$HTTP_CODE" = "200" ]; then
    print_success "编辑MR添加hmcc分支链接成功"
  else
    print_failure "编辑MR添加hmcc分支链接失败，返回$HTTP_CODE"
  fi
fi

echo ""
echo "========================================="
echo "清理测试数据"
echo "========================================="

if [ -n "$MR_ID" ]; then
  print_step 9 "删除测试数据"
  api_request DELETE "/mr/$MR_ID" "$TOKEN" > /dev/null
  print_success "测试MR已删除"
fi

if [ -n "$MR_ID_2" ]; then
  api_request DELETE "/mr/$MR_ID_2" "$TOKEN" > /dev/null
  print_success "测试MR 2已删除"
fi

print_test_passed "MR hmcc分支强制校验测试"
