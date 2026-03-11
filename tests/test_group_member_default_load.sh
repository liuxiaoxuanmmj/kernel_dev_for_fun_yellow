#!/bin/bash

# 测试责任组管理页面添加成员Tab页默认加载用户功能
# 作者: AI Assistant
# 日期: 2026-03-11

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 测试结果目录
RESULT_DIR="$HOME/kernel_dev_for_fun/tests/results"
mkdir -p "$RESULT_DIR"

# 日志文件
LOG_FILE="$RESULT_DIR/group_member_default_load_test.log"
echo "责任组管理页面添加成员Tab页默认加载测试" > "$LOG_FILE"
echo "测试时间: $(date)" >> "$LOG_FILE"
echo "==========================================" >> "$LOG_FILE"

# API基础URL
BASE_URL="http://localhost:3000/api"

# 测试计数器
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0

# 测试函数
run_test() {
    local test_name="$1"
    local test_command="$2"
    local expected_result="$3"
    
    TOTAL_TESTS=$((TOTAL_TESTS + 1))
    echo "" >> "$LOG_FILE"
    echo "测试 $TOTAL_TESTS: $test_name" >> "$LOG_FILE"
    echo "执行命令: $test_command" >> "$LOG_FILE"
    
    result=$(eval "$test_command" 2>&1)
    exit_code=$?
    
    if [ $exit_code -eq 0 ]; then
        if echo "$result" | grep -q "$expected_result"; then
            echo -e "${GREEN}[PASS]${NC} $test_name"
            echo "结果: PASS" >> "$LOG_FILE"
            PASSED_TESTS=$((PASSED_TESTS + 1))
        else
            echo -e "${RED}[FAIL]${NC} $test_name"
            echo "结果: FAIL - 未找到预期结果" >> "$LOG_FILE"
            echo "期望: $expected_result" >> "$LOG_FILE"
            echo "实际: $result" >> "$LOG_FILE"
            FAILED_TESTS=$((FAILED_TESTS + 1))
        fi
    else
        echo -e "${RED}[FAIL]${NC} $test_name - 命令执行失败"
        echo "结果: FAIL - 命令执行失败 (退出码: $exit_code)" >> "$LOG_FILE"
        echo "错误输出: $result" >> "$LOG_FILE"
        FAILED_TESTS=$((FAILED_TESTS + 1))
    fi
    
    echo "----------------------------------------" >> "$LOG_FILE"
}

echo -e "${YELLOW}开始测试责任组管理页面添加成员Tab页默认加载功能...${NC}"
echo ""

# 测试1: 登录获取token
echo "测试1: 用户登录"
LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser@example.com",
    "password": "test123456"
  }')

TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"access_token":"[^"]*"' | sed 's/"access_token":"//;s/"//')

if [ -z "$TOKEN" ]; then
    echo -e "${RED}[FAIL]${NC} 登录失败,无法获取token"
    echo "登录响应: $LOGIN_RESPONSE" >> "$LOG_FILE"
    exit 1
fi

echo -e "${GREEN}[PASS]${NC} 登录成功,获取到token"
echo ""

# 测试2: 获取责任组列表
echo "测试2: 获取责任组列表"
GROUPS_RESPONSE=$(curl -s -X GET "$BASE_URL/groups?page=1&pageSize=10&active=true" \
  -H "Authorization: Bearer $TOKEN")

GROUP_ID=$(echo "$GROUPS_RESPONSE" | grep -o '"id":"[0-9]*"' | head -1 | sed 's/"id":"//;s/"//')

if [ -z "$GROUP_ID" ]; then
    echo -e "${RED}[FAIL]${NC} 未找到责任组"
    echo "责任组响应: $GROUPS_RESPONSE" >> "$LOG_FILE"
    exit 1
fi

echo -e "${GREEN}[PASS]${NC} 获取到责任组ID: $GROUP_ID"
echo ""

# 测试3: 测试搜索用户API - 空关键词(默认加载)
echo "测试3: 测试搜索用户API - 空关键词(默认加载)"
run_test "搜索用户API - 空关键词" \
  "curl -s -X GET '$BASE_URL/groups/search-users?keyword=&page=1&pageSize=10' -H 'Authorization: Bearer $TOKEN'" \
  '"total":'

# 测试4: 测试搜索用户API - 带关键词
echo "测试4: 测试搜索用户API - 带关键词"
run_test "搜索用户API - 带关键词" \
  "curl -s -X GET '$BASE_URL/groups/search-users?keyword=test&page=1&pageSize=10' -H 'Authorization: Bearer $TOKEN'" \
  'testuser'

# 测试5: 测试搜索用户API - 分页
echo "测试5: 测试搜索用户API - 分页(第2页)"
run_test "搜索用户API - 分页" \
  "curl -s -X GET '$BASE_URL/groups/search-users?keyword=&page=2&pageSize=10' -H 'Authorization: Bearer $TOKEN'" \
  '"page":2'

# 测试6: 测试获取责任组成员
echo "测试6: 测试获取责任组成员"
run_test "获取责任组成员" \
  "curl -s -X GET '$BASE_URL/groups/$GROUP_ID/members' -H 'Authorization: Bearer $TOKEN'" \
  '"email":'

# 测试总结
echo "" >> "$LOG_FILE"
echo "==========================================" >> "$LOG_FILE"
echo "测试总结" >> "$LOG_FILE"
echo "==========================================" >> "$LOG_FILE"
echo "总测试数: $TOTAL_TESTS" >> "$LOG_FILE"
echo "通过: $PASSED_TESTS" >> "$LOG_FILE"
echo "失败: $FAILED_TESTS" >> "$LOG_FILE"

echo ""
echo -e "${YELLOW}测试总结:${NC}"
echo "总测试数: $TOTAL_TESTS"
echo -e "通过: ${GREEN}$PASSED_TESTS${NC}"
echo -e "失败: ${RED}$FAILED_TESTS${NC}"

if [ $FAILED_TESTS -eq 0 ]; then
    echo ""
    echo -e "${GREEN}所有测试通过!${NC}"
    echo "详细日志: $LOG_FILE"
    exit 0
else
    echo ""
    echo -e "${RED}有测试失败!${NC}"
    echo "详细日志: $LOG_FILE"
    exit 1
fi
