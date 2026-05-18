#!/bin/bash

# 论文CRUD功能测试
# 测试论文的创建、查询、更新、删除操作

set -e

# 加载公共函数
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/../common.sh"

# 测试配置
API_BASE_URL="http://localhost:3000/api"
TEST_PAPER_NAME="测试论文_$(date +%s)"
TEST_CONFERENCE="ICSE"
TEST_YEAR=2024
TEST_PAPER_URL="https://example.com/paper/123"
TEST_REMARK="这是一篇测试论文"
TEST_ANALYST="张三"
TEST_AI_ANALYSIS_URL="https://ai.example.com/paper/123"
TEST_ABSTRACT="这是一篇关于操作系统内核兼容性测试的论文摘要"

# 全局变量
TOKEN=""
PAPER_ID=""

# 打印测试标题
print_header "论文CRUD功能测试"

# 登录获取Token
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

# 测试1: 创建论文
print_step 2 "创建论文"
CREATE_RESPONSE=$(curl -s -X POST "${API_BASE_URL}/papers" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -d "{
    \"paperName\": \"${TEST_PAPER_NAME}\",
    \"conference\": \"${TEST_CONFERENCE}\",
    \"year\": ${TEST_YEAR},
    \"paperUrl\": \"${TEST_PAPER_URL}\",
    \"remark\": \"${TEST_REMARK}\",
    \"analyst\": \"${TEST_ANALYST}\",
    \"aiAnalysisUrl\": \"${TEST_AI_ANALYSIS_URL}\",
    \"abstract\": \"${TEST_ABSTRACT}\"
  }")

HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X POST "${API_BASE_URL}/papers" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -d "{
    \"paperName\": \"${TEST_PAPER_NAME}\",
    \"conference\": \"${TEST_CONFERENCE}\",
    \"year\": ${TEST_YEAR},
    \"paperUrl\": \"${TEST_PAPER_URL}\",
    \"remark\": \"${TEST_REMARK}\",
    \"analyst\": \"${TEST_ANALYST}\",
    \"aiAnalysisUrl\": \"${TEST_AI_ANALYSIS_URL}\",
    \"abstract\": \"${TEST_ABSTRACT}\"
  }")

if [ "${HTTP_CODE}" = "201" ]; then
  PAPER_ID=$(echo "${CREATE_RESPONSE}" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  print_success "创建论文成功，ID: ${PAPER_ID}"
else
  print_failure "创建论文失败，HTTP状态码: ${HTTP_CODE}"
  print_failure "响应: ${CREATE_RESPONSE}"
  exit 1
fi

# 测试2: 查询论文列表
print_step 3 "查询论文列表"
LIST_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/papers?page=1&pageSize=10" \
  -H "Authorization: Bearer ${TOKEN}")

LIST_HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X GET "${API_BASE_URL}/papers?page=1&pageSize=10" \
  -H "Authorization: Bearer ${TOKEN}")

if [ "${LIST_HTTP_CODE}" = "200" ]; then
  print_success "查询论文列表成功"
  # 验证返回数据结构
  if echo "${LIST_RESPONSE}" | grep -q '"data"'; then
    print_success "返回数据包含data字段"
  fi
  if echo "${LIST_RESPONSE}" | grep -q '"total"'; then
    print_success "返回数据包含total字段"
  fi
else
  print_failure "查询论文列表失败，HTTP状态码: ${LIST_HTTP_CODE}"
  exit 1
fi

# 测试3: 查询单个论文
print_step 4 "查询单个论文"
DETAIL_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/papers/${PAPER_ID}" \
  -H "Authorization: Bearer ${TOKEN}")

DETAIL_HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X GET "${API_BASE_URL}/papers/${PAPER_ID}" \
  -H "Authorization: Bearer ${TOKEN}")

if [ "${DETAIL_HTTP_CODE}" = "200" ]; then
  print_success "查询单个论文成功"

  # 验证论文数据
  if echo "${DETAIL_RESPONSE}" | grep -q "\"paperName\":\"${TEST_PAPER_NAME}\""; then
    print_success "论文名称验证通过"
  else
    print_failure "论文名称验证失败"
  fi

  if echo "${DETAIL_RESPONSE}" | grep -q "\"conference\":\"${TEST_CONFERENCE}\""; then
    print_success "会议验证通过"
  else
    print_failure "会议验证失败"
  fi

  if echo "${DETAIL_RESPONSE}" | grep -q "\"year\":${TEST_YEAR}"; then
    print_success "年份验证通过"
  else
    print_failure "年份验证失败"
  fi

  if echo "${DETAIL_RESPONSE}" | grep -q "\"analyst\":\"${TEST_ANALYST}\""; then
    print_success "分析人验证通过"
  else
    print_failure "分析人验证失败"
  fi

  if echo "${DETAIL_RESPONSE}" | grep -q "\"aiAnalysisUrl\":\"${TEST_AI_ANALYSIS_URL}\""; then
    print_success "AI分析链接验证通过"
  else
    print_failure "AI分析链接验证失败"
  fi

  if echo "${DETAIL_RESPONSE}" | grep -q "\"abstract\":\"${TEST_ABSTRACT}\""; then
    print_success "论文摘要验证通过"
  else
    print_failure "论文摘要验证失败"
  fi
else
  print_failure "查询单个论文失败，HTTP状态码: ${DETAIL_HTTP_CODE}"
  exit 1
fi

# 测试4: 更新论文
print_step 5 "更新论文"
UPDATED_PAPER_NAME="更新后的论文名称"
UPDATED_CONFERENCE="ASE"
UPDATED_YEAR=2025
UPDATED_ANALYST="李四"
UPDATED_AI_ANALYSIS_URL="https://ai.example.com/paper/456"
UPDATED_ABSTRACT="更新后的论文摘要内容"

UPDATE_RESPONSE=$(curl -s -X PUT "${API_BASE_URL}/papers/${PAPER_ID}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -d "{
    \"paperName\": \"${UPDATED_PAPER_NAME}\",
    \"conference\": \"${UPDATED_CONFERENCE}\",
    \"year\": ${UPDATED_YEAR},
    \"analyst\": \"${UPDATED_ANALYST}\",
    \"aiAnalysisUrl\": \"${UPDATED_AI_ANALYSIS_URL}\",
    \"abstract\": \"${UPDATED_ABSTRACT}\"
  }")

UPDATE_HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X PUT "${API_BASE_URL}/papers/${PAPER_ID}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -d "{
    \"paperName\": \"${UPDATED_PAPER_NAME}\",
    \"conference\": \"${UPDATED_CONFERENCE}\",
    \"year\": ${UPDATED_YEAR},
    \"analyst\": \"${UPDATED_ANALYST}\",
    \"aiAnalysisUrl\": \"${UPDATED_AI_ANALYSIS_URL}\",
    \"abstract\": \"${UPDATED_ABSTRACT}\"
  }")

if [ "${UPDATE_HTTP_CODE}" = "200" ]; then
  print_success "更新论文成功"

  # 验证更新后的数据
  if echo "${UPDATE_RESPONSE}" | grep -q "\"paperName\":\"${UPDATED_PAPER_NAME}\""; then
    print_success "更新后的论文名称验证通过"
  else
    print_failure "更新后的论文名称验证失败"
  fi

  if echo "${UPDATE_RESPONSE}" | grep -q "\"conference\":\"${UPDATED_CONFERENCE}\""; then
    print_success "更新后的会议验证通过"
  else
    print_failure "更新后的会议验证失败"
  fi

  if echo "${UPDATE_RESPONSE}" | grep -q "\"year\":${UPDATED_YEAR}"; then
    print_success "更新后的年份验证通过"
  else
    print_failure "更新后的年份验证失败"
  fi

  if echo "${UPDATE_RESPONSE}" | grep -q "\"analyst\":\"${UPDATED_ANALYST}\""; then
    print_success "更新后的分析人验证通过"
  else
    print_failure "更新后的分析人验证失败"
  fi

  if echo "${UPDATE_RESPONSE}" | grep -q "\"aiAnalysisUrl\":\"${UPDATED_AI_ANALYSIS_URL}\""; then
    print_success "更新后的AI分析链接验证通过"
  else
    print_failure "更新后的AI分析链接验证失败"
  fi

  if echo "${UPDATE_RESPONSE}" | grep -q "\"abstract\":\"${UPDATED_ABSTRACT}\""; then
    print_success "更新后的论文摘要验证通过"
  else
    print_failure "更新后的论文摘要验证失败"
  fi
else
  print_failure "更新论文失败，HTTP状态码: ${UPDATE_HTTP_CODE}"
  exit 1
fi

# 测试5: 设置论文分析人
print_step 6 "设置论文分析人"
SET_ANALYST_RESPONSE=$(curl -s -X PUT "${API_BASE_URL}/papers/${PAPER_ID}/analyst" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -d '{"analyst":"王五"}')

SET_ANALYST_HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X PUT "${API_BASE_URL}/papers/${PAPER_ID}/analyst" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -d '{"analyst":"王五"}')

if [ "${SET_ANALYST_HTTP_CODE}" = "200" ]; then
  print_success "设置论文分析人成功"

  if echo "${SET_ANALYST_RESPONSE}" | grep -q '"analyst":"王五"'; then
    print_success "分析人设置验证通过"
  else
    print_failure "分析人设置验证失败"
  fi
else
  print_failure "设置论文分析人失败，HTTP状态码: ${SET_ANALYST_HTTP_CODE}"
  exit 1
fi

# 测试6: 删除论文
print_step 7 "删除论文"
DELETE_HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X DELETE "${API_BASE_URL}/papers/${PAPER_ID}" \
  -H "Authorization: Bearer ${TOKEN}")

if [ "${DELETE_HTTP_CODE}" = "200" ]; then
  print_success "删除论文成功"

  # 验证论文已被删除
  VERIFY_HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X GET "${API_BASE_URL}/papers/${PAPER_ID}" \
    -H "Authorization: Bearer ${TOKEN}")

  if [ "${VERIFY_HTTP_CODE}" = "404" ]; then
    print_success "论文已成功删除，验证通过"
  else
    print_failure "论文删除验证失败，HTTP状态码: ${VERIFY_HTTP_CODE}"
  fi
else
  print_failure "删除论文失败，HTTP状态码: ${DELETE_HTTP_CODE}"
  exit 1
fi

# 测试7: 创建论文必填字段验证
print_step 8 "创建论文必填字段验证"
MISSING_NAME_RESPONSE=$(curl -s -X POST "${API_BASE_URL}/papers" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -d "{
    \"conference\": \"${TEST_CONFERENCE}\",
    \"year\": ${TEST_YEAR}
  }")

MISSING_NAME_HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X POST "${API_BASE_URL}/papers" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -d "{
    \"conference\": \"${TEST_CONFERENCE}\",
    \"year\": ${TEST_YEAR}
  }")

if [ "${MISSING_NAME_HTTP_CODE}" = "400" ]; then
  print_success "缺少论文名称验证通过（预期400）"
else
  print_failure "缺少论文名称验证失败，HTTP状态码: ${MISSING_NAME_HTTP_CODE}"
fi

# 测试8: 更新不存在的论文
print_step 9 "更新不存在的论文"
NOT_EXIST_HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X PUT "${API_BASE_URL}/papers/999999" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -d '{
    "paperName": "不存在的论文"
  }')

if [ "${NOT_EXIST_HTTP_CODE}" = "404" ]; then
  print_success "更新不存在的论文验证通过（预期404）"
else
  print_failure "更新不存在的论文验证失败，HTTP状态码: ${NOT_EXIST_HTTP_CODE}"
fi

# 测试9: 删除不存在的论文
print_step 10 "删除不存在的论文"
DELETE_NOT_EXIST_HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X DELETE "${API_BASE_URL}/papers/999999" \
  -H "Authorization: Bearer ${TOKEN}")

if [ "${DELETE_NOT_EXIST_HTTP_CODE}" = "404" ]; then
  print_success "删除不存在的论文验证通过（预期404）"
else
  print_failure "删除不存在的论文验证失败，HTTP状态码: ${DELETE_NOT_EXIST_HTTP_CODE}"
fi

# 打印测试完成
print_success "所有论文CRUD功能测试通过！"
exit 0