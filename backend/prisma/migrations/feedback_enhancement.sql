-- 1. 将title字段数据迁移到content字段(如果content为空)（幂等）
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'feedback' AND column_name = 'title') THEN
        UPDATE feedback SET content = title WHERE content IS NULL OR content = '';
    END IF;
END $$;

-- 2. 删除title字段（幂等）
ALTER TABLE feedback DROP COLUMN IF EXISTS title;

-- 3. 添加新字段（幂等）
ALTER TABLE feedback ADD COLUMN IF NOT EXISTS merged_to_id BIGINT;
ALTER TABLE feedback ADD COLUMN IF NOT EXISTS merged_at TIMESTAMP;
ALTER TABLE feedback ADD COLUMN IF NOT EXISTS merged_by VARCHAR(255);
ALTER TABLE feedback ADD COLUMN IF NOT EXISTS merge_note TEXT;
ALTER TABLE feedback ADD COLUMN IF NOT EXISTS closed_at TIMESTAMP;
ALTER TABLE feedback ADD COLUMN IF NOT EXISTS closed_by VARCHAR(255);
ALTER TABLE feedback ADD COLUMN IF NOT EXISTS close_mr_link VARCHAR(500);
ALTER TABLE feedback ADD COLUMN IF NOT EXISTS close_description TEXT;
ALTER TABLE feedback ADD COLUMN IF NOT EXISTS rejected_at TIMESTAMP;
ALTER TABLE feedback ADD COLUMN IF NOT EXISTS rejected_by VARCHAR(255);
ALTER TABLE feedback ADD COLUMN IF NOT EXISTS reject_reason TEXT;
ALTER TABLE feedback ADD COLUMN IF NOT EXISTS claimed_at TIMESTAMP;
ALTER TABLE feedback ADD COLUMN IF NOT EXISTS claimed_by VARCHAR(255);

-- 4. 添加外键约束（幂等）
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'feedback_merged_to_id_fkey') THEN
        ALTER TABLE feedback ADD CONSTRAINT feedback_merged_to_id_fkey FOREIGN KEY (merged_to_id) REFERENCES feedback(id) ON DELETE SET NULL;
    END IF;
END $$;
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'feedback_merged_by_fkey') THEN
        ALTER TABLE feedback ADD CONSTRAINT feedback_merged_by_fkey FOREIGN KEY (merged_by) REFERENCES "User"(email) ON DELETE SET NULL;
    END IF;
END $$;
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'feedback_closed_by_fkey') THEN
        ALTER TABLE feedback ADD CONSTRAINT feedback_closed_by_fkey FOREIGN KEY (closed_by) REFERENCES "User"(email) ON DELETE SET NULL;
    END IF;
END $$;
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'feedback_rejected_by_fkey') THEN
        ALTER TABLE feedback ADD CONSTRAINT feedback_rejected_by_fkey FOREIGN KEY (rejected_by) REFERENCES "User"(email) ON DELETE SET NULL;
    END IF;
END $$;
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'feedback_claimed_by_fkey') THEN
        ALTER TABLE feedback ADD CONSTRAINT feedback_claimed_by_fkey FOREIGN KEY (claimed_by) REFERENCES "User"(email) ON DELETE SET NULL;
    END IF;
END $$;

-- 5. 添加索引（幂等）
CREATE INDEX IF NOT EXISTS feedback_merged_to_id_idx ON feedback(merged_to_id);

-- 6. 扩展枚举类型（幂等）
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'feedback_status') AND enumlabel = 'MERGED') THEN
        ALTER TYPE feedback_status ADD VALUE 'MERGED' AFTER 'REJECTED';
    END IF;
END $$;
DO $$ BEGIN
    CREATE TYPE feedback_operation_type AS ENUM ('CREATE', 'UPDATE', 'CLAIM', 'MERGE', 'REJECT', 'CLOSE', 'REOPEN');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 7. 创建新表（幂等）
CREATE TABLE IF NOT EXISTS feedback_module_config (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    sort_order INTEGER DEFAULT 0,
    is_enabled BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT feedback_module_config_name_unique UNIQUE (name)
);

CREATE TABLE IF NOT EXISTS feedback_module_owner (
    id BIGSERIAL PRIMARY KEY,
    module_id BIGINT NOT NULL,
    user_email VARCHAR(255) NOT NULL,
    is_primary BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT feedback_module_owner_module_id_user_email_unique UNIQUE (module_id, user_email),
    CONSTRAINT feedback_module_owner_module_id_fkey FOREIGN KEY (module_id) REFERENCES feedback_module_config(id) ON DELETE CASCADE,
    CONSTRAINT feedback_module_owner_user_email_fkey FOREIGN KEY (user_email) REFERENCES "User"(email) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS feedback_operation_log (
    id BIGSERIAL PRIMARY KEY,
    feedback_id BIGINT NOT NULL,
    operation_type feedback_operation_type NOT NULL,
    operator VARCHAR(255) NOT NULL,
    operation_note TEXT,
    old_value TEXT,
    new_value TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT feedback_operation_log_feedback_id_fkey FOREIGN KEY (feedback_id) REFERENCES feedback(id) ON DELETE CASCADE,
    CONSTRAINT feedback_operation_log_operator_fkey FOREIGN KEY (operator) REFERENCES "User"(email) ON DELETE CASCADE
);

-- 8. 添加索引（幂等）
CREATE INDEX IF NOT EXISTS feedback_module_config_is_enabled_idx ON feedback_module_config(is_enabled);
CREATE INDEX IF NOT EXISTS feedback_module_config_sort_order_idx ON feedback_module_config(sort_order);
CREATE INDEX IF NOT EXISTS feedback_module_owner_module_id_idx ON feedback_module_owner(module_id);
CREATE INDEX IF NOT EXISTS feedback_module_owner_user_email_idx ON feedback_module_owner(user_email);
CREATE INDEX IF NOT EXISTS feedback_operation_log_feedback_id_idx ON feedback_operation_log(feedback_id);
CREATE INDEX IF NOT EXISTS feedback_operation_log_operation_type_idx ON feedback_operation_log(operation_type);
CREATE INDEX IF NOT EXISTS feedback_operation_log_created_at_idx ON feedback_operation_log(created_at);
