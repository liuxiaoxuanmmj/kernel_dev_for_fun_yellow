#!/bin/bash

# 仪表盘统计API测试用例
# 测试 /api/dashboard/stats 接口返回的数据是否正确

BASE_URL="http://localhost:3000"
API_ENDPOINT="/api/dashboard/stats"
RESULT_FILE="$HOME/kernel_dev_for_fun/tests/results/dashboard_stats_result.txt"

mkdir -p "$(dirname "$RESULT_FILE")"

echo "========================================" | tee "$RESULT_FILE"
echo "仪表盘统计API测试" | tee -a "$RESULT_FILE"
echo "测试时间: $(date)" | tee -a "$RESULT_FILE"
echo "========================================" | tee -a "$RESULT_FILE"

HTTP_CODE=$(curl -s -o /tmp/response_body -w "%{http_code}" "${BASE_URL}${API_ENDPOINT}")

echo "" | tee -a "$RESULT_FILE"
echo "1. HTTP状态码测试" | tee -a "$RESULT_FILE"
if [ "$HTTP_CODE" -eq 200 ]; then
    echo "[PASS] HTTP状态码: $HTTP_CODE" | tee -a "$RESULT_FILE"
else
    echo "[FAIL] HTTP状态码: $HTTP_CODE (期望: 200)" | tee -a "$RESULT_FILE"
    exit 1
fi

echo "" | tee -a "$RESULT_FILE"
echo "2. 响应数据格式测试" | tee -a "$RESULT_FILE"
RESPONSE=$(cat /tmp/response_body)
echo "响应内容: $RESPONSE" | tee -a "$RESULT_FILE"

if echo "$RESPONSE" | jq -e . > /dev/null 2>&1; then
    echo "[PASS] 响应是有效的JSON格式" | tee -a "$RESULT_FILE"
else
    echo "[FAIL] 响应不是有效的JSON格式" | tee -a "$RESULT_FILE"
    exit 1
fi

echo "" | tee -a "$RESULT_FILE"
echo "3. 必要字段测试" | tee -a "$RESULT_FILE"

REQUIRED_FIELDS=("userCount" "projectCount" "branchCount" "mrCount" "reviewCount" "buildCount" "testCount" "approvalCount")
ALL_FIELDS_PASS=true

for field in "${REQUIRED_FIELDS[@]}"; do
    if echo "$RESPONSE" | jq -e ".${field}" > /dev/null 2>&1; then
        value=$(echo "$RESPONSE" | jq -r ".${field}")
        echo "[PASS] 字段 ${field}: ${value}" | tee -a "$RESULT_FILE"
    else
        echo "[FAIL] 缺少必要字段: ${field}" | tee -a "$RESULT_FILE"
        ALL_FIELDS_PASS=false
    fi
done

if [ "$ALL_FIELDS_PASS" = true ]; then
    echo "[PASS] 所有必要字段都存在" | tee -a "$RESULT_FILE"
else
    echo "[FAIL] 部分必要字段缺失" | tee -a "$RESULT_FILE"
    exit 1
fi

echo "" | tee -a "$RESULT_FILE"
echo "4. 数据类型测试" | tee -a "$RESULT_FILE"
ALL_TYPES_PASS=true

for field in "${REQUIRED_FIELDS[@]}"; do
    value=$(echo "$RESPONSE" | jq -r ".${field}")
    if [[ "$value" =~ ^[0-9]+$ ]]; then
        echo "[PASS] ${field} 是有效的数字类型: ${value}" | tee -a "$RESULT_FILE"
    else
        echo "[FAIL] ${field} 不是有效的数字类型: ${value}" | tee -a "$RESULT_FILE"
        ALL_TYPES_PASS=false
    fi
done

if [ "$ALL_TYPES_PASS" = true ]; then
    echo "[PASS] 所有字段类型正确" | tee -a "$RESULT_FILE"
else
    echo "[FAIL] 部分字段类型不正确" | tee -a "$RESULT_FILE"
    exit 1
fi

echo "" | tee -a "$RESULT_FILE"
echo "========================================" | tee -a "$RESULT_FILE"
echo "测试结果: 全部通过" | tee -a "$RESULT_FILE"
echo "========================================" | tee -a "$RESULT_FILE"

exit 0
