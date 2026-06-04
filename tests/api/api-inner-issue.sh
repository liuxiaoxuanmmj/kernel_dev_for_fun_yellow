#!/bin/bash

BASE_URL="http://localhost:3000"
TEST_TIMESTAMP=$(date +%Y%m%d%H%M%S)_$$
TEST_SN="TEST${TEST_TIMESTAMP}"
TEST_LOG="\\\\\\\\10.175.114.160\\\\shared2\\\\device_test_log\\\\log\\\\${TEST_TIMESTAMP}"

echo "========================================"
echo "内部问题管理API测试"
echo "测试时间: $(date)"
echo "测试SN: ${TEST_SN}"
echo "========================================"

TEST_DATA="{
  \"issueAbstract\": \"测试问题-发现fsck问题\",
  \"version\": \"https://kernel.archive.rnd./archive/xbs/hione/20260525183000.txt(latest_trunkxbs_)\",
  \"sn\": \"${TEST_SN}\",
  \"log\": \"${TEST_LOG}\",
  \"result\": \"FAIL\",
  \"issueType\": \"FSCK\",
  \"module\": \"FUNCTION\",
  \"remark\": \"测试备注：不存在ufs器件reset|不存在ufs medium err\"
}"

echo ""
echo "========================================"
echo "1. 创建内部问题测试 (POST /api/base-test-results)"
echo "========================================"

HTTP_CODE=$(curl -s -o /tmp/test_response.json -w "%{http_code}" -X POST "${BASE_URL}/api/base-test-results" \
  -H "Content-Type: application/json" \
  -d "${TEST_DATA}")

RESPONSE=$(cat /tmp/test_response.json)
echo "响应内容: $RESPONSE"

echo ""
echo "1.1 HTTP状态码测试"
if [ "$HTTP_CODE" -eq 201 ] || [ "$HTTP_CODE" -eq 200 ]; then
    echo "[PASS] HTTP状态码: $HTTP_CODE"
else
    echo "[FAIL] HTTP状态码: $HTTP_CODE (期望: 200 或 201)"
    exit 1
fi

echo ""
echo "1.2 响应JSON格式测试"
if echo "$RESPONSE" | jq -e . > /dev/null 2>&1; then
    echo "[PASS] 响应是有效的JSON格式"
else
    echo "[FAIL] 响应不是有效的JSON格式"
    exit 1
fi

echo ""
echo "1.3 必要字段测试"
REQUIRED_FIELDS=("id" "version" "sn" "innerIssueTrackings")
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
echo "1.4 验证问题独立存储 (task字段为null)"
TASK_IS_NULL=$(echo "$RESPONSE" | jq ".task == null")
if [ "$TASK_IS_NULL" = "true" ]; then
    echo "[PASS] task字段为null，问题独立于任务"
else
    echo "[FAIL] task字段应为null"
    exit 1
fi

echo ""
echo "1.5 验证issueAbstract字段"
ISSUE_ABSTRACT=$(echo "$RESPONSE" | jq -r ".innerIssueTrackings[0].issueAbstract // empty")
if [ "$ISSUE_ABSTRACT" = "测试问题-发现fsck问题" ]; then
    echo "[PASS] issueAbstract字段正确: $ISSUE_ABSTRACT"
else
    echo "[FAIL] issueAbstract字段不正确: $ISSUE_ABSTRACT"
    exit 1
fi

echo ""
echo "========================================"
echo "2. 查询问题列表测试 (GET /api/base-test-results)"
echo "========================================"

LIST_RESPONSE=$(curl -s -X GET "${BASE_URL}/api/base-test-results?page=1&pageSize=10")

echo ""
echo "2.1 HTTP状态码测试"
LIST_HTTP_CODE=$(curl -s -o /dev/null -w "%{http_code}" -X GET "${BASE_URL}/api/base-test-results?page=1&pageSize=10")
if [ "$LIST_HTTP_CODE" -eq 200 ]; then
    echo "[PASS] HTTP状态码: $LIST_HTTP_CODE"
else
    echo "[FAIL] HTTP状态码: $LIST_HTTP_CODE (期望: 200)"
    exit 1
fi

echo ""
echo "2.2 响应结构测试"
DATA_COUNT=$(echo "$LIST_RESPONSE" | jq -r ".data | length")
if [ "$DATA_COUNT" -gt 0 ]; then
    echo "[PASS] 查询返回了数据 (条数: $DATA_COUNT)"
else
    echo "[FAIL] 查询未返回数据"
    exit 1
fi

echo ""
echo "2.3 验证刚创建的问题在列表中"
CREATED_SN=$(echo "$LIST_RESPONSE" | jq -r ".data[] | select(.sn == \"${TEST_SN}\") | .sn" 2>/dev/null | head -1)
if [ "$CREATED_SN" = "${TEST_SN}" ]; then
    echo "[PASS] 刚创建的问题在列表中: SN=$CREATED_SN"
else
    MORE_DATA=$(curl -s -X GET "${BASE_URL}/api/base-test-results?page=1&pageSize=100")
    CREATED_SN=$(echo "$MORE_DATA" | jq -r ".data[] | select(.sn == \"${TEST_SN}\") | .sn" 2>/dev/null | head -1)
    if [ "$CREATED_SN" = "${TEST_SN}" ]; then
        echo "[PASS] 刚创建的问题在列表中: SN=$CREATED_SN"
    else
        echo "[FAIL] 刚创建的问题不在列表中"
        exit 1
    fi
fi

echo ""
echo "========================================"
echo "测试结果: 全部通过"
echo "========================================"

exit 0