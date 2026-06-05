#!/bin/bash

# ===========================================
# 内部问题管理 - 默认处理人分配测试
# ===========================================

BASE_URL="http://localhost:3000"
TEST_PREFIX="TEST_HANDLER_$(date +%Y%m%d%H%M%S)"

echo "========================================"
echo "内部问题管理 - 默认处理人分配测试"
echo "测试时间: $(date)"
echo "========================================"

# 测试计数器
PASS_COUNT=0
FAIL_COUNT=0

# ===========================================
# 1. 测试：王春福处理人的问题概要（不指定处理人时应自动分配）
# ===========================================
echo ""
echo "========================================"
echo "1. 测试：王春福处理人的问题概要"
echo "========================================"

WANG_CHUNFU_ABSTRACTS=(
  "发现hisi_logs异常"
  "环境准备异常"
  "一般性异常"
  "设备侧异常"
  "主动退出类异常"
  "功能用例执行失败"
)

for abstract in "${WANG_CHUNFU_ABSTRACTS[@]}"; do
    SN="${TEST_PREFIX}_WCF_${RANDOM}"
    LOG="${TEST_PREFIX}_WCF_log_${RANDOM}"
    
    TEST_DATA='{
      "issueAbstract": "'"${abstract}"'",
      "version": "v1.0",
      "sn": "'${SN}'",
      "log": "'"${LOG}"'",
      "result": "FAIL",
      "issueType": "TESTCASE",
      "module": "FUNCTION",
      "remark": "测试备注"
    }'
    
    RESPONSE=$(curl -s -X POST "${BASE_URL}/api/base-test-results" \
      -H "Content-Type: application/json" \
      -d "${TEST_DATA}")
    
    HANDLER=$(echo "$RESPONSE" | jq -r '.innerIssueTrackings[0].handlerName // "null"')
    
    if [ "$HANDLER" = "王春福" ]; then
        echo "[PASS] 1.x ${abstract} -> 处理人: $HANDLER"
        PASS_COUNT=$((PASS_COUNT + 1))
    else
        echo "[FAIL] 1.x ${abstract} -> 处理人应为王春福，实际: $HANDLER"
        FAIL_COUNT=$((FAIL_COUNT + 1))
    fi
done

# ===========================================
# 2. 测试：冯宇波处理人的问题概要
# ===========================================
echo ""
echo "========================================"
echo "2. 测试：冯宇波处理人的问题概要"
echo "========================================"

FENG_YUBO_ABSTRACTS=(
  "发现fsck问题"
  "发现db一致性问题"
  "发现数据一致性问题"
)

for abstract in "${FENG_YUBO_ABSTRACTS[@]}"; do
    SN="${TEST_PREFIX}_FYB_${RANDOM}"
    LOG="${TEST_PREFIX}_FYB_log_${RANDOM}"
    
    TEST_DATA='{
      "issueAbstract": "'"${abstract}"'",
      "version": "v1.0",
      "sn": "'${SN}'",
      "log": "'"${LOG}"'",
      "result": "FAIL",
      "issueType": "TESTCASE",
      "module": "FUNCTION",
      "remark": "测试备注"
    }'
    
    RESPONSE=$(curl -s -X POST "${BASE_URL}/api/base-test-results" \
      -H "Content-Type: application/json" \
      -d "${TEST_DATA}")
    
    HANDLER=$(echo "$RESPONSE" | jq -r '.innerIssueTrackings[0].handlerName // "null"')
    
    if [ "$HANDLER" = "冯宇波" ]; then
        echo "[PASS] 2.x ${abstract} -> 处理人: $HANDLER"
        PASS_COUNT=$((PASS_COUNT + 1))
    else
        echo "[FAIL] 2.x ${abstract} -> 处理人应为冯宇波，实际: $HANDLER"
        FAIL_COUNT=$((FAIL_COUNT + 1))
    fi
done

# ===========================================
# 3. 测试：高雷处理人的问题概要
# ===========================================
echo ""
echo "========================================"
echo "3. 测试：高雷处理人的问题概要"
echo "========================================"

