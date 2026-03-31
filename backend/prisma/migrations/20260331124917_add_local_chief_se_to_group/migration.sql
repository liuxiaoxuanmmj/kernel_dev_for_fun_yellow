/*
  Warnings:

  - You are about to drop the column `device_id` on the `task_status` table. All the data in the column will be lost.
  - You are about to drop the column `device_ip` on the `task_status` table. All the data in the column will be lost.
  - You are about to drop the column `device_sn` on the `task_status` table. All the data in the column will be lost.
  - You are about to drop the column `result` on the `task_status` table. All the data in the column will be lost.
  - You are about to drop the column `task_id` on the `task_status` table. All the data in the column will be lost.
  - You are about to drop the column `test_cases` on the `task_status` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "TestResultType" AS ENUM ('PASS', 'FAIL', 'TIMEOUT', 'UNEXECUTED', 'PANIC', 'FSCK', 'CONSISTENCY');

-- CreateEnum
CREATE TYPE "ModuleType" AS ENUM ('FUNCTION', 'SYSTEM', 'XTS', 'HMKCTS', 'LONGSTRESS', 'NOISE', 'BENCHMARK', 'MSUL');

-- CreateEnum
CREATE TYPE "IssueType" AS ENUM ('TESTCASE', 'VERSION', 'ENVIRONMENT');

-- CreateEnum
CREATE TYPE "AgentType" AS ENUM ('GENERATE', 'CHECK', 'REFACTOR', 'FIX');

-- CreateEnum
CREATE TYPE "CompatTestSuite" AS ENUM ('SYSCALL', 'PROCFS', 'SYSFS', 'LDK');

-- CreateEnum
CREATE TYPE "CompatTestStatus" AS ENUM ('SUCCESS', 'FAILED', 'TIMEOUT', 'NOT_EXECUTED');

-- CreateEnum
CREATE TYPE "AIAgentType" AS ENUM ('GENERATE', 'REVIEW', 'FIX');

-- CreateEnum
CREATE TYPE "AITaskSource" AS ENUM ('AUTO', 'MANUAL');

-- CreateEnum
CREATE TYPE "AITaskStatus" AS ENUM ('PENDING', 'RUNNING', 'COMPLETED', 'FAILED');

-- DropIndex
DROP INDEX "task_status_device_id_idx";

-- DropIndex
DROP INDEX "task_status_device_sn_idx";

-- DropIndex
DROP INDEX "task_status_task_id_key";

-- AlterTable
ALTER TABLE "Group" ADD COLUMN     "localChiefSeId" TEXT;

-- AlterTable
ALTER TABLE "task_status" DROP COLUMN "device_id",
DROP COLUMN "device_ip",
DROP COLUMN "device_sn",
DROP COLUMN "result",
DROP COLUMN "task_id",
DROP COLUMN "test_cases",
ADD COLUMN     "construction_id" TEXT,
ADD COLUMN     "device_id_array" BIGINT[],
ADD COLUMN     "flash_version" TEXT;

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
CREATE TABLE "compat_test_tasks" (
    "id" BIGSERIAL NOT NULL,
    "task_id" TEXT NOT NULL,
    "agent_type" "AgentType" NOT NULL,
    "device_id" TEXT,
    "server_id" TEXT,
    "version" TEXT,
    "status" "TaskStatusEnum" NOT NULL DEFAULT 'CREATED',
    "progress" JSONB,
    "error_message" TEXT,
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "submitted_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "compat_test_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "compat_test_results" (
    "id" BIGSERIAL NOT NULL,
    "task_id" TEXT NOT NULL,
    "time" TIMESTAMP(3) NOT NULL,
    "stage" TEXT NOT NULL,
    "testcases" TEXT NOT NULL,
    "testcase_path" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "detail" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "compat_test_results_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "compat_test_notifications" (
    "id" BIGSERIAL NOT NULL,
    "result_id" BIGINT NOT NULL,
    "user_id" TEXT NOT NULL,
    "content" TEXT NOT NULL,
    "is_read" BOOLEAN NOT NULL DEFAULT false,
    "read_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "compat_test_notifications_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "syscall_coverage" (
    "id" BIGSERIAL NOT NULL,
    "syscall_name" TEXT NOT NULL,
    "parameter" TEXT NOT NULL,
    "parameter_option" TEXT,
    "is_covered" BOOLEAN NOT NULL DEFAULT false,
    "import_batch_id" TEXT NOT NULL,
    "imported_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "syscall_coverage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "syscall_coverage_stats" (
    "id" BIGSERIAL NOT NULL,
    "import_batch_id" TEXT NOT NULL,
    "total_syscalls" INTEGER NOT NULL,
    "covered_syscalls" INTEGER NOT NULL,
    "coverage_rate" DOUBLE PRECISION NOT NULL,
    "previous_coverage" DOUBLE PRECISION,
    "coverage_change" DOUBLE PRECISION,
    "imported_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "syscall_coverage_stats_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "proc_sys_coverage" (
    "id" BIGSERIAL NOT NULL,
    "path" TEXT NOT NULL,
    "is_covered" BOOLEAN NOT NULL DEFAULT false,
    "import_batch_id" TEXT NOT NULL,
    "imported_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "proc_sys_coverage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "proc_sys_coverage_stats" (
    "id" BIGSERIAL NOT NULL,
    "import_batch_id" TEXT NOT NULL,
    "total_paths" INTEGER NOT NULL,
    "covered_paths" INTEGER NOT NULL,
    "coverage_rate" DOUBLE PRECISION NOT NULL,
    "previous_coverage" DOUBLE PRECISION,
    "coverage_change" DOUBLE PRECISION,
    "imported_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "proc_sys_coverage_stats_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ldk_coverage" (
    "id" BIGSERIAL NOT NULL,
    "kapi" TEXT NOT NULL,
    "is_covered" BOOLEAN NOT NULL DEFAULT false,
    "import_batch_id" TEXT NOT NULL,
    "imported_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ldk_coverage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ldk_coverage_stats" (
    "id" BIGSERIAL NOT NULL,
    "import_batch_id" TEXT NOT NULL,
    "total_kapis" INTEGER NOT NULL,
    "covered_kapis" INTEGER NOT NULL,
    "coverage_rate" DOUBLE PRECISION NOT NULL,
    "previous_coverage" DOUBLE PRECISION,
    "coverage_change" DOUBLE PRECISION,
    "imported_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ldk_coverage_stats_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "compat_test_reports" (
    "id" BIGSERIAL NOT NULL,
    "task_id" TEXT NOT NULL,
    "version" TEXT NOT NULL,
    "device_model" TEXT NOT NULL,
    "device_sn" TEXT NOT NULL,
    "test_suite" "CompatTestSuite" NOT NULL,
    "test_case" TEXT NOT NULL,
    "log_link" TEXT,
    "test_result" "CompatTestStatus" NOT NULL,
    "problem_type" TEXT,
    "import_batch_id" TEXT NOT NULL,
    "imported_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "compat_test_reports_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ai_agent_task" (
    "id" BIGSERIAL NOT NULL,
    "task_id" TEXT NOT NULL,
    "agent_type" "AIAgentType" NOT NULL,
    "source" "AITaskSource" NOT NULL DEFAULT 'AUTO',
    "result" TEXT,
    "status" "AITaskStatus" NOT NULL DEFAULT 'PENDING',
    "created_by" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "ai_agent_task_pkey" PRIMARY KEY ("id")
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
CREATE UNIQUE INDEX "compat_test_tasks_task_id_key" ON "compat_test_tasks"("task_id");

-- CreateIndex
CREATE INDEX "compat_test_tasks_task_id_idx" ON "compat_test_tasks"("task_id");

-- CreateIndex
CREATE INDEX "compat_test_tasks_agent_type_idx" ON "compat_test_tasks"("agent_type");

-- CreateIndex
CREATE INDEX "compat_test_tasks_status_idx" ON "compat_test_tasks"("status");

-- CreateIndex
CREATE INDEX "compat_test_tasks_created_by_idx" ON "compat_test_tasks"("created_by");

-- CreateIndex
CREATE INDEX "compat_test_results_task_id_idx" ON "compat_test_results"("task_id");

-- CreateIndex
CREATE INDEX "compat_test_results_time_idx" ON "compat_test_results"("time");

-- CreateIndex
CREATE INDEX "compat_test_results_stage_idx" ON "compat_test_results"("stage");

-- CreateIndex
CREATE INDEX "compat_test_notifications_user_id_idx" ON "compat_test_notifications"("user_id");

-- CreateIndex
CREATE INDEX "compat_test_notifications_is_read_idx" ON "compat_test_notifications"("is_read");

-- CreateIndex
CREATE INDEX "compat_test_notifications_created_at_idx" ON "compat_test_notifications"("created_at");

-- CreateIndex
CREATE INDEX "syscall_coverage_import_batch_id_idx" ON "syscall_coverage"("import_batch_id");

-- CreateIndex
CREATE INDEX "syscall_coverage_imported_by_idx" ON "syscall_coverage"("imported_by");

-- CreateIndex
CREATE INDEX "syscall_coverage_is_covered_idx" ON "syscall_coverage"("is_covered");

-- CreateIndex
CREATE INDEX "syscall_coverage_syscall_name_idx" ON "syscall_coverage"("syscall_name");

-- CreateIndex
CREATE UNIQUE INDEX "syscall_coverage_stats_import_batch_id_key" ON "syscall_coverage_stats"("import_batch_id");

-- CreateIndex
CREATE INDEX "syscall_coverage_stats_import_batch_id_idx" ON "syscall_coverage_stats"("import_batch_id");

-- CreateIndex
CREATE INDEX "syscall_coverage_stats_imported_by_idx" ON "syscall_coverage_stats"("imported_by");

-- CreateIndex
CREATE INDEX "syscall_coverage_stats_created_at_idx" ON "syscall_coverage_stats"("created_at");

-- CreateIndex
CREATE INDEX "proc_sys_coverage_import_batch_id_idx" ON "proc_sys_coverage"("import_batch_id");

-- CreateIndex
CREATE INDEX "proc_sys_coverage_imported_by_idx" ON "proc_sys_coverage"("imported_by");

-- CreateIndex
CREATE INDEX "proc_sys_coverage_is_covered_idx" ON "proc_sys_coverage"("is_covered");

-- CreateIndex
CREATE INDEX "proc_sys_coverage_path_idx" ON "proc_sys_coverage"("path");

-- CreateIndex
CREATE UNIQUE INDEX "proc_sys_coverage_stats_import_batch_id_key" ON "proc_sys_coverage_stats"("import_batch_id");

-- CreateIndex
CREATE INDEX "proc_sys_coverage_stats_import_batch_id_idx" ON "proc_sys_coverage_stats"("import_batch_id");

-- CreateIndex
CREATE INDEX "proc_sys_coverage_stats_imported_by_idx" ON "proc_sys_coverage_stats"("imported_by");

-- CreateIndex
CREATE INDEX "proc_sys_coverage_stats_created_at_idx" ON "proc_sys_coverage_stats"("created_at");

-- CreateIndex
CREATE INDEX "ldk_coverage_import_batch_id_idx" ON "ldk_coverage"("import_batch_id");

-- CreateIndex
CREATE INDEX "ldk_coverage_imported_by_idx" ON "ldk_coverage"("imported_by");

-- CreateIndex
CREATE INDEX "ldk_coverage_is_covered_idx" ON "ldk_coverage"("is_covered");

-- CreateIndex
CREATE INDEX "ldk_coverage_kapi_idx" ON "ldk_coverage"("kapi");

-- CreateIndex
CREATE UNIQUE INDEX "ldk_coverage_stats_import_batch_id_key" ON "ldk_coverage_stats"("import_batch_id");

-- CreateIndex
CREATE INDEX "ldk_coverage_stats_import_batch_id_idx" ON "ldk_coverage_stats"("import_batch_id");

-- CreateIndex
CREATE INDEX "ldk_coverage_stats_imported_by_idx" ON "ldk_coverage_stats"("imported_by");

-- CreateIndex
CREATE INDEX "ldk_coverage_stats_created_at_idx" ON "ldk_coverage_stats"("created_at");

-- CreateIndex
CREATE INDEX "compat_test_reports_task_id_idx" ON "compat_test_reports"("task_id");

-- CreateIndex
CREATE INDEX "compat_test_reports_test_suite_idx" ON "compat_test_reports"("test_suite");

-- CreateIndex
CREATE INDEX "compat_test_reports_test_result_idx" ON "compat_test_reports"("test_result");

-- CreateIndex
CREATE INDEX "compat_test_reports_import_batch_id_idx" ON "compat_test_reports"("import_batch_id");

-- CreateIndex
CREATE INDEX "compat_test_reports_imported_by_idx" ON "compat_test_reports"("imported_by");

-- CreateIndex
CREATE UNIQUE INDEX "ai_agent_task_task_id_key" ON "ai_agent_task"("task_id");

-- CreateIndex
CREATE INDEX "ai_agent_task_agent_type_idx" ON "ai_agent_task"("agent_type");

-- CreateIndex
CREATE INDEX "ai_agent_task_status_idx" ON "ai_agent_task"("status");

-- CreateIndex
CREATE INDEX "ai_agent_task_created_at_idx" ON "ai_agent_task"("created_at");

-- CreateIndex
CREATE INDEX "Group_localChiefSeId_idx" ON "Group"("localChiefSeId");

-- CreateIndex
CREATE INDEX "test_case_id_idx" ON "test_case"("id");

-- AddForeignKey
ALTER TABLE "BaseTestResult" ADD CONSTRAINT "BaseTestResult_task_fkey" FOREIGN KEY ("task") REFERENCES "task_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BaseTestResult" ADD CONSTRAINT "BaseTestResult_sn_fkey" FOREIGN KEY ("sn") REFERENCES "device"("sn") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BaseTestResult" ADD CONSTRAINT "BaseTestResult_testcase_id_fkey" FOREIGN KEY ("testcase_id") REFERENCES "test_case"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PerformanceTestResult" ADD CONSTRAINT "PerformanceTestResult_task_fkey" FOREIGN KEY ("task") REFERENCES "task_status"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PerformanceTestResult" ADD CONSTRAINT "PerformanceTestResult_sn_fkey" FOREIGN KEY ("sn") REFERENCES "device"("sn") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PerformanceTestResult" ADD CONSTRAINT "PerformanceTestResult_testcase_id_fkey" FOREIGN KEY ("testcase_id") REFERENCES "test_case"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Group" ADD CONSTRAINT "Group_localChiefSeId_fkey" FOREIGN KEY ("localChiefSeId") REFERENCES "User"("email") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "compat_test_results" ADD CONSTRAINT "compat_test_results_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "compat_test_tasks"("task_id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "compat_test_notifications" ADD CONSTRAINT "compat_test_notifications_result_id_fkey" FOREIGN KEY ("result_id") REFERENCES "compat_test_results"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "compat_test_notifications" ADD CONSTRAINT "compat_test_notifications_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "syscall_coverage" ADD CONSTRAINT "syscall_coverage_imported_by_fkey" FOREIGN KEY ("imported_by") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "syscall_coverage_stats" ADD CONSTRAINT "syscall_coverage_stats_imported_by_fkey" FOREIGN KEY ("imported_by") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proc_sys_coverage" ADD CONSTRAINT "proc_sys_coverage_imported_by_fkey" FOREIGN KEY ("imported_by") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "proc_sys_coverage_stats" ADD CONSTRAINT "proc_sys_coverage_stats_imported_by_fkey" FOREIGN KEY ("imported_by") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ldk_coverage" ADD CONSTRAINT "ldk_coverage_imported_by_fkey" FOREIGN KEY ("imported_by") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ldk_coverage_stats" ADD CONSTRAINT "ldk_coverage_stats_imported_by_fkey" FOREIGN KEY ("imported_by") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "compat_test_reports" ADD CONSTRAINT "compat_test_reports_imported_by_fkey" FOREIGN KEY ("imported_by") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ai_agent_task" ADD CONSTRAINT "ai_agent_task_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;
