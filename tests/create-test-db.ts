import Database from 'better-sqlite3'
import { mkdirSync, existsSync } from 'fs'
import { join, dirname } from 'path'

const dbPath = join(process.cwd(), 'test-data', 'test_files_analysis.db')

if (!existsSync(dirname(dbPath))) {
  mkdirSync(dirname(dbPath), { recursive: true })
}

const db = new Database(dbPath)

db.exec(`
  CREATE TABLE IF NOT EXISTS files (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    filename TEXT NOT NULL,
    file_path TEXT NOT NULL,
    file_size INTEGER DEFAULT 0,
    disk_usage INTEGER DEFAULT 0,
    file_type TEXT DEFAULT '',
    file_extension TEXT DEFAULT '',
    file_category TEXT DEFAULT '',
    file_category_enum TEXT DEFAULT '',
    uid INTEGER,
    gid INTEGER,
    extent_count INTEGER DEFAULT 1,
    fragmentation_score REAL DEFAULT 0,
    owner TEXT DEFAULT ''
  )
`)

const fileCategories = ['SOURCE_CODE', 'CONFIGURATION', 'DOCUMENT', 'BINARY', 'SCRIPT', 'OTHER']
const extensions = ['.c', '.h', '.py', '.js', '.ts', '.json', '.md', '.txt', '.sh', '.so', '.a', '.o', '']
const fileTypes = ['regular', 'directory', 'symlink']

const insertStmt = db.prepare(`
  INSERT INTO files (filename, file_path, file_size, disk_usage, file_type, file_extension, file_category, file_category_enum, uid, gid, extent_count, fragmentation_score, owner)
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
`)

const testFiles = [
  { name: 'main.c', path: '/src/main.c', size: 4096, disk: 8192, ext: '.c', cat: 'SOURCE_CODE', type: 'regular' },
  { name: 'utils.c', path: '/src/utils.c', size: 2048, disk: 4096, ext: '.c', cat: 'SOURCE_CODE', type: 'regular' },
  { name: 'config.h', path: '/include/config.h', size: 1024, disk: 4096, ext: '.h', cat: 'SOURCE_CODE', type: 'regular' },
  { name: 'app.py', path: '/scripts/app.py', size: 8192, disk: 12288, ext: '.py', cat: 'SCRIPT', type: 'regular' },
  { name: 'index.js', path: '/frontend/src/index.js', size: 16384, disk: 20480, ext: '.js', cat: 'SOURCE_CODE', type: 'regular' },
  { name: 'package.json', path: '/frontend/package.json', size: 512, disk: 4096, ext: '.json', cat: 'CONFIGURATION', type: 'regular' },
  { name: 'README.md', path: '/docs/README.md', size: 4096, disk: 8192, ext: '.md', cat: 'DOCUMENT', type: 'regular' },
  { name: 'notes.txt', path: '/docs/notes.txt', size: 256, disk: 4096, ext: '.txt', cat: 'DOCUMENT', type: 'regular' },
  { name: 'build.sh', path: '/scripts/build.sh', size: 1024, disk: 4096, ext: '.sh', cat: 'SCRIPT', type: 'regular' },
  { name: 'libtest.so', path: '/lib/libtest.so', size: 1048576, disk: 1056768, ext: '.so', cat: 'BINARY', type: 'regular' },
  { name: 'libmath.a', path: '/lib/libmath.a', size: 524288, disk: 528384, ext: '.a', cat: 'BINARY', type: 'regular' },
  { name: 'main.o', path: '/build/main.o', size: 32768, disk: 36864, ext: '.o', cat: 'BINARY', type: 'regular' },
  { name: 'Makefile', path: '/Makefile', size: 2048, disk: 4096, ext: '', cat: 'CONFIGURATION', type: 'regular' },
  { name: 'data.bin', path: '/data/data.bin', size: 2097152, disk: 2101248, ext: '', cat: 'OTHER', type: 'regular' },
  { name: 'types.ts', path: '/src/types.ts', size: 4096, disk: 8192, ext: '.ts', cat: 'SOURCE_CODE', type: 'regular' },
]

for (const file of testFiles) {
  insertStmt.run(
    file.name,
    file.path,
    file.size,
    file.disk,
    file.type,
    file.ext,
    file.cat,
    file.cat,
    1000,
    1000,
    Math.floor(Math.random() * 5) + 1,
    Math.random() * 0.5,
    'testuser'
  )
}

for (let i = 0; i < 50; i++) {
  const cat = fileCategories[Math.floor(Math.random() * fileCategories.length)]
  const ext = extensions[Math.floor(Math.random() * extensions.length)]
  const type = fileTypes[Math.floor(Math.random() * fileTypes.length)]
  const size = Math.floor(Math.random() * 1024 * 1024) + 1024
  const disk = size + Math.floor(Math.random() * 4096)
  
  insertStmt.run(
    `file_${i}${ext}`,
    `/test/dir_${Math.floor(i / 10)}/file_${i}${ext}`,
    size,
    disk,
    type,
    ext,
    cat,
    cat,
    1000 + (i % 5),
    1000,
    Math.floor(Math.random() * 10) + 1,
    Math.random() * 0.8,
    `user_${i % 3}`
  )
}

const count = db.prepare('SELECT COUNT(*) as count FROM files').get() as { count: number }
console.log(`Created test database with ${count.count} files at ${dbPath}`)

db.close()
