#!/bin/bash

source "$(dirname "$0")/../common.sh"

print_header "测试用例: XM团队导入导出功能测试"

XM_TEST_USER_ID="xm_import_test_001"
XM_TEST_USERNAME="xmimporttest"
XM_TEST_PASSWORD="xmimport123456"
XM_TEST_EMAIL="xmimport@example.com"

print_step 1 "登录获取Token（ADMINISTRATOR）..."
LOGIN_RESPONSE=$(login_and_get_token)

if check_login_success "$LOGIN_RESPONSE"; then
  print_success "步骤1通过: ADMINISTRATOR登录成功！"
  ADMIN_TOKEN=$(extract_token "$LOGIN_RESPONSE")
else
  print_failure "步骤1失败: ADMINISTRATOR登录失败！"
  echo "登录响应: $LOGIN_RESPONSE"
  print_test_failed "XM团队导入导出功能测试"
  exit 1
fi

echo ""
print_step 2 "创建XM角色测试用户..."
CREATE_USER_RESPONSE=$(api_request_with_status "POST" "/users" "$ADMIN_TOKEN" \
  "{\"id\":\"$XM_TEST_USER_ID\",\"username\":\"$XM_TEST_USERNAME\",\"email\":\"$XM_TEST_EMAIL\",\"password\":\"$XM_TEST_PASSWORD\",\"role\":\"XM\"}")

HTTP_CODE=$(extract_http_code "$CREATE_USER_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$CREATE_USER_RESPONSE")

if [ "$HTTP_CODE" = "201" ] || [ "$HTTP_CODE" = "200" ]; then
  print_success "步骤2通过: XM用户创建成功！"
else
  print_failure "步骤2失败: XM用户创建失败！"
  echo "HTTP状态码: $HTTP_CODE"
  echo "响应内容: $RESPONSE_BODY"
fi

echo ""
print_step 3 "测试下载导入模板..."
TEMPLATE_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/xmteams/template" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -o /tmp/xmteam_template.xlsx)

HTTP_CODE=$(echo "$TEMPLATE_RESPONSE" | grep "HTTP_CODE:" | cut -d':' -f2)

if [ "$HTTP_CODE" = "200" ] && [ -f /tmp/xmteam_template.xlsx ]; then
  FILE_SIZE=$(stat -c%s /tmp/xmteam_template.xlsx 2>/dev/null || stat -f%z /tmp/xmteam_template.xlsx 2>/dev/null)
  if [ "$FILE_SIZE" -gt 0 ]; then
    print_success "步骤3通过: 下载导入模板成功！文件大小: ${FILE_SIZE}字节"
  else
    print_failure "步骤3失败: 模板文件为空！"
  fi
else
  print_failure "步骤3失败: 下载导入模板失败！"
  echo "HTTP状态码: $HTTP_CODE"
fi

echo ""
print_step 4 "测试导出功能（全部团队）..."
EXPORT_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/xmteams/export" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -o /tmp/xmteam_export_all.xlsx)

HTTP_CODE=$(echo "$EXPORT_RESPONSE" | grep "HTTP_CODE:" | cut -d':' -f2)

if [ "$HTTP_CODE" = "200" ] && [ -f /tmp/xmteam_export_all.xlsx ]; then
  FILE_SIZE=$(stat -c%s /tmp/xmteam_export_all.xlsx 2>/dev/null || stat -f%z /tmp/xmteam_export_all.xlsx 2>/dev/null)
  if [ "$FILE_SIZE" -gt 0 ]; then
    print_success "步骤4通过: 导出全部团队成功！文件大小: ${FILE_SIZE}字节"
  else
    print_failure "步骤4失败: 导出文件为空！"
  fi
else
  print_failure "步骤4失败: 导出失败！"
  echo "HTTP状态码: $HTTP_CODE"
fi

echo ""
print_step 5 "测试导出功能（仅有效团队）..."
EXPORT_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/xmteams/export?active=true" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -o /tmp/xmteam_export_active.xlsx)

