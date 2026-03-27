/*
  Warnings:

  - You are about to drop the column `mrRecordId` on the `BuildTask` table. All the data in the column will be lost.

*/
-- DropForeignKey
ALTER TABLE "BuildTask" DROP CONSTRAINT "BuildTask_mrRecordId_fkey";

-- DropIndex
DROP INDEX "BuildTask_mrRecordId_idx";

-- AlterTable
ALTER TABLE "BuildTask" DROP COLUMN "mrRecordId",
ADD COLUMN     "finishedAt" TIMESTAMP(3);

-- AlterTable
ALTER TABLE "test_case" ADD COLUMN     "prefix" TEXT;

-- CreateTable
CREATE TABLE "BuildTaskMRRecord" (
    "id" BIGSERIAL NOT NULL,
    "buildTaskId" BIGINT NOT NULL,
    "mrRecordId" BIGINT NOT NULL,

    CONSTRAINT "BuildTaskMRRecord_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BuildTaskMRRecord_buildTaskId_idx" ON "BuildTaskMRRecord"("buildTaskId");

-- CreateIndex
CREATE INDEX "BuildTaskMRRecord_mrRecordId_idx" ON "BuildTaskMRRecord"("mrRecordId");

-- CreateIndex
CREATE UNIQUE INDEX "BuildTaskMRRecord_buildTaskId_mrRecordId_key" ON "BuildTaskMRRecord"("buildTaskId", "mrRecordId");

-- CreateIndex
CREATE INDEX "test_case_prefix_test_type_idx" ON "test_case"("prefix", "test_type");

-- AddForeignKey
ALTER TABLE "BuildTaskMRRecord" ADD CONSTRAINT "BuildTaskMRRecord_buildTaskId_fkey" FOREIGN KEY ("buildTaskId") REFERENCES "BuildTask"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuildTaskMRRecord" ADD CONSTRAINT "BuildTaskMRRecord_mrRecordId_fkey" FOREIGN KEY ("mrRecordId") REFERENCES "MRRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;
