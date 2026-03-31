/*
  Warnings:

  - You are about to drop the column `creator_id` on the `tasks` table. All the data in the column will be lost.
  - You are about to drop the column `creator_name` on the `tasks` table. All the data in the column will be lost.
  - You are about to drop the column `schedule_date` on the `tasks` table. All the data in the column will be lost.
  - You are about to drop the column `started_at` on the `tasks` table. All the data in the column will be lost.
  - You are about to drop the column `test_results` on the `tasks` table. All the data in the column will be lost.
  - You are about to drop the column `test_strategy` on the `tasks` table. All the data in the column will be lost.
  - You are about to drop the column `version_name` on the `tasks` table. All the data in the column will be lost.
  - The `task_source` column on the `tasks` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - Added the required column `createdBy` to the `tasks` table without a default value. This is not possible if the table is not empty.

*/
-- CreateEnum
CREATE TYPE "TaskSource" AS ENUM ('PERSONAL', 'VERSION', 'PULLREQ');

-- DropIndex
DROP INDEX "tasks_creator_id_idx";

-- DropIndex
DROP INDEX "tasks_schedule_date_idx";

-- AlterTable
ALTER TABLE "tasks" DROP COLUMN "creator_id",
DROP COLUMN "creator_name",
DROP COLUMN "schedule_date",
DROP COLUMN "started_at",
DROP COLUMN "test_results",
DROP COLUMN "test_strategy",
DROP COLUMN "version_name",
ADD COLUMN     "createdBy" TEXT NOT NULL,
ADD COLUMN     "version_alias" TEXT,
DROP COLUMN "task_source",
ADD COLUMN     "task_source" "TaskSource" DEFAULT 'PERSONAL',
ALTER COLUMN "submitted_at" SET DEFAULT CURRENT_TIMESTAMP;

-- DropEnum
DROP TYPE "PersonalTaskSource";

-- CreateIndex
CREATE INDEX "tasks_id_idx" ON "tasks"("id");

-- CreateIndex
CREATE INDEX "tasks_createdBy_idx" ON "tasks"("createdBy");

-- CreateIndex
CREATE INDEX "tasks_task_name_idx" ON "tasks"("task_name");

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;
