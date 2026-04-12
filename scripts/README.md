# 数据库管理脚本使用指南

## 概述

`reset-db.sh` 是一个基于 **Prisma CLI 最佳实践** 的数据库管理脚本,提供安全的数据库备份、结构更新和数据重置功能,支持多环境配置管理。

## 核心特性

### ✅ 安全保障
- **自动备份**: 每次操作前自动创建完整数据库备份
- **数据保护**: 默认模式保留所有现有数据
- **环境隔离**: 支持开发、测试、生产环境配置
- **二次确认**: 生产环境操作需要二次确认

### ✅ Prisma 最佳实践
- **migrate deploy**: 生产环境安全的迁移应用方式
- **migrate reset**: 开发环境快速重置
- **自动生成**: 自动生成 Prisma Client
- **状态检查**: 迁移前后自动检查状态

### ✅ 易用性
- **彩色输出**: 清晰的状态提示和进度显示
- **帮助文档**: 完善的命令行帮助
- **错误处理**: 友好的错误提示和恢复建议
- **灵活模式**: 支持多种执行模式

### ✅ 操作日志
- **完整记录**: 记录所有操作和执行的命令
- **备份关联**: 日志与备份文件自动关联
- **日志查询**: 支持查看历史操作日志
- **审计追踪**: 完整的操作审计记录

## 快速开始

### 基础用法

```bash
# 查看帮助
./scripts/reset-db.sh --help

# 开发环境 - 更新结构 (默认)
./scripts/reset-db.sh

# 开发环境 - 重置并生成数据
./scripts/reset-db.sh --seed

# 仅备份数据库
./scripts/reset-db.sh --backup-only
```

### 环境管理

```bash
# 开发环境 (默认)
./scripts/reset-db.sh --env development

# 测试环境
./scripts/reset-db.sh --env staging

# 生产环境 (需要二次确认)
./scripts/reset-db.sh --env production
```

### 备份管理

```bash
# 仅备份
./scripts/reset-db.sh --backup-only

# 从备份恢复
./scripts/reset-db.sh --restore ./prisma/backups/full_backup_20260412_120000.sql

# 清理旧备份 (默认保留7天)
./scripts/reset-db.sh --clean-backup
```

## 命令行选项

| 选项 | 简写 | 说明 | 示例 |
|------|------|------|------|
| `--env` | `-e` | 指定环境 | `--env production` |
| `--seed` | `-s` | 重置并生成数据 | `--seed` |
| `--backup-only` | `-b` | 仅执行备份 | `--backup-only` |
| `--restore` | `-r` | 从备份恢复 | `--restore <file>` |
| `--clean-backup` | `-c` | 清理旧备份 | `--clean-backup` |
| `--help` | `-h` | 显示帮助 | `--help` |

## 环境配置

### 支持的环境

| 环境 | 说明 | 默认行为 | 安全检查 |
|------|------|----------|----------|
| `development` | 开发环境 | 更新结构 | 无 |
| `staging` | 测试环境 | 更新结构 | 无 |
| `production` | 生产环境 | 更新结构 | 二次确认 |

### 环境特定行为

#### 开发环境 (development)
- ✅ 允许所有操作
- ✅ 支持 `--seed` 重置
- ✅ 自动备份和恢复

#### 测试环境 (staging)
- ✅ 允许所有操作
- ✅ 支持 `--seed` 重置
- ✅ 自动备份和恢复

#### 生产环境 (production)
- ⚠️ **禁止** `--seed` 重置操作
- ⚠️ 所有操作需要二次确认
- ✅ 仅允许结构更新
- ✅ 自动备份保护

## 执行模式详解

### 1. 默认模式 (推荐)

**用途**: 更新数据库结构,保留所有数据

```bash
./scripts/reset-db.sh
```

**执行流程**:
1. 备份整个数据库
2. 备份 AIAgentTask 表数据
3. 检查迁移状态 (`prisma migrate status`)
4. 应用待处理迁移 (`prisma migrate deploy`)
5. 生成 Prisma Client (`prisma generate`)

**适用场景**:
- ✅ 生产环境更新
- ✅ 开发环境结构同步
- ✅ 保留现有数据的前提下更新表结构

**Prisma 命令**:
```bash
prisma migrate status   # 检查状态
prisma migrate deploy   # 应用迁移 (生产安全)
prisma generate         # 生成客户端
```

### 2. 重置模式

**用途**: 重置数据库并重新生成初始数据

```bash
./scripts/reset-db.sh --seed
```

**执行流程**:
1. 备份整个数据库
2. 备份 AIAgentTask 表数据
3. 重置数据库 (`prisma migrate reset`)
4. 生成 Prisma Client (`prisma generate`)
5. 同步 Schema (`prisma db push`)
6. 运行 Seed 脚本 (`prisma db seed`)
7. 恢复 AIAgentTask 表数据

**适用场景**:
- ✅ 开发环境初始化
- ✅ 测试环境重置
- ✅ 需要全新干净的数据环境

**Prisma 命令**:
```bash
prisma migrate reset --force --skip-seed  # 重置数据库
prisma generate                          # 生成客户端
prisma db push                           # 同步 Schema
prisma db seed                           # 生成初始数据
```

### 3. 仅备份模式

**用途**: 仅执行备份,不进行其他操作

```bash
./scripts/reset-db.sh --backup-only
```

**执行流程**:
1. 备份整个数据库
2. 备份 AIAgentTask 表数据

**适用场景**:
- ✅ 定期备份
- ✅ 重要操作前手动备份
- ✅ 数据迁移前备份

### 4. 恢复模式

**用途**: 从备份文件恢复数据库

```bash
./scripts/reset-db.sh --restore <backup_file>
```

**执行流程**:
1. 验证备份文件
2. 二次确认
3. 恢复数据库

**适用场景**:
- ✅ 数据恢复
- ✅ 环境迁移
- ✅ 灾难恢复

## 操作日志系统

### 日志功能概述

每次数据库操作都会自动记录详细的操作日志,包括:
- 操作时间和操作ID
- 执行的命令和参数
- 备份文件信息
- 操作结果和状态

### 日志位置

- **操作日志**: `backend/prisma/logs/operation_YYYYMMDD_HHMMSS.log`
- **关联文件**: `backend/prisma/logs/backup_link_YYYYMMDD_HHMMSS.txt`

### 日志内容

操作日志包含以下信息:

```
========================================
数据库管理操作日志
========================================
操作时间: 2026-04-12 11:34:14
操作ID: 20260412_113414
环境: 开发环境
模式: 更新模式
执行用户: gxn
执行主机: GXN
========================================

[2026-04-12 11:34:14] [INFO] 开始执行数据库管理操作...
[2026-04-12 11:34:14] [STEP] 步骤1: 备份整个数据库
[COMMAND] pg_dump -h localhost -p 5432 -U postgres -d kernel_quality_db
[2026-04-12 11:34:14] [SUCCESS] 数据库已完整备份

[BACKUP_INFO]
类型: 完整备份
文件: ./prisma/backups/full_backup_20260412_113414.sql
大小: 2.3M
时间: 2026-04-12 11:34:14
[END_BACKUP_INFO]
...
```

### 日志和备份关联

每次操作都会生成关联文件,记录日志和备份的对应关系:

```
操作日志: ./prisma/logs/operation_20260412_113414.log
完整备份: ./prisma/backups/full_backup_20260412_113414.sql
AIAgentTask备份: ./prisma/backups/ai_agent_task_backup_20260412_113414.sql
操作时间: 2026-04-12 11:34:14
操作ID: 20260412_113414
```

### 日志管理命令

```bash
# 查看最近的操作日志
./scripts/reset-db.sh --list-logs

# 查看特定日志文件
cat backend/prisma/logs/operation_20260412_113414.log

# 查看日志和备份的关联
cat backend/prisma/logs/backup_link_20260412_113414.txt

# 查找特定操作的日志
grep "操作ID: 20260412_113414" backend/prisma/logs/*.log
```

### 日志用途

1. **审计追踪**: 记录所有数据库操作,便于审计
2. **故障排查**: 出现问题时可以查看详细的操作日志
3. **备份管理**: 通过关联文件找到对应的备份文件
4. **操作回溯**: 了解历史操作和执行结果

## 备份策略

### 备份位置

所有备份文件存储在 `backend/prisma/backups/` 目录。

### 备份文件命名

- **完整备份**: `full_backup_YYYYMMDD_HHMMSS.sql`
- **AIAgentTask备份**: `ai_agent_task_backup_YYYYMMDD_HHMMSS.sql`

### 备份内容

1. **完整备份**: 包含整个数据库的所有表结构和数据
   - 使用 `pg_dump --clean --if-exists`
   - 包含 DROP 和 CREATE 语句
   - 可直接用于恢复

2. **AIAgentTask备份**: 仅包含 AIAgentTask 表的数据
   - 使用 `pg_dump --data-only --column-inserts`
   - 用于重置后恢复关键数据

### 备份保留策略

- 默认保留最近 **7 天** 的备份
- 可通过 `--clean-backup` 清理旧备份
- 建议定期归档重要备份

### 备份管理命令

```bash
# 查看备份文件
ls -lh backend/prisma/backups/

# 查看备份文件数量
ls backend/prisma/backups/*.sql | wc -l

# 清理旧备份
./scripts/reset-db.sh --clean-backup

# 手动清理 (保留最近5个)
cd backend/prisma/backups/
ls -t full_backup_*.sql | tail -n +6 | xargs rm -f
```

## Prisma CLI 最佳实践

### migrate deploy vs migrate dev

| 特性 | migrate dev | migrate deploy |
|------|-------------|----------------|
| 创建迁移 | ✅ 是 | ❌ 否 |
| 应用迁移 | ✅ 是 | ✅ 是 |
| 检测漂移 | ✅ 是 | ❌ 否 |
| 需要输入 | ✅ 是 | ❌ 否 |
| Shadow DB | ✅ 是 | ❌ 否 |
| 生产安全 | ❌ 否 | ✅ 是 |
| 失败处理 | 提示重置 | 直接失败 |

### 生产环境工作流

```bash
# 1. 开发环境创建迁移
prisma migrate dev --name add_feature

# 2. 提交迁移文件
git add prisma/migrations
git commit -m "Add feature migration"

# 3. 生产环境应用迁移
./scripts/reset-db.sh --env production
```

### 迁移状态检查

脚本会自动执行以下检查:

```bash
# 检查迁移状态
prisma migrate status

# 输出示例:
# Status: 29 migrations found in prisma/migrations
# Database schema is up to date!
```

## 常见使用场景

### 场景 1: 日常开发

```bash
# 拉取最新代码后更新数据库
git pull
./scripts/reset-db.sh
```

### 场景 2: 新功能开发

```bash
# 1. 修改 schema.prisma
# 2. 创建迁移
npx prisma migrate dev --name add_new_table

# 3. 或使用脚本更新
./scripts/reset-db.sh
```

### 场景 3: 测试环境部署

```bash
# 更新测试环境
./scripts/reset-db.sh --env staging
```

### 场景 4: 生产环境部署

```bash
# 安全更新生产环境
./scripts/reset-db.sh --env production
# 会提示二次确认
```

### 场景 5: 开发环境重置

```bash
# 完全重置开发环境
./scripts/reset-db.sh --seed
```

### 场景 6: 数据恢复

```bash
# 1. 查看可用备份
ls -lh backend/prisma/backups/

# 2. 恢复指定备份
./scripts/reset-db.sh --restore backend/prisma/backups/full_backup_20260412_120000.sql
```

## 故障排查

### 问题 1: 备份失败

**症状**: 提示 "无法解析数据库连接信息"

**解决方案**:
```bash
# 检查 .env 文件
cat backend/.env | grep DATABASE_URL

# 测试数据库连接
PGPASSWORD=postgres psql -h localhost -U postgres -d kernel_quality_db -c "SELECT 1;"

# 检查备份目录权限
ls -ld backend/prisma/backups/
```

### 问题 2: 迁移失败

**症状**: `prisma migrate deploy` 失败

**解决方案**:
```bash
# 1. 检查迁移状态
npx prisma migrate status

# 2. 查看失败的迁移
npx prisma migrate status --schema backend/prisma/schema.prisma

# 3. 标记为已应用 (谨慎使用)
npx prisma migrate resolve --applied <migration_name>

# 4. 重新应用
./scripts/reset-db.sh
```

### 问题 3: 生产环境禁止操作

**症状**: "禁止在生产环境执行重置操作"

**原因**: 生产环境禁止使用 `--seed` 参数

**解决方案**:
```bash
# 生产环境仅允许结构更新
./scripts/reset-db.sh --env production
```

### 问题 4: 权限问题

**症状**: "Permission denied"

**解决方案**:
```bash
# 确保脚本有执行权限
chmod +x scripts/reset-db.sh

# 确保备份目录可写
chmod 755 backend/prisma/backups/

# 确保 PostgreSQL 用户有足够权限
# 需要以下权限:
# - SELECT, INSERT, UPDATE, DELETE (数据操作)
# - CREATE, DROP (表结构操作)
# - EXECUTE (函数执行)
```

### 问题 5: 恢复失败

**症状**: 恢复操作失败

**解决方案**:
```bash
# 1. 检查备份文件完整性
file backend/prisma/backups/full_backup_*.sql

# 2. 查看备份文件内容
head -20 backend/prisma/backups/full_backup_*.sql

# 3. 手动恢复
PGPASSWORD=postgres psql -h localhost -U postgres -d kernel_quality_db \
  -f backend/prisma/backups/full_backup_YYYYMMDD_HHMMSS.sql
```

## 最佳实践

### 1. 开发环境

```bash
# 日常更新
./scripts/reset-db.sh

# 需要干净环境时
./scripts/reset-db.sh --seed
```

### 2. 测试环境

```bash
# 部署前备份
./scripts/reset-db.sh --backup-only

# 部署更新
./scripts/reset-db.sh --env staging
```

### 3. 生产环境

```bash
# 部署前备份
./scripts/reset-db.sh --backup-only

# 部署更新 (需要确认)
./scripts/reset-db.sh --env production

# 验证部署
npx prisma migrate status
```

### 4. 定期维护

```bash
# 定期清理旧备份 (cron job)
0 2 * * * cd /path/to/project && ./scripts/reset-db.sh --clean-backup
```

### 5. 紧急恢复

```bash
# 1. 查找最近的备份
ls -lt backend/prisma/backups/full_backup_*.sql | head -1

# 2. 快速恢复
./scripts/reset-db.sh --restore <latest_backup>
```

## 安全建议

### ✅ 推荐做法

1. **生产环境**: 始终使用默认模式
2. **部署前**: 先执行备份
3. **测试先行**: 重要变更前先在测试环境验证
4. **定期备份**: 虽然脚本自动备份,但建议定期归档
5. **验证数据**: 执行后验证数据完整性
6. **监控日志**: 关注迁移执行日志

### ❌ 避免做法

1. **生产环境**: 不要使用 `--seed` 参数
2. **跳过备份**: 不要手动执行 Prisma 命令跳过备份
3. **直接操作**: 不要直接操作数据库,使用脚本管理
4. **忽略错误**: 不要忽略迁移失败错误
5. **删除备份**: 不要手动删除备份文件,使用清理命令

## 技术细节

### 依赖工具

- `pg_dump`: PostgreSQL 备份工具
- `psql`: PostgreSQL 客户端
- `prisma`: Prisma CLI (v5.22.0+)

### 环境变量

脚本会自动从 `.env` 文件读取 `DATABASE_URL` 并解析:
- `DB_HOST`: 数据库主机
- `DB_PORT`: 数据库端口
- `DB_USER`: 数据库用户
- `DB_PASS`: 数据库密码
- `DB_NAME`: 数据库名称

### 脚本编码

脚本使用 UTF-8 编码,符合项目编码规范。

### 配置参数

可在脚本顶部修改以下配置:

```bash
DEFAULT_ENV="development"        # 默认环境
BACKUP_RETENTION_DAYS=7          # 备份保留天数
BACKUP_DIR="./prisma/backups"    # 备份目录
```

## 示例输出

### 默认模式输出

```
========================================
数据库管理脚本
========================================

环境: 开发环境
模式: 更新模式

开始执行数据库管理操作...

步骤1: 备份整个数据库...
✓ 数据库已完整备份
  文件: ./prisma/backups/full_backup_20260412_143025.sql
  大小: 2.5M

步骤2: 备份 AIAgentTask 表数据...
✓ AIAgentTask 表数据已备份
  文件: ./prisma/backups/ai_agent_task_backup_20260412_143025.sql

步骤3: 更新数据库结构 (Prisma migrate deploy)...
说明: 仅应用待处理的迁移,保留所有数据
  检查迁移状态...
  应用迁移...
✓ 数据库结构已更新

步骤4: 生成 Prisma Client...
✓ Prisma Client 已生成

========================================
✓ 数据库管理操作完成
========================================
```

### 生产环境输出

```
========================================
数据库管理脚本
========================================

环境: 生产环境
模式: 更新模式

⚠️  生产环境操作警告!

确认要在生产环境执行操作吗? [y/N]: y

开始执行数据库管理操作...
...
```

## 相关文档

- [快速参考指南](./QUICK_REFERENCE.md) - 常用命令和故障排查
- [Prisma CLI 文档](https://www.prisma.io/docs/reference/api-reference/command-reference)
- [Prisma Migrate 最佳实践](https://www.prisma.io/docs/guides/database/production-troubleshooting)

## 更新日志

### v2.0.0 (当前版本)
- ✅ 整合 update-db.sh 和 reset-db.sh
- ✅ 增加多环境支持 (development/staging/production)
- ✅ 基于 Prisma CLI 最佳实践优化
- ✅ 增强安全检查和二次确认
- ✅ 改进用户体验 (彩色输出、帮助文档)
- ✅ 增加备份管理功能 (仅备份、恢复、清理)
- ✅ 完善错误处理和故障排查

### v1.0.0 (旧版本)
- 基础的数据库重置和更新功能
- 简单的备份机制
