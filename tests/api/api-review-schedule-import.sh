#!/bin/bash

# 评审排班Excel导入测试脚本（重构版）
# 测试内容：Excel导入功能，包括日期重复检测、多分支/人员解析、格式验证等
# 更新：新格式7列（日期、评审分支、项目经理、基础平台、SE、安全SE、TSE），移除 isRoutineReview，5类人员必填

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

# 生成基准日期（100年以后，约36500天）
BASE_DATE_100Y=$(date -d "+36500 days" +%Y%m%d)

# 辅助函数：计算日期偏移（正确处理跨月跨年）
date_offset() {
    local base_date=$1
    local offset=$2
    date -d "${base_date:0:4}-${base_date:4:2}-${base_date:6:8} + $offset days" +%Y%m%d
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

# 2. 测试正常导入 - 单个分支单个人员（新格式7列）
test_case "正常导入 - 单个分支单个人员（新格式7列）"
DYNAMIC_DATE_1=$(date_offset $BASE_DATE_100Y 1)
python3 << PYEOF
import openpyxl

# 创建Excel文件 - 新格式7列（移除 isRoutineReview）
wb = openpyxl.Workbook()
ws = wb.active
ws.append(['日期', '评审分支', '项目经理', '基础平台', 'SE', '安全SE', 'TSE'])
ws.append(['${DYNAMIC_DATE_1}', 'hione_dev', 'productpm PRODUCTPM001', 'TEST001 testuser', 'xmuser XMUSER001', 'developuser DEVELOPER001', 'pluser PLUSER001'])

wb.save('/tmp/test_import_single.xlsx')
print('Excel文件已创建')
PYEOF

IMPORT_RESPONSE=$(curl -s -X POST "${BASE_URL}/review-schedules/import" \
    -H "Authorization: Bearer $TOKEN" \
    -F "file=@/tmp/test_import_single.xlsx")

if echo "$IMPORT_RESPONSE" | grep -q '"successCount":1'; then
    log_success "单个分支单个人员导入成功"
    echo "响应: $IMPORT_RESPONSE"
else
    log_error "单个分支单个人员导入失败"
    echo "响应: $IMPORT_RESPONSE"
fi

# 3. 测试多个分支导入 (单元格内换行)
test_case "多个分支导入 (单元格内换行)"
DYNAMIC_DATE_2=$(date_offset $BASE_DATE_100Y 2)
python3 << PYEOF
import openpyxl

wb = openpyxl.Workbook()
ws = wb.active
ws.append(['日期', '评审分支', '项目经理', '基础平台', 'SE', '安全SE', 'TSE'])
# 多个分支用换行分隔
ws.append(['${DYNAMIC_DATE_2}', 'hione_dev\nhione_main', 'productpm PRODUCTPM001', 'TEST001 testuser', 'xmuser XMUSER001', 'developuser DEVELOPER001', 'pluser PLUSER001'])

wb.save('/tmp/test_import_multi_branch.xlsx')
print('Excel文件已创建')
PYEOF

IMPORT_RESPONSE=$(curl -s -X POST "${BASE_URL}/review-schedules/import" \
    -H "Authorization: Bearer $TOKEN" \
    -F "file=@/tmp/test_import_multi_branch.xlsx")

if echo "$IMPORT_RESPONSE" | grep -q '"successCount":1'; then
    log_success "多个分支导入成功"
    echo "响应: $IMPORT_RESPONSE"
else
    log_error "多个分支导入失败"
    echo "响应: $IMPORT_RESPONSE"
fi

# 4. 测试多个身份人员导入 (单元格内换行)
test_case "多个身份人员导入 (单元格内换行)"
DYNAMIC_DATE_3=$(date_offset $BASE_DATE_100Y 3)
python3 << PYEOF
import openpyxl

wb = openpyxl.Workbook()
ws = wb.active
ws.append(['日期', '评审分支', '项目经理', '基础平台', 'SE', '安全SE', 'TSE'])
ws.append(['${DYNAMIC_DATE_3}', 'hione_dev', 'productpm PRODUCTPM001\nTEST001 testuser', 'platformpm PLATFORMPM001', 'seuser SEUSER001', 'securityse SECURITYSE001', 'tse TSE001'])

wb.save('/tmp/test_import_multi_person.xlsx')
print('Excel文件已创建')
PYEOF

IMPORT_RESPONSE=$(curl -s -X POST "${BASE_URL}/review-schedules/import" \
    -H "Authorization: Bearer $TOKEN" \
    -F "file=@/tmp/test_import_multi_person.xlsx")

if echo "$IMPORT_RESPONSE" | grep -q '"successCount":1'; then
    log_success "多个身份人员导入成功"
    echo "响应: $IMPORT_RESPONSE"
else
    log_error "多个身份人员导入失败"
    echo "响应: $IMPORT_RESPONSE"
fi

# 5. 测试导入含"星期"列的文件（8列格式）
test_case "导入含星期列的文件（8列格式，应自动跳过）"
DYNAMIC_DATE_4=$(date_offset $BASE_DATE_100Y 4)
python3 << PYEOF
import openpyxl

wb = openpyxl.Workbook()
ws = wb.active
# 8列表头含星期
ws.append(['日期', '星期', '评审分支', '项目经理', '基础平台', 'SE', '安全SE', 'TSE'])
ws.append(['${DYNAMIC_DATE_4}', '星期一', 'hione_dev', 'productpm PRODUCTPM001', 'TEST001 testuser', 'xmuser XMUSER001', 'developuser DEVELOPER001', 'pluser PLUSER001'])

wb.save('/tmp/test_import_with_weekday.xlsx')
print('Excel文件已创建')
PYEOF

IMPORT_RESPONSE=$(curl -s -X POST "${BASE_URL}/review-schedules/import" \
    -H "Authorization: Bearer $TOKEN" \
    -F "file=@/tmp/test_import_with_weekday.xlsx")

if echo "$IMPORT_RESPONSE" | grep -q '"successCount":1'; then
    log_success "含星期列的文件导入成功（自动识别并跳过）"
    echo "响应: $IMPORT_RESPONSE"
else
    log_error "含星期列的文件导入失败"
    echo "响应: $IMPORT_RESPONSE"
fi

# 6. 测试所有身份字段都为空 - 应该失败（5类人员必填）
test_case "所有身份字段都为空 - 应该失败（5类人员必填）"
DYNAMIC_DATE_5=$(date_offset $BASE_DATE_100Y 5)
python3 << PYEOF
import openpyxl

wb = openpyxl.Workbook()
ws = wb.active
ws.append(['日期', '评审分支', '项目经理', '基础平台', 'SE', '安全SE', 'TSE'])
# 所有身份字段都为空
ws.append(['${DYNAMIC_DATE_5}', '', '', '', '', '', ''])

wb.save('/tmp/test_import_no_roles.xlsx')
print('Excel文件已创建')
PYEOF

IMPORT_RESPONSE=$(curl -s -X POST "${BASE_URL}/review-schedules/import" \
    -H "Authorization: Bearer $TOKEN" \
    -F "file=@/tmp/test_import_no_roles.xlsx")

if echo "$IMPORT_RESPONSE" | grep -q '错误\|失败\|error\|Error'; then
    log_success "所有身份字段为空导入失败（符合预期）"
    echo "响应: $IMPORT_RESPONSE"
else
    log_error "所有身份字段为空应该导入失败"
    echo "响应: $IMPORT_RESPONSE"
fi

# 7. 测试部分身份字段为空 - 应该失败
test_case "部分身份字段为空（缺少SE） - 应该失败"
DYNAMIC_DATE_6=$(date_offset $BASE_DATE_100Y 6)
python3 << PYEOF
import openpyxl

wb = openpyxl.Workbook()
ws = wb.active
ws.append(['日期', '评审分支', '项目经理', '基础平台', 'SE', '安全SE', 'TSE'])
# 缺少SE字段（第5列）
ws.append(['${DYNAMIC_DATE_6}', 'hione_dev', 'productpm PRODUCTPM001', 'TEST001 testuser', '', 'developuser DEVELOPER001', 'pluser PLUSER001'])

wb.save('/tmp/test_import_partial_roles.xlsx')
print('Excel文件已创建')
PYEOF

IMPORT_RESPONSE=$(curl -s -X POST "${BASE_URL}/review-schedules/import" \
    -H "Authorization: Bearer $TOKEN" \
    -F "file=@/tmp/test_import_partial_roles.xlsx")

if echo "$IMPORT_RESPONSE" | grep -q '错误\|失败\|error\|Error'; then
    log_success "部分身份字段为空导入失败（符合预期）"
    echo "响应: $IMPORT_RESPONSE"
else
    log_error "部分身份字段为空应该导入失败"
    echo "响应: $IMPORT_RESPONSE"
fi

# 8. 测试Excel内日期重复
test_case "Excel内日期重复检测"
DYNAMIC_DATE_7=$(date_offset $BASE_DATE_100Y 7)
python3 << PYEOF
import openpyxl

wb = openpyxl.Workbook()
ws = wb.active
ws.append(['日期', '评审分支', '项目经理', '基础平台', 'SE', '安全SE', 'TSE'])
# 两行相同日期
ws.append(['${DYNAMIC_DATE_7}', 'hione_dev', 'productpm PRODUCTPM001', 'TEST001 testuser', 'xmuser XMUSER001', 'developuser DEVELOPER001', 'pluser PLUSER001'])
ws.append(['${DYNAMIC_DATE_7}', 'hione_main', 'productpm PRODUCTPM001', 'testuser TESTUSER001', 'xmuser XMUSER001', 'developer DEVELOPER001', 'pluser PLUSER001'])

wb.save('/tmp/test_import_duplicate_excel.xlsx')
print('Excel文件已创建')
PYEOF

IMPORT_RESPONSE=$(curl -s -X POST "${BASE_URL}/review-schedules/import" \
    -H "Authorization: Bearer $TOKEN" \
    -F "file=@/tmp/test_import_duplicate_excel.xlsx")

if echo "$IMPORT_RESPONSE" | grep -q 'Excel文件内日期重复'; then
    log_success "Excel内日期重复检测成功"
    echo "响应: $IMPORT_RESPONSE"
else
    log_error "Excel内日期重复检测失败"
    echo "响应: $IMPORT_RESPONSE"
fi

# 9. 测试数据库日期重复
test_case "数据库日期重复检测"
DYNAMIC_DATE_8=$(date_offset $BASE_DATE_100Y 8)
# 先创建一条排班记录，用于后续重复检测
CREATE_SCHEDULE_RESPONSE=$(curl -s -X POST "${BASE_URL}/review-schedules" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d "{
        \"scheduleDate\": \"${DYNAMIC_DATE_8:0:4}-${DYNAMIC_DATE_8:4:2}-${DYNAMIC_DATE_8:6:2}\",
        \"branchIds\": [\"1\"],
        \"projectManager\": [\"productpm@example.com\"],
        \"platformPm\": [\"testuser@example.com\"],
        \"se\": [\"xmuser@example.com\"],
        \"securitySe\": [\"developer@example.com\"],
        \"tes\": [\"pluser@example.com\"]
    }")

if echo "$CREATE_SCHEDULE_RESPONSE" | grep -q '"id"'; then
    log_info "已创建测试排班记录，日期: $DYNAMIC_DATE_8"
else
    log_error "创建测试排班记录失败"
    echo "响应: $CREATE_SCHEDULE_RESPONSE"
fi

python3 << PYEOF
import openpyxl

wb = openpyxl.Workbook()
ws = wb.active
ws.append(['日期', '评审分支', '项目经理', '基础平台', 'SE', '安全SE', 'TSE'])
# 使用刚创建的日期
ws.append(['${DYNAMIC_DATE_8}', 'hione_main', 'productpm PRODUCTPM001', 'testuser TESTUSER001', 'xmuser XMUSER001', 'developer DEVELOPER001', 'pluser PLUSER001'])

wb.save('/tmp/test_import_duplicate_db.xlsx')
print('Excel文件已创建')
PYEOF

IMPORT_RESPONSE=$(curl -s -X POST "${BASE_URL}/review-schedules/import" \
    -H "Authorization: Bearer $TOKEN" \
    -F "file=@/tmp/test_import_duplicate_db.xlsx")

if echo "$IMPORT_RESPONSE" | grep -q '数据库中已存在该日期的排班'; then
    log_success "数据库日期重复检测成功"
    echo "响应: $IMPORT_RESPONSE"
else
    log_error "数据库日期重复检测失败"
    echo "响应: $IMPORT_RESPONSE"
fi

# 10. 测试日期格式错误
test_case "日期格式错误检测"
DYNAMIC_DATE_9=$((BASE_DATE_100Y + 9))
# 格式化为 YYYY-MM-DD（错误格式）
DYNAMIC_DATE_9_FORMATTED="${DYNAMIC_DATE_9:0:4}-${DYNAMIC_DATE_9:4:2}-${DYNAMIC_DATE_9:6:2}"
python3 << PYEOF
import openpyxl

wb = openpyxl.Workbook()
ws = wb.active
ws.append(['日期', '评审分支', '项目经理', '基础平台', 'SE', '安全SE', 'TSE'])
# 错误日期格式
ws.append(['${DYNAMIC_DATE_9_FORMATTED}', 'hione_dev', 'productpm PRODUCTPM001', 'testuser TESTUSER001', 'xmuser XMUSER001', 'developer DEVELOPER001', 'pluser PLUSER001'])

wb.save('/tmp/test_import_date_format.xlsx')
print('Excel文件已创建')
PYEOF

IMPORT_RESPONSE=$(curl -s -X POST "${BASE_URL}/review-schedules/import" \
    -H "Authorization: Bearer $TOKEN" \
    -F "file=@/tmp/test_import_date_format.xlsx")

if echo "$IMPORT_RESPONSE" | grep -q '日期格式错误'; then
    log_success "日期格式错误检测成功"
    echo "响应: $IMPORT_RESPONSE"
else
    log_error "日期格式错误检测失败"
    echo "响应: $IMPORT_RESPONSE"
fi

# 11. 测试分支不存在
test_case "分支不存在检测"
DYNAMIC_DATE_10=$(date_offset $BASE_DATE_100Y 10)
python3 << PYEOF
import openpyxl

wb = openpyxl.Workbook()
ws = wb.active
ws.append(['日期', '评审分支', '项目经理', '基础平台', 'SE', '安全SE', 'TSE'])
# 不存在的分支
ws.append(['${DYNAMIC_DATE_10}', 'unknown_branch', 'productpm PRODUCTPM001', 'testuser TESTUSER001', 'xmuser XMUSER001', 'developer DEVELOPER001', 'pluser PLUSER001'])

wb.save('/tmp/test_import_branch_not_found.xlsx')
print('Excel文件已创建')
PYEOF

IMPORT_RESPONSE=$(curl -s -X POST "${BASE_URL}/review-schedules/import" \
    -H "Authorization: Bearer $TOKEN" \
    -F "file=@/tmp/test_import_branch_not_found.xlsx")

if echo "$IMPORT_RESPONSE" | grep -q '分支.*不存在'; then
    log_success "分支不存在检测成功"
    echo "响应: $IMPORT_RESPONSE"
else
    log_error "分支不存在检测失败"
    echo "响应: $IMPORT_RESPONSE"
fi

# 12. 测试用户不存在
test_case "用户不存在检测"
DYNAMIC_DATE_11=$(date_offset $BASE_DATE_100Y 11)
python3 << PYEOF
import openpyxl

wb = openpyxl.Workbook()
ws = wb.active
ws.append(['日期', '评审分支', '项目经理', '基础平台', 'SE', '安全SE', 'TSE'])
# 不存在的用户
ws.append(['${DYNAMIC_DATE_11}', 'hione_dev', 'nonexistent NONEXISTENT001', 'testuser TESTUSER001', 'xmuser XMUSER001', 'developer DEVELOPER001', 'pluser PLUSER001'])

wb.save('/tmp/test_import_user_not_found.xlsx')
print('Excel文件已创建')
PYEOF

IMPORT_RESPONSE=$(curl -s -X POST "${BASE_URL}/review-schedules/import" \
    -H "Authorization: Bearer $TOKEN" \
    -F "file=@/tmp/test_import_user_not_found.xlsx")

if echo "$IMPORT_RESPONSE" | grep -q '不存在'; then
    log_success "用户不存在检测成功"
    echo "响应: $IMPORT_RESPONSE"
else
    log_error "用户不存在检测失败"
    echo "响应: $IMPORT_RESPONSE"
fi

# 13. 测试导出文件直接导入 (自动跳过星期列)
test_case "导出文件直接导入 (自动跳过星期列)"
# 先导出一个文件
EXPORT_FILE="/tmp/test_export_for_import.xlsx"
curl -s -X GET "${BASE_URL}/review-schedules/export" \
    -H "Authorization: Bearer $TOKEN" \
    -o "$EXPORT_FILE"

# 修改导出文件中的日期，避免重复 - 使用正确的日期偏移计算
python3 << 'PYEOF'
import openpyxl
from datetime import datetime, timedelta

wb = openpyxl.load_workbook('/tmp/test_export_for_import.xlsx')
ws = wb.active

# 修改日期列，添加偏移避免重复
for row in range(2, ws.max_row + 1):
    date_val = ws.cell(row=row, column=1).value
    if date_val:
        try:
            # 解析日期并添加偏移
            date_obj = datetime.strptime(str(date_val), '%Y%m%d')
            new_date_obj = date_obj + timedelta(days=700)  # 添加700天偏移
            new_date = new_date_obj.strftime('%Y%m%d')
            ws.cell(row=row, column=1).value = new_date
        except ValueError:
            # 如果日期格式不对，跳过
            pass

wb.save('/tmp/test_export_modified.xlsx')
print('修改后的Excel文件已创建')
PYEOF

IMPORT_RESPONSE=$(curl -s -X POST "${BASE_URL}/review-schedules/import" \
    -H "Authorization: Bearer $TOKEN" \
    -F "file=@/tmp/test_export_modified.xlsx")

if echo "$IMPORT_RESPONSE" | grep -q '"success"'; then
    log_success "导出文件直接导入成功"
    echo "响应: $IMPORT_RESPONSE"
else
    log_error "导出文件直接导入失败"
    echo "响应: $IMPORT_RESPONSE"
fi

# 14. 测试空文件导入
test_case "空文件导入检测"
python3 << 'PYEOF'
import openpyxl

wb = openpyxl.Workbook()
ws = wb.active
# 只有表头，无数据 - 新格式7列
ws.append(['日期', '评审分支', '项目经理', '基础平台', 'SE', '安全SE', 'TSE'])

wb.save('/tmp/test_import_empty.xlsx')
print('Excel文件已创建')
PYEOF

IMPORT_RESPONSE=$(curl -s -X POST "${BASE_URL}/review-schedules/import" \
    -H "Authorization: Bearer $TOKEN" \
    -F "file=@/tmp/test_import_empty.xlsx")

if echo "$IMPORT_RESPONSE" | grep -q 'Excel文件无数据'; then
    log_success "空文件导入检测成功"
    echo "响应: $IMPORT_RESPONSE"
else
    log_error "空文件导入检测失败"
    echo "响应: $IMPORT_RESPONSE"
fi

# 15. 测试批量导入多条记录
test_case "批量导入多条记录"
BATCH_BASE_DATE=$(date_offset $BASE_DATE_100Y 800)
python3 << PYEOF
import openpyxl
from datetime import datetime, timedelta

wb = openpyxl.Workbook()
ws = wb.active
ws.append(['日期', '评审分支', '项目经理', '基础平台', 'SE', '安全SE', 'TSE'])

# 导入5条记录，使用正确的日期计算
base_date = datetime.strptime('${BATCH_BASE_DATE}', '%Y%m%d')
for i in range(5):
    date = (base_date + timedelta(days=i)).strftime('%Y%m%d')
    ws.append([date, 'hione_dev', 'productpm PRODUCTPM001', 'TEST001 testuser', 'xmuser XMUSER001', 'developuser DEVELOPER001', 'pluser PLUSER001'])

wb.save('/tmp/test_import_batch.xlsx')
print('Excel文件已创建')
PYEOF

IMPORT_RESPONSE=$(curl -s -X POST "${BASE_URL}/review-schedules/import" \
    -H "Authorization: Bearer $TOKEN" \
    -F "file=@/tmp/test_import_batch.xlsx")

if echo "$IMPORT_RESPONSE" | grep -q '"successCount":5'; then
    log_success "批量导入多条记录成功"
    echo "响应: $IMPORT_RESPONSE"
else
    log_error "批量导入多条记录失败"
    echo "响应: $IMPORT_RESPONSE"
fi

# 16. 测试旧格式8列（含 isRoutineReview）导入行为
test_case "旧格式8列（含isRoutineReview）导入 - 按新格式解析"
DYNAMIC_DATE_12=$(date_offset $BASE_DATE_100Y 12)
python3 << PYEOF
import openpyxl

wb = openpyxl.Workbook()
ws = wb.active
# 旧格式8列（含 isRoutineReview）
ws.append(['日期', '是否例行评审', '评审分支', '项目经理', '基础平台', 'SE', '安全SE', 'TSE'])
ws.append(['${DYNAMIC_DATE_12}', '是', 'hione_dev', 'productpm PRODUCTPM001', 'TEST001 testuser', 'xmuser XMUSER001', 'developuser DEVELOPER001', 'pluser PLUSER001'])

wb.save('/tmp/test_import_old_format.xlsx')
print('Excel文件已创建')
PYEOF

IMPORT_RESPONSE=$(curl -s -X POST "${BASE_URL}/review-schedules/import" \
    -H "Authorization: Bearer $TOKEN" \
    -F "file=@/tmp/test_import_old_format.xlsx")

# 旧格式导入应该失败，因为第2列会被解析为分支（"是"不是有效分支）
if echo "$IMPORT_RESPONSE" | grep -q '错误\|失败\|error\|Error'; then
    log_success "旧格式8列导入按新格式解析（检测到错误，符合预期）"
    echo "响应: $IMPORT_RESPONSE"
else
    log_info "旧格式8列导入结果（可能成功，第2列被解析为分支）"
    echo "响应: $IMPORT_RESPONSE"
fi

# 清理测试数据
test_case "清理测试数据"
# 计算清理日期范围（基于BASE_DATE_100Y，扩大到+1000天以覆盖批量导入测试）
CLEAN_START_DATE="${BASE_DATE_100Y:0:4}-${BASE_DATE_100Y:4:2}-${BASE_DATE_100Y:6:2}"
CLEAN_END_YEAR=$((BASE_DATE_100Y / 10000 + 3))
CLEAN_END_DATE="${CLEAN_END_YEAR}-${BASE_DATE_100Y:4:2}-${BASE_DATE_100Y:6:2}"

# 删除导入的测试数据
DELETE_RESPONSE=$(curl -s -X GET "${BASE_URL}/review-schedules?startDate=${CLEAN_START_DATE}&endDate=${CLEAN_END_DATE}&pageSize=100" \
    -H "Authorization: Bearer $TOKEN")

# 提取所有测试数据的ID
TEST_IDS=$(echo "$DELETE_RESPONSE" | python3 -c "
import sys
import json
data = json.load(sys.stdin)
ids = [str(item['id']) for item in data.get('data', [])]
print(','.join(ids))
")

if [ -n "$TEST_IDS" ]; then
    # 转换为JSON数组
    IDS_JSON=$(echo "[$TEST_IDS]" | sed 's/,/","/g' | sed 's/\[/["/' | sed 's/\]/"]/' 2>/dev/null || echo "[]")
    
    BATCH_DELETE=$(curl -s -X DELETE "${BASE_URL}/review-schedules/batch" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d "{\"ids\": $IDS_JSON}")
    
    if echo "$BATCH_DELETE" | grep -q '成功删除'; then
        log_success "测试数据清理成功"
        echo "响应: $BATCH_DELETE"
    else
        log_error "测试数据清理失败"
        echo "响应: $BATCH_DELETE"
    fi
else
    log_info "没有需要清理的测试数据"
fi

# 清理临时文件
rm -f /tmp/test_import_*.xlsx /tmp/test_export_*.xlsx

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
