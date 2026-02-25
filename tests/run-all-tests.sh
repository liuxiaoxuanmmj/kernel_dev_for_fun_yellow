#!/bin/bash

echo "========================================="
echo "OS内核质量服务平台 - 全量测试执行"
echo "========================================="
echo ""

TOTAL_TESTS=4
PASSED_TESTS=0
FAILED_TESTS=0
FAILED_TEST_NAMES=()

echo "开始执行测试用例..."
echo "========================================="
echo ""

echo "========================================="
echo "执行测试用例 01: 用户登录功能测试"
echo "========================================="
bash /home/guoxuenan/kernel_dev_for_fun/tests/auth/01-auth-login.sh
TEST_RESULT=$?
if [ $TEST_RESULT -eq 0 ]; then
  ((PASSED_TESTS++))
  echo "✓ 测试用例 01 通过"
else
  ((FAILED_TESTS++))
  FAILED_TEST_NAMES+=("测试用例 01: 用户登录功能测试")
  echo "✗ 测试用例 01 失败"
fi
echo ""

echo "========================================="
echo "执行测试用例 02: API项目接口测试"
echo "========================================="
bash /home/guoxuenan/kernel_dev_for_fun/tests/api/02-api-projects.sh
TEST_RESULT=$?
if [ $TEST_RESULT -eq 0 ]; then
  ((PASSED_TESTS++))
  echo "✓ 测试用例 02 通过"
else
  ((FAILED_TESTS++))
  FAILED_TEST_NAMES+=("测试用例 02: API项目接口测试")
  echo "✗ 测试用例 02 失败"
fi
echo ""

echo "========================================="
echo "执行测试用例 03: 数据库用户验证测试"
echo "========================================="
cd /home/guoxuenan/kernel_dev_for_fun/tests/database
npx ts-node 03-database-user.ts
TEST_RESULT=$?
if [ $TEST_RESULT -eq 0 ]; then
  ((PASSED_TESTS++))
  echo "✓ 测试用例 03 通过"
else
  ((FAILED_TESTS++))
  FAILED_TEST_NAMES+=("测试用例 03: 数据库用户验证测试")
  echo "✗ 测试用例 03 失败"
fi
echo ""

echo "========================================="
echo "执行测试用例 04: 数据库项目查询测试"
echo "========================================="
cd /home/guoxuenan/kernel_dev_for_fun/tests/database
npx ts-node 04-database-projects.ts
TEST_RESULT=$?
if [ $TEST_RESULT -eq 0 ]; then
  ((PASSED_TESTS++))
  echo "✓ 测试用例 04 通过"
else
  ((FAILED_TESTS++))
  FAILED_TEST_NAMES+=("测试用例 04: 数据库项目查询测试")
  echo "✗ 测试用例 04 失败"
fi
echo ""

echo "========================================="
echo "测试执行报告"
echo "========================================="
echo "总测试用例数: $TOTAL_TESTS"
echo "通过: $PASSED_TESTS"
echo "失败: $FAILED_TESTS"
echo ""

if [ $FAILED_TESTS -gt 0 ]; then
  echo "失败的测试用例:"
  for test_name in "${FAILED_TEST_NAMES[@]}"; do
    echo "  ✗ $test_name"
  done
  echo ""
  echo "========================================="
  echo "测试执行结果: 部分失败 ✗"
  echo "========================================="
  exit 1
else
  echo "========================================="
  echo "测试执行结果: 全部通过 ✓"
  echo "========================================="
  exit 0
fi
