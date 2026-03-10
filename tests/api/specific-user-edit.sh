#!/bin/bash

API_BASE_URL="http://localhost:3000/api"
TEST_USER_ID="A00000001"

# 1. 登录获取Token
login_response=$(curl -s -X POST "${API_BASE_URL}/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser@example.com","password":"test123456"}')

if echo "$login_response" | grep -q "access_token"; then
  echo "✓ 登录成功"
  token=$(echo "$login_response" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
else
  echo "✗ 登录失败: $login_response"
  exit 1
fi

# 2. 检查用户是否存在
get_user_response=$(curl -s -X GET "${API_BASE_URL}/users/${TEST_USER_ID}" \
  -H "Authorization: Bearer $token")

if echo "$get_user_response" | grep -q "id"; then
  echo "✓ 用户 $TEST_USER_ID 存在"
  echo "用户信息: $get_user_response"
else
  echo "✗ 用户 $TEST_USER_ID 不存在: $get_user_response"
  # 创建测试用户
  create_response=$(curl -s -X POST "${API_BASE_URL}/users" \
    -H "Content-Type: application/json" \
    -H "Authorization: Bearer $token" \
    -d "{\"id\":\"${TEST_USER_ID}\",\"username\":\"testuser_a00000001\",\"email\":\"a00000001@example.com\",\"password\":\"test123456\",\"role\":\"DEVELOPER\"}")
  
  if echo "$create_response" | grep -q "id"; then
    echo "✓ 用户 $TEST_USER_ID 创建成功"
  else
    echo "✗ 用户 $TEST_USER_ID 创建失败: $create_response"
    exit 1
  fi
fi

# 3. 测试编辑用户（使用PATCH方法）
update_response=$(curl -s -X PATCH "${API_BASE_URL}/users/${TEST_USER_ID}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $token" \
  -d '{"username":"testuser_a00000001_updated","role":"TESTER"}')

if echo "$update_response" | grep -q "testuser_a00000001_updated"; then
  echo "✓ 编辑用户 $TEST_USER_ID 成功（使用PATCH方法）"
else
  echo "✗ 编辑用户 $TEST_USER_ID 失败: $update_response"
  exit 1
fi

# 4. 测试前端使用的PATCH方法（模拟前端请求）
frontend_update_response=$(curl -s -X PATCH "${API_BASE_URL}/users/${TEST_USER_ID}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $token" \
  -d '{"username":"testuser_a00000001_frontend","email":"a00000001_frontend@example.com","role":"DEVELOPER"}')

if echo "$frontend_update_response" | grep -q "testuser_a00000001_frontend"; then
  echo "✓ 前端编辑用户 $TEST_USER_ID 成功"
else
  echo "✗ 前端编辑用户 $TEST_USER_ID 失败: $frontend_update_response"
  exit 1
fi

echo ""
echo "========================================="
echo "用户 $TEST_USER_ID 编辑测试通过！"
echo "========================================="
echo "前端现在可以正常编辑用户了！"