HTTP_CODE=$(echo "$EXPORT_RESPONSE" | grep "HTTP_CODE:" | cut -d':' -f2)

if [ "$HTTP_CODE" = "200" ] && [ -f /tmp/xmteam_export_active.xlsx ]; then
  FILE_SIZE=$(stat -c%s /tmp/xmteam_export_active.xlsx 2>/dev/null || stat -f%z /tmp/xmteam_export_active.xlsx 2>/dev/null)
  if [ "$FILE_SIZE" -gt 0 ]; then
    print_success "步骤5通过: 导出有效团队成功！文件大小: ${FILE_SIZE}字节"
  else
    print_failure "步骤5失败: 导出文件为空！"
  fi
else
  print_failure "步骤5失败: 导出失败！"
  echo "HTTP状态码: $HTTP_CODE"
fi

echo ""
print_step 6 "创建测试Excel文件进行导入测试..."
cat > /tmp/create_test_excel.py << 'PYTHON_SCRIPT'
try:
    import openpyxl
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = 'XM团队'

    headers = ['团队名称', '团队XM', '描述']
    for col, header in enumerate(headers, start=1):
        ws.cell(row=1, column=col, value=header)

    test_data = [
        ['导入测试团队1', 'xmimporttest xm_import_test_001', '这是通过导入创建的团队1'],
        ['导入测试团队2', '', '这是通过导入创建的团队2，XM为空'],
        ['导入测试团队3', 'xmimporttest xm_import_test_001', ''],
    ]

    for row_idx, data in enumerate(test_data, start=2):
        for col_idx, value in enumerate(data, start=1):
            ws.cell(row=row_idx, column=col_idx, value=value)

    ws.column_dimensions['A'].width = 30
    ws.column_dimensions['B'].width = 25
    ws.column_dimensions['C'].width = 50

    wb.save('/tmp/xmteam_import_test.xlsx')
    print("测试Excel文件创建成功")
except Exception as e:
    print(f"Error: {e}")
    exit(1)
PYTHON_SCRIPT

python3 /tmp/create_test_excel.py
if [ $? -eq 0 ] && [ -f /tmp/xmteam_import_test.xlsx ]; then
  print_success "步骤6通过: 测试Excel文件创建成功！"
else
  print_failure "步骤6失败: 测试Excel文件创建失败！"
fi

echo ""
print_step 7 "测试正常导入功能..."
IMPORT_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "$API_BASE_URL/xmteams/import" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -F "file=@/tmp/xmteam_import_test.xlsx")

HTTP_CODE=$(echo "$IMPORT_RESPONSE" | grep "HTTP_CODE:" | cut -d':' -f2)
RESPONSE_BODY=$(echo "$IMPORT_RESPONSE" | grep -v "HTTP_CODE:")

if [ "$HTTP_CODE" = "201" ] || [ "$HTTP_CODE" = "200" ]; then
  SUCCESS=$(echo "$RESPONSE_BODY" | grep -o '"success":[^,}]*' | cut -d':' -f2)
  SUCCESS_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"successCount":[0-9]*' | cut -d':' -f2)
  FAILED_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"failedCount":[0-9]*' | cut -d':' -f2)
  
  if [ "$SUCCESS" = "true" ]; then
    print_success "步骤7通过: 导入成功！成功${SUCCESS_COUNT}条，失败${FAILED_COUNT}条"
  else
    print_failure "步骤7失败: 导入存在失败！成功${SUCCESS_COUNT}条，失败${FAILED_COUNT}条"
    echo "响应内容: $RESPONSE_BODY"
  fi
else
  print_failure "步骤7失败: 导入请求失败！"
  echo "HTTP状态码: $HTTP_CODE"
  echo "响应内容: $RESPONSE_BODY"
fi

echo ""
print_step 8 "验证导入的团队数据..."
VERIFY_RESPONSE=$(api_request_with_status "GET" "/xmteams?pageSize=100" "$ADMIN_TOKEN")

