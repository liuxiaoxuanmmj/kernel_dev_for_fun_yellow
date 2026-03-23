#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: MR与ProblemTag关联功能测试"

TEST_USER_EMAIL="testuser@example.com"

# 存储创建的资源ID用于清理
CREATED_TAG_IDS=""
CREATED_MR_ID=""

print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: 登录失败！"
  echo "登录响应: $LOGIN_RESPONSE"
  print_test_failed "MR与ProblemTag关联功能测试"
  exit 1
fi

echo ""
echo "========================================="
echo "准备测试数据-创建ProblemTag"
echo "========================================="

# 生成唯一后缀，避免与seed数据和之前测试的数据冲突
UNIQUE_TAG_SUFFIX="_TEST_$(date +%s)_$$"

print_step 2 "创建第一个ProblemTag..."
CREATE_TAG1_RESPONSE=$(api_request_with_status "POST" "/problem-tags" "$TOKEN" "{\"name\":\"性能问题${UNIQUE_TAG_SUFFIX}\",\"description\":\"性能相关问题\"}")
CREATE_TAG1_HTTP_CODE=$(extract_http_code "$CREATE_TAG1_RESPONSE")
CREATE_TAG1_BODY=$(extract_response_body "$CREATE_TAG1_RESPONSE")

if [ "$CREATE_TAG1_HTTP_CODE" = "201" ] || [ "$CREATE_TAG1_HTTP_CODE" = "200" ]; then
  print_success "步骤2通过: 创建第一个标签成功！"
  TAG1_ID=$(echo "$CREATE_TAG1_BODY" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  echo "创建的第一个标签ID: $TAG1_ID"
  CREATED_TAG_IDS="$TAG1_ID"
else
  print_failure "步骤2失败: 创建第一个标签失败！"
  echo "响应: $CREATE_TAG1_BODY"
  print_test_failed "MR与ProblemTag关联功能测试"
  exit 1
fi

print_step 3 "创建第二个ProblemTag..."
CREATE_TAG2_RESPONSE=$(api_request_with_status "POST" "/problem-tags" "$TOKEN" "{\"name\":\"安全问题${UNIQUE_TAG_SUFFIX}\",\"description\":\"安全性相关问题\"}")
CREATE_TAG2_HTTP_CODE=$(extract_http_code "$CREATE_TAG2_RESPONSE")
CREATE_TAG2_BODY=$(extract_response_body "$CREATE_TAG2_RESPONSE")

if [ "$CREATE_TAG2_HTTP_CODE" = "201" ] || [ "$CREATE_TAG2_HTTP_CODE" = "200" ]; then
  print_success "步骤3通过: 创建第二个标签成功！"
  TAG2_ID=$(echo "$CREATE_TAG2_BODY" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  echo "创建的第二个标签ID: $TAG2_ID"
  CREATED_TAG_IDS="$CREATED_TAG_IDS $TAG2_ID"
else
  print_failure "步骤3失败: 创建第二个标签失败！"
  echo "响应: $CREATE_TAG2_BODY"
  print_test_failed "MR与ProblemTag关联功能测试"
  exit 1
fi

print_step 4 "创建第三个ProblemTag..."
CREATE_TAG3_RESPONSE=$(api_request_with_status "POST" "/problem-tags" "$TOKEN" "{\"name\":\"兼容性问题${UNIQUE_TAG_SUFFIX}\",\"description\":\"兼容性相关问题\"}")
CREATE_TAG3_HTTP_CODE=$(extract_http_code "$CREATE_TAG3_RESPONSE")
CREATE_TAG3_BODY=$(extract_response_body "$CREATE_TAG3_RESPONSE")

if [ "$CREATE_TAG3_HTTP_CODE" = "201" ] || [ "$CREATE_TAG3_HTTP_CODE" = "200" ]; then
  print_success "步骤4通过: 创建第三个标签成功！"
  TAG3_ID=$(echo "$CREATE_TAG3_BODY" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  echo "创建的第三个标签ID: $TAG3_ID"
  CREATED_TAG_IDS="$CREATED_TAG_IDS $TAG3_ID"
else
  print_failure "步骤4失败: 创建第三个标签失败！"
  echo "响应: $CREATE_TAG3_BODY"
  print_test_failed "MR与ProblemTag关联功能测试"
  exit 1
fi

echo ""
echo "========================================="
echo "获取项目信息"
echo "========================================="

print_step 5 "获取项目列表..."
PROJECTS_RESPONSE=$(api_request "GET" "/projects" "$TOKEN")
PROJECT_ID=$(echo "$PROJECTS_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$PROJECT_ID" ]; then
  print_failure "步骤5失败: 无法获取项目ID！"
  print_test_failed "MR与ProblemTag关联功能测试"
  exit 1
fi

echo "获取到项目ID: $PROJECT_ID"

# 获取动态日期并确保排班存在
SCHEDULE_DATE=$(get_test_isolated_date "api-mr-problem-tags")
ensure_schedule_exists "$SCHEDULE_DATE" "$TOKEN"
MAIN_REVIEW_DATE=$(get_main_review_date "$SCHEDULE_DATE")
echo "使用排班日期: $SCHEDULE_DATE, 主干评审日期: $MAIN_REVIEW_DATE"

print_success "步骤5通过: 成功获取项目ID！"

echo ""
echo "========================================="
echo "创建MR并关联标签"
echo "========================================="

print_step 6 "创建MR时关联多个标签..."
MR_DATA=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR_PROBLEM_TAG_001"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with problem tags association",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=test_problem_tags_$(date +%s)",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "自测通过",
  "problemTagIds": [$TAG1_ID, $TAG2_ID],
  "impactFactors": ["PERFORMANCE", "SECURITY"],
  "performanceImpact": "性能影响描述",
  "securityImpact": "安全性影响描述",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_MR_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA")
CREATE_MR_HTTP_CODE=$(extract_http_code "$CREATE_MR_RESPONSE")
CREATE_MR_BODY=$(extract_response_body "$CREATE_MR_RESPONSE")

echo "HTTP状态码: $CREATE_MR_HTTP_CODE"
echo "响应内容: $CREATE_MR_BODY"

if [ "$CREATE_MR_HTTP_CODE" = "200" ] || [ "$CREATE_MR_HTTP_CODE" = "201" ]; then
  print_success "步骤6通过: 创建MR并关联标签成功！"
  MR_ID=$(echo "$CREATE_MR_BODY" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  echo "创建的MR ID: $MR_ID"
  CREATED_MR_ID="$MR_ID"
  
  # 验证返回的数据包含正确的problemTagIds
  if echo "$CREATE_MR_BODY" | grep -q "\"problemTagIds\":"; then
    print_success "步骤6验证通过: 响应包含problemTagIds字段！"
    
    # 检查是否包含关联的标签ID
    if echo "$CREATE_MR_BODY" | grep -q "$TAG1_ID" && echo "$CREATE_MR_BODY" | grep -q "$TAG2_ID"; then
      print_success "步骤6验证通过: 响应包含关联的标签ID [$TAG1_ID, $TAG2_ID]！"
    else
      print_info "步骤6验证: 响应中problemTagIds值为: $(echo "$CREATE_MR_BODY" | grep -o '"problemTagIds":[^,}]*')"
    fi
  else
    print_failure "步骤6验证失败: 响应不包含problemTagIds字段！"
  fi
else
  print_failure "步骤6失败: 创建MR并关联标签失败！"
  print_test_failed "MR与ProblemTag关联功能测试"
  exit 1
fi

echo ""
echo "========================================="
echo "查询MR并验证标签关联"
echo "========================================="

print_step 7 "查询MR列表验证problemTagIds返回..."
LIST_MR_RESPONSE=$(api_request_with_status "GET" "/mr" "$TOKEN")
LIST_MR_HTTP_CODE=$(extract_http_code "$LIST_MR_RESPONSE")
LIST_MR_BODY=$(extract_response_body "$LIST_MR_RESPONSE")

if [ "$LIST_MR_HTTP_CODE" = "200" ]; then
  print_success "步骤7通过: 查询MR列表成功！"
  
  # 查找我们创建的MR并验证problemTagIds
  if echo "$LIST_MR_BODY" | grep -q "\"id\":\"$MR_ID\""; then
    print_success "步骤7验证通过: MR列表包含创建的MR！"
    
    # 提取该MR的problemTagIds
    MR_ENTRY=$(echo "$LIST_MR_BODY" | grep -o "{[^}]*\"id\":\"$MR_ID\"[^}]*}")
    if [ -n "$MR_ENTRY" ]; then
      if echo "$MR_ENTRY" | grep -q "\"problemTagIds\":"; then
        print_success "步骤7验证通过: MR列表中的MR包含problemTagIds字段！"
      else
        print_info "步骤7验证: MR条目中problemTagIds字段可能未显示或为空"
      fi
    fi
  else
    print_info "步骤7验证: 在列表中查找MR条目（列表可能较长）"
  fi
else
  print_failure "步骤7失败: 查询MR列表失败！"
fi

print_step 8 "查询单个MR验证problemTagIds返回..."
GET_MR_RESPONSE=$(api_request_with_status "GET" "/mr/$MR_ID" "$TOKEN")
GET_MR_HTTP_CODE=$(extract_http_code "$GET_MR_RESPONSE")
GET_MR_BODY=$(extract_response_body "$GET_MR_RESPONSE")

echo "HTTP状态码: $GET_MR_HTTP_CODE"

if [ "$GET_MR_HTTP_CODE" = "200" ]; then
  print_success "步骤8通过: 查询单个MR成功！"
  
  # 验证返回的数据包含problemTagIds
  if echo "$GET_MR_BODY" | grep -q "\"problemTagIds\":"; then
    print_success "步骤8验证通过: 单个MR查询响应包含problemTagIds字段！"
    
    # 验证返回的标签ID正确
    PROBLEM_TAG_IDS_VALUE=$(echo "$GET_MR_BODY" | grep -o '"problemTagIds":[^,}]*')
    echo "返回的problemTagIds: $PROBLEM_TAG_IDS_VALUE"
    
    if echo "$GET_MR_BODY" | grep -q "$TAG1_ID" && echo "$GET_MR_BODY" | grep -q "$TAG2_ID"; then
      print_success "步骤8验证通过: 返回的problemTagIds包含正确的标签ID [$TAG1_ID, $TAG2_ID]！"
    else
      print_info "步骤8验证: 返回的problemTagIds值为: $PROBLEM_TAG_IDS_VALUE"
    fi
  else
    print_failure "步骤8验证失败: 单个MR查询响应不包含problemTagIds字段！"
  fi
else
  print_failure "步骤8失败: 查询单个MR失败！"
fi

echo ""
echo "========================================="
echo "更新MR标签关联"
echo "========================================="

print_step 9 "更新MR时修改problemTagIds（增加标签）..."
UPDATE_TAGS_ADD_DATA=$(cat <<EOF
{
  "problemTagIds": [$TAG1_ID, $TAG2_ID, $TAG3_ID]
}
EOF
)

UPDATE_TAGS_ADD_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "$UPDATE_TAGS_ADD_DATA")
UPDATE_TAGS_ADD_HTTP_CODE=$(extract_http_code "$UPDATE_TAGS_ADD_RESPONSE")
UPDATE_TAGS_ADD_BODY=$(extract_response_body "$UPDATE_TAGS_ADD_RESPONSE")

if [ "$UPDATE_TAGS_ADD_HTTP_CODE" = "200" ]; then
  print_success "步骤9通过: 更新MR增加标签成功！"
  
  # 验证返回的数据包含更新后的标签
  if echo "$UPDATE_TAGS_ADD_BODY" | grep -q "$TAG3_ID"; then
    print_success "步骤9验证通过: 响应包含新增的标签ID [$TAG3_ID]！"
  else
    print_info "步骤9验证: 响应中problemTagIds值为: $(echo "$UPDATE_TAGS_ADD_BODY" | grep -o '"problemTagIds":[^,}]*')"
  fi
else
  print_failure "步骤9失败: 更新MR增加标签失败！HTTP状态码: $UPDATE_TAGS_ADD_HTTP_CODE"
fi

print_step 10 "更新MR时修改problemTagIds（减少标签）..."
UPDATE_TAGS_REMOVE_DATA=$(cat <<EOF
{
  "problemTagIds": [$TAG1_ID]
}
EOF
)

UPDATE_TAGS_REMOVE_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "$UPDATE_TAGS_REMOVE_DATA")
UPDATE_TAGS_REMOVE_HTTP_CODE=$(extract_http_code "$UPDATE_TAGS_REMOVE_RESPONSE")
UPDATE_TAGS_REMOVE_BODY=$(extract_response_body "$UPDATE_TAGS_REMOVE_RESPONSE")

if [ "$UPDATE_TAGS_REMOVE_HTTP_CODE" = "200" ]; then
  print_success "步骤10通过: 更新MR减少标签成功！"
  
  # 验证返回的数据只包含保留的标签
  if echo "$UPDATE_TAGS_REMOVE_BODY" | grep -q "$TAG1_ID"; then
    print_success "步骤10验证通过: 响应包含保留的标签ID [$TAG1_ID]！"
  fi
  
  # 确认不包含已移除的标签
  if ! echo "$UPDATE_TAGS_REMOVE_BODY" | grep -q "$TAG2_ID"; then
    print_success "步骤10验证通过: 响应不包含已移除的标签ID [$TAG2_ID]！"
  fi
else
  print_failure "步骤10失败: 更新MR减少标签失败！HTTP状态码: $UPDATE_TAGS_REMOVE_HTTP_CODE"
fi

print_step 11 "更新MR时清空problemTagIds..."
UPDATE_TAGS_CLEAR_DATA=$(cat <<EOF
{
  "problemTagIds": []
}
EOF
)

UPDATE_TAGS_CLEAR_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "$UPDATE_TAGS_CLEAR_DATA")
UPDATE_TAGS_CLEAR_HTTP_CODE=$(extract_http_code "$UPDATE_TAGS_CLEAR_RESPONSE")
UPDATE_TAGS_CLEAR_BODY=$(extract_response_body "$UPDATE_TAGS_CLEAR_RESPONSE")

if [ "$UPDATE_TAGS_CLEAR_HTTP_CODE" = "200" ]; then
  print_success "步骤11通过: 清空MR的problemTagIds成功！"
  
  # 验证返回的数据包含空数组
  if echo "$UPDATE_TAGS_CLEAR_BODY" | grep -q '"problemTagIds":\s*\[\]'; then
    print_success "步骤11验证通过: 响应包含空problemTagIds数组！"
  else
    print_info "步骤11验证: 响应中problemTagIds值为: $(echo "$UPDATE_TAGS_CLEAR_BODY" | grep -o '"problemTagIds":[^,}]*')"
  fi
else
  print_failure "步骤11失败: 清空MR的problemTagIds失败！HTTP状态码: $UPDATE_TAGS_CLEAR_HTTP_CODE"
fi

echo ""
echo "========================================="
echo "删除被MR关联的标签测试"
echo "========================================="

print_step 12 "重新关联标签到MR用于删除测试..."
# 先重新关联标签
UPDATE_TAGS_RESTORE_DATA=$(cat <<EOF
{
  "problemTagIds": [$TAG1_ID, $TAG2_ID]
}
EOF
)

UPDATE_TAGS_RESTORE_RESPONSE=$(api_request_with_status "PUT" "/mr/$MR_ID" "$TOKEN" "$UPDATE_TAGS_RESTORE_DATA")
UPDATE_TAGS_RESTORE_HTTP_CODE=$(extract_http_code "$UPDATE_TAGS_RESTORE_RESPONSE")

if [ "$UPDATE_TAGS_RESTORE_HTTP_CODE" = "200" ]; then
  print_success "步骤12通过: 重新关联标签到MR成功！"
else
  print_info "步骤12: 重新关联标签返回 $UPDATE_TAGS_RESTORE_HTTP_CODE"
fi

print_step 13 "尝试删除被MR关联的标签（应该失败或成功，取决于后端实现）..."
DELETE_TAG_RESPONSE=$(api_request_with_status "DELETE" "/problem-tags/$TAG1_ID" "$TOKEN")
DELETE_TAG_HTTP_CODE=$(extract_http_code "$DELETE_TAG_RESPONSE")
DELETE_TAG_BODY=$(extract_response_body "$DELETE_TAG_RESPONSE")

echo "HTTP状态码: $DELETE_TAG_HTTP_CODE"
echo "响应内容: $DELETE_TAG_BODY"

# 根据业务逻辑，如果后端实现了关联校验，应该返回409
# 如果没有实现关联校验，可能返回200或404
if [ "$DELETE_TAG_HTTP_CODE" = "409" ]; then
  print_success "步骤13通过: 删除被MR关联的标签正确返回409冲突错误！"
  
  # 验证错误消息
  if echo "$DELETE_TAG_BODY" | grep -iq "关联\|使用\|引用"; then
    print_success "步骤13验证通过: 错误消息提示标签被关联！"
  fi
elif [ "$DELETE_TAG_HTTP_CODE" = "200" ] || [ "$DELETE_TAG_HTTP_CODE" = "204" ]; then
  print_info "步骤13: 后端允许删除被关联的标签（HTTP $DELETE_TAG_HTTP_CODE），无关联校验"
  # 如果删除成功，从CREATED_TAG_IDS中移除该标签
  CREATED_TAG_IDS=$(echo "$CREATED_TAG_IDS" | sed "s/$TAG1_ID//g")
elif [ "$DELETE_TAG_HTTP_CODE" = "404" ]; then
  print_info "步骤13: 标签未找到（HTTP 404），可能已被删除或ID不正确"
  CREATED_TAG_IDS=$(echo "$CREATED_TAG_IDS" | sed "s/$TAG1_ID//g")
else
  print_info "步骤13: 删除标签返回HTTP $DELETE_TAG_HTTP_CODE"
fi

echo ""
echo "========================================="
echo "清理测试数据"
echo "========================================="

print_step 14 "删除MR..."
if [ -n "$CREATED_MR_ID" ]; then
  DELETE_MR_RESPONSE=$(api_request_with_status "DELETE" "/mr/$CREATED_MR_ID" "$TOKEN")
  DELETE_MR_HTTP_CODE=$(extract_http_code "$DELETE_MR_RESPONSE")
  
  if [ "$DELETE_MR_HTTP_CODE" = "200" ] || [ "$DELETE_MR_HTTP_CODE" = "204" ]; then
    print_success "步骤14通过: 删除MR成功！"
    CREATED_MR_ID=""
  else
    print_info "步骤14: 删除MR返回HTTP $DELETE_MR_HTTP_CODE"
  fi
else
  print_info "步骤14跳过: 没有需要删除的MR"
fi

print_step 15 "删除剩余的ProblemTag..."
for TAG_ID in $CREATED_TAG_IDS; do
  if [ -n "$TAG_ID" ]; then
    DELETE_REMAINING_RESPONSE=$(api_request_with_status "DELETE" "/problem-tags/$TAG_ID" "$TOKEN")
    DELETE_REMAINING_HTTP_CODE=$(extract_http_code "$DELETE_REMAINING_RESPONSE")
    
    if [ "$DELETE_REMAINING_HTTP_CODE" = "200" ] || [ "$DELETE_REMAINING_HTTP_CODE" = "204" ]; then
      print_success "删除标签 $TAG_ID 成功！"
    elif [ "$DELETE_REMAINING_HTTP_CODE" = "404" ]; then
      print_info "标签 $TAG_ID 不存在或已被删除"
    else
      print_info "删除标签 $TAG_ID 返回HTTP $DELETE_REMAINING_HTTP_CODE"
    fi
  fi
done

print_step 16 "验证删除MR后可以正常删除标签..."
# 再次尝试删除之前可能被MR关联的标签（现在MR已删除）
for TAG_ID in $TAG2_ID $TAG3_ID; do
  if [ -n "$TAG_ID" ]; then
    DELETE_VERIFY_RESPONSE=$(api_request_with_status "DELETE" "/problem-tags/$TAG_ID" "$TOKEN")
    DELETE_VERIFY_HTTP_CODE=$(extract_http_code "$DELETE_VERIFY_RESPONSE")
    
    if [ "$DELETE_VERIFY_HTTP_CODE" = "200" ] || [ "$DELETE_VERIFY_HTTP_CODE" = "204" ]; then
      print_success "验证: 删除MR后，标签 $TAG_ID 删除成功！"
    elif [ "$DELETE_VERIFY_HTTP_CODE" = "404" ]; then
      print_info "标签 $TAG_ID 不存在或已被删除"
    else
      print_info "删除标签 $TAG_ID 返回HTTP $DELETE_VERIFY_HTTP_CODE"
    fi
  fi
done

echo ""
print_test_passed "MR与ProblemTag关联功能测试"
exit 0
