#!/bin/bash

echo "========================================="
echo "测试用户登录脚本"
echo "========================================="
echo ""
echo "测试用户信息："
echo "  用户名: testuser"
echo "  密码: test123456"
echo "  角色: ADMINISTRATOR"
echo ""

echo "1. 测试登录接口..."
LOGIN_RESPONSE=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"test123456"}')

echo "登录响应: $LOGIN_RESPONSE"

if echo "$LOGIN_RESPONSE" | grep -q "access_token"; then
  echo "✓ 登录成功！"
  
  TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
  echo "获取到的Token: ${TOKEN:0:50}..."
  
  echo ""
  echo "2. 测试获取当前用户信息..."
  USER_RESPONSE=$(curl -s -X GET http://localhost:3000/api/auth/me \
    -H "Authorization: Bearer $TOKEN")
  
  echo "用户信息响应: $USER_RESPONSE"
  
  if echo "$USER_RESPONSE" | grep -q "testuser"; then
    echo "✓ 获取用户信息成功！"
  else
    echo "✗ 获取用户信息失败！"
  fi
  
  echo ""
  echo "3. 测试访问受保护的项目接口..."
  PROJECTS_RESPONSE=$(curl -s -X GET http://localhost:3000/api/projects \
    -H "Authorization: Bearer $TOKEN")
  
  echo "项目列表响应: ${PROJECTS_RESPONSE:0:200}..."
  
  if echo "$PROJECTS_RESPONSE" | grep -q "name"; then
    echo "✓ 访问项目列表成功！"
  else
    echo "✗ 访问项目列表失败！"
  fi
  
else
  echo "✗ 登录失败！"
fi

echo ""
echo "========================================="
echo "测试完成"
echo "========================================="
