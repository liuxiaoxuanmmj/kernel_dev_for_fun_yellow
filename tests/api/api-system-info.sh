#!/bin/bash
# -*- coding: utf-8 -*-
# 系统信息API接口测试
# 测试 /api/system/info 接口的各项功能

# 导入公共函数
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
source "$SCRIPT_DIR/../common.sh"

# 测试配置
API_ENDPOINT="/system/info"
TEST_NAME="系统信息API接口测试"

# 测试计数器
TEST_PASSED=0
TEST_FAILED=0

# ============================================
# 测试用例函数
# ============================================

# 测试1: API连接测试
test_api_connection() {
    print_step 1 "API连接测试"

    local response=$(api_request_with_status "GET" "$API_ENDPOINT" "" "")
    local http_code=$(extract_http_code "$response")
    local body=$(extract_response_body "$response")

    if [ "$http_code" != "200" ]; then
        print_failure "HTTP状态码错误: $http_code (期望: 200)"
        TEST_FAILED=$((TEST_FAILED + 1))
        return 1
    fi

    print_success "HTTP状态码正确: $http_code"

    # 保存响应数据
    echo "$body" > /tmp/system_info_response.json
    TEST_PASSED=$((TEST_PASSED + 1))
    return 0
}

# 测试2: JSON数据结构验证
test_json_structure() {
    print_step 2 "JSON数据结构验证"

    if [ ! -f /tmp/system_info_response.json ]; then
        print_failure "没有可用的响应数据"
        TEST_FAILED=$((TEST_FAILED + 1))
        return 1
    fi

    local json_data=$(cat /tmp/system_info_response.json)
    local fields=("version" "startTime" "uptime" "startTimeTimestamp")
    local all_passed=true

    for field in "${fields[@]}"; do
        if echo "$json_data" | jq -e ".$field" > /dev/null 2>&1; then
            print_success "字段 '$field' 存在"
            TEST_PASSED=$((TEST_PASSED + 1))
        else
            print_failure "字段 '$field' 缺失"
            TEST_FAILED=$((TEST_FAILED + 1))
            all_passed=false
        fi
    done

    if [ "$all_passed" = true ]; then
        return 0
    else
        return 1
    fi
}

# 测试3: 版本格式验证
test_version_format() {
    print_step 3 "版本格式验证"

    if [ ! -f /tmp/system_info_response.json ]; then
        print_failure "没有可用的响应数据"
        TEST_FAILED=$((TEST_FAILED + 1))
        return 1
    fi

    local version=$(cat /tmp/system_info_response.json | jq -r '.version')

    # 版本格式: vX.Y.Z 或 vX.Y.Z-hash
    if [[ "$version" =~ ^v[0-9]+\.[0-9]+\.[0-9]+(-[0-9a-f]{7})?$ ]]; then
        print_success "版本格式正确: $version"
        TEST_PASSED=$((TEST_PASSED + 1))
        return 0
    else
        print_failure "版本格式错误: $version"
        TEST_FAILED=$((TEST_FAILED + 1))
        return 1
    fi
}

# 测试4: 启动时间格式验证
test_start_time_format() {
    print_step 4 "启动时间格式验证"

    if [ ! -f /tmp/system_info_response.json ]; then
        print_failure "没有可用的响应数据"
        TEST_FAILED=$((TEST_FAILED + 1))
        return 1
    fi

    local start_time=$(cat /tmp/system_info_response.json | jq -r '.startTime')

    # 时间格式: YYYY-MM-DD HH:mm:ss
    if [[ "$start_time" =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}\ [0-9]{2}:[0-9]{2}:[0-9]{2}$ ]]; then
        print_success "启动时间格式正确: $start_time"
        TEST_PASSED=$((TEST_PASSED + 1))
        return 0
    else
        print_failure "启动时间格式错误: $start_time"
        TEST_FAILED=$((TEST_FAILED + 1))
        return 1
    fi
}

# 测试5: 运行时间格式验证
test_uptime_format() {
    print_step 5 "运行时间格式验证"

    if [ ! -f /tmp/system_info_response.json ]; then
        print_failure "没有可用的响应数据"
        TEST_FAILED=$((TEST_FAILED + 1))
        return 1
    fi

    local uptime=$(cat /tmp/system_info_response.json | jq -r '.uptime')

    # 运行时间格式: X天 Y小时 Z分钟
    if [[ "$uptime" =~ ^[0-9]+天\ [0-9]+小时\ [0-9]+分钟$ ]]; then
        print_success "运行时间格式正确: $uptime"
        TEST_PASSED=$((TEST_PASSED + 1))
        return 0
    else
        print_failure "运行时间格式错误: $uptime"
        TEST_FAILED=$((TEST_FAILED + 1))
        return 1
    fi
}

