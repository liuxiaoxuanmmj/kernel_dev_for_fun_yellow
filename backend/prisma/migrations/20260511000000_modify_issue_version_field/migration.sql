-- ============================================================================
-- Issue表版本字段修改迁移
-- 目的：将r_version字段改为version_id外键，建立与Version表的关联
-- ============================================================================

-- Step 1: 添加version_id字段
ALTER TABLE "issues" ADD COLUMN IF NOT EXISTS "version_id" INTEGER;

-- Step 2: 数据迁移 - 根据r_version值匹配Version表ID
-- 注意：只在r_version字段存在且version_id为空时执行迁移
-- Version表可能使用version或r_version字段
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'issues' AND column_name = 'r_version') THEN
        -- 检查Version表使用哪个字段名
        IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'Version' AND column_name = 'version') THEN
            UPDATE "issues" i
            SET "version_id" = v.id
            FROM "Version" v
            WHERE i.r_version = v.version AND i.version_id IS NULL;
        ELSIF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'Version' AND column_name = 'r_version') THEN
            UPDATE "issues" i
            SET "version_id" = v.id
            FROM "Version" v
            WHERE i.r_version = v.r_version AND i.version_id IS NULL;
        END IF;
    END IF;
END $$;

-- Step 3: 删除旧索引
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issues_r_version_idx') THEN
        DROP INDEX "issues_r_version_idx";
    END IF;
END $$;

DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issues_r_version_planned_resolution_time_idx') THEN
        DROP INDEX "issues_r_version_planned_resolution_time_idx";
    END IF;
END $$;

-- Step 4: 创建新索引
CREATE INDEX IF NOT EXISTS "issues_version_id_idx" ON "issues"("version_id");
CREATE INDEX IF NOT EXISTS "issues_version_id_planned_resolution_time_idx" ON "issues"("version_id", "planned_resolution_time");

-- Step 5: 添加外键约束
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'issues_version_id_fkey') THEN
        ALTER TABLE "issues" ADD CONSTRAINT "issues_version_id_fkey" 
            FOREIGN KEY ("version_id") REFERENCES "Version"("id") 
            ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- Step 6: 删除r_version字段
ALTER TABLE "issues" DROP COLUMN IF EXISTS "r_version";

-- 添加字段备注
COMMENT ON COLUMN "issues"."version_id" IS '关联的版本ID，外键指向Version表';
