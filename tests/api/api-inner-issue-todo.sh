#!/bin/bash

# ===========================================
# 内部问题管理 - 待我处理页面测试
# ===========================================

BASE_URL="http://localhost:3000"
TEST_PREFIX="TEST_TODO_$(date +%Y%m%d%H%M%S)"

echo "========================================"
echo "内部问题管理 - 待我处理页面测试"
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

declare -A HANDLERS
HANDLERS["王春福"]="发现hisi_logs异常"
HANDLERS["冯宇波"]="发现fsck问题"
HANDLERS["高雷"]="发现fsck问题(ext4)"

CREATED_SNS=()

for handler in "${!HANDLERS[@]}"; do
    abstract="${HANDLERS[$handler]}"
    SN="${TEST_PREFIX}_${RANDOM}"
    LOG="${TEST_PREFIX}_${RANDOM}_log"
    CREATED_SNS+=("$SN")
    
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
        "remark": "待我处理测试",
        "handlerName": "'"${handler}"'"
      }' > /dev/null
    
    echo "已创建: ${abstract} -> ${handler} (SN: ${SN})"
done

sleep 1

# ===========================================
# 1. 查询待王春福处理的问题
# ===========================================
echo ""
echo "========================================"
echo "1. 查询待王春福处理的问题"
echo "========================================"

WCF_TODO=$(curl -s -X GET "${BASE_URL}/api/base-test-results?page=1&pageSize=100&status=PENDING" --data-urlencode "handlerName=王春福")

WCF_COUNT=$(echo "$WCF_TODO" | jq -r '[.data[] | select(.innerIssueTrackings[].handlerName == "王春福" and .innerIssueTrackings[].status == "PENDING")] | length')

if [ -n "$WCF_COUNT" ] && [ "$WCF_COUNT" -gt 0 ]; then
    echo "[PASS] 1.1 查询待王春福处理的问题 - 找到 $WCF_COUNT 条"
    PASS_COUNT=$((PASS_COUNT + 1))
else
    echo "[FAIL] 1.1 查询待王春福处理的问题失败"
    FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# ===========================================
# 2. 查询待冯宇波处理的问题
# ===========================================
echo ""
echo "========================================"
echo "2. 查询待冯宇波处理的问题"
echo "========================================"

FYB_TODO=$(curl -s -X GET "${BASE_URL}/api/base-test-results?page=1&pageSize=100&status=PENDING" --data-urlencode "handlerName=冯宇波")

FYB_COUNT=$(echo "$FYB_TODO" | jq -r '[.data[] | select(.innerIssueTrackings[].handlerName == "冯宇波" and .innerIssueTrackings[].status == "PENDING")] | length')

if [ -n "$FYB_COUNT" ] && [ "$FYB_COUNT" -gt 0 ]; then
    echo "[PASS] 2.1 查询待冯宇波处理的问题 - 找到 $FYB_COUNT 条"
    PASS_COUNT=$((PASS_COUNT + 1))
else
    echo "[FAIL] 2.1 查询待冯宇波处理的问题失败"
    FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# ===========================================
# 3. 查询待高雷处理的问题
# ===========================================
echo ""
echo "========================================"
echo "3. 查询待高雷处理的问题"
echo "========================================"

GL_TODO=$(curl -s -X GET "${BASE_URL}/api/base-test-results?page=1&pageSize=100&status=PENDING" --data-urlencode "handlerName=高雷")

GL_COUNT=$(echo "$GL_TODO" | jq -r '[.data[] | select(.innerIssueTrackings[].handlerName == "高雷" and .innerIssueTrackings[].status == "PENDING")] | length')

if [ -n "$GL_COUNT" ] && [ "$GL_COUNT" -gt 0 ]; then
    echo "[PASS] 3.1 查询待高雷处理的问题 - 找到 $GL_COUNT 条"
    PASS_COUNT=$((PASS_COUNT + 1))
else
    echo "[FAIL] 3.1 查询待高雷处理的问题失败"
    FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# ===========================================
# 4. 更新问题状态为处理中
# ===========================================
echo ""
echo "========================================"
echo "4. 更新问题状态测试"
echo "========================================"

