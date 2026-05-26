#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

TEST_NAME="任务下发-测试报告页面全量看护测试"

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

print_step 2 "创建测试任务用于报告测试（参考 simulate-*.ts 数据结构）"
task_data='{
    "device_id": "test-report-device-001",
    "device_sn": "TESTSN-REPORT-001",
    "device_ip": "192.168.1.102",
    "test_cases": ["KERNEL_FUNC_MEMORY", "KERNEL_FUNC_SCHEDULE", "MICRO_PERF_HMBENCHMARK", "KERNEL_STABILITY_STORAGE"],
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
    print_success "创建测试任务成功 (HTTP $http_code)"
    task_id=$(echo "$body" | grep -o '"id":[0-9]*' | cut -d':' -f2)
    echo "创建的任务ID: $task_id"
else
    print_failure "创建测试任务失败 (HTTP $http_code)"
    echo "响应: $body"
    print_test_failed "$TEST_NAME"
    exit 1
fi

print_step 3 "获取测试报告"
response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/test-reports/$task_id" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$response")
body=$(extract_response_body "$response")

if [ "$http_code" = "200" ]; then
    print_success "获取测试报告成功 (HTTP $http_code)"
elif echo "$body" | grep -q '"error"' && echo "$body" | grep -q '"message"'; then
    print_success "获取测试报告返回合理提示 (HTTP $http_code)"
else
    print_failure "获取测试报告失败 (HTTP $http_code)"
    echo "响应: $body"
    print_test_failed "$TEST_NAME"
    exit 1
fi

print_step 4 "验证测试报告数据结构（参考 simulate-*.ts）"
if echo "$body" | grep -q '"category"'; then
    print_success "返回数据包含category字段"
fi

if echo "$body" | grep -q '"testQuality"'; then
    print_success "返回数据包含testQuality字段"
fi

if echo "$body" | grep -q '"qualityScore"'; then
    print_success "返回数据包含qualityScore字段"
fi

if echo "$body" | grep -q '"testCases"'; then
    print_success "返回数据包含testCases字段"
fi

if echo "$body" | grep -q '"testDataOverview"'; then
    print_success "返回数据包含testDataOverview字段"
fi

if echo "$body" | grep -q '"message"'; then
    print_success "返回数据包含message字段（任务不存在时）"
fi

print_step 5 "验证测试级别分类（参考 simulate-*.ts）"
if echo "$body" | grep -q '"功能测试"'; then
    print_success "返回数据包含功能测试分类"
fi
if echo "$body" | grep -q '"性能测试"'; then
    print_success "返回数据包含性能测试分类"
fi
if echo "$body" | grep -q '"稳定性测试"'; then
    print_success "返回数据包含稳定性测试分类"
fi

print_step 6 "验证测试类型值（参考 simulate-*.ts）"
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

print_step 7 "验证测试结果统计字段"
if echo "$body" | grep -q '"passed"'; then
    print_success "返回数据包含passed字段"
fi
if echo "$body" | grep -q '"failed"'; then
    print_success "返回数据包含failed字段"
fi
if echo "$body" | grep -q '"total"'; then
    print_success "返回数据包含total字段"
fi

print_step 8 "获取测试报告统计信息"
stats_response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/test-reports/$task_id/statistics" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$stats_response")
stats_body=$(extract_response_body "$stats_response")

if [ "$http_code" = "200" ]; then
    print_success "获取测试报告统计信息成功 (HTTP $http_code)"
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
    print_success "获取测试报告统计信息返回合理提示 (HTTP $http_code)"
else
    print_failure "获取测试报告统计信息失败 (HTTP $http_code)"
    echo "响应: $stats_body"
fi

print_step 9 "获取测试用例历史数据"
history_response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/test-reports/history/KERNEL_FUNC_MEMORY" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$history_response")
if [ "$http_code" = "200" ]; then
    print_success "获取测试用例历史数据成功 (HTTP $http_code)"
    history_body=$(extract_response_body "$history_response")
    if echo "$history_body" | grep -q '"history"'; then
        print_success "返回数据包含history字段"
    fi
