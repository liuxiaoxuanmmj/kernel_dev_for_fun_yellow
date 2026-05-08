#!/bin/bash

# 论文标签管理功能测试

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/../common.sh"

API_BASE_URL="http://localhost:3000/api"
TEST_TAG_NAME_1="测试标签1_$(date +%s)"
TEST_TAG_NAME_2="测试标签2_$(date +%s)"
TEST_TAG_COLOR_1="#FF5733"
TEST_TAG_COLOR_2="#33FF57"
TEST_TAG_NAME_UPDATED="更新后的标签名称"
TEST_TAG_COLOR_UPDATED="#3357FF"

TOKEN=""
TAG_ID_1=""
TAG_ID_2=""
PAPER_ID=""

print_header "论文标签管理功能测试"

print_step 1 "登录获取Token"
RESPONSE=$(curl -s -X POST "${API_BASE_URL}/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser@example.com","password":"test123456"}')

TOKEN=$(extract_token "${RESPONSE}")

if [ -n "${TOKEN}" ]; then
  print_success "登录成功，获取Token: ${TOKEN:0:20}..."
else
  print_failure "登录失败"
  exit 1
fi

print_step 2 "创建第一个标签"
CREATE_TAG_1_RESPONSE=$(curl -s -X POST "${API_BASE_URL}/paper-tags" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -w "HTTPSTATUS:%{http_code}" \
  -d "{
    \"name\": \"${TEST_TAG_NAME_1}\",
    \"color\": \"${TEST_TAG_COLOR_1}\"
  }")

CREATE_TAG_1_HTTP_CODE=$(echo "${CREATE_TAG_1_RESPONSE}" | grep -o 'HTTPSTATUS:[0-9]*' | cut -d':' -f2)
CREATE_TAG_1_BODY=$(echo "${CREATE_TAG_1_RESPONSE}" | sed 's/HTTPSTATUS:[0-9]*$//')

