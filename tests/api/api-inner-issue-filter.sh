#!/bin/bash

# ===========================================
# 内部问题管理 - 问题概要过滤测试
# ===========================================

BASE_URL="http://localhost:3000"
TEST_PREFIX="TEST_FILTER_$(date +%Y%m%d%H%M%S)"

echo "========================================"
echo "内部问题管理 - 问题概要过滤测试"
echo "测试时间: $(date)"
echo "========================================"

# 测试计数器
PASS_COUNT=0
FAIL_COUNT=0

# ===========================================
# 1. 测试：创建不在过滤列表中的问题，应该能创建成功
# ===========================================
echo ""
echo "========================================"
echo "1. 测试：创建不在过滤列表中的问题"
echo "========================================"

NOT_ALLOWED_DATA='{
  "issueAbstract": "普通测试问题_不在过滤列表",
  "version": "v1.0",
  "sn": "'${TEST_PREFIX}_NOT_ALLOWED'",
  "log": "'${TEST_PREFIX}_NOT_ALLOWED_log'",
  "result": "FAIL",
  "issueType": "TESTCASE",
  "module": "FUNCTION",
  "remark": "不在过滤列表的问题"
}'

HTTP_CODE=$(curl -s -o /tmp/response1.json -w "%{http_code}" -X POST "${BASE_URL}/api/base-test-results" \
  -H "Content-Type: application/json" \
  -d "${NOT_ALLOWED_DATA}")

if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "201" ]; then
    echo "[PASS] 1.1 创建不在过滤列表的问题 - HTTP状态码: $HTTP_CODE"
    PASS_COUNT=$((PASS_COUNT + 1))
else
    echo "[FAIL] 1.1 创建不在过滤列表的问题 - HTTP状态码: $HTTP_CODE"
    FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# ===========================================
# 2. 测试：验证不在列表中的问题不会出现在列表查询中
# ===========================================
echo ""
echo "========================================"
echo "2. 测试：验证不在列表中的问题不显示"
echo "========================================"

LIST_RESPONSE=$(curl -s -X GET "${BASE_URL}/api/base-test-results?page=1&pageSize=100")

# 检查过滤后的列表中是否包含"普通测试问题_不在过滤列表"
NOT_ALLOWED_EXISTS=$(echo "$LIST_RESPONSE" | jq -r ".data[] | select(.innerIssueTrackings[].issueAbstract | contains(\"普通测试问题_不在过滤列表\")) | .sn" 2>/dev/null | head -1)

if [ -z "$NOT_ALLOWED_EXISTS" ]; then
    echo "[PASS] 2.1 不在过滤列表的问题不会显示在列表中"
    PASS_COUNT=$((PASS_COUNT + 1))
else
    echo "[FAIL] 2.1 不在过滤列表的问题错误地显示在列表中: $NOT_ALLOWED_EXISTS"
    FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# ===========================================
# 3. 测试：创建在过滤列表中的各种问题概要
# ===========================================
echo ""
echo "========================================"
echo "3. 测试：创建允许的问题概要"
echo "========================================"

# 允许的问题概要列表
ALLOWED_ABSTRACTS=(
  "发现hisi_logs异常"
  "环境准备异常"
  "一般性异常"
  "设备侧异常"
  "主动退出类异常"
  "功能用例执行失败"
  "发现fsck问题"
  "发现db一致性问题"
  "发现数据一致性问题"
  "发现fsck问题(ext4)"
)

for abstract in "${ALLOWED_ABSTRACTS[@]}"; do
    SN="${TEST_PREFIX}_ALLOWED_${RANDOM}"
    LOG="${TEST_PREFIX}_log_${RANDOM}"
    
    TEST_DATA="{
      \"issueAbstract\": \"${abstract}\",
      \"version\": \"v1.0\",
      \"sn\": \"${SN}\",
      \"log\": \"${LOG}\",
      \"result\": \"FAIL\",
      \"issueType\": \"TESTCASE\",
      \"module\": \"FUNCTION\",
      \"remark\": \"测试备注\"
    }"
    
    HTTP_CODE=$(curl -s -o /tmp/create_response.json -w "%{http_code}" -X POST "${BASE_URL}/api/base-test-results" \
      -H "Content-Type: application/json" \
      -d "${TEST_DATA}")
    
    if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "201" ]; then
        echo "[PASS] 3.x 创建问题: ${abstract} - HTTP状态码: $HTTP_CODE"
        PASS_COUNT=$((PASS_COUNT + 1))
    else
        echo "[FAIL] 3.x 创建问题: ${abstract} - HTTP状态码: $HTTP_CODE"
        FAIL_COUNT=$((FAIL_COUNT + 1))
    fi
done

# ===========================================
# 4. 测试：验证允许的问题概要会出现在列表中
# ===========================================
echo ""
echo "========================================"
echo "4. 测试：验证允许的问题概要显示"
echo "========================================"

LIST_RESPONSE=$(curl -s -X GET "${BASE_URL}/api/base-test-results?page=1&pageSize=100")

for abstract in "${ALLOWED_ABSTRACTS[@]}"; do
    EXISTS=$(echo "$LIST_RESPONSE" | jq -r ".data[] | select(.innerIssueTrackings[].issueAbstract | contains(\"${abstract}\")) | .sn" 2>/dev/null | head -1)
    
    if [ -n "$EXISTS" ]; then
        echo "[PASS] 4.x 问题概要显示: ${abstract}"
        PASS_COUNT=$((PASS_COUNT + 1))
    else
        echo "[FAIL] 4.x 问题概要未显示: ${abstract}"
        FAIL_COUNT=$((FAIL_COUNT + 1))
    fi
done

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
