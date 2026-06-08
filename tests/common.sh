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
  
  if [ "$method" = "POST" ] && [ "$endpoint" = "/export-versions" ] && [ -n "$data" ]; then
    data=$(echo "$data" | sed 's/"branchType"/"versionTime":"'"$(date +%Y-%m-%d)"'","branchType"/')
  fi
  
  if [ -n "$token" ]; then
    if [ -n "$data" ]; then
      curl -s --connect-timeout 5 --max-time 15 -X "$method" "$API_BASE_URL$endpoint" \
        -H "Authorization: Bearer $token" \
        -H "Content-Type: application/json" \
        -d "$data"
    else
      curl -s --connect-timeout 5 --max-time 15 -X "$method" "$API_BASE_URL$endpoint" \
        -H "Authorization: Bearer $token"
    fi
  else
    if [ -n "$data" ]; then
      curl -s --connect-timeout 5 --max-time 15 -X "$method" "$API_BASE_URL$endpoint" \
        -H "Content-Type: application/json" \
        -d "$data"
    else
      curl -s --connect-timeout 5 --max-time 15 -X "$method" "$API_BASE_URL$endpoint"
    fi
  fi
}

function api_request_with_status() {
  local method="$1"
  local endpoint="$2"
  local token="$3"
  local data="$4"
  
  if [ "$method" = "POST" ] && [ "$endpoint" = "/export-versions" ] && [ -n "$data" ]; then
    data=$(echo "$data" | sed 's/"branchType"/"versionTime":"'"$(date +%Y-%m-%d)"'","branchType"/')
  fi
  
  if [ -n "$token" ]; then
    if [ -n "$data" ]; then
      curl -s --connect-timeout 5 --max-time 15 -w "\nHTTP_CODE:%{http_code}" -X "$method" "$API_BASE_URL$endpoint" \
        -H "Authorization: Bearer $token" \
        -H "Content-Type: application/json" \
        -d "$data"
    else
      curl -s --connect-timeout 5 --max-time 15 -w "\nHTTP_CODE:%{http_code}" -X "$method" "$API_BASE_URL$endpoint" \
        -H "Authorization: Bearer $token"
    fi
  else
    if [ -n "$data" ]; then
      curl -s --connect-timeout 5 --max-time 15 -w "\nHTTP_CODE:%{http_code}" -X "$method" "$API_BASE_URL$endpoint" \
        -H "Content-Type: application/json" \
        -d "$data"
    else
      curl -s --connect-timeout 5 --max-time 15 -w "\nHTTP_CODE:%{http_code}" -X "$method" "$API_BASE_URL$endpoint"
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
  ensure_required_users "$token"
  
  # 查询指定日期是否已有排班
  local check_response=$(curl -s -X GET "$API_BASE_URL/review-schedules?startDate=${schedule_date}&endDate=${schedule_date}" \
    -H "Authorization: Bearer $token")
  
  # 如果已有排班记录，直接返回
  if echo "$check_response" | grep -q '"id"'; then
    return 0
  fi
  
  local branch_response=$(api_request "GET" "/branches?pageSize=100&types=COMMERCIAL" "$token")
  local comm_branch_id=$(echo "$branch_response" | python3 -c "import sys,json; d=json.load(sys.stdin); print(d['data'][0]['id'] if d.get('data') else '1')" 2>/dev/null || echo "1")
  
  # 创建排班记录（包含participants字段）
  curl -s -X POST "$API_BASE_URL/review-schedules" \
    -H "Authorization: Bearer $token" \
    -H "Content-Type: application/json" \
    -d "{
      \"scheduleDate\": \"${schedule_date}\",
      \"isRoutineReview\": true,
      \"branchIds\": [\"${comm_branch_id:-1}\"],
      \"projectManager\": [\"productpm@example.com\"],
      \"platformPm\": [\"branchowner@example.com\"],
      \"se\": [\"developer@example.com\"],
      \"securitySe\": [\"securityse@example.com\"],
      \"tes\": [\"tse@example.com\"],
      \"participants\": [
        {\"userEmail\": \"productpm@example.com\", \"participantType\": \"PRODUCT_PM\"},
        {\"userEmail\": \"developer@example.com\", \"participantType\": \"SE\"},
        {\"userEmail\": \"architect@example.com\", \"participantType\": \"CHIEF_ARCHITECT\"},
        {\"userEmail\": \"localchiefse@example.com\", \"participantType\": \"LOCAL_CHIEF_SE\"},
        {\"userEmail\": \"branchowner@example.com\", \"participantType\": \"PLATFORM_PM\"}
      ]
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
  
  local login_resp=$(curl -s --connect-timeout 5 --max-time 10 -X POST "$API_BASE_URL/auth/login" \
    -H "Content-Type: application/json" \
    -d "{\"username\":\"$email\",\"password\":\"$password\"}")
  
  if echo "$login_resp" | grep -q "access_token"; then
    echo "$login_resp" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4
    return 0
  fi
  
  local emp_id=""
  case "$username" in
    branchowner) emp_id="BRANCHOWNER001" ;;
    architect) emp_id="ARCHITECT001" ;;
    developer) emp_id="DEVELOPER001" ;;
    localchiefse) emp_id="LOCALCHIEFSE001" ;;
    productpm) emp_id="PRODUCTPM001" ;;
    pluser) emp_id="PLUSER001" ;;
    xmuser) emp_id="XMUSER001" ;;
    securityse) emp_id="SECURITYSE001" ;;
    tse) emp_id="TSE001" ;;
    testuser) emp_id="TESTUSER001" ;;
    seuser) emp_id="SEUSER001" ;;
    *) emp_id="" ;;
  esac
  local reg_body="{\"username\":\"$username\",\"email\":\"$email\",\"password\":\"$password\",\"role\":\"$role\""
  if [ -n "$emp_id" ]; then
    reg_body="${reg_body},\"id\":\"$emp_id\"}"
  else
    reg_body="${reg_body}}"
  fi
  curl -s --connect-timeout 5 --max-time 10 -X POST "$API_BASE_URL/auth/register" \
    -H "Content-Type: application/json" \
    -d "$reg_body" > /dev/null 2>&1
  
  sleep 1

  local retry=0
  while [ $retry -lt 15 ]; do
    login_resp=$(curl -s --connect-timeout 10 --max-time 15 -X POST "$API_BASE_URL/auth/login" \
      -H "Content-Type: application/json" \
      -d "{\"username\":\"$email\",\"password\":\"$password\"}")
    if echo "$login_resp" | grep -q "access_token"; then
      echo "$login_resp" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4
      return 0
    fi
    if [ ${#login_resp} -eq 0 ]; then
      sleep 1
    else
      sleep 0.3
    fi
    retry=$((retry + 1))
  done
  
  echo "$login_resp" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4
}

# ============================================
# 测试数据管理函数
# ============================================

# 生成唯一标识符
generate_unique_id() {
  echo "test_$(date +%s)_$(openssl rand -hex 4)"
}

reset_db_and_wait() {
  (cd "${TESTS_DIR:-$HOME/kernel_dev_for_fun}/backend" && npx prisma migrate reset --skip-seed --force > /dev/null 2>&1) &
  local pid=$!
  wait $pid 2>/dev/null
  for i in $(seq 1 15); do
    sleep 1
    local code=$(curl -s -o /dev/null -w "%{http_code}" --connect-timeout 3 http://localhost:3000/api/projects 2>/dev/null)
    if [ -n "$code" ] && [ "$code" != "000" ]; then
      return 0
    fi
  done
  return 1
}

wait_for_server() {
  for i in $(seq 1 15); do
    sleep 1
    local code=$(curl -s -o /dev/null -w "%{http_code}" --connect-timeout 3 http://localhost:3000/api/projects 2>/dev/null)
    if [ -n "$code" ] && [ "$code" != "000" ]; then
      return 0
    fi
  done
  return 1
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

# ============================================
# P0: 自包含环境准备函数（不依赖seed数据）
# ============================================

# 确保测试项目存在（幂等）
# 参数: $1: token
# 返回值: 项目ID（stdout）
ensure_test_project() {
  local token="$1"
  ensure_required_users "$token"
  local response=$(api_request "GET" "/projects?pageSize=1" "$token")
  local first_id=$(echo "$response" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  if [ -n "$first_id" ]; then
    echo "$first_id"
    return 0
  fi
  local test_id=$(generate_unique_id)
  local create_response=$(api_request "POST" "/projects" "$token" "{\"name\":\"E2E-Test-Project-${test_id}\",\"description\":\"Auto-created by test\"}")
  local project_id=$(echo "$create_response" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  if [ -z "$project_id" ]; then
    local response2=$(api_request "GET" "/projects?pageSize=1" "$token")
    project_id=$(echo "$response2" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  fi
  echo "$project_id"
}

ensure_required_users() {
  local token="$1"
  local users=(
    "testuser@example.com:testuser:ADMINISTRATOR:TESTUSER001"
    "branchowner@example.com:branchowner:PLATFORM_PM:BRANCHOWNER001"
    "architect@example.com:architect:CHIEF_ARCHITECT:ARCHITECT001"
    "developer@example.com:developer:DEVELOPER:DEVELOPER001"
    "localchiefse@example.com:localchiefse:LOCAL_CHIEF_SE:LOCALCHIEFSE001"
    "productpm@example.com:productpm:PRODUCT_PM:PRODUCTPM001"
    "pluser@example.com:pluser:PL:PLUSER001"
    "xmuser@example.com:xmuser:XM:XMUSER001"
    "securityse@example.com:securityse:SECURITY_SE:SECURITYSE001"
    "tse@example.com:tse:TSE:TSE001"
    "seuser@example.com:seuser:SE:SEUSER001"
  )
  for entry in "${users[@]}"; do
    local email="${entry%%:*}"
    local rest="${entry#*:}"
    local username="${rest%%:*}"
    local rest2="${rest#*:}"
    local role="${rest2%%:*}"
    local emp_id="${rest2#*:}"
    curl -s -X POST "$API_BASE_URL/auth/register" \
      -H "Content-Type: application/json" \
      -d "{\"username\":\"$username\",\"email\":\"$email\",\"password\":\"test123456\",\"role\":\"$role\",\"id\":\"$emp_id\"}" > /dev/null 2>&1
  done
}

ensure_test_branches() {
  local token="$1"
  ensure_required_users "$token"
  local response=$(api_request "GET" "/branches?pageSize=100" "$token")
  local existing_main=$(echo "$response" | grep -o '"type":"HIONE_MAIN"' | head -1)
  if [ -z "$existing_main" ]; then
    api_request "POST" "/branches" "$token" '{"name":"hione_main","branchName":"master","type":"HIONE_MAIN","description":"HIONE主线分支","pmOwnerIds":["branchowner@example.com"]}' > /dev/null 2>&1
  fi
  local existing_dev=$(echo "$response" | grep -o '"type":"HIONE_DEV"' | head -1)
  if [ -z "$existing_dev" ]; then
    api_request "POST" "/branches" "$token" '{"name":"hione_dev","branchName":"develop","type":"HIONE_DEV","description":"HIONE开发分支"}' > /dev/null 2>&1
  fi
  local existing_hmcc=$(echo "$response" | grep -o '"name":"hmcc"' | head -1)
  if [ -z "$existing_hmcc" ]; then
    api_request "POST" "/branches" "$token" '{"name":"hmcc","branchName":"hmcc","type":"INTERNAL","description":"HMCC分支"}' > /dev/null 2>&1
  fi
  local commercial_count=$(echo "$response" | grep -o '"type":"COMMERCIAL"' | wc -l)
  local needed=$((3 - commercial_count))
  if [ "$needed" -gt 0 ]; then
    local existing_comm_names=$(echo "$response" | grep -o '"name":"e2e_commercial_[0-9]*"' | sed 's/.*"\(.*\)"/\1/' | grep -o '[0-9]*' | sort -n | tail -1)
    local start_idx=$((${existing_comm_names:-0} + 1))
    for i in $(seq $start_idx $((start_idx + needed - 1))); do
      api_request "POST" "/branches" "$token" "{\"name\":\"e2e_commercial_${i}\",\"branchName\":\"release/v${i}\",\"type\":\"COMMERCIAL\",\"description\":\"E2E测试商分分支${i}\",\"pmOwnerIds\":[\"branchowner@example.com\"]}" > /dev/null 2>&1
    done
  fi
}

# 获取指定类型的分支ID列表
# 参数: $1: token, $2: branch_type (e.g., HIONE_MAIN, COMMERCIAL)
# 返回值: 分支ID列表，逗号分隔（stdout）
get_branch_ids_by_type() {
  local token="$1"
  local branch_type="$2"
  local response=$(api_request "GET" "/branches?pageSize=100&types=${branch_type}" "$token")
  local ids=$(echo "$response" | python3 -c "
import sys, json
try:
    d = json.load(sys.stdin)
    print(','.join(str(b['id']) for b in d.get('data', [])))
except:
    print('')
" 2>/dev/null)
  echo "$ids"
}

# 确保测试XM团队存在（幂等）
# 参数: $1: token
# 返回值: XM团队ID（stdout）
ensure_test_xmteam() {
  local token="$1"
  ensure_required_users "$token"
  local response=$(api_request "GET" "/xmteams?pageSize=10" "$token")
  local first_id=$(echo "$response" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  if [ -n "$first_id" ]; then
    echo "$first_id"
    return 0
  fi
  local create_response=$(api_request "POST" "/xmteams" "$token" '{"name":"E2E-Test-Team","description":"Auto-created by test"}')
  local xmteam_id=$(echo "$create_response" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  if [ -z "$xmteam_id" ]; then
    local response2=$(api_request "GET" "/xmteams?pageSize=10" "$token")
    xmteam_id=$(echo "$response2" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  fi
  echo "$xmteam_id"
}

# 确保测试责任组存在（幂等）
# 参数: $1: token, $2: group_name(可选默认E2E-Test-Group), $3: pl_email(可选), $4: se_email(可选), $5: local_chief_se_email(可选)
# 返回值: 责任组ID（stdout）
ensure_test_group() {
  local token="$1"
  local group_name="${2:-E2E-Test-Group}"
  local pl_email="${3:-testuser@example.com}"
  local se_email="${4:-developer@example.com}"
  local local_chief_se_email="${5:-localchiefse@example.com}"
  ensure_required_users "$token"
  local response=$(api_request "GET" "/groups?pageSize=10" "$token")
  local first_id=$(echo "$response" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  if [ -n "$first_id" ]; then
    echo "$first_id"
    return 0
  fi
  local xmteam_id=$(ensure_test_xmteam "$token")
  local create_data="{\"name\":\"${group_name}\",\"plId\":\"${pl_email}\",\"seId\":\"${se_email}\",\"localChiefSeId\":\"${local_chief_se_email}\",\"xmteamId\":\"${xmteam_id}\",\"memberIds\":[\"${pl_email}\",\"${se_email}\",\"${local_chief_se_email}\",\"architect@example.com\",\"branchowner@example.com\",\"productpm@example.com\"],\"description\":\"Auto-created by test\"}"
  local create_response=$(api_request "POST" "/groups" "$token" "$create_data")
  local group_id=$(echo "$create_response" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  if [ -z "$group_id" ]; then
    local response2=$(api_request "GET" "/groups?pageSize=10" "$token")
    group_id=$(echo "$response2" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  fi
  echo "$group_id"
}

# 创建测试MR
# 参数: $1: token, $2: project_id, $3: description(可选), $4: mr_url(可选), $5: commercial_date(可选), $6: main_review_date(可选)
# 返回值: MR ID（stdout）
create_test_mr() {
  local token="$1"
  local project_id="$2"
  local description="${3:-Test MR $(generate_unique_id)}"
  local mr_url="${4:-$(generate_valid_mr_url)}"
  local commercial_date="${5:-$(get_dynamic_date 1)}"
  local main_review_date="${6:-$(get_dynamic_date 8)}"
  local other_mr_urls="$7"
  if [ -z "$project_id" ] || [ "$project_id" = "null" ]; then
    project_id=$(ensure_test_project "$token")
  fi
  ensure_test_branches "$token"
  ensure_test_group "$token" > /dev/null
  local schedule_date="$commercial_date"
  ensure_schedule_exists "$schedule_date" "$token"
  local test_id=$(generate_unique_id)
  local create_data="{\"projectId\":\"${project_id}\",\"arOrDtsNumbers\":[\"E2E-${test_id}\"],\"description\":\"${description}\",\"mrUrl\":\"${mr_url}\",\"selfTestResult\":\"自测通过\",\"impactFactors\":[\"COMPATIBILITY\"],\"mrTypes\":[\"BUGFIX\"],\"plannedCommercialReviewDate\":\"${commercial_date}T00:00:00.000Z\",\"plannedMainReviewDate\":\"${main_review_date}T00:00:00.000Z\""
  if [ -n "$other_mr_urls" ]; then
    create_data="${create_data},\"otherMrUrls\":${other_mr_urls}"
  else
    local commercial_branch_ids=$(get_branch_ids_by_type "$token" "COMMERCIAL")
    local first_comm_branch_id=$(echo "$commercial_branch_ids" | cut -d',' -f1)
    if [ -n "$first_comm_branch_id" ]; then
      create_data="${create_data},\"otherMrUrls\":{\"${first_comm_branch_id}\":\"$(generate_valid_mr_url "comm")\"}"
    fi
  fi
  create_data="${create_data}}"
  local create_response=$(api_request "POST" "/mr" "$token" "$create_data")
  local mr_id=$(echo "$create_response" | python3 -c "import sys,json; print(json.load(sys.stdin).get('id',''))" 2>/dev/null)
  echo "$mr_id"
}

# 删除测试MR（安全清理）
# 参数: $1: mr_id, $2: token
# 清理失败仅记录警告，不影响用例结果
delete_test_mr() {
  local mr_id="$1"
  local token="$2"
  if [ -z "$mr_id" ]; then
    return 0
  fi
  local response=$(api_request_with_status "DELETE" "/mr/$mr_id" "$token")
  local http_code=$(extract_http_code "$response")
  if [ "$http_code" != "200" ] && [ "$http_code" != "204" ]; then
    print_info "清理MR $mr_id 失败(HTTP $http_code)，不影响用例结果"
  fi
}

# ============================================
# P1: 高级数据创建/清理函数
# ============================================

# 创建测试评审排班
# 参数: $1: token, $2: schedule_date, $3: branch_ids(逗号分隔), $4: is_routine(可选默认true)
# 返回值: 排班ID（stdout）
create_test_review_schedule() {
  local token="$1"
  local schedule_date="$2"
  local branch_ids="$3"
  local is_routine="${4:-true}"
  ensure_required_users "$token"
  local branch_array=$(echo "$branch_ids" | sed 's/,/","/g' | sed 's/^/"/;s/$/"/')
  local create_data="{\"scheduleDate\":\"${schedule_date}\",\"isRoutineReview\":${is_routine},\"branchIds\":[${branch_array}],\"projectManager\":[\"productpm@example.com\"],\"platformPm\":[\"branchowner@example.com\"],\"se\":[\"developer@example.com\"],\"securitySe\":[\"securityse@example.com\"],\"tes\":[\"tse@example.com\"],\"participants\":[{\"userEmail\":\"productpm@example.com\",\"participantType\":\"PRODUCT_PM\"},{\"userEmail\":\"developer@example.com\",\"participantType\":\"SE\"},{\"userEmail\":\"architect@example.com\",\"participantType\":\"CHIEF_ARCHITECT\"},{\"userEmail\":\"localchiefse@example.com\",\"participantType\":\"LOCAL_CHIEF_SE\"},{\"userEmail\":\"branchowner@example.com\",\"participantType\":\"PLATFORM_PM\"}]}"
  local create_response=$(api_request "POST" "/review-schedules" "$token" "$create_data")
  local schedule_id=$(echo "$create_response" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  echo "$schedule_id"
}

# 删除测试评审排班（安全清理）
# 参数: $1: schedule_id, $2: token
delete_test_review_schedule() {
  local schedule_id="$1"
  local token="$2"
  if [ -z "$schedule_id" ]; then
    return 0
  fi
  local response=$(api_request_with_status "DELETE" "/review-schedules/$schedule_id" "$token")
  local http_code=$(extract_http_code "$response")
  if [ "$http_code" != "200" ] && [ "$http_code" != "204" ]; then
    print_info "清理排班 $schedule_id 失败(HTTP $http_code)，不影响用例结果"
  fi
}

# 创建测试准出版本
# 参数: $1: token, $2: branch_type, $3: export_status, $4: version_link(可选), $5: allowed_mr_urls(可选逗号分隔)
# 返回值: 准出版本ID（stdout）
create_test_export_version() {
  local token="$1"
  local branch_type="${2:-HIONE_MAIN}"
  local export_status="${3:-ALL_ALLOWED}"
  local version_link="${4:-https://example.com/version/$(generate_unique_id)}"
  local allowed_mr_urls="$5"
  local create_data="{\"branchType\":\"${branch_type}\",\"exportStatus\":\"${export_status}\",\"versionLink\":\"${version_link}\",\"versionTime\":\"$(date +%Y-%m-%d)\""
  if [ -n "$allowed_mr_urls" ]; then
    local urls_array=$(echo "$allowed_mr_urls" | sed 's/,/","/g' | sed 's/^/"/;s/$/"/')
    create_data="${create_data},\"allowedMrUrls\":[${urls_array}]"
  fi
  create_data="${create_data}}"
  local create_response=$(api_request "POST" "/export-versions" "$token" "$create_data")
  local version_id=$(echo "$create_response" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  echo "$version_id"
}

# 删除测试准出版本（安全清理）
# 参数: $1: version_id, $2: token
delete_test_export_version() {
  local version_id="$1"
  local token="$2"
  if [ -z "$version_id" ]; then
    return 0
  fi
  local response=$(api_request_with_status "DELETE" "/export-versions/$version_id" "$token")
  local http_code=$(extract_http_code "$response")
  if [ "$http_code" != "200" ] && [ "$http_code" != "204" ]; then
    print_info "清理准出版本 $version_id 失败(HTTP $http_code)，不影响用例结果"
  fi
}

# 管理MR生命周期（自动创建+清理）
# 参数: $1: token, $2: project_id, $3: callback函数名, $4+: 传给callback的额外参数
# 返回值: 回调函数的返回值
with_test_mr() {
  local token="$1"
  local project_id="$2"
  local callback="$3"
  shift 3
  local mr_id=$(create_test_mr "$token" "$project_id")
  trap "delete_test_mr $mr_id $token" EXIT
  $callback "$mr_id" "$token" "$@"
}

# 创建测试评审记录
# 参数: $1: token, $2: mr_id, $3: branch_id, $4: branch_type(可选默认HIONE_MAIN), $5: reviewer_ids(可选逗号分隔)
# 返回值: 评审记录ID（stdout）
create_test_review() {
  local token="$1"
  local mr_id="$2"
  local branch_id="$3"
  local branch_type="${4:-HIONE_MAIN}"
  local reviewer_ids="$5"
  local create_data="{\"mrRecordId\":\"${mr_id}\",\"branchId\":\"${branch_id}\",\"branchType\":\"${branch_type}\""
  if [ -n "$reviewer_ids" ]; then
    local ids_array=$(echo "$reviewer_ids" | sed 's/,/","/g' | sed 's/^/"/;s/$/"/')
    create_data="${create_data},\"reviewerIds\":[${ids_array}]"
  fi
  create_data="${create_data}}"
  local create_response=$(api_request "POST" "/reviews" "$token" "$create_data")
  local review_id=$(echo "$create_response" | grep -o '"id":"[^"]*"' | head -1 | cut -d'"' -f4)
  echo "$review_id"
}

# 删除测试评审记录（安全清理）
# 参数: $1: review_id, $2: token
delete_test_review() {
  local review_id="$1"
  local token="$2"
  if [ -z "$review_id" ]; then
    return 0
  fi
  api_request "DELETE" "/reviews/$review_id" "$token" > /dev/null 2>&1
}

# 准备MR到审批阶段（封装完整链路）
# 流程: 创建MR → 主干评审通过 → Mock Jenkins → 主干准出 → 商分评审通过 → 商分准出 → 审批记录生成
# 参数: $1: token
# 返回值: "mr_id approval_id"（空格分隔，stdout）
prepare_mr_to_approval() {
  local token="$1"
  local project_id=$(ensure_test_project "$token")
  ensure_test_branches "$token"
  local group_id=$(ensure_test_group "$token")
  local localchiefse_token=$(ensure_user_and_login "localchiefse@example.com" "test123456" "localchiefse" "LOCAL_CHIEF_SE")
  local architect_token=$(ensure_user_and_login "architect@example.com" "test123456" "architect" "CHIEF_ARCHITECT")
  local commercial_branch_ids=$(get_branch_ids_by_type "$token" "COMMERCIAL")
  local first_comm_branch_id=$(echo "$commercial_branch_ids" | cut -d',' -f1)
  local schedule_date=$(get_dynamic_date 1)
  ensure_schedule_exists "$schedule_date" "$token"
  local commercial_date=$(get_dynamic_date 1)
  local main_review_date=$(get_dynamic_date 8)
  local mr_url=$(generate_valid_mr_url)
  if [ -n "$first_comm_branch_id" ]; then
    local other_urls="{\"${first_comm_branch_id}\":\"$(generate_valid_mr_url "comm")\"}"
  else
    local other_urls=""
  fi
  local mr_id=$(create_test_mr "$token" "$project_id" "E2E-Approval-Test-$(generate_unique_id)" "$mr_url" "$commercial_date" "$main_review_date" "$other_urls")
  if [ -z "$mr_id" ]; then
    echo " "
    return 1
  fi
  local reviews_response=$(api_request "GET" "/reviews/mr/$mr_id" "$token")
  local main_review_id=$(echo "$reviews_response" | python3 -c "import sys,json; data=json.load(sys.stdin); print(next((r['id'] for r in data if r.get('branchType')=='HIONE_MAIN'), ''))" 2>/dev/null)
  if [ -n "$main_review_id" ]; then
    api_request "PUT" "/reviews/$main_review_id/review" "$localchiefse_token" '{"status":"MOUSE_REVIEW_APPROVED","content":"E2E测试-主干评审通过"}' > /dev/null 2>&1
  fi
  local change_id=$(echo "$mr_url" | grep -o 'change_id=[a-zA-Z0-9]*' | cut -d'=' -f2)
  if [ -n "$change_id" ]; then
    curl -s -X POST "$API_BASE_URL/jenkins/patchset-check-result" -H "Content-Type: application/json" -d "{\"change_id\":\"${change_id}\",\"result\":\"pass\"}" > /dev/null 2>&1
  fi
  sleep 1
  create_test_export_version "$token" "HIONE_MAIN" "ALL_ALLOWED" "https://example.com/version/$(generate_unique_id)" "$mr_url" > /dev/null 2>&1
  sleep 2
  api_request "PUT" "/mr/$mr_id/status" "$token" '{"status":"COMMERCIAL_PENDING"}' > /dev/null 2>&1
  sleep 1
  # 检查商分评审是否已自动创建
  local comm_reviews_response=$(api_request "GET" "/reviews/mr/$mr_id" "$token")
  local comm_review_ids=$(echo "$comm_reviews_response" | python3 -c "import sys,json; data=json.load(sys.stdin); print(' '.join(str(r['id']) for r in data if r.get('branchType')=='COMMERCIAL'))" 2>/dev/null)
  # 如果没有自动创建，则手动创建
  if [ -z "$comm_review_ids" ]; then
    api_request "POST" "/reviews/commercial" "$token" "{\"mrRecordId\":\"${mr_id}\",\"reviewerIds\":[\"developer@example.com\"]}" > /dev/null 2>&1
    sleep 1
    comm_reviews_response=$(api_request "GET" "/reviews/mr/$mr_id" "$token")
    comm_review_ids=$(echo "$comm_reviews_response" | python3 -c "import sys,json; data=json.load(sys.stdin); print(' '.join(str(r['id']) for r in data if r.get('branchType')=='COMMERCIAL'))" 2>/dev/null)
  fi
  # 商分评审审核权限已改为 LOCAL_CHIEF_SE，使用 localchiefse_token 进行审核
  for comm_review_id in $comm_review_ids; do
    api_request "PUT" "/reviews/$comm_review_id/review" "$localchiefse_token" '{"status":"COMMERCIAL_REVIEW_APPROVED","content":"E2E测试-商分评审通过"}' > /dev/null 2>&1
  done
  # 【关键步骤】商分准出通过 - 使用首席架构师创建导出版本触发审批记录创建
  create_test_export_version "$architect_token" "COMMERCIAL" "ALL_ALLOWED" "https://example.com/version/$(generate_unique_id)" "$mr_url" > /dev/null 2>&1
  sleep 3
  local approvals_response=$(api_request "GET" "/approvals?mrRecordIds=${mr_id}" "$token")
  local approval_id=$(echo "$approvals_response" | python3 -c "import sys,json; data=json.load(sys.stdin); items=data if isinstance(data,list) else data.get('list',[]); print(items[0].get('id','') if items else '')" 2>/dev/null)
  echo "$mr_id $approval_id"
}
