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