HTTP_CODE=$(extract_http_code "$VERIFY_RESPONSE")
RESPONSE_BODY=$(extract_response_body "$VERIFY_RESPONSE")

if [ "$HTTP_CODE" = "200" ]; then
  TEAM1_EXISTS=$(echo "$RESPONSE_BODY" | grep -c "导入测试团队1" || echo "0")
  TEAM2_EXISTS=$(echo "$RESPONSE_BODY" | grep -c "导入测试团队2" || echo "0")
  TEAM3_EXISTS=$(echo "$RESPONSE_BODY" | grep -c "导入测试团队3" || echo "0")
  
  if [ "$TEAM1_EXISTS" -gt 0 ] && [ "$TEAM2_EXISTS" -gt 0 ] && [ "$TEAM3_EXISTS" -gt 0 ]; then
    print_success "步骤8通过: 导入的团队数据验证成功！"
  else
    print_failure "步骤8失败: 部分团队未找到！团队1:${TEAM1_EXISTS}, 团队2:${TEAM2_EXISTS}, 团队3:${TEAM3_EXISTS}"
  fi
else
  print_failure "步骤8失败: 查询团队列表失败！"
fi

echo ""
print_step 9 "测试导入重复团队名称（应失败）..."
cat > /tmp/create_duplicate_excel.py << 'PYTHON_SCRIPT'
try:
    import openpyxl
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = 'XM团队'

    headers = ['团队名称', '团队XM', '描述']
    for col, header in enumerate(headers, start=1):
        ws.cell(row=1, column=col, value=header)

    test_data = [
        ['导入测试团队1', '', '尝试导入重复名称的团队'],
    ]

    for row_idx, data in enumerate(test_data, start=2):
        for col_idx, value in enumerate(data, start=1):
            ws.cell(row=row_idx, column=col_idx, value=value)

    wb.save('/tmp/xmteam_duplicate_test.xlsx')
except Exception as e:
    print(f"Error: {e}")
    exit(1)
PYTHON_SCRIPT

python3 /tmp/create_duplicate_excel.py

IMPORT_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "$API_BASE_URL/xmteams/import" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -F "file=@/tmp/xmteam_duplicate_test.xlsx")

HTTP_CODE=$(echo "$IMPORT_RESPONSE" | grep "HTTP_CODE:" | cut -d':' -f2)
RESPONSE_BODY=$(echo "$IMPORT_RESPONSE" | grep -v "HTTP_CODE:")

if [ "$HTTP_CODE" = "201" ] || [ "$HTTP_CODE" = "200" ]; then
  SUCCESS=$(echo "$RESPONSE_BODY" | grep -o '"success":[^,}]*' | cut -d':' -f2)
  FAILED_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"failedCount":[0-9]*' | cut -d':' -f2)
  
  if [ "$SUCCESS" = "false" ] && [ "$FAILED_COUNT" -gt 0 ]; then
    print_success "步骤9通过: 重复名称检测成功！失败${FAILED_COUNT}条"
  else
    print_failure "步骤9失败: 重复名称检测失败！"
    echo "响应内容: $RESPONSE_BODY"
  fi
else
  print_failure "步骤9失败: 导入请求失败！"
  echo "HTTP状态码: $HTTP_CODE"
fi

echo ""
print_step 10 "测试导入空团队名称（应失败）..."
cat > /tmp/create_empty_name_excel.py << 'PYTHON_SCRIPT'
try:
    import openpyxl
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = 'XM团队'

    headers = ['团队名称', '团队XM', '描述']
    for col, header in enumerate(headers, start=1):
        ws.cell(row=1, column=col, value=header)

    test_data = [
        ['', '', '团队名称为空'],
    ]

    for row_idx, data in enumerate(test_data, start=2):
        for col_idx, value in enumerate(data, start=1):
            ws.cell(row=row_idx, column=col_idx, value=value)

    wb.save('/tmp/xmteam_empty_name_test.xlsx')
except Exception as e:
    print(f"Error: {e}")
    exit(1)
PYTHON_SCRIPT

