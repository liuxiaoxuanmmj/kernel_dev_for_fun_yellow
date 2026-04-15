-- CreateEnum
CREATE TYPE "IssueCriticalType" AS ENUM ('PERFORMANCE_POWER', 'TWO_D', 'STABILITY');

-- CreateTable
CREATE TABLE "issues" (
    "id" BIGSERIAL NOT NULL,
    "issueNumber" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "domain" TEXT NOT NULL,
    "severity" TEXT NOT NULL,
    "tags" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "status" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "assignee_id" TEXT NOT NULL,
    "pl_id" TEXT NOT NULL,
    "xm_id" TEXT NOT NULL,
    "planned_resolution_time" TIMESTAMP(3) NOT NULL,
    "critical_type" "IssueCriticalType",
    "impact_scope" TEXT NOT NULL,
    "root_cause" TEXT NOT NULL,
    "progress" TEXT DEFAULT '',
    "parent_no" TEXT DEFAULT '',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "issues_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "issue_progress" (
    "id" BIGSERIAL NOT NULL,
    "issue_id" BIGINT NOT NULL,
    "content" TEXT NOT NULL,
    "updated_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "issue_progress_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "issue_sync_log" (
    "id" BIGSERIAL NOT NULL,
    "sync_time" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "total_count" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "error_msg" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "issue_sync_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable (多对多关系表：Issue和ProblemTag)
CREATE TABLE "_IssueToProblemTag" (
    "A" BIGINT NOT NULL,
    "B" BIGINT NOT NULL
);

-- CreateIndex
CREATE UNIQUE INDEX "issues_issueNumber_key" ON "issues"("issueNumber");

-- CreateIndex
CREATE INDEX "issues_issueNumber_idx" ON "issues"("issueNumber");

-- CreateIndex
CREATE INDEX "issues_domain_idx" ON "issues"("domain");

-- CreateIndex
CREATE INDEX "issues_severity_idx" ON "issues"("severity");

-- CreateIndex
CREATE INDEX "issues_version_idx" ON "issues"("version");

-- CreateIndex
CREATE INDEX "issues_assignee_id_idx" ON "issues"("assignee_id");

-- CreateIndex
CREATE INDEX "issues_pl_id_idx" ON "issues"("pl_id");

-- CreateIndex
CREATE INDEX "issues_xm_id_idx" ON "issues"("xm_id");

-- CreateIndex
CREATE INDEX "issues_planned_resolution_time_idx" ON "issues"("planned_resolution_time");

-- CreateIndex
CREATE INDEX "issues_version_planned_resolution_time_idx" ON "issues"("version", "planned_resolution_time");

-- CreateIndex
CREATE INDEX "issues_critical_type_idx" ON "issues"("critical_type");

-- CreateIndex
CREATE INDEX "issue_progress_issue_id_idx" ON "issue_progress"("issue_id");

-- CreateIndex
CREATE INDEX "issue_progress_created_at_idx" ON "issue_progress"("created_at");

-- CreateIndex
CREATE INDEX "issue_progress_updated_by_idx" ON "issue_progress"("updated_by");

-- CreateIndex
CREATE INDEX "issue_sync_log_sync_time_idx" ON "issue_sync_log"("sync_time");

-- CreateIndex
CREATE INDEX "issue_sync_log_status_idx" ON "issue_sync_log"("status");

-- CreateIndex (多对多关系表索引)
CREATE UNIQUE INDEX "_IssueToProblemTag_AB_unique" ON "_IssueToProblemTag"("A", "B");

-- CreateIndex
CREATE INDEX "_IssueToProblemTag_B_index" ON "_IssueToProblemTag"("B");

-- AddForeignKey
ALTER TABLE "issues" ADD CONSTRAINT "issues_assignee_id_fkey" FOREIGN KEY ("assignee_id") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issues" ADD CONSTRAINT "issues_pl_id_fkey" FOREIGN KEY ("pl_id") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issues" ADD CONSTRAINT "issues_xm_id_fkey" FOREIGN KEY ("xm_id") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issue_progress" ADD CONSTRAINT "issue_progress_issue_id_fkey" FOREIGN KEY ("issue_id") REFERENCES "issues"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "issue_progress" ADD CONSTRAINT "issue_progress_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey (多对多关系表外键)
ALTER TABLE "_IssueToProblemTag" ADD CONSTRAINT "_IssueToProblemTag_A_fkey" FOREIGN KEY ("A") REFERENCES "issues"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_IssueToProblemTag" ADD CONSTRAINT "_IssueToProblemTag_B_fkey" FOREIGN KEY ("B") REFERENCES "ProblemTag"("id") ON DELETE CASCADE ON UPDATE CASCADE;
