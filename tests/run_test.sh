#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TESTS_DIR="$SCRIPT_DIR"
RESULTS_DIR="$TESTS_DIR/results"
BACKEND_DIR="$SCRIPT_DIR/../backend"

mkdir -p "$RESULTS_DIR"

TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0
FAILED_TESTS_LIST=()

function reset_database() {
  echo "========================================="
  echo "重置数据库..."
  echo "========================================="
  echo ""
  
  cd "$BACKEND_DIR"
  npx prisma migrate reset --skip-seed --force >/dev/null  2>&1 | tail -10
  
  if [ $? -ne 0 ]; then
    echo "✗ 数据库重置失败"
    exit 1
  fi
  
  cd "$TESTS_DIR"
  echo "✓ 数据库重置成功"
  echo ""
}

function run_single_test() {
  local test_file="$1"
  local test_name=$(basename "$test_file")
  local test_dir=$(dirname "$test_file")
  
  cd "$test_dir"
  
  if [[ "$test_name" == *.sh ]]; then
    bash "$test_name" >/dev/null 2>&1
    local test_result=$?
  elif [[ "$test_name" == *.ts ]]; then
    if [[ "$test_name" == *.spec.ts ]]; then
      npx playwright test "$test_name" --reporter=list --workers=1 >/dev/null 2>&1
    else
      npx ts-node "$test_name" >/dev/null 2>&1
    fi
    local test_result=$?
  else
    local test_result=1
  fi
  
  cd "$TESTS_DIR"
  
  return $test_result
}

function run_test_sequential() {
  local test_file="$1"
  local test_name=$(basename "$test_file")
  local test_dir=$(dirname "$test_file")
  
  if [ "$DO_RESET_DB" = true ]; then
      cd "$BACKEND_DIR"
      npx prisma migrate reset --skip-seed --force > /dev/null  2>&1
  else
    echo -n "跳过数据库重置"
    echo -n " "
  fi
  echo -n "执行测试: "
  
  ((TOTAL_TESTS++))
  
  echo "测试用例源码路径: $(realpath $test_file)" > $RESULTS_DIR/"$test_name".out
  echo "测试用例过程如下" >> $RESULTS_DIR/"$test_name".out
  echo "" >> $RESULTS_DIR/"$test_name".out
  
  local first_result=0
  local second_result=0
  
  echo "========== 第1次执行 ==========" >> $RESULTS_DIR/"$test_name".out
  cd "$test_dir"
  
  if [[ "$test_name" == *.sh ]]; then
    bash "$test_name" >> $RESULTS_DIR/"$test_name".out 2>&1
    first_result=$?
  elif [[ "$test_name" == *.ts ]]; then
    if [[ "$test_name" == *.spec.ts ]]; then
      npx playwright test "$test_name" --reporter=list --workers=1 >> $RESULTS_DIR/"$test_name".out 2>&1
    else
      npx ts-node "$test_name" >> $RESULTS_DIR/"$test_name".out 2>&1
    fi
    first_result=$?
  else
    echo "警告: 未知的测试文件类型: $test_name" >> $RESULTS_DIR/"$test_name".out
    first_result=1
  fi
  
  cd "$TESTS_DIR"
  
  if [ $first_result -eq 0 ]; then
    echo "" >> $RESULTS_DIR/"$test_name".out
    echo "========== 第2次执行 ==========" >> $RESULTS_DIR/"$test_name".out
    cd "$test_dir"
    
    if [[ "$test_name" == *.sh ]]; then
      bash "$test_name" >> $RESULTS_DIR/"$test_name".out 2>&1
      second_result=$?
    elif [[ "$test_name" == *.ts ]]; then
      if [[ "$test_name" == *.spec.ts ]]; then
        npx playwright test "$test_name" --reporter=list --workers=1 >> $RESULTS_DIR/"$test_name".out 2>&1
      else
        npx ts-node "$test_name" >> $RESULTS_DIR/"$test_name".out 2>&1
      fi
      second_result=$?
    else
      second_result=1
    fi
    
    cd "$TESTS_DIR"
  fi
  
  if [ $first_result -eq 0 ] && [ $second_result -eq 0 ]; then
    ((PASSED_TESTS++))
    echo "✓ $test_name 通过 (2/2)"
  else
    ((FAILED_TESTS++))
    FAILED_TESTS_LIST+=($test_name)
    if [ $first_result -ne 0 ]; then
      echo "✗ $test_name 失败 (第1次失败)"
    else
      echo "✗ $test_name 失败 (第2次失败)"
    fi
  fi
}

