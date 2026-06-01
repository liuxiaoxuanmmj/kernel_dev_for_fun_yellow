-- CreateEnum
CREATE TYPE "InnerIssueTrackingStatus" AS ENUM ('PENDING', 'PROCESSED');

-- CreateTable
CREATE TABLE "test_issue_tracking" (
    "id" BIGSERIAL NOT NULL,
    "base_test_result_id" BIGINT NOT NULL,
    "handler_name" TEXT,
    "expected_time" TIMESTAMP(3),
    "related_url" VARCHAR(500),
    "issue_abstract" TEXT,
    "status" "InnerIssueTrackingStatus" NOT NULL DEFAULT 'PENDING',
    "remark" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "test_issue_tracking_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "test_issue_tracking_base_test_result_id_idx" ON "test_issue_tracking"("base_test_result_id");

-- CreateIndex
CREATE INDEX "test_issue_tracking_status_idx" ON "test_issue_tracking"("status");

-- CreateIndex
CREATE INDEX "test_issue_tracking_expected_time_idx" ON "test_issue_tracking"("expected_time");

-- CreateIndex
CREATE INDEX "test_issue_tracking_created_at_idx" ON "test_issue_tracking"("created_at");

-- AddForeignKey
ALTER TABLE "test_issue_tracking" ADD CONSTRAINT "test_issue_tracking_base_test_result_id_fkey" FOREIGN KEY ("base_test_result_id") REFERENCES "BaseTestResult"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- DropForeignKey for BaseTestResult.task
ALTER TABLE "BaseTestResult" DROP CONSTRAINT "BaseTestResult_task_fkey";

-- AlterTable: make task optional
ALTER TABLE "BaseTestResult" ALTER COLUMN "task" DROP NOT NULL;

-- AddForeignKey with ON DELETE SET NULL
ALTER TABLE "BaseTestResult" ADD CONSTRAINT "BaseTestResult_task_fkey" FOREIGN KEY ("task") REFERENCES "tasks"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- Create unique index for log field
CREATE UNIQUE INDEX "BaseTestResult_log_key" ON "BaseTestResult"("log");