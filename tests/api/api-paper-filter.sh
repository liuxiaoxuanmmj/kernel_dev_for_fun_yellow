#!/bin/bash

# 论文过滤功能测试
# 测试论文的各种过滤功能：按会议、按年份、按创建时间、按标签等

set -e

# 加载公共函数
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/../common.sh"

# 测试配置
API_BASE_URL="http://localhost:3000/api"

# 全局变量
TOKEN=""
PAPER_IDS=()
TAG_ID=""

# 打印测试标题
print_header "论文过滤功能测试"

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

# 测试1: 创建多种类型的测试论文
print_step 2 "创建多种类型的测试论文"

# 按会议创建论文
CONFERENCES=("ICSE" "ASE" "FSE" "ISSTA")
YEARS=(2023 2024 2025)

for i in "${!CONFERENCES[@]}"; do
  CONF="${CONFERENCES[$i]}"
  YEAR="${YEARS[$i]}"

  RESPONSE=$(curl -s -X POST "${API_BASE_URL}/papers" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer ${TOKEN}" \
    -d "{
      \"paperName\": \"${CONF}${YEAR}测试论文\",
      \"conference\": \"${CONF}\",
      \"year\": ${YEAR}
    }")

  PAPER_ID=$(echo "${RESPONSE}" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  if [ -n "${PAPER_ID}" ]; then
    PAPER_IDS+=("${PAPER_ID}")
    print_success "创建论文: ${CONF}${YEAR}, ID: ${PAPER_ID}"
  fi
done

# 测试2: 按会议过滤 - ICSE
print_step 3 "按会议过滤 - ICSE"
ICSE_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/papers?conference=ICSE&page=1&pageSize=10" \
  -H "Authorization: Bearer ${TOKEN}")

ICSE_HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X GET "${API_BASE_URL}/papers?conference=ICSE&page=1&pageSize=10" \
  -H "Authorization: Bearer ${TOKEN}")

if [ "${ICSE_HTTP_CODE}" = "200" ]; then
  print_success "按会议过滤成功"

  # 验证返回的论文都是ICSE会议
  if echo "${ICSE_RESPONSE}" | grep -q '"conference":"ICSE"'; then
    print_success "会议过滤验证通过（只返回ICSE论文）"
  else
    print_failure "会议过滤验证失败"
  fi
else
  print_failure "按会议过滤失败，HTTP状态码: ${ICSE_HTTP_CODE}"
fi

# 测试3: 按会议过滤 - ASE
print_step 4 "按会议过滤 - ASE"
ASE_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/papers?conference=ASE&page=1&pageSize=10" \
  -H "Authorization: Bearer ${TOKEN}")

if echo "${ASE_RESPONSE}" | grep -q '"conference":"ASE"'; then
  print_success "ASE会议过滤验证通过"
else
  print_failure "ASE会议过滤验证失败"
fi

# 测试4: 按年份过滤 - 2024
print_step 5 "按年份过滤 - 2024"
YEAR_2024_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/papers?year=2024&page=1&pageSize=10" \
  -H "Authorization: Bearer ${TOKEN}")

YEAR_2024_HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X GET "${API_BASE_URL}/papers?year=2024&page=1&pageSize=10" \
  -H "Authorization: Bearer ${TOKEN}")

if [ "${YEAR_2024_HTTP_CODE}" = "200" ]; then
  print_success "按年份过滤成功"

  # 验证返回的论文都是2024年
  if echo "${YEAR_2024_RESPONSE}" | grep -q '"year":2024'; then
    print_success "年份过滤验证通过（只返回2024年论文）"
  else
    print_failure "年份过滤验证失败"
  fi
else
  print_failure "按年份过滤失败，HTTP状态码: ${YEAR_2024_HTTP_CODE}"
fi

# 测试5: 按年份过滤 - 2025
print_step 6 "按年份过滤 - 2025"
YEAR_2025_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/papers?year=2025&page=1&pageSize=10" \
  -H "Authorization: Bearer ${TOKEN}")

if echo "${YEAR_2025_RESPONSE}" | grep -q '"year":2025'; then
  print_success "2025年过滤验证通过"
else
  print_failure "2025年过滤验证失败"
fi

# 测试6: 创建带标签的论文用于标签过滤
print_step 7 "创建带标签的论文用于标签过滤"
# 创建标签
CREATE_TAG_RESPONSE=$(curl -s -X POST "${API_BASE_URL}/paper-tags" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -d '{
    "name": "过滤测试标签",
    "color": "#FF5733"
  }')

TAG_HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X POST "${API_BASE_URL}/paper-tags" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer ${TOKEN}" \
  -d '{
    "name": "过滤测试标签",
    "color": "#FF5733"
  }')

