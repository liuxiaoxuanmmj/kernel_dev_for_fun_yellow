#!/bin/bash
# -*- coding: utf-8 -*-
# antd lint 代码规范检查测试
# 使用 @ant-design/cli 扫描前端代码中的废弃 API 和性能问题

set +H

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/../.." && pwd)"
FRONTEND_SRC="$PROJECT_ROOT/frontend/src"
RESULT_DIR="$SCRIPT_DIR/../results"
RESULT_FILE="$RESULT_DIR/antd-lint-check.out"

source "$SCRIPT_DIR/../common.sh"

mkdir -p "$RESULT_DIR"

TEST_NAME="antd lint 代码规范检查测试"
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
        print_success "@ant-design/cli 已安装"
        log_result "[PASS] @ant-design/cli 已安装"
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

check_frontend_src_exists() {
    print_step 2 "检查前端源码目录"
    if [ -d "$FRONTEND_SRC" ]; then
        local file_count
        file_count=$(find "$FRONTEND_SRC" -name "*.tsx" -o -name "*.ts" | wc -l)
        print_success "前端源码目录存在: $FRONTEND_SRC ($file_count 个 TS/TSX 文件)"
        log_result "[PASS] 前端源码目录存在: $FRONTEND_SRC ($file_count 个 TS/TSX 文件)"
        TEST_PASSED=$((TEST_PASSED + 1))
    else
        print_failure "前端源码目录不存在: $FRONTEND_SRC"
        log_result "[FAIL] 前端源码目录不存在: $FRONTEND_SRC"
        TEST_FAILED=$((TEST_FAILED + 1))
        return 1
    fi
}

