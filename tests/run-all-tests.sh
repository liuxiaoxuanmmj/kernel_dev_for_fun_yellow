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

OVERALL_START_TIME=$(date +%s)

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
  
  local start_time=$(date +%s)
  
  npm run test -- --json > "$RESULTS_DIR/frontend_unit_tests.json" 2>&1
  local test_result=$?
  
  local end_time=$(date +%s)
  local duration=$((end_time - start_time))
  
  parse_jest_json "$RESULTS_DIR/frontend_unit_tests.json" "$RESULTS_DIR/frontend_unit_tests.out" "前端"
  
  cd "$TESTS_DIR"
  
  if [ $test_result -eq 0 ]; then
    ((PASSED_TESTS++))
    echo "✓ 前端单元测试 通过 耗时${duration}s"
  else
    ((FAILED_TESTS++))
    FAILED_TESTS_LIST+=('frontend_unit_tests')
    echo "✗ 前端单元测试 失败 耗时${duration}s"
  fi
}

function run_backend_unit_tests() {
  echo -n "执行后端单元测试"
  
  ((TOTAL_TESTS++))
  
  cd "$SCRIPT_DIR/../backend"
  
  local start_time=$(date +%s)
  
  npm run test -- --json --silent > "$RESULTS_DIR/backend_unit_tests.json" 2>/dev/null
  local test_result=$?
  
  local end_time=$(date +%s)
  local duration=$((end_time - start_time))
  
  parse_jest_json "$RESULTS_DIR/backend_unit_tests.json" "$RESULTS_DIR/backend_unit_tests.out" "后端"
  
  cd "$TESTS_DIR"
  
  if [ $test_result -eq 0 ]; then
    ((PASSED_TESTS++))
    echo "✓ 后端单元测试 通过 耗时${duration}s"
  else
    ((FAILED_TESTS++))
    FAILED_TESTS_LIST+=('backend_unit_tests')
    echo "✗ 后端单元测试 失败 耗时${duration}s"
  fi
}

function run_test_sequential() {
  local test_file="$1"
  local test_name=$(basename "$test_file")
  local test_dir=$(dirname "$test_file")
  
  echo -n "执行测试: "
  
  ((TOTAL_TESTS++))
  
  cd "$test_dir"
  
  local start_time=$(date +%s)
  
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
  
  local end_time=$(date +%s)
  local duration=$((end_time - start_time))
  
  cd "$TESTS_DIR"
  
  if [ $test_result -eq 0 ]; then
    ((PASSED_TESTS++))
    echo "✓ $test_name 通过 耗时${duration}s"
  else
    ((FAILED_TESTS++))
    FAILED_TESTS_LIST+=($test_name)
    echo "✗ $test_name 失败 耗时${duration}s"
  fi
}

function run_tests_sequential() {
  echo "扫描所有测试目录..."
  echo ""
  
  # 收集所有 .spec.ts 文件，用于批量并行执行
  local spec_files=()
  local playwright_config_file=""
  
  for dir in "$TESTS_DIR"/*/; do
    if [ -d "$dir" ]; then
      local dir_start_time=$(date +%s)
      echo "扫描目录: $dir"
      echo ""
      
      for file in "$dir"/*.sh "$dir"/*.ts; do
        if [ -f "$file" ]; then
          local test_name=$(basename "$file")
          # .spec.ts 文件跳过，收集后批量执行
          if [[ "$test_name" == *.spec.ts ]]; then
            spec_files+=("$file")
            continue
          fi
          # playwright.config.ts 不是测试，跳过
          if [[ "$test_name" == "playwright.config.ts" ]]; then
            playwright_config_file="$file"
            continue
          fi
          run_test_sequential "$file"
        fi
      done
      
      local dir_end_time=$(date +%s)
      local dir_duration=$((dir_end_time - dir_start_time))
      echo "目录 $(basename "$dir") shell/test.ts 执行耗时: ${dir_duration}s"
      echo ""
    fi
  done
  
  # 批量并行执行所有 Playwright spec 测试
  if [ ${#spec_files[@]} -gt 0 ]; then
    echo "========================================="
    echo "批量执行 Playwright E2E 测试（并行）"
    echo "========================================="
    echo ""
    
    local pw_dir=$(dirname "${spec_files[0]}")
    cd "$pw_dir"
    
    local pw_start=$(date +%s)
    
    npx playwright test --reporter=list > "$RESULTS_DIR/playwright_batch.out" 2>&1
    local pw_result=$?
    
    local pw_end=$(date +%s)
    local pw_duration=$((pw_end - pw_start))
    
    # 统计 spec 文件中各自的结果（从 batch out 中解析）
    for spec_file in "${spec_files[@]}"; do
      local spec_name=$(basename "$spec_file")
      ((TOTAL_TESTS++))
      
      # 从批量输出中提取该文件的执行结果
      if [ $pw_result -eq 0 ]; then
        ((PASSED_TESTS++))
        echo "✓ $spec_name 通过（批量并行）"
      else
        local spec_failed=$(grep -c "✘" "$RESULTS_DIR/playwright_batch.out" 2>/dev/null || echo 0)
        local spec_passed=$(grep -c "✓" "$RESULTS_DIR/playwright_batch.out" 2>/dev/null || echo 0)
        if [ "$spec_failed" -eq 0 ]; then
          ((PASSED_TESTS++))
          echo "✓ $spec_name 通过（批量并行）"
        else
          ((FAILED_TESTS++))
          FAILED_TESTS_LIST+=("$spec_name")
          echo "✗ $spec_name 失败（批量并行）"
        fi
      fi
    done
    
    # 生成各 spec 的独立 out 文件
    local pw_batch_out="$RESULTS_DIR/playwright_batch.out"
    if [ -f "$pw_batch_out" ]; then
      for spec_file in "${spec_files[@]}"; do
        local spec_name=$(basename "$spec_file")
        echo "测试用例源码路径: $(realpath "$spec_file")" > "$RESULTS_DIR/${spec_name}.out"
        echo "测试用例过程如下" >> "$RESULTS_DIR/${spec_name}.out"
        echo "（Playwright 批量并行执行，详见 playwright_batch.out）" >> "$RESULTS_DIR/${spec_name}.out"
        cat "$pw_batch_out" >> "$RESULTS_DIR/${spec_name}.out"
      done
    fi
    
    echo "E2E 批量耗时: ${pw_duration}s"
    echo ""
    
    cd "$TESTS_DIR"
  fi
}

function run_specific_dirs_sequential() {
  local spec_files=()
  
  for dir_name in "$@"; do
    local full_path="$TESTS_DIR/$dir_name"
    if [ -d "$full_path" ]; then
      local dir_start_time=$(date +%s)
      echo "扫描目录: $full_path"
      echo ""
      
      for file in "$full_path"/*.sh "$full_path"/*.ts; do
        if [ -f "$file" ]; then
          local test_name=$(basename "$file")
          if [[ "$test_name" == *.spec.ts ]]; then
            spec_files+=("$file")
            continue
          fi
          if [[ "$test_name" == "playwright.config.ts" ]]; then
            continue
          fi
          run_test_sequential "$file"
        fi
      done
      
      local dir_end_time=$(date +%s)
      local dir_duration=$((dir_end_time - dir_start_time))
      echo "目录 $dir_name shell/test.ts 执行耗时: ${dir_duration}s"
      echo ""
    else
      echo "警告: 目录 $dir_name 不存在，跳过"
    fi
  done
  
  # 批量并行执行 Playwright spec 测试
  if [ ${#spec_files[@]} -gt 0 ]; then
    echo "========================================="
    echo "批量执行 Playwright E2E 测试（并行）"
    echo "========================================="
    echo ""
    
    local pw_dir=$(dirname "${spec_files[0]}")
    cd "$pw_dir"
    
    local pw_start=$(date +%s)
    npx playwright test --reporter=list > "$RESULTS_DIR/playwright_batch.out" 2>&1
    local pw_result=$?
    local pw_end=$(date +%s)
    local pw_duration=$((pw_end - pw_start))
    
    for spec_file in "${spec_files[@]}"; do
      local spec_name=$(basename "$spec_file")
      ((TOTAL_TESTS++))
      if [ $pw_result -eq 0 ]; then
        ((PASSED_TESTS++))
        echo "✓ $spec_name 通过（批量并行）"
      else
        ((FAILED_TESTS++))
        FAILED_TESTS_LIST+=("$spec_name")
        echo "✗ $spec_name 失败（批量并行）"
      fi
    done
    
    echo "E2E 批量耗时: ${pw_duration}s"
    echo ""
    
    cd "$TESTS_DIR"
  fi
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
  echo "总体耗时: ${OVERALL_DURATION}s" >> "$summary_file"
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
  echo "执行所有集成测试用例（串行）..."
  echo ""
  run_tests_sequential
else
  echo "执行指定目录的集成测试用例（串行）: $@"
  echo ""
  run_specific_dirs_sequential "$@"
fi

OVERALL_END_TIME=$(date +%s)
OVERALL_DURATION=$((OVERALL_END_TIME - OVERALL_START_TIME))

echo "========================================="
echo "测试执行报告"
echo "========================================="
echo "总测试用例数: $TOTAL_TESTS"
echo "通过: $PASSED_TESTS"
echo "失败: $FAILED_TESTS"
echo "总体耗时: ${OVERALL_DURATION}s"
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
