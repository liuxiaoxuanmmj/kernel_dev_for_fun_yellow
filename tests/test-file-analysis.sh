#!/bin/bash

# 文件分析功能测试用例
# 测试文件上传、分析、查询等功能

set -e

BASE_URL="http://localhost:3000/api"
TEST_DB_FILE="/home/gxn/kernel_dev_for_fun/tests/test-data/test_linux.db"
RESULTS_DIR="/home/gxn/kernel_dev_for_fun/tests/results"
TEST_NAME="file-analysis"

# 创建结果目录
mkdir -p "$RESULTS_DIR"

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 测试计数器
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0

# 测试结果记录函数
record_test() {
    local test_name="$1"
    local result="$2"
    local message="$3"
    
    TOTAL_TESTS=$((TOTAL_TESTS + 1))
    
    if [ "$result" == "PASS" ]; then
        PASSED_TESTS=$((PASSED_TESTS + 1))
        echo -e "${GREEN}[PASS]${NC} $test_name"
    else
        FAILED_TESTS=$((FAILED_TESTS + 1))
        echo -e "${RED}[FAIL]${NC} $test_name: $message"
    fi
    
    echo "$(date '+%Y-%m-%d %H:%M:%S') [$result] $test_name: $message" >> "$RESULTS_DIR/${TEST_NAME}.log"
}

echo "========================================="
echo "文件分析功能测试"
echo "========================================="
echo ""

# 获取登录Token
echo "获取登录Token..."
LOGIN_RESPONSE=$(curl -s -X POST "$BASE_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"username":"testuser@example.com","password":"test123456"}')

TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)

if [ -z "$TOKEN" ]; then
    echo -e "${RED}无法获取登录Token，测试终止${NC}"
    exit 1
fi

echo -e "${GREEN}登录成功${NC}"
echo ""

# 测试1: 获取文件分析列表（空列表或已有记录）
echo "测试1: 获取文件分析列表..."
LIST_RESPONSE=$(curl -s -X GET "$BASE_URL/file-analysis?page=1&pageSize=10" \
    -H "Authorization: Bearer $TOKEN")

if echo "$LIST_RESPONSE" | grep -q '"total"'; then
    record_test "获取文件分析列表" "PASS" "成功获取列表"
else
    record_test "获取文件分析列表" "FAIL" "响应格式错误: $LIST_RESPONSE"
fi

# 测试2: 上传SQLite数据库文件
echo "测试2: 上传SQLite数据库文件..."
if [ -f "$TEST_DB_FILE" ]; then
    UPLOAD_RESPONSE=$(curl -s -X POST "$BASE_URL/file-analysis/upload" \
        -H "Authorization: Bearer $TOKEN" \
        -F "file=@$TEST_DB_FILE")
    
    echo "上传响应: $UPLOAD_RESPONSE" >> "$RESULTS_DIR/${TEST_NAME}.log"
    
    if echo "$UPLOAD_RESPONSE" | grep -q '"id"'; then
        RECORD_ID=$(echo "$UPLOAD_RESPONSE" | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
        record_test "上传SQLite数据库文件" "PASS" "文件上传成功，记录ID: $RECORD_ID"
    else
        record_test "上传SQLite数据库文件" "FAIL" "上传失败: $UPLOAD_RESPONSE"
    fi
else
    record_test "上传SQLite数据库文件" "FAIL" "测试文件不存在: $TEST_DB_FILE"
fi

# 测试3: 获取文件分析详情
echo "测试3: 获取文件分析详情..."
if [ -n "$RECORD_ID" ]; then
    DETAIL_RESPONSE=$(curl -s -X GET "$BASE_URL/file-analysis/$RECORD_ID" \
        -H "Authorization: Bearer $TOKEN")
    
    if echo "$DETAIL_RESPONSE" | grep -q '"fileName"'; then
        record_test "获取文件分析详情" "PASS" "成功获取详情"
    else
        record_test "获取文件分析详情" "FAIL" "响应格式错误: $DETAIL_RESPONSE"
    fi
else
    record_test "获取文件分析详情" "FAIL" "没有可用的记录ID"
fi

# 测试4: 获取表数据
echo "测试4: 获取表数据..."
if [ -n "$RECORD_ID" ]; then
    # 先获取详情中的表名
    TABLE_NAME=$(echo "$DETAIL_RESPONSE" | grep -o '"name":"[^"]*"' | head -1 | cut -d'"' -f4)
    
    if [ -n "$TABLE_NAME" ]; then
        TABLE_DATA_RESPONSE=$(curl -s -X GET "$BASE_URL/file-analysis/$RECORD_ID/table/$TABLE_NAME?page=1&pageSize=10" \
            -H "Authorization: Bearer $TOKEN")
        
        if echo "$TABLE_DATA_RESPONSE" | grep -q '"columns"'; then
            record_test "获取表数据" "PASS" "成功获取表数据"
        else
            record_test "获取表数据" "FAIL" "响应格式错误: $TABLE_DATA_RESPONSE"
        fi
    else
        record_test "获取表数据" "FAIL" "无法获取表名"
    fi
else
    record_test "获取表数据" "FAIL" "没有可用的记录ID"
fi

# 测试5: 搜索文件分析记录
echo "测试5: 搜索文件分析记录..."
SEARCH_RESPONSE=$(curl -s -X GET "$BASE_URL/file-analysis?fileName=linux&page=1&pageSize=10" \
    -H "Authorization: Bearer $TOKEN")

if echo "$SEARCH_RESPONSE" | grep -q '"total"'; then
    record_test "搜索文件分析记录" "PASS" "搜索功能正常"
else
    record_test "搜索文件分析记录" "FAIL" "搜索失败: $SEARCH_RESPONSE"
fi

# 测试6: 上传非SQLite文件（应该失败）
echo "测试6: 上传非SQLite文件（应该失败）..."
INVALID_FILE="/tmp/test_invalid.txt"
echo "This is not a sqlite file" > "$INVALID_FILE"

INVALID_UPLOAD_RESPONSE=$(curl -s -X POST "$BASE_URL/file-analysis/upload" \
    -H "Authorization: Bearer $TOKEN" \
    -F "file=@$INVALID_FILE")

if echo "$INVALID_UPLOAD_RESPONSE" | grep -qi "只支持"; then
    record_test "上传非SQLite文件" "PASS" "正确拒绝了非SQLite文件"
else
    record_test "上传非SQLite文件" "FAIL" "未能正确拒绝非SQLite文件"
fi

rm -f "$INVALID_FILE"

# 输出测试结果
echo ""
echo "========================================="
echo "测试结果汇总"
echo "========================================="
echo -e "总测试数: $TOTAL_TESTS"
echo -e "${GREEN}通过: $PASSED_TESTS${NC}"
echo -e "${RED}失败: $FAILED_TESTS${NC}"
echo ""

# 保存结果到JSON文件
cat > "$RESULTS_DIR/${TEST_NAME}_result.json" << EOF
{
    "test_name": "$TEST_NAME",
    "timestamp": "$(date -Iseconds)",
    "total": $TOTAL_TESTS,
    "passed": $PASSED_TESTS,
    "failed": $FAILED_TESTS,
    "success_rate": $(echo "scale=2; $PASSED_TESTS * 100 / $TOTAL_TESTS" | bc)
}
EOF

if [ $FAILED_TESTS -eq 0 ]; then
    echo -e "${GREEN}所有测试通过！${NC}"
    exit 0
else
    echo -e "${RED}存在失败的测试！${NC}"
    exit 1
fi
