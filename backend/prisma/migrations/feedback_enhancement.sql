-- 1. 将title字段数据迁移到content字段(如果content为空)
UPDATE feedback SET content = title WHERE content IS NULL OR content = '';

-- 2. 删除title字段
ALTER TABLE feedback DROP COLUMN title;

-- 3. 添加新字段
ALTER TABLE feedback ADD COLUMN merged_to_id BIGINT;
ALTER TABLE feedback ADD COLUMN merged_at TIMESTAMP;
ALTER TABLE feedback ADD COLUMN merged_by VARCHAR(255);
ALTER TABLE feedback ADD COLUMN merge_note TEXT;
ALTER TABLE feedback ADD COLUMN closed_at TIMESTAMP;
ALTER TABLE feedback ADD COLUMN closed_by VARCHAR(255);
ALTER TABLE feedback ADD COLUMN close_mr_link VARCHAR(500);
ALTER TABLE feedback ADD COLUMN close_description TEXT;
ALTER TABLE feedback ADD COLUMN rejected_at TIMESTAMP;
ALTER TABLE feedback ADD COLUMN rejected_by VARCHAR(255);
ALTER TABLE feedback ADD COLUMN reject_reason TEXT;
ALTER TABLE feedback ADD COLUMN claimed_at TIMESTAMP;
ALTER TABLE feedback ADD COLUMN claimed_by VARCHAR(255);

-- 4. 添加外键约束
ALTER TABLE feedback ADD CONSTRAINT feedback_merged_to_id_fkey FOREIGN KEY (merged_to_id) REFERENCES feedback(id) ON DELETE SET NULL;
ALTER TABLE feedback ADD CONSTRAINT feedback_merged_by_fkey FOREIGN KEY (merged_by) REFERENCES "User"(email) ON DELETE SET NULL;
ALTER TABLE feedback ADD CONSTRAINT feedback_closed_by_fkey FOREIGN KEY (closed_by) REFERENCES "User"(email) ON DELETE SET NULL;
ALTER TABLE feedback ADD CONSTRAINT feedback_rejected_by_fkey FOREIGN KEY (rejected_by) REFERENCES "User"(email) ON DELETE SET NULL;
ALTER TABLE feedback ADD CONSTRAINT feedback_claimed_by_fkey FOREIGN KEY (claimed_by) REFERENCES "User"(email) ON DELETE SET NULL;

-- 5. 添加索引
CREATE INDEX feedback_merged_to_id_idx ON feedback(merged_to_id);

-- 6. 扩展枚举类型
ALTER TYPE feedback_status ADD VALUE 'MERGED' AFTER 'REJECTED';
CREATE TYPE feedback_operation_type AS ENUM ('CREATE', 'UPDATE', 'CLAIM', 'MERGE', 'REJECT', 'CLOSE', 'REOPEN');

-- 7. 创建新表
CREATE TABLE feedback_module_config (
    id BIGSERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    description TEXT,
    sort_order INTEGER DEFAULT 0,
    is_enabled BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT feedback_module_config_name_unique UNIQUE (name)
);

CREATE TABLE feedback_module_owner (
    id BIGSERIAL PRIMARY KEY,
    module_id BIGINT NOT NULL,
    user_email VARCHAR(255) NOT NULL,
    is_primary BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT feedback_module_owner_module_id_user_email_unique UNIQUE (module_id, user_email),
    CONSTRAINT feedback_module_owner_module_id_fkey FOREIGN KEY (module_id) REFERENCES feedback_module_config(id) ON DELETE CASCADE,
    CONSTRAINT feedback_module_owner_user_email_fkey FOREIGN KEY (user_email) REFERENCES "User"(email) ON DELETE CASCADE
);

CREATE TABLE feedback_operation_log (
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

-- 8. 添加索引
CREATE INDEX feedback_module_config_is_enabled_idx ON feedback_module_config(is_enabled);
CREATE INDEX feedback_module_config_sort_order_idx ON feedback_module_config(sort_order);
CREATE INDEX feedback_module_owner_module_id_idx ON feedback_module_owner(module_id);
CREATE INDEX feedback_module_owner_user_email_idx ON feedback_module_owner(user_email);
CREATE INDEX feedback_operation_log_feedback_id_idx ON feedback_operation_log(feedback_id);
CREATE INDEX feedback_operation_log_operation_type_idx ON feedback_operation_log(operation_type);
CREATE INDEX feedback_operation_log_created_at_idx ON feedback_operation_log(created_at);
