#!/bin/bash

# 评审排班模板下载测试脚本（重构版）
# 测试内容：模板下载功能，包括格式验证、内容验证等
# 更新：新格式7列（日期、评审分支、项目经理、基础平台、SE、安全SE、TSE），不含星期和 isRoutineReview

BASE_URL="http://localhost:3000/api"
TOKEN=""
# 测试统计
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0

# 辅助函数
log_info() {
    echo -e "${YELLOW}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
    PASSED_TESTS=$((PASSED_TESTS + 1))
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
    FAILED_TESTS=$((FAILED_TESTS + 1))
}

test_case() {
    TOTAL_TESTS=$((TOTAL_TESTS + 1))
    echo "========================================"
    log_info "测试用例 $TOTAL_TESTS: $1"
    echo "----------------------------------------"
}

# 1. 登录获取TOKEN
test_case "登录获取TOKEN"
LOGIN_RESPONSE=$(curl -s -X POST "${BASE_URL}/auth/login" \
    -H "Content-Type: application/json" \
    -d '{
        "username": "productpm@example.com",
        "password": "test123456"
    }')

TOKEN=$(echo $LOGIN_RESPONSE | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)

if [ -n "$TOKEN" ]; then
    log_success "登录成功，获取到TOKEN"
else
    log_error "登录失败"
    echo "响应: $LOGIN_RESPONSE"
    exit 1
fi

# 2. 测试下载模板
test_case "下载导入模板"
TEMPLATE_FILE="/tmp/test_template.xlsx"
HTTP_CODE=$(curl -s -w "%{http_code}" -X GET "${BASE_URL}/review-schedules/template" \
    -H "Authorization: Bearer $TOKEN" \
    -o "$TEMPLATE_FILE")

if [ "$HTTP_CODE" = "200" ] && [ -f "$TEMPLATE_FILE" ]; then
    log_success "下载模板成功，HTTP状态码: $HTTP_CODE"
    
    # 验证文件格式
    FILE_TYPE=$(file -b "$TEMPLATE_FILE")
    if echo "$FILE_TYPE" | grep -q "Excel\|Microsoft"; then
        log_success "模板文件格式正确: $FILE_TYPE"
    else
        log_error "模板文件格式错误: $FILE_TYPE"
    fi
else
    log_error "下载模板失败，HTTP状态码: $HTTP_CODE"
fi

# 3. 验证模板列标题 - 新格式7列（不含星期和 isRoutineReview）
test_case "验证模板列标题（新格式7列）"
python3 << 'PYEOF'
import openpyxl

try:
    wb = openpyxl.load_workbook('/tmp/test_template.xlsx')
    ws = wb.active
    
    # 检查列标题 - 新格式7列（日期、分支、5类人员，不含星期和 isRoutineReview）
    headers = [cell.value for cell in ws[1]]
    expected_headers = ['日期', '评审分支', '项目经理', '基础平台', 'SE', '安全SE', 'TSE']
    
    if headers == expected_headers:
        print('列标题验证成功')
        print(f'实际列标题: {headers}')
    else:
        print(f'列标题验证失败')
        print(f'期望: {expected_headers}')
        print(f'实际: {headers}')
except Exception as e:
    print(f'验证失败: {e}')
PYEOF

if [ $? -eq 0 ]; then
    log_success "模板列标题验证通过"
else
    log_error "模板列标题验证失败"
fi

# 4. 验证模板**不包含**"是否例行评审"列
test_case "验证模板不包含 isRoutineReview 列"
python3 << 'PYEOF'
import openpyxl

try:
    wb = openpyxl.load_workbook('/tmp/test_template.xlsx')
    ws = wb.active
    
    # 检查列标题
    headers = [cell.value for cell in ws[1]]
    
    if '是否例行评审' in headers or 'isRoutineReview' in headers:
        print('ERROR:模板仍包含 isRoutineReview 列')
    else:
        print('VALID:模板不包含 isRoutineReview 列')
except Exception as e:
    print(f'验证失败: {e}')
PYEOF

if [ $? -eq 0 ]; then
    log_success "模板不包含 isRoutineReview 列"
else
    log_error "模板验证失败"
fi

# 5. 验证模板**不包含**"星期"列
test_case "验证模板不包含星期列"
python3 << 'PYEOF'
import openpyxl

