#!/bin/bash

# ===========================================
# 内部问题管理 - 过滤条件测试
# ===========================================

BASE_URL="http://localhost:3000"
TEST_PREFIX="TEST_FILTER_$(date +%Y%m%d%H%M%S)"

echo "========================================"
echo "内部问题管理 - 过滤条件测试"
echo "测试时间: $(date)"
echo "========================================"

# 测试计数器
PASS_COUNT=0
FAIL_COUNT=0

# ===========================================
# 准备测试数据
# ===========================================
echo ""
echo "========================================"
echo "准备测试数据..."
echo "========================================"

# 创建不同处理人的问题
declare -A HANDLER_DATA
HANDLER_DATA["王春福"]="${TEST_PREFIX}_WCF"
HANDLER_DATA["冯宇波"]="${TEST_PREFIX}_FYB"
HANDLER_DATA["高雷"]="${TEST_PREFIX}_GL"

for handler in "${!HANDLER_DATA[@]}"; do
    SN="${HANDLER_DATA[$handler]}"
    LOG="${TEST_PREFIX}_${handler}_log"
    
    if [ "$handler" = "王春福" ]; then
        abstract="发现hisi_logs异常"
    elif [ "$handler" = "冯宇波" ]; then
        abstract="发现fsck问题"
    else
        abstract="发现fsck问题(ext4)"
    fi
    
    curl -s -X POST "${BASE_URL}/api/base-test-results" \
      -H "Content-Type: application/json" \
      -d '{
        "issueAbstract": "'"${abstract}"'",
        "version": "v1.0",
        "sn": "'${SN}'",
        "log": "'"${LOG}"'",
        "result": "FAIL",
        "issueType": "TESTCASE",
        "module": "FUNCTION",
        "remark": "过滤测试",
        "handlerName": "'"${handler}"'"
      }' > /dev/null
    
    echo "已创建: ${abstract} -> ${handler}"
done

sleep 1

# ===========================================
# 1. 按处理人名称过滤
# ===========================================
echo ""
echo "========================================"
echo "1. 按处理人名称过滤"
echo "========================================"

# 过滤：王春福（URL编码）
FILTER_RESPONSE=$(curl -s -X GET "${BASE_URL}/api/base-test-results?page=1&pageSize=100&handlerName=%E7%8E%8B%E6%98%A5%E7%A6%8F")

WCF_COUNT=$(echo "$FILTER_RESPONSE" | jq -r '[.data[] | select(.innerIssueTrackings[].handlerName == "王春福")] | length')

if [ -n "$WCF_COUNT" ] && [ "$WCF_COUNT" -gt 0 ]; then
    echo "[PASS] 1.1 按处理人名称过滤 - 找到 $WCF_COUNT 条王春福的问题"
    PASS_COUNT=$((PASS_COUNT + 1))
else
    echo "[FAIL] 1.1 按处理人名称过滤失败"
    FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# ===========================================
# 2. 按问题状态过滤
# ===========================================
echo ""
echo "========================================"
echo "2. 按问题状态过滤"
echo "========================================"

# 过滤：PENDING状态
FILTER_STATUS=$(curl -s -X GET "${BASE_URL}/api/base-test-results?page=1&pageSize=100&status=PENDING")

STATUS_COUNT=$(echo "$FILTER_STATUS" | jq -r '[.data[] | select(.innerIssueTrackings[].status == "PENDING")] | length')

if [ "$STATUS_COUNT" -gt 0 ]; then
    echo "[PASS] 2.1 按状态过滤 - 找到 $STATUS_COUNT 条PENDING的问题"
    PASS_COUNT=$((PASS_COUNT + 1))
else
    echo "[FAIL] 2.1 按状态过滤失败"
    FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# ===========================================
# 3. 按版本过滤
# ===========================================
echo ""
echo "========================================"
echo "3. 按版本过滤"
echo "========================================"

FILTER_VERSION=$(curl -s -X GET "${BASE_URL}/api/base-test-results?page=1&pageSize=100&version=v1.0")

VERSION_COUNT=$(echo "$FILTER_VERSION" | jq -r '[.data[] | select(.version | contains("v1.0"))] | length')