python3 /tmp/create_empty_name_excel.py

IMPORT_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "$API_BASE_URL/xmteams/import" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -F "file=@/tmp/xmteam_empty_name_test.xlsx")

HTTP_CODE=$(echo "$IMPORT_RESPONSE" | grep "HTTP_CODE:" | cut -d':' -f2)
RESPONSE_BODY=$(echo "$IMPORT_RESPONSE" | grep -v "HTTP_CODE:")

if [ "$HTTP_CODE" = "201" ] || [ "$HTTP_CODE" = "200" ]; then
  SUCCESS=$(echo "$RESPONSE_BODY" | grep -o '"success":[^,}]*' | cut -d':' -f2)
  FAILED_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"failedCount":[0-9]*' | cut -d':' -f2)
  
  if [ "$SUCCESS" = "false" ] && [ "$FAILED_COUNT" -gt 0 ]; then
    print_success "步骤10通过: 空名称检测成功！失败${FAILED_COUNT}条"
  else
    print_failure "步骤10失败: 空名称检测失败！"
    echo "响应内容: $RESPONSE_BODY"
  fi
else
  print_failure "步骤10失败: 导入请求失败！"
  echo "HTTP状态码: $HTTP_CODE"
fi

echo ""
print_step 11 "测试导入不存在的XM用户（应失败）..."
cat > /tmp/create_invalid_xm_excel.py << 'PYTHON_SCRIPT'
try:
    import openpyxl
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = 'XM团队'

    headers = ['团队名称', '团队XM', '描述']
    for col, header in enumerate(headers, start=1):
        ws.cell(row=1, column=col, value=header)

    test_data = [
        ['无效XM测试团队', '不存在的用户 INVALID_USER_999', 'XM用户不存在'],
    ]

    for row_idx, data in enumerate(test_data, start=2):
        for col_idx, value in enumerate(data, start=1):
            ws.cell(row=row_idx, column=col_idx, value=value)

    wb.save('/tmp/xmteam_invalid_xm_test.xlsx')
except Exception as e:
    print(f"Error: {e}")
    exit(1)
PYTHON_SCRIPT

python3 /tmp/create_invalid_xm_excel.py

IMPORT_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "$API_BASE_URL/xmteams/import" \
  -H "Authorization: Bearer $ADMIN_TOKEN" \
  -F "file=@/tmp/xmteam_invalid_xm_test.xlsx")

HTTP_CODE=$(echo "$IMPORT_RESPONSE" | grep "HTTP_CODE:" | cut -d':' -f2)
RESPONSE_BODY=$(echo "$IMPORT_RESPONSE" | grep -v "HTTP_CODE:")

if [ "$HTTP_CODE" = "201" ] || [ "$HTTP_CODE" = "200" ]; then
  SUCCESS=$(echo "$RESPONSE_BODY" | grep -o '"success":[^,}]*' | cut -d':' -f2)
  FAILED_COUNT=$(echo "$RESPONSE_BODY" | grep -o '"failedCount":[0-9]*' | cut -d':' -f2)
  
  if [ "$SUCCESS" = "false" ] && [ "$FAILED_COUNT" -gt 0 ]; then
    print_success "步骤11通过: 不存在的XM用户检测成功！失败${FAILED_COUNT}条"
  else
    print_failure "步骤11失败: 不存在的XM用户检测失败！"
    echo "响应内容: $RESPONSE_BODY"
  fi
else
  print_failure "步骤11失败: 导入请求失败！"
  echo "HTTP状态码: $HTTP_CODE"
fi

