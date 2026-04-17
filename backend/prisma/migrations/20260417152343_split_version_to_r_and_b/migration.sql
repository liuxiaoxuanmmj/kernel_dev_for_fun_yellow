-- 将version字段拆分为r_version和b_version
-- 1. 添加新字段（使用 IF NOT EXISTS 避免重复添加）
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'issues' AND column_name = 'r_version') THEN
        ALTER TABLE "issues" ADD COLUMN "r_version" TEXT NOT NULL DEFAULT '';
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'issues' AND column_name = 'b_version') THEN
        ALTER TABLE "issues" ADD COLUMN "b_version" TEXT NOT NULL DEFAULT '';
    END IF;
END $$;

-- 2. 将现有version数据迁移到r_version（仅在version字段存在时执行）
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'issues' AND column_name = 'version') THEN
        UPDATE "issues" SET "r_version" = "version" WHERE "version" IS NOT NULL;
    END IF;
END $$;

-- 3. 删除旧的version字段和索引（使用 IF EXISTS 避免错误）
DROP INDEX IF EXISTS "issues_version_idx";
DROP INDEX IF EXISTS "issues_version_planned_resolution_time_idx";

DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'issues' AND column_name = 'version') THEN
        ALTER TABLE "issues" DROP COLUMN "version";
    END IF;
END $$;

-- 4. 创建新索引（使用 IF NOT EXISTS 避免重复创建）
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issues_r_version_idx') THEN
        CREATE INDEX "issues_r_version_idx" ON "issues"("r_version");
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issues_b_version_idx') THEN
        CREATE INDEX "issues_b_version_idx" ON "issues"("b_version");
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issues_r_version_planned_resolution_time_idx') THEN
        CREATE INDEX "issues_r_version_planned_resolution_time_idx" ON "issues"("r_version", "planned_resolution_time");
    END IF;
END $$;