if [ "$VERSION_COUNT" -gt 0 ]; then
    echo "[PASS] 3.1 按版本过滤 - 找到 $VERSION_COUNT 条v1.0的问题"
    PASS_COUNT=$((PASS_COUNT + 1))
else
    echo "[FAIL] 3.1 按版本过滤失败"
    FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# ===========================================
# 4. 按SN过滤
# ===========================================
echo ""
echo "========================================"
echo "4. 按SN过滤"
echo "========================================"

FILTER_SN="${TEST_PREFIX}_WCF"
FILTER_SN_RESPONSE=$(curl -s -X GET "${BASE_URL}/api/base-test-results?page=1&pageSize=100&sn=${FILTER_SN}")

SN_FOUND=$(echo "$FILTER_SN_RESPONSE" | jq -r ".data[] | select(.sn == \"${FILTER_SN}\") | .sn" | head -1)

if [ -n "$SN_FOUND" ]; then
    echo "[PASS] 4.1 按SN过滤 - 找到: $SN_FOUND"
    PASS_COUNT=$((PASS_COUNT + 1))
else
    echo "[FAIL] 4.1 按SN过滤失败"
    FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# ===========================================
# 5. 按测试结果过滤
# ===========================================
echo ""
echo "========================================"
echo "5. 按测试结果过滤"
echo "========================================"

FILTER_RESULT=$(curl -s -X GET "${BASE_URL}/api/base-test-results?page=1&pageSize=100&result=FAIL")

RESULT_COUNT=$(echo "$FILTER_RESULT" | jq -r '[.data[] | select(.result == "FAIL")] | length')

if [ "$RESULT_COUNT" -gt 0 ]; then
    echo "[PASS] 5.1 按结果过滤 - 找到 $RESULT_COUNT 条FAIL的问题"
    PASS_COUNT=$((PASS_COUNT + 1))
else
    echo "[FAIL] 5.1 按结果过滤失败"
    FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# ===========================================
# 6. 按issueAbstract关键词搜索
# ===========================================
echo ""
echo "========================================"
echo "6. 按问题概述关键词搜索"
echo "========================================"

FILTER_ABSTRACT=$(curl -s -X GET "${BASE_URL}/api/base-test-results?page=1&pageSize=100&issueAbstract=fsck")

ABSTRACT_COUNT=$(echo "$FILTER_ABSTRACT" | jq -r '[.data[] | select(.innerIssueTrackings[].issueAbstract | contains("fsck"))] | length')

if [ "$ABSTRACT_COUNT" -gt 0 ]; then
    echo "[PASS] 6.1 按问题概述搜索 - 找到 $ABSTRACT_COUNT 条包含fsck的问题"
    PASS_COUNT=$((PASS_COUNT + 1))
else
    echo "[FAIL] 6.1 按问题概述搜索失败"
    FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# ===========================================
# 7. 组合过滤测试
# ===========================================
echo ""
echo "========================================"
echo "7. 组合过滤测试"
echo "========================================"

COMBO_FILTER=$(curl -s -X GET "${BASE_URL}/api/base-test-results?page=1&pageSize=100&result=FAIL&status=PENDING")

COMBO_COUNT=$(echo "$COMBO_FILTER" | jq -r '.data | length')

if [ "$COMBO_COUNT" -gt 0 ]; then
    echo "[PASS] 7.1 组合过滤 - 找到 $COMBO_COUNT 条符合条件的记录"
    PASS_COUNT=$((PASS_COUNT + 1))
else
    echo "[FAIL] 7.1 组合过滤失败"
    FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# ===========================================
# 测试结果汇总
# ===========================================
echo ""
echo "========================================"
echo "测试结果汇总"
echo "========================================"
echo "通过: $PASS_COUNT"
echo "失败: $FAIL_COUNT"
echo ""

if [ $FAIL_COUNT -eq 0 ]; then
    echo "测试结果: 全部通过 ✓"
    exit 0
else
    echo "测试结果: 有 $FAIL_COUNT 项失败 ✗"
    exit 1
fi
