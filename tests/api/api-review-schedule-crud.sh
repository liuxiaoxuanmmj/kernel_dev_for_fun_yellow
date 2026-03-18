#!/bin/bash

# 评审排班CRUD测试脚本
# 测试内容：创建、查询、更新、删除排班记录，以及筛选功能

BASE_URL="http://localhost:3000/api"
TOKEN=""

# 颜色定义
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# 测试结果统计
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0

# 测试结果文件
RESULT_DIR="/home/chen/kernel_dev_for_fun/tests/results"
RESULT_FILE="${RESULT_DIR}/review-schedule-crud-result.txt"
mkdir -p "${RESULT_DIR}"

# 用于清理的测试数据ID列表
TEST_SCHEDULE_IDS=()

# 输出函数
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

# 测试函数
test_case() {
    TOTAL_TESTS=$((TOTAL_TESTS + 1))
    echo "========================================"
    log_info "测试用例 $TOTAL_TESTS: $1"
    echo "----------------------------------------"
}

# 清理函数 - 删除测试创建的排班记录
cleanup_test_data() {
    if [ ${#TEST_SCHEDULE_IDS[@]} -gt 0 ]; then
        log_info "清理测试数据..."
        for id in "${TEST_SCHEDULE_IDS[@]}"; do
            curl -s -X DELETE "${BASE_URL}/review-schedules/${id}" \
                -H "Authorization: Bearer $TOKEN" > /dev/null 2>&1
        done
        log_info "已清理 ${#TEST_SCHEDULE_IDS[@]} 条测试数据"
    fi
}

# 注册清理函数
trap cleanup_test_data EXIT

# 1. 登录获取TOKEN (使用PRODUCT_PM用户)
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
    echo "TOKEN: ${TOKEN:0:20}..."
else
    log_error "登录失败"
    echo "响应: $LOGIN_RESPONSE"
    exit 1
fi

# 2. 创建排班记录 - 使用新的5个身份字段
test_case "创建排班记录（包含5个身份字段）"
CREATE_RESPONSE=$(curl -s -X POST "${BASE_URL}/review-schedules" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
        "scheduleDate": "2026-12-25",
        "isRoutineReview": true,
        "branchIds": ["1", "2"],
        "projectManager": ["productpm@example.com"],
        "platformPm": ["testuser@example.com"],
        "se": ["xmuser@example.com"],
        "securitySe": ["developer@example.com"],
        "tes": ["pluser@example.com"]
    }')

SCHEDULE_ID=$(echo $CREATE_RESPONSE | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -n "$SCHEDULE_ID" ]; then
    log_success "创建排班成功，ID: $SCHEDULE_ID"
    TEST_SCHEDULE_IDS+=("$SCHEDULE_ID")
    echo "响应: $CREATE_RESPONSE" | head -c 300
    echo ""
else
    log_error "创建排班失败"
    echo "响应: $CREATE_RESPONSE"
fi

# 3. 查询排班列表
test_case "查询排班列表"
LIST_RESPONSE=$(curl -s -X GET "${BASE_URL}/review-schedules?page=1&pageSize=10" \
    -H "Authorization: Bearer $TOKEN")

LIST_COUNT=$(echo $LIST_RESPONSE | grep -o '"total":[0-9]*' | cut -d':' -f2)

if [ -n "$LIST_COUNT" ] && [ "$LIST_COUNT" -gt 0 ]; then
    log_success "查询排班列表成功，总数: $LIST_COUNT"
    echo "响应: $LIST_RESPONSE" | head -c 200
    echo ""
else
    log_error "查询排班列表失败"
    echo "响应: $LIST_RESPONSE"
fi

# 4. 查询单个排班
if [ -n "$SCHEDULE_ID" ]; then
    test_case "查询单个排班"
    DETAIL_RESPONSE=$(curl -s -X GET "${BASE_URL}/review-schedules/${SCHEDULE_ID}" \
        -H "Authorization: Bearer $TOKEN")

    if echo "$DETAIL_RESPONSE" | grep -q '"id"'; then
        log_success "查询单个排班成功"
        echo "响应: $DETAIL_RESPONSE" | head -c 300
        echo ""
    else
        log_error "查询单个排班失败"
        echo "响应: $DETAIL_RESPONSE"
    fi
fi

# 5. 更新排班 - 使用新的5个身份字段
if [ -n "$SCHEDULE_ID" ]; then
    test_case "更新排班（修改身份字段）"
    UPDATE_RESPONSE=$(curl -s -X PATCH "${BASE_URL}/review-schedules/${SCHEDULE_ID}" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d '{
            "isRoutineReview": false,
            "branchIds": ["1"],
            "projectManager": ["productpm@example.com"],
            "platformPm": [],
            "se": ["xmuser@example.com"],
            "securitySe": [],
            "tes": []
        }')

    if echo "$UPDATE_RESPONSE" | grep -q '"id"'; then
        log_success "更新排班成功"
        echo "响应: $UPDATE_RESPONSE" | head -c 300
        echo ""
    else
        log_error "更新排班失败"
        echo "响应: $UPDATE_RESPONSE"
    fi
fi

# 6. 按日期范围查询
test_case "按日期范围查询排班"
DATE_RANGE_RESPONSE=$(curl -s -X GET "${BASE_URL}/review-schedules?startDate=2026-03-01&endDate=2026-12-31" \
    -H "Authorization: Bearer $TOKEN")

if echo "$DATE_RANGE_RESPONSE" | grep -q '"data"'; then
    log_success "按日期范围查询成功"
    echo "响应: $DATE_RANGE_RESPONSE" | head -c 200
    echo ""
else
    log_error "按日期范围查询失败"
    echo "响应: $DATE_RANGE_RESPONSE"
fi

# ============================================
# 筛选功能测试
# ============================================

# 7. 按是否例行评审单值筛选（true）
test_case "按是否例行评审单值筛选 (isRoutineReview=true)"
FILTER_TRUE_RESPONSE=$(curl -s -X GET "${BASE_URL}/review-schedules?isRoutineReview=true&page=1&pageSize=10" \
    -H "Authorization: Bearer $TOKEN")

FILTER_TRUE_CHECK=$(echo "$FILTER_TRUE_RESPONSE" | python3 -c "
import sys, json
try:
    result = json.load(sys.stdin)
    data = result.get('data', [])
    total = result.get('total', 0)
    
    if len(data) == 0:
        print('SKIP:无数据')
        sys.exit(0)
    
    all_routine = all(item.get('isRoutineReview') == True for item in data)
    print(f'VALID:返回{len(data)}条数据，总计{total}条' if all_routine else 'INVALID')
except Exception as e:
    print(f'ERROR:{e}')
    sys.exit(1)
")

if echo "$FILTER_TRUE_CHECK" | grep -q "VALID"; then
    log_success "按isRoutineReview=true单值筛选正确 - $(echo "$FILTER_TRUE_CHECK" | grep -o '返回.*')"
elif echo "$FILTER_TRUE_CHECK" | grep -q "SKIP"; then
    log_info "跳过验证（无数据）"
else
    log_error "按isRoutineReview=true单值筛选不正确"
fi

# 8. 按是否例行评审单值筛选（false）
test_case "按是否例行评审单值筛选 (isRoutineReview=false)"
FILTER_FALSE_RESPONSE=$(curl -s -X GET "${BASE_URL}/review-schedules?isRoutineReview=false&page=1&pageSize=10" \
    -H "Authorization: Bearer $TOKEN")

FILTER_FALSE_CHECK=$(echo "$FILTER_FALSE_RESPONSE" | python3 -c "
import sys, json
try:
    result = json.load(sys.stdin)
    data = result.get('data', [])
    total = result.get('total', 0)
    
    if len(data) == 0:
        print('SKIP:无数据')
        sys.exit(0)
    
    all_not_routine = all(item.get('isRoutineReview') == False for item in data)
    print(f'VALID:返回{len(data)}条数据，总计{total}条' if all_not_routine else 'INVALID')
except Exception as e:
    print(f'ERROR:{e}')
    sys.exit(1)
")

if echo "$FILTER_FALSE_CHECK" | grep -q "VALID"; then
    log_success "按isRoutineReview=false单值筛选正确 - $(echo "$FILTER_FALSE_CHECK" | grep -o '返回.*')"
elif echo "$FILTER_FALSE_CHECK" | grep -q "SKIP"; then
    log_info "跳过验证（无数据）"
else
    log_error "按isRoutineReview=false单值筛选不正确"
fi

# 9. 按是否例行评审多值筛选
test_case "按是否例行评审多值筛选 (isRoutineReview=true&isRoutineReview=false)"
FILTER_MULTI_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "${BASE_URL}/review-schedules?isRoutineReview=true&isRoutineReview=false&page=1&pageSize=10" \
    -H "Authorization: Bearer $TOKEN")

HTTP_CODE=$(echo "$FILTER_MULTI_RESPONSE" | grep -o "HTTP_CODE:[0-9]*" | cut -d':' -f2)
FILTER_MULTI_BODY=$(echo "$FILTER_MULTI_RESPONSE" | sed '/HTTP_CODE:/d')

if [ "$HTTP_CODE" != "200" ]; then
    log_error "按isRoutineReview多值筛选返回HTTP $HTTP_CODE，期望200"
    echo "响应: $FILTER_MULTI_BODY"
else
    FILTER_MULTI_CHECK=$(echo "$FILTER_MULTI_BODY" | python3 -c "
import sys, json
try:
    result = json.load(sys.stdin)
    
    if 'data' not in result:
        print('ERROR:响应中缺少data字段')
        sys.exit(1)
    
    data = result.get('data', [])
    total = result.get('total', 0)
    
    if len(data) == 0:
        print('SKIP:无数据')
        sys.exit(0)
    
    has_true = any(item.get('isRoutineReview') == True for item in data)
    has_false = any(item.get('isRoutineReview') == False for item in data)
    
    if has_true and has_false:
        print(f'VALID:返回{len(data)}条数据，同时包含true和false')
    elif has_true or has_false:
        print(f'VALID:返回{len(data)}条数据，包含{\"true\" if has_true else \"false\"}')
    else:
        print('INVALID:数据中没有有效的isRoutineReview值')
except Exception as e:
    print(f'ERROR:{e}')
    sys.exit(1)
")

    if echo "$FILTER_MULTI_CHECK" | grep -q "VALID"; then
        log_success "按isRoutineReview多值筛选正确 - $(echo "$FILTER_MULTI_CHECK" | grep -o '返回.*')"
    elif echo "$FILTER_MULTI_CHECK" | grep -q "SKIP"; then
        log_info "跳过验证（无数据）"
    else
        log_error "按isRoutineReview多值筛选不正确"
    fi
fi

# 10. 按分支ID筛选测试
test_case "按分支ID筛选"
FILTER_BRANCH_RESPONSE=$(curl -s -X GET "${BASE_URL}/review-schedules?branchId=1&page=1&pageSize=10" \
    -H "Authorization: Bearer $TOKEN")

FILTER_BRANCH_CHECK=$(echo "$FILTER_BRANCH_RESPONSE" | python3 -c "
import sys, json
try:
    result = json.load(sys.stdin)
    data = result.get('data', [])
    
    if len(data) == 0:
        print('SKIP:无数据')
        sys.exit(0)
    
    all_match = all(any(b.get('id') == '1' for b in item.get('branches', [])) for item in data)
    print(f'VALID:返回{len(data)}条数据' if all_match else 'INVALID')
except Exception as e:
    print(f'ERROR:{e}')
    sys.exit(1)
")

if echo "$FILTER_BRANCH_CHECK" | grep -q "VALID"; then
    log_success "按分支ID筛选正确 - $(echo "$FILTER_BRANCH_CHECK" | grep -o '返回.*')"
elif echo "$FILTER_BRANCH_CHECK" | grep -q "SKIP"; then
    log_info "跳过验证（无数据）"
else
    log_error "按分支ID筛选不正确"
fi

# 11. 验证返回数据包含5个身份字段
if [ -n "$SCHEDULE_ID" ]; then
    test_case "验证返回数据包含5个身份字段"
    DETAIL_RESPONSE=$(curl -s -X GET "${BASE_URL}/review-schedules/${SCHEDULE_ID}" \
        -H "Authorization: Bearer $TOKEN")

    FIELDS_CHECK=$(echo "$DETAIL_RESPONSE" | python3 -c "
import sys, json
try:
    result = json.load(sys.stdin)
    
    required_fields = ['projectManager', 'platformPm', 'se', 'securitySe', 'tes']
    missing_fields = [f for f in required_fields if f not in result]
    
    if missing_fields:
        print(f'ERROR:缺少字段: {missing_fields}')
        sys.exit(1)
    
    print('VALID:所有5个身份字段都存在')
except Exception as e:
    print(f'ERROR:{e}')
    sys.exit(1)
")

    if echo "$FIELDS_CHECK" | grep -q "VALID"; then
        log_success "返回数据包含所有5个身份字段"
    else
        log_error "返回数据缺少身份字段"
        echo "$FIELDS_CHECK"
    fi
fi

# 12. 批量删除排班
test_case "批量删除排班"
# 先创建几个排班用于批量删除
for i in {1..3}; do
    curl -s -X POST "${BASE_URL}/review-schedules" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d "{
            \"scheduleDate\": \"2026-04-0${i}\",
            \"isRoutineReview\": false
        }" > /dev/null
done

# 查询刚创建的排班
BATCH_LIST=$(curl -s -X GET "${BASE_URL}/review-schedules?startDate=2026-04-01&endDate=2026-04-30" \
    -H "Authorization: Bearer $TOKEN")

# 使用python提取排班ID
BATCH_IDS=$(echo "$BATCH_LIST" | python3 -c "
import sys
import json
data = json.load(sys.stdin)
ids = [str(item['id']) for item in data.get('data', [])]
print(','.join(ids))
")

if [ -n "$BATCH_IDS" ]; then
    # 转换为JSON数组格式
    IDS_JSON=$(echo "[$BATCH_IDS]" | sed 's/,/","/g' | sed 's/\[/["/' | sed 's/\]/"]/' 2>/dev/null || echo "[]")

    BATCH_DELETE_RESPONSE=$(curl -s -X DELETE "${BASE_URL}/review-schedules/batch" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d "{\"ids\": $IDS_JSON}")

    if echo "$BATCH_DELETE_RESPONSE" | grep -q '成功删除'; then
        log_success "批量删除成功"
        echo "响应: $BATCH_DELETE_RESPONSE"
    else
        log_error "批量删除失败"
        echo "响应: $BATCH_DELETE_RESPONSE"
    fi
else
    log_error "未找到要删除的排班记录"
fi

# 13. 删除单个排班
if [ -n "$SCHEDULE_ID" ]; then
    test_case "删除单个排班"
    DELETE_RESPONSE=$(curl -s -X DELETE "${BASE_URL}/review-schedules/${SCHEDULE_ID}" \
        -H "Authorization: Bearer $TOKEN")

    if echo "$DELETE_RESPONSE" | grep -q '删除成功'; then
        log_success "删除排班成功"
        echo "响应: $DELETE_RESPONSE"
        # 从待清理列表中移除
        TEST_SCHEDULE_IDS=("${TEST_SCHEDULE_IDS[@]/$SCHEDULE_ID}")
    else
        log_error "删除排班失败"
        echo "响应: $DELETE_RESPONSE"
    fi
fi

# 14. 测试重复日期
test_case "测试重复日期创建排班"
# 使用动态日期避免与现有数据冲突（100年以后）
BASE_DATE_100Y=$(date -d "+36500 days" +%Y%m%d 2>/dev/null || echo "21260317")
TEST_DATE="${BASE_DATE_100Y:0:4}-${BASE_DATE_100Y:4:2}-${BASE_DATE_100Y:6:2}"

# 先创建一个排班
curl -s -X POST "${BASE_URL}/review-schedules" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d "{
        \"scheduleDate\": \"${TEST_DATE}\",
        \"isRoutineReview\": true
    }" > /dev/null

# 再创建相同日期的排班
DUPLICATE_RESPONSE=$(curl -s -X POST "${BASE_URL}/review-schedules" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d "{
        \"scheduleDate\": \"${TEST_DATE}\",
        \"isRoutineReview\": false
    }")

if echo "$DUPLICATE_RESPONSE" | grep -q '已存在'; then
    log_success "重复日期检测成功"
    echo "响应: $DUPLICATE_RESPONSE"
else
    log_error "重复日期检测失败"
    echo "响应: $DUPLICATE_RESPONSE"
fi

# 15. 测试权限控制 (使用DEVELOPER用户)
test_case "测试权限控制 (DEVELOPER用户无权创建)"
DEV_LOGIN_RESPONSE=$(curl -s -X POST "${BASE_URL}/auth/login" \
    -H "Content-Type: application/json" \
    -d '{
        "username": "developer@example.com",
        "password": "test123456"
    }')

DEV_TOKEN=$(echo $DEV_LOGIN_RESPONSE | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)

if [ -n "$DEV_TOKEN" ]; then
    PERMISSION_RESPONSE=$(curl -s -X POST "${BASE_URL}/review-schedules" \
        -H "Authorization: Bearer $DEV_TOKEN" \
        -H "Content-Type: application/json" \
        -d '{
            "scheduleDate": "2026-06-01",
            "isRoutineReview": true
        }')

    if echo "$PERMISSION_RESPONSE" | grep -q '403\|Forbidden\|权限'; then
        log_success "权限控制测试成功"
        echo "响应: $PERMISSION_RESPONSE"
    else
        log_error "权限控制测试失败"
        echo "响应: $PERMISSION_RESPONSE"
    fi
else
    log_error "DEVELOPER用户登录失败"
fi

# 16. 测试创建排班 - 部分身份字段为空
test_case "创建排班 - 部分身份字段为空"
PARTIAL_CREATE_RESPONSE=$(curl -s -X POST "${BASE_URL}/review-schedules" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{
        "scheduleDate": "2026-07-15",
        "isRoutineReview": true,
        "branchIds": ["1"],
        "projectManager": ["productpm@example.com"],
        "platformPm": [],
        "se": [],
        "securitySe": [],
        "tes": []
    }')

PARTIAL_ID=$(echo $PARTIAL_CREATE_RESPONSE | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)

if [ -n "$PARTIAL_ID" ]; then
    log_success "创建排班成功（部分身份字段为空）"
    TEST_SCHEDULE_IDS+=("$PARTIAL_ID")
    echo "响应: $PARTIAL_CREATE_RESPONSE" | head -c 200
    echo ""
else
    log_error "创建排班失败（部分身份字段为空）"
    echo "响应: $PARTIAL_CREATE_RESPONSE"
fi

# 输出测试结果
echo ""
echo "========================================"
echo "测试结果统计"
echo "========================================"
echo "总测试数: $TOTAL_TESTS"
echo -e "通过: ${GREEN}$PASSED_TESTS${NC}"
echo -e "失败: ${RED}$FAILED_TESTS${NC}"
echo "========================================"

# 保存测试结果到文件
{
    echo "评审排班CRUD测试结果"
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