# 测试6: 运行时间有效性验证
# 注意: 系统刚启动时运行时间为0是正常情况,只要运行时间格式正确且不为负数即可
test_uptime_validity() {
    print_step 6 "运行时间有效性验证"

    if [ ! -f /tmp/system_info_response.json ]; then
        print_failure "没有可用的响应数据"
        TEST_FAILED=$((TEST_FAILED + 1))
        return 1
    fi

    local uptime=$(cat /tmp/system_info_response.json | jq -r '.uptime')

    # 提取天、小时、分钟
    local days=$(echo "$uptime" | grep -oP '^\d+' | head -1)
    local hours=$(echo "$uptime" | grep -oP '(?<=\ )\d+(?=小时)')
    local minutes=$(echo "$uptime" | grep -oP '(?<=小时\ )\d+(?=分钟)')

    # 验证提取的数值是否有效(非负数)
    if [ -z "$days" ] || [ -z "$hours" ] || [ -z "$minutes" ]; then
        print_failure "无法解析运行时间数值"
        print_info "原始值: $uptime"
        TEST_FAILED=$((TEST_FAILED + 1))
        return 1
    fi

    # 检查数值是否为负数(异常情况)
    if [ "$days" -lt 0 ] || [ "$hours" -lt 0 ] || [ "$minutes" -lt 0 ]; then
        print_failure "运行时间包含负数值,存在计算问题"
        print_info "天:$days, 小时:$hours, 分钟:$minutes"
        TEST_FAILED=$((TEST_FAILED + 1))
        return 1
    fi

    # 计算总分钟数(用于信息展示)
    local total_minutes=$((days * 24 * 60 + hours * 60 + minutes))

    # 运行时间为0是正常情况(系统刚启动),不为负数即可
    if [ "$total_minutes" -eq 0 ]; then
        print_success "运行时间为0(系统刚启动或运行不足1分钟),属正常情况"
    else
        print_success "运行时间正常: ${total_minutes}分钟 (天:$days, 小时:$hours, 分钟:$minutes)"
    fi
    TEST_PASSED=$((TEST_PASSED + 1))
    return 0
}

# 测试7: 时间戳有效性验证
test_timestamp_validity() {
    print_step 7 "时间戳有效性验证"

    if [ ! -f /tmp/system_info_response.json ]; then
        print_failure "没有可用的响应数据"
        TEST_FAILED=$((TEST_FAILED + 1))
        return 1
    fi

    local timestamp=$(cat /tmp/system_info_response.json | jq -r '.startTimeTimestamp')
    local current_time=$(date +%s)000  # 转换为毫秒

    # 检查时间戳是否合理
    if [ "$timestamp" -gt "$current_time" ]; then
        print_failure "时间戳是未来时间"
        TEST_FAILED=$((TEST_FAILED + 1))
        return 1
    fi

    # 检查时间戳是否太久远(超过1年)
    local one_year_ago=$((current_time - 365 * 24 * 60 * 60 * 1000))
    if [ "$timestamp" -lt "$one_year_ago" ]; then
        print_failure "时间戳过于久远"
        TEST_FAILED=$((TEST_FAILED + 1))
        return 1
    fi

    print_success "时间戳有效: $timestamp"
    TEST_PASSED=$((TEST_PASSED + 1))
    return 0
}

# ============================================
# 主测试函数
# ============================================

main() {
    print_header "$TEST_NAME"

    echo "测试时间: $(date '+%Y-%m-%d %H:%M:%S')"
    echo "测试接口: $API_BASE_URL$API_ENDPOINT"
    echo ""

    # 检查依赖
    if ! command -v jq &> /dev/null; then
        print_failure "缺少jq命令,请安装: sudo apt-get install jq"
        exit 1
    fi

    # 执行测试
    test_api_connection || { print_failure "API连接失败,终止测试"; exit 1; }
    test_json_structure
    test_version_format
    test_start_time_format
    test_uptime_format
    test_uptime_validity
    test_timestamp_validity

    # 打印测试总结
    echo ""
    print_header "测试总结"

    local total_tests=$((TEST_PASSED + TEST_FAILED))
    local pass_rate=0

    if [ "$total_tests" -gt 0 ]; then
        pass_rate=$(awk "BEGIN {printf \"%.1f\", ($TEST_PASSED / $total_tests) * 100}")
    fi

    echo "总测试用例: $total_tests"
    echo "通过: $TEST_PASSED"
    echo "失败: $TEST_FAILED"
    echo "通过率: ${pass_rate}%"
    echo ""

    # 清理临时文件
    rm -f /tmp/system_info_response.json

    if [ "$TEST_FAILED" -eq 0 ]; then
        print_test_passed "$TEST_NAME"
        exit 0
    else
        print_test_failed "$TEST_NAME"
        exit 1
    fi
}

# 执行主函数
main