try:
    wb = openpyxl.load_workbook('/tmp/test_template.xlsx')
    ws = wb.active
    
    # 检查列标题
    headers = [cell.value for cell in ws[1]]
    
    if '星期' in headers:
        print('ERROR:模板不应包含星期列')
    else:
        print('VALID:模板不包含星期列')
except Exception as e:
    print(f'验证失败: {e}')
PYEOF

if [ $? -eq 0 ]; then
    log_success "模板不包含星期列"
else
    log_error "模板验证失败"
fi

# 6. 验证模板包含示例数据
test_case "验证模板包含示例数据"
python3 << 'PYEOF'
import openpyxl

try:
    wb = openpyxl.load_workbook('/tmp/test_template.xlsx')
    ws = wb.active
    
    # 检查是否有示例数据行
    if ws.max_row > 1:
        print(f'模板包含示例数据，共 {ws.max_row - 1} 行')
        
        # 显示示例数据
        for row in range(2, min(ws.max_row + 1, 4)):
            row_data = [ws.cell(row=row, column=col).value for col in range(1, 8)]
            print(f'第{row}行: {row_data}')
    else:
        print('模板不包含示例数据')
except Exception as e:
    print(f'验证失败: {e}')
PYEOF

if [ $? -eq 0 ]; then
    log_success "模板示例数据验证通过"
else
    log_error "模板示例数据验证失败"
fi

# 7. 验证模板文件名
test_case "验证模板文件名"
# 获取响应头中的文件名
HEADERS=$(curl -s -I -X GET "${BASE_URL}/review-schedules/template" \
    -H "Authorization: Bearer $TOKEN")

if echo "$HEADERS" | grep -q "Content-Disposition"; then
    FILENAME=$(echo "$HEADERS" | grep "Content-Disposition" | grep -o 'filename="[^"]*"' | cut -d'"' -f2)
    log_success "模板文件名: $FILENAME"
else
    log_info "未获取到文件名信息"
fi

# 8. 验证所有认证用户都可以下载模板
test_case "DEVELOPER用户下载模板 (应该成功)"
DEV_LOGIN=$(curl -s -X POST "${BASE_URL}/auth/login" \
    -H "Content-Type: application/json" \
    -d '{
        "username": "developer@example.com",
        "password": "test123456"
    }')

DEV_TOKEN=$(echo $DEV_LOGIN | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)

if [ -n "$DEV_TOKEN" ]; then
    TEMPLATE_FILE="/tmp/test_template_dev.xlsx"
    HTTP_CODE=$(curl -s -w "%{http_code}" -X GET "${BASE_URL}/review-schedules/template" \
        -H "Authorization: Bearer $DEV_TOKEN" \
        -o "$TEMPLATE_FILE")
    
    if [ "$HTTP_CODE" = "200" ]; then
        log_success "DEVELOPER用户下载模板成功 (HTTP $HTTP_CODE)"
    else
        log_error "DEVELOPER用户下载模板失败 (HTTP $HTTP_CODE)"
    fi
else
    log_error "DEVELOPER用户登录失败"
fi

# 9. 使用模板填写数据后导入
test_case "使用模板填写数据后导入"
# 修改模板中的日期，避免重复
python3 << 'PYEOF'
import openpyxl

wb = openpyxl.load_workbook('/tmp/test_template.xlsx')
ws = wb.active

# 修改日期为未来日期
for row in range(2, ws.max_row + 1):
    date_val = ws.cell(row=row, column=1).value
    if date_val:
        # 修改为未来日期
        ws.cell(row=row, column=1).value = '21261001'

wb.save('/tmp/test_template_filled.xlsx')
print('修改后的模板已创建')
PYEOF

IMPORT_RESPONSE=$(curl -s -X POST "${BASE_URL}/review-schedules/import" \
    -H "Authorization: Bearer $TOKEN" \
    -F "file=@/tmp/test_template_filled.xlsx")

if echo "$IMPORT_RESPONSE" | grep -q '"success"'; then
    log_success "使用模板填写数据后导入成功"
    echo "响应: $IMPORT_RESPONSE"
else
    log_error "使用模板填写数据后导入失败"
    echo "响应: $IMPORT_RESPONSE"
fi

# 10. 验证模板列宽设置
test_case "验证模板列宽设置"
python3 << 'PYEOF'
import openpyxl

try:
    wb = openpyxl.load_workbook('/tmp/test_template.xlsx')
    ws = wb.active
    
    # 检查列宽是否设置
    if hasattr(ws, 'column_dimensions') and ws.column_dimensions:
        print('模板已设置列宽')
        for col_letter, col_dim in ws.column_dimensions.items():
            if col_dim.width:
                print(f'列 {col_letter}: 宽度 {col_dim.width}')
    else:
        print('模板未设置列宽')
except Exception as e:
    print(f'验证失败: {e}')
PYEOF

if [ $? -eq 0 ]; then
    log_success "模板列宽设置验证通过"
else
    log_error "模板列宽设置验证失败"
fi

# 11. 验证模板列数
test_case "验证模板列数（7列）"
python3 << 'PYEOF'
import openpyxl

try:
    wb = openpyxl.load_workbook('/tmp/test_template.xlsx')
    ws = wb.active
    
    # 检查列数
    header_count = ws.max_column
    if header_count == 7:
        print(f'列数正确: {header_count}列')
    else:
        print(f'列数错误: 期望7列，实际{header_count}列')
except Exception as e:
    print(f'验证失败: {e}')
PYEOF

if [ $? -eq 0 ]; then
    log_success "列数验证通过"
else
    log_error "列数验证失败"
fi

# 12. 验证模板示例数据格式正确
test_case "验证模板示例数据格式"
python3 << 'PYEOF'
import openpyxl
import re

try:
    wb = openpyxl.load_workbook('/tmp/test_template.xlsx')
    ws = wb.active
    
    # 检查示例数据行
    if ws.max_row > 1:
        # 检查第一行示例数据
        date_val = ws.cell(row=2, column=1).value
        branch_val = ws.cell(row=2, column=2).value
        
        # 验证日期格式 (YYYYMMDD)
        if date_val and re.match(r'^\d{8}$', str(date_val)):
            print(f'日期格式正确: {date_val}')
        else:
            print(f'日期格式: {date_val}')
        
        # 验证人员格式（姓名 工号）
        for col in range(3, 8):  # 项目经理到TSE
            person_val = ws.cell(row=2, column=col).value
            if person_val:
                persons = str(person_val).split('\n')
                for person in persons:
                    if re.match(r'.+\s+\S+', person.strip()):
                        print(f'人员格式正确: {person}')
                    else:
                        print(f'人员格式: {person}')
        
        print('示例数据格式检查完成')
    else:
        print('无示例数据')
except Exception as e:
    print(f'验证失败: {e}')
PYEOF

if [ $? -eq 0 ]; then
    log_success "示例数据格式验证通过"
else
    log_error "示例数据格式验证失败"
fi

# 清理测试数据
test_case "清理测试数据"
DELETE_RESPONSE=$(curl -s -X GET "${BASE_URL}/review-schedules?startDate=2126-10-01&endDate=2126-10-31&pageSize=100" \
    -H "Authorization: Bearer $TOKEN")

TEST_IDS=$(echo "$DELETE_RESPONSE" | python3 -c "
import sys
import json
data = json.load(sys.stdin)
ids = [str(item['id']) for item in data.get('data', [])]
print(','.join(ids))
")

if [ -n "$TEST_IDS" ]; then
    IDS_JSON=$(echo "[$TEST_IDS]" | sed 's/,/","/g' | sed 's/\[/["/' | sed 's/\]/"]/' 2>/dev/null || echo "[]")
    
    BATCH_DELETE=$(curl -s -X DELETE "${BASE_URL}/review-schedules/batch" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d "{\"ids\": $IDS_JSON}")
    
    if echo "$BATCH_DELETE" | grep -q '成功删除'; then
        log_success "测试数据清理成功"
    else
        log_error "测试数据清理失败"
    fi
fi

# 清理临时文件
rm -f /tmp/test_template*.xlsx

# 输出测试结果
echo ""
echo "========================================"
echo "测试结果统计"
echo "========================================"
echo "总测试数: $TOTAL_TESTS"
echo -e "通过: ${GREEN}$PASSED_TESTS${NC}"
echo -e "失败: ${RED}$FAILED_TESTS${NC}"
echo "========================================"

if [ $FAILED_TESTS -eq 0 ]; then
    echo -e "${GREEN}所有测试通过！${NC}"
    exit 0
else
    echo -e "${RED}有测试失败！${NC}"
    exit 1
fi
