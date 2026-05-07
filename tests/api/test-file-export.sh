#!/bin/bash

# 测试文件分析导出功能
# 作者：Trae AI
# 日期：2026-05-07

set -e

BASE_URL="http://localhost:3000/api"
TOKEN=""

echo "========================================="
echo "测试文件分析导出功能"
echo "========================================="

# 1. 登录获取token
echo ""
echo "[步骤1] 登录获取token..."
LOGIN_RESPONSE=$(curl -s -X POST "${BASE_URL}/auth/login" \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "password": "test123456"
  }')

TOKEN=$(echo $LOGIN_RESPONSE | grep -o '"access_token":"[^"]*' | sed 's/"access_token":"//')

if [ -z "$TOKEN" ]; then
  echo "❌ 登录失败"
  echo $LOGIN_RESPONSE
  exit 1
fi

echo "✅ 登录成功，获取到token"

# 2. 获取文件分析列表
echo ""
echo "[步骤2] 获取文件分析列表..."
RECORDS_RESPONSE=$(curl -s -X GET "${BASE_URL}/file-analysis?page=1&pageSize=5" \
  -H "Authorization: Bearer ${TOKEN}")

RECORD_ID=$(echo $RECORDS_RESPONSE | grep -o '"id":"[0-9]*' | head -1 | sed 's/"id":"//')

if [ -z "$RECORD_ID" ]; then
  echo "⚠️  没有找到文件分析记录，跳过测试"
  echo "请先上传一个SQLite数据库文件"
  exit 0
fi

echo "✅ 找到文件分析记录，ID: ${RECORD_ID}"

# 3. 获取记录详情
echo ""
echo "[步骤3] 获取记录详情..."
DETAIL_RESPONSE=$(curl -s -X GET "${BASE_URL}/file-analysis/${RECORD_ID}" \
  -H "Authorization: Bearer ${TOKEN}")

TABLE_NAME=$(echo $DETAIL_RESPONSE | grep -o '"name":"[^"]*' | head -1 | sed 's/"name":"//')

if [ -z "$TABLE_NAME" ]; then
  echo "❌ 没有找到表"
  echo $DETAIL_RESPONSE
  exit 1
fi

echo "✅ 找到表: ${TABLE_NAME}"

# 4. 测试导出功能
echo ""
echo "[步骤4] 测试导出功能..."
EXPORT_URL="${BASE_URL}/file-analysis/${RECORD_ID}/export/${TABLE_NAME}"
OUTPUT_FILE="/tmp/test_export_${RECORD_ID}.xlsx"

echo "导出URL: ${EXPORT_URL}"
echo "输出文件: ${OUTPUT_FILE}"

HTTP_CODE=$(curl -s -w "%{http_code}" -o "${OUTPUT_FILE}" \
  -X GET "${EXPORT_URL}" \
  -H "Authorization: Bearer ${TOKEN}")

if [ "$HTTP_CODE" -eq 200 ]; then
  FILE_SIZE=$(stat -f%z "${OUTPUT_FILE}" 2>/dev/null || stat -c%s "${OUTPUT_FILE}" 2>/dev/null || echo "未知")
  echo "✅ 导出成功"
  echo "文件大小: ${FILE_SIZE} 字节"
  echo "文件路径: ${OUTPUT_FILE}"
  
  # 验证文件是否为有效的Excel文件
  if file "${OUTPUT_FILE}" | grep -q "Microsoft Excel"; then
    echo "✅ 文件格式验证通过"
  else
    echo "⚠️  文件格式可能不是有效的Excel文件"
  fi
else
  echo "❌ 导出失败，HTTP状态码: ${HTTP_CODE}"
  if [ -f "${OUTPUT_FILE}" ]; then
    echo "错误信息:"
    cat "${OUTPUT_FILE}"
  fi
  exit 1
fi

echo ""
echo "========================================="
echo "测试完成"
echo "========================================="
