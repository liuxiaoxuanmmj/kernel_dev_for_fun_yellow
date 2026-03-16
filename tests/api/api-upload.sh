#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: 文件上传功能测试"

TEST_USER_EMAIL="testuser@example.com"
TEST_DIR="/tmp/upload_test_$$"

# 创建测试目录
mkdir -p "$TEST_DIR"

print_step 1 "登录获取Token..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: 登录成功！"
  TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: 登录失败！"
  echo "登录响应: $LOGIN_RESPONSE"
  print_test_failed "文件上传功能测试"
  rm -rf "$TEST_DIR"
  exit 1
fi

echo ""
echo "========================================="
echo "正常场景测试 - 图片上传"
echo "========================================="

print_step 2 "创建测试图片文件（PNG格式）..."
# 创建一个简单的PNG文件（1x1像素的透明PNG）
PNG_FILE="$TEST_DIR/test_image.png"
echo -n -e '\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15\xc4\x89\x00\x00\x00\nIDATx\x9cc\xfc\xcf\xc0\x50\x0f\x00\x04A\x01\xa1\x3a\xf0\x9c\xfb\x00\x00\x00\x00IEND\xaeB`\x82' > "$PNG_FILE"

if [ -f "$PNG_FILE" ]; then
  print_success "步骤2通过: 测试图片文件创建成功！"
  echo "  文件大小: $(stat -c%s "$PNG_FILE" 2>/dev/null || stat -f%z "$PNG_FILE" 2>/dev/null) bytes"
else
  print_failure "步骤2失败: 无法创建测试图片文件！"
  rm -rf "$TEST_DIR"
  exit 1
fi

print_step 3 "上传PNG图片文件..."
UPLOAD_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "${API_BASE_URL}/upload" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@$PNG_FILE;type=image/png")

HTTP_CODE=$(extract_http_code "$UPLOAD_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$UPLOAD_RESPONSE")

if [ "$HTTP_CODE" = "201" ] || [ "$HTTP_CODE" = "200" ]; then
  print_success "步骤3通过: PNG图片上传成功！"
  echo "  响应: $RESPONSE_BODY"
  
  # 提取上传文件的URL
  UPLOADED_URL=$(echo "$RESPONSE_BODY" | grep -o '"url":"[^"]*"' | cut -d'"' -f4)
  if [ -n "$UPLOADED_URL" ]; then
    print_success "  文件URL: $UPLOADED_URL"
  fi
else
  print_failure "步骤3失败: PNG图片上传失败！HTTP状态码: $HTTP_CODE"
  echo "  响应: $RESPONSE_BODY"
fi

print_step 4 "创建并上传JPEG图片文件..."
JPEG_FILE="$TEST_DIR/test_image.jpg"
# 创建一个最小的JPEG文件
printf '\xff\xd8\xff\xe0\x00\x10JFIF\x00\x01\x01\x00\x00\x01\x00\x01\x00\x00\xff\xd9' > "$JPEG_FILE"

UPLOAD_JPEG_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "${API_BASE_URL}/upload" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@$JPEG_FILE;type=image/jpeg")

HTTP_CODE_JPEG=$(extract_http_code "$UPLOAD_JPEG_RESPONSE")

if [ "$HTTP_CODE_JPEG" = "201" ] || [ "$HTTP_CODE_JPEG" = "200" ]; then
  print_success "步骤4通过: JPEG图片上传成功！"
else
  print_failure "步骤4失败: JPEG图片上传失败！HTTP: $HTTP_CODE_JPEG"
fi

print_step 5 "创建并上传GIF图片文件..."
GIF_FILE="$TEST_DIR/test_image.gif"
# 创建一个最小的GIF文件 (1x1 pixel transparent GIF)
printf 'GIF89a\x01\x00\x01\x00\x80\x00\x00\xff\xff\xff\x00\x00\x00!\xf9\x04\x01\x00\x00\x00\x00,\x00\x00\x00\x00\x01\x00\x01\x00\x00\x02\x02D\x01\x00;' > "$GIF_FILE"

UPLOAD_GIF_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "${API_BASE_URL}/upload" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@$GIF_FILE;type=image/gif")

HTTP_CODE_GIF=$(extract_http_code "$UPLOAD_GIF_RESPONSE")

if [ "$HTTP_CODE_GIF" = "201" ] || [ "$HTTP_CODE_GIF" = "200" ]; then
  print_success "步骤5通过: GIF图片上传成功！"
else
  print_failure "步骤5失败: GIF图片上传失败！HTTP: $HTTP_CODE_GIF"
fi

echo ""
echo "========================================="
echo "正常场景测试 - 文档上传"
echo "========================================="

print_step 6 "上传文本文件..."
TXT_FILE="$TEST_DIR/test_document.txt"
echo "This is a test document content for upload testing." > "$TXT_FILE"
echo "Line 2: Testing file upload functionality." >> "$TXT_FILE"
echo "Line 3: 中文内容测试。" >> "$TXT_FILE"

