/*
  Warnings:

  - The `reviewResultId` column on the `ApprovalRecord` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The primary key for the `ReviewBranch` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The `id` column on the `ReviewBranch` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The primary key for the `ReviewResult` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The `id` column on the `ReviewResult` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The `branchId` column on the `ReviewResult` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- DropForeignKey
ALTER TABLE "ApprovalRecord" DROP CONSTRAINT "ApprovalRecord_reviewResultId_fkey";

-- DropForeignKey
ALTER TABLE "ReviewResult" DROP CONSTRAINT "ReviewResult_branchId_fkey";

-- AlterTable
ALTER TABLE "ApprovalRecord" DROP COLUMN "reviewResultId",
ADD COLUMN     "reviewResultId" BIGINT;

-- AlterTable
ALTER TABLE "ReviewBranch" DROP CONSTRAINT "ReviewBranch_pkey",
ADD COLUMN     "description" TEXT,
DROP COLUMN "id",
ADD COLUMN     "id" BIGSERIAL NOT NULL,
ADD CONSTRAINT "ReviewBranch_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "ReviewResult" DROP CONSTRAINT "ReviewResult_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" BIGSERIAL NOT NULL,
DROP COLUMN "branchId",
ADD COLUMN     "branchId" BIGINT,
ADD CONSTRAINT "ReviewResult_pkey" PRIMARY KEY ("id");

-- CreateIndex
CREATE INDEX "ApprovalRecord_reviewResultId_idx" ON "ApprovalRecord"("reviewResultId");

-- CreateIndex
CREATE INDEX "ReviewResult_branchId_idx" ON "ReviewResult"("branchId");

-- CreateIndex
CREATE UNIQUE INDEX "ReviewResult_mrRecordId_branchId_key" ON "ReviewResult"("mrRecordId", "branchId");

-- AddForeignKey
ALTER TABLE "ApprovalRecord" ADD CONSTRAINT "ApprovalRecord_reviewResultId_fkey" FOREIGN KEY ("reviewResultId") REFERENCES "ReviewResult"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewResult" ADD CONSTRAINT "ReviewResult_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "ReviewBranch"("id") ON DELETE CASCADE ON UPDATE CASCADE;
