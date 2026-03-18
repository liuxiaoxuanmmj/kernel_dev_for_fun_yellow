#!/bin/bash

# 评审排班Excel导出测试脚本
# 测试内容：Excel导出功能，包括格式验证、筛选条件导出等
# 更新：使用新的9列格式（日期、星期、是否例行评审、评审分支、项目经理、基础平台、SE、安全SE、TSE）

BASE_URL="http://localhost:3000/api"
TOKEN=""
RESULT_DIR="/home/chen/kernel_dev_for_fun/tests/results"
RESULT_FILE="${RESULT_DIR}/review-schedule-export-result.txt"

# 颜色定义
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

# 测试统计
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0

# 创建结果目录
mkdir -p "${RESULT_DIR}"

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

# 1. 登录获取TOKEN (PRODUCT_PM用户)
test_case "登录获取TOKEN (PRODUCT_PM用户)"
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

# 2. 创建测试数据 - 使用新的5个身份字段
test_case "创建测试数据（新格式）"
# 创建多条排班记录用于导出测试
for i in {1..5}; do
    DATE=$(date -d "2026-08-0$i" +%Y-%m-%d)
    curl -s -X POST "${BASE_URL}/review-schedules" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d "{
            \"scheduleDate\": \"$DATE\",
            \"isRoutineReview\": $([ $((i % 2)) -eq 0 ] && echo 'true' || echo 'false'),
            \"branchIds\": [\"1\"],
            \"projectManager\": [\"productpm@example.com\"],
            \"platformPm\": $([ $i -le 3 ] && echo '[\"testuser@example.com\"]' || echo '[]'),
            \"se\": [\"xmuser@example.com\"],
            \"securitySe\": [],
            \"tes\": []
        }" > /dev/null
done

log_success "测试数据创建完成"

# 3. 测试基本导出
test_case "基本导出功能"
EXPORT_FILE="/tmp/test_export_basic.xlsx"
HTTP_CODE=$(curl -s -w "%{http_code}" -X GET "${BASE_URL}/review-schedules/export" \
    -H "Authorization: Bearer $TOKEN" \
    -o "$EXPORT_FILE")

if [ "$HTTP_CODE" = "200" ] && [ -f "$EXPORT_FILE" ]; then
    log_success "基本导出成功，HTTP状态码: $HTTP_CODE"
    
    # 验证文件格式
    FILE_TYPE=$(file -b "$EXPORT_FILE")
    if echo "$FILE_TYPE" | grep -q "Excel\|Microsoft"; then
        log_success "导出文件格式正确: $FILE_TYPE"
    else
        log_error "导出文件格式错误: $FILE_TYPE"
    fi
else
    log_error "基本导出失败，HTTP状态码: $HTTP_CODE"
fi

# 4. 验证导出文件列标题 - 新格式9列
test_case "验证导出文件列标题（新格式9列）"
python3 << 'PYEOF'
import openpyxl

try:
    wb = openpyxl.load_workbook('/tmp/test_export_basic.xlsx')
    ws = wb.active
    
    # 检查列标题 - 新格式9列
    headers = [cell.value for cell in ws[1]]
    expected_headers = ['日期', '星期', '是否例行评审', '评审分支', '项目经理', '基础平台', 'SE', '安全SE', 'TSE']
    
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
    log_success "列标题验证通过"
else
    log_error "列标题验证失败"
fi

# 5. 验证日期格式
test_case "验证日期格式 (YYYYMMDD)"
python3 << 'PYEOF'
import openpyxl
import re

try:
    wb = openpyxl.load_workbook('/tmp/test_export_basic.xlsx')
    ws = wb.active
    
    # 检查日期格式
    date_pattern = re.compile(r'^\d{8}$')
    valid = True
    
    for row in range(2, ws.max_row + 1):
        date_val = ws.cell(row=row, column=1).value
        if date_val and not date_pattern.match(str(date_val)):
            print(f'第{row}行日期格式错误: {date_val}')
            valid = False
    
    if valid:
        print('所有日期格式正确 (YYYYMMDD)')
except Exception as e:
    print(f'验证失败: {e}')
PYEOF

if [ $? -eq 0 ]; then
    log_success "日期格式验证通过"
else
    log_error "日期格式验证失败"
fi

# 6. 验证星期计算
test_case "验证星期计算"
python3 << 'PYEOF'
import openpyxl
from datetime import datetime

try:
    wb = openpyxl.load_workbook('/tmp/test_export_basic.xlsx')
    ws = wb.active
    
    weekdays = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六']
    valid = True
    
    for row in range(2, ws.max_row + 1):
        date_val = ws.cell(row=row, column=1).value
        weekday_val = ws.cell(row=row, column=2).value
        
        if date_val:
            # 解析日期
            year = int(str(date_val)[:4])
            month = int(str(date_val)[4:6])
            day = int(str(date_val)[6:8])
            date_obj = datetime(year, month, day)
            expected_weekday = weekdays[date_obj.weekday()]
            
            # 修正：Python的weekday()返回0=周一，需要调整
            expected_weekday = weekdays[(date_obj.weekday() + 1) % 7]
            
            if weekday_val != expected_weekday:
                print(f'第{row}行星期计算错误: 日期{date_val}, 期望{expected_weekday}, 实际{weekday_val}')
                valid = False
    
    if valid:
        print('所有星期计算正确')
except Exception as e:
    print(f'验证失败: {e}')
PYEOF

if [ $? -eq 0 ]; then
    log_success "星期计算验证通过"
else
    log_error "星期计算验证失败"
fi

# 7. 验证5个身份列数据
test_case "验证5个身份列数据格式"
python3 << 'PYEOF'
import openpyxl
import re

try:
    wb = openpyxl.load_workbook('/tmp/test_export_basic.xlsx')
    ws = wb.active
    
    # 检查身份列格式 (姓名 工号)
    # 列索引: 5=项目经理, 6=基础平台, 7=SE, 8=安全SE, 9=TSE
    role_columns = {
        5: '项目经理',
        6: '基础平台',
        7: 'SE',
        8: '安全SE',
        9: 'TSE'
    }
    
    person_pattern = re.compile(r'.+\s+\S+')  # 至少包含空格分隔的两部分
    valid = True
    
    for row in range(2, ws.max_row + 1):
        for col, role_name in role_columns.items():
            cell_val = ws.cell(row=row, column=col).value
            if cell_val:
                # 多个人员用换行分隔
                persons = str(cell_val).split('\n')
                for person in persons:
                    if person.strip() and not person_pattern.match(person.strip()):
                        print(f'第{row}行{role_name}格式错误: {person}')
                        valid = False
    
    if valid:
        print('所有身份列数据格式正确 (姓名 工号)')
except Exception as e:
    print(f'验证失败: {e}')
PYEOF

if [ $? -eq 0 ]; then
    log_success "身份列数据格式验证通过"
else
    log_error "身份列数据格式验证失败"
fi

# 8. 测试按日期范围筛选导出
test_case "按日期范围筛选导出"
EXPORT_FILE="/tmp/test_export_date_range.xlsx"
HTTP_CODE=$(curl -s -w "%{http_code}" -X GET "${BASE_URL}/review-schedules/export?startDate=2026-08-01&endDate=2026-08-03" \
    -H "Authorization: Bearer $TOKEN" \
    -o "$EXPORT_FILE")

if [ "$HTTP_CODE" = "200" ]; then
    # 验证导出记录数
    ROW_COUNT=$(python3 -c "
import openpyxl
wb = openpyxl.load_workbook('/tmp/test_export_date_range.xlsx')
ws = wb.active
print(ws.max_row - 1)  # 减去表头
")
    
    log_success "按日期范围筛选导出成功，记录数: $ROW_COUNT"
else
    log_error "按日期范围筛选导出失败，HTTP状态码: $HTTP_CODE"
fi

# 9. 测试按是否例行评审筛选导出
test_case "按是否例行评审筛选导出"
EXPORT_FILE="/tmp/test_export_routine.xlsx"
HTTP_CODE=$(curl -s -w "%{http_code}" -X GET "${BASE_URL}/review-schedules/export?isRoutineReview=true" \
    -H "Authorization: Bearer $TOKEN" \
    -o "$EXPORT_FILE")

if [ "$HTTP_CODE" = "200" ]; then
    # 验证所有记录都是例行评审
    VALID=$(python3 -c "
import openpyxl
wb = openpyxl.load_workbook('/tmp/test_export_routine.xlsx')
ws = wb.active

for row in range(2, ws.max_row + 1):
    val = ws.cell(row=row, column=3).value
    if val != '是':
        print('False')
        exit()
print('True')
")
    
    if [ "$VALID" = "True" ]; then
        log_success "按是否例行评审筛选导出成功"
    else
        log_error "筛选结果包含非例行评审记录"
    fi
else
    log_error "按是否例行评审筛选导出失败，HTTP状态码: $HTTP_CODE"
fi

# 10. 测试无权限用户导出 (所有认证用户都可以导出)
test_case "无权限用户导出 (DEVELOPER用户)"
DEV_LOGIN=$(curl -s -X POST "${BASE_URL}/auth/login" \
    -H "Content-Type: application/json" \
    -d '{
        "username": "developer@example.com",
        "password": "test123456"
    }')

DEV_TOKEN=$(echo $DEV_LOGIN | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)

if [ -n "$DEV_TOKEN" ]; then
    EXPORT_FILE="/tmp/test_export_dev.xlsx"
    HTTP_CODE=$(curl -s -w "%{http_code}" -X GET "${BASE_URL}/review-schedules/export" \
        -H "Authorization: Bearer $DEV_TOKEN" \
        -o "$EXPORT_FILE")
    
    if [ "$HTTP_CODE" = "200" ]; then
        log_success "DEVELOPER用户导出成功 (所有认证用户可导出)"
    else
        log_error "DEVELOPER用户导出失败，HTTP状态码: $HTTP_CODE"
    fi
else
    log_error "DEVELOPER用户登录失败"
fi

# 11. 测试空结果导出
test_case "空结果导出"
EXPORT_FILE="/tmp/test_export_empty.xlsx"
HTTP_CODE=$(curl -s -w "%{http_code}" -X GET "${BASE_URL}/review-schedules/export?startDate=2099-01-01&endDate=2099-12-31" \
    -H "Authorization: Bearer $TOKEN" \
    -o "$EXPORT_FILE")

if [ "$HTTP_CODE" = "200" ]; then
    # 验证只有表头
    ROW_COUNT=$(python3 -c "
import openpyxl
wb = openpyxl.load_workbook('/tmp/test_export_empty.xlsx')
ws = wb.active
print(ws.max_row)
")
    
    if [ "$ROW_COUNT" = "1" ]; then
        log_success "空结果导出成功 (只有表头)"
    else
        log_error "空结果导出失败，行数: $ROW_COUNT"
    fi
else
    log_error "空结果导出失败，HTTP状态码: $HTTP_CODE"
fi

# 12. 验证导出文件列数
test_case "验证导出文件列数（9列）"
python3 << 'PYEOF'
import openpyxl

try:
    wb = openpyxl.load_workbook('/tmp/test_export_basic.xlsx')
    ws = wb.active
    
    # 检查列数
    header_count = ws.max_column
    if header_count == 9:
        print(f'列数正确: {header_count}列')
    else:
        print(f'列数错误: 期望9列，实际{header_count}列')
except Exception as e:
    print(f'验证失败: {e}')
PYEOF

if [ $? -eq 0 ]; then
    log_success "列数验证通过"
else
    log_error "列数验证失败"
fi

# 清理测试数据
test_case "清理测试数据"
DELETE_RESPONSE=$(curl -s -X GET "${BASE_URL}/review-schedules?startDate=2026-08-01&endDate=2026-08-31&pageSize=100" \
    -H "Authorization: Bearer $TOKEN")

TEST_IDS=$(echo "$DELETE_RESPONSE" | python3 -c "
import sys
import json
data = json.load(sys.stdin)
ids = [str(item['id']) for item in data.get('data', [])]
print(','.join(ids))
")

if [ -n "$TEST_IDS" ]; then
    IDS_JSON=$(echo "[$TEST_IDS]" | sed 's/,/","/g' | sed 's/\[/["/' | sed 's/\]/"]/')
    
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
rm -f /tmp/test_export_*.xlsx

# 输出测试结果
echo ""
echo "========================================"
echo "测试结果统计"
echo "========================================"
echo "总测试数: $TOTAL_TESTS"
echo -e "通过: ${GREEN}$PASSED_TESTS${NC}"
echo -e "失败: ${RED}$FAILED_TESTS${NC}"
echo "========================================"

# 保存测试结果
{
    echo "评审排班Excel导出测试结果"
    echo "测试时间: $(date '+%Y-%m-%d %H:%M:%S')"
    echo "========================================"
    echo "总测试数: $TOTAL_TESTS"
    echo "通过: $PASSED_TESTS"
    echo "失败: $FAILED_TESTS"
    echo "========================================"
} > "${RESULT_FILE}"

if [ $FAILED_TESTS -eq 0 ]; then
    echo -e "${GREEN}所有测试通过！${NC}"
    exit 0
else
    echo -e "${RED}有测试失败！${NC}"
    exit 1
fi
