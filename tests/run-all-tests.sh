#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TESTS_DIR="$SCRIPT_DIR"
RESULTS_DIR="$TESTS_DIR/results"

mkdir -p "$RESULTS_DIR"

echo "========================================="
echo "OS内核质量服务平台 - 测试执行"
echo "========================================="
echo ""

TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0
FAILED_TESTS_LIST=()

function parse_jest_json() {
  local json_file=$1
  local output_file=$2
  local test_type=$3
  
  echo "测试用例源码路径: $test_type 单元测试" > "$output_file"
  echo "测试用例过程如下" >> "$output_file"
  
  if [ -f "$json_file" ]; then
    if command -v jq &> /dev/null; then
      local passed=$(jq '.numPassedTests' "$json_file" 2>/dev/null || echo 0)
      local failed=$(jq '.numFailedTests' "$json_file" 2>/dev/null || echo 0)
      local total=$(jq '.numTotalTests' "$json_file" 2>/dev/null || echo 0)
      
      passed=$((passed + 0))
      failed=$((failed + 0))
      total=$((total + 0))
      
      echo "测试总数: $total" >> "$output_file"
      echo "通过: $passed" >> "$output_file"
      echo "失败: $failed" >> "$output_file"
      
      if [ "$failed" -gt 0 ]; then
        echo "" >> "$output_file"
        echo "失败的测试用例:" >> "$output_file"
        jq '.testResults[].assertionResults[] | select(.status=="failed") | "  - " + .title' "$json_file" >> "$output_file"
      fi
    else
      echo "（无法解析JSON，需要安装jq）" >> "$output_file"
      cat "$json_file" >> "$output_file"
    fi
  else
    echo "测试执行失败，无输出文件" >> "$output_file"
  fi
}

function run_frontend_unit_tests() {
  echo -n "执行前端单元测试"
  
  ((TOTAL_TESTS++))
  
  cd "$SCRIPT_DIR/../frontend"
  
  npm run test -- --json > "$RESULTS_DIR/frontend_unit_tests.json" 2>&1
  local test_result=$?
  
  parse_jest_json "$RESULTS_DIR/frontend_unit_tests.json" "$RESULTS_DIR/frontend_unit_tests.out" "前端"
  
  cd "$TESTS_DIR"
  
  if [ $test_result -eq 0 ]; then
    ((PASSED_TESTS++))
    echo "✓ 前端单元测试 通过"
  else
    ((FAILED_TESTS++))
    FAILED_TESTS_LIST+=('frontend_unit_tests')
    echo "✗ 前端单元测试 失败"
  fi
}

function run_backend_unit_tests() {
  echo -n "执行后端单元测试"
  
  ((TOTAL_TESTS++))
  
  cd "$SCRIPT_DIR/../backend"
  
  npm run test -- --json --silent > "$RESULTS_DIR/backend_unit_tests.json" 2>/dev/null
  local test_result=$?
  
  parse_jest_json "$RESULTS_DIR/backend_unit_tests.json" "$RESULTS_DIR/backend_unit_tests.out" "后端"
  
  cd "$TESTS_DIR"
  
  if [ $test_result -eq 0 ]; then
    ((PASSED_TESTS++))
    echo "✓ 后端单元测试 通过"
  else
    ((FAILED_TESTS++))
    FAILED_TESTS_LIST+=('backend_unit_tests')
    echo "✗ 后端单元测试 失败"
  fi
}

function run_test_sequential() {
  local test_file="$1"
  local test_name=$(basename "$test_file")
  local test_dir=$(dirname "$test_file")
  
  echo -n "执行测试: "
  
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
    if [[ "$test_name" == *.spec.ts ]]; then
      npx playwright test "$test_name" --reporter=list --workers=1 >> $RESULTS_DIR/"$test_name".out 2>&1
    else
      npx ts-node "$test_name" >> $RESULTS_DIR/"$test_name".out 2>&1
    fi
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
    FAILED_TESTS_LIST+=($test_name)
    echo "✗ $test_name 失败"
  fi
}

function run_test_concurrent() {
  local test_file="$1"
  local test_name=$(basename "$test_file")
  local test_dir=$(dirname "$test_file")
  local result_file="$RESULTS_DIR/$test_name.result"
  
  cd "$test_dir"
  
  if [[ "$test_name" == *.sh ]]; then
    echo "测试用例源码路径: $(realpath $test_file)" > $RESULTS_DIR/"$test_name".out
    echo "测试用例过程如下" >> $RESULTS_DIR/"$test_name".out
    bash "$test_name" >> $RESULTS_DIR/"$test_name".out 2>&1
    local test_result=$?
  elif [[ "$test_name" == *.ts ]]; then
    echo "测试用例源码路径: $(realpath $test_file)" > $RESULTS_DIR/"$test_name".out
    echo "测试用例过程如下" >> $RESULTS_DIR/"$test_name".out
    if [[ "$test_name" == *.spec.ts ]]; then
      npx playwright test "$test_name" --reporter=list --workers=1 >> $RESULTS_DIR/"$test_name".out 2>&1
    else
      npx ts-node "$test_name" >> $RESULTS_DIR/"$test_name".out 2>&1
    fi
    local test_result=$?
  else
    echo "警告: 未知的测试文件类型: $test_name"
    local test_result=1
  fi
  
  cd "$TESTS_DIR"
  
  echo "$test_result" > "$result_file"
}

function collect_concurrent_results() {
  local test_files=("$@")
  
  for file in "${test_files[@]}"; do
    local test_name=$(basename "$file")
    local result_file="$RESULTS_DIR/$test_name.result"
    
    ((TOTAL_TESTS++))
    
    if [ -f "$result_file" ]; then
      local test_result=$(cat "$result_file")
      rm -f "$result_file"
      
      if [ "$test_result" = "0" ]; then
        ((PASSED_TESTS++))
        echo "✓ $test_name 通过"
      else
        ((FAILED_TESTS++))
        FAILED_TESTS_LIST+=($test_name)
        echo "✗ $test_name 失败"
      fi
    else
      ((FAILED_TESTS++))
      FAILED_TESTS_LIST+=($test_name)
      echo "✗ $test_name 失败（无结果文件）"
    fi
  done
}

function wait_for_pids() {
  local pids=("$@")
  for pid in "${pids[@]}"; do
    wait "$pid" 2>/dev/null
  done
}

function run_concurrent_batch() {
  local files=("$@")
  local max_concurrency=${MAX_CONCURRENCY:-10}
  local pids=()
  
  for file in "${files[@]}"; do
    run_test_concurrent "$file" &
    pids+=($!)
    
    while (( ${#pids[@]} >= max_concurrency )); do
      local new_pids=()
      for pid in "${pids[@]}"; do
        if kill -0 "$pid" 2>/dev/null; then
          new_pids+=($pid)
        else
          wait "$pid" 2>/dev/null
        fi
      done
      pids=("${new_pids[@]}")
      
      if (( ${#pids[@]} >= max_concurrency )); then
        sleep 0.5
      fi
    done
  done
  
  wait_for_pids "${pids[@]}"
}

function run_concurrent_with_files() {
  local test_files=("$@")
  local concurrent_files=()
  local heavy_files=()
  local playwright_files=()
  
  for file in "${test_files[@]}"; do
    local test_name=$(basename "$file")
    if [[ "$test_name" == *.spec.ts ]]; then
      playwright_files+=("$file")
    elif [[ "$test_name" == *commercial-review-submit* ]] || [[ "$test_name" == *commercial-review-reject* ]] || [[ "$test_name" == *syscall-duplicate-check* ]] || [[ "$test_name" == *branches* ]]; then
      heavy_files+=("$file")
    else
      concurrent_files+=("$file")
    fi
  done
  
  local all_test_files=("${concurrent_files[@]}" "${heavy_files[@]}" "${playwright_files[@]}")
  MAX_CONCURRENCY=20
  local phase1_start=$(date +%s)
  echo "阶段1: 并发执行普通API测试 (共${#concurrent_files[@]}个, 最大并发数: ${MAX_CONCURRENCY})..."
  echo ""
  run_concurrent_batch "${concurrent_files[@]}"
  
  local phase1_end=$(date +%s)
  local phase1_duration=$((phase1_end - phase1_start))
  echo ""
  echo "阶段1完成, 耗时: ${phase1_duration}秒"
  
  local phase2_start=$(date +%s)
  echo ""
  echo "阶段2: 执行重度操作测试 + Playwright测试..."
  echo "  重度操作测试 (共${#heavy_files[@]}个, 串行)"
  echo "  Playwright测试 (共${#playwright_files[@]}个, 最大并发数: 2)"
  echo ""
  
  local heavy_pids=()
  local pw_pids=()
  local pw_count=0
  
  for file in "${heavy_files[@]}"; do
    run_test_concurrent "$file" &
    heavy_pids+=($!)
  done
  
  for file in "${playwright_files[@]}"; do
    while (( pw_count >= 2 )); do
      sleep 1
      local new_pw_pids=()
      for pid in "${pw_pids[@]}"; do
        if kill -0 "$pid" 2>/dev/null; then
          new_pw_pids+=($pid)
        else
          wait "$pid" 2>/dev/null
        fi
      done
      pw_pids=("${new_pw_pids[@]}")
      pw_count=${#pw_pids[@]}
    done
    
    run_test_concurrent "$file" &
    pw_pids+=($!)
    pw_count=${#pw_pids[@]}
  done
  
  wait_for_pids "${heavy_pids[@]}" "${pw_pids[@]}"
  
  local phase2_end=$(date +%s)
  local phase2_duration=$((phase2_end - phase2_start))
  echo ""
  echo "阶段2完成, 耗时: ${phase2_duration}秒"
  
  local phase3_start=$(date +%s)
  echo ""
  echo "阶段3: 收集测试结果..."
  echo ""
  
  collect_concurrent_results "${all_test_files[@]}"
  
  local phase3_end=$(date +%s)
  local phase3_duration=$((phase3_end - phase3_start))
  echo ""
  echo "阶段3完成, 耗时: ${phase3_duration}秒"
}

function scan_test_dirs() {
  local test_files=()
  
  for dir in "$TESTS_DIR"/*/; do
    if [ -d "$dir" ]; then
      for file in "$dir"/*.sh "$dir"/*.ts; do
        if [ -f "$file" ]; then
          test_files+=("$file")
        fi
      done
    fi
  done
  
  printf '%s\n' "${test_files[@]}"
}

function run_tests_concurrent() {
  echo "扫描所有测试目录..."
  echo ""
  
  local test_files=()
  while IFS= read -r line; do
    [ -n "$line" ] && test_files+=("$line")
  done < <(scan_test_dirs)
  
  for f in "${test_files[@]}"; do
    echo "扫描目录: $(dirname "$f")"
  done | sort -u
  
  echo ""
  run_concurrent_with_files "${test_files[@]}"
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

function run_specific_dirs_concurrent() {
  local test_files=()
  
  for dir_name in "$@"; do
    local full_path="$TESTS_DIR/$dir_name"
    if [ -d "$full_path" ]; then
      echo "扫描目录: $full_path"
      
      for file in "$full_path"/*.sh "$full_path"/*.ts; do
        if [ -f "$file" ]; then
          test_files+=($file)
        fi
      done
    else
      echo "警告: 目录 $dir_name 不存在，跳过"
    fi
  done
  
  echo ""
  run_concurrent_with_files "${test_files[@]}"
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

# 执行单元测试
run_frontend_unit_tests
run_backend_unit_tests

# 执行集成测试
if [ $# -eq 0 ]; then
  echo "执行所有集成测试用例..."
  echo ""
  run_tests_concurrent
elif [ "$1" = "--sequential" ]; then
  echo "执行所有集成测试用例（串行）..."
  echo ""
  run_tests_sequential
else
  echo "执行指定目录的集成测试用例: $@"
  echo ""
  run_specific_dirs_concurrent "$@"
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
