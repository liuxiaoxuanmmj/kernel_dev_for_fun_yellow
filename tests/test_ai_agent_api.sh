#!/bin/bash

# AI智能体API测试用例
# 测试AI自主测试页面的后端API功能

BASE_URL="http://localhost:3000/api"
TOKEN=""

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 测试结果目录
RESULT_DIR="$(dirname "$0")/results"
mkdir -p "$RESULT_DIR"

# 测试计数器
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0

# 测试函数
test_api() {
    local test_name="$1"
    local method="$2"
    local endpoint="$3"
    local data="$4"
    local expected_status="$5"
    
    TOTAL_TESTS=$((TOTAL_TESTS + 1))
    echo -e "\n${YELLOW}测试 $TOTAL_TESTS: $test_name${NC}"
    
    local url="${BASE_URL}${endpoint}"
    local response
    local http_code
    
    if [ "$method" = "GET" ]; then
        response=$(curl -s -w "\n%{http_code}" -X GET "$url" \
            -H "Content-Type: application/json" \
            -H "Authorization: Bearer $TOKEN")
    else
        response=$(curl -s -w "\n%{http_code}" -X POST "$url" \
            -H "Content-Type: application/json" \
            -H "Authorization: Bearer $TOKEN" \
            -d "$data")
    fi
    
    http_code=$(echo "$response" | tail -n1)
    body=$(echo "$response" | sed '$d')
    
    echo "请求: $method $url"
    echo "期望状态码: $expected_status"
    echo "实际状态码: $http_code"
    
    if [ "$http_code" = "$expected_status" ]; then
        echo -e "${GREEN}✓ 测试通过${NC}"
        PASSED_TESTS=$((PASSED_TESTS + 1))
        echo "$body" | jq '.' > "$RESULT_DIR/${test_name// /_}.json" 2>/dev/null || echo "$body" > "$RESULT_DIR/${test_name// /_}.json"
    else
        echo -e "${RED}✗ 测试失败${NC}"
        FAILED_TESTS=$((FAILED_TESTS + 1))
        echo "响应内容: $body"
        echo "$body" > "$RESULT_DIR/${test_name// /_}_error.json"
    fi
}

echo "=========================================="
echo "AI智能体API测试"
echo "=========================================="
echo "测试时间: $(date)"
echo "后端地址: $BASE_URL"

# 登录获取token
echo -e "\n${YELLOW}登录获取token...${NC}"
LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser@example.com",
    "password": "test123456"
  }')

TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"access_token":"[^"]*"' | sed 's/"access_token":"//;s/"//')

if [ -z "$TOKEN" ]; then
    echo -e "${RED}登录失败,无法获取token${NC}"
    echo "登录响应: $LOGIN_RESPONSE"
    exit 1
fi

echo -e "${GREEN}登录成功,获取到token${NC}"

# 1. 测试获取智能体状态
test_api "获取智能体状态" "GET" "/ai-agent/status" "" "200"

# 2. 测试获取统计数据
test_api "获取智能体统计数据" "GET" "/ai-agent/statistics" "" "200"

# 3. 测试获取任务列表
test_api "获取任务列表" "GET" "/ai-agent/tasks" "" "200"

# 4. 测试创建用例生成任务
test_api "创建用例生成任务" "POST" "/ai-agent/tasks" '{"agentType":"GENERATE","source":"MANUAL"}' "201"

# 5. 测试创建用例审查任务
test_api "创建用例审查任务" "POST" "/ai-agent/tasks" '{"agentType":"REVIEW","source":"AUTO"}' "201"

# 6. 测试创建代码修复任务
test_api "创建代码修复任务" "POST" "/ai-agent/tasks" '{"agentType":"FIX","source":"MANUAL"}' "201"

# 7. 测试按类型筛选任务
test_api "按类型筛选任务" "GET" "/ai-agent/tasks?agentType=GENERATE" "" "200"

# 8. 测试分页查询
test_api "分页查询任务" "GET" "/ai-agent/tasks?page=1&limit=5" "" "200"

echo ""
echo "=========================================="
echo "测试结果汇总"
echo "=========================================="
echo "总测试数: $TOTAL_TESTS"
echo -e "通过: ${GREEN}$PASSED_TESTS${NC}"
echo -e "失败: ${RED}$FAILED_TESTS${NC}"
echo "结果文件: $RESULT_DIR"

if [ $FAILED_TESTS -eq 0 ]; then
    echo -e "\n${GREEN}所有测试通过!${NC}"
    exit 0
else
    echo -e "\n${RED}存在失败的测试${NC}"
    exit 1
fi