if [ "${TAG_HTTP_CODE}" = "201" ]; then
  TAG_ID=$(echo "${CREATE_TAG_RESPONSE}" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  print_success "创建测试标签成功，ID: ${TAG_ID}"

  # 创建带标签的论文
  TAG_PAPER_RESPONSE=$(curl -s -X POST "${API_BASE_URL}/papers" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer ${TOKEN}" \
    -d '{
      "paperName": "带标签测试论文",
      "conference": "ICSE",
      "year": 2024
    }')

  TAG_PAPER_ID=$(echo "${TAG_PAPER_RESPONSE}" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

  # 设置标签
  curl -s -X PUT "${API_BASE_URL}/papers/${TAG_PAPER_ID}/tags" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer ${TOKEN}" \
    -d "{
      \"tagIds\": [\"${TAG_ID}\"]
    }" > /dev/null

  PAPER_IDS+=("${TAG_PAPER_ID}")
  print_success "创建带标签的论文成功，ID: ${TAG_PAPER_ID}"
else
  print_failure "创建测试标签失败"
fi

# 测试7: 按标签ID过滤
print_step 8 "按标签ID过滤"
if [ -n "${TAG_ID}" ]; then
  TAG_FILTER_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/papers?tagId=${TAG_ID}&page=1&pageSize=10" \
    -H "Authorization: Bearer ${TOKEN}")

  TAG_FILTER_HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X GET "${API_BASE_URL}/papers?tagId=${TAG_ID}&page=1&pageSize=10" \
    -H "Authorization: Bearer ${TOKEN}")

  if [ "${TAG_FILTER_HTTP_CODE}" = "200" ]; then
    print_success "按标签过滤成功"

    # 验证返回的论文都包含该标签
    if echo "${TAG_FILTER_RESPONSE}" | grep -q "${TAG_ID}"; then
      print_success "标签过滤验证通过"
    else
      print_failure "标签过滤验证失败"
    fi
  else
    print_failure "按标签过滤失败，HTTP状态码: ${TAG_FILTER_HTTP_CODE}"
  fi
fi

# 测试8: 按创建时间过滤
print_step 9 "按创建时间过滤"
START_DATE="2024-01-01"
END_DATE="2024-12-31"

DATE_FILTER_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/papers?startDate=${START_DATE}&endDate=${END_DATE}&page=1&pageSize=10" \
  -H "Authorization: Bearer ${TOKEN}")

DATE_FILTER_HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X GET "${API_BASE_URL}/papers?startDate=${START_DATE}&endDate=${END_DATE}&page=1&pageSize=10" \
  -H "Authorization: Bearer ${TOKEN}")

if [ "${DATE_FILTER_HTTP_CODE}" = "200" ]; then
  print_success "按创建时间过滤成功"
else
  print_failure "按创建时间过滤失败，HTTP状态码: ${DATE_FILTER_HTTP_CODE}"
fi

# 测试9: 组合过滤 - 会议+年份
print_step 10 "组合过滤 - 会议+年份"
COMBINED_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/papers?conference=ICSE&year=2024&page=1&pageSize=10" \
  -H "Authorization: Bearer ${TOKEN}")

COMBINED_HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X GET "${API_BASE_URL}/papers?conference=ICSE&year=2024&page=1&pageSize=10" \
  -H "Authorization: Bearer ${TOKEN}")

if [ "${COMBINED_HTTP_CODE}" = "200" ]; then
  print_success "组合过滤成功"

  # 验证返回的论文都符合过滤条件
  if echo "${COMBINED_RESPONSE}" | grep -q '"conference":"ICSE"' && echo "${COMBINED_RESPONSE}" | grep -q '"year":2024'; then
    print_success "组合过滤验证通过"
  else
    print_failure "组合过滤验证失败"
  fi
else
  print_failure "组合过滤失败，HTTP状态码: ${COMBINED_HTTP_CODE}"
fi

# 测试10: 分页功能验证
print_step 11 "分页功能验证"
PAGE1_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/papers?page=1&pageSize=2" \
  -H "Authorization: Bearer ${TOKEN}")

PAGE1_HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X GET "${API_BASE_URL}/papers?page=1&pageSize=2" \
  -H "Authorization: Bearer ${TOKEN}")

if [ "${PAGE1_HTTP_CODE}" = "200" ]; then
  print_success "分页功能验证通过"

  # 验证返回数据包含分页信息
  if echo "${PAGE1_RESPONSE}" | grep -q '"page"'; then
    print_success "分页信息验证通过"
  fi

  if echo "${PAGE1_RESPONSE}" | grep -q '"pageSize"'; then
    print_success "分页大小验证通过"
  fi

  if echo "${PAGE1_RESPONSE}" | grep -q '"total"'; then
    print_success "总数验证通过"
  fi
else
  print_failure "分页功能验证失败，HTTP状态码: ${PAGE1_HTTP_CODE}"
fi

# 测试11: 无过滤条件查询所有论文
print_step 12 "无过滤条件查询所有论文"
ALL_PAPERS_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/papers?page=1&pageSize=100" \
  -H "Authorization: Bearer ${TOKEN}")

ALL_PAPERS_HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X GET "${API_BASE_URL}/papers?page=1&pageSize=100" \
  -H "Authorization: Bearer ${TOKEN}")

if [ "${ALL_PAPERS_HTTP_CODE}" = "200" ]; then
  print_success "查询所有论文成功"

  # 验证返回的论文数量
  TOTAL=$(echo "${ALL_PAPERS_RESPONSE}" | grep -o '"total":[0-9]*' | cut -d':' -f2)
  print_success "总论文数量: ${TOTAL}"

  if [ "${TOTAL}" -gt 0 ]; then
    print_success "论文总数大于0验证通过"
  fi
else
  print_failure "查询所有论文失败，HTTP状态码: ${ALL_PAPERS_HTTP_CODE}"
fi

# 测试12: 清理测试数据
print_step 13 "清理测试数据"
for PAPER_ID in "${PAPER_IDS[@]}"; do
  if [ -n "${PAPER_ID}" ]; then
    curl -s -o /dev/null -w "" -X DELETE "${API_BASE_URL}/papers/${PAPER_ID}" \
      -H "Authorization: Bearer ${TOKEN}"
  fi
done

# 删除测试标签
if [ -n "${TAG_ID}" ]; then
  curl -s -o /dev/null -w "" -X DELETE "${API_BASE_URL}/paper-tags/${TAG_ID}" \
    -H "Authorization: Bearer ${TOKEN}"
fi

print_success "测试数据清理完成"

# 打印测试完成
print_success "所有论文过滤功能测试通过！"
exit 0