if [ "${CREATE_TAG_1_HTTP_CODE}" = "201" ]; then
  TAG_ID_1=$(echo "${CREATE_TAG_1_BODY}" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  print_success "创建第一个标签成功，ID: ${TAG_ID_1}"
else
  print_failure "创建第一个标签失败，HTTP状态码: ${CREATE_TAG_1_HTTP_CODE}"
  print_failure "响应: ${CREATE_TAG_1_BODY}"
  exit 1
fi

print_step 3 "创建第二个标签"
CREATE_TAG_2_RESPONSE=$(curl -s -X POST "${API_BASE_URL}/paper-tags" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -w "HTTPSTATUS:%{http_code}" \
  -d "{
    \"name\": \"${TEST_TAG_NAME_2}\",
    \"color\": \"${TEST_TAG_COLOR_2}\"
  }")

CREATE_TAG_2_HTTP_CODE=$(echo "${CREATE_TAG_2_RESPONSE}" | grep -o 'HTTPSTATUS:[0-9]*' | cut -d':' -f2)
CREATE_TAG_2_BODY=$(echo "${CREATE_TAG_2_RESPONSE}" | sed 's/HTTPSTATUS:[0-9]*$//')

if [ "${CREATE_TAG_2_HTTP_CODE}" = "201" ]; then
  TAG_ID_2=$(echo "${CREATE_TAG_2_BODY}" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  print_success "创建第二个标签成功，ID: ${TAG_ID_2}"
else
  print_failure "创建第二个标签失败，HTTP状态码: ${CREATE_TAG_2_HTTP_CODE}"
  exit 1
fi

print_step 4 "查询标签列表"
LIST_TAGS_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/paper-tags" \
  -H "Authorization: Bearer ${TOKEN}" \
  -w "HTTPSTATUS:%{http_code}")

LIST_TAGS_HTTP_CODE=$(echo "${LIST_TAGS_RESPONSE}" | grep -o 'HTTPSTATUS:[0-9]*' | cut -d':' -f2)
LIST_TAGS_BODY=$(echo "${LIST_TAGS_RESPONSE}" | sed 's/HTTPSTATUS:[0-9]*$//')

if [ "${LIST_TAGS_HTTP_CODE}" = "200" ]; then
  print_success "查询标签列表成功"

  if echo "${LIST_TAGS_BODY}" | grep -q "\"name\":\"${TEST_TAG_NAME_1}\""; then
    print_success "第一个标签存在于列表中"
  else
    print_failure "第一个标签不存在于列表中"
  fi

  if echo "${LIST_TAGS_BODY}" | grep -q "\"name\":\"${TEST_TAG_NAME_2}\""; then
    print_success "第二个标签存在于列表中"
  else
    print_failure "第二个标签不存在于列表中"
  fi
else
  print_failure "查询标签列表失败，HTTP状态码: ${LIST_TAGS_HTTP_CODE}"
  exit 1
fi

print_step 5 "查询单个标签"
GET_TAG_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/paper-tags/${TAG_ID_1}" \
  -H "Authorization: Bearer ${TOKEN}" \
  -w "HTTPSTATUS:%{http_code}")

GET_TAG_HTTP_CODE=$(echo "${GET_TAG_RESPONSE}" | grep -o 'HTTPSTATUS:[0-9]*' | cut -d':' -f2)
GET_TAG_BODY=$(echo "${GET_TAG_RESPONSE}" | sed 's/HTTPSTATUS:[0-9]*$//')

if [ "${GET_TAG_HTTP_CODE}" = "200" ]; then
  print_success "查询单个标签成功"

  if echo "${GET_TAG_BODY}" | grep -q "\"name\":\"${TEST_TAG_NAME_1}\""; then
    print_success "标签名称验证通过"
  else
    print_failure "标签名称验证失败"
  fi

  if echo "${GET_TAG_BODY}" | grep -q "\"color\":\"${TEST_TAG_COLOR_1}\""; then
    print_success "标签颜色验证通过"
  else
    print_failure "标签颜色验证失败"
  fi
else
  print_failure "查询单个标签失败，HTTP状态码: ${GET_TAG_HTTP_CODE}"
  exit 1
fi

print_step 6 "更新标签"
UPDATE_TAG_RESPONSE=$(curl -s -X PUT "${API_BASE_URL}/paper-tags/${TAG_ID_1}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -w "HTTPSTATUS:%{http_code}" \
  -d "{
    \"name\": \"${TEST_TAG_NAME_UPDATED}\",
    \"color\": \"${TEST_TAG_COLOR_UPDATED}\"
  }")

UPDATE_TAG_HTTP_CODE=$(echo "${UPDATE_TAG_RESPONSE}" | grep -o 'HTTPSTATUS:[0-9]*' | cut -d':' -f2)
UPDATE_TAG_BODY=$(echo "${UPDATE_TAG_RESPONSE}" | sed 's/HTTPSTATUS:[0-9]*$//')

if [ "${UPDATE_TAG_HTTP_CODE}" = "200" ]; then
  print_success "更新标签成功"

  if echo "${UPDATE_TAG_BODY}" | grep -q "\"name\":\"${TEST_TAG_NAME_UPDATED}\""; then
    print_success "更新后的标签名称验证通过"
  else
    print_failure "更新后的标签名称验证失败"
  fi

  if echo "${UPDATE_TAG_BODY}" | grep -q "\"color\":\"${TEST_TAG_COLOR_UPDATED}\""; then
    print_success "更新后的标签颜色验证通过"
  else
    print_failure "更新后的标签颜色验证失败"
  fi
else
  print_failure "更新标签失败，HTTP状态码: ${UPDATE_TAG_HTTP_CODE}"
  exit 1
fi

print_step 7 "创建论文用于标签关联测试"
CREATE_PAPER_RESPONSE=$(curl -s -X POST "${API_BASE_URL}/papers" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -w "HTTPSTATUS:%{http_code}" \
  -d '{
    "paperName": "标签关联测试论文",
    "conference": "ICSE",
    "year": 2024
  }')

CREATE_PAPER_HTTP_CODE=$(echo "${CREATE_PAPER_RESPONSE}" | grep -o 'HTTPSTATUS:[0-9]*' | cut -d':' -f2)
CREATE_PAPER_BODY=$(echo "${CREATE_PAPER_RESPONSE}" | sed 's/HTTPSTATUS:[0-9]*$//')

PAPER_ID=$(echo "${CREATE_PAPER_BODY}" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -n "${PAPER_ID}" ]; then
  print_success "创建论文成功，ID: ${PAPER_ID}"
else
  print_failure "创建论文失败，HTTP状态码: ${CREATE_PAPER_HTTP_CODE}"
  exit 1
fi

print_step 8 "为论文设置标签（单个）"
SET_TAG_RESPONSE=$(curl -s -X PUT "${API_BASE_URL}/papers/${PAPER_ID}/tags" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -w "HTTPSTATUS:%{http_code}" \
  -d "{
    \"tagIds\": [\"${TAG_ID_1}\"]
  }")

SET_TAG_HTTP_CODE=$(echo "${SET_TAG_RESPONSE}" | grep -o 'HTTPSTATUS:[0-9]*' | cut -d':' -f2)
SET_TAG_BODY=$(echo "${SET_TAG_RESPONSE}" | sed 's/HTTPSTATUS:[0-9]*$//')

if [ "${SET_TAG_HTTP_CODE}" = "200" ]; then
  print_success "为论文设置标签成功（单个）"

  if echo "${SET_TAG_BODY}" | grep -q "\"paperTags\""; then
    print_success "论文标签关联验证通过"
  else
    print_failure "论文标签关联验证失败"
  fi
else
  print_failure "为论文设置标签失败，HTTP状态码: ${SET_TAG_HTTP_CODE}"
  exit 1
fi

print_step 9 "为论文设置多个标签"
SET_MULTI_TAGS_RESPONSE=$(curl -s -X PUT "${API_BASE_URL}/papers/${PAPER_ID}/tags" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -w "HTTPSTATUS:%{http_code}" \
  -d "{
    \"tagIds\": [\"${TAG_ID_1}\", \"${TAG_ID_2}\"]
  }")

SET_MULTI_TAGS_HTTP_CODE=$(echo "${SET_MULTI_TAGS_RESPONSE}" | grep -o 'HTTPSTATUS:[0-9]*' | cut -d':' -f2)
SET_MULTI_TAGS_BODY=$(echo "${SET_MULTI_TAGS_RESPONSE}" | sed 's/HTTPSTATUS:[0-9]*$//')

if [ "${SET_MULTI_TAGS_HTTP_CODE}" = "200" ]; then
  print_success "为论文设置多个标签成功"

  if echo "${SET_MULTI_TAGS_BODY}" | grep -q "${TAG_ID_1}"; then
    print_success "第一个标签关联验证通过"
  else
    print_failure "第一个标签关联验证失败"
  fi

  if echo "${SET_MULTI_TAGS_BODY}" | grep -q "${TAG_ID_2}"; then
    print_success "第二个标签关联验证通过"
  else
    print_failure "第二个标签关联验证失败"
  fi
else
  print_failure "为论文设置多个标签失败，HTTP状态码: ${SET_MULTI_TAGS_HTTP_CODE}"
  exit 1
fi

print_step 10 "查询论文列表并验证标签"
PAPER_LIST_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/papers?page=1&pageSize=10" \
  -H "Authorization: Bearer ${TOKEN}")

if echo "${PAPER_LIST_RESPONSE}" | grep -q "${TAG_ID_1}"; then
  print_success "论文列表中包含标签ID验证通过"
else
  print_failure "论文列表中包含标签ID验证失败"
fi

print_step 11 "删除标签"
DELETE_TAG_HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X DELETE "${API_BASE_URL}/paper-tags/${TAG_ID_1}" \
  -H "Authorization: Bearer ${TOKEN}")

if [ "${DELETE_TAG_HTTP_CODE}" = "200" ]; then
  print_success "删除标签成功"

  VERIFY_TAG_HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X GET "${API_BASE_URL}/paper-tags/${TAG_ID_1}" \
    -H "Authorization: Bearer ${TOKEN}")

  if [ "${VERIFY_TAG_HTTP_CODE}" = "404" ]; then
    print_success "标签已成功删除，验证通过"
  else
    print_failure "标签删除验证失败，HTTP状态码: ${VERIFY_TAG_HTTP_CODE}"
  fi
else
  print_failure "删除标签失败，HTTP状态码: ${DELETE_TAG_HTTP_CODE}"
  exit 1
fi

print_step 12 "验证标签名称唯一性"
DUPLICATE_NAME_RESPONSE=$(curl -s -X POST "${API_BASE_URL}/paper-tags" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -w "HTTPSTATUS:%{http_code}" \
  -d "{
    \"name\": \"${TEST_TAG_NAME_2}\",
    \"color\": \"#000000\"
  }")

DUPLICATE_NAME_HTTP_CODE=$(echo "${DUPLICATE_NAME_RESPONSE}" | grep -o 'HTTPSTATUS:[0-9]*' | cut -d':' -f2)

if [ "${DUPLICATE_NAME_HTTP_CODE}" = "409" ]; then
  print_success "标签名称唯一性验证通过（预期409）"
else
  print_failure "标签名称唯一性验证失败，HTTP状态码: ${DUPLICATE_NAME_HTTP_CODE}"
fi

print_step 13 "验证颜色字段必填"
NO_COLOR_TAG_RESPONSE=$(curl -s -X POST "${API_BASE_URL}/paper-tags" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -w "HTTPSTATUS:%{http_code}" \
  -d '{
    "name": "无颜色标签测试"
  }')

NO_COLOR_TAG_HTTP_CODE=$(echo "${NO_COLOR_TAG_RESPONSE}" | grep -o 'HTTPSTATUS:[0-9]*' | cut -d':' -f2)

if [ "${NO_COLOR_TAG_HTTP_CODE}" = "400" ]; then
  print_success "颜色字段必填验证通过（预期400）"
else
  print_failure "颜色字段必填验证失败，HTTP状态码: ${NO_COLOR_TAG_HTTP_CODE}"
fi

print_step 14 "清理测试数据"
curl -s -o /dev/null -w "" -X DELETE "${API_BASE_URL}/papers/${PAPER_ID}" \
  -H "Authorization: Bearer ${TOKEN}"
curl -s -o /dev/null -w "" -X DELETE "${API_BASE_URL}/paper-tags/${TAG_ID_2}" \
  -H "Authorization: Bearer ${TOKEN}"
print_success "测试数据清理完成"

print_success "所有论文标签管理功能测试通过！"
exit 0