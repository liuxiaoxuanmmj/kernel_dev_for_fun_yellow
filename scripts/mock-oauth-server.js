const { OAuth2Server } = require('oauth2-mock-server');

async function startServer() {
  console.log('Starting Mock OAuth Server on port 3456...');
  
  const server = new OAuth2Server();
  
  // 配置Mock服务器
  server.issuer.url = 'http://localhost:3456';
  
  try {
    await server.start(3456, 'localhost');
    console.log('Mock OAuth Server is running on http://localhost:3456');
    console.log('');
    console.log('Endpoints:');
    console.log('  - Authorization: http://localhost:3456/authorize');
    console.log('  - Token: http://localhost:3456/token');
    console.log('  - UserInfo: http://localhost:3456/userinfo');
    console.log('');
    console.log('Test URL:');
    console.log('  http://localhost:3456/authorize?response_type=code&client_id=mock-client-id&redirect_uri=http://localhost:3000/api/auth/oauth/callback&scope=openid%20profile%20email');
    console.log('');
    console.log('Press Ctrl+C to stop');
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

startServer();
