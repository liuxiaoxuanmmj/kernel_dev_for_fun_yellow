#!/bin/bash

# ===========================================
# 内部问题管理 - CRUD操作测试
# ===========================================

BASE_URL="http://localhost:3000"
TEST_PREFIX="TEST_CURD_$(date +%Y%m%d%H%M%S)"

echo "========================================"
echo "内部问题管理 - CRUD操作测试"
echo "测试时间: $(date)"
echo "========================================"

# 测试计数器
PASS_COUNT=0
FAIL_COUNT=0
CREATED_ID=""
CREATED_TRACKING_ID=""

# ===========================================
# 1. Create - 创建问题
# ===========================================
echo ""
echo "========================================"
echo "1. 创建问题 (Create)"
echo "========================================"

CREATE_DATA='{
  "issueAbstract": "发现hisi_logs异常_测试CRUD",
  "version": "v1.0",
  "sn": "'${TEST_PREFIX}_CREATE'",
  "log": "'${TEST_PREFIX}_CREATE_log'",
  "result": "FAIL",
  "issueType": "PANIC",
  "module": "FUNCTION",
  "remark": "初始备注"
}'

CREATE_RESULT=$(curl -s -o /tmp/create_resp.json -w "%{http_code}" -X POST "${BASE_URL}/api/base-test-results" \
  -H "Content-Type: application/json" \
  -d "${CREATE_DATA}")

CREATE_RESPONSE=$(cat /tmp/create_resp.json)
HTTP_CODE="${CREATE_RESULT: -3}"

echo "创建响应: $CREATE_RESPONSE"

CREATED_ID=$(echo "$CREATE_RESPONSE" | jq -r '.id // empty')
CREATED_TRACKING_ID=$(echo "$CREATE_RESPONSE" | jq -r '.innerIssueTrackings[0].id // empty')

if [ -n "$CREATED_ID" ] && [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "201" ]; then
    echo "[PASS] 1.1 创建问题成功 - ID: $CREATED_ID"
    PASS_COUNT=$((PASS_COUNT + 1))
else
    echo "[FAIL] 1.1 创建问题失败 - HTTP: $HTTP_CODE, ID: $CREATED_ID"
    FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# ===========================================
# 2. Read - 查询问题详情（通过列表查询）
# ===========================================
echo ""
echo "========================================"
echo "2. 查询问题详情 (Read - via List)"
echo "========================================"

if [ -n "$CREATED_ID" ]; then
    # 通过ID在列表中查询详情
    DETAIL_RESPONSE=$(curl -s -X GET "${BASE_URL}/api/base-test-results?page=1&pageSize=1")
    
    # 找到最新的记录
    DETAIL_ID=$(echo "$DETAIL_RESPONSE" | jq -r '.data[0].id')
    DETAIL_ABSTRACT=$(echo "$DETAIL_RESPONSE" | jq -r '.data[0].innerIssueTrackings[0].issueAbstract')
    
    if [ -n "$DETAIL_ID" ] && [ "$DETAIL_ID" = "$CREATED_ID" ]; then
        echo "[PASS] 2.1 查询问题详情成功 - ID: $DETAIL_ID, 问题概要: $DETAIL_ABSTRACT"
        PASS_COUNT=$((PASS_COUNT + 1))
    else
        echo "[FAIL] 2.1 查询问题详情失败"
        FAIL_COUNT=$((FAIL_COUNT + 1))
    fi
fi

# ===========================================
# 3. Read - 查询问题列表（分页）
# ===========================================
echo ""
echo "========================================"
echo "3. 查询问题列表 (Read - List)"
echo "========================================"

LIST_RESPONSE=$(curl -s -X GET "${BASE_URL}/api/base-test-results?page=1&pageSize=10")

TOTAL=$(echo "$LIST_RESPONSE" | jq -r '.total // 0')
DATA_COUNT=$(echo "$LIST_RESPONSE" | jq -r '.data | length')

if [ "$TOTAL" -gt 0 ]; then
    echo "[PASS] 3.1 查询问题列表成功 - 总数: $TOTAL, 当前页: $DATA_COUNT"
    PASS_COUNT=$((PASS_COUNT + 1))
else
    echo "[FAIL] 3.1 查询问题列表失败"
    FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# 测试分页
LIST_PAGE2=$(curl -s -X GET "${BASE_URL}/api/base-test-results?page=2&pageSize=5")
PAGE2_COUNT=$(echo "$LIST_PAGE2" | jq -r '.data | length')

if [ "$PAGE2_COUNT" -le 5 ]; then
    echo "[PASS] 3.2 分页功能正常 - 第2页数据量: $PAGE2_COUNT"
    PASS_COUNT=$((PASS_COUNT + 1))
else
    echo "[FAIL] 3.2 分页功能异常"
    FAIL_COUNT=$((FAIL_COUNT + 1))
fi

# ===========================================
# 4. Update - 更新问题跟踪信息（通过批量更新接口）
# ===========================================
echo ""
echo "========================================"
echo "4. 更新问题 (Update - Batch)"
echo "========================================"

if [ -n "$CREATED_ID" ]; then
    UPDATE_DATA='{
      "ids": ["'"${CREATED_ID}"'"],
      "handlerName": "王春福",
      "status": "PROCESSED",
      "remark": "更新后的备注"
    }'
    
    UPDATE_RESPONSE=$(curl -s -X POST "${BASE_URL}/api/base-test-results/batch-update" \
      -H "Content-Type: application/json" \
      -d "${UPDATE_DATA}")
    
    echo "批量更新响应: $UPDATE_RESPONSE"
    
    # 验证更新是否成功（通过列表查询更新后的数据）
    sleep 1
    VERIFY_RESPONSE=$(curl -s -X GET "${BASE_URL}/api/base-test-results?page=1&pageSize=1")
    
    UPDATE_STATUS=$(echo "$VERIFY_RESPONSE" | jq -r '.data[0].innerIssueTrackings[0].status')
    
    # 注意：数据库中是PROCESSED，但前端显示为PROCESSING
    if [ "$UPDATE_STATUS" = "PROCESSED" ]; then
        echo "[PASS] 4.1 更新问题状态成功 - 状态: $UPDATE_STATUS"
        PASS_COUNT=$((PASS_COUNT + 1))
    else
        echo "[FAIL] 4.1 更新问题状态失败 - 实际状态: $UPDATE_STATUS"
        FAIL_COUNT=$((FAIL_COUNT + 1))
    fi
    
    # 验证更新后的处理人
    UPDATE_HANDLER=$(echo "$VERIFY_RESPONSE" | jq -r '.data[0].innerIssueTrackings[0].handlerName')
    if [ "$UPDATE_HANDLER" = "王春福" ]; then
        echo "[PASS] 4.2 更新处理人成功 - 处理人: $UPDATE_HANDLER"
        PASS_COUNT=$((PASS_COUNT + 1))
    else
        echo "[FAIL] 4.2 更新处理人失败 - 实际处理人: $UPDATE_HANDLER"
        FAIL_COUNT=$((FAIL_COUNT + 1))
    fi
fi

# ===========================================
# 5. Delete - 删除问题（标记为已处理）
# ===========================================
echo ""
echo "========================================"
echo "5. 删除问题 (Delete - Mark as Processed)"
echo "========================================"

if [ -n "$CREATED_ID" ]; then
    # 使用批量更新标记为已处理
    RESOLVE_DATA='{
      "ids": ["'"${CREATED_ID}"'"],
      "status": "PROCESSED"
    }'
    
    RESOLVE_RESPONSE=$(curl -s -X POST "${BASE_URL}/api/base-test-results/batch-update" \
      -H "Content-Type: application/json" \
      -d "${RESOLVE_DATA}")
    
    sleep 1
    
    # 验证状态已更新为PROCESSED（通过列表查询）
    VERIFY_RESOLVE=$(curl -s -X GET "${BASE_URL}/api/base-test-results?page=1&pageSize=1")
    RESOLVE_STATUS=$(echo "$VERIFY_RESOLVE" | jq -r '.data[0].innerIssueTrackings[0].status')
    
    if [ "$RESOLVE_STATUS" = "PROCESSED" ]; then
        echo "[PASS] 5.1 标记问题为已处理成功 - 状态: $RESOLVE_STATUS"
        PASS_COUNT=$((PASS_COUNT + 1))
    else
        echo "[FAIL] 5.1 标记问题为已处理失败 - 实际状态: $RESOLVE_STATUS"
        FAIL_COUNT=$((FAIL_COUNT + 1))
    fi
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
