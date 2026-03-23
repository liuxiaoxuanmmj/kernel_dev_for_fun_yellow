#!/bin/bash

echo "========================================="
echo "修复验证脚本"
echo "========================================="
echo ""

# 检查 common.sh 是否包含新函数
echo "检查 common.sh..."
if grep -q "get_test_isolated_date" /home/chen/kernel_dev_for_fun/tests/common.sh; then
    echo "✅ common.sh 已包含 get_test_isolated_date 函数"
else
    echo "❌ common.sh 缺少 get_test_isolated_date 函数"
fi

if grep -q "ensure_schedule_exists" /home/chen/kernel_dev_for_fun/tests/common.sh; then
    echo "✅ common.sh 已包含 ensure_schedule_exists 函数"
else
    echo "❌ common.sh 缺少 ensure_schedule_exists 函数"
fi

# 检查 api-review-schedule-crud.sh 是否使用隔离日期
echo ""
echo "检查 api-review-schedule-crud.sh..."
if grep -q 'TEST_YEAR="2126"' /home/chen/kernel_dev_for_fun/tests/api/api-review-schedule-crud.sh; then
    echo "✅ api-review-schedule-crud.sh 已使用2126年隔离日期"
else
    echo "❌ api-review-schedule-crud.sh 未使用隔离日期"
fi

# 统计剩余固定日期数量
echo ""
echo "检查剩余固定日期..."
FIXED_DATES=$(grep -r "2026-04-15\|2026-04-22" /home/chen/kernel_dev_for_fun/tests/api/*.sh 2>/dev/null | wc -l)
echo "剩余固定日期: $FIXED_DATES 处"

if [ "$FIXED_DATES" -eq 0 ]; then
    echo "✅ 所有固定日期已替换为动态变量"
else
    echo "⚠️  仍有 $FIXED_DATES 处固定日期（可能是其他不相关测试或误判）"
    echo "详情:"
    grep -rn "2026-04-15\|2026-04-22" /home/chen/kernel_dev_for_fun/tests/api/*.sh 2>/dev/null | head -10
fi

# 检查失败的测试文件是否已修改
echo ""
echo "检查核心测试文件修改状态..."
FAILED_TESTS=(
    "api-mr-create.sh"
    "api-mr-permission.sh"
    "api-mr-selftest-result.sh"
    "api-mr-update-comprehensive.sh"
    "api-commercial-review-manual-create.sh"
    "api-mr-creator-display.sh"
    "api-mr-impact-factors-fix.sh"
    "api-mr-problem-tag-filter.sh"
    "api-mr-problem-tags.sh"
)

for test_file in "${FAILED_TESTS[@]}"; do
    if grep -q "SCHEDULE_DATE" /home/chen/kernel_dev_for_fun/tests/api/$test_file 2>/dev/null || \
       grep -q "ensure_schedule_exists" /home/chen/kernel_dev_for_fun/tests/api/$test_file 2>/dev/null; then
        echo "✅ $test_file 已修改"
    else
        echo "❌ $test_file 未修改"
    fi
done

echo ""
echo "========================================="
echo "验证完成"
echo "========================================="
echo ""
echo "建议下一步:"
echo "  1. 启动后端服务: ./manage.sh start"
echo "  2. 运行测试: ./tests/run-all-tests.sh"
echo ""
