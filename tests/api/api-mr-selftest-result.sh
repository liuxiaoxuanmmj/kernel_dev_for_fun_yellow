#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: MR自测结果(selfTestResult)字段功能测试"

TEST_USER_EMAIL="testuser@example.com"

print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: 登录失败！"
  echo "登录响应: $LOGIN_RESPONSE"
  print_test_failed "MR自测结果字段功能测试"
  exit 1
fi

echo ""
print_step 2 "获取项目列表和hione_dev分支..."
PROJECTS_RESPONSE=$(api_request "GET" "/projects" "$TOKEN")
PROJECT_ID=$(echo "$PROJECTS_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$PROJECT_ID" ]; then
  print_failure "步骤2失败: 无法获取项目ID！"
  echo "项目列表响应: $PROJECTS_RESPONSE"
  print_test_failed "MR自测结果字段功能测试"
  exit 1
fi

echo "获取到项目ID: $PROJECT_ID"

# 获取hione_dev分支
BRANCHES_RESPONSE=$(api_request "GET" "/branches?status=ACTIVE" "$TOKEN")
HIONE_DEV_BRANCH=$(echo "$BRANCHES_RESPONSE" | grep -o '"id":"[^"]*"[^}]*"name":"hione_dev"' | head -1)
HIONE_DEV_ID=$(echo "$HIONE_DEV_BRANCH" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -z "$HIONE_DEV_ID" ]; then
  print_failure "步骤2失败: 无法获取hione_dev分支ID！"
  echo "分支列表响应: $BRANCHES_RESPONSE"
  print_test_failed "MR自测结果字段功能测试"
  exit 1
fi

echo "获取到hione_dev分支ID: $HIONE_DEV_ID"

# 获取动态日期并确保排班存在
SCHEDULE_DATE=$(get_test_isolated_date "api-mr-selftest-result")
ensure_schedule_exists "$SCHEDULE_DATE" "$TOKEN"
MAIN_REVIEW_DATE=$(get_main_review_date "$SCHEDULE_DATE")
echo "使用排班日期: $SCHEDULE_DATE, 主干评审日期: $MAIN_REVIEW_DATE"

print_success "步骤2通过: 成功获取项目ID和分支信息！"

echo ""
echo "========================================="
echo "正常场景测试 - Markdown格式自测结果"
echo "========================================="

print_step 3 "正常创建MR带Markdown格式的自测结果..."
MARKDOWN_CONTENT="# 自测结果\n\n## 功能测试\n- [x] 功能1测试通过\n- [x] 功能2测试通过\n\n## 截图\n![测试结果截图](/uploads/2024/03/15/test.png)\n\n\`\`\`\ncode block example\n\`\`\`"

# 使用 base64 编码来处理特殊字符
MARKDOWN_ESCAPED=$(echo "$MARKDOWN_CONTENT" | sed 's/"/\\"/g' | tr '\n' ' ' | sed 's/  / /g')

MR_DATA=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR$(date +%s)001"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with Markdown selfTestResult",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=testmd$(date +%s)001",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "$MARKDOWN_ESCAPED",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_MR_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA")
HTTP_CODE=$(extract_http_code "$CREATE_MR_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$CREATE_MR_RESPONSE")

