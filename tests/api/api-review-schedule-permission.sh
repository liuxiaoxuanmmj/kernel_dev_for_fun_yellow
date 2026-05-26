#!/bin/bash

# 评审排班权限控制测试脚本（重构版）
# 测试内容：权限控制，只有PRODUCT_PM和ADMINISTRATOR可以增删改和导入
# 更新：移除 isRoutineReview 字段，5类人员全部必填

BASE_URL="http://localhost:3000/api"

# 颜色定义
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

# 测试统计
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0

# Token存储
ADMIN_TOKEN=""
PM_TOKEN=""
DEV_TOKEN=""
XM_TOKEN=""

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
BASE_DATE_100Y=$(date -d "+$((36500 + RANDOM % 1000)) days" +%Y%m%d)

# 辅助函数：计算日期偏移（正确处理跨月跨年）
date_offset() {
    local base_date=$1
    local offset=$2
    date -d "${base_date:0:4}-${base_date:4:2}-${base_date:6:8} + $offset days" +%Y%m%d
}

# 1. 登录各角色用户
test_case "登录ADMINISTRATOR用户"
ADMIN_LOGIN=$(curl -s -X POST "${BASE_URL}/auth/login" \
    -H "Content-Type: application/json" \
    -d '{
        "username": "testuser@example.com",
        "password": "test123456"
    }')

ADMIN_TOKEN=$(echo $ADMIN_LOGIN | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)

if [ -n "$ADMIN_TOKEN" ]; then
    log_success "ADMINISTRATOR登录成功"
else
    log_error "ADMINISTRATOR登录失败"
    echo "响应: $ADMIN_LOGIN"
fi

test_case "登录PRODUCT_PM用户"
PM_LOGIN=$(curl -s -X POST "${BASE_URL}/auth/login" \
    -H "Content-Type: application/json" \
    -d '{
        "username": "productpm@example.com",
        "password": "test123456"
    }')

PM_TOKEN=$(echo $PM_LOGIN | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)

if [ -n "$PM_TOKEN" ]; then
    log_success "PRODUCT_PM登录成功"
else
    log_error "PRODUCT_PM登录失败"
    echo "响应: $PM_LOGIN"
fi

test_case "登录DEVELOPER用户"
DEV_LOGIN=$(curl -s -X POST "${BASE_URL}/auth/login" \
    -H "Content-Type: application/json" \
    -d '{
        "username": "developer@example.com",
        "password": "test123456"
    }')

DEV_TOKEN=$(echo $DEV_LOGIN | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)

if [ -n "$DEV_TOKEN" ]; then
    log_success "DEVELOPER登录成功"
else
    log_error "DEVELOPER登录失败"
    echo "响应: $DEV_LOGIN"
fi

test_case "登录XM用户"
XM_LOGIN=$(curl -s -X POST "${BASE_URL}/auth/login" \
    -H "Content-Type: application/json" \
    -d '{
        "username": "xmuser@example.com",
        "password": "test123456"
    }')

XM_TOKEN=$(echo $XM_LOGIN | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)

if [ -n "$XM_TOKEN" ]; then
    log_success "XM登录成功"
else
    log_error "XM登录失败"
    echo "响应: $XM_LOGIN"
fi

echo ""
echo "========================================"
echo "权限测试 - 创建排班"
echo "========================================"

# 动态日期（基于BASE_DATE_100Y）
DATE_1=$(date_offset $BASE_DATE_100Y 1)
DATE_2=$(date_offset $BASE_DATE_100Y 2)
DATE_3=$(date_offset $BASE_DATE_100Y 3)
DATE_4=$(date_offset $BASE_DATE_100Y 4)

# 格式化为 YYYY-MM-DD
DATE_1_FMT="${DATE_1:0:4}-${DATE_1:4:2}-${DATE_1:6:2}"
DATE_2_FMT="${DATE_2:0:4}-${DATE_2:4:2}-${DATE_2:6:2}"
DATE_3_FMT="${DATE_3:0:4}-${DATE_3:4:2}-${DATE_3:6:2}"
DATE_4_FMT="${DATE_4:0:4}-${DATE_4:4:2}-${DATE_4:6:2}"

# 2. ADMINISTRATOR创建排班 (应该成功)
test_case "ADMINISTRATOR创建排班 (应该成功)"
CREATE_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "${BASE_URL}/review-schedules" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -H "Content-Type: application/json" \
    -d "{
        \"scheduleDate\": \"${DATE_1_FMT}\",
        \"branchIds\": [\"1\"],
        \"projectManager\": [\"productpm@example.com\"],
        \"platformPm\": [\"testuser@example.com\"],
        \"se\": [\"xmuser@example.com\"],
        \"securitySe\": [\"developer@example.com\"],
        \"tes\": [\"pluser@example.com\"]
    }")

HTTP_CODE=$(echo "$CREATE_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$CREATE_RESPONSE" | grep -v "HTTP_CODE")

if [ "$HTTP_CODE" = "201" ] || [ "$HTTP_CODE" = "200" ]; then
    log_success "ADMINISTRATOR创建排班成功 (HTTP $HTTP_CODE)"
    SCHEDULE_ID=$(echo $BODY | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
else
    log_error "ADMINISTRATOR创建排班失败 (HTTP $HTTP_CODE)"
    echo "响应: $BODY"
fi

# 3. PRODUCT_PM创建排班 (应该成功)
test_case "PRODUCT_PM创建排班 (应该成功)"
CREATE_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "${BASE_URL}/review-schedules" \
    -H "Authorization: Bearer $PM_TOKEN" \
    -H "Content-Type: application/json" \
    -d "{
        \"scheduleDate\": \"${DATE_2_FMT}\",
        \"branchIds\": [\"1\"],
        \"projectManager\": [\"productpm@example.com\"],
        \"platformPm\": [\"testuser@example.com\"],
        \"se\": [\"xmuser@example.com\"],
        \"securitySe\": [\"developer@example.com\"],
        \"tes\": [\"pluser@example.com\"]
    }")

HTTP_CODE=$(echo "$CREATE_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$CREATE_RESPONSE" | grep -v "HTTP_CODE")

if [ "$HTTP_CODE" = "201" ] || [ "$HTTP_CODE" = "200" ]; then
    log_success "PRODUCT_PM创建排班成功 (HTTP $HTTP_CODE)"
else
    log_error "PRODUCT_PM创建排班失败 (HTTP $HTTP_CODE)"
    echo "响应: $BODY"
fi

# 4. DEVELOPER创建排班 (应该失败，返回403)
test_case "DEVELOPER创建排班 (应该失败，返回403)"
CREATE_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "${BASE_URL}/review-schedules" \
    -H "Authorization: Bearer $DEV_TOKEN" \
    -H "Content-Type: application/json" \
    -d "{
        \"scheduleDate\": \"${DATE_3_FMT}\",
        \"branchIds\": [\"1\"],
        \"projectManager\": [\"productpm@example.com\"],
        \"platformPm\": [\"testuser@example.com\"],
        \"se\": [\"xmuser@example.com\"],
        \"securitySe\": [\"developer@example.com\"],
        \"tes\": [\"pluser@example.com\"]
    }")

HTTP_CODE=$(echo "$CREATE_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$CREATE_RESPONSE" | grep -v "HTTP_CODE")

if [ "$HTTP_CODE" = "403" ]; then
    log_success "DEVELOPER创建排班被拒绝 (HTTP $HTTP_CODE)"
else
    log_error "DEVELOPER创建排班未被拒绝 (HTTP $HTTP_CODE)"
    echo "响应: $BODY"
fi

# 5. XM创建排班 (应该失败，返回403)
test_case "XM创建排班 (应该失败，返回403)"
CREATE_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "${BASE_URL}/review-schedules" \
    -H "Authorization: Bearer $XM_TOKEN" \
    -H "Content-Type: application/json" \
    -d "{
        \"scheduleDate\": \"${DATE_4_FMT}\",
        \"branchIds\": [\"1\"],
        \"projectManager\": [\"productpm@example.com\"],
        \"platformPm\": [\"testuser@example.com\"],
        \"se\": [\"xmuser@example.com\"],
        \"securitySe\": [\"developer@example.com\"],
        \"tes\": [\"pluser@example.com\"]
    }")

HTTP_CODE=$(echo "$CREATE_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$CREATE_RESPONSE" | grep -v "HTTP_CODE")

if [ "$HTTP_CODE" = "403" ]; then
    log_success "XM创建排班被拒绝 (HTTP $HTTP_CODE)"
else
    log_error "XM创建排班未被拒绝 (HTTP $HTTP_CODE)"
    echo "响应: $BODY"
fi

echo ""
echo "========================================"
echo "权限测试 - 查询排班"
echo "========================================"

# 6. 所有角色查询排班 (都应该成功)
test_case "ADMINISTRATOR查询排班 (应该成功)"
QUERY_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "${BASE_URL}/review-schedules?page=1&pageSize=10" \
    -H "Authorization: Bearer $ADMIN_TOKEN")

HTTP_CODE=$(echo "$QUERY_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)

if [ "$HTTP_CODE" = "200" ]; then
    log_success "ADMINISTRATOR查询排班成功 (HTTP $HTTP_CODE)"
else
    log_error "ADMINISTRATOR查询排班失败 (HTTP $HTTP_CODE)"
fi

test_case "PRODUCT_PM查询排班 (应该成功)"
QUERY_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "${BASE_URL}/review-schedules?page=1&pageSize=10" \
    -H "Authorization: Bearer $PM_TOKEN")

HTTP_CODE=$(echo "$QUERY_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)

if [ "$HTTP_CODE" = "200" ]; then
    log_success "PRODUCT_PM查询排班成功 (HTTP $HTTP_CODE)"
else
    log_error "PRODUCT_PM查询排班失败 (HTTP $HTTP_CODE)"
fi

test_case "DEVELOPER查询排班 (应该成功)"
QUERY_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "${BASE_URL}/review-schedules?page=1&pageSize=10" \
    -H "Authorization: Bearer $DEV_TOKEN")

HTTP_CODE=$(echo "$QUERY_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)

if [ "$HTTP_CODE" = "200" ]; then
    log_success "DEVELOPER查询排班成功 (HTTP $HTTP_CODE)"
else
    log_error "DEVELOPER查询排班失败 (HTTP $HTTP_CODE)"
fi

test_case "XM查询排班 (应该成功)"
QUERY_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "${BASE_URL}/review-schedules?page=1&pageSize=10" \
    -H "Authorization: Bearer $XM_TOKEN")

HTTP_CODE=$(echo "$QUERY_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)

if [ "$HTTP_CODE" = "200" ]; then
    log_success "XM查询排班成功 (HTTP $HTTP_CODE)"
else
    log_error "XM查询排班失败 (HTTP $HTTP_CODE)"
fi

echo ""
echo "========================================"
echo "权限测试 - 更新排班"
echo "========================================"

# 7. 更新排班权限测试
if [ -n "$SCHEDULE_ID" ]; then
    test_case "ADMINISTRATOR更新排班 (应该成功)"
    UPDATE_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X PATCH "${BASE_URL}/review-schedules/${SCHEDULE_ID}" \
        -H "Authorization: Bearer $ADMIN_TOKEN" \
        -H "Content-Type: application/json" \
        -d '{
            "branchIds": ["1","2"],
            "projectManager": ["productpm@example.com"],
            "platformPm": ["testuser@example.com"],
            "se": ["xmuser@example.com"],
            "securitySe": ["developer@example.com"],
            "tes": ["pluser@example.com"]
        }')

    HTTP_CODE=$(echo "$UPDATE_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$UPDATE_RESPONSE" | grep -v "HTTP_CODE")

    if [ "$HTTP_CODE" = "200" ]; then
        log_success "ADMINISTRATOR更新排班成功 (HTTP $HTTP_CODE)"
    else
        log_error "ADMINISTRATOR更新排班失败 (HTTP $HTTP_CODE)"
        echo "响应: $BODY"
    fi

    test_case "PRODUCT_PM更新排班 (应该成功)"
    UPDATE_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X PATCH "${BASE_URL}/review-schedules/${SCHEDULE_ID}" \
        -H "Authorization: Bearer $PM_TOKEN" \
        -H "Content-Type: application/json" \
        -d '{
            "branchIds": ["1"],
            "projectManager": ["productpm@example.com"],
            "platformPm": ["testuser@example.com"],
            "se": ["xmuser@example.com"],
            "securitySe": ["developer@example.com"],
            "tes": ["pluser@example.com"]
        }')

    HTTP_CODE=$(echo "$UPDATE_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$UPDATE_RESPONSE" | grep -v "HTTP_CODE")

    if [ "$HTTP_CODE" = "200" ]; then
        log_success "PRODUCT_PM更新排班成功 (HTTP $HTTP_CODE)"
    else
        log_error "PRODUCT_PM更新排班失败 (HTTP $HTTP_CODE)"
        echo "响应: $BODY"
    fi

    test_case "DEVELOPER更新排班 (应该失败，返回403)"
    UPDATE_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X PATCH "${BASE_URL}/review-schedules/${SCHEDULE_ID}" \
        -H "Authorization: Bearer $DEV_TOKEN" \
        -H "Content-Type: application/json" \
        -d '{
            "branchIds": ["2"]
        }')

    HTTP_CODE=$(echo "$UPDATE_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$UPDATE_RESPONSE" | grep -v "HTTP_CODE")

    if [ "$HTTP_CODE" = "403" ]; then
        log_success "DEVELOPER更新排班被拒绝 (HTTP $HTTP_CODE)"
    else
        log_error "DEVELOPER更新排班未被拒绝 (HTTP $HTTP_CODE)"
        echo "响应: $BODY"
    fi

    test_case "XM更新排班 (应该失败，返回403)"
    UPDATE_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X PATCH "${BASE_URL}/review-schedules/${SCHEDULE_ID}" \
        -H "Authorization: Bearer $XM_TOKEN" \
        -H "Content-Type: application/json" \
        -d '{
            "branchIds": ["2"]
        }')

    HTTP_CODE=$(echo "$UPDATE_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
    BODY=$(echo "$UPDATE_RESPONSE" | grep -v "HTTP_CODE")

    if [ "$HTTP_CODE" = "403" ]; then
        log_success "XM更新排班被拒绝 (HTTP $HTTP_CODE)"
    else
        log_error "XM更新排班未被拒绝 (HTTP $HTTP_CODE)"
        echo "响应: $BODY"
    fi
fi

echo ""
echo "========================================"
echo "权限测试 - 删除排班"
echo "========================================"

# 8. 删除排班权限测试
test_case "DEVELOPER删除排班 (应该失败，返回403)"
DELETE_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X DELETE "${BASE_URL}/review-schedules/${SCHEDULE_ID}" \
    -H "Authorization: Bearer $DEV_TOKEN")

HTTP_CODE=$(echo "$DELETE_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$DELETE_RESPONSE" | grep -v "HTTP_CODE")

if [ "$HTTP_CODE" = "403" ]; then
    log_success "DEVELOPER删除排班被拒绝 (HTTP $HTTP_CODE)"
else
    log_error "DEVELOPER删除排班未被拒绝 (HTTP $HTTP_CODE)"
    echo "响应: $BODY"
fi

test_case "XM删除排班 (应该失败，返回403)"
DELETE_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X DELETE "${BASE_URL}/review-schedules/${SCHEDULE_ID}" \
    -H "Authorization: Bearer $XM_TOKEN")

HTTP_CODE=$(echo "$DELETE_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$DELETE_RESPONSE" | grep -v "HTTP_CODE")

if [ "$HTTP_CODE" = "403" ]; then
    log_success "XM删除排班被拒绝 (HTTP $HTTP_CODE)"
else
    log_error "XM删除排班未被拒绝 (HTTP $HTTP_CODE)"
    echo "响应: $BODY"
fi

echo ""
echo "========================================"
echo "权限测试 - 导入Excel"
echo "========================================"

# 9. 导入权限测试
# 动态日期用于导入测试
IMPORT_DATE_1=$(date_offset $BASE_DATE_100Y 10)
IMPORT_DATE_2=$(date_offset $BASE_DATE_100Y 11)

# 创建测试Excel文件 - 新格式7列（不含 isRoutineReview）
python3 << PYEOF
import openpyxl

wb = openpyxl.Workbook()
ws = wb.active
# 新格式7列
ws.append(['日期', '评审分支', '项目经理', '基础平台', 'SE', '安全SE', 'TSE'])
ws.append(['${IMPORT_DATE_1}', 'hione_dev', 'productpm PRODUCTPM001', 'testuser TESTUSER001', 'xmuser XMUSER001', 'developer DEVELOPER001', 'pluser PLUSER001'])

wb.save('/tmp/test_permission_import.xlsx')
print('Excel文件已创建')
PYEOF

test_case "ADMINISTRATOR导入Excel (应该成功)"
IMPORT_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "${BASE_URL}/review-schedules/import" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -F "file=@/tmp/test_permission_import.xlsx")

HTTP_CODE=$(echo "$IMPORT_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$IMPORT_RESPONSE" | grep -v "HTTP_CODE")

if [ "$HTTP_CODE" = "201" ] || [ "$HTTP_CODE" = "200" ]; then
    log_success "ADMINISTRATOR导入Excel成功 (HTTP $HTTP_CODE)"
else
    log_error "ADMINISTRATOR导入Excel失败 (HTTP $HTTP_CODE)"
    echo "响应: $BODY"
fi

test_case "PRODUCT_PM导入Excel (应该成功)"
# 修改日期避免重复
python3 << PYEOF
import openpyxl

wb = openpyxl.load_workbook('/tmp/test_permission_import.xlsx')
ws = wb.active
ws.cell(row=2, column=1).value = '${IMPORT_DATE_2}'
wb.save('/tmp/test_permission_import.xlsx')
PYEOF

IMPORT_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "${BASE_URL}/review-schedules/import" \
    -H "Authorization: Bearer $PM_TOKEN" \
    -F "file=@/tmp/test_permission_import.xlsx")

HTTP_CODE=$(echo "$IMPORT_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$IMPORT_RESPONSE" | grep -v "HTTP_CODE")

if [ "$HTTP_CODE" = "201" ] || [ "$HTTP_CODE" = "200" ]; then
    log_success "PRODUCT_PM导入Excel成功 (HTTP $HTTP_CODE)"
else
    log_error "PRODUCT_PM导入Excel失败 (HTTP $HTTP_CODE)"
    echo "响应: $BODY"
fi

test_case "DEVELOPER导入Excel (应该失败，返回403)"
IMPORT_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "${BASE_URL}/review-schedules/import" \
    -H "Authorization: Bearer $DEV_TOKEN" \
    -F "file=@/tmp/test_permission_import.xlsx")

HTTP_CODE=$(echo "$IMPORT_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$IMPORT_RESPONSE" | grep -v "HTTP_CODE")

if [ "$HTTP_CODE" = "403" ]; then
    log_success "DEVELOPER导入Excel被拒绝 (HTTP $HTTP_CODE)"
else
    log_error "DEVELOPER导入Excel未被拒绝 (HTTP $HTTP_CODE)"
    echo "响应: $BODY"
fi

test_case "XM导入Excel (应该失败，返回403)"
IMPORT_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "${BASE_URL}/review-schedules/import" \
    -H "Authorization: Bearer $XM_TOKEN" \
    -F "file=@/tmp/test_permission_import.xlsx")

HTTP_CODE=$(echo "$IMPORT_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
BODY=$(echo "$IMPORT_RESPONSE" | grep -v "HTTP_CODE")

if [ "$HTTP_CODE" = "403" ]; then
    log_success "XM导入Excel被拒绝 (HTTP $HTTP_CODE)"
else
    log_error "XM导入Excel未被拒绝 (HTTP $HTTP_CODE)"
    echo "响应: $BODY"
fi

echo ""
echo "========================================"
echo "权限测试 - 导出Excel"
echo "========================================"

# 10. 导出权限测试 (所有认证用户都可以导出)
test_case "ADMINISTRATOR导出Excel (应该成功)"
EXPORT_RESPONSE=$(curl -s -w "%{http_code}" -X GET "${BASE_URL}/review-schedules/export" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -o /tmp/test_export_admin.xlsx)

if [ "$EXPORT_RESPONSE" = "200" ]; then
    log_success "ADMINISTRATOR导出Excel成功 (HTTP $EXPORT_RESPONSE)"
else
    log_error "ADMINISTRATOR导出Excel失败 (HTTP $EXPORT_RESPONSE)"
fi

test_case "PRODUCT_PM导出Excel (应该成功)"
EXPORT_RESPONSE=$(curl -s -w "%{http_code}" -X GET "${BASE_URL}/review-schedules/export" \
    -H "Authorization: Bearer $PM_TOKEN" \
    -o /tmp/test_export_pm.xlsx)

if [ "$EXPORT_RESPONSE" = "200" ]; then
    log_success "PRODUCT_PM导出Excel成功 (HTTP $EXPORT_RESPONSE)"
else
    log_error "PRODUCT_PM导出Excel失败 (HTTP $EXPORT_RESPONSE)"
fi

test_case "DEVELOPER导出Excel (应该成功)"
EXPORT_RESPONSE=$(curl -s -w "%{http_code}" -X GET "${BASE_URL}/review-schedules/export" \
    -H "Authorization: Bearer $DEV_TOKEN" \
    -o /tmp/test_export_dev.xlsx)

if [ "$EXPORT_RESPONSE" = "200" ]; then
    log_success "DEVELOPER导出Excel成功 (HTTP $EXPORT_RESPONSE)"
else
    log_error "DEVELOPER导出Excel失败 (HTTP $EXPORT_RESPONSE)"
fi

test_case "XM导出Excel (应该成功)"
EXPORT_RESPONSE=$(curl -s -w "%{http_code}" -X GET "${BASE_URL}/review-schedules/export" \
    -H "Authorization: Bearer $XM_TOKEN" \
    -o /tmp/test_export_xm.xlsx)

if [ "$EXPORT_RESPONSE" = "200" ]; then
    log_success "XM导出Excel成功 (HTTP $EXPORT_RESPONSE)"
else
    log_error "XM导出Excel失败 (HTTP $EXPORT_RESPONSE)"
fi

echo ""
echo "========================================"
echo "权限测试 - 下载模板"
echo "========================================"

# 11. 下载模板权限测试 (所有认证用户都可以下载)
test_case "ADMINISTRATOR下载模板 (应该成功)"
TEMPLATE_RESPONSE=$(curl -s -w "%{http_code}" -X GET "${BASE_URL}/review-schedules/template" \
    -H "Authorization: Bearer $ADMIN_TOKEN" \
    -o /tmp/test_template_admin.xlsx)

if [ "$TEMPLATE_RESPONSE" = "200" ]; then
    log_success "ADMINISTRATOR下载模板成功 (HTTP $TEMPLATE_RESPONSE)"
else
    log_error "ADMINISTRATOR下载模板失败 (HTTP $TEMPLATE_RESPONSE)"
fi

test_case "DEVELOPER下载模板 (应该成功)"
TEMPLATE_RESPONSE=$(curl -s -w "%{http_code}" -X GET "${BASE_URL}/review-schedules/template" \
    -H "Authorization: Bearer $DEV_TOKEN" \
    -o /tmp/test_template_dev.xlsx)

if [ "$TEMPLATE_RESPONSE" = "200" ]; then
    log_success "DEVELOPER下载模板成功 (HTTP $TEMPLATE_RESPONSE)"
else
    log_error "DEVELOPER下载模板失败 (HTTP $TEMPLATE_RESPONSE)"
fi

# 清理测试数据
test_case "清理测试数据"
# 计算清理日期范围（基于BASE_DATE_100Y）
CLEAN_START_DATE="${BASE_DATE_100Y:0:4}-${BASE_DATE_100Y:4:2}-${BASE_DATE_100Y:6:2}"
CLEAN_END_YEAR=$((BASE_DATE_100Y / 10000 + 1))
CLEAN_END_DATE="${CLEAN_END_YEAR}-${BASE_DATE_100Y:4:2}-${BASE_DATE_100Y:6:2}"

DELETE_RESPONSE=$(curl -s -X GET "${BASE_URL}/review-schedules?startDate=${CLEAN_START_DATE}&endDate=${CLEAN_END_DATE}&pageSize=100" \
    -H "Authorization: Bearer $ADMIN_TOKEN")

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
        -H "Authorization: Bearer $ADMIN_TOKEN" \
        -H "Content-Type: application/json" \
        -d "{\"ids\": $IDS_JSON}")

    if echo "$BATCH_DELETE" | grep -q '成功删除'; then
        log_success "测试数据清理成功"
    else
        log_error "测试数据清理失败"
    fi
fi

# 清理临时文件
rm -f /tmp/test_permission_*.xlsx /tmp/test_export_*.xlsx /tmp/test_template_*.xlsx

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