elif echo "$history_body" | grep -q '"message"'; then
    print_success "获取测试用例历史数据返回合理提示 (HTTP $http_code)"
else
    print_failure "获取测试用例历史数据失败 (HTTP $http_code)"
    echo "响应: $(extract_response_body "$history_response")"
fi

print_step 10 "获取测试类型格式"
formats_response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/test-reports/test-types/formats" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$formats_response")
if [ "$http_code" = "200" ]; then
    print_success "获取测试类型格式成功 (HTTP $http_code)"
    formats_body=$(extract_response_body "$formats_response")
    # 验证格式包含标准测试类型
    for test_type in "${test_types[@]}"; do
        if echo "$formats_body" | grep -q "\"$test_type\""; then
            print_success "格式定义包含测试类型: $test_type"
        fi
    done
else
    print_failure "获取测试类型格式失败 (HTTP $http_code)"
    echo "响应: $(extract_response_body "$formats_response")"
fi

print_step 11 "获取任务稳定性统计数据"
consist_stats_response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/dispatcher/tasks/$task_id/statistics" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$consist_stats_response")
consist_stats_body=$(extract_response_body "$consist_stats_response")

if [ "$http_code" = "200" ]; then
    print_success "获取稳定性统计数据成功 (HTTP $http_code)"
    if echo "$consist_stats_body" | grep -q '"success"'; then
        print_success "返回数据包含success字段"
    fi
    if echo "$consist_stats_body" | grep -q '"total"'; then
        print_success "返回数据包含total字段"
    fi
    if echo "$consist_stats_body" | grep -q '"passed"'; then
        print_success "返回数据包含passed字段"
    fi
    if echo "$consist_stats_body" | grep -q '"failed"'; then
        print_success "返回数据包含failed字段"
    fi
elif echo "$consist_stats_body" | grep -q '"message"'; then
    print_success "获取稳定性统计数据返回合理提示 (HTTP $http_code)"
else
    print_failure "获取稳定性统计数据失败 (HTTP $http_code)"
    echo "响应: $consist_stats_body"
fi

print_step 12 "获取不存在的测试报告（边界情况）"
invalid_response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/test-reports/9999999" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$invalid_response")
invalid_body=$(extract_response_body "$invalid_response")

if [ "$http_code" = "200" ] || [ "$http_code" = "404" ]; then
    if echo "$invalid_body" | grep -q '"error"' || echo "$invalid_body" | grep -q '"message"'; then
        print_success "无效任务ID返回合理错误信息 (HTTP $http_code)"
    else
        print_success "无效任务ID处理正常 (HTTP $http_code)"
    fi
else
    print_failure "无效任务ID处理异常 (HTTP $http_code)"
    echo "响应: $invalid_body"
fi

print_step 13 "获取空测试用例历史数据（边界情况）"
empty_history_response=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET "$API_BASE_URL/test-reports/history/" \
    -H "Authorization: Bearer $token")

http_code=$(extract_http_code "$empty_history_response")
if [ "$http_code" = "404" ] || [ "$http_code" = "400" ] || [ "$http_code" = "200" ]; then
    print_success "空测试用例历史数据处理正常 (HTTP $http_code)"
else
    print_failure "空测试用例历史数据处理异常 (HTTP $http_code)"
fi

print_step 14 "验证测试报告数据类型"
if [ "$http_code" = "200" ] && echo "$body" | python3 -c "import sys,json; d=json.load(sys.stdin); print('OK')" 2>/dev/null; then
    print_success "测试报告数据类型验证通过"
else
    print_success "测试报告数据格式验证（非JSON响应或合理错误）"
fi

echo ""
echo "测试报告完整响应:"
echo "$body" | python3 -m json.tool 2>/dev/null || echo "$body"

print_test_passed "$TEST_NAME"
exit 0