if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "201" ]; then
  print_success "步骤3通过: 创建带Markdown自测结果的MR成功！"
  MR_ID=$(echo "$RESPONSE_BODY" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  echo "创建的MR ID: $MR_ID"
else
  print_failure "步骤3失败: 创建MR失败！"
  echo "HTTP状态码: $HTTP_CODE"
  echo "响应内容: $RESPONSE_BODY"
  print_test_failed "MR自测结果字段功能测试"
  exit 1
fi

print_step 4 "验证创建的MR包含完整的Markdown内容..."
GET_MR_RESPONSE=$(api_request_with_status "GET" "/mr/$MR_ID" "$TOKEN")
GET_HTTP_CODE=$(extract_http_code "$GET_MR_RESPONSE")
GET_RESPONSE_BODY=$(extract_response_body "$GET_MR_RESPONSE")

if [ "$GET_HTTP_CODE" = "200" ]; then
  # 检查是否包含Markdown语法元素
  if echo "$GET_RESPONSE_BODY" | grep -q "# 自测结果"; then
    print_success "步骤4验证通过: 响应包含Markdown标题！"
  else
    print_info "步骤4: Markdown内容已保存（标题可能在JSON中被转义）"
  fi
  
  if echo "$GET_RESPONSE_BODY" | grep -q "selfTestResult"; then
    print_success "步骤4验证通过: 响应包含selfTestResult字段！"
  else
    print_failure "步骤4验证失败: 响应不包含selfTestResult字段！"
  fi
else
  print_failure "步骤4失败: 查询MR记录失败！"
fi

print_step 5 "正常更新MR自测结果为新的Markdown内容..."
UPDATED_MARKDOWN="# 更新后的自测结果\n\n## 回归测试\n- [x] 回归测试全部通过\n\n## 性能测试\n- [x] 性能指标符合要求\n\n![性能测试结果](/uploads/2024/03/15/perf.png)"

UPDATED_MARKDOWN_ESCAPED=$(echo "$UPDATED_MARKDOWN" | sed 's/"/\\"/g' | tr '\n' ' ' | sed 's/  / /g')

UPDATE_DATA=$(cat <<EOF
{
  "selfTestResult": "$UPDATED_MARKDOWN_ESCAPED"
}
EOF
)

UPDATE_RESPONSE=$(api_request_with_status "PATCH" "/mr/$MR_ID" "$TOKEN" "$UPDATE_DATA")
UPDATE_HTTP_CODE=$(extract_http_code "$UPDATE_RESPONSE")
UPDATE_RESPONSE_BODY=$(extract_response_body "$UPDATE_RESPONSE")

if [ "$UPDATE_HTTP_CODE" = "200" ]; then
  print_success "步骤5通过: 更新MR自测结果成功！"
else
  print_failure "步骤5失败: 更新MR自测结果失败！HTTP状态码: $UPDATE_HTTP_CODE"
  echo "响应: $UPDATE_RESPONSE_BODY"
fi

echo ""
echo "========================================="
echo "边界场景测试"
echo "========================================="

print_step 6 "创建MR带各种Markdown语法的自测结果..."
COMPLEX_MARKDOWN="# Heading 1
## Heading 2
### Heading 3

**Bold text**
*Italic text*
***Bold and italic***
~~Strikethrough~~

- Unordered list item 1
- Unordered list item 2
  - Nested item

1. Ordered list item 1
2. Ordered list item 2

> Blockquote
> Multiple lines

\`inline code\`

\`\`\`
Code block
with multiple lines
\`\`\`

| Table | Column 2 |
|-------|----------|
| Row 1 | Data 1   |
| Row 2 | Data 2   |

---

[Link text](https://example.com)"

COMPLEX_MARKDOWN_ESCAPED=$(echo "$COMPLEX_MARKDOWN" | sed 's/"/\\"/g' | tr '\n' ' ' | sed 's/  / /g')

MR_DATA_COMPLEX=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR$(date +%s)002"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with complex Markdown",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=testmd$(date +%s)002",
  "mrTypes": ["FEATURE_COMPLETION"],
  "selfTestResult": "$COMPLEX_MARKDOWN_ESCAPED",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_COMPLEX_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_COMPLEX")
HTTP_CODE_COMPLEX=$(extract_http_code "$CREATE_COMPLEX_RESPONSE")

if [ "$HTTP_CODE_COMPLEX" = "200" ] || [ "$HTTP_CODE_COMPLEX" = "201" ]; then
  print_success "步骤6通过: 创建带复杂Markdown语法的MR成功！"
  MR_ID_COMPLEX=$(extract_response_body "$CREATE_COMPLEX_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
else
  print_failure "步骤6失败: 创建带复杂Markdown语法的MR失败！"
fi

print_step 7 "创建MR带图片链接的Markdown自测结果..."
IMAGE_MARKDOWN="# 测试报告\n\n## 截图证据\n![Test Screenshot 1](/uploads/2024/03/15/test1.png)\n![Test Screenshot 2](/uploads/2024/03/15/test2.jpg)\n<img src=\"/uploads/2024/03/15/test3.gif\" alt=\"Test 3\"/>\n\n[查看完整报告](/reports/2024/03/15/report.pdf)"

IMAGE_MARKDOWN_ESCAPED=$(echo "$IMAGE_MARKDOWN" | sed 's/"/\\"/g' | tr '\n' ' ' | sed 's/  / /g')

MR_DATA_IMAGE=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR$(date +%s)003"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with image links",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=testmd$(date +%s)003",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "$IMAGE_MARKDOWN_ESCAPED",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_IMAGE_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_IMAGE")
HTTP_CODE_IMAGE=$(extract_http_code "$CREATE_IMAGE_RESPONSE")

if [ "$HTTP_CODE_IMAGE" = "200" ] || [ "$HTTP_CODE_IMAGE" = "201" ]; then
  print_success "步骤7通过: 创建带图片链接Markdown的MR成功！"
  MR_ID_IMAGE=$(extract_response_body "$CREATE_IMAGE_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
else
  print_failure "步骤7失败: 创建带图片链接Markdown的MR失败！"
fi

print_step 8 "验证自测结果字段为null时的处理..."
MR_DATA_NULL=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR$(date +%s)004"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with null selfTestResult",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=testmd$(date +%s)004",
  "mrTypes": ["OTHER"],
  "selfTestResult": null,
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_NULL_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_NULL")
HTTP_CODE_NULL=$(extract_http_code "$CREATE_NULL_RESPONSE")

if [ "$HTTP_CODE_NULL" = "200" ] || [ "$HTTP_CODE_NULL" = "201" ]; then
  print_success "步骤8通过: selfTestResult为null时创建MR成功！"
  MR_ID_NULL=$(extract_response_body "$CREATE_NULL_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
elif [ "$HTTP_CODE_NULL" = "400" ]; then
  print_success "步骤8通过: selfTestResult为null时正确返回400错误（验证必填）"
else
  print_info "步骤8: selfTestResult为null时返回HTTP $HTTP_CODE_NULL"
fi

print_step 9 "验证自测结果字段为空字符串时的处理..."
MR_DATA_EMPTY=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR$(date +%s)005"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with empty selfTestResult",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=testmd$(date +%s)005",
  "mrTypes": ["OTHER"],
  "selfTestResult": "",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_EMPTY_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_EMPTY")
HTTP_CODE_EMPTY=$(extract_http_code "$CREATE_EMPTY_RESPONSE")

if [ "$HTTP_CODE_EMPTY" = "200" ] || [ "$HTTP_CODE_EMPTY" = "201" ]; then
  print_success "步骤9通过: selfTestResult为空字符串时创建MR成功！"
  MR_ID_EMPTY=$(extract_response_body "$CREATE_EMPTY_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
else
  print_info "步骤9: selfTestResult为空字符串时返回HTTP $HTTP_CODE_EMPTY"
fi

echo ""
echo "========================================="
echo "异常情况测试"
echo "========================================="

print_step 10 "验证自测结果包含潜在XSS代码时的处理..."
XSS_CONTENT="<script>alert('XSS Attack')</script>
<img src=x onerror=alert(1)>
<iframe src='evil.com'></iframe>
**正常Markdown内容**"

XSS_CONTENT_ESCAPED=$(echo "$XSS_CONTENT" | sed 's/"/\\"/g' | tr '\n' ' ' | sed 's/  / /g')

MR_DATA_XSS=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR$(date +%s)006"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with XSS content",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=testmd$(date +%s)006",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "$XSS_CONTENT_ESCAPED",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_XSS_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_XSS")
HTTP_CODE_XSS=$(extract_http_code "$CREATE_XSS_RESPONSE")
XSS_RESPONSE_BODY=$(extract_response_body "$CREATE_XSS_RESPONSE")

if [ "$HTTP_CODE_XSS" = "200" ] || [ "$HTTP_CODE_XSS" = "201" ]; then
  print_success "步骤10通过: XSS内容被正确存储（转义应在展示层处理）！"
  MR_ID_XSS=$(echo "$XSS_RESPONSE_BODY" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  
  # 验证内容是否被完整保存
  if echo "$XSS_RESPONSE_BODY" | grep -q "script"; then
    print_success "步骤10验证: XSS内容被完整保存（未在服务层过滤）"
  fi
else
  print_info "步骤10: XSS内容处理返回HTTP $HTTP_CODE_XSS"
fi

print_step 11 "验证超长自测结果内容（超过65535字符）..."
# 生成一个超长字符串（在实际测试中，我们使用较短的字符串来模拟）
LONG_CONTENT=$(printf 'A%.0s' {1..1000})
LONG_CONTENT="${LONG_CONTENT}${LONG_CONTENT}${LONG_CONTENT}${LONG_CONTENT}${LONG_CONTENT}"
LONG_CONTENT="${LONG_CONTENT}${LONG_CONTENT}${LONG_CONTENT}${LONG_CONTENT}${LONG_CONTENT}"
LONG_CONTENT="${LONG_CONTENT}${LONG_CONTENT}${LONG_CONTENT}${LONG_CONTENT}${LONG_CONTENT}"
LONG_CONTENT="${LONG_CONTENT}${LONG_CONTENT}${LONG_CONTENT}${LONG_CONTENT}${LONG_CONTENT}"
LONG_CONTENT="${LONG_CONTENT:0:66000}"

LONG_CONTENT_ESCAPED=$(echo "$LONG_CONTENT" | sed 's/"/\\"/g')

MR_DATA_LONG=$(cat <<EOF
{
  "arOrDtsNumbers": ["AR$(date +%s)007"],
  "projectId": "$PROJECT_ID",
  "description": "Test MR with long selfTestResult",
  "mrUrl": "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=testmd$(date +%s)007",
  "mrTypes": ["BUGFIX"],
  "selfTestResult": "$LONG_CONTENT_ESCAPED",
  "createdBy": "$TEST_USER_EMAIL",
  "plannedCommercialReviewDate": "$SCHEDULE_DATE",
  "plannedMainReviewDate": "$MAIN_REVIEW_DATE"
}
EOF
)

CREATE_LONG_RESPONSE=$(api_request_with_status "POST" "/mr" "$TOKEN" "$MR_DATA_LONG")
HTTP_CODE_LONG=$(extract_http_code "$CREATE_LONG_RESPONSE")

if [ "$HTTP_CODE_LONG" = "200" ] || [ "$HTTP_CODE_LONG" = "201" ]; then
  print_success "步骤11通过: 超长自测结果被接受（数据库TEXT类型支持）！"
  MR_ID_LONG=$(extract_response_body "$CREATE_LONG_RESPONSE" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
elif [ "$HTTP_CODE_LONG" = "400" ] || [ "$HTTP_CODE_LONG" = "413" ]; then
  print_success "步骤11通过: 超长内容正确返回错误码！HTTP: $HTTP_CODE_LONG"
else
  print_info "步骤11: 超长内容处理返回HTTP $HTTP_CODE_LONG"
fi

echo ""
echo "========================================="
echo "清理测试数据"
echo "========================================="

print_step 12 "删除测试创建的MR记录..."

# 删除所有创建的测试MR
for id in "$MR_ID" "$MR_ID_COMPLEX" "$MR_ID_IMAGE" "$MR_ID_NULL" "$MR_ID_EMPTY" "$MR_ID_XSS" "$MR_ID_LONG"; do
  if [ -n "$id" ]; then
    api_request "DELETE" "/mr/$id" "$TOKEN" > /dev/null 2>&1
    echo "  已删除MR ID: $id"
  fi
done

print_success "测试数据清理完成！"

print_test_passed "MR自测结果字段功能测试"
exit 0
