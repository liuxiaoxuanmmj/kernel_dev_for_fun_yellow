#!/bin/bash

# 仪表盘统计API测试用例
# 测试 /api/dashboard/stats 接口返回的数据是否正确

BASE_URL="http://localhost:3000"
API_ENDPOINT="/api/dashboard/stats"

echo "========================================"
echo "仪表盘统计API测试"
echo "测试时间: $(date)"
echo "========================================"

HTTP_CODE=$(curl -s -o /tmp/response_body -w "%{http_code}" "${BASE_URL}${API_ENDPOINT}")

echo ""
echo "1. HTTP状态码测试"
if [ "$HTTP_CODE" -eq 200 ]; then
    echo "[PASS] HTTP状态码: $HTTP_CODE"
else
    echo "[FAIL] HTTP状态码: $HTTP_CODE (期望: 200)"
    exit 1
fi

echo ""
echo "2. 响应数据格式测试"
RESPONSE=$(cat /tmp/response_body)
echo "响应内容: $RESPONSE"
echo "$RESPONSE" | jq -e .
if echo "$RESPONSE" | jq -e . > /dev/null 2>&1; then
    echo "[PASS] 响应是有效的JSON格式"
else
    echo "[FAIL] 响应不是有效的JSON格式"
    exit 1
fi

echo ""
echo "3. 必要字段测试"

REQUIRED_FIELDS=("userCount" "projectCount" "branchCount" "mrCount" "reviewCount" "buildCount" "testCount" "approvalCount")
ALL_FIELDS_PASS=true

for field in "${REQUIRED_FIELDS[@]}"; do
    if echo "$RESPONSE" | jq -e ".${field}" > /dev/null 2>&1; then
        value=$(echo "$RESPONSE" | jq -r ".${field}")
        echo "[PASS] 字段 ${field}: ${value}"
    else
        echo "[FAIL] 缺少必要字段: ${field}"
        ALL_FIELDS_PASS=false
    fi
done

if [ "$ALL_FIELDS_PASS" = true ]; then
    echo "[PASS] 所有必要字段都存在"
else
    echo "[FAIL] 部分必要字段缺失"
    exit 1
fi

echo ""
echo "4. 数据类型测试"
ALL_TYPES_PASS=true

for field in "${REQUIRED_FIELDS[@]}"; do
    value=$(echo "$RESPONSE" | jq -r ".${field}")
    if [[ "$value" =~ ^[0-9]+$ ]]; then
        echo "[PASS] ${field} 是有效的数字类型: ${value}"
    else
        echo "[FAIL] ${field} 不是有效的数字类型: ${value}"
        ALL_TYPES_PASS=false
    fi
done

if [ "$ALL_TYPES_PASS" = true ]; then
    echo "[PASS] 所有字段类型正确"
else
    echo "[FAIL] 部分字段类型不正确"
    exit 1
fi

echo ""
echo "========================================"
echo "测试结果: 全部通过"
echo "========================================"

exit 0
