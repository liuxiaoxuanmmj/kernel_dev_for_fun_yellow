/*
  Warnings:

  - You are about to drop the column `problemType` on the `MRRecord` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "TestType" AS ENUM ('CIDA', 'CONSIST', 'LONG_RUN', 'MICRO_PERF', 'SYSTEM_FUNC', 'SYSTEM_STABILITY', 'SYSTEM_PERF', 'COMPATIBILITY', 'FUZZING', 'MODULE');

-- CreateEnum
CREATE TYPE "TaskStatusEnum" AS ENUM ('CREATED', 'PENDING', 'QUEUED', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED', 'ERROR');

-- AlterTable
ALTER TABLE "MRRecord" DROP COLUMN "problemType",
ADD COLUMN     "problemTagIds" BIGINT[];

-- CreateTable
CREATE TABLE "test_case" (
    "id" BIGSERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "suite_name" TEXT NOT NULL,
    "description" TEXT,
    "cida_id" TEXT,
    "level" TEXT,
    "location" TEXT,
    "timeout" TEXT,
    "owner" TEXT,
    "auto" BOOLEAN NOT NULL DEFAULT false,
    "sync_at" TIMESTAMP(3),
    "test_type" "TestType" NOT NULL DEFAULT 'CIDA',
    "command" TEXT,
    "command_args" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "test_case_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "task_status" (
    "id" BIGSERIAL NOT NULL,
    "task_id" TEXT NOT NULL,
    "status" "TaskStatusEnum" NOT NULL DEFAULT 'CREATED',
    "message" TEXT,
    "progress" JSONB,
    "result" JSONB,
    "forwarder" JSONB,
    "supertest_task_id" TEXT,
    "log_link" TEXT,
    "is_local" BOOLEAN NOT NULL DEFAULT false,
    "test_cases" JSONB NOT NULL,
    "current_test" JSONB,
    "test_type" "TestType" NOT NULL,
    "device_id" TEXT,
    "device_sn" TEXT,
    "device_ip" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "submitted_at" TIMESTAMP(3),
    "completed_at" TIMESTAMP(3),

    CONSTRAINT "task_status_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "test_case_suite_name_idx" ON "test_case"("suite_name");

-- CreateIndex
CREATE INDEX "test_case_test_type_idx" ON "test_case"("test_type");

-- CreateIndex
CREATE INDEX "test_case_owner_idx" ON "test_case"("owner");

-- CreateIndex
CREATE UNIQUE INDEX "test_case_name_suite_name_key" ON "test_case"("name", "suite_name");

-- CreateIndex
CREATE UNIQUE INDEX "task_status_task_id_key" ON "task_status"("task_id");

-- CreateIndex
CREATE INDEX "task_status_device_sn_idx" ON "task_status"("device_sn");

-- CreateIndex
CREATE INDEX "task_status_status_idx" ON "task_status"("status");

-- CreateIndex
CREATE INDEX "task_status_test_type_idx" ON "task_status"("test_type");

-- CreateIndex
CREATE INDEX "task_status_device_id_idx" ON "task_status"("device_id");
