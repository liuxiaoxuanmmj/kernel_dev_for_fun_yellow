#!/bin/bash

source ./tests/common.sh

print_header "文件类型分析功能测试"

LOGIN_RESPONSE=$(login_and_get_token)
if ! check_login_success "$LOGIN_RESPONSE"; then
    print_failure "登录失败"
    echo "$LOGIN_RESPONSE"
    exit 1
fi
TOKEN=$(extract_token "$LOGIN_RESPONSE")
print_success "登录成功"

print_step 1 "获取文件分析列表"
LIST_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/file-analysis?page=1&pageSize=10" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json")

TOTAL=$(echo "$LIST_RESPONSE" | jq -r '.total // 0')
if [ "$TOTAL" -eq 0 ]; then
    print_step 2 "上传SQLite数据库文件"
    DB_FILE="./tests/test-data/test_files_analysis.db"
    if [ ! -f "$DB_FILE" ]; then
        print_failure "测试文件不存在: $DB_FILE"
        exit 1
    fi
    
    UPLOAD_RESPONSE=$(curl -s -X POST "${API_BASE_URL}/file-analysis/upload" \
        -H "Authorization: Bearer $TOKEN" \
        -F "file=@${DB_FILE}")
    
    RECORD_ID=$(echo "$UPLOAD_RESPONSE" | jq -r '.id // empty')
    if [ -z "$RECORD_ID" ]; then
        print_failure "上传失败"
        echo "$UPLOAD_RESPONSE"
        exit 1
    fi
    print_success "上传成功，ID: $RECORD_ID"
else
    RECORD_ID=$(echo "$LIST_RESPONSE" | jq -r '.records[0].id')
    print_success "使用已有记录，ID: $RECORD_ID"
fi

print_step 3 "分析数据库获取空间维度数据"
ANALYZE_RESPONSE=$(curl -s -X POST "${API_BASE_URL}/file-analysis/${RECORD_ID}/analyze" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json")

echo "$ANALYZE_RESPONSE" | jq '.' > /tmp/analyze_response.json

print_step 4 "验证空间维度分析数据结构"
SPACE_DIMENSION=$(echo "$ANALYZE_RESPONSE" | jq '.spaceDimension')
if [ -z "$SPACE_DIMENSION" ] || [ "$SPACE_DIMENSION" = "null" ]; then
    print_failure "spaceDimension 字段不存在"
    exit 1
fi
print_success "spaceDimension 字段存在"

print_step 5 "验证文件类别容量分布数据"
CATEGORY_CAPACITY=$(echo "$ANALYZE_RESPONSE" | jq '.spaceDimension.categoryCapacity')
if [ -z "$CATEGORY_CAPACITY" ] || [ "$CATEGORY_CAPACITY" = "null" ]; then
    print_failure "categoryCapacity 字段不存在"
    exit 1
fi

CATEGORY_COUNT=$(echo "$CATEGORY_CAPACITY" | jq 'length')
if [ "$CATEGORY_COUNT" -eq 0 ]; then
    print_failure "categoryCapacity 数据为空"
    exit 1
fi
print_success "categoryCapacity 数据存在，共 $CATEGORY_COUNT 条记录"

FIRST_CATEGORY=$(echo "$CATEGORY_CAPACITY" | jq '.[0]')
CATEGORY_NAME=$(echo "$FIRST_CATEGORY" | jq -r '.name')
CATEGORY_COUNT_VAL=$(echo "$FIRST_CATEGORY" | jq -r '.count')
CATEGORY_SIZE=$(echo "$FIRST_CATEGORY" | jq -r '.size')

if [ -z "$CATEGORY_NAME" ] || [ -z "$CATEGORY_COUNT_VAL" ] || [ -z "$CATEGORY_SIZE" ]; then
    print_failure "categoryCapacity 数据结构不完整"
    echo "$FIRST_CATEGORY"
    exit 1
fi
print_success "文件类别: $CATEGORY_NAME, 数量: $CATEGORY_COUNT_VAL, 容量: $CATEGORY_SIZE"

print_step 6 "验证文件扩展名容量分布数据"
EXTENSION_CAPACITY=$(echo "$ANALYZE_RESPONSE" | jq '.spaceDimension.extensionCapacity')
if [ -z "$EXTENSION_CAPACITY" ] || [ "$EXTENSION_CAPACITY" = "null" ]; then
    print_failure "extensionCapacity 字段不存在"
    exit 1
fi

EXTENSION_COUNT=$(echo "$EXTENSION_CAPACITY" | jq 'length')
if [ "$EXTENSION_COUNT" -eq 0 ]; then
    print_failure "extensionCapacity 数据为空"
    exit 1
fi
print_success "extensionCapacity 数据存在，共 $EXTENSION_COUNT 条记录"

FIRST_EXTENSION=$(echo "$EXTENSION_CAPACITY" | jq '.[0]')
EXT_NAME=$(echo "$FIRST_EXTENSION" | jq -r '.name')
EXT_COUNT=$(echo "$FIRST_EXTENSION" | jq -r '.count')
EXT_SIZE=$(echo "$FIRST_EXTENSION" | jq -r '.size')

if [ -z "$EXT_NAME" ] || [ -z "$EXT_COUNT" ] || [ -z "$EXT_SIZE" ]; then
    print_failure "extensionCapacity 数据结构不完整"
    echo "$FIRST_EXTENSION"
    exit 1
fi
print_success "文件扩展名: $EXT_NAME, 数量: $EXT_COUNT, 容量: $EXT_SIZE"

print_step 7 "验证原有字段仍然存在"
SIZE_RANGE_CAPACITY=$(echo "$ANALYZE_RESPONSE" | jq '.spaceDimension.sizeRangeCapacity')
if [ -z "$SIZE_RANGE_CAPACITY" ] || [ "$SIZE_RANGE_CAPACITY" = "null" ]; then
    print_failure "sizeRangeCapacity 字段不存在"
    exit 1
fi
print_success "sizeRangeCapacity 字段存在"

LARGE_FILES=$(echo "$ANALYZE_RESPONSE" | jq '.spaceDimension.largeFilesTop20')
if [ -z "$LARGE_FILES" ] || [ "$LARGE_FILES" = "null" ]; then
    print_failure "largeFilesTop20 字段不存在"
    exit 1
fi
print_success "largeFilesTop20 字段存在"

echo ""
echo "========================================"
echo "测试结果汇总"
echo "========================================"
echo "总测试数: 7"
echo "通过: 7"
echo "失败: 0"
echo ""
echo "所有测试通过！"