function run_tests_sequential() {
  echo "扫描所有测试目录..."
  echo ""
  
  for dir in "$TESTS_DIR"/*/; do
    if [ -d "$dir" ]; then
      echo "扫描目录: $dir"
      echo ""
      
      for file in "$dir"/*.sh "$dir"/*.ts; do
        if [ -f "$file" ]; then
          run_test_sequential "$file"
        fi
      done
    fi
  done
}

function run_specific_tests() {
  local test_files=("$@")
  
  echo "执行指定测试用例..."
  echo ""
  
  for test_file in "${test_files[@]}"; do
    if [[ "$test_file" == /* ]]; then
      local full_path="$test_file"
    else
      local full_path="$TESTS_DIR/$test_file"
    fi
    
    if [ -f "$full_path" ]; then
      run_test_sequential "$full_path"
    elif [ -d "$full_path" ]; then
      echo "扫描目录: $full_path"
      echo ""
      
      for file in "$full_path"/*.sh "$full_path"/*.ts; do
        if [ -f "$file" ]; then
          run_test_sequential "$file"
        fi
      done
    else
      echo "警告: 测试路径不存在: $test_file"
      ((TOTAL_TESTS++))
      ((FAILED_TESTS++))
      FAILED_TESTS_LIST+=("$test_file")
    fi
  done
}

function show_usage() {
  echo "用法: $0 [选项] [测试路径...]"
  echo ""
  echo "选项:"
  echo "  -h, --help     显示此帮助信息"
  echo "  -l, --list     列出所有可用测试"
  echo "  --all          执行所有测试用例"
  echo "  --no-reset     不重置数据库"
  echo ""
  echo "测试路径:"
  echo "  无参数         执行所有测试"
  echo "  文件路径       执行指定测试文件（支持相对/绝对路径）"
  echo "  目录路径       执行指定目录下的所有测试"
  echo "  多个路径       按顺序执行多个测试"
  echo ""
  echo "示例:"
  echo "  $0                                    # 执行所有测试"
  echo "  $0 --all                              # 显式执行所有测试"
  echo "  $0 api/api-login.sh                   # 执行单个测试"
  echo "  $0 frontend/bs-approval.spec.ts       # 执行Playwright测试"
  echo "  $0 api frontend                       # 执行api和frontend目录的测试"
  echo "  $0 --no-reset api/api-login.sh        # 不重置数据库执行测试"
}

function list_all_tests() {
  echo "可用测试列表:"
  echo ""
  
  for dir in "$TESTS_DIR"/*/; do
    if [ -d "$dir" ]; then
      local dir_name=$(basename "$dir")
      echo "[$dir_name]"
      
      for file in "$dir"/*.sh "$dir"/*.ts; do
        if [ -f "$file" ]; then
          local file_name=$(basename "$file")
          echo "  - $dir_name/$file_name"
        fi
      done
      echo ""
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

echo "========================================="
echo "OS内核质量服务平台 - 串行测试执行"
echo "========================================="
echo ""

DO_RESET_DB=true
TEST_PATHS=()
RUN_ALL=false

while [[ $# -gt 0 ]]; do
  case $1 in
    -h|--help)
      show_usage
      exit 0
      ;;
    -l|--list)
      list_all_tests
      exit 0
      ;;
    --all)
      RUN_ALL=true
      shift
      ;;
    --no-reset)
      DO_RESET_DB=false
      shift
      ;;
    *)
      TEST_PATHS+=("$1")
      shift
      ;;
  esac
done

if [ "$DO_RESET_DB" = true ]; then
  reset_database
else
  echo "跳过数据库重置"
  echo ""
fi

if [ "$RUN_ALL" = true ] || [ ${#TEST_PATHS[@]} -eq 0 ]; then
  run_tests_sequential
else
  run_specific_tests "${TEST_PATHS[@]}"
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
