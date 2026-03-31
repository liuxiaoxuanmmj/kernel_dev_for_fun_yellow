-- CreateEnum
CREATE TYPE "PersonalTaskStatus" AS ENUM ('RUNNING', 'TERMINATED', 'COMPLETED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "VersionTaskStatus" AS ENUM ('SCHEDULED', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED');

-- CreateEnum
CREATE TYPE "VersionType" AS ENUM ('HMDEV', 'HMCC', 'TRUNKXBS', 'XBS0830', 'XBS0212', 'COMMERCIAL_6_0', 'COMMERCIAL_6_1');

-- CreateEnum
CREATE TYPE "PersonalTaskSource" AS ENUM ('MANUAL', 'AUTO');

-- CreateEnum
CREATE TYPE "TestServiceStatus" AS ENUM ('NOT_EXECUTED', 'WAITING', 'EXECUTING', 'FINISHED', 'ERROR');

-- CreateEnum
CREATE TYPE "VersionTestResult" AS ENUM ('SUCCESS', 'FAILED', 'RUNNING', 'NOT_EXECUTED');

-- CreateTable
CREATE TABLE "personal_tasks" (
    "id" BIGSERIAL NOT NULL,
    "task_id" TEXT NOT NULL,
    "task_name" TEXT NOT NULL,
    "creator_id" TEXT NOT NULL,
    "creator_name" TEXT,
    "task_source" "PersonalTaskSource" NOT NULL DEFAULT 'MANUAL',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "current_duration" BIGINT,
    "test_services" JSONB NOT NULL,
    "status" "PersonalTaskStatus" NOT NULL DEFAULT 'RUNNING',
    "completed_at" TIMESTAMP(3),
    "cancelled_at" TIMESTAMP(3),
    "log_links" JSONB,
    "report_links" JSONB,

    CONSTRAINT "personal_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "version_tasks" (
    "id" BIGSERIAL NOT NULL,
    "task_id" TEXT NOT NULL,
    "version_name" TEXT NOT NULL,
    "version_type" "VersionType" NOT NULL,
    "schedule_date" TIMESTAMP(3) NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "test_strategy" JSONB NOT NULL,
    "status" "VersionTaskStatus" NOT NULL DEFAULT 'SCHEDULED',
    "started_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),
    "test_results" JSONB,

    CONSTRAINT "version_tasks_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "personal_tasks_task_id_key" ON "personal_tasks"("task_id");

-- CreateIndex
CREATE INDEX "personal_tasks_creator_id_idx" ON "personal_tasks"("creator_id");

-- CreateIndex
CREATE INDEX "personal_tasks_status_idx" ON "personal_tasks"("status");

-- CreateIndex
CREATE INDEX "personal_tasks_created_at_idx" ON "personal_tasks"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "version_tasks_task_id_key" ON "version_tasks"("task_id");

-- CreateIndex
CREATE INDEX "version_tasks_version_type_idx" ON "version_tasks"("version_type");

-- CreateIndex
CREATE INDEX "version_tasks_schedule_date_idx" ON "version_tasks"("schedule_date");

-- CreateIndex
CREATE INDEX "version_tasks_status_idx" ON "version_tasks"("status");
