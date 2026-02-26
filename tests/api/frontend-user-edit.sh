#!/bin/bash

API_BASE_URL="http://localhost:3000/api"

# 1. 登录获取Token
login_response=$(curl -s -X POST "${API_BASE_URL}/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"test123456"}')

if echo "$login_response" | grep -q "access_token"; then
  echo "✓ 登录成功"
  token=$(echo "$login_response" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
else
  echo "✗ 登录失败: $login_response"
  exit 1
fi

# 2. 创建测试用户
test_user_id="test_frontend_$(date +%s)"
test_username="frontend_test"
test_email="frontend_${test_user_id}@example.com"
test_password="test123456"

create_response=$(curl -s -X POST "${API_BASE_URL}/users" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $token" \
  -d "{\"id\":\"${test_user_id}\",\"username\":\"${test_username}\",\"email\":\"${test_email}\",\"password\":\"${test_password}\",\"role\":\"DEVELOPER\"}")

if echo "$create_response" | grep -q "id"; then
  echo "✓ 测试用户创建成功"
else
  echo "✗ 测试用户创建失败: $create_response"
  exit 1
fi

# 3. 测试编辑用户（不传密码，模拟前端留空）
update_response=$(curl -s -X PATCH "${API_BASE_URL}/users/${test_user_id}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $token" \
  -d "{\"username\":\"frontend_test_updated\",\"email\":\"frontend_updated_${test_user_id}@example.com\",\"role\":\"TESTER\"}")

if echo "$update_response" | grep -q 'frontend_test_updated'; then
  echo "✓ 编辑用户成功（不传密码）"
else
  echo "✗ 编辑用户失败: $update_response"
  exit 1
fi

# 4. 测试编辑用户（传空密码，模拟前端清空密码）
update_empty_pass_response=$(curl -s -X PATCH "${API_BASE_URL}/users/${test_user_id}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $token" \
  -d '{"username":"frontend_test_updated2","password":""}')

if echo "$update_empty_pass_response" | grep -q 'frontend_test_updated2'; then
  echo "✓ 编辑用户成功（传空密码）"
else
  echo "✗ 编辑用户失败（传空密码）: $update_empty_pass_response"
  exit 1
fi

# 5. 测试编辑用户（传有效密码）
new_password="new_password_123"
update_pass_response=$(curl -s -X PATCH "${API_BASE_URL}/users/${test_user_id}" \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $token" \
  -d "{\"password\":\"${new_password}\"}")

if echo "$update_pass_response" | grep -q "id"; then
  echo "✓ 编辑用户成功（传有效密码）"
else
  echo "✗ 编辑用户失败（传有效密码）: $update_pass_response"
  exit 1
fi

# 6. 测试使用新密码登录
new_login_response=$(curl -s -X POST "${API_BASE_URL}/auth/login" \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"frontend_test_updated2\",\"password\":\"${new_password}\"}")

if echo "$new_login_response" | grep -q "access_token"; then
  echo "✓ 新密码登录成功"
else
  echo "✗ 新密码登录失败: $new_login_response"
  exit 1
fi

# 7. 清理测试数据
delete_response=$(curl -s -X DELETE "${API_BASE_URL}/users/${test_user_id}" \
  -H "Authorization: Bearer $token")

if [ "$(echo "$delete_response" | jq -r '.id // empty')" = "$test_user_id" ]; then
  echo "✓ 测试数据清理成功"
else
  echo "⚠ 测试数据清理可能失败: $delete_response"
fi

echo ""
echo "========================================="
echo "所有测试通过！前端编辑用户功能修复成功！"
echo "========================================="

# 输出前端可访问的URL
echo ""
echo "前端服务地址: http://localhost:3001"
echo "用户管理页面: http://localhost:3001/users"
