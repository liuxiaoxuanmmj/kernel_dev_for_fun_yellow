#!/bin/bash

echo "========================================="
echo "测试用例 02: API项目接口测试"
echo "========================================="
echo ""

TEST_USERNAME="testuser"
TEST_PASSWORD="test123456"

echo "测试步骤 1: 登录获取Token..."
LOGIN_RESPONSE=$(curl -s -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d "{\"username\":\"$TEST_USERNAME\",\"password\":\"$TEST_PASSWORD\"}")

if echo "$LOGIN_RESPONSE" | grep -q "access_token"; then
  echo "✓ 步骤1通过: 登录成功！"
  TOKEN=$(echo "$LOGIN_RESPONSE" | grep -o '"access_token":"[^"]*"' | cut -d'"' -f4)
else
  echo "✗ 步骤1失败: 登录失败！"
  echo "登录响应: $LOGIN_RESPONSE"
  echo ""
  echo "========================================="
  echo "测试用例 02: 失败 ✗"
  echo "========================================="
  exit 1
fi

echo ""
echo "测试步骤 2: 访问项目接口（带详细错误信息）..."
PROJECTS_RESPONSE=$(curl -s -w "\nHTTP_CODE:%{http_code}" -X GET http://localhost:3000/api/projects \
  -H "Authorization: Bearer $TOKEN")

HTTP_CODE=$(echo "$PROJECTS_RESPONSE" | grep "HTTP_CODE" | cut -d':' -f2)
RESPONSE_BODY=$(echo "$PROJECTS_RESPONSE" | grep -v "HTTP_CODE")

echo "HTTP状态码: $HTTP_CODE"
echo "响应内容: $RESPONSE_BODY"

if [ "$HTTP_CODE" = "200" ]; then
  echo "✓ 步骤2通过: 项目接口返回200状态码！"
else
  echo "✗ 步骤2失败: 项目接口返回非200状态码！"
  echo ""
  echo "========================================="
  echo "测试用例 02: 失败 ✗"
  echo "========================================="
  exit 1
fi

echo ""
echo "========================================="
echo "测试用例 02: 全部通过 ✓"
echo "========================================="
exit 0
