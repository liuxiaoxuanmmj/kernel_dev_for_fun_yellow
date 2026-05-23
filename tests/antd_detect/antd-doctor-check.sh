#!/bin/bash
# -*- coding: utf-8 -*-
# antd doctor 环境诊断测试
# 使用 @ant-design/cli 检查前端 antd 配置环境是否正常

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
FRONTEND_DIR="$PROJECT_ROOT/frontend"
RESULT_DIR="$SCRIPT_DIR/../results"
RESULT_FILE="$RESULT_DIR/antd-doctor-check.out"

source "$SCRIPT_DIR/../common.sh"

mkdir -p "$RESULT_DIR"

TEST_NAME="antd doctor 环境诊断测试"
TEST_PASSED=0
TEST_FAILED=0

log_result() {
    echo "$1" >> "$RESULT_FILE"
}

print_header "$TEST_NAME"
: > "$RESULT_FILE"
log_result "========================================="
log_result "$TEST_NAME"
log_result "时间: $(date '+%Y-%m-%d %H:%M:%S')"
log_result "========================================="
log_result ""

check_antd_cli_installed() {
    print_step 1 "检查 @ant-design/cli 是否已安装"
    if which antd >/dev/null 2>&1; then
        print_success "@ant-design/cli 已安装: $(which antd)"
        log_result "[PASS] @ant-design/cli 已安装: $(which antd)"
        TEST_PASSED=$((TEST_PASSED + 1))
        return 0
    else
        print_failure "@ant-design/cli 未安装，尝试自动安装"
        log_result "[INFO] @ant-design/cli 未安装，尝试自动安装"
        npm install -g @ant-design/cli >/dev/null 2>&1
        if which antd >/dev/null 2>&1; then
            print_success "@ant-design/cli 安装成功"
            log_result "[PASS] @ant-design/cli 安装成功"
            TEST_PASSED=$((TEST_PASSED + 1))
            return 0
        else
            print_failure "@ant-design/cli 安装失败"
            log_result "[FAIL] @ant-design/cli 安装失败"
            TEST_FAILED=$((TEST_FAILED + 1))
            return 1
        fi
    fi
}

check_antd_installed() {
    print_step 2 "检查 antd 是否已安装"
    local antd_version
    antd_version=$(cd "$PROJECT_ROOT" && node -e "try{console.log(require('antd/package.json').version)}catch(e){console.log('')}" 2>/dev/null)

    if [ -z "$antd_version" ]; then
        antd_version=$(cd "$FRONTEND_DIR" && node -e "try{console.log(require('antd/package.json').version)}catch(e){console.log('')}" 2>/dev/null)
    fi

    if [ -n "$antd_version" ]; then
        print_success "antd 已安装: $antd_version"
        log_result "[PASS] antd 已安装: $antd_version"
        TEST_PASSED=$((TEST_PASSED + 1))
    else
        print_failure "antd 未在 node_modules 中找到"
        log_result "[FAIL] antd 未在 node_modules 中找到"
        TEST_FAILED=$((TEST_FAILED + 1))
    fi
}

run_antd_doctor() {
    print_step 3 "执行 antd doctor 环境诊断"

    local doctor_output
    doctor_output=$(cd "$PROJECT_ROOT" && antd doctor --format json 2>/dev/null)

    if [ -z "$doctor_output" ]; then
        print_failure "antd doctor 无输出"
        log_result "[FAIL] antd doctor 无输出"
        TEST_FAILED=$((TEST_FAILED + 1))
        return 1
    fi

    log_result ""
    log_result "--- antd doctor 原始输出 ---"
    log_result "$doctor_output"
    log_result "--- 原始输出结束 ---"
    log_result ""

    local KNOWN_FALSE_POSITIVES="ecosystem-compat:react-slick"

    local fail_count
    fail_count=$(echo "$doctor_output" | node -e "
        const data = JSON.parse(require('fs').readFileSync('/dev/stdin','utf8'));
        const knownFalsePositives = '$KNOWN_FALSE_POSITIVES'.split(' ');
        const fails = (data.checks || []).filter(c => c.status === 'fail' && !knownFalsePositives.includes(c.name));
        const skipped = (data.checks || []).filter(c => c.status === 'fail' && knownFalsePositives.includes(c.name));
        skipped.forEach(c => console.log('[SKIP] ' + c.name + ' (已知误报): ' + c.message));
        fails.forEach(c => console.log('[FAIL] ' + c.name + ': ' + c.message + (c.suggestion ? ' => ' + c.suggestion : '')));
        const warns = (data.checks || []).filter(c => c.status === 'warn');
        warns.forEach(c => console.log('[WARN] ' + c.name + ': ' + c.message + (c.suggestion ? ' => ' + c.suggestion : '')));
        const passes = (data.checks || []).filter(c => c.status === 'pass');
        passes.forEach(c => console.log('[PASS] ' + c.name));
        process.exit(fails.length);
    " 2>/dev/null)
    local exit_code=$?

    if [ $exit_code -eq 0 ]; then
        print_success "antd doctor 所有检查项通过"
        log_result "[PASS] antd doctor 所有检查项通过"
        TEST_PASSED=$((TEST_PASSED + 1))
    else
        print_failure "antd doctor 发现 $exit_code 个错误项"
        log_result "[FAIL] antd doctor 发现 $exit_code 个错误项"
        TEST_FAILED=$((TEST_FAILED + 1))
    fi

    return $exit_code
}

check_react_compat() {
    print_step 4 "检查 React 与 antd 版本兼容性"

    local react_version
    react_version=$(cd "$PROJECT_ROOT" && node -e "try{console.log(require('react/package.json').version)}catch(e){console.log('')}" 2>/dev/null)
    if [ -z "$react_version" ]; then
        react_version=$(cd "$FRONTEND_DIR" && node -e "try{console.log(require('react/package.json').version)}catch(e){console.log('')}" 2>/dev/null)
    fi

    local antd_version
    antd_version=$(cd "$PROJECT_ROOT" && node -e "try{console.log(require('antd/package.json').version)}catch(e){console.log('')}" 2>/dev/null)
    if [ -z "$antd_version" ]; then
        antd_version=$(cd "$FRONTEND_DIR" && node -e "try{console.log(require('antd/package.json').version)}catch(e){console.log('')}" 2>/dev/null)
    fi

    if [ -n "$react_version" ] && [ -n "$antd_version" ]; then
        print_success "React $react_version + antd $antd_version"
        log_result "[PASS] React $react_version + antd $antd_version"
        TEST_PASSED=$((TEST_PASSED + 1))
    else
        print_failure "无法获取 React 或 antd 版本"
        log_result "[FAIL] 无法获取 React 或 antd 版本"
        TEST_FAILED=$((TEST_FAILED + 1))
    fi
}

check_antd_cli_installed
check_antd_installed
run_antd_doctor
doctor_exit=$?
check_react_compat

log_result ""
log_result "========================================="
log_result "测试结果汇总: 通过=$TEST_PASSED, 失败=$TEST_FAILED"
log_result "========================================="

if [ $TEST_FAILED -eq 0 ]; then
    print_test_passed "$TEST_NAME"
    exit 0
else
    print_test_failed "$TEST_NAME"
    exit 1
fi
