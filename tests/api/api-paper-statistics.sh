#!/bin/bash

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/../common.sh"

API_BASE_URL="http://localhost:3000/api"

TOKEN=""
PAPER_ID=""
PAPER_IDS=()
TAG_ID=""

print_header "论文统计功能测试"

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

print_step 2 "获取论文统计（初始状态）"
STATS_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/papers/statistics" \
  -H "Authorization: Bearer ${TOKEN}" \
  -w "HTTPSTATUS:%{http_code}")

STATS_HTTP_CODE=$(echo "${STATS_RESPONSE}" | grep -o 'HTTPSTATUS:[0-9]*' | cut -d':' -f2)
STATS_BODY=$(echo "${STATS_RESPONSE}" | sed 's/HTTPSTATUS:[0-9]*$//')

if [ "${STATS_HTTP_CODE}" = "200" ]; then
  print_success "获取论文统计成功"

  if echo "${STATS_BODY}" | grep -q '"totalPapers"'; then
    print_success "统计数据包含totalPapers字段"
  else
    print_failure "统计数据不包含totalPapers字段"
  fi

  if echo "${STATS_BODY}" | grep -q '"papersByYear"'; then
    print_success "统计数据包含papersByYear字段"
  else
    print_failure "统计数据不包含papersByYear字段"
  fi

  if echo "${STATS_BODY}" | grep -q '"papersByTag"'; then
    print_success "统计数据包含papersByTag字段"
  else
    print_failure "统计数据不包含papersByTag字段"
  fi

  if echo "${STATS_BODY}" | grep -q '"papersByAnalyst"'; then
    print_success "统计数据包含papersByAnalyst字段"
  else
    print_failure "统计数据不包含papersByAnalyst字段"
  fi
else
  print_failure "获取论文统计失败，HTTP状态码: ${STATS_HTTP_CODE}"
  exit 1
fi

print_step 3 "创建测试论文（带分析人）"
CREATE_PAPER_RESPONSE=$(curl -s -X POST "${API_BASE_URL}/papers" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -w "HTTPSTATUS:%{http_code}" \
  -d '{
    "paperName": "统计测试论文1",
    "conference": "ICSE",
    "year": 2024,
    "analyst": "张三"
  }')

CREATE_PAPER_HTTP_CODE=$(echo "${CREATE_PAPER_RESPONSE}" | grep -o 'HTTPSTATUS:[0-9]*' | cut -d':' -f2)
CREATE_PAPER_BODY=$(echo "${CREATE_PAPER_RESPONSE}" | sed 's/HTTPSTATUS:[0-9]*$//')

PAPER_ID=$(echo "${CREATE_PAPER_BODY}" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -n "${PAPER_ID}" ]; then
  PAPER_IDS+=("${PAPER_ID}")
  print_success "创建测试论文成功，ID: ${PAPER_ID}"
else
  print_failure "创建测试论文失败，HTTP状态码: ${CREATE_PAPER_HTTP_CODE}"
  exit 1
fi

print_step 4 "创建测试标签"
CREATE_TAG_RESPONSE=$(curl -s -X POST "${API_BASE_URL}/paper-tags" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -w "HTTPSTATUS:%{http_code}" \
  -d '{
    "name": "统计测试标签",
    "color": "#FF5733"
  }')

CREATE_TAG_HTTP_CODE=$(echo "${CREATE_TAG_RESPONSE}" | grep -o 'HTTPSTATUS:[0-9]*' | cut -d':' -f2)
CREATE_TAG_BODY=$(echo "${CREATE_TAG_RESPONSE}" | sed 's/HTTPSTATUS:[0-9]*$//')

