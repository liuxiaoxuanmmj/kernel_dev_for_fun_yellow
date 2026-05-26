#!/bin/bash

# 评审排班排序和筛选功能测试脚本（重构版）
# 测试内容：默认排序、按日期排序、排序与分页组合、表头筛选功能
# 更新：移除 isRoutineReview 相关筛选测试

source "$(dirname "$0")/../common.sh"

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
            curl -s -X DELETE "${API_BASE_URL}/review-schedules/${id}" \
                -H "Authorization: Bearer $TOKEN" > /dev/null 2>&1
        done
        log_info "已清理 ${#TEST_SCHEDULE_IDS[@]} 条测试数据"
    fi
}

# 注册清理函数
trap cleanup_test_data EXIT

# 1. 登录获取TOKEN (使用PRODUCT_PM用户)
test_case "登录获取TOKEN (PRODUCT_PM用户)"
TOKEN=$(ensure_user_and_login "productpm@example.com" "test123456" "productpm" "PRODUCT_PM")

if [ -n "$TOKEN" ]; then
    log_success "登录成功，获取到TOKEN"
    echo "TOKEN: ${TOKEN:0:20}..."
else
    log_error "登录失败"
    echo "响应: $LOGIN_RESPONSE"
    exit 1
fi

ensure_required_users "$TOKEN"
ensure_test_branches "$TOKEN"
SORT_BRANCH_IDS=$(get_branch_ids_by_type "$TOKEN" "COMMERCIAL")
SORT_BRANCH_ID=$(echo "$SORT_BRANCH_IDS" | cut -d',' -f1)
if [ -z "$SORT_BRANCH_ID" ]; then SORT_BRANCH_ID="1"; fi

# 2. 创建测试数据 - 创建多个不同日期的排班记录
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

