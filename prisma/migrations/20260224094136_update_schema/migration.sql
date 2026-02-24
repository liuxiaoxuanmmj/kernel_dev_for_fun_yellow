/*
  Warnings:

  - You are about to drop the column `reviewResultId` on the `ApprovalRecord` table. All the data in the column will be lost.
  - You are about to drop the `ReviewResult` table. If the table is not empty, all the data it contains will be lost.

*/
-- DropForeignKey
ALTER TABLE "ApprovalRecord" DROP CONSTRAINT "ApprovalRecord_reviewResultId_fkey";

-- DropForeignKey
ALTER TABLE "ReviewResult" DROP CONSTRAINT "ReviewResult_branchId_fkey";

-- DropForeignKey
ALTER TABLE "ReviewResult" DROP CONSTRAINT "ReviewResult_mrRecordId_fkey";

-- DropForeignKey
ALTER TABLE "ReviewResult" DROP CONSTRAINT "ReviewResult_reviewerId_fkey";

-- DropIndex
DROP INDEX "ApprovalRecord_reviewResultId_idx";

-- AlterTable
ALTER TABLE "ApprovalRecord" DROP COLUMN "reviewResultId",
ADD COLUMN     "reviewRecordId" BIGINT;

-- DropTable
DROP TABLE "ReviewResult";

-- CreateTable
CREATE TABLE "ReviewRecord" (
    "id" BIGSERIAL NOT NULL,
    "mrRecordId" BIGINT NOT NULL,
    "branchId" BIGINT,
    "reviewerId" TEXT,
    "status" "ReviewStatus" NOT NULL DEFAULT 'PENDING',
    "reviewTime" TIMESTAMP(3),
    "content" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReviewRecord_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ReviewRecord_branchId_idx" ON "ReviewRecord"("branchId");

-- CreateIndex
CREATE INDEX "ReviewRecord_mrRecordId_idx" ON "ReviewRecord"("mrRecordId");

-- CreateIndex
CREATE INDEX "ReviewRecord_reviewerId_idx" ON "ReviewRecord"("reviewerId");

-- CreateIndex
CREATE INDEX "ReviewRecord_status_idx" ON "ReviewRecord"("status");

-- CreateIndex
CREATE UNIQUE INDEX "ReviewRecord_mrRecordId_branchId_key" ON "ReviewRecord"("mrRecordId", "branchId");

-- AddForeignKey
ALTER TABLE "ApprovalRecord" ADD CONSTRAINT "ApprovalRecord_reviewRecordId_fkey" FOREIGN KEY ("reviewRecordId") REFERENCES "ReviewRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewRecord" ADD CONSTRAINT "ReviewRecord_mrRecordId_fkey" FOREIGN KEY ("mrRecordId") REFERENCES "MRRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewRecord" ADD CONSTRAINT "ReviewRecord_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "ReviewBranch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewRecord" ADD CONSTRAINT "ReviewRecord_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