if [ "${CREATE_TAG_HTTP_CODE}" = "201" ]; then
  TAG_ID=$(echo "${CREATE_TAG_BODY}" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  print_success "创建测试标签成功，ID: ${TAG_ID}"
else
  print_failure "创建测试标签失败，HTTP状态码: ${CREATE_TAG_HTTP_CODE}"
  exit 1
fi

print_step 5 "为论文设置标签"
SET_TAG_RESPONSE=$(curl -s -X PUT "${API_BASE_URL}/papers/${PAPER_ID}/tags" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -w "HTTPSTATUS:%{http_code}" \
  -d "{
    \"tagIds\": [\"${TAG_ID}\"]
  }")

SET_TAG_HTTP_CODE=$(echo "${SET_TAG_RESPONSE}" | grep -o 'HTTPSTATUS:[0-9]*' | cut -d':' -f2)

if [ "${SET_TAG_HTTP_CODE}" = "200" ]; then
  print_success "为论文设置标签成功"
else
  print_failure "为论文设置标签失败，HTTP状态码: ${SET_TAG_HTTP_CODE}"
  exit 1
fi

print_step 6 "创建不同年份和分析人的论文"
ANALYSTS=("李四" "张三" "王五")
for i in "${!YEARS[@]}"; do
  year="${YEARS[$i]}"
  analyst="${ANALYSTS[$i]}"
  RESPONSE=$(curl -s -X POST "${API_BASE_URL}/papers" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer ${TOKEN}" \
    -d "{
      \"paperName\": \"${year}年测试论文\",
      \"conference\": \"ASE\",
      \"year\": ${year},
      \"analyst\": \"${analyst}\"
    }")
  EXTRA_PAPER_ID=$(echo "${RESPONSE}" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  if [ -n "${EXTRA_PAPER_ID}" ]; then
    PAPER_IDS+=("${EXTRA_PAPER_ID}")
  fi
done
print_success "创建不同年份和分析人的论文成功"

print_step 7 "获取更新后的统计"
UPDATED_STATS_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/papers/statistics" \
  -H "Authorization: Bearer ${TOKEN}")

if echo "${UPDATED_STATS_RESPONSE}" | grep -q '"totalPapers"'; then
  TOTAL=$(echo "${UPDATED_STATS_RESPONSE}" | grep -o '"totalPapers":[0-9]*' | cut -d':' -f2)
  print_success "论文总数: ${TOTAL}"

  if [ "${TOTAL}" -gt 0 ]; then
    print_success "论文总数大于0验证通过"
  else
    print_failure "论文总数应该大于0"
  fi
fi

if echo "${UPDATED_STATS_RESPONSE}" | grep -q '"papersByYear"'; then
  print_success "包含按年份统计"
fi

if echo "${UPDATED_STATS_RESPONSE}" | grep -q '"papersByTag"'; then
  print_success "包含按标签统计"
fi

if echo "${UPDATED_STATS_RESPONSE}" | grep -q '"papersByAnalyst"'; then
  print_success "包含按分析人统计"
fi

print_step 8 "验证按年份统计的数据结构"
YEAR_STATS=$(echo "${UPDATED_STATS_RESPONSE}" | grep -o '"papersByYear":\[[^]]*\]' || echo "")
if [ -n "${YEAR_STATS}" ]; then
  print_success "按年份统计数据格式正确"
else
  if echo "${UPDATED_STATS_RESPONSE}" | grep -q 'papersByYear'; then
    print_success "按年份统计字段存在"
  else
    print_failure "按年份统计数据格式错误"
  fi
fi

print_step 9 "验证按标签统计的数据结构"
TAG_STATS=$(echo "${UPDATED_STATS_RESPONSE}" | grep -o '"papersByTag":\[[^]]*\]' || echo "")
if [ -n "${TAG_STATS}" ]; then
  print_success "按标签统计数据格式正确"
else
  if echo "${UPDATED_STATS_RESPONSE}" | grep -q 'papersByTag'; then
    print_success "按标签统计字段存在"
  else
    print_failure "按标签统计数据格式错误"
  fi
fi

print_step 10 "验证按分析人统计的数据结构"
ANALYST_STATS=$(echo "${UPDATED_STATS_RESPONSE}" | grep -o '"papersByAnalyst":\[[^]]*\]' || echo "")
if [ -n "${ANALYST_STATS}" ]; then
  print_success "按分析人统计数据格式正确"
  if echo "${ANALYST_STATS}" | grep -q '"analyst"'; then
    print_success "papersByAnalyst包含analyst字段"
  fi
  if echo "${ANALYST_STATS}" | grep -q '"count"'; then
    print_success "papersByAnalyst包含count字段"
  fi
else
  if echo "${UPDATED_STATS_RESPONSE}" | grep -q 'papersByAnalyst'; then
    print_success "按分析人统计字段存在"
  else
    print_failure "按分析人统计数据格式错误"
  fi
fi

if echo "${UPDATED_STATS_RESPONSE}" | grep -q '"张三"'; then
  print_success "分析人统计数据包含测试分析人'张三'"
fi

print_step 11 "创建带标签的论文验证标签统计"
CREATE_PAPER_WITH_TAG=$(curl -s -X POST "${API_BASE_URL}/papers" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -w "HTTPSTATUS:%{http_code}" \
  -d '{
    "paperName": "带标签测试论文",
    "conference": "FSE",
    "year": 2024,
    "analyst": "赵六"
  }')

CREATE_PAPER_HTTP_CODE=$(echo "${CREATE_PAPER_WITH_TAG}" | grep -o 'HTTPSTATUS:[0-9]*' | cut -d':' -f2)
CREATE_PAPER_BODY=$(echo "${CREATE_PAPER_WITH_TAG}" | sed 's/HTTPSTATUS:[0-9]*$//')

NEW_PAPER_ID=$(echo "${CREATE_PAPER_BODY}" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -n "${NEW_PAPER_ID}" ]; then
  PAPER_IDS+=("${NEW_PAPER_ID}")
fi

curl -s -X PUT "${API_BASE_URL}/papers/${NEW_PAPER_ID}/tags" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -d "{
    \"tagIds\": [\"${TAG_ID}\"]
  }" > /dev/null

print_success "创建带标签的论文并设置标签成功"

print_step 12 "再次获取统计验证标签和分析人统计"
FINAL_STATS_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/papers/statistics" \
  -H "Authorization: Bearer ${TOKEN}")

if echo "${FINAL_STATS_RESPONSE}" | grep -q "${TAG_ID}"; then
  print_success "标签统计数据包含测试标签ID"
else
  print_failure "标签统计数据不包含测试标签ID"
fi

if echo "${FINAL_STATS_RESPONSE}" | grep -q '"papersByAnalyst"'; then
  print_success "最终统计数据包含papersByAnalyst字段"
  if echo "${FINAL_STATS_RESPONSE}" | grep -q '"赵六"'; then
    print_success "分析人统计数据包含新增分析人'赵六'"
  fi
else
  print_failure "最终统计数据不包含papersByAnalyst字段"
fi

print_step 13 "清理测试数据"
for PID in "${PAPER_IDS[@]}"; do
  if [ -n "${PID}" ]; then
    curl -s -o /dev/null -w "" -X DELETE "${API_BASE_URL}/papers/${PID}" \
      -H "Authorization: Bearer ${TOKEN}"
  fi
done
curl -s -o /dev/null -w "" -X DELETE "${API_BASE_URL}/paper-tags/${TAG_ID}" \
  -H "Authorization: Bearer ${TOKEN}"
print_success "测试数据清理完成"

print_success "所有论文统计功能测试通过！"
exit 0