#!/bin/bash

echo "========================================="
echo "测试API接口"
echo "========================================="
echo ""

echo "1. 测试登录接口..."
LOGIN_RESPONSE=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username":"testuser","password":"test123456"}')

echo "登录响应: $LOGIN_RESPONSE"

if echo "$LOGIN_RESPONSE" | grep -q "access_token"; then
  echo "✓ 登录成功！"
  
  TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
  
  echo ""
  echo "2. 测试访问项目接口（带详细错误信息）..."
  PROJECTS_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET http://localhost:3000/api/projects \
    -H "Authorization: Bearer $TOKEN")
  
  echo "项目列表响应:"
  echo "$PROJECTS_RESPONSE"
  
else
  echo "✗ 登录失败！"
fi

echo ""
echo "========================================="
echo "测试完成"
echo "========================================="
