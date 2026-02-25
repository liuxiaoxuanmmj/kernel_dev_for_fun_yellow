#!/bin/bash

echo "========================================="
echo "测试用例 01: 用户登录功能测试"
echo "========================================="
echo ""

TEST_USERNAME="testuser"
TEST_PASSWORD="test123456"
TEST_ROLE="ADMINISTRATOR"

echo "测试用户信息："
echo "  用户名: $TEST_USERNAME"
echo "  密码: $TEST_PASSWORD"
echo "  角色: $TEST_ROLE"
echo ""

echo "测试步骤 1: 测试登录接口..."
LOGIN_RESPONSE=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"$TEST_USERNAME\",\"password\":\"$TEST_PASSWORD\"}")

echo "登录响应: $LOGIN_RESPONSE"

if echo "$LOGIN_RESPONSE" | grep -q "access_token"; then
  echo "✓ 步骤1通过: 登录成功！"
  
  TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
  echo "获取到的Token: ${TOKEN:0:50}..."
  
  echo ""
  echo "测试步骤 2: 测试获取当前用户信息..."
  USER_RESPONSE=$(curl -s -X GET http://localhost:3000/api/auth/me \
    -H "Authorization: Bearer $TOKEN")
  
  echo "用户信息响应: $USER_RESPONSE"
  
  if echo "$USER_RESPONSE" | grep -q "$TEST_USERNAME"; then
    echo "✓ 步骤2通过: 获取用户信息成功！"
  else
    echo "✗ 步骤2失败: 获取用户信息失败！"
    exit 1
  fi
  
  echo ""
  echo "测试步骤 3: 测试访问受保护的项目接口..."
  PROJECTS_RESPONSE=$(curl -s -X GET http://localhost:3000/api/projects \
    -H "Authorization: Bearer $TOKEN")
  
  echo "项目列表响应: ${PROJECTS_RESPONSE:0:200}..."
  
  if echo "$PROJECTS_RESPONSE" | grep -q "name"; then
    echo "✓ 步骤3通过: 访问项目列表成功！"
  else
    echo "✗ 步骤3失败: 访问项目列表失败！"
    exit 1
  fi
  
  echo ""
  echo "========================================="
  echo "测试用例 01: 全部通过 ✓"
  echo "========================================="
  exit 0
  
else
  echo "✗ 步骤1失败: 登录失败！"
  echo ""
  echo "========================================="
  echo "测试用例 01: 失败 ✗"
  echo "========================================="
  exit 1
fi
