/*
  Warnings:

  - You are about to drop the column `active` on the `Group` table. All the data in the column will be lost.
  - You are about to drop the column `active` on the `XMTeam` table. All the data in the column will be lost.
  - You are about to drop the `compat_test_notifications` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `compat_test_reports` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `compat_test_results` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `compat_test_tasks` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ldk_coverage` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `ldk_coverage_stats` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `proc_sys_coverage` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `proc_sys_coverage_stats` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `syscall_coverage` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `syscall_coverage_stats` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `task_status` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "TaskSource" AS ENUM ('PERSONAL', 'VERSION', 'PULLREQ');

-- CreateEnum
CREATE TYPE "VersionType" AS ENUM ('HMDEV', 'HMCC', 'TRUNKXBS', 'XBS0830', 'XBS0212', 'COMMERCIAL_6_0', 'COMMERCIAL_6_1');

-- CreateEnum
CREATE TYPE "TestServiceStatus" AS ENUM ('NOT_EXECUTED', 'WAITING', 'EXECUTING', 'FINISHED', 'ERROR');

-- CreateEnum
CREATE TYPE "VersionTestResult" AS ENUM ('SUCCESS', 'FAILED', 'RUNNING', 'NOT_EXECUTED');

-- CreateEnum
CREATE TYPE "CoverageType" AS ENUM ('SYSCALL', 'PROCSYS', 'LDK');

-- CreateEnum
CREATE TYPE "AITaskReviewResult" AS ENUM ('ADOPTED', 'REJECTED', 'PENDING');

-- AlterEnum
ALTER TYPE "ModuleType" ADD VALUE 'COMPAT_TEST';

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "TaskStatusEnum" ADD VALUE 'SCHEDULED';
ALTER TYPE "TaskStatusEnum" ADD VALUE 'TERMINATED';

-- DropForeignKey
ALTER TABLE "BaseTestResult" DROP CONSTRAINT "BaseTestResult_task_fkey";

-- DropForeignKey
ALTER TABLE "PerformanceTestResult" DROP CONSTRAINT "PerformanceTestResult_task_fkey";

-- DropForeignKey
ALTER TABLE "compat_test_notifications" DROP CONSTRAINT "compat_test_notifications_result_id_fkey";

-- DropForeignKey
ALTER TABLE "compat_test_notifications" DROP CONSTRAINT "compat_test_notifications_user_id_fkey";

-- DropForeignKey
ALTER TABLE "compat_test_reports" DROP CONSTRAINT "compat_test_reports_imported_by_fkey";

-- DropForeignKey
ALTER TABLE "compat_test_results" DROP CONSTRAINT "compat_test_results_task_id_fkey";

-- DropForeignKey
ALTER TABLE "ldk_coverage" DROP CONSTRAINT "ldk_coverage_imported_by_fkey";

-- DropForeignKey
ALTER TABLE "ldk_coverage_stats" DROP CONSTRAINT "ldk_coverage_stats_imported_by_fkey";

-- DropForeignKey
ALTER TABLE "proc_sys_coverage" DROP CONSTRAINT "proc_sys_coverage_imported_by_fkey";

-- DropForeignKey
ALTER TABLE "proc_sys_coverage_stats" DROP CONSTRAINT "proc_sys_coverage_stats_imported_by_fkey";

-- DropForeignKey
ALTER TABLE "syscall_coverage" DROP CONSTRAINT "syscall_coverage_imported_by_fkey";

-- DropForeignKey
ALTER TABLE "syscall_coverage_stats" DROP CONSTRAINT "syscall_coverage_stats_imported_by_fkey";

-- DropIndex
DROP INDEX "Group_active_idx";

-- DropIndex
DROP INDEX "ReviewRecord_mrRecordId_branchId_key";

-- DropIndex
DROP INDEX "XMTeam_active_idx";

-- AlterTable
ALTER TABLE "Group" DROP COLUMN "active";

-- AlterTable
ALTER TABLE "XMTeam" DROP COLUMN "active";

-- AlterTable
ALTER TABLE "ai_agent_task" ADD COLUMN     "review_result" "AITaskReviewResult" NOT NULL DEFAULT 'PENDING',
ADD COLUMN     "reviewed_at" TIMESTAMP(3),
ADD COLUMN     "reviewed_by" TEXT;

-- DropTable
DROP TABLE "compat_test_notifications";

-- DropTable
DROP TABLE "compat_test_reports";

-- DropTable
DROP TABLE "compat_test_results";

-- DropTable
DROP TABLE "compat_test_tasks";

-- DropTable
DROP TABLE "ldk_coverage";

-- DropTable
DROP TABLE "ldk_coverage_stats";

-- DropTable
DROP TABLE "proc_sys_coverage";

-- DropTable
DROP TABLE "proc_sys_coverage_stats";

-- DropTable
DROP TABLE "syscall_coverage";

-- DropTable
DROP TABLE "syscall_coverage_stats";

-- DropTable
DROP TABLE "task_status";

-- DropEnum
DROP TYPE "CompatTestStatus";

-- DropEnum
DROP TYPE "CompatTestSuite";

-- CreateTable
CREATE TABLE "tasks" (
    "id" BIGSERIAL NOT NULL,
    "task_id" TEXT NOT NULL,
    "task_name" TEXT,
    "version_alias" TEXT,
    "version_type" "VersionType",
    "creator_id" TEXT,
    "creator_name" TEXT,
    "createdBy" TEXT NOT NULL,
    "task_source" "TaskSource" DEFAULT 'PERSONAL',
    "schedule_date" TIMESTAMP(3),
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
    "submitted_at" TIMESTAMP(3) DEFAULT CURRENT_TIMESTAMP,
    "completed_at" TIMESTAMP(3),
    "current_duration" BIGINT,

    CONSTRAINT "tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "compat_coverage" (
    "id" BIGSERIAL NOT NULL,
    "coverage_type" "CoverageType" NOT NULL,
    "syscall_name" TEXT,
    "parameter" TEXT,
    "parameter_option" TEXT,
    "path" TEXT,
    "kapi" TEXT,
    "is_covered" BOOLEAN NOT NULL DEFAULT false,
    "import_batch_id" TEXT NOT NULL,
    "total_count" INTEGER,
    "covered_count" INTEGER,
    "coverage_rate" DOUBLE PRECISION,
    "previous_coverage" DOUBLE PRECISION,
    "coverage_change" DOUBLE PRECISION,
    "imported_by" TEXT NOT NULL,
    "duration" INTEGER,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "compat_coverage_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tasks_task_id_key" ON "tasks"("task_id");

-- CreateIndex
CREATE INDEX "tasks_status_idx" ON "tasks"("status");

-- CreateIndex
CREATE INDEX "tasks_id_idx" ON "tasks"("id");

-- CreateIndex
CREATE INDEX "tasks_createdBy_idx" ON "tasks"("createdBy");

-- CreateIndex
CREATE INDEX "tasks_version_type_idx" ON "tasks"("version_type");

-- CreateIndex
CREATE INDEX "tasks_task_name_idx" ON "tasks"("task_name");

-- CreateIndex
CREATE INDEX "tasks_created_at_idx" ON "tasks"("created_at");

-- CreateIndex
CREATE INDEX "compat_coverage_coverage_type_idx" ON "compat_coverage"("coverage_type");

-- CreateIndex
CREATE INDEX "compat_coverage_import_batch_id_idx" ON "compat_coverage"("import_batch_id");

-- CreateIndex
CREATE INDEX "compat_coverage_is_covered_idx" ON "compat_coverage"("is_covered");

-- CreateIndex
CREATE INDEX "compat_coverage_syscall_name_idx" ON "compat_coverage"("syscall_name");

-- CreateIndex
CREATE INDEX "compat_coverage_path_idx" ON "compat_coverage"("path");

-- CreateIndex
CREATE INDEX "compat_coverage_kapi_idx" ON "compat_coverage"("kapi");

-- CreateIndex
CREATE INDEX "compat_coverage_created_at_idx" ON "compat_coverage"("created_at");

-- CreateIndex
CREATE INDEX "compat_coverage_imported_by_idx" ON "compat_coverage"("imported_by");

-- CreateIndex
CREATE INDEX "ai_agent_task_review_result_idx" ON "ai_agent_task"("review_result");

-- AddForeignKey
ALTER TABLE "BaseTestResult" ADD CONSTRAINT "BaseTestResult_task_fkey" FOREIGN KEY ("task") REFERENCES "tasks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PerformanceTestResult" ADD CONSTRAINT "PerformanceTestResult_task_fkey" FOREIGN KEY ("task") REFERENCES "tasks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "compat_coverage" ADD CONSTRAINT "compat_coverage_imported_by_fkey" FOREIGN KEY ("imported_by") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;
