-- ============================================================================
-- Issue表重建迁移
-- 目的：在不影响User表的情况下，重建Issue相关表结构
-- 策略：
-- 1. 先删除所有Issue相关的外键约束（避免删除表时影响User表）
-- 2. 删除Issue相关表
-- 3. 重新创建Issue相关表（使用最新结构）
-- 4. 重新创建外键约束（指向User表）
-- ============================================================================

-- Step 1: 删除外键约束（避免CASCADE影响User表）
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'issues_assignee_id_fkey') THEN
        ALTER TABLE "issues" DROP CONSTRAINT "issues_assignee_id_fkey";
    END IF;
END $$;

DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'issues_pl_id_fkey') THEN
        ALTER TABLE "issues" DROP CONSTRAINT "issues_pl_id_fkey";
    END IF;
END $$;

DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'issues_xm_id_fkey') THEN
        ALTER TABLE "issues" DROP CONSTRAINT "issues_xm_id_fkey";
    END IF;
END $$;

DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'issue_progress_issue_id_fkey') THEN
        ALTER TABLE "issue_progress" DROP CONSTRAINT "issue_progress_issue_id_fkey";
    END IF;
END $$;

DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'issue_progress_updated_by_fkey') THEN
        ALTER TABLE "issue_progress" DROP CONSTRAINT "issue_progress_updated_by_fkey";
    END IF;
END $$;

DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '_IssueProblemTags_A_fkey') THEN
        ALTER TABLE "_IssueProblemTags" DROP CONSTRAINT "_IssueProblemTags_A_fkey";
    END IF;
END $$;

DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '_IssueProblemTags_B_fkey') THEN
        ALTER TABLE "_IssueProblemTags" DROP CONSTRAINT "_IssueProblemTags_B_fkey";
    END IF;
END $$;

-- Step 2: 删除Issue相关表（不使用CASCADE，避免影响User表）
-- 注意：需要先删除旧的关系表（如果存在）
DROP TABLE IF EXISTS "_IssueToProblemTag";
DROP TABLE IF EXISTS "_IssueProblemTags";
DROP TABLE IF EXISTS "issue_progress";
DROP TABLE IF EXISTS "issue_sync_log";
DROP TABLE IF EXISTS "issues";

-- Step 3: 重新创建Issue相关表（使用最新结构）

-- CreateEnum for IssueSourceType
DO $$ BEGIN
    CREATE TYPE "IssueSourceType" AS ENUM ('SELF_RAISED', 'DOWNSTREAM');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- CreateTable: issues
CREATE TABLE "issues" (
    "id" BIGSERIAL NOT NULL,
    "issueNumber" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "source" "IssueSourceType" NOT NULL DEFAULT 'DOWNSTREAM',
    "domain" "IssueDomainType" NOT NULL,
    "severity" "IssueSeverityType" NOT NULL,
    "tags" TEXT[],
    "status" TEXT NOT NULL,
    "r_version" TEXT NOT NULL,
    "b_version" TEXT NOT NULL,
    "assignee_id" TEXT NOT NULL,
    "pl_id" TEXT,
    "xm_id" TEXT,
    "planned_resolution_time" TIMESTAMP(3),
    "critical_type" "IssueCriticalType",
    "impact_scope" TEXT NOT NULL,
    "root_cause" TEXT NOT NULL,
    "progress" TEXT DEFAULT '',
    "four_elements" TEXT DEFAULT '',
    "parent_no" TEXT DEFAULT '',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "issues_pkey" PRIMARY KEY ("id")
);