echo ""
print_step 12 "测试DEVELOPER用户无权限导入..."
DEVELOPER_LOGIN_RESPONSE=$(curl -s -X POST "$API_BASE_URL/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"developer@example.com","password":"test123456"}')

if echo "$DEVELOPER_LOGIN_RESPONSE" | grep -q "access_token"; then
  DEVELOPER_TOKEN=$(echo "$DEVELOPER_LOGIN_RESPONSE" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
  
  IMPORT_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "$API_BASE_URL/xmteams/import" \
    -H "Authorization: Bearer $DEVELOPER_TOKEN" \
    -F "file=@/tmp/xmteam_import_test.xlsx")
  
  HTTP_CODE=$(echo "$IMPORT_RESPONSE" | grep "HTTP_CODE:" | cut -d':' -f2)
  
  if [ "$HTTP_CODE" = "403" ]; then
    print_success "步骤12通过: DEVELOPER用户无权限导入（返回403）！"
  else
    print_failure "步骤12失败: 权限校验失败！HTTP状态码: $HTTP_CODE"
  fi
else
  print_failure "步骤12跳过: DEVELOPER用户登录失败"
fi

echo ""
print_step 13 "测试DEVELOPER用户可以导出..."
if [ -n "$DEVELOPER_TOKEN" ]; then
  EXPORT_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/xmteams/export" \
    -H "Authorization: Bearer $DEVELOPER_TOKEN" \
    -o /tmp/xmteam_export_dev.xlsx)
  
  HTTP_CODE=$(echo "$EXPORT_RESPONSE" | grep "HTTP_CODE:" | cut -d':' -f2)
  
  if [ "$HTTP_CODE" = "200" ]; then
    print_success "步骤13通过: DEVELOPER用户可以导出！"
  else
    print_failure "步骤13失败: DEVELOPER用户导出失败！HTTP状态码: $HTTP_CODE"
  fi
else
  print_failure "步骤13跳过: DEVELOPER用户未登录"
fi

echo ""
print_step 14 "测试DEVELOPER用户可以下载模板..."
if [ -n "$DEVELOPER_TOKEN" ]; then
  TEMPLATE_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/xmteams/template" \
    -H "Authorization: Bearer $DEVELOPER_TOKEN" \
    -o /tmp/xmteam_template_dev.xlsx)
  
  HTTP_CODE=$(echo "$TEMPLATE_RESPONSE" | grep "HTTP_CODE:" | cut -d':' -f2)
  
  if [ "$HTTP_CODE" = "200" ]; then
    print_success "步骤14通过: DEVELOPER用户可以下载模板！"
  else
    print_failure "步骤14失败: DEVELOPER用户下载模板失败！HTTP状态码: $HTTP_CODE"
  fi
else
  print_failure "步骤14跳过: DEVELOPER用户未登录"
fi

echo ""
print_step 15 "清理测试数据..."
LIST_RESPONSE=$(api_request_with_status "GET" "/xmteams?pageSize=100" "$ADMIN_TOKEN")
RESPONSE_BODY=$(extract_response_body "$LIST_RESPONSE")

TEAM_IDS=$(echo "$RESPONSE_BODY" | grep -o '"id":"[0-9]*"' | grep -o '[0-9]*' | head -20)

for TEAM_ID in $TEAM_IDS; do
  TEAM_NAME=$(echo "$RESPONSE_BODY" | grep -A1 "\"id\":\"$TEAM_ID\"" | grep -o '"name":"[^"]*"' | cut -d'"' -f4)
  if [[ "$TEAM_NAME" == *"导入测试"* ]]; then
    DELETE_RESPONSE=$(api_request_with_status "DELETE" "/xmteams/$TEAM_ID" "$ADMIN_TOKEN")
  fi
done

DELETE_USER_RESPONSE=$(api_request_with_status "DELETE" "/users/$XM_TEST_USER_ID" "$ADMIN_TOKEN")
HTTP_CODE=$(extract_http_code "$DELETE_USER_RESPONSE")

if [ "$HTTP_CODE" = "200" ] || [ "$HTTP_CODE" = "204" ] || [ "$HTTP_CODE" = "404" ]; then
  print_success "步骤15通过: 测试数据清理成功！"
else
  print_failure "步骤15失败: 测试数据清理失败！"
  echo "HTTP状态码: $HTTP_CODE"
fi

rm -f /tmp/xmteam_*.xlsx /tmp/create_*.py

print_test_passed "XM团队导入导出功能测试"
exit 0
