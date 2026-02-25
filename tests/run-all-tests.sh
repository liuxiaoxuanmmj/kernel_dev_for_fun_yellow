#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TESTS_DIR="$SCRIPT_DIR"
RESULTS_DIR="$TESTS_DIR/results"

# 确保results目录存在
mkdir -p "$RESULTS_DIR"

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
    echo "测试用例源码路径: $(realpath $test_file)" > $RESULTS_DIR/"$test_name".out
    echo "测试用例过程如下" >> $RESULTS_DIR/"$test_name".out
    bash "$test_name" >> $RESULTS_DIR/"$test_name".out 2>&1
    local test_result=$?
  elif [[ "$test_name" == *.ts ]]; then
    echo "测试用例源码路径: $(realpath $test_file)" > $RESULTS_DIR/"$test_name".out
    echo "测试用例过程如下" >> $RESULTS_DIR/"$test_name".out
    npx ts-node "$test_name" >> $RESULTS_DIR/"$test_name".out 2>&1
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

function run_tests() {
  echo "扫描所有测试目录..."
  echo ""
  
  for dir in "$TESTS_DIR"/*/; do
    if [ -d "$dir" ]; then
      echo "扫描目录: $dir"
      echo ""
      
      for file in "$dir"/*.sh "$dir"/*.ts; do
        if [ -f "$file" ]; then
          run_test "$file"
        fi
      done
    fi
  done
}

function generate_summary() {
  local summary_file="$RESULTS_DIR/ALL.out"
  local timestamp=$(date '+%Y-%m-%d %H:%M:%S')
  
  echo "=========================================" > "$summary_file"
  echo "测试执行汇总报告" >> "$summary_file"
  echo "=========================================" >> "$summary_file"
  echo "执行时间: $timestamp" >> "$summary_file"
  echo "" >> "$summary_file"
  echo "总测试用例数: $TOTAL_TESTS" >> "$summary_file"
  echo "通过: $PASSED_TESTS" >> "$summary_file"
  echo "失败: $FAILED_TESTS" >> "$summary_file"
  echo "" >> "$summary_file"
  
  if [ $FAILED_TESTS -gt 0 ]; then
    echo "失败的测试用例:" >> "$summary_file"
    for test_name in "${FAILED_TESTS_LIST[@]}"; do
      echo "  ✗ $test_name" >> "$summary_file"
    done
    echo "" >> "$summary_file"
    echo "测试执行结果: 部分失败 ✗" >> "$summary_file"
  else
    echo "测试执行结果: 全部通过 ✓" >> "$summary_file"
  fi
  
  echo "=========================================" >> "$summary_file"
  
  echo "测试汇总已保存到: $summary_file"
}

if [ $# -eq 0 ]; then
  echo "执行所有测试用例..."
  echo ""
  run_tests
else
  echo "执行指定目录的测试用例: $@"
  echo ""
  
  for dir_name in "$@"; do
    full_path="$TESTS_DIR/$dir_name"
    if [ -d "$full_path" ]; then
      echo "扫描目录: $full_path"
      echo ""
      
      for file in "$full_path"/*.sh "$full_path"/*.ts; do
        if [ -f "$file" ]; then
          run_test "$file"
        fi
      done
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
  generate_summary
  exit 1
else
  echo "========================================="
  echo "测试执行结果: 全部通过 ✓"
  echo "========================================="
  generate_summary
  exit 0
fi
