-- CreateEnum for IssueDomainType
DO $$ BEGIN
    CREATE TYPE "IssueDomainType" AS ENUM ('STORAGE', 'PERFORMANCE', 'STABILITY', 'FUNCTION', 'COMPATIBILITY', 'RELIABILITY', 'SECURITY', 'OTHER');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- CreateEnum (with IF NOT EXISTS logic)
DO $$ BEGIN
    CREATE TYPE "IssueCriticalType" AS ENUM ('PERFORMANCE_POWER', 'TWO_D', 'STABILITY');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- CreateEnum for IssueSeverityType (包含所有枚举值：HINT, GENERAL, SEVERE, FATAL)
DO $$ BEGIN
    CREATE TYPE "IssueSeverityType" AS ENUM ('HINT', 'GENERAL', 'SEVERE', 'FATAL');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- CreateEnum for IssueSourceType
DO $$ BEGIN
    CREATE TYPE "IssueSourceType" AS ENUM ('SELF_RAISED', 'DOWNSTREAM');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- CreateTable: Version
CREATE TABLE IF NOT EXISTS "Version" (
    "id" SERIAL NOT NULL,
    "r_version" TEXT NOT NULL,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "remark" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Version_pkey" PRIMARY KEY ("id")
);

-- CreateUniqueIndex for Version
CREATE UNIQUE INDEX IF NOT EXISTS "Version_r_version_key" ON "Version"("r_version");

-- CreateIndex for Version
CREATE INDEX IF NOT EXISTS "Version_is_active_idx" ON "Version"("is_active");

-- CreateTable (with IF NOT EXISTS logic)
-- 直接使用 r_version 和 b_version 字段，不使用 version
CREATE TABLE IF NOT EXISTS "issues" (
    "id" BIGSERIAL NOT NULL,
    "issueNumber" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "source" "IssueSourceType" NOT NULL DEFAULT 'DOWNSTREAM',
    "domain" "IssueDomainType" NOT NULL,
    "severity" "IssueSeverityType" NOT NULL,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "status" TEXT NOT NULL,
    "r_version" TEXT NOT NULL DEFAULT '',
    "b_version" TEXT NOT NULL DEFAULT '',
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

-- CreateTable
CREATE TABLE IF NOT EXISTS "issue_progress" (
    "id" BIGSERIAL NOT NULL,
    "issue_id" BIGINT NOT NULL,
    "content" TEXT NOT NULL,
    "updated_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "issue_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE IF NOT EXISTS "issue_sync_log" (
    "id" BIGSERIAL NOT NULL,
    "sync_time" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "total_count" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "error_msg" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "issue_sync_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable (多对多关系表：Issue和ProblemTag)
CREATE TABLE IF NOT EXISTS "_IssueToProblemTag" (
    "A" BIGINT NOT NULL,
    "B" BIGINT NOT NULL
);

-- CreateIndex (with IF NOT EXISTS logic)
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issues_issueNumber_key') THEN
        CREATE UNIQUE INDEX "issues_issueNumber_key" ON "issues"("issueNumber");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issues_issueNumber_idx') THEN
        CREATE INDEX "issues_issueNumber_idx" ON "issues"("issueNumber");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issues_domain_idx') THEN
        CREATE INDEX "issues_domain_idx" ON "issues"("domain");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issues_severity_idx') THEN
        CREATE INDEX "issues_severity_idx" ON "issues"("severity");
    END IF;
END $$;

-- CreateIndex (使用 r_version 和 b_version 索引)
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issues_r_version_idx') THEN
        CREATE INDEX "issues_r_version_idx" ON "issues"("r_version");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issues_b_version_idx') THEN
        CREATE INDEX "issues_b_version_idx" ON "issues"("b_version");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issues_assignee_id_idx') THEN
        CREATE INDEX "issues_assignee_id_idx" ON "issues"("assignee_id");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issues_pl_id_idx') THEN
        CREATE INDEX "issues_pl_id_idx" ON "issues"("pl_id");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issues_xm_id_idx') THEN
        CREATE INDEX "issues_xm_id_idx" ON "issues"("xm_id");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issues_planned_resolution_time_idx') THEN
        CREATE INDEX "issues_planned_resolution_time_idx" ON "issues"("planned_resolution_time");
    END IF;
END $$;

-- CreateIndex (使用 r_version 和 planned_resolution_time 复合索引)
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issues_r_version_planned_resolution_time_idx') THEN
        CREATE INDEX "issues_r_version_planned_resolution_time_idx" ON "issues"("r_version", "planned_resolution_time");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issues_critical_type_idx') THEN
        CREATE INDEX "issues_critical_type_idx" ON "issues"("critical_type");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issue_progress_issue_id_idx') THEN
        CREATE INDEX "issue_progress_issue_id_idx" ON "issue_progress"("issue_id");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issue_progress_created_at_idx') THEN
        CREATE INDEX "issue_progress_created_at_idx" ON "issue_progress"("created_at");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issue_progress_updated_by_idx') THEN
        CREATE INDEX "issue_progress_updated_by_idx" ON "issue_progress"("updated_by");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issue_sync_log_sync_time_idx') THEN
        CREATE INDEX "issue_sync_log_sync_time_idx" ON "issue_sync_log"("sync_time");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'issue_sync_log_status_idx') THEN
        CREATE INDEX "issue_sync_log_status_idx" ON "issue_sync_log"("status");
    END IF;
END $$;

-- CreateIndex (多对多关系表索引)
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = '_IssueToProblemTag_AB_unique') THEN
        CREATE UNIQUE INDEX "_IssueToProblemTag_AB_unique" ON "_IssueToProblemTag"("A", "B");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = '_IssueToProblemTag_B_index') THEN
        CREATE INDEX "_IssueToProblemTag_B_index" ON "_IssueToProblemTag"("B");
    END IF;
END $$;

-- AddForeignKey (with IF NOT EXISTS logic)
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'issues_assignee_id_fkey') THEN
        ALTER TABLE "issues" ADD CONSTRAINT "issues_assignee_id_fkey" FOREIGN KEY ("assignee_id") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'issues_pl_id_fkey') THEN
        ALTER TABLE "issues" ADD CONSTRAINT "issues_pl_id_fkey" FOREIGN KEY ("pl_id") REFERENCES "User"("email") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'issues_xm_id_fkey') THEN
        ALTER TABLE "issues" ADD CONSTRAINT "issues_xm_id_fkey" FOREIGN KEY ("xm_id") REFERENCES "User"("email") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'issue_progress_issue_id_fkey') THEN
        ALTER TABLE "issue_progress" ADD CONSTRAINT "issue_progress_issue_id_fkey" FOREIGN KEY ("issue_id") REFERENCES "issues"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'issue_progress_updated_by_fkey') THEN
        ALTER TABLE "issue_progress" ADD CONSTRAINT "issue_progress_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey (多对多关系表外键)
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '_IssueToProblemTag_A_fkey') THEN
        ALTER TABLE "_IssueToProblemTag" ADD CONSTRAINT "_IssueToProblemTag_A_fkey" FOREIGN KEY ("A") REFERENCES "issues"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '_IssueToProblemTag_B_fkey') THEN
        ALTER TABLE "_IssueToProblemTag" ADD CONSTRAINT "_IssueToProblemTag_B_fkey" FOREIGN KEY ("B") REFERENCES "ProblemTag"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
