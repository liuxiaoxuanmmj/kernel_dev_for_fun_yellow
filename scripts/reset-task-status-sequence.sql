-- 重置 TaskStatus 表的 id 序列
-- 执行方式: psql -d <database_name> -f scripts/reset-task-status-sequence.sql
-- 或者在数据库客户端中直接执行

-- 步骤1: 查看 TaskStatus 表的当前最大 id
SELECT MAX(id) FROM "TaskStatus";

-- 步骤2: 查看所有序列
\ds

-- 步骤3: 重置序列（推荐方式 - 自动获取序列名称）
SELECT setval(pg_get_serial_sequence('"TaskStatus"', 'id'), 
              (SELECT COALESCE(MAX(id), 0) + 1 FROM "TaskStatus"), false);

-- 步骤4: 如果上面报错，尝试手动指定序列名称
-- 先查看序列名称
SELECT relname FROM pg_class WHERE relkind = 'S' AND relname LIKE '%task%';

-- 然后根据查到的序列名称执行（替换为实际的序列名称）
-- SELECT setval('实际的序列名称', (SELECT COALESCE(MAX(id), 0) + 1 FROM "TaskStatus"), false);

-- 步骤5: 验证 - 查看序列当前值
SELECT last_value FROM pg_sequences WHERE sequencename LIKE '%task%';