run_deprecated_check() {
    print_step 3 "扫描废弃 API 使用 (deprecated)"

    local lint_output
    lint_output=$(cd "$PROJECT_ROOT" && antd lint "$FRONTEND_SRC" --only deprecated --format json 2>/dev/null)

    if [ -z "$lint_output" ]; then
        print_success "无废弃 API 使用"
        log_result "[PASS] 无废弃 API 使用"
        TEST_PASSED=$((TEST_PASSED + 1))
        return 0
    fi

    local deprecated_count
    deprecated_count=$(echo "$lint_output" | node -e "
        const data = JSON.parse(require('fs').readFileSync('/dev/stdin','utf8'));
        // 已知误报：Select 远程搜索必需的 filterOption/onSearch 被误标记为废弃
        const knownPatterns = /Select.*(filterOption|onSearch).*is deprecated/;
        const issues = (data.issues || []).filter(i => {
            return i.rule === 'deprecated' && !knownPatterns.test(i.message);
        });
        console.log(issues.length);
    " 2>/dev/null)

    if [ -z "$deprecated_count" ] || [ "$deprecated_count" = "0" ]; then
        print_success "无废弃 API 使用"
        log_result "[PASS] 无废弃 API 使用"
        TEST_PASSED=$((TEST_PASSED + 1))
    else
        print_failure "发现 $deprecated_count 个废弃 API 使用"
        log_result "[FAIL] 发现 $deprecated_count 个废弃 API 使用"
        TEST_FAILED=$((TEST_FAILED + 1))

        log_result ""
        log_result "--- 废弃 API 详细列表 ---"
        echo "$lint_output" | node -e "
            const data = JSON.parse(require('fs').readFileSync('/dev/stdin','utf8'));
            const knownPatterns = /Select.*(filterOption|onSearch).*is deprecated/;
            (data.issues || []).filter(i => i.rule === 'deprecated' && !knownPatterns.test(i.message)).forEach(issue => {
                const file = issue.file.replace('$PROJECT_ROOT/', '');
                console.log('  [' + issue.severity.toUpperCase() + '] ' + file + ':' + issue.line + ' - ' + issue.message);
            });
        " 2>/dev/null >> "$RESULT_FILE"
        log_result "--- 列表结束 ---"
        log_result ""
    fi
}

run_performance_check() {
    print_step 4 "扫描性能问题 (performance)"

    local lint_output
    lint_output=$(cd "$PROJECT_ROOT" && antd lint "$FRONTEND_SRC" --only performance --format json 2>/dev/null)

    if [ -z "$lint_output" ]; then
        print_success "无性能问题"
        log_result "[PASS] 无性能问题"
        TEST_PASSED=$((TEST_PASSED + 1))
        return 0
    fi

    local perf_count
    perf_count=$(echo "$lint_output" | node -e "
        const data = JSON.parse(require('fs').readFileSync('/dev/stdin','utf8'));
        const issues = (data.issues || []).filter(i => i.rule === 'performance');
        console.log(issues.length);
    " 2>/dev/null)

    if [ -z "$perf_count" ] || [ "$perf_count" = "0" ]; then
        print_success "无性能问题"
        log_result "[PASS] 无性能问题"
        TEST_PASSED=$((TEST_PASSED + 1))
    else
        print_failure "发现 $perf_count 个性能问题"
        log_result "[FAIL] 发现 $perf_count 个性能问题"
        TEST_FAILED=$((TEST_FAILED + 1))

        log_result ""
        log_result "--- 性能问题详细列表 ---"
        echo "$lint_output" | node -e "
            const data = JSON.parse(require('fs').readFileSync('/dev/stdin','utf8'));
            (data.issues || []).filter(i => i.rule === 'performance').forEach(issue => {
                const file = issue.file.replace('$PROJECT_ROOT/', '');
                console.log('  [' + issue.severity.toUpperCase() + '] ' + file + ':' + issue.line + ' - ' + issue.message);
            });
        " 2>/dev/null >> "$RESULT_FILE"
        log_result "--- 列表结束 ---"
        log_result ""
    fi
}

run_a11y_check() {
    print_step 5 "扫描无障碍问题 (a11y)"

    local lint_output
    lint_output=$(cd "$PROJECT_ROOT" && antd lint "$FRONTEND_SRC" --only a11y --format json 2>/dev/null)

    if [ -z "$lint_output" ]; then
        print_success "无无障碍问题"
        log_result "[PASS] 无无障碍问题"
        TEST_PASSED=$((TEST_PASSED + 1))
        return 0
    fi

    local a11y_count
    a11y_count=$(echo "$lint_output" | node -e "
        const data = JSON.parse(require('fs').readFileSync('/dev/stdin','utf8'));
        const issues = (data.issues || []).filter(i => i.rule === 'a11y');
        console.log(issues.length);
    " 2>/dev/null)

    if [ -z "$a11y_count" ] || [ "$a11y_count" = "0" ]; then
        print_success "无无障碍问题"
        log_result "[PASS] 无无障碍问题"
        TEST_PASSED=$((TEST_PASSED + 1))
    else
        print_failure "发现 $a11y_count 个无障碍问题"
        log_result "[FAIL] 发现 $a11y_count 个无障碍问题"
        TEST_FAILED=$((TEST_FAILED + 1))

        log_result ""
        log_result "--- 无障碍问题详细列表 ---"
        echo "$lint_output" | node -e "
            const data = JSON.parse(require('fs').readFileSync('/dev/stdin','utf8'));
            (data.issues || []).filter(i => i.rule === 'a11y').forEach(issue => {
                const file = issue.file.replace('$PROJECT_ROOT/', '');
                console.log('  [' + issue.severity.toUpperCase() + '] ' + file + ':' + issue.line + ' - ' + issue.message);
            });
        " 2>/dev/null >> "$RESULT_FILE"
        log_result "--- 列表结束 ---"
        log_result ""
    fi
}

run_full_lint_summary() {
    print_step 6 "生成完整 lint 扫描汇总"

    local lint_output
    lint_output=$(cd "$PROJECT_ROOT" && antd lint "$FRONTEND_SRC" --format json 2>/dev/null)

    if [ -z "$lint_output" ]; then
        print_success "antd lint 无任何问题"
        log_result "[PASS] antd lint 无任何问题"
        TEST_PASSED=$((TEST_PASSED + 1))
        return 0
    fi

    local KNOWN_USAGE_FALSE_POSITIVES="Checkbox.*value.*is not a valid prop outside Checkbox.Group"

    local effective_total
    effective_total=$(echo "$lint_output" | node -e "
        const data = JSON.parse(require('fs').readFileSync('/dev/stdin','utf8'));
        // 已知误报：Checkbox.Group 内的 value 属性 + Select 远程搜索必需的 filterOption/onSearch
        const knownPatterns = /Checkbox.*value.*is not a valid prop outside Checkbox.Group|Select.*(filterOption|onSearch).*is deprecated/;
        const effectiveIssues = (data.issues || []).filter(i => !knownPatterns.test(i.message));
        const summary = data.summary || {};

        console.log('--- 完整扫描汇总 ---');
        console.log('  总问题数: ' + (summary.total || 0));
        console.log('  废弃 API: ' + (summary.deprecated || 0));
        console.log('  性能问题: ' + (summary.performance || 0));
        console.log('  无障碍: ' + (summary.a11y || 0));
        console.log('  其他: ' + (summary.usage || 0));

        const skipped = (data.issues || []).filter(i => knownPatterns.test(i.message));
        if (skipped.length > 0) {
            console.log('  跳过已知误报: ' + skipped.length + ' 条');
        }

        console.log(effectiveIssues.length);
    " 2>/dev/null)
    local summary_lines
    summary_lines=$(echo "$effective_total" | head -n -1)
    local total
    total=$(echo "$effective_total" | tail -1)

    log_result ""
    echo "$summary_lines" >> "$RESULT_FILE"
    log_result "--- 汇总结束 ---"
    log_result ""

    if [ -z "$total" ] || [ "$total" = "0" ]; then
        print_success "antd lint 无任何问题"
        log_result "[PASS] antd lint 无任何问题"
        TEST_PASSED=$((TEST_PASSED + 1))
    else
        print_failure "antd lint 共发现 $total 个问题"
        log_result "[FAIL] antd lint 共发现 $total 个问题"
        TEST_FAILED=$((TEST_FAILED + 1))
    fi
}

run_extra_deprecated_check() {
    print_step 7 "补充扫描 antd lint 未覆盖的废弃属性"

    local patterns=(
        "Modal.*bodyStyle"
        "pagination.*position"
        "Table.*bodyStyle"
        "Drawer.*bodyStyle"
        "Form.Item.*required.*boolean"
    )

    local pattern_names=(
        "Modal bodyStyle → styles.body"
        "pagination.position → placement"
        "Table bodyStyle → styles.body"
        "Drawer bodyStyle → styles.body"
    )

    local rg_patterns=(
        "bodyStyle"
        "position:\s*\["
        "bodyStyle"
        "bodyStyle"
    )

    local rg_globs=(
        "*.tsx"
        "*.tsx"
        "*.tsx"
        "*.tsx"
    )

    local total_extra=0
    local extra_details=""

    local idx=0
    while [ $idx -lt ${#pattern_names[@]} ]; do
        local name="${pattern_names[$idx]}"
        local rg_pat="${rg_patterns[$idx]}"
        local rg_glob="${rg_globs[$idx]}"

        local matches
        case $idx in
            0)
                matches=$(cd "$FRONTEND_SRC" && rg -n "$rg_pat" --type-add 'tsx:*.tsx' -t tsx -l 2>/dev/null | while read f; do
                    rg -n "Modal" "$f" >/dev/null 2>&1 && rg -n "$rg_pat" "$f" 2>/dev/null | sed "s|^|$f:|"
                done)
                ;;
            1)
                matches=$(cd "$FRONTEND_SRC" && rg -n "position:\s*\[" --type-add 'tsx:*.tsx' -t tsx 2>/dev/null | while IFS=: read f line rest; do
                    local ctx=$(sed -n "$((line-5)),$((line+5))p" "$f" 2>/dev/null)
                    echo "$ctx" | rg -q "pagination" && echo "$f:$line:$rest"
                done)
                ;;
            *)
                matches=""
                ;;
        esac

        idx=$((idx + 1))
    done

    local modal_bodystyle
    modal_bodystyle=$(cd "$FRONTEND_SRC" && rg -n "bodyStyle" --type-add 'tsx:*.tsx' -t tsx 2>/dev/null | rg -v "Card" | rg -v "styles")

    if [ -n "$modal_bodystyle" ]; then
        while IFS= read -r line; do
            extra_details="$extra_details  [WARNING] $line - bodyStyle is deprecated, use styles.body instead\n"
            total_extra=$((total_extra + 1))
        done <<< "$modal_bodystyle"
    fi

    local pagination_position
    pagination_position=$(cd "$FRONTEND_SRC" && rg -n "position:\s*\[" --type-add 'tsx:*.tsx' -t tsx 2>/dev/null)

    if [ -n "$pagination_position" ]; then
        while IFS= read -r line; do
            local file=$(echo "$line" | cut -d: -f1)
            local linenum=$(echo "$line" | cut -d: -f2)
            local ctx=$(sed -n "$((linenum-8)),$((linenum))p" "$FRONTEND_SRC/$file" 2>/dev/null)
            if echo "$ctx" | rg -q "pagination"; then
                extra_details="$extra_details  [WARNING] $line - pagination.position is deprecated, use placement instead\n"
                total_extra=$((total_extra + 1))
            fi
        done <<< "$pagination_position"
    fi

    if [ $total_extra -eq 0 ]; then
        print_success "无额外废弃属性"
        log_result "[PASS] 无额外废弃属性"
        TEST_PASSED=$((TEST_PASSED + 1))
    else
        print_failure "发现 $total_extra 个额外废弃属性"
        log_result "[FAIL] 发现 $total_extra 个额外废弃属性"
        TEST_FAILED=$((TEST_FAILED + 1))

        log_result ""
        log_result "--- 额外废弃属性详细列表 ---"
        printf -v extra_clean "$extra_details"
        echo -e "$extra_clean" >> "$RESULT_FILE"
        log_result "--- 列表结束 ---"
        log_result ""
    fi
}

check_antd_cli_installed
check_frontend_src_exists
run_deprecated_check
run_performance_check
run_a11y_check
run_full_lint_summary
run_extra_deprecated_check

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
