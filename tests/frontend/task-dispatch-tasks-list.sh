#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

TEST_NAME="任务下发-获取任务列表"

print_header "$TEST_NAME"
print_test_info

print_step 1 "登录获取Token"
login_response=$(login_and_get_token)

if check_login_success "$login_response"; then
    print_success "登录成功"
    token=$(extract_token "$login_response")
else
    print_failure "登录失败"
    echo "响应: $login_response"
    print_test_failed "$TEST_NAME"
    exit 1
fi

print_step 2 "获取任务列表"
response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/dispatcher/tasks" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$response")
body=$(extract_response_body "$response")

if [ "$http_code" = "200" ]; then
    print_success "获取任务列表成功 (HTTP $http_code)"
else
    print_failure "获取任务列表失败 (HTTP $http_code)"
    echo "响应: $body"
    print_test_failed "$TEST_NAME"
    exit 1
fi

print_step 3 "验证返回数据结构"
if echo "$body" | grep -q '"tasks"'; then
    print_success "返回数据包含tasks字段"
else
    print_failure "返回数据缺少tasks字段"
fi

if echo "$body" | grep -q '"total"'; then
    print_success "返回数据包含total字段"
else
    print_failure "返回数据缺少total字段"
fi

print_step 4 "验证任务列表数据结构完整性（参考 simulate-*.ts）"
# 验证测试类型字段
if echo "$body" | grep -q '"testType"'; then
    print_success "返回数据包含testType字段"
else
    print_failure "返回数据缺少testType字段"
fi

# 验证测试服务字段
if echo "$body" | grep -q '"testServices"'; then
    print_success "返回数据包含testServices字段"
else
    print_failure "返回数据缺少testServices字段"
fi

# 验证任务来源字段
if echo "$body" | grep -q '"taskSource"'; then
    print_success "返回数据包含taskSource字段"
else
    print_failure "返回数据缺少taskSource字段"
fi

print_step 5 "验证测试类型值（参考 simulate-*.ts）"
# 检查是否包含标准测试类型
test_types=("KERNEL_FUNC_MEMORY" "KERNEL_FUNC_SCHEDULE" "KERNEL_FUNC_STORAGE" "MICRO_PERF_HMBENCHMARK" "KERNEL_STABILITY_STORAGE")
found_types=0
for test_type in "${test_types[@]}"; do
    if echo "$body" | grep -q "\"$test_type\""; then
        print_success "返回数据包含测试类型: $test_type"
        found_types=$((found_types + 1))
    fi
done
if [ "$found_types" -gt 0 ]; then
    print_success "共找到 $found_types 种标准测试类型"
fi

print_step 6 "验证任务状态（参考 simulate-*.ts）"
# 检查是否包含标准任务状态
statuses=("RUNNING" "COMPLETED" "TERMINATED" "CANCELLED")
found_statuses=0
for status in "${statuses[@]}"; do
    if echo "$body" | grep -q "\"$status\""; then
        print_success "返回数据包含任务状态: $status"
        found_statuses=$((found_statuses + 1))
    fi
done
if [ "$found_statuses" -gt 0 ]; then
    print_success "共找到 $found_statuses 种任务状态"
fi

print_step 7 "验证任务来源类型"
# 检查是否包含个人任务和版本任务
if echo "$body" | grep -q '"PERSONAL"'; then
    print_success "返回数据包含个人任务"
fi
if echo "$body" | grep -q '"VERSION"'; then
    print_success "返回数据包含版本任务"
fi

print_step 8 "验证数据类型"
if echo "$body" | python3 -c "import sys,json; d=json.load(sys.stdin); assert isinstance(d.get('tasks'), list), 'tasks must be array'; assert isinstance(d.get('total'), int), 'total must be integer'; print('OK')" 2>/dev/null; then
    print_success "数据类型验证通过"
else
    print_failure "数据类型验证失败"
fi

echo ""
echo "完整响应:"
echo "$body" | python3 -m json.tool 2>/dev/null || echo "$body"

print_test_passed "$TEST_NAME"
exit 0