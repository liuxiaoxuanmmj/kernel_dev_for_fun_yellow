#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TESTS_DIR="$SCRIPT_DIR"

echo "========================================="
echo "OS内核质量服务平台 - 测试执行"
echo "========================================="
echo ""

TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0
FAILED_TESTS_LIST=()

function run_test() {
  local test_file="$1"
  local test_name=$(basename "$test_file")
  local test_dir=$(dirname "$test_file")
  
  echo "========================================="
  echo "执行测试: $test_name"
  echo "========================================="
  
  ((TOTAL_TESTS++))
  
  cd "$test_dir"
  
  if [[ "$test_name" == *.sh ]]; then
    bash "$test_name"
    local test_result=$?
  elif [[ "$test_name" == *.ts ]]; then
    npx ts-node "$test_name"
    local test_result=$?
  else
    echo "警告: 未知的测试文件类型: $test_name"
    local test_result=1
  fi
  
  cd "$TESTS_DIR"
  
  if [ $test_result -eq 0 ]; then
    ((PASSED_TESTS++))
    echo "✓ $test_name 通过"
  else
    ((FAILED_TESTS++))
    FAILED_TESTS_LIST+=("$test_name")
    echo "✗ $test_name 失败"
  fi
  echo ""
}

function run_tests_in_directory() {
  local dir="$1"
  
  if [ ! -d "$dir" ]; then
    echo "错误: 目录 $dir 不存在"
    return 1
  fi
  
  echo "扫描目录: $dir"
  echo ""
  
  for file in "$dir"/*.sh "$dir"/*.ts; do
    if [ -f "$file" ]; then
      run_test "$file"
    fi
  done
}

function run_all_tests() {
  echo "扫描所有测试目录..."
  echo ""
  
  for dir in "$TESTS_DIR"/*/; do
    if [ -d "$dir" ]; then
      run_tests_in_directory "$dir"
    fi
  done
}

if [ $# -eq 0 ]; then
  echo "执行所有测试用例..."
  echo ""
  run_all_tests
else
  echo "执行指定目录的测试用例: $@"
  echo ""
  
  for dir_name in "$@"; do
    full_path="$TESTS_DIR/$dir_name"
    if [ -d "$full_path" ]; then
      run_tests_in_directory "$full_path"
    else
      echo "警告: 目录 $dir_name 不存在，跳过"
    fi
  done
fi

echo "========================================="
echo "测试执行报告"
echo "========================================="
echo "总测试用例数: $TOTAL_TESTS"
echo "通过: $PASSED_TESTS"
echo "失败: $FAILED_TESTS"
echo ""

if [ $FAILED_TESTS -gt 0 ]; then
  echo "失败的测试用例:"
  for test_name in "${FAILED_TESTS_LIST[@]}"; do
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