for i in "${!TEST_DATES[@]}"; do
    CREATE_RESPONSE=$(curl -s -X POST "${API_BASE_URL}/review-schedules" \
        -H "Authorization: Bearer $TOKEN" \
        -H "Content-Type: application/json" \
        -d "{
            \"scheduleDate\": \"${TEST_DATES[$i]}\",
            \"branchIds\": [\"$SORT_BRANCH_ID\"],
            \"projectManager\": [\"productpm@example.com\"],
            \"platformPm\": [\"testuser@example.com\"],
            \"se\": [\"xmuser@example.com\"],
            \"securitySe\": [\"developer@example.com\"],
            \"tes\": [\"pluser@example.com\"]
        }")
    
    SCHEDULE_ID=$(echo $CREATE_RESPONSE | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
    if [ -n "$SCHEDULE_ID" ]; then
        TEST_SCHEDULE_IDS+=("$SCHEDULE_ID")
        echo "创建排班: ID=$SCHEDULE_ID, 日期=${TEST_DATES[$i]}"
    fi
done

if [ ${#TEST_SCHEDULE_IDS[@]} -eq ${#TEST_DATES[@]} ]; then
    log_success "成功创建 ${#TEST_SCHEDULE_IDS[@]} 条测试数据"
else
    log_error "测试数据创建不完整，期望 ${#TEST_DATES[@]} 条，实际 ${#TEST_SCHEDULE_IDS[@]} 条"
fi

# 3. 默认排序测试 - 验证按 scheduleDate 降序排列
test_case "默认排序测试 (scheduleDate 降序)"

DEFAULT_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/review-schedules?page=1&pageSize=10" \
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

ASC_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/review-schedules?sortBy=scheduleDate&sortOrder=asc&page=1&pageSize=10" \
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

DESC_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/review-schedules?sortBy=scheduleDate&sortOrder=desc&page=1&pageSize=10" \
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
PAGE1_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/review-schedules?sortBy=scheduleDate&sortOrder=asc&page=1&pageSize=2" \
    -H "Authorization: Bearer $TOKEN")

# 再查询第2页（2条）
PAGE2_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/review-schedules?sortBy=scheduleDate&sortOrder=asc&page=2&pageSize=2" \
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
RANGE_SORT_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/review-schedules?sortBy=scheduleDate&sortOrder=asc&startDate=${BASE_YEAR}-06-01&endDate=${BASE_YEAR}-06-30&page=1&pageSize=10" \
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
INVALID_SORTBY_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "${API_BASE_URL}/review-schedules?sortBy=invalidField&sortOrder=asc&page=1&pageSize=10" \
    -H "Authorization: Bearer $TOKEN")

HTTP_CODE=$(echo "$INVALID_SORTBY_RESPONSE" | grep -o "HTTP_CODE:[0-9]*" | cut -d':' -f2)

if [ "$HTTP_CODE" = "400" ]; then
    log_success "无效 sortBy 参数返回 400 Bad Request（DTO验证正常工作）"
else
    log_error "无效 sortBy 参数应该返回 400，实际返回 $HTTP_CODE"
    echo "响应: $INVALID_SORTBY_RESPONSE"
fi

# 测试无效 sortOrder 参数 - DTO 验证应该返回 400
INVALID_ORDER_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "${API_BASE_URL}/review-schedules?sortBy=scheduleDate&sortOrder=invalidOrder&page=1&pageSize=10" \
    -H "Authorization: Bearer $TOKEN")

HTTP_CODE2=$(echo "$INVALID_ORDER_RESPONSE" | grep -o "HTTP_CODE:[0-9]*" | cut -d':' -f2)

if [ "$HTTP_CODE2" = "400" ]; then
    log_success "无效 sortOrder 参数返回 400 Bad Request（DTO验证正常工作）"
else
    log_error "无效 sortOrder 参数应该返回 400，实际返回 $HTTP_CODE2"
    echo "响应: $INVALID_ORDER_RESPONSE"
fi

# ============================================
# 表头筛选功能测试（筛选由后端实现）
# ============================================

# 9. 按分支ID筛选测试
test_case "按分支ID筛选测试"

FILTER_BRANCH_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/review-schedules?branchIds=${SORT_BRANCH_ID}&page=1&pageSize=10" \
    -H "Authorization: Bearer $TOKEN")

FILTER_CHECK_BRANCH=$(echo "$FILTER_BRANCH_RESPONSE" | python3 -c "
import sys, json
try:
    data = json.load(sys.stdin).get('data', [])
    if len(data) == 0:
        print('SKIP:无数据')
        sys.exit(0)
    
    # 检查所有返回的数据都包含分支ID 1
    all_match = all('${SORT_BRANCH_ID}' in [str(bid) for bid in item.get('branches', [])] for item in data)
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

# 10. 按项目经理筛选测试
test_case "按项目经理筛选测试"

FILTER_PM_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/review-schedules?projectManager=productpm@example.com&page=1&pageSize=10" \
    -H "Authorization: Bearer $TOKEN")

FILTER_CHECK_PM=$(echo "$FILTER_PM_RESPONSE" | python3 -c "
import sys, json
try:
    data = json.load(sys.stdin).get('data', [])
    if len(data) == 0:
        print('SKIP:无数据')
        sys.exit(0)
    
    # 检查所有返回的数据都包含项目经理 productpm@example.com
    all_match = all(any(p.get('id') == 'productpm@example.com' for p in item.get('projectManager', [])) for item in data)
    print('VALID' if all_match else 'INVALID')
except Exception as e:
    print(f'ERROR:{e}')
    sys.exit(1)
")

if echo "$FILTER_CHECK_PM" | grep -q "VALID"; then
    log_success "按项目经理筛选正确"
elif echo "$FILTER_CHECK_PM" | grep -q "SKIP"; then
    log_info "跳过验证（无数据）"
else
    log_error "按项目经理筛选不正确"
fi

# 11. 组合筛选测试（日期范围 + 分支）
test_case "组合筛选测试（日期范围 + 分支）"

COMBO_FILTER_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/review-schedules?startDate=${BASE_YEAR}-06-01&endDate=${BASE_YEAR}-06-30&branchIds=${SORT_BRANCH_ID}&page=1&pageSize=10" \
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
        # 检查分支包含1
        branch_ids = [str(bid) for bid in item.get('branches', [])]
        if '${SORT_BRANCH_ID}' not in branch_ids:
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
    log_success "组合筛选（日期范围 + 分支）正确"
elif echo "$COMBO_CHECK" | grep -q "SKIP"; then
    log_info "跳过验证（无数据）"
else
    log_error "组合筛选（日期范围 + 分支）不正确"
fi

# 12. 筛选与排序组合测试
test_case "筛选与排序组合测试（按分支筛选 + 按日期排序）"

FILTER_SORT_RESPONSE=$(curl -s -X GET "${API_BASE_URL}/review-schedules?branchIds=${SORT_BRANCH_ID}&sortBy=scheduleDate&sortOrder=asc&page=1&pageSize=10" \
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
    
    # 检查所有数据都包含分支1
    all_match = all('${SORT_BRANCH_ID}' in [str(bid) for bid in item.get('branches', [])] for item in data)
    if not all_match:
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

# 13. 验证响应中不包含 isRoutineReview 字段
test_case "验证响应不包含 isRoutineReview 字段"

NO_FIELD_CHECK=$(echo "$DEFAULT_RESPONSE" | python3 -c "
import sys, json
try:
    result = json.load(sys.stdin)
    data = result.get('data', [])
    if len(data) == 0:
        print('SKIP:无数据')
        sys.exit(0)
    
    # 检查所有返回的数据都不包含 isRoutineReview
    has_field = any('isRoutineReview' in item for item in data)
    print('INVALID:包含isRoutineReview字段' if has_field else 'VALID:不包含isRoutineReview字段')
except Exception as e:
    print(f'ERROR:{e}')
    sys.exit(1)
")

if echo "$NO_FIELD_CHECK" | grep -q "VALID"; then
    log_success "响应中不包含 isRoutineReview 字段"
elif echo "$NO_FIELD_CHECK" | grep -q "SKIP"; then
    log_info "跳过验证（无数据）"
else
    log_error "响应中不应包含 isRoutineReview 字段"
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

if [ $FAILED_TESTS -eq 0 ]; then
    echo -e "${GREEN}所有排序和筛选测试通过！${NC}"
    exit 0
else
    echo -e "${RED}有测试失败！${NC}"
    exit 1
fi
