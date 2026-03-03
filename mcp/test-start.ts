// test-start.ts
console.error('=== 测试启动 ===');
console.error('Node 版本:', process.version);
console.error('平台:', process.platform);

try {
  console.error('正在导入 MCP SDK...');
  const { Server } = await import('@modelcontextprotocol/sdk/server/index.js');
  console.error('✓ SDK 导入成功');
  
  console.error('正在创建服务器...');
  const server = new Server(
    { name: 'test', version: '1.0.0' },
    { capabilities: { tools: {} } }
  );
  console.error('✓ 服务器创建成功');
  
  console.error('正在导入传输层...');
  const { StdioServerTransport } = await import('@modelcontextprotocol/sdk/server/stdio.js');
  console.error('✓ 传输层导入成功');
  
  console.error('所有测试通过！');
} catch (error) {
  console.error('✗ 错误:', error);
  process.exit(1);
}
