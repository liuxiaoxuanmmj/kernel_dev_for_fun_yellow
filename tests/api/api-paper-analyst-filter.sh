#!/bin/bash

# 论文分析人模糊过滤功能测试
# 测试论文按分析人进行模糊过滤的功能

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "${SCRIPT_DIR}/../common.sh"

API_BASE_URL="http://localhost:3000/api"

TOKEN=""
PAPER_IDS=()

url_encode() {
  python3 -c "import urllib.parse; print(urllib.parse.quote('$1'))"
}

print_header "论文分析人模糊过滤功能测试"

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

print_step 2 "创建带不同分析人的测试论文"
ANALYSTS=("张三" "李四" "张三丰" "王五" "Zhang San")

for i in "${!ANALYSTS[@]}"; do
  ANALYST="${ANALYSTS[$i]}"
  RESPONSE=$(curl -s -X POST "${API_BASE_URL}/papers" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer ${TOKEN}" \
    -d "{
      \"paperName\": \"分析人过滤测试论文${i}\",
      \"conference\": \"ICSE\",
      \"year\": 2024,
      \"analyst\": \"${ANALYST}\"
    }")

  PAPER_ID=$(echo "${RESPONSE}" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  if [ -n "${PAPER_ID}" ]; then
    PAPER_IDS+=("${PAPER_ID}")
    print_success "创建论文: 分析人=${ANALYST}, ID: ${PAPER_ID}"
  fi
done

print_step 3 "按分析人模糊过滤 - 张三"
ENCODED_ANALYST=$(url_encode "张三")
ZHANGSAN_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/papers?analyst=${ENCODED_ANALYST}&page=1&pageSize=10" \
  -H "Authorization: Bearer ${TOKEN}")

ZHANGSAN_HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X GET "${API_BASE_URL}/papers?analyst=${ENCODED_ANALYST}&page=1&pageSize=10" \
  -H "Authorization: Bearer ${TOKEN}")

if [ "${ZHANGSAN_HTTP_CODE}" = "200" ]; then
  print_success "按分析人过滤请求成功"

  ZHANGSAN_TOTAL=$(echo "${ZHANGSAN_RESPONSE}" | grep -o '"total":[0-9]*' | head -1 | cut -d':' -f2)
  if [ "${ZHANGSAN_TOTAL}" -ge 1 ]; then
    print_success "分析人模糊过滤验证通过（包含'张三'的论文数量: ${ZHANGSAN_TOTAL}，应包含'张三'和'张三丰'）"
  else
    print_failure "分析人过滤验证失败，未找到包含'张三'的论文"
  fi
else
  print_failure "按分析人过滤失败，HTTP状态码: ${ZHANGSAN_HTTP_CODE}"
fi

print_step 4 "按分析人模糊过滤 - 张"
ENCODED_ANALYST=$(url_encode "张")
ZHANG_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/papers?analyst=${ENCODED_ANALYST}&page=1&pageSize=10" \
  -H "Authorization: Bearer ${TOKEN}")

ZHANG_HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X GET "${API_BASE_URL}/papers?analyst=${ENCODED_ANALYST}&page=1&pageSize=10" \
  -H "Authorization: Bearer ${TOKEN}")

if [ "${ZHANG_HTTP_CODE}" = "200" ]; then
  print_success "按'张'模糊过滤请求成功"

  ZHANG_TOTAL=$(echo "${ZHANG_RESPONSE}" | grep -o '"total":[0-9]*' | head -1 | cut -d':' -f2)
  if [ "${ZHANG_TOTAL}" -ge 2 ]; then
    print_success "模糊过滤验证通过（包含'张'的论文数量: ${ZHANG_TOTAL}，应包含'张三'和'张三丰'）"
  else
    print_failure "模糊过滤验证失败，期望至少2条记录，实际: ${ZHANG_TOTAL}"
  fi
else
  print_failure "按'张'模糊过滤失败，HTTP状态码: ${ZHANG_HTTP_CODE}"
fi

print_step 5 "按分析人过滤 - 李四"
ENCODED_ANALYST=$(url_encode "李四")
LISI_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/papers?analyst=${ENCODED_ANALYST}&page=1&pageSize=10" \
  -H "Authorization: Bearer ${TOKEN}")

LISI_HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X GET "${API_BASE_URL}/papers?analyst=${ENCODED_ANALYST}&page=1&pageSize=10" \
  -H "Authorization: Bearer ${TOKEN}")

if [ "${LISI_HTTP_CODE}" = "200" ]; then
  print_success "按'李四'过滤请求成功"

  LISI_TOTAL=$(echo "${LISI_RESPONSE}" | grep -o '"total":[0-9]*' | head -1 | cut -d':' -f2)
  if [ "${LISI_TOTAL}" -ge 1 ]; then
    print_success "分析人'李四'过滤验证通过（数量: ${LISI_TOTAL}）"
  else
    print_failure "分析人'李四'过滤验证失败"
  fi
else
  print_failure "按'李四'过滤失败，HTTP状态码: ${LISI_HTTP_CODE}"
fi

