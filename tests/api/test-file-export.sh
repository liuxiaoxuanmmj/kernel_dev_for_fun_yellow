#!/bin/bash

# 测试文件分析导出功能
# 作者：Trae AI
# 日期：2026-05-07

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TESTS_DIR="$(dirname "$SCRIPT_DIR")"
source "$TESTS_DIR/common.sh"

print_header "测试文件分析导出功能"

# 1. 登录获取token
print_step 1 "登录获取token"
LOGIN_RESPONSE=$(login_and_get_token)

if ! check_login_success "$LOGIN_RESPONSE"; then
  print_failure "登录失败"
  echo "$LOGIN_RESPONSE"
  exit 1
fi

TOKEN=$(extract_token "$LOGIN_RESPONSE")
print_success "登录成功，获取到token"

# 2. 获取文件分析列表
print_step 2 "获取文件分析列表"
RECORDS_RESPONSE=$(api_request "GET" "/file-analysis?page=1&pageSize=5" "$TOKEN")

RECORD_ID=$(echo "$RECORDS_RESPONSE" | grep -o '"id":"[0-9]*' | head -1 | sed 's/"id":"//')

if [ -z "$RECORD_ID" ]; then
  print_info "没有找到文件分析记录，跳过测试"
  print_info "请先上传一个SQLite数据库文件"
  exit 0
fi

print_success "找到文件分析记录，ID: ${RECORD_ID}"

# 3. 获取记录详情
print_step 3 "获取记录详情"
DETAIL_RESPONSE=$(api_request "GET" "/file-analysis/${RECORD_ID}" "$TOKEN")

TABLE_NAME=$(echo "$DETAIL_RESPONSE" | grep -o '"name":"[^"]*' | head -1 | sed 's/"name":"//')

if [ -z "$TABLE_NAME" ]; then
  print_failure "没有找到表"
  echo "$DETAIL_RESPONSE"
  exit 1
fi

print_success "找到表: ${TABLE_NAME}"

# 4. 测试导出功能
print_step 4 "测试导出功能"
EXPORT_URL="${API_BASE_URL}/file-analysis/${RECORD_ID}/export/${TABLE_NAME}"
OUTPUT_FILE="/tmp/test_export_${RECORD_ID}.xlsx"

print_info "导出URL: ${EXPORT_URL}"
print_info "输出文件: ${OUTPUT_FILE}"

RESPONSE_WITH_STATUS=$(curl -s -w "\nHTTP_CODE:%{http_code}" -o "${OUTPUT_FILE}" \
  -X GET "${EXPORT_URL}" \
  -H "Authorization: Bearer ${TOKEN}")

HTTP_CODE=$(extract_http_code "$RESPONSE_WITH_STATUS")

if [ "$HTTP_CODE" -eq 200 ]; then
  FILE_SIZE=$(stat -f%z "${OUTPUT_FILE}" 2>/dev/null || stat -c%s "${OUTPUT_FILE}" 2>/dev/null || echo "未知")
  print_success "导出成功"
  print_info "文件大小: ${FILE_SIZE} 字节"
  print_info "文件路径: ${OUTPUT_FILE}"
  
  if file "${OUTPUT_FILE}" | grep -q "Microsoft Excel"; then
    print_success "文件格式验证通过"
  else
    print_info "文件格式可能不是有效的Excel文件"
  fi
else
  print_failure "导出失败，HTTP状态码: ${HTTP_CODE}"
  if [ -f "${OUTPUT_FILE}" ]; then
    print_info "错误信息:"
    cat "${OUTPUT_FILE}"
  fi
  exit 1
fi

print_test_passed "文件分析导出功能测试"