GAO_LEI_ABSTRACTS=(
  "发现fsck问题(ext4)"
)

for abstract in "${GAO_LEI_ABSTRACTS[@]}"; do
    SN="${TEST_PREFIX}_GL_${RANDOM}"
    LOG="${TEST_PREFIX}_GL_log_${RANDOM}"
    
    TEST_DATA='{
      "issueAbstract": "'"${abstract}"'",
      "version": "v1.0",
      "sn": "'${SN}'",
      "log": "'"${LOG}"'",
      "result": "FAIL",
      "issueType": "TESTCASE",
      "module": "FUNCTION",
      "remark": "测试备注"
    }'
    
    RESPONSE=$(curl -s -X POST "${BASE_URL}/api/base-test-results" \
      -H "Content-Type: application/json" \
      -d "${TEST_DATA}")
    
    HANDLER=$(echo "$RESPONSE" | jq -r '.innerIssueTrackings[0].handlerName // "null"')
    
    if [ "$HANDLER" = "高雷" ]; then
        echo "[PASS] 3.x ${abstract} -> 处理人: $HANDLER"
        PASS_COUNT=$((PASS_COUNT + 1))
    else
        echo "[FAIL] 3.x ${abstract} -> 处理人应为高雷，实际: $HANDLER"
        FAIL_COUNT=$((FAIL_COUNT + 1))
    fi
done

# ===========================================
# 4. 测试：关键词优先级（发现fsck问题(ext4)应优先匹配高雷）
# ===========================================
echo ""
echo "========================================"
echo "4. 测试：关键词优先级"
echo "========================================"

# 验证"发现fsck问题(ext4)"不会匹配到"发现fsck问题"
SN="${TEST_PREFIX}_PRIORITY_${RANDOM}"
LOG="${TEST_PREFIX}_PRIORITY_log_${RANDOM}"
TEST_DATA='{
  "issueAbstract": "发现fsck问题(ext4)详细分析",
  "version": "v1.0",
  "sn": "'${SN}'",
  "log": "'"${LOG}"'",
  "result": "FAIL",
  "issueType": "FSCK",
  "module": "FUNCTION",
  "remark": "测试备注"
}'

RESPONSE=$(curl -s -X POST "${BASE_URL}/api/base-test-results" \
  -H "Content-Type: application/json" \
  -d "${TEST_DATA}")

HANDLER=$(echo "$RESPONSE" | jq -r '.innerIssueTrackings[0].handlerName // "null"')

if [ "$HANDLER" = "高雷" ]; then
    echo "[PASS] 4.1 发现fsck问题(ext4)详细分析 -> 处理人: $HANDLER (优先级正确)"
    PASS_COUNT=$((PASS_COUNT + 1))
else
    echo "[FAIL] 4.1 发现fsck问题(ext4)详细分析 -> 处理人应为高雷，实际: $HANDLER"
    FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# ===========================================
# 5. 测试：手动指定处理人时应使用指定值
# ===========================================
echo ""
echo "========================================"
echo "5. 测试：手动指定处理人"
echo "========================================"

SN="${TEST_PREFIX}_MANUAL_${RANDOM}"
LOG="${TEST_PREFIX}_MANUAL_log_${RANDOM}"
TEST_DATA='{
  "issueAbstract": "发现fsck问题(ext4)",
  "version": "v1.0",
  "sn": "'${SN}'",
  "log": "'"${LOG}"'",
  "result": "FAIL",
  "issueType": "FSCK",
  "module": "FUNCTION",
  "remark": "测试备注",
  "handlerName": "王春福"
}'

RESPONSE=$(curl -s -X POST "${BASE_URL}/api/base-test-results" \
  -H "Content-Type: application/json" \
  -d "${TEST_DATA}")

HANDLER=$(echo "$RESPONSE" | jq -r '.innerIssueTrackings[0].handlerName // "null"')

if [ "$HANDLER" = "王春福" ]; then
    echo "[PASS] 5.1 手动指定处理人: 王春福"
    PASS_COUNT=$((PASS_COUNT + 1))
else
    echo "[FAIL] 5.1 手动指定处理人应为王春福，实际: $HANDLER"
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
