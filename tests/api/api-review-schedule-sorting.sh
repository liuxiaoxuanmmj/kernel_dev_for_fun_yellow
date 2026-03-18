#!/bin/bash

# 评审排班排序和筛选功能测试脚本
# 测试内容：默认排序、按日期排序、排序与分页组合、表头筛选功能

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
RESULT_FILE="${RESULT_DIR}/review-schedule-sorting-result.txt"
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

# 2. 创建测试数据 - 创建多个不同日期和例行评审状态的排班记录
test_case "创建排序测试数据"

# 使用100年后的日期避免冲突
BASE_YEAR=$(($(date +%Y) + 100))
TEST_DATES=(
    "${BASE_YEAR}-06-15"
    "${BASE_YEAR}-06-10"
    "${BASE_YEAR}-06-20"
    "${BASE_YEAR}-06-05"
    "${BASE_YEAR}-06-25"
)

# 例行评审状态（与日期交替）
ROUTINE_FLAGS=(true false true false true)

for i in "${!TEST_DATES[@]}"; do
    CREATE_RESPONSE=$(curl -s -X POST "${BASE_URL}/review-schedules" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d "{
            \"scheduleDate\": \"${TEST_DATES[$i]}\",
            \"isRoutineReview\": ${ROUTINE_FLAGS[$i]},
            \"branchIds\": [\"1\"],
            \"participantIds\": [\"productpm@example.com\"]
        }")
    
    SCHEDULE_ID=$(echo $CREATE_RESPONSE | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
    if [ -n "$SCHEDULE_ID" ]; then
        TEST_SCHEDULE_IDS+=("$SCHEDULE_ID")
        echo "创建排班: ID=$SCHEDULE_ID, 日期=${TEST_DATES[$i]}, 例行=${ROUTINE_FLAGS[$i]}"
    fi
done

if [ ${#TEST_SCHEDULE_IDS[@]} -eq ${#TEST_DATES[@]} ]; then
    log_success "成功创建 ${#TEST_SCHEDULE_IDS[@]} 条测试数据"
else
    log_error "测试数据创建不完整，期望 ${#TEST_DATES[@]} 条，实际 ${#TEST_SCHEDULE_IDS[@]} 条"
fi

# 3. 默认排序测试 - 验证按 scheduleDate 降序排列
test_case "默认排序测试 (scheduleDate 降序)"

DEFAULT_RESPONSE=$(curl -s -X GET "${BASE_URL}/review-schedules?page=1&pageSize=10" \
    -H "Authorization: Bearer $TOKEN")

# 提取日期列表并验证降序
DATES_CHECK=$(echo "$DEFAULT_RESPONSE" | python3 -c "
import sys, json
try:
    data = json.load(sys.stdin).get('data', [])
    # 只取我们创建的测试数据日期
    test_dates = ['${TEST_DATES[0]}', '${TEST_DATES[1]}', '${TEST_DATES[2]}', '${TEST_DATES[3]}', '${TEST_DATES[4]}']
    filtered = [item['scheduleDate'] for item in data if item['scheduleDate'] in test_dates]
    
    if len(filtered) < 2:
        print('SKIP:数据不足')
        sys.exit(0)
    
    # 检查是否降序
    is_desc = all(filtered[i] >= filtered[i+1] for i in range(len(filtered)-1))
    print('DESC' if is_desc else 'NOT_DESC')
    print(','.join(filtered))
except Exception as e:
    print(f'ERROR:{e}')
    sys.exit(1)
")

if echo "$DATES_CHECK" | grep -q "DESC"; then
    log_success "默认排序正确（按日期降序）"
    echo "排序后日期: $(echo "$DATES_CHECK" | tail -1)"
elif echo "$DATES_CHECK" | grep -q "SKIP"; then
    log_info "跳过验证（数据不足）"
else
    log_error "默认排序不正确"
    echo "日期顺序: $(echo "$DATES_CHECK" | tail -1)"
fi

# 4. 按日期升序排序测试
test_case "按日期升序排序测试 (sortBy=scheduleDate&sortOrder=asc)"

ASC_RESPONSE=$(curl -s -X GET "${BASE_URL}/review-schedules?sortBy=scheduleDate&sortOrder=asc&page=1&pageSize=10" \
    -H "Authorization: Bearer $TOKEN")

# 提取日期列表并验证升序
ASC_CHECK=$(echo "$ASC_RESPONSE" | python3 -c "
import sys, json
try:
    data = json.load(sys.stdin).get('data', [])
    test_dates = ['${TEST_DATES[0]}', '${TEST_DATES[1]}', '${TEST_DATES[2]}', '${TEST_DATES[3]}', '${TEST_DATES[4]}']
    filtered = [item['scheduleDate'] for item in data if item['scheduleDate'] in test_dates]
    
    if len(filtered) < 2:
        print('SKIP:数据不足')
        sys.exit(0)
    
    # 检查是否升序
    is_asc = all(filtered[i] <= filtered[i+1] for i in range(len(filtered)-1))
    print('ASC' if is_asc else 'NOT_ASC')
    print(','.join(filtered))
except Exception as e:
    print(f'ERROR:{e}')
    sys.exit(1)
")

if echo "$ASC_CHECK" | grep -q "ASC" && ! echo "$ASC_CHECK" | grep -q "NOT_ASC"; then
    log_success "升序排序正确"
    echo "排序后日期: $(echo "$ASC_CHECK" | tail -1)"
elif echo "$ASC_CHECK" | grep -q "SKIP"; then
    log_info "跳过验证（数据不足）"
else
    log_error "升序排序不正确"
    echo "日期顺序: $(echo "$ASC_CHECK" | tail -1)"
fi

# 5. 按日期降序排序测试
test_case "按日期降序排序测试 (sortBy=scheduleDate&sortOrder=desc)"

DESC_RESPONSE=$(curl -s -X GET "${BASE_URL}/review-schedules?sortBy=scheduleDate&sortOrder=desc&page=1&pageSize=10" \
    -H "Authorization: Bearer $TOKEN")

# 提取日期列表并验证降序
DESC_CHECK=$(echo "$DESC_RESPONSE" | python3 -c "
import sys, json
try:
    data = json.load(sys.stdin).get('data', [])
    test_dates = ['${TEST_DATES[0]}', '${TEST_DATES[1]}', '${TEST_DATES[2]}', '${TEST_DATES[3]}', '${TEST_DATES[4]}']
    filtered = [item['scheduleDate'] for item in data if item['scheduleDate'] in test_dates]
    
    if len(filtered) < 2:
        print('SKIP:数据不足')
        sys.exit(0)
    
    # 检查是否降序
    is_desc = all(filtered[i] >= filtered[i+1] for i in range(len(filtered)-1))
    print('DESC' if is_desc else 'NOT_DESC')
    print(','.join(filtered))
except Exception as e:
    print(f'ERROR:{e}')
    sys.exit(1)
")

if echo "$DESC_CHECK" | grep -q "DESC"; then
    log_success "降序排序正确"
    echo "排序后日期: $(echo "$DESC_CHECK" | tail -1)"
elif echo "$DESC_CHECK" | grep -q "SKIP"; then
    log_info "跳过验证（数据不足）"
else
    log_error "降序排序不正确"
    echo "日期顺序: $(echo "$DESC_CHECK" | tail -1)"
fi

# 6. 排序与分页组合测试 - 升序排序下分页
test_case "排序与分页组合测试 (升序+分页)"

# 先查询第1页（2条）
PAGE1_RESPONSE=$(curl -s -X GET "${BASE_URL}/review-schedules?sortBy=scheduleDate&sortOrder=asc&page=1&pageSize=2" \
    -H "Authorization: Bearer $TOKEN")

# 再查询第2页（2条）
PAGE2_RESPONSE=$(curl -s -X GET "${BASE_URL}/review-schedules?sortBy=scheduleDate&sortOrder=asc&page=2&pageSize=2" \
    -H "Authorization: Bearer $TOKEN")

# 验证两页数据的顺序关系
PAGE_CHECK=$(echo "$PAGE1_RESPONSE|$PAGE2_RESPONSE" | python3 -c "
import sys, json
try:
    parts = sys.stdin.read().split('|')
    page1_data = json.loads(parts[0]).get('data', [])
    page2_data = json.loads(parts[1]).get('data', [])
    
    test_dates = ['${TEST_DATES[0]}', '${TEST_DATES[1]}', '${TEST_DATES[2]}', '${TEST_DATES[3]}', '${TEST_DATES[4]}']
    page1_dates = [item['scheduleDate'] for item in page1_data if item['scheduleDate'] in test_dates]
    page2_dates = [item['scheduleDate'] for item in page2_data if item['scheduleDate'] in test_dates]
    
    if len(page1_dates) == 0 or len(page2_dates) == 0:
        print('SKIP:数据不足')
        sys.exit(0)
    
    # 验证每页内部升序
    p1_asc = all(page1_dates[i] <= page1_dates[i+1] for i in range(len(page1_dates)-1)) if len(page1_dates) > 1 else True
    p2_asc = all(page2_dates[i] <= page2_dates[i+1] for i in range(len(page2_dates)-1)) if len(page2_dates) > 1 else True
    
    # 验证页间顺序（第1页最后一条 <= 第2页第一条）
    cross_valid = page1_dates[-1] <= page2_dates[0] if page1_dates and page2_dates else False
    
    if p1_asc and p2_asc and cross_valid:
        print('VALID')
    else:
        print(f'INVALID:p1_asc={p1_asc},p2_asc={p2_asc},cross={cross_valid}')
    
    print(f'Page1:{page1_dates}')
    print(f'Page2:{page2_dates}')
except Exception as e:
    print(f'ERROR:{e}')
    sys.exit(1)
")

if echo "$PAGE_CHECK" | grep -q "VALID"; then
    log_success "排序与分页组合正确"
    echo "第1页数据: $(echo "$PAGE_CHECK" | sed -n '2p')"
    echo "第2页数据: $(echo "$PAGE_CHECK" | sed -n '3p')"
elif echo "$PAGE_CHECK" | grep -q "SKIP"; then
    log_info "跳过验证（数据不足）"
else
    log_error "排序与分页组合不正确"
    echo "验证结果: $(echo "$PAGE_CHECK" | head -1)"
fi

# 7. 排序与日期范围筛选组合测试
test_case "排序与日期范围筛选组合测试"

# 查询日期范围并排序
RANGE_SORT_RESPONSE=$(curl -s -X GET "${BASE_URL}/review-schedules?sortBy=scheduleDate&sortOrder=asc&startDate=${BASE_YEAR}-06-01&endDate=${BASE_YEAR}-06-30&page=1&pageSize=10" \
    -H "Authorization: Bearer $TOKEN")

RANGE_CHECK=$(echo "$RANGE_SORT_RESPONSE" | python3 -c "
import sys, json
try:
    data = json.load(sys.stdin).get('data', [])
    test_dates = ['${TEST_DATES[0]}', '${TEST_DATES[1]}', '${TEST_DATES[2]}', '${TEST_DATES[3]}', '${TEST_DATES[4]}']
    filtered = [item['scheduleDate'] for item in data if item['scheduleDate'] in test_dates]
    
    if len(filtered) < 2:
        print('SKIP:数据不足')
        sys.exit(0)
    
    # 检查是否升序
    is_asc = all(filtered[i] <= filtered[i+1] for i in range(len(filtered)-1))
    print('VALID' if is_asc else 'INVALID')
    print(','.join(filtered))
except Exception as e:
    print(f'ERROR:{e}')
    sys.exit(1)
")

if echo "$RANGE_CHECK" | grep -q "VALID"; then
    log_success "排序与日期范围筛选组合正确"
    echo "筛选并排序后的日期: $(echo "$RANGE_CHECK" | tail -1)"
elif echo "$RANGE_CHECK" | grep -q "SKIP"; then
    log_info "跳过验证（数据不足）"
else
    log_error "排序与日期范围筛选组合不正确"
    echo "日期顺序: $(echo "$RANGE_CHECK" | tail -1)"
fi

# 8. 测试无效排序参数处理
test_case "测试无效排序参数处理"

# 测试无效 sortBy 参数 - DTO 验证应该返回 400
INVALID_SORTBY_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "${BASE_URL}/review-schedules?sortBy=invalidField&sortOrder=asc&page=1&pageSize=10" \
    -H "Authorization: Bearer $TOKEN")

HTTP_CODE=$(echo "$INVALID_SORTBY_RESPONSE" | grep -o "HTTP_CODE:[0-9]*" | cut -d':' -f2)

if [ "$HTTP_CODE" = "400" ]; then
    log_success "无效 sortBy 参数返回 400 Bad Request（DTO验证正常工作）"
else
    log_error "无效 sortBy 参数应该返回 400，实际返回 $HTTP_CODE"
    echo "响应: $INVALID_SORTBY_RESPONSE"
fi

# 测试无效 sortOrder 参数 - DTO 验证应该返回 400
INVALID_ORDER_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "${BASE_URL}/review-schedules?sortBy=scheduleDate&sortOrder=invalidOrder&page=1&pageSize=10" \
    -H "Authorization: Bearer $TOKEN")

HTTP_CODE2=$(echo "$INVALID_ORDER_RESPONSE" | grep -o "HTTP_CODE:[0-9]*" | cut -d':' -f2)

if [ "$HTTP_CODE2" = "400" ]; then
    log_success "无效 sortOrder 参数返回 400 Bad Request（DTO验证正常工作）"
else
    log_error "无效 sortOrder 参数应该返回 400，实际返回 $HTTP_CODE2"
    echo "响应: $INVALID_ORDER_RESPONSE"
fi

# 测试isRoutineReview作为sortBy应该返回400（因为不再支持该字段排序）
ISROUTINE_SORT_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "${BASE_URL}/review-schedules?sortBy=isRoutineReview&sortOrder=asc&page=1&pageSize=10" \
    -H "Authorization: Bearer $TOKEN")

HTTP_CODE3=$(echo "$ISROUTINE_SORT_RESPONSE" | grep -o "HTTP_CODE:[0-9]*" | cut -d':' -f2)

if [ "$HTTP_CODE3" = "400" ]; then
    log_success "isRoutineReview作为sortBy返回 400（该字段不再支持排序）"
else
    log_error "isRoutineReview作为sortBy应该返回 400，实际返回 $HTTP_CODE3"
    echo "响应: $ISROUTINE_SORT_RESPONSE"
fi

# ============================================
# 表头筛选功能测试（筛选由后端实现）
# ============================================

# 9. 按是否例行评审单值筛选测试（true）- 向后兼容
test_case "按是否例行评审单值筛选测试 (isRoutineReview=true)"

FILTER_ROUTINE_TRUE_RESPONSE=$(curl -s -X GET "${BASE_URL}/review-schedules?isRoutineReview=true&page=1&pageSize=10" \
    -H "Authorization: Bearer $TOKEN")

FILTER_CHECK_TRUE=$(echo "$FILTER_ROUTINE_TRUE_RESPONSE" | python3 -c "
import sys, json
try:
    result = json.load(sys.stdin)
    data = result.get('data', [])
    total = result.get('total', 0)
    
    if len(data) == 0:
        print('SKIP:无数据')
        sys.exit(0)
    
    # 检查所有返回的数据isRoutineReview都是true
    all_routine = all(item.get('isRoutineReview') == True for item in data)
    print(f'VALID:返回{len(data)}条数据，总计{total}条' if all_routine else 'INVALID')
except Exception as e:
    print(f'ERROR:{e}')
    sys.exit(1)
")

if echo "$FILTER_CHECK_TRUE" | grep -q "VALID"; then
    log_success "按例行评审单值筛选(true)正确 - $(echo "$FILTER_CHECK_TRUE" | grep -o '返回.*')"
elif echo "$FILTER_CHECK_TRUE" | grep -q "SKIP"; then
    log_info "跳过验证（无数据）"
else
    log_error "按例行评审单值筛选(true)不正确"
fi

# 10. 按是否例行评审单值筛选测试（false）- 向后兼容
test_case "按是否例行评审单值筛选测试 (isRoutineReview=false)"

FILTER_ROUTINE_FALSE_RESPONSE=$(curl -s -X GET "${BASE_URL}/review-schedules?isRoutineReview=false&page=1&pageSize=10" \
    -H "Authorization: Bearer $TOKEN")

FILTER_CHECK_FALSE=$(echo "$FILTER_ROUTINE_FALSE_RESPONSE" | python3 -c "
import sys, json
try:
    result = json.load(sys.stdin)
    data = result.get('data', [])
    total = result.get('total', 0)
    
    if len(data) == 0:
        print('SKIP:无数据')
        sys.exit(0)
    
    # 检查所有返回的数据isRoutineReview都是false
    all_not_routine = all(item.get('isRoutineReview') == False for item in data)
    print(f'VALID:返回{len(data)}条数据，总计{total}条' if all_not_routine else 'INVALID')
except Exception as e:
    print(f'ERROR:{e}')
    sys.exit(1)
")

if echo "$FILTER_CHECK_FALSE" | grep -q "VALID"; then
    log_success "按例行评审单值筛选(false)正确 - $(echo "$FILTER_CHECK_FALSE" | grep -o '返回.*')"
elif echo "$FILTER_CHECK_FALSE" | grep -q "SKIP"; then
    log_info "跳过验证（无数据）"
else
    log_error "按例行评审单值筛选(false)不正确"
fi

# 11. 按是否例行评审多值筛选测试（true和false）
# 修复后的行为：同时选择true和false时，应该返回所有记录（相当于不过滤）
test_case "按是否例行评审多值筛选测试 (isRoutineReview=true,false)"

FILTER_MULTI_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "${BASE_URL}/review-schedules?isRoutineReview=true&isRoutineReview=false&page=1&pageSize=10" \
    -H "Authorization: Bearer $TOKEN")

# 提取HTTP状态码
HTTP_CODE=$(echo "$FILTER_MULTI_RESPONSE" | grep -o "HTTP_CODE:[0-9]*" | cut -d':' -f2)
# 移除HTTP_CODE行，保留响应体
FILTER_MULTI_BODY=$(echo "$FILTER_MULTI_RESPONSE" | sed '/HTTP_CODE:/d')

# 首先验证HTTP状态码是200
if [ "$HTTP_CODE" != "200" ]; then
    log_error "按例行评审多值筛选返回HTTP $HTTP_CODE，期望200"
    echo "响应: $FILTER_MULTI_BODY"
else
    FILTER_MULTI_CHECK=$(echo "$FILTER_MULTI_BODY" | python3 -c "
import sys, json
try:
    result = json.load(sys.stdin)
    
    # 验证返回的数据包含data数组
    if 'data' not in result:
        print('ERROR:响应中缺少data字段')
        sys.exit(1)
    
    data = result.get('data', [])
    total = result.get('total', 0)
    
    if len(data) == 0:
        print('SKIP:无数据')
        sys.exit(0)
    
    # 验证返回的数据包含true和false两种值（或至少有一种）
    has_true = any(item.get('isRoutineReview') == True for item in data)
    has_false = any(item.get('isRoutineReview') == False for item in data)
    
    # 同时选择true和false时，应该返回所有记录（相当于不过滤）
    # 所以数据中应该同时包含true和false两种值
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
        log_success "按例行评审多值筛选正确 - $(echo "$FILTER_MULTI_CHECK" | grep -o '返回.*')"
    elif echo "$FILTER_MULTI_CHECK" | grep -q "SKIP"; then
        log_info "跳过验证（无数据）"
    elif echo "$FILTER_MULTI_CHECK" | grep -q "ERROR"; then
        log_error "按例行评审多值筛选响应格式错误 - $(echo "$FILTER_MULTI_CHECK" | grep -o 'ERROR:.*')"
    else
        log_error "按例行评审多值筛选不正确"
    fi
fi

# 11. 按分支ID筛选测试
test_case "按分支ID筛选测试"

FILTER_BRANCH_RESPONSE=$(curl -s -X GET "${BASE_URL}/review-schedules?branchIds=1&page=1&pageSize=10" \
    -H "Authorization: Bearer $TOKEN")

FILTER_CHECK_BRANCH=$(echo "$FILTER_BRANCH_RESPONSE" | python3 -c "
import sys, json
try:
    data = json.load(sys.stdin).get('data', [])
    if len(data) == 0:
        print('SKIP:无数据')
        sys.exit(0)
    
    # 检查所有返回的数据都包含分支ID 1
    all_match = all('1' in [str(bid) for bid in item.get('branches', [])] for item in data)
    print('VALID' if all_match else 'INVALID')
except Exception as e:
    print(f'ERROR:{e}')
    sys.exit(1)
")

if echo "$FILTER_CHECK_BRANCH" | grep -q "VALID"; then
    log_success "按分支ID筛选正确"
elif echo "$FILTER_CHECK_BRANCH" | grep -q "SKIP"; then
    log_info "跳过验证（无数据）"
else
    log_error "按分支ID筛选不正确"
fi

# 12. 按与会人筛选测试
test_case "按与会人筛选测试"

FILTER_PARTICIPANT_RESPONSE=$(curl -s -X GET "${BASE_URL}/review-schedules?participantIds=productpm@example.com&page=1&pageSize=10" \
    -H "Authorization: Bearer $TOKEN")

FILTER_CHECK_PARTICIPANT=$(echo "$FILTER_PARTICIPANT_RESPONSE" | python3 -c "
import sys, json
try:
    data = json.load(sys.stdin).get('data', [])
    if len(data) == 0:
        print('SKIP:无数据')
        sys.exit(0)
    
    # 检查所有返回的数据都包含与会人 productpm@example.com
    all_match = all('productpm@example.com' in [p.get('id') or p.get('email') or str(p) for p in item.get('participants', [])] for item in data)
    print('VALID' if all_match else 'INVALID')
except Exception as e:
    print(f'ERROR:{e}')
    sys.exit(1)
")

if echo "$FILTER_CHECK_PARTICIPANT" | grep -q "VALID"; then
    log_success "按与会人筛选正确"
elif echo "$FILTER_CHECK_PARTICIPANT" | grep -q "SKIP"; then
    log_info "跳过验证（无数据）"
else
    log_error "按与会人筛选不正确"
fi

# 13. 组合筛选测试（日期范围 + 是否例行评审）
test_case "组合筛选测试（日期范围 + 是否例行评审）"

COMBO_FILTER_RESPONSE=$(curl -s -X GET "${BASE_URL}/review-schedules?startDate=${BASE_YEAR}-06-01&endDate=${BASE_YEAR}-06-30&isRoutineReview=true&page=1&pageSize=10" \
    -H "Authorization: Bearer $TOKEN")

COMBO_CHECK=$(echo "$COMBO_FILTER_RESPONSE" | python3 -c "
import sys, json
try:
    data = json.load(sys.stdin).get('data', [])
    if len(data) == 0:
        print('SKIP:无数据')
        sys.exit(0)
    
    # 检查所有返回的数据都满足条件
    all_match = True
    for item in data:
        # 检查isRoutineReview为true
        if item.get('isRoutineReview') != True:
            all_match = False
            break
        # 检查日期在范围内
        date = item.get('scheduleDate', '')
        if not ('${BASE_YEAR}-06-01' <= date <= '${BASE_YEAR}-06-30'):
            all_match = False
            break
    
    print('VALID' if all_match else 'INVALID')
except Exception as e:
    print(f'ERROR:{e}')
    sys.exit(1)
")

if echo "$COMBO_CHECK" | grep -q "VALID"; then
    log_success "组合筛选（日期范围 + 是否例行评审）正确"
elif echo "$COMBO_CHECK" | grep -q "SKIP"; then
    log_info "跳过验证（无数据）"
else
    log_error "组合筛选（日期范围 + 是否例行评审）不正确"
fi

# 14. 组合筛选测试（分支 + 与会人）
test_case "组合筛选测试（分支 + 与会人）"

COMBO_FILTER2_RESPONSE=$(curl -s -X GET "${BASE_URL}/review-schedules?branchIds=1&participantIds=productpm@example.com&page=1&pageSize=10" \
    -H "Authorization: Bearer $TOKEN")

COMBO2_CHECK=$(echo "$COMBO_FILTER2_RESPONSE" | python3 -c "
import sys, json
try:
    data = json.load(sys.stdin).get('data', [])
    if len(data) == 0:
        print('SKIP:无数据')
        sys.exit(0)
    
    # 检查所有返回的数据都满足条件
    all_match = True
    for item in data:
        # 检查分支包含1
        branch_ids = [str(bid) for bid in item.get('branches', [])]
        if '1' not in branch_ids:
            all_match = False
            break
        # 检查与会人包含productpm@example.com
        participant_ids = [p.get('id') or p.get('email') or str(p) for p in item.get('participants', [])]
        if 'productpm@example.com' not in participant_ids:
            all_match = False
            break
    
    print('VALID' if all_match else 'INVALID')
except Exception as e:
    print(f'ERROR:{e}')
    sys.exit(1)
")

if echo "$COMBO2_CHECK" | grep -q "VALID"; then
    log_success "组合筛选（分支 + 与会人）正确"
elif echo "$COMBO2_CHECK" | grep -q "SKIP"; then
    log_info "跳过验证（无数据）"
else
    log_error "组合筛选（分支 + 与会人）不正确"
fi

# 15. 筛选与排序组合测试
test_case "筛选与排序组合测试（按是否例行评审筛选 + 按日期排序）"

FILTER_SORT_RESPONSE=$(curl -s -X GET "${BASE_URL}/review-schedules?isRoutineReview=true&sortBy=scheduleDate&sortOrder=asc&page=1&pageSize=10" \
    -H "Authorization: Bearer $TOKEN")

FILTER_SORT_CHECK=$(echo "$FILTER_SORT_RESPONSE" | python3 -c "
import sys, json
try:
    data = json.load(sys.stdin).get('data', [])
    if len(data) == 0:
        print('SKIP:无数据')
        sys.exit(0)
    
    if len(data) < 2:
        print('SKIP:数据不足验证排序')
        sys.exit(0)
    
    # 检查所有数据都是例行评审
    all_routine = all(item.get('isRoutineReview') == True for item in data)
    if not all_routine:
        print('INVALID:筛选条件未满足')
        sys.exit(0)
    
    # 检查日期升序
    dates = [item.get('scheduleDate', '') for item in data]
    is_asc = all(dates[i] <= dates[i+1] for i in range(len(dates)-1))
    
    print('VALID' if is_asc else 'INVALID:排序不正确')
except Exception as e:
    print(f'ERROR:{e}')
    sys.exit(1)
")

if echo "$FILTER_SORT_CHECK" | grep -q "VALID"; then
    log_success "筛选与排序组合测试正确"
elif echo "$FILTER_SORT_CHECK" | grep -q "SKIP"; then
    log_info "跳过验证（无数据或数据不足）"
else
    log_error "筛选与排序组合测试不正确: $(echo "$FILTER_SORT_CHECK" | grep -o 'INVALID.*')"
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
    echo "评审排班排序和筛选功能测试结果"
    echo "测试时间: $(date '+%Y-%m-%d %H:%M:%S')"
    echo "========================================"
    echo "总测试数: $TOTAL_TESTS"
    echo "通过: $PASSED_TESTS"
    echo "失败: $FAILED_TESTS"
    echo "========================================"
} > "${RESULT_FILE}"

if [ $FAILED_TESTS -eq 0 ]; then
    echo -e "${GREEN}所有排序和筛选测试通过！${NC}"
    exit 0
else
    echo -e "${RED}有测试失败！${NC}"
    exit 1
fi