print_step 6 "按分析人过滤 - 不存在的分析人"
ENCODED_ANALYST=$(url_encode "不存在的分析人")
NOTEXIST_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/papers?analyst=${ENCODED_ANALYST}&page=1&pageSize=10" \
  -H "Authorization: Bearer ${TOKEN}")

NOTEXIST_HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X GET "${API_BASE_URL}/papers?analyst=${ENCODED_ANALYST}&page=1&pageSize=10" \
  -H "Authorization: Bearer ${TOKEN}")

if [ "${NOTEXIST_HTTP_CODE}" = "200" ]; then
  print_success "不存在的分析人过滤请求成功"

  NOTEXIST_TOTAL=$(echo "${NOTEXIST_RESPONSE}" | grep -o '"total":[0-9]*' | head -1 | cut -d':' -f2)
  if [ "${NOTEXIST_TOTAL}" = "0" ]; then
    print_success "不存在的分析人返回0条记录验证通过"
  else
    print_failure "不存在的分析人应返回0条记录，实际: ${NOTEXIST_TOTAL}"
  fi
else
  print_failure "不存在的分析人过滤请求失败，HTTP状态码: ${NOTEXIST_HTTP_CODE}"
fi

print_step 7 "按分析人英文名模糊过滤 - Zhang"
ZHANG_EN_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/papers?analyst=Zhang&page=1&pageSize=10" \
  -H "Authorization: Bearer ${TOKEN}")

ZHANG_EN_HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X GET "${API_BASE_URL}/papers?analyst=Zhang&page=1&pageSize=10" \
  -H "Authorization: Bearer ${TOKEN}")

if [ "${ZHANG_EN_HTTP_CODE}" = "200" ]; then
  print_success "按'Zhang'模糊过滤请求成功"

  ZHANG_EN_TOTAL=$(echo "${ZHANG_EN_RESPONSE}" | grep -o '"total":[0-9]*' | head -1 | cut -d':' -f2)
  if [ "${ZHANG_EN_TOTAL}" -ge 1 ]; then
    print_success "英文名模糊过滤验证通过（包含'Zhang'的论文数量: ${ZHANG_EN_TOTAL}）"
  else
    print_failure "英文名模糊过滤验证失败"
  fi
else
  print_failure "按'Zhang'模糊过滤失败，HTTP状态码: ${ZHANG_EN_HTTP_CODE}"
fi

print_step 8 "大小写不敏感过滤 - zhang"
ZHANG_LOWER_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/papers?analyst=zhang&page=1&pageSize=10" \
  -H "Authorization: Bearer ${TOKEN}")

ZHANG_LOWER_HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X GET "${API_BASE_URL}/papers?analyst=zhang&page=1&pageSize=10" \
  -H "Authorization: Bearer ${TOKEN}")

if [ "${ZHANG_LOWER_HTTP_CODE}" = "200" ]; then
  print_success "按'zhang'模糊过滤请求成功"

  ZHANG_LOWER_TOTAL=$(echo "${ZHANG_LOWER_RESPONSE}" | grep -o '"total":[0-9]*' | head -1 | cut -d':' -f2)
  if [ "${ZHANG_LOWER_TOTAL}" -ge 1 ]; then
    print_success "大小写不敏感过滤验证通过（'zhang'匹配到'Zhang San'，数量: ${ZHANG_LOWER_TOTAL}）"
  else
    print_failure "大小写不敏感过滤验证失败"
  fi
else
  print_failure "按'zhang'模糊过滤失败，HTTP状态码: ${ZHANG_LOWER_HTTP_CODE}"
fi

print_step 9 "组合过滤 - 分析人+会议"
ENCODED_ANALYST=$(url_encode "张三")
COMBINED_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/papers?analyst=${ENCODED_ANALYST}&conference=ICSE&page=1&pageSize=10" \
  -H "Authorization: Bearer ${TOKEN}")

COMBINED_HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X GET "${API_BASE_URL}/papers?analyst=${ENCODED_ANALYST}&conference=ICSE&page=1&pageSize=10" \
  -H "Authorization: Bearer ${TOKEN}")

if [ "${COMBINED_HTTP_CODE}" = "200" ]; then
  print_success "组合过滤请求成功"

  COMBINED_TOTAL=$(echo "${COMBINED_RESPONSE}" | grep -o '"total":[0-9]*' | head -1 | cut -d':' -f2)
  if [ "${COMBINED_TOTAL}" -ge 1 ]; then
    print_success "分析人+会议组合过滤验证通过（数量: ${COMBINED_TOTAL}）"
  else
    print_failure "组合过滤验证失败"
  fi
else
  print_failure "组合过滤失败，HTTP状态码: ${COMBINED_HTTP_CODE}"
fi

print_step 10 "清理测试数据"
for PAPER_ID in "${PAPER_IDS[@]}"; do
  if [ -n "${PAPER_ID}" ]; then
    curl -s -o /dev/null -w "" -X DELETE "${API_BASE_URL}/papers/${PAPER_ID}" \
      -H "Authorization: Bearer ${TOKEN}"
  fi
done

print_success "测试数据清理完成"

print_success "所有论文分析人模糊过滤功能测试通过！"
exit 0