-- CreateTable: issue_progress
CREATE TABLE "issue_progress" (
    "id" BIGSERIAL NOT NULL,
    "issue_id" BIGINT NOT NULL,
    "content" TEXT NOT NULL,
    "updated_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "issue_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable: issue_sync_log
CREATE TABLE "issue_sync_log" (
    "id" BIGSERIAL NOT NULL,
    "sync_time" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "total_count" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "error_msg" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "issue_sync_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable: _IssueProblemTags (多对多关系表)
CREATE TABLE "_IssueProblemTags" (
    "A" BIGINT NOT NULL,
    "B" BIGINT NOT NULL
);

-- Step 4: 创建索引

-- Unique index on issueNumber
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issues_issueNumber_key') THEN
        CREATE UNIQUE INDEX "issues_issueNumber_key" ON "issues"("issueNumber");
    END IF;
END $$;

-- Other indexes
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issues_issueNumber_idx') THEN
        CREATE INDEX "issues_issueNumber_idx" ON "issues"("issueNumber");
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issues_domain_idx') THEN
        CREATE INDEX "issues_domain_idx" ON "issues"("domain");
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issues_severity_idx') THEN
        CREATE INDEX "issues_severity_idx" ON "issues"("severity");
    END IF;
END $$;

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
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issues_assignee_id_idx') THEN
        CREATE INDEX "issues_assignee_id_idx" ON "issues"("assignee_id");
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issues_pl_id_idx') THEN
        CREATE INDEX "issues_pl_id_idx" ON "issues"("pl_id");
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issues_xm_id_idx') THEN
        CREATE INDEX "issues_xm_id_idx" ON "issues"("xm_id");
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issues_planned_resolution_time_idx') THEN
        CREATE INDEX "issues_planned_resolution_time_idx" ON "issues"("planned_resolution_time");
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issues_r_version_planned_resolution_time_idx') THEN
        CREATE INDEX "issues_r_version_planned_resolution_time_idx" ON "issues"("r_version", "planned_resolution_time");
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issues_critical_type_idx') THEN
        CREATE INDEX "issues_critical_type_idx" ON "issues"("critical_type");
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issue_progress_issue_id_idx') THEN
        CREATE INDEX "issue_progress_issue_id_idx" ON "issue_progress"("issue_id");
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issue_progress_created_at_idx') THEN
        CREATE INDEX "issue_progress_created_at_idx" ON "issue_progress"("created_at");
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issue_progress_updated_by_idx') THEN
        CREATE INDEX "issue_progress_updated_by_idx" ON "issue_progress"("updated_by");
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issue_sync_log_sync_time_idx') THEN
        CREATE INDEX "issue_sync_log_sync_time_idx" ON "issue_sync_log"("sync_time");
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issue_sync_log_status_idx') THEN
        CREATE INDEX "issue_sync_log_status_idx" ON "issue_sync_log"("status");
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = '_IssueProblemTags_AB_unique') THEN
        CREATE UNIQUE INDEX "_IssueProblemTags_AB_unique" ON "_IssueProblemTags"("A", "B");
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = '_IssueProblemTags_B_index') THEN
        CREATE INDEX "_IssueProblemTags_B_index" ON "_IssueProblemTags"("B");
    END IF;
END $$;

-- Step 5: 重新创建外键约束（指向User表）

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'issues_assignee_id_fkey') THEN
        ALTER TABLE "issues" ADD CONSTRAINT "issues_assignee_id_fkey" FOREIGN KEY ("assignee_id") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'issues_pl_id_fkey') THEN
        ALTER TABLE "issues" ADD CONSTRAINT "issues_pl_id_fkey" FOREIGN KEY ("pl_id") REFERENCES "User"("email") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'issues_xm_id_fkey') THEN
        ALTER TABLE "issues" ADD CONSTRAINT "issues_xm_id_fkey" FOREIGN KEY ("xm_id") REFERENCES "User"("email") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'issue_progress_issue_id_fkey') THEN
        ALTER TABLE "issue_progress" ADD CONSTRAINT "issue_progress_issue_id_fkey" FOREIGN KEY ("issue_id") REFERENCES "issues"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'issue_progress_updated_by_fkey') THEN
        ALTER TABLE "issue_progress" ADD CONSTRAINT "issue_progress_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '_IssueProblemTags_A_fkey') THEN
        ALTER TABLE "_IssueProblemTags" ADD CONSTRAINT "_IssueProblemTags_A_fkey" FOREIGN KEY ("A") REFERENCES "issues"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '_IssueProblemTags_B_fkey') THEN
        ALTER TABLE "_IssueProblemTags" ADD CONSTRAINT "_IssueProblemTags_B_fkey" FOREIGN KEY ("B") REFERENCES "ProblemTag"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
