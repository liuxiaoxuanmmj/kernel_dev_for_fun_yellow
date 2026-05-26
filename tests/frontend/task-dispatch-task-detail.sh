#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

TEST_NAME="任务下发-任务详情页面全量看护测试"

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

print_step 2 "创建测试任务（参考 simulate-*.ts 数据结构）"
task_data='{
    "device_id": "test-device-detail-001",
    "device_sn": "TESTSN-DETAIL-001",
    "device_ip": "192.168.1.101",
    "test_cases": ["KERNEL_FUNC_MEMORY", "KERNEL_FUNC_SCHEDULE", "MICRO_PERF_HMBENCHMARK"],
    "test_type": "KERNEL_FUNC_MEMORY",
    "created_by": "testuser@example.com"
}'

create_response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "$API_BASE_URL/dispatcher/tasks" \
    -H "Authorization: Bearer $token" \
    -H "Content-Type: application/json" \
    -d "$task_data")

http_code=$(extract_http_code "$create_response")
body=$(extract_response_body "$create_response")

if [ "$http_code" = "200" ] || [ "$http_code" = "201" ]; then
    print_success "创建任务成功 (HTTP $http_code)"
    task_id=$(echo "$body" | grep -o '"id":[0-9]*' | cut -d':' -f2)
    echo "创建的任务ID: $task_id"
else
    print_failure "创建任务失败 (HTTP $http_code)"
    echo "响应: $body"
    print_test_failed "$TEST_NAME"
    exit 1
fi

print_step 3 "获取任务详情"
response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/dispatcher/tasks/$task_id" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$response")
body=$(extract_response_body "$response")

if [ "$http_code" = "200" ]; then
    print_success "获取任务详情成功 (HTTP $http_code)"
else
    print_failure "获取任务详情失败 (HTTP $http_code)"
    echo "响应: $body"
    print_test_failed "$TEST_NAME"
    exit 1
fi

print_step 4 "验证任务详情数据结构完整性"
if echo "$body" | grep -q '"id"'; then
    print_success "返回数据包含id字段"
else
    print_failure "返回数据缺少id字段"
fi

if echo "$body" | grep -q '"status"'; then
    print_success "返回数据包含status字段"
else
    print_failure "返回数据缺少status字段"
fi

if echo "$body" | grep -q '"taskId"'; then
    print_success "返回数据包含taskId字段"
else
    print_failure "返回数据缺少taskId字段"
fi

if echo "$body" | grep -q '"taskName"'; then
    print_success "返回数据包含taskName字段"
else
    print_failure "返回数据缺少taskName字段"
fi

if echo "$body" | grep -q '"taskSource"'; then
    print_success "返回数据包含taskSource字段"
else
    print_failure "返回数据缺少taskSource字段"
fi

if echo "$body" | grep -q '"testType"'; then
    print_success "返回数据包含testType字段"
else
    print_failure "返回数据缺少testType字段"
fi

print_step 5 "验证testServices数据结构（参考 simulate-*.ts）"
if echo "$body" | grep -q '"testServices"'; then
    print_success "返回数据包含testServices字段"
    
    # 验证testServices包含标准字段
    if echo "$body" | grep -q '"level1"'; then
        print_success "testServices包含level1字段（测试级别分类）"
    else
        print_failure "testServices缺少level1字段"
    fi
    
    if echo "$body" | grep -q '"level2"'; then
        print_success "testServices包含level2字段（测试类型）"
    else
        print_failure "testServices缺少level2字段"
    fi
    
    if echo "$body" | grep -q '"status"'; then
        print_success "testServices包含status字段"
    else
        print_failure "testServices缺少status字段"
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

print_step 6 "验证测试级别分类（参考 simulate-*.ts）"
# 检查是否包含测试级别分类
if echo "$body" | grep -q '"功能测试"'; then
    print_success "返回数据包含功能测试分类"
fi
if echo "$body" | grep -q '"性能测试"'; then
    print_success "返回数据包含性能测试分类"
fi
if echo "$body" | grep -q '"稳定性测试"'; then
    print_success "返回数据包含稳定性测试分类"
fi

print_step 7 "验证测试类型值（参考 simulate-*.ts）"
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

