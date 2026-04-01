/*
  Warnings:

  - You are about to drop the `personal_tasks` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `task_status` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `version_tasks` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "TestResultType" AS ENUM ('PASS', 'FAIL', 'TIMEOUT', 'UNEXECUTED', 'PANIC', 'FSCK', 'CONSISTENCY');

-- CreateEnum
CREATE TYPE "ModuleType" AS ENUM ('FUNCTION', 'SYSTEM', 'XTS', 'HMKCTS', 'LONGSTRESS', 'NOISE', 'BENCHMARK', 'MSUL');

-- CreateEnum
CREATE TYPE "IssueType" AS ENUM ('TESTCASE', 'VERSION', 'ENVIRONMENT');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "TaskStatusEnum" ADD VALUE 'SCHEDULED';
ALTER TYPE "TaskStatusEnum" ADD VALUE 'TERMINATED';

-- DropTable
DROP TABLE "personal_tasks";

-- DropTable
DROP TABLE "task_status";

-- DropTable
DROP TABLE "version_tasks";

-- DropEnum
DROP TYPE "PersonalTaskStatus";

-- DropEnum
DROP TYPE "VersionTaskStatus";

-- CreateTable
CREATE TABLE "BaseTestResult" (
    "id" BIGINT NOT NULL,
    "task" BIGINT NOT NULL,
    "version" TEXT NOT NULL,
    "device_type" TEXT NOT NULL,
    "sn" TEXT NOT NULL,
    "testcase_id" BIGINT NOT NULL,
    "testsuite" TEXT NOT NULL,
    "testcase" TEXT NOT NULL,
    "log" TEXT,
    "start_time" TIMESTAMP(3) NOT NULL,
    "test_time" INTEGER NOT NULL,
    "power_off_times" INTEGER NOT NULL DEFAULT 0,
    "result" "TestResultType",
    "conclusion" TEXT,
    "issueType" "IssueType",
    "dts" TEXT,
    "module" "ModuleType" NOT NULL,

    CONSTRAINT "BaseTestResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PerformanceTestResult" (
    "id" BIGINT NOT NULL,
    "task" BIGINT NOT NULL,
    "version" TEXT NOT NULL,
    "device_type" TEXT NOT NULL,
    "sn" TEXT NOT NULL,
    "testcase_id" BIGINT NOT NULL,
    "testcase" TEXT NOT NULL,
    "result" "TestResultType",
    "unit" TEXT NOT NULL,
    "dts" TEXT,
    "module" "ModuleType" NOT NULL,

    CONSTRAINT "PerformanceTestResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tasks" (
    "id" BIGSERIAL NOT NULL,
    "task_id" TEXT NOT NULL,
    "task_name" TEXT,
    "version_name" TEXT,
    "version_type" "VersionType",
    "creator_id" TEXT,
    "creator_name" TEXT,
    "task_source" "PersonalTaskSource" DEFAULT 'MANUAL',
    "schedule_date" TIMESTAMP(3),
    "current_duration" BIGINT,
    "test_services" JSONB,
    "test_strategy" JSONB,
    "test_results" JSONB,
    "log_links" JSONB,
    "report_links" JSONB,
    "cancelled_at" TIMESTAMP(3),
    "started_at" TIMESTAMP(3),
    "construction_id" TEXT,
    "flash_version" TEXT,
    "status" "TaskStatusEnum" NOT NULL DEFAULT 'CREATED',
    "message" TEXT,
    "progress" JSONB,
    "forwarder" JSONB,
    "supertest_task_id" TEXT,
    "log_link" TEXT,
    "is_local" BOOLEAN NOT NULL DEFAULT false,
    "current_test" JSONB,
    "test_type" "TestType",
    "device_id_array" BIGINT[],
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "submitted_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "tasks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "BaseTestResult_id_key" ON "BaseTestResult"("id");

-- CreateIndex
CREATE INDEX "BaseTestResult_id_idx" ON "BaseTestResult"("id");

-- CreateIndex
CREATE INDEX "BaseTestResult_module_idx" ON "BaseTestResult"("module");

-- CreateIndex
CREATE UNIQUE INDEX "PerformanceTestResult_id_key" ON "PerformanceTestResult"("id");

-- CreateIndex
CREATE INDEX "PerformanceTestResult_id_idx" ON "PerformanceTestResult"("id");

-- CreateIndex
CREATE INDEX "PerformanceTestResult_module_idx" ON "PerformanceTestResult"("module");

-- CreateIndex
CREATE UNIQUE INDEX "tasks_task_id_key" ON "tasks"("task_id");

-- CreateIndex
CREATE INDEX "tasks_status_idx" ON "tasks"("status");

-- CreateIndex
CREATE INDEX "tasks_creator_id_idx" ON "tasks"("creator_id");

-- CreateIndex
CREATE INDEX "tasks_version_type_idx" ON "tasks"("version_type");

-- CreateIndex
CREATE INDEX "tasks_schedule_date_idx" ON "tasks"("schedule_date");

-- CreateIndex
CREATE INDEX "tasks_created_at_idx" ON "tasks"("created_at");

-- CreateIndex
CREATE INDEX "test_case_id_idx" ON "test_case"("id");

-- AddForeignKey
ALTER TABLE "BaseTestResult" ADD CONSTRAINT "BaseTestResult_task_fkey" FOREIGN KEY ("task") REFERENCES "tasks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BaseTestResult" ADD CONSTRAINT "BaseTestResult_sn_fkey" FOREIGN KEY ("sn") REFERENCES "device"("sn") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BaseTestResult" ADD CONSTRAINT "BaseTestResult_testcase_id_fkey" FOREIGN KEY ("testcase_id") REFERENCES "test_case"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PerformanceTestResult" ADD CONSTRAINT "PerformanceTestResult_task_fkey" FOREIGN KEY ("task") REFERENCES "tasks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PerformanceTestResult" ADD CONSTRAINT "PerformanceTestResult_sn_fkey" FOREIGN KEY ("sn") REFERENCES "device"("sn") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PerformanceTestResult" ADD CONSTRAINT "PerformanceTestResult_testcase_id_fkey" FOREIGN KEY ("testcase_id") REFERENCES "test_case"("id") ON DELETE RESTRICT ON UPDATE CASCADE;
