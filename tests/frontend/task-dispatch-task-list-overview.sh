#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

TEST_NAME="任务下发-任务总览页面全量看护测试"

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

# 用于存储创建的任务ID，方便后续清理
created_task_ids=()

print_step 2 "创建测试任务（参考 simulate-*.ts 数据结构）"
# 创建多个不同状态的任务用于测试
create_test_task() {
    local task_name="$1"
    local test_cases="$2"
    local task_data="{
        \"device_id\": \"test-device-overview-$RANDOM\",
        \"device_sn\": \"TESTSN-OVERVIEW-$RANDOM\",
        \"device_ip\": \"192.168.1.$((RANDOM % 254 + 1))\",
        \"test_cases\": $test_cases,
        \"test_type\": \"KERNEL_FUNC_MEMORY\",
        \"created_by\": \"testuser@example.com\"
    }"
    
    create_response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "$API_BASE_URL/dispatcher/tasks" \
        -H "Authorization: Bearer $token" \
        -H "Content-Type: application/json" \
        -d "$task_data")
    
    http_code=$(extract_http_code "$create_response")
    body=$(extract_response_body "$create_response")
    
    if [ "$http_code" = "200" ] || [ "$http_code" = "201" ]; then
        local task_id=$(echo "$body" | grep -o '"id":[0-9]*' | cut -d':' -f2)
        echo "创建任务成功: $task_name (ID: $task_id)"
        created_task_ids+=("$task_id")
        return 0
    else
        echo "创建任务失败: $task_name (HTTP $http_code)"
        return 1
    fi
}

# 创建测试任务
create_test_task "功能测试任务" '["KERNEL_FUNC_MEMORY", "KERNEL_FUNC_SCHEDULE"]'
create_test_task "性能测试任务" '["MICRO_PERF_HMBENCHMARK", "MICRO_PERF_FIO"]'
create_test_task "稳定性测试任务" '["KERNEL_STABILITY_STORAGE"]'
create_test_task "混合测试任务" '["KERNEL_FUNC_MEMORY", "MICRO_PERF_HMBENCHMARK", "KERNEL_STABILITY_STORAGE"]'

print_success "已创建 ${#created_task_ids[@]} 个测试任务"

print_step 3 "获取任务列表（默认参数）"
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

print_step 4 "验证返回数据结构完整性"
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

if echo "$body" | grep -q '"status"'; then
    print_success "返回数据包含status字段"
else
    print_failure "返回数据缺少status字段"
fi

if echo "$body" | grep -q '"id"'; then
    print_success "返回数据包含id字段"
else
    print_failure "返回数据缺少id字段"
fi

print_step 5 "验证testServices数据结构（参考 simulate-*.ts）"
if echo "$body" | grep -q '"testServices"'; then
    print_success "返回数据包含testServices字段"
    
    if echo "$body" | grep -q '"level1"'; then
        print_success "testServices包含level1字段"
    else
        print_failure "testServices缺少level1字段"
    fi
    
    if echo "$body" | grep -q '"level2"'; then
        print_success "testServices包含level2字段"
    else
        print_failure "testServices缺少level2字段"
    fi
    
    if echo "$body" | grep -q '"passed"'; then
        print_success "testServices包含passed字段"
    else
        print_failure "testServices缺少passed字段"
    fi
    
    if echo "$body" | grep -q '"failed"'; then
        print_success "testServices包含failed字段"
    else
        print_failure "testServices缺少failed字段"
    fi
    
    if echo "$body" | grep -q '"total"'; then
        print_success "testServices包含total字段"
    else
        print_failure "testServices缺少total字段"
    fi
else
    print_failure "返回数据缺少testServices字段"
fi

print_step 6 "验证测试类型（参考 simulate-*.ts）"
test_types=("KERNEL_FUNC_MEMORY" "KERNEL_FUNC_SCHEDULE" "KERNEL_FUNC_STORAGE" "KERNEL_FUNC_DRIVER"
            "MICRO_PERF_HMBENCHMARK" "MICRO_PERF_FIO" "MICRO_PERF_LMBENCH" "SYSTEM_PERF_STATIC"
            "KERNEL_STABILITY_STORAGE")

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

print_step 7 "验证测试级别（参考 simulate-*.ts）"
if echo "$body" | grep -q '"功能测试"'; then
    print_success "返回数据包含功能测试分类"
fi
if echo "$body" | grep -q '"性能测试"'; then
    print_success "返回数据包含性能测试分类"
