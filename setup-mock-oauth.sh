#!/bin/bash

echo "========================================="
echo "设置Mock OAuth服务器"
echo "========================================="
echo ""

# 检查是否已安装
if ! command -v oauth2-mock-server &> /dev/null; then
    echo "步骤1: 安装oauth2-mock-server..."
    npm install -g oauth2-mock-server
    
    if [ $? -ne 0 ]; then
        echo "❌ 安装失败，尝试使用npx..."
        echo "将使用npx运行，无需全局安装"
    else
        echo "✅ oauth2-mock-server安装成功"
    fi
else
    echo "✅ oauth2-mock-server已安装"
fi

echo ""
echo "步骤2: 配置后端OAuth..."

# 备份原配置
if [ -f "backend/.env" ]; then
    cp backend/.env backend/.env.backup.$(date +%Y%m%d_%H%M%S)
    echo "✅ 已备份原配置"
fi

# 更新OAuth配置
cat > backend/.env.oauth_mock << 'ENVEOF'
# Mock OAuth配置
OAUTH_AUTHORIZATION_URL=http://localhost:8080/authorize
OAUTH_TOKEN_URL=http://localhost:8080/token
OAUTH_USER_INFO_URL=http://localhost:8080/userinfo
OAUTH_CLIENT_ID=mock-client-id
OAUTH_CLIENT_SECRET=mock-client-secret
OAUTH_CALLBACK_URL=http://localhost:3000/api/auth/oauth/callback
OAUTH_SCOPE=openid profile email
ENVEOF

# 合并到.env文件
if [ -f "backend/.env" ]; then
    # 删除旧的OAuth配置
    sed -i '/^OAUTH_/d' backend/.env
    # 添加新配置
    cat backend/.env.oauth_mock >> backend/.env
    rm backend/.env.oauth_mock
    echo "✅ 后端OAuth配置已更新"
else
    mv backend/.env.oauth_mock backend/.env
    echo "✅ 已创建后端配置文件"
fi

echo ""
echo "步骤3: 启动Mock OAuth服务器..."
echo ""
echo "请在新的终端窗口执行以下命令启动Mock服务器："
echo ""
echo "  npx oauth2-mock-server --port 8080"
echo ""
echo "或者使用后台运行："
echo ""
echo "  nohup npx oauth2-mock-server --port 8080 > mock-oauth.log 2>&1 &"
echo ""
echo "步骤4: 重启后端服务..."
echo ""
echo "在另一个终端执行："
echo ""
echo "  cd backend && npm run start:dev"
echo ""
echo "========================================="
echo "配置完成"
echo "========================================="
echo ""
echo "测试步骤："
echo "1. 启动Mock OAuth服务器（端口8080）"
echo "2. 启动后端服务（端口3000）"
echo "3. 启动前端服务（端口3001）"
echo "4. 访问 http://localhost:3001/login"
echo "5. 点击华为Logo进行OAuth登录"
echo ""
echo "Mock OAuth服务器默认用户："
echo "  - 用户名: mock-user"
echo "  - 可以自定义用户信息"
echo ""