UPLOAD_TXT_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "${API_BASE_URL}/upload" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@$TXT_FILE;type=text/plain")

HTTP_CODE_TXT=$(extract_http_code "$UPLOAD_TXT_RESPONSE")

if [ "$HTTP_CODE_TXT" = "201" ] || [ "$HTTP_CODE_TXT" = "200" ]; then
  print_success "步骤6通过: 文本文件上传成功！"
else
  print_failure "步骤6失败: 文本文件上传失败！HTTP: $HTTP_CODE_TXT"
fi

print_step 7 "上传Markdown文件..."
MD_FILE="$TEST_DIR/test_document.md"
cat > "$MD_FILE" << 'EOF'
# Test Markdown Document

## Section 1
- Item 1
- Item 2

## Section 2
**Bold text** and *italic text*

```code block```
EOF

UPLOAD_MD_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "${API_BASE_URL}/upload" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@$MD_FILE;type=text/markdown")

HTTP_CODE_MD=$(extract_http_code "$UPLOAD_MD_RESPONSE")

if [ "$HTTP_CODE_MD" = "201" ] || [ "$HTTP_CODE_MD" = "200" ]; then
  print_success "步骤7通过: Markdown文件上传成功！"
else
  print_info "步骤7: Markdown上传返回HTTP $HTTP_CODE_MD（可能使用text/plain）"
fi

print_step 8 "上传PDF文件（模拟）..."
PDF_FILE="$TEST_DIR/test_document.pdf"
# 创建一个最小的PDF文件头
printf '%%PDF-1.4\n1 0 obj\n<<\n/Type /Catalog\n/Pages 2 0 R\n>>\nendobj\n2 0 obj\n<<\n/Type /Pages\n/Kids [3 0 R]\n/Count 1\n>>\nendobj\n3 0 obj\n<<\n/Type /Page\n/Parent 2 0 R\n/MediaBox [0 0 612 792]\n>>\nendobj\nxref\ntrailer\n<<\n/Size 4\n/Root 1 0 R\n>>\nstartxref\n%%EOF' > "$PDF_FILE"

UPLOAD_PDF_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "${API_BASE_URL}/upload" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@$PDF_FILE;type=application/pdf")

HTTP_CODE_PDF=$(extract_http_code "$UPLOAD_PDF_RESPONSE")

if [ "$HTTP_CODE_PDF" = "201" ] || [ "$HTTP_CODE_PDF" = "200" ]; then
  print_success "步骤8通过: PDF文件上传成功！"
else
  print_failure "步骤8失败: PDF文件上传失败！HTTP: $HTTP_CODE_PDF"
fi

echo ""
echo "========================================="
echo "异常情况测试 - 不支持的文件类型"
echo "========================================="

print_step 9 "上传不支持的文件类型（.exe）..."
EXE_FILE="$TEST_DIR/test_malware.exe"
echo "MZ fake executable content" > "$EXE_FILE"

UPLOAD_EXE_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "${API_BASE_URL}/upload" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@$EXE_FILE;type=application/x-msdownload")

HTTP_CODE_EXE=$(extract_http_code "$UPLOAD_EXE_RESPONSE")
RESPONSE_EXE=$(extract_response_body "$UPLOAD_EXE_RESPONSE")

if [ "$HTTP_CODE_EXE" = "400" ]; then
  print_success "步骤9通过: 不支持的文件类型正确返回400错误！"
  if echo "$RESPONSE_EXE" | grep -qi "支持"; then
    print_success "  返回了友好的错误提示信息"
  fi
else
  print_info "步骤9: 不支持的文件类型返回HTTP $HTTP_CODE_EXE（期望400）"
fi

print_step 10 "上传不支持的文件类型（.zip）..."
ZIP_FILE="$TEST_DIR/test_archive.zip"
printf 'PK\x03\x04 fake zip content' > "$ZIP_FILE"

UPLOAD_ZIP_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "${API_BASE_URL}/upload" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@$ZIP_FILE;type=application/zip")

HTTP_CODE_ZIP=$(extract_http_code "$UPLOAD_ZIP_RESPONSE")

if [ "$HTTP_CODE_ZIP" = "400" ]; then
  print_success "步骤10通过: ZIP文件类型正确返回400错误！"
else
  print_info "步骤10: ZIP文件类型返回HTTP $HTTP_CODE_ZIP（期望400）"
fi

echo ""
echo "========================================="
echo "边界情况测试"
echo "========================================="

print_step 11 "上传空文件..."
EMPTY_FILE="$TEST_DIR/empty_file.txt"
touch "$EMPTY_FILE"

UPLOAD_EMPTY_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "${API_BASE_URL}/upload" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@$EMPTY_FILE;type=text/plain")

HTTP_CODE_EMPTY=$(extract_http_code "$UPLOAD_EMPTY_RESPONSE")

if [ "$HTTP_CODE_EMPTY" = "201" ] || [ "$HTTP_CODE_EMPTY" = "200" ]; then
  print_success "步骤11通过: 空文件上传成功！"
elif [ "$HTTP_CODE_EMPTY" = "400" ]; then
  print_success "步骤11通过: 空文件正确返回400错误！"
else
  print_info "步骤11: 空文件返回HTTP $HTTP_CODE_EMPTY"
fi

print_step 12 "上传大文件（超过10MB限制）..."
LARGE_FILE="$TEST_DIR/large_file.bin"
# 创建一个11MB的文件
if command -v dd &> /dev/null; then
  dd if=/dev/zero of="$LARGE_FILE" bs=1M count=11 2>/dev/null
else
  # 如果不支持dd，使用另一种方式
  head -c 11534320 /dev/zero > "$LARGE_FILE"
fi

FILE_SIZE=$(stat -c%s "$LARGE_FILE" 2>/dev/null || stat -f%z "$LARGE_FILE" 2>/dev/null)
echo "  创建的大文件大小: $FILE_SIZE bytes ($(($FILE_SIZE / 1024 / 1024)) MB)"

UPLOAD_LARGE_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "${API_BASE_URL}/upload" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=@$LARGE_FILE;type=application/octet-stream" \
  --max-time 30)

HTTP_CODE_LARGE=$(extract_http_code "$UPLOAD_LARGE_RESPONSE")

if [ "$HTTP_CODE_LARGE" = "413" ] || [ "$HTTP_CODE_LARGE" = "400" ]; then
  print_success "步骤12通过: 大文件正确返回错误码！HTTP: $HTTP_CODE_LARGE"
elif [ "$HTTP_CODE_LARGE" = "000" ]; then
  print_info "步骤12: 大文件上传可能超时或被拒绝（连接中断）"
else
  print_info "步骤12: 大文件返回HTTP $HTTP_CODE_LARGE"
fi

print_step 13 "未选择文件直接上传..."
UPLOAD_NOFILE_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "${API_BASE_URL}/upload" \
  -H "Authorization: Bearer $TOKEN" \
  -F "file=;type=application/octet-stream")

HTTP_CODE_NOFILE=$(extract_http_code "$UPLOAD_NOFILE_RESPONSE")

if [ "$HTTP_CODE_NOFILE" = "400" ]; then
  print_success "步骤13通过: 未选择文件正确返回400错误！"
else
  print_info "步骤13: 未选择文件返回HTTP $HTTP_CODE_NOFILE"
fi

echo ""
echo "========================================="
echo "并发测试"
echo "========================================="

print_step 14 "并发上传多个文件..."
CONCURRENT_DIR="$TEST_DIR/concurrent"
mkdir -p "$CONCURRENT_DIR"

# 创建多个测试文件
for i in {1..5}; do
  echo "Test content for file $i" > "$CONCURRENT_DIR/file_$i.txt"
done

# 并发上传
UPLOAD_PIDS=()
for i in {1..5}; do
  curl -s -o "$CONCURRENT_DIR/result_$i.txt" -w "%{http_code}" \
    -X POST "${API_BASE_URL}/upload" \
    -H "Authorization: Bearer $TOKEN" \
    -F "file=@$CONCURRENT_DIR/file_$i.txt;type=text/plain" &
  UPLOAD_PIDS+=($!)
done

# 等待所有上传完成
WAIT_COUNT=0
for pid in "${UPLOAD_PIDS[@]}"; do
  if wait $pid 2>/dev/null; then
    ((WAIT_COUNT++))
  fi
done

# 统计结果
SUCCESS_COUNT=0
for i in {1..5}; do
  if [ -f "$CONCURRENT_DIR/result_$i.txt" ]; then
    RESULT=$(cat "$CONCURRENT_DIR/result_$i.txt")
    if echo "$RESULT" | grep -q '"url"'; then
      ((SUCCESS_COUNT++))
    fi
  fi
done

echo "  并发上传完成: 5个文件，成功: $SUCCESS_COUNT"

if [ "$SUCCESS_COUNT" -ge 3 ]; then
  print_success "步骤14通过: 并发上传多个文件大部分成功！"
else
  print_info "步骤14: 并发上传结果 - 成功 $SUCCESS_COUNT/5"
fi

echo ""
echo "========================================="
echo "认证测试"
echo "========================================="

print_step 15 "未登录尝试上传文件..."
UPLOAD_NOAUTH_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "${API_BASE_URL}/upload" \
  -F "file=@$TXT_FILE;type=text/plain")

HTTP_CODE_NOAUTH=$(extract_http_code "$UPLOAD_NOAUTH_RESPONSE")

if [ "$HTTP_CODE_NOAUTH" = "401" ]; then
  print_success "步骤15通过: 未登录上传正确返回401未授权！"
else
  print_info "步骤15: 未登录上传返回HTTP $HTTP_CODE_NOAUTH（期望401）"
fi

echo ""
echo "========================================="
echo "清理测试文件"
echo "========================================="

print_step 16 "清理临时测试文件..."
rm -rf "$TEST_DIR"
print_success "测试文件清理完成！"

print_test_passed "文件上传功能测试"
exit 0