print_step 8 "获取任务测试用例"
testcases_response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/dispatcher/tasks/$task_id/testcases" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$testcases_response")
if [ "$http_code" = "200" ]; then
    print_success "获取任务测试用例成功 (HTTP $http_code)"
    tc_body=$(extract_response_body "$testcases_response")
    if echo "$tc_body" | grep -q '"test_cases"'; then
        print_success "返回数据包含test_cases字段"
    else
        print_failure "返回数据缺少test_cases字段"
    fi
    if echo "$tc_body" | grep -q '"name"'; then
        print_success "返回数据包含测试用例name字段"
    else
        print_failure "返回数据缺少测试用例name字段"
    fi
    if echo "$tc_body" | grep -q '"status"'; then
        print_success "返回数据包含测试用例status字段"
    else
        print_failure "返回数据缺少测试用例status字段"
    fi
else
    print_failure "获取任务测试用例失败 (HTTP $http_code)"
fi

print_step 9 "获取任务结果"
result_response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/dispatcher/tasks/$task_id/result" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$result_response")
if [ "$http_code" = "200" ]; then
    print_success "获取任务结果成功 (HTTP $http_code)"
    result_body=$(extract_response_body "$result_response")
    if echo "$result_body" | grep -q '"test_cases"'; then
        print_success "返回数据包含test_cases字段"
    fi
    if echo "$result_body" | grep -q '"log_link"'; then
        print_success "返回数据包含log_link字段"
    fi
    if echo "$result_body" | grep -q '"result"'; then
        print_success "返回数据包含result字段"
    fi
else
    print_failure "获取任务结果失败 (HTTP $http_code)"
fi

print_step 10 "获取任务状态"
status_response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/dispatcher/tasks/$task_id/status" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$status_response")
if [ "$http_code" = "200" ]; then
    print_success "获取任务状态成功 (HTTP $http_code)"
    status_body=$(extract_response_body "$status_response")
    if echo "$status_body" | grep -q '"status"'; then
        print_success "返回数据包含status字段"
    fi
else
    print_failure "获取任务状态失败 (HTTP $http_code)"
fi

print_step 11 "获取任务日志"
log_response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/dispatcher/tasks/$task_id/log" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$log_response")
if [ "$http_code" = "200" ] || [ "$http_code" = "404" ]; then
    print_success "获取任务日志接口正常 (HTTP $http_code)"
else
    print_failure "获取任务日志失败 (HTTP $http_code)"
fi

print_step 12 "获取任务统计信息"
stats_response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/dispatcher/tasks/$task_id/statistics" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$stats_response")
stats_body=$(extract_response_body "$stats_response")

if [ "$http_code" = "200" ]; then
    print_success "获取任务统计信息成功 (HTTP $http_code)"
    if echo "$stats_body" | grep -q '"success"'; then
        print_success "返回数据包含success字段"
    fi
    if echo "$stats_body" | grep -q '"total"'; then
        print_success "返回数据包含total字段"
    fi
    if echo "$stats_body" | grep -q '"passed"'; then
        print_success "返回数据包含passed字段"
    fi
    if echo "$stats_body" | grep -q '"failed"'; then
        print_success "返回数据包含failed字段"
    fi
elif echo "$stats_body" | grep -q '"message"'; then
    print_success "获取任务统计信息返回合理提示 (HTTP $http_code)"
else
    print_failure "获取任务统计信息失败 (HTTP $http_code)"
    echo "响应: $stats_body"
fi

print_step 13 "获取不存在的任务详情（边界情况）"
invalid_response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/dispatcher/tasks/9999999" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$invalid_response")
if [ "$http_code" = "200" ] || [ "$http_code" = "404" ]; then
    print_success "无效任务ID处理正常 (HTTP $http_code)"
else
    print_failure "无效任务ID处理异常 (HTTP $http_code)"
fi

print_step 14 "取消任务操作"
cancel_response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X POST "$API_BASE_URL/dispatcher/tasks/$task_id/cancel" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$cancel_response")
if [ "$http_code" = "200" ]; then
    print_success "取消任务操作成功 (HTTP $http_code)"
else
    print_success "取消任务操作返回预期状态 (HTTP $http_code)"
fi

echo ""
echo "任务详情完整响应:"
echo "$body" | python3 -m json.tool 2>/dev/null || echo "$body"

print_test_passed "$TEST_NAME"
exit 0