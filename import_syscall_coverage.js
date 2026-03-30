const XLSX = require('xlsx');
const fs = require('fs');

async function importSyscallCoverage() {
  const filePath = process.argv[2] || 'syscall_test.xlsx';
  console.log(`Reading file: ${filePath}`);

  const workbook = XLSX.readFile(filePath);
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const data = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

  console.log(`Sheet name: ${sheetName}`);
  console.log(`Total rows: ${data.length - 1}`);

  const items = [];
  for (let i = 1; i < data.length; i++) {
    const row = data[i];
    if (!row[0]) continue;

    items.push({
      syscallName: String(row[0]),
      parameter: String(row[1] || ''),
      parameterOption: row[2] ? String(row[2]) : null,
      isCovered: row[3] === '是' || row[3] === 'true' || row[3] === true,
    });
  }

  console.log(`Parsed ${items.length} items`);

  const loginResponse = await fetch('http://localhost:3000/api/auth/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      username: 'testuser@example.com',
      password: 'test123456',
    }),
  });

  const loginData = await loginResponse.json();
  const token = loginData.access_token;

  if (!token) {
    console.error('Login failed:', loginData);
    process.exit(1);
  }

  console.log('Login successful');

  const importResponse = await fetch('http://localhost:3000/api/compat-test/syscall-coverage/import', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({ data: items }),
  });

  const importResult = await importResponse.json();
  console.log('Import result:', JSON.stringify(importResult, null, 2));

  if (importResult.success) {
    console.log(`\nSuccessfully imported ${importResult.data.count} records`);
    console.log(`Coverage rate: ${(importResult.data.coverageRate * 100).toFixed(2)}%`);
  }
}

importSyscallCoverage().catch(console.error);
