-- CreateEnum
CREATE TYPE "ExportStatus" AS ENUM ('ALL_ALLOWED', 'PARTIAL_ALLOWED', 'ALL_REJECTED');

-- CreateTable
CREATE TABLE "export_version" (
    "id" BIGSERIAL NOT NULL,
    "buildTaskId" BIGINT,
    "branchType" "BranchType" NOT NULL,
    "exportStatus" "ExportStatus" NOT NULL,
    "versionLink" TEXT NOT NULL,
    "remark" TEXT,
    "reviewedBy" TEXT,
    "reviewComments" TEXT,
    "reviewedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "export_version_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "export_version_mr_record" (
    "id" BIGSERIAL NOT NULL,
    "exportVersionId" BIGINT NOT NULL,
    "mrRecordId" BIGINT NOT NULL,
    "allowExport" BOOLEAN NOT NULL,

    CONSTRAINT "export_version_mr_record_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "export_version_task_status" (
    "id" BIGSERIAL NOT NULL,
    "exportVersionId" BIGINT NOT NULL,
    "taskId" BIGINT NOT NULL,
    "module" "ModuleType" NOT NULL,
    "pass" BOOLEAN NOT NULL,
    "dts" TEXT,

    CONSTRAINT "export_version_task_status_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "export_version_buildTaskId_idx" ON "export_version"("buildTaskId");

-- CreateIndex
CREATE INDEX "export_version_branchType_idx" ON "export_version"("branchType");

-- CreateIndex
CREATE INDEX "export_version_exportStatus_idx" ON "export_version"("exportStatus");

-- CreateIndex
CREATE INDEX "export_version_reviewedBy_idx" ON "export_version"("reviewedBy");

-- CreateIndex
CREATE INDEX "export_version_createdAt_idx" ON "export_version"("createdAt");

-- CreateIndex
CREATE INDEX "export_version_mr_record_exportVersionId_idx" ON "export_version_mr_record"("exportVersionId");

-- CreateIndex
CREATE INDEX "export_version_mr_record_mrRecordId_idx" ON "export_version_mr_record"("mrRecordId");

-- CreateIndex
CREATE UNIQUE INDEX "export_version_mr_record_exportVersionId_mrRecordId_key" ON "export_version_mr_record"("exportVersionId", "mrRecordId");

-- CreateIndex
CREATE INDEX "export_version_task_status_exportVersionId_idx" ON "export_version_task_status"("exportVersionId");

-- CreateIndex
CREATE INDEX "export_version_task_status_taskId_idx" ON "export_version_task_status"("taskId");

-- CreateIndex
CREATE INDEX "export_version_task_status_module_idx" ON "export_version_task_status"("module");

-- CreateIndex
CREATE UNIQUE INDEX "export_version_task_status_exportVersionId_taskId_key" ON "export_version_task_status"("exportVersionId", "taskId");

-- AddForeignKey
ALTER TABLE "export_version" ADD CONSTRAINT "export_version_buildTaskId_fkey" FOREIGN KEY ("buildTaskId") REFERENCES "BuildTask"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "export_version" ADD CONSTRAINT "export_version_reviewedBy_fkey" FOREIGN KEY ("reviewedBy") REFERENCES "User"("email") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "export_version_mr_record" ADD CONSTRAINT "export_version_mr_record_exportVersionId_fkey" FOREIGN KEY ("exportVersionId") REFERENCES "export_version"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "export_version_mr_record" ADD CONSTRAINT "export_version_mr_record_mrRecordId_fkey" FOREIGN KEY ("mrRecordId") REFERENCES "MRRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "export_version_task_status" ADD CONSTRAINT "export_version_task_status_exportVersionId_fkey" FOREIGN KEY ("exportVersionId") REFERENCES "export_version"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "export_version_task_status" ADD CONSTRAINT "export_version_task_status_taskId_fkey" FOREIGN KEY ("taskId") REFERENCES "tasks"("id") ON DELETE CASCADE ON UPDATE CASCADE;