# 获取第一条待处理记录
FIRST_ITEM=$(echo "$WCF_TODO" | jq -r '.data[0]')
FIRST_ID=$(echo "$FIRST_ITEM" | jq -r '.id')
FIRST_TRACKING_ID=$(echo "$FIRST_ITEM" | jq -r '.innerIssueTrackings[0].id')

if [ -n "$FIRST_ID" ]; then
    # 使用批量更新接口更新为处理中
    UPDATE_DATA='{"ids": ["'"${FIRST_ID}"'"], "status": "PROCESSED"}'
    UPDATE_RESPONSE=$(curl -s -X POST "${BASE_URL}/api/base-test-results/batch-update" \
      -H "Content-Type: application/json" \
      -d "${UPDATE_DATA}")
    
    sleep 1
    
    # 验证更新后状态（查询更新后的数据）
    VERIFY_RESPONSE=$(curl -s -X GET "${BASE_URL}/api/base-test-results?page=1&pageSize=100&id=${FIRST_ID}")
    NEW_STATUS=$(echo "$VERIFY_RESPONSE" | jq -r ".data[] | select(.id == \"${FIRST_ID}\") | .innerIssueTrackings[0].status" | head -1)
    
    if [ "$NEW_STATUS" = "PROCESSED" ]; then
        echo "[PASS] 4.1 更新问题状态为处理中 - 状态: $NEW_STATUS"
        PASS_COUNT=$((PASS_COUNT + 1))
    else
        echo "[FAIL] 4.1 更新问题状态失败 - 实际状态: $NEW_STATUS"
        FAIL_COUNT=$((FAIL_COUNT + 1))
    fi
    
    # 验证更新后不再出现在待处理列表
    WCF_TODO_AFTER=$(curl -s -X GET "${BASE_URL}/api/base-test-results?page=1&pageSize=100&status=PENDING" --data-urlencode "handlerName=王春福")
    WCF_COUNT_AFTER=$(echo "$WCF_TODO_AFTER" | jq -r "[.data[] | select(.innerIssueTrackings[].handlerName == \"王春福\" and .innerIssueTrackings[].status == \"PENDING\" and .id == \"${FIRST_ID}\")] | length")
    
    if [ "$WCF_COUNT_AFTER" = "0" ] || [ -z "$WCF_COUNT_AFTER" ]; then
        echo "[PASS] 4.2 更新后不再出现在待处理列表"
        PASS_COUNT=$((PASS_COUNT + 1))
    else
        echo "[FAIL] 4.2 更新后仍在待处理列表中"
        FAIL_COUNT=$((FAIL_COUNT + 1))
    fi
fi

# ===========================================
# 5. 验证只显示允许的问题概要
# ===========================================
echo ""
echo "========================================"
echo "5. 验证待处理页面只显示允许的问题概要"
echo "========================================"

ALL_TODO=$(curl -s -X GET "${BASE_URL}/api/base-test-results?page=1&pageSize=100&status=PENDING")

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

VALID_COUNT=0
INVALID_FOUND=false

for item in $(echo "$ALL_TODO" | jq -r '.data[] | @base64'); do
    abstract=$(echo "$item" | base64 -d | jq -r '.innerIssueTrackings[0].issueAbstract // empty')
    
    # 检查是否在允许列表中
    is_allowed=false
    for allowed in "${ALLOWED_ABSTRACTS[@]}"; do
        if [[ "$abstract" == *"$allowed"* ]]; then
            is_allowed=true
            break
        fi
    done
    
    if [ "$is_allowed" = true ]; then
        VALID_COUNT=$((VALID_COUNT + 1))
    else
        echo "[FAIL] 5.x 发现不在允许列表中的问题概要: $abstract"
        INVALID_FOUND=true
        FAIL_COUNT=$((FAIL_COUNT + 1))
    fi
done

if [ "$INVALID_FOUND" = false ] && [ "$VALID_COUNT" -gt 0 ]; then
    echo "[PASS] 5.1 待处理页面只显示允许的问题概要 - 有效记录: $VALID_COUNT 条"
    PASS_COUNT=$((PASS_COUNT + 1))
elif [ "$VALID_COUNT" -eq 0 ]; then
    echo "[WARN] 5.1 待处理页面无有效记录"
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