fi
if echo "$body" | grep -q '"稳定性测试"'; then
    print_success "返回数据包含稳定性测试分类"
fi

print_step 8 "按状态过滤任务 - COMPLETED"
status_response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/dispatcher/tasks?status=COMPLETED" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$status_response")
if [ "$http_code" = "200" ]; then
    print_success "按COMPLETED状态过滤任务成功 (HTTP $http_code)"
else
    print_failure "按COMPLETED状态过滤任务失败 (HTTP $http_code)"
fi

print_step 9 "按状态过滤任务 - RUNNING"
status_response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/dispatcher/tasks?status=RUNNING" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$status_response")
if [ "$http_code" = "200" ]; then
    print_success "按RUNNING状态过滤任务成功 (HTTP $http_code)"
else
    print_failure "按RUNNING状态过滤任务失败 (HTTP $http_code)"
fi

print_step 10 "按状态过滤任务 - PENDING"
status_response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/dispatcher/tasks?status=PENDING" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$status_response")
if [ "$http_code" = "200" ]; then
    print_success "按PENDING状态过滤任务成功 (HTTP $http_code)"
else
    print_failure "按PENDING状态过滤任务失败 (HTTP $http_code)"
fi

print_step 11 "按任务来源过滤 - PERSONAL"
source_response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/dispatcher/tasks?source=PERSONAL" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$source_response")
if [ "$http_code" = "200" ]; then
    print_success "按PERSONAL来源过滤任务成功 (HTTP $http_code)"
else
    print_failure "按PERSONAL来源过滤任务失败 (HTTP $http_code)"
fi

print_step 12 "按任务来源过滤 - VERSION"
source_response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/dispatcher/tasks?source=VERSION" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$source_response")
if [ "$http_code" = "200" ]; then
    print_success "按VERSION来源过滤任务成功 (HTTP $http_code)"
else
    print_failure "按VERSION来源过滤任务失败 (HTTP $http_code)"
fi

print_step 13 "分页获取任务列表 - 第一页"
page_response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/dispatcher/tasks?skip=0&take=5" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$page_response")
if [ "$http_code" = "200" ]; then
    print_success "分页获取任务列表(第一页)成功 (HTTP $http_code)"
else
    print_failure "分页获取任务列表(第一页)失败 (HTTP $http_code)"
fi

print_step 14 "分页获取任务列表 - 第二页"
page_response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/dispatcher/tasks?skip=5&take=5" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$page_response")
if [ "$http_code" = "200" ]; then
    print_success "分页获取任务列表(第二页)成功 (HTTP $http_code)"
else
    print_failure "分页获取任务列表(第二页)失败 (HTTP $http_code)"
fi

print_step 15 "验证任务列表数据类型"
if echo "$body" | python3 -c "import sys,json; d=json.load(sys.stdin); assert isinstance(d.get('tasks'), list), 'tasks must be array'; assert isinstance(d.get('total'), int), 'total must be integer'; print('OK')" 2>/dev/null; then
    print_success "任务列表数据类型验证通过"
else
    print_failure "任务列表数据类型验证失败"
fi

print_step 16 "获取空状态过滤（边界情况）"
empty_response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/dispatcher/tasks?status=" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$empty_response")
if [ "$http_code" = "200" ]; then
    print_success "空状态过滤处理成功 (HTTP $http_code)"
else
    print_failure "空状态过滤处理失败 (HTTP $http_code)"
fi

print_step 17 "获取超大分页参数（边界情况）"
large_response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/dispatcher/tasks?skip=1000000&take=1000000" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$large_response")
if [ "$http_code" = "200" ]; then
    print_success "超大分页参数处理成功 (HTTP $http_code)"
else
    print_failure "超大分页参数处理失败 (HTTP $http_code)"
fi

print_step 18 "清理测试任务"
for task_id in "${created_task_ids[@]}"; do
    delete_response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X DELETE "$API_BASE_URL/dispatcher/tasks/$task_id" \
        -H "Authorization: Bearer $token")
    http_code=$(extract_http_code "$delete_response")
    if [ "$http_code" = "200" ] || [ "$http_code" = "204" ]; then
        echo "删除测试任务成功: $task_id"
    else
        echo "删除测试任务失败: $task_id (HTTP $http_code)"
    fi
done
print_success "测试任务清理完成"

echo ""
echo "完整响应:"
echo "$body" | python3 -m json.tool 2>/dev/null || echo "$body"

print_test_passed "$TEST_NAME"
exit 0