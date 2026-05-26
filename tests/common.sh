#!/bin/bash

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TESTS_DIR="$(dirname "$SCRIPT_DIR")"

TEST_USERNAME="testuser"
TEST_PASSWORD="test123456"
TEST_ROLE="ADMINISTRATOR"
API_BASE_URL="http://localhost:3000/api"

function print_header() {
  echo "========================================="
  echo "$1"
  echo "========================================="
  echo ""
}

function print_step() {
  echo "测试步骤 $1: $2"
}

function print_success() {
  echo "✓ $1"
}

function print_failure() {
  echo "✗ $1"
}

function print_test_passed() {
  echo ""
  echo "========================================="
  echo "$1: 全部通过 ✓"
  echo "========================================="
}

function print_test_failed() {
  echo ""
  echo "========================================="
  echo "$1: 失败 ✗"
  echo "========================================="
}

function print_info() {
  echo "ℹ $1"
}

function print_test_info() {
  echo "测试用户信息："
  echo "  用户名: $TEST_USERNAME"
  echo "  密码: $TEST_PASSWORD"
  echo "  角色: $TEST_ROLE"
  echo ""
}

function login_and_get_token() {
  local login_response=$(curl -s -X POST "$API_BASE_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d "{\"username\":\"testuser@example.com\",\"password\":\"$TEST_PASSWORD\"}")
  
  echo "$login_response"
}

function extract_token() {
  local response="$1"
  echo "$response" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4
}

function check_login_success() {
  local response="$1"
  echo "$response" | grep -q "access_token"
}

function api_request() {
  local method="$1"
  local endpoint="$2"
  local token="$3"
  local data="$4"
  
  # 【兼容】自动为创建准出版本的请求补充版本日期（旧测试脚本未传versionTime）
  if [ "$method" = "POST" ] && [ "$endpoint" = "/export-versions" ] && [ -n "$data" ]; then
    data=$(echo "$data" | sed 's/"branchType"/"versionTime":"'"$(date +%Y-%m-%d)"'","branchType"/')
  fi
  
  if [ -n "$token" ]; then
    if [ -n "$data" ]; then
      curl -s -X "$method" "$API_BASE_URL$endpoint" \
        -H "Authorization: Bearer $token" \
        -H "Content-Type: application/json" \
        -d "$data"
    else
      curl -s -X "$method" "$API_BASE_URL$endpoint" \
        -H "Authorization: Bearer $token"
    fi
  else
    if [ -n "$data" ]; then
      curl -s -X "$method" "$API_BASE_URL$endpoint" \
        -H "Content-Type: application/json" \
        -d "$data"
    else
      curl -s -X "$method" "$API_BASE_URL$endpoint"
    fi
  fi
}

function api_request_with_status() {
  local method="$1"
  local endpoint="$2"
  local token="$3"
  local data="$4"
  
  # 【兼容】自动为创建准出版本的请求补充版本日期（旧测试脚本未传versionTime）
  if [ "$method" = "POST" ] && [ "$endpoint" = "/export-versions" ] && [ -n "$data" ]; then
    data=$(echo "$data" | sed 's/"branchType"/"versionTime":"'"$(date +%Y-%m-%d)"'","branchType"/')
  fi
  
  if [ -n "$token" ]; then
    if [ -n "$data" ]; then
      curl -s -w "\nHTTP_CODE:%{http_code}" -X "$method" "$API_BASE_URL$endpoint" \
        -H "Authorization: Bearer $token" \
        -H "Content-Type: application/json" \
        -d "$data"
    else
      curl -s -w "\nHTTP_CODE:%{http_code}" -X "$method" "$API_BASE_URL$endpoint" \
        -H "Authorization: Bearer $token"
    fi
  else
    if [ -n "$data" ]; then
      curl -s -w "\nHTTP_CODE:%{http_code}" -X "$method" "$API_BASE_URL$endpoint" \
        -H "Content-Type: application/json" \
        -d "$data"
    else
      curl -s -w "\nHTTP_CODE:%{http_code}" -X "$method" "$API_BASE_URL$endpoint"
    fi
  fi
}

function extract_http_code() {
  echo "$1" | grep "HTTP_CODE" | cut -d':' -f2
}

function extract_response_body() {
  echo "$1" | grep -v "HTTP_CODE"
}

# ============================================
# 动态日期和排班管理工具函数
# ============================================

# 获取动态日期（今天 + N天）
function get_dynamic_date() {
  local offset=${1:-1}  # 默认明天
  date -d "+${offset} days" +%Y-%m-%d 2>/dev/null || echo "2026-04-15"
}

# 获取测试隔离日期（基于测试名称哈希，确保唯一且可重复）
function get_test_isolated_date() {
  local test_name="$1"
  # 生成1-25天的偏移量（确保在 seed.ts 30天范围内）
  local hash=$(echo "$test_name" | cksum | cut -d' ' -f1)
  local offset=$((hash % 25 + 1))
  get_dynamic_date $offset
}

# 确保排班存在（如果不存在则创建）
function ensure_schedule_exists() {
  local schedule_date="$1"
  local token="$2"
  
  # 查询指定日期是否已有排班
  local check_response=$(curl -s -X GET "$API_BASE_URL/review-schedules?startDate=${schedule_date}&endDate=${schedule_date}" \
    -H "Authorization: Bearer $token")
  
  # 如果已有排班记录，直接返回
  if echo "$check_response" | grep -q '"id":"'; then
    return 0
  fi
  
  # 创建排班记录
  curl -s -X POST "$API_BASE_URL/review-schedules" \
    -H "Authorization: Bearer $token" \
    -H "Content-Type: application/json" \
    -d "{
      \"scheduleDate\": \"${schedule_date}\",
      \"isRoutineReview\": true,
      \"branchIds\": [\"1\"]
    }" > /dev/null 2>&1
}

# 辅助函数：生成主干评审日期（商用日期 + 7天）
function get_main_review_date() {
  local commercial_date="$1"
  date -d "${commercial_date} + 7 days" +%Y-%m-%d 2>/dev/null || echo "2026-04-22"
}

# ============================================
# MR URL 生成工具函数
# ============================================

# 生成符合格式要求的 MR URL
# 格式: https://kirin-ci.hisi.huawei.com/#/report/report?change_id=xxx（41位数字字母混合）
# 用法: generate_valid_mr_url [前缀] [额外随机因子]
function generate_valid_mr_url() {
  local prefix="${1:-test}"
  local extra_suffix="${2:-}"
  local timestamp=$(date +%s%N)
  
  # 构建前缀部分（最多20字符）
  local prefix_part="${prefix}${extra_suffix}$(date +%s)"
  prefix_part="${prefix_part:0:20}"
  
  # 计算需要补充的随机字符数
  local remaining=$((41 - ${#prefix_part}))
  local random_part=""
  
  if [ $remaining -gt 0 ]; then
    random_part="${prefix_part}$(cat /dev/urandom | tr -dc 'a-zA-Z0-9' | head -c $remaining)"
  else
    random_part="${prefix_part}"
  fi
  
  echo "https://kirin-ci.hisi.huawei.com/#/report/report?change_id=${random_part}"
}

# [2026-05-13] API 测试自包含环境准备（不依赖 reset-db --seed）
# 尝试登录指定用户，若用户不存在则自动注册后再登录
# 返回值：access_token（若失败返回空字符串）
ensure_user_and_login() {
  local email="$1"
  local password="$2"
  local username="$3"
  local role="$4"
  
  # 先尝试登录
  local login_resp=$(curl -s -X POST "$API_BASE_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d "{\"username\":\"$email\",\"password\":\"$password\"}")
  
  if echo "$login_resp" | grep -q "access_token"; then
    echo "$login_resp" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4
    return 0
  fi
  
  # 登录失败，尝试注册（幂等：若用户已存在后端通常返回 409，忽略即可）
  curl -s -X POST "$API_BASE_URL/auth/register" \
    -H "Content-Type: application/json" \
    -d "{\"username\":\"$username\",\"email\":\"$email\",\"password\":\"$password\",\"role\":\"$role\"}" > /dev/null 2>&1
  
  # 注册后再尝试登录
  login_resp=$(curl -s -X POST "$API_BASE_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d "{\"username\":\"$email\",\"password\":\"$password\"}")
  
  echo "$login_resp" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4
}

# ============================================
# 测试数据管理函数
# ============================================

# 生成唯一标识符
generate_unique_id() {
  echo "test_$(date +%s)_$(openssl rand -hex 4)"
}

# 创建测试用户
create_test_user() {
  local username=$1
  local password=${2:-"test123456"}
  local role=${3:-"DEVELOPER"}
  local email="${username}@test.com"
  local token=$4
  
  if [ -z "$token" ]; then
    # 使用默认测试用户登录获取token
    local login_response=$(login_and_get_token)
    token=$(extract_token "$login_response")
  fi
  
  # 调用 API 创建用户
  local response=$(api_request "POST" "/users" "$token" "{\"username\": \"$username\", \"password\": \"$password\", \"role\": \"$role\", \"email\": \"$email\"}")
  local user_id=$(echo "$response" | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
  
  echo "$user_id"
}

# 删除测试用户
delete_test_user() {
  local user_id=$1
  local token=$2
  
  if [ -z "$token" ]; then
    # 使用默认测试用户登录获取token
    local login_response=$(login_and_get_token)
    token=$(extract_token "$login_response")
  fi
  
  api_request "DELETE" "/users/$user_id" "$token" ""
}

# 创建测试数据
create_test_data() {
  local test_id=$(generate_unique_id)
  local token=$1
  local data_type=${2:-"user"}
  
  case "$data_type" in
    "user")
      local username="test_${test_id}"
      local user_id=$(create_test_user "$username" "test123456" "DEVELOPER" "$token")
      echo "$user_id"
      ;;
    "project")
      local project_name="Test Project $test_id"
      local response=$(api_request "POST" "/projects" "$token" "{\"name\": \"$project_name\", \"description\": \"Test project for $test_id\"}")
      local project_id=$(echo "$response" | grep -o '"id":"[^"]*"' | cut -d'"' -f4)
      echo "$project_id"
      ;;
    *)
      echo "Unsupported data type: $data_type"
      return 1
      ;;
  esac
}

# 清理测试数据
cleanup_test_data() {
  local data_id=$1
  local token=$2
  local data_type=${3:-"user"}
  
  case "$data_type" in
    "user")
      delete_test_user "$data_id" "$token"
      ;;
    "project")
      api_request "DELETE" "/projects/$data_id" "$token" ""
      ;;
    *)
      echo "Unsupported data type: $data_type"
      return 1
      ;;
  esac
}

# 管理测试用户生命周期
with_test_user() {
  local role=$1
  local callback=$2
  local token=$3
  
  if [ -z "$token" ]; then
    # 使用默认测试用户登录获取token
    local login_response=$(login_and_get_token)
    token=$(extract_token "$login_response")
  fi
  
  local test_id=$(generate_unique_id)
  local username="test_${test_id}"
  local user_id=$(create_test_user "$username" "test123456" "$role" "$token")
  
  # 注册清理函数
  trap "delete_test_user $user_id $token" EXIT
  
  # 执行回调函数
  $callback "$user_id" "$username" "$token"
}
