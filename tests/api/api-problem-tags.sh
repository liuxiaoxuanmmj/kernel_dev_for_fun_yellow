#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: API问题标签接口测试"
print_test_info

# 步骤1: 登录获取Token
print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
  echo "获取到的Token: ${TOKEN:0:20}..."
else
  print_failure "步骤1失败: 登录失败！"
  echo "登录响应: $LOGIN_RESPONSE"
  print_test_failed "API问题标签接口测试"
  exit 1
fi

echo ""

# 生成唯一后缀，避免与seed数据和之前测试的数据冲突
UNIQUE_TAG_SUFFIX="_TEST_$(date +%s)_$$"

# 步骤2: 创建标签（正常情况）
print_step 2 "创建标签（正常情况）..."
CREATE_RESPONSE=$(api_request_with_status "POST" "/problem-tags" "$TOKEN" "{\"name\":\"性能问题${UNIQUE_TAG_SUFFIX}\",\"description\":\"性能相关问题\"}")
CREATE_HTTP_CODE=$(extract_http_code "$CREATE_RESPONSE")
CREATE_BODY=$(extract_response_body "$CREATE_RESPONSE")

echo "HTTP状态码: $CREATE_HTTP_CODE"
echo "响应内容: $CREATE_BODY"

if [ "$CREATE_HTTP_CODE" = "201" ] || [ "$CREATE_HTTP_CODE" = "200" ]; then
  print_success "步骤2通过: 创建标签成功！"
  CREATED_TAG_ID=$(echo "$CREATE_BODY" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  echo "创建的标签ID: $CREATED_TAG_ID"
else
  print_failure "步骤2失败: 创建标签失败！"
  print_test_failed "API问题标签接口测试"
  exit 1
fi

echo ""

# 步骤3: 创建重复名称标签（应失败）
print_step 3 "创建重复名称标签（应失败409）..."
DUPLICATE_RESPONSE=$(api_request_with_status "POST" "/problem-tags" "$TOKEN" "{\"name\":\"性能问题${UNIQUE_TAG_SUFFIX}\",\"description\":\"重复名称\"}")
DUPLICATE_HTTP_CODE=$(extract_http_code "$DUPLICATE_RESPONSE")
DUPLICATE_BODY=$(extract_response_body "$DUPLICATE_RESPONSE")

echo "HTTP状态码: $DUPLICATE_HTTP_CODE"
echo "响应内容: $DUPLICATE_BODY"

if [ "$DUPLICATE_HTTP_CODE" = "409" ]; then
  print_success "步骤3通过: 重复名称正确返回409！"
else
  print_failure "步骤3失败: 期望409，实际返回$DUPLICATE_HTTP_CODE"
  print_test_failed "API问题标签接口测试"
  exit 1
fi

echo ""

# 步骤4: 创建空名称标签（应失败-边界测试）
print_step 4 "创建空名称标签（应失败400-边界测试）..."
EMPTY_RESPONSE=$(api_request_with_status "POST" "/problem-tags" "$TOKEN" '{"name":""}')
EMPTY_HTTP_CODE=$(extract_http_code "$EMPTY_RESPONSE")
EMPTY_BODY=$(extract_response_body "$EMPTY_RESPONSE")

echo "HTTP状态码: $EMPTY_HTTP_CODE"
echo "响应内容: $EMPTY_BODY"

if [ "$EMPTY_HTTP_CODE" = "400" ]; then
  print_success "步骤4通过: 空名称正确返回400！"
else
  print_failure "步骤4失败: 期望400，实际返回$EMPTY_HTTP_CODE"
  print_test_failed "API问题标签接口测试"
  exit 1
fi

echo ""

# 步骤5: 查询列表（验证创建成功）
print_step 5 "查询标签列表..."
LIST_RESPONSE=$(api_request_with_status "GET" "/problem-tags?page=1&pageSize=10" "$TOKEN")
LIST_HTTP_CODE=$(extract_http_code "$LIST_RESPONSE")
LIST_BODY=$(extract_response_body "$LIST_RESPONSE")

echo "HTTP状态码: $LIST_HTTP_CODE"
echo "响应内容: $LIST_BODY"

if [ "$LIST_HTTP_CODE" = "200" ]; then
  print_success "步骤5通过: 查询列表成功！"
  # 验证返回的数据包含我们创建的标签
  if echo "$LIST_BODY" | grep -q "性能问题"; then
    print_success "列表中包含新创建的标签"
  else
    print_failure "列表中未找到新创建的标签"
    print_test_failed "API问题标签接口测试"
    exit 1
  fi
else
  print_failure "步骤5失败: 查询列表失败！"
  print_test_failed "API问题标签接口测试"
  exit 1
fi

echo ""

# 步骤6: 搜索标签
test_search() {
  print_step 6 "搜索标签功能（使用URL编码的keyword）..."
  # 使用URL编码的keyword进行搜索
  SEARCH_RESPONSE=$(api_request_with_status "GET" "/problem-tags?keyword=%E6%80%A7%E8%83%BD&page=1&pageSize=10" "$TOKEN")
  SEARCH_HTTP_CODE=$(extract_http_code "$SEARCH_RESPONSE")
  SEARCH_BODY=$(extract_response_body "$SEARCH_RESPONSE")

  echo "HTTP状态码: $SEARCH_HTTP_CODE"
  echo "响应内容: $SEARCH_BODY"

  if [ "$SEARCH_HTTP_CODE" = "200" ]; then
    print_success "步骤6通过: 搜索功能正常！"
  else
    print_failure "步骤6失败: 搜索功能异常！"
    print_test_failed "API问题标签接口测试"
    exit 1
  fi
}

if [ -n "$CREATED_TAG_ID" ]; then
  test_search
else
  echo "跳过搜索测试（未获取到标签ID）"
fi

echo ""

# 步骤7: 查询单个标签
test_get_one() {
  print_step 7 "查询单个标签..."
  GET_RESPONSE=$(api_request_with_status "GET" "/problem-tags/$CREATED_TAG_ID" "$TOKEN")
  GET_HTTP_CODE=$(extract_http_code "$GET_RESPONSE")
  GET_BODY=$(extract_response_body "$GET_RESPONSE")

  echo "HTTP状态码: $GET_HTTP_CODE"
  echo "响应内容: $GET_BODY"

  if [ "$GET_HTTP_CODE" = "200" ]; then
    print_success "步骤7通过: 查询单个标签成功！"
  else
    print_failure "步骤7失败: 查询单个标签失败！"
    print_test_failed "API问题标签接口测试"
    exit 1
  fi
}

if [ -n "$CREATED_TAG_ID" ]; then
  test_get_one
else
  echo "跳过查询单个标签测试（未获取到标签ID）"
fi

echo ""

# 步骤8: 更新标签
test_update() {
  print_step 8 "更新标签..."
  UPDATE_RESPONSE=$(api_request_with_status "PUT" "/problem-tags/$CREATED_TAG_ID" "$TOKEN" "{\"name\":\"性能优化${UNIQUE_TAG_SUFFIX}\",\"description\":\"优化后的描述\"}")
  UPDATE_HTTP_CODE=$(extract_http_code "$UPDATE_RESPONSE")
  UPDATE_BODY=$(extract_response_body "$UPDATE_RESPONSE")

  echo "HTTP状态码: $UPDATE_HTTP_CODE"
  echo "响应内容: $UPDATE_BODY"

  if [ "$UPDATE_HTTP_CODE" = "200" ]; then
    print_success "步骤8通过: 更新标签成功！"
    # 验证更新后的值
    if echo "$UPDATE_BODY" | grep -q "性能优化"; then
      print_success "更新后的名称正确"
    else
      print_failure "更新后的名称不正确"
      print_test_failed "API问题标签接口测试"
      exit 1
    fi
  else
    print_failure "步骤8失败: 更新标签失败！"
    print_test_failed "API问题标签接口测试"
    exit 1
  fi
}

if [ -n "$CREATED_TAG_ID" ]; then
  test_update
else
  echo "跳过更新测试（未获取到标签ID）"
fi

echo ""

# 步骤9: 更新不存在的标签（应失败404-异常测试）
print_step 9 "更新不存在的标签（应失败404-异常测试）..."
UPDATE_404_RESPONSE=$(api_request_with_status "PUT" "/problem-tags/99999999" "$TOKEN" '{"name":"不存在","description":"测试"}')
UPDATE_404_HTTP_CODE=$(extract_http_code "$UPDATE_404_RESPONSE")
UPDATE_404_BODY=$(extract_response_body "$UPDATE_404_RESPONSE")

echo "HTTP状态码: $UPDATE_404_HTTP_CODE"
echo "响应内容: $UPDATE_404_BODY"

if [ "$UPDATE_404_HTTP_CODE" = "404" ]; then
  print_success "步骤9通过: 更新不存在标签正确返回404！"
else
  print_failure "步骤9失败: 期望404，实际返回$UPDATE_404_HTTP_CODE"
  print_test_failed "API问题标签接口测试"
  exit 1
fi

echo ""

# 步骤10: 删除标签
test_delete() {
  print_step 10 "删除标签..."
  DELETE_RESPONSE=$(api_request_with_status "DELETE" "/problem-tags/$CREATED_TAG_ID" "$TOKEN")
  DELETE_HTTP_CODE=$(extract_http_code "$DELETE_RESPONSE")
  DELETE_BODY=$(extract_response_body "$DELETE_RESPONSE")

  echo "HTTP状态码: $DELETE_HTTP_CODE"
  echo "响应内容: $DELETE_BODY"

  if [ "$DELETE_HTTP_CODE" = "200" ]; then
    print_success "步骤10通过: 删除标签成功！"
  else
    print_failure "步骤10失败: 删除标签失败！"
    print_test_failed "API问题标签接口测试"
    exit 1
  fi
}

if [ -n "$CREATED_TAG_ID" ]; then
  test_delete
else
  echo "跳过删除测试（未获取到标签ID）"
fi

echo ""

# 步骤11: 删除不存在的标签（应失败404-异常测试）
print_step 11 "删除不存在的标签（应失败404-异常测试）..."
DELETE_404_RESPONSE=$(api_request_with_status "DELETE" "/problem-tags/99999999" "$TOKEN")
DELETE_404_HTTP_CODE=$(extract_http_code "$DELETE_404_RESPONSE")
DELETE_404_BODY=$(extract_response_body "$DELETE_404_RESPONSE")

echo "HTTP状态码: $DELETE_404_HTTP_CODE"
echo "响应内容: $DELETE_404_BODY"

if [ "$DELETE_404_HTTP_CODE" = "404" ]; then
  print_success "步骤11通过: 删除不存在标签正确返回404！"
else
  print_failure "步骤11失败: 期望404，实际返回$DELETE_404_HTTP_CODE"
  print_test_failed "API问题标签接口测试"
  exit 1
fi

echo ""
print_test_passed "API问题标签接口测试"
exit 0
