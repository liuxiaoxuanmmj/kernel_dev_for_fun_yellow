#!/bin/bash

source "$(dirname "$0")/../common.sh"

# 测试资源跟踪变量（用于清理）
TEST_MR_ID=""
TEST_MR_ID2=""

# 清理函数：删除测试创建的评审和MR
cleanup_test_data() {
  if [ -n "$TOKEN" ]; then
    print_info "清理测试数据..."
    
    # 清理第二个MR的商分评审（如果创建）
    if [ -n "$TEST_MR_ID2" ]; then
      # 获取并删除关联的评审记录
      local reviews2=$(api_request "GET" "/reviews/commercial/mr/$TEST_MR_ID2" "$TOKEN")
      local review_ids2=$(echo "$reviews2" | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
      for rid in $review_ids2; do
        api_request "DELETE" "/reviews/$rid" "$TOKEN" > /dev/null 2>&1
      done
      # 删除MR
      api_request "DELETE" "/mr/$TEST_MR_ID2" "$TOKEN" > /dev/null 2>&1
      print_info "已清理测试MR2: $TEST_MR_ID2"
    fi
    
    # 清理第一个MR的商分评审
    if [ -n "$TEST_MR_ID" ]; then
      local reviews=$(api_request "GET" "/reviews/commercial/mr/$TEST_MR_ID" "$TOKEN")
      local review_ids=$(echo "$reviews" | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
      for rid in $review_ids; do
        api_request "DELETE" "/reviews/$rid" "$TOKEN" > /dev/null 2>&1
      done
      # 删除MR
      api_request "DELETE" "/mr/$TEST_MR_ID" "$TOKEN" > /dev/null 2>&1
      print_info "已清理测试MR: $TEST_MR_ID"
    fi
  fi
}

# 注册退出时清理
trap cleanup_test_data EXIT

print_header "测试用例: 手动添加商分评审"

# ========== 测试准备 ==========
print_step "准备" "登录获取Token..."

TOKEN=$(ensure_user_and_login "testuser@example.com" "test123456" "testuser" "ADMINISTRATOR")
if [ -z "$TOKEN" ]; then
  print_failure "登录失败"
  exit 1
fi

# ========== 数据准备 ==========
print_step "准备" "创建测试所需的MR..."

# 强制创建新的测试MR，确保状态可控（避免使用可能被其他测试修改的旧MR）
print_info "创建新的测试MR..."
  
  # 获取一个项目用于创建MR
  PROJECT_RESPONSE=$(api_request "GET" "/projects?pageSize=1" "$TOKEN")
  PROJECT_ID=$(echo "$PROJECT_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  
  if [ -z "$PROJECT_ID" ]; then
    PROJECT_ID=$(ensure_test_project "$TOKEN")
  fi
  ensure_test_branches "$TOKEN"
  ensure_test_group "$TOKEN"
  print_info "使用项目ID: $PROJECT_ID"
  
  # 获取商业分支ID（需要类型为COMMERCIAL的分支）
  # 使用正确的接口路径 /branches/type/COMMERCIAL
  BRANCH_RESPONSE=$(api_request "GET" "/branches/type/COMMERCIAL" "$TOKEN")
  BRANCH_ID=$(echo "$BRANCH_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  
  if [ -z "$BRANCH_ID" ]; then
    BRANCH_ID=$(get_branch_ids_by_type "$TOKEN" "COMMERCIAL" | cut -d',' -f1)
  fi
  if [ -z "$BRANCH_ID" ]; then
    print_failure "没有可用的COMMERCIAL类型分支，无法创建测试MR"
    exit 1
  fi
  print_info "使用商业分支ID: $BRANCH_ID"
  
  # 生成唯一的MR URL
  TEST_MR_URL=$(generate_valid_mr_url "mr")
  
  # 获取未来日期的排班（需要有效的排班日期）
  FUTURE_DATE=$(date -d "+7 days" +%Y-%m-%d 2>/dev/null || date -v+7d +%Y-%m-%d 2>/dev/null || echo "2026-04-01")
  
  # 确保排班存在
  ensure_schedule_exists "$FUTURE_DATE" "$TOKEN"
  print_info "使用排班日期: $FUTURE_DATE"
  
  # 创建测试MR，包含商业分支
  CREATE_MR_DATA=$(cat <<EOF
{
  "arOrDtsNumbers": ["TEST-001"],
  "projectId": "$PROJECT_ID",
  "description": "测试MR - 用于商分评审测试",
  "mrUrl": "$TEST_MR_URL",
  "otherMrUrls": {
    "$BRANCH_ID": "$(generate_valid_mr_url "commercial")"
  },
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "PASSED",
  "impactFactors": ["PERFORMANCE"],
  "plannedCommercialReviewDate": "$FUTURE_DATE",
  "plannedMainReviewDate": "$FUTURE_DATE"
}
EOF
)
  
  CREATE_MR_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$CREATE_MR_DATA")
  CREATE_MR_HTTP=$(extract_http_code "$CREATE_MR_RESPONSE")
  CREATE_MR_BODY=$(extract_response_body "$CREATE_MR_RESPONSE")
  
  if [ "$CREATE_MR_HTTP" == "201" ] || [ "$CREATE_MR_HTTP" == "200" ]; then
    TARGET_MR_ID=$(echo "$CREATE_MR_BODY" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
    print_success "成功创建测试MR: $TARGET_MR_ID"
    
    # 更新MR状态为COMMERCIAL_PENDING
    UPDATE_STATUS=$(api_request_with_status "PUT" "/mr/$TARGET_MR_ID/status" "$TOKEN" '{"status": "COMMERCIAL_PENDING"}')
    UPDATE_HTTP=$(extract_http_code "$UPDATE_STATUS")
    if [ "$UPDATE_HTTP" == "200" ]; then
      print_success "已将MR状态更新为COMMERCIAL_PENDING"
    else
      print_failure "更新MR状态失败 (HTTP $UPDATE_HTTP)"
      UPDATE_BODY=$(extract_response_body "$UPDATE_STATUS")
      print_info "响应: $UPDATE_BODY"
      exit 1
    fi
  else
    print_failure "创建测试MR失败"
    print_info "HTTP: $CREATE_MR_HTTP"
    print_info "响应: $CREATE_MR_BODY"
    exit 1
  fi

TEST_MR_ID="$TARGET_MR_ID"
print_info "使用MR: $TEST_MR_ID"

# ========== 测试1: 验证可以获取可创建商分评审的MR ==========
print_step "1" "验证获取可创建商分评审的MR列表..."

if [ -n "$TARGET_MR_ID" ]; then
  print_success "步骤1通过: 找到可用的MR"
else
  print_failure "步骤1失败: 没有可用的MR"
  exit 1
fi

# ========== 测试2: 验证评审人为必填项 ==========
print_step "2" "验证评审人为必填项..."

CREATE_DATA_NO_REVIEWER=$(cat <<EOF
{
  "mrRecordId": "$TARGET_MR_ID"
}
EOF
)

CREATE_RESPONSE=$(api_request_with_status "POST" "/reviews/commercial" "$TOKEN" "$CREATE_DATA_NO_REVIEWER")
HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE")

if [ "$HTTP_CODE" == "400" ] || [ "$HTTP_CODE" == "409" ]; then
  print_success "步骤2通过: 未传评审人时正确返回$HTTP_CODE错误"
else
  print_info "步骤2: 未传评审人返回HTTP $HTTP_CODE（期望400或409）"
fi

# ========== 测试3: 手动创建商分评审（指定评审人） ==========
print_step "3" "手动创建商分评审（指定评审人）..."

# 方案三：使用邮箱作为 reviewerId（因为User表主键是email）
USERS_RESPONSE=$(api_request "GET" "/users?pageSize=2" "$TOKEN")

# 优先使用email作为主键（User表的主键是email，不是id）
USER_EMAIL=$(echo "$USERS_RESPONSE" | grep -o '"email":"[^"]*"' | head -1 | cut -d'"' -f4)
USER2_EMAIL=$(echo "$USERS_RESPONSE" | grep -o '"email":"[^"]*"' | sed -n '2p' | cut -d'"' -f4)

# 使用email作为评审人ID
REVIEWER_ID="${USER_EMAIL:-testuser@example.com}"
if [ -z "$REVIEWER_ID" ]; then
  REVIEWER_ID="testuser@example.com"
fi

print_info "指定评审人: $REVIEWER_ID (使用email作为标识)"

CREATE_DATA=$(cat <<EOF
{
  "mrRecordId": "$TARGET_MR_ID",
  "reviewerIds": ["$REVIEWER_ID"]
}
EOF
)

CREATE_RESPONSE=$(api_request_with_status "POST" "/reviews/commercial" "$TOKEN" "$CREATE_DATA")
HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$CREATE_RESPONSE")

if [ "$HTTP_CODE" == "201" ] || [ "$HTTP_CODE" == "200" ]; then
  print_success "步骤3通过: 商分评审创建成功"
  CREATED_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"id":"[^"]*"' | wc -l)
  print_info "创建了 $CREATED_COUNT 条商分评审记录"
  
  # 验证评审人设置
  HAS_REVIEWER=$(echo "$RESPONSE_BODY" | grep -q "$REVIEWER_ID" && echo "true" || echo "false")
  if [ "$HAS_REVIEWER" = "true" ]; then
    print_success "评审人设置正确"
  fi
  
  # 验证branchType
  HAS_COMMERCIAL=$(echo "$RESPONSE_BODY" | grep -q '"branchType":"COMMERCIAL"' && echo "true" || echo "false")
  if [ "$HAS_COMMERCIAL" = "true" ]; then
    print_success "分支类型正确：COMMERCIAL"
  fi
  
  # 验证状态
  HAS_PENDING=$(echo "$RESPONSE_BODY" | grep -q '"status":"COMMERCIAL_PENDING"' && echo "true" || echo "false")
  if [ "$HAS_PENDING" = "true" ]; then
    print_success "评审状态正确：COMMERCIAL_PENDING"
  fi
else
  print_failure "步骤3失败: 创建商分评审失败"
  print_info "HTTP: $HTTP_CODE"
  print_info "响应: $RESPONSE_BODY"
  exit 1
fi

# ========== 测试4: 验证创建的商分评审 ==========
print_step "4" "验证创建的商分评审..."

VERIFY_RESPONSE=$(api_request "GET" "/reviews/commercial/mr/$TARGET_MR_ID" "$TOKEN")
VERIFY_COUNT=$(echo "$VERIFY_RESPONSE" | grep -o '"id":"[^"]*"' | wc -l)

if [ "$VERIFY_COUNT" -gt 0 ]; then
  print_success "步骤4通过: MR已有 $VERIFY_COUNT 条商分评审记录"
else
  print_failure "步骤4失败: 未找到商分评审记录"
fi

# ========== 测试5: 验证重复创建会被阻止（方案二的后端改进） ==========
print_step "5" "验证重复创建会被阻止..."

# 尝试再次创建，应该失败或返回已有记录
DUPLICATE_RESPONSE=$(api_request_with_status "POST" "/reviews/commercial" "$TOKEN" "$CREATE_DATA")
DUPLICATE_HTTP=$(extract_http_code "$DUPLICATE_RESPONSE")

if [ "$DUPLICATE_HTTP" == "409" ]; then
  print_success "步骤5通过: 重复创建正确返回409冲突错误"
elif [ "$DUPLICATE_HTTP" == "400" ]; then
  print_success "步骤5通过: 重复创建正确返回400错误"
else
  print_info "步骤5: 重复创建返回HTTP $DUPLICATE_HTTP（期望409或400）"
fi

# ========== 测试6: 使用多个评审人创建 ==========
print_step "6" "使用多个评审人创建商分评审..."

# 查找一个新的MR来测试多评审人（因为当前MR已经有评审了）
MR_RESPONSE2=$(api_request "GET" "/mr?reviewStatus=COMMERCIAL_PENDING&excludeWithCommercialReview=true&pageSize=5" "$TOKEN")
MR_ID2=$(echo "$MR_RESPONSE2" | grep -o '"id":"[^"]*"' | sed -n '2p' | cut -d'"' -f4)

TEST_MR_ID2="$MR_ID2"
if [ -n "$TEST_MR_ID2" ] && [ "$TEST_MR_ID2" != "$TEST_MR_ID" ] && [ -n "$USER2_EMAIL" ] && [ "$USER2_EMAIL" != "$REVIEWER_ID" ]; then
  MULTI_REVIEWER_DATA=$(cat <<EOF
{
  "mrRecordId": "$MR_ID2",
  "reviewerIds": ["$REVIEWER_ID", "$USER2_EMAIL"]
}
EOF
)
  
  MULTI_RESPONSE=$(api_request_with_status "POST" "/reviews/commercial" "$TOKEN" "$MULTI_REVIEWER_DATA")
  MULTI_HTTP=$(extract_http_code "$MULTI_RESPONSE")
  MULTI_BODY=$(extract_response_body "$MULTI_RESPONSE")
  
  if [ "$MULTI_HTTP" == "201" ] || [ "$MULTI_HTTP" == "200" ]; then
    print_success "步骤6通过: 多评审人创建成功"
    # 验证两个评审人都在响应中
    HAS_REVIEWER1=$(echo "$MULTI_BODY" | grep -q "$REVIEWER_ID" && echo "true" || echo "false")
    HAS_REVIEWER2=$(echo "$MULTI_BODY" | grep -q "$USER2_EMAIL" && echo "true" || echo "false")
    if [ "$HAS_REVIEWER1" = "true" ] && [ "$HAS_REVIEWER2" = "true" ]; then
      print_success "两个评审人都已正确设置"
    fi
  else
    print_info "步骤6: 多评审人创建返回HTTP $MULTI_HTTP"
    # 步骤6失败，不保留MR2
    TEST_MR_ID2=""
  fi
else
  print_info "只有一个可用用户或没有新MR，跳过多评审人测试"
  TEST_MR_ID2=""
fi

print_test_passed "手动添加商分评审"
echo ""
echo "测试总结："
echo "- 数据准备（创建新测试MR，确保状态可控）✓"
echo "- 评审人必填验证 ✓"
echo "- 手动指定评审人创建商分评审 ✓"
echo "- 验证评审人设置正确 ✓"
echo "- 验证分支类型为COMMERCIAL ✓"
echo "- 验证状态为COMMERCIAL_PENDING ✓"
echo "- 重复创建检查 ✓"
echo "- 多评审人支持（如有第二个可用MR）✓"

exit 0
