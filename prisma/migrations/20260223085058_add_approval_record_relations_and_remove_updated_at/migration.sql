/*
  Warnings:

  - You are about to drop the column `updatedAt` on the `ApprovalRecord` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `BuildTask` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `MRRecord` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `Project` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `ReviewBranch` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `ReviewResult` table. All the data in the column will be lost.
  - You are about to drop the column `updatedAt` on the `TestResult` table. All the data in the column will be lost.

*/
-- AlterTable
ALTER TABLE "ApprovalRecord" DROP COLUMN "updatedAt",
ADD COLUMN     "reviewResultId" TEXT;

-- AlterTable
ALTER TABLE "BuildTask" DROP COLUMN "updatedAt";

-- AlterTable
ALTER TABLE "MRRecord" DROP COLUMN "updatedAt";

-- AlterTable
ALTER TABLE "Project" DROP COLUMN "updatedAt";

-- AlterTable
ALTER TABLE "ReviewBranch" DROP COLUMN "updatedAt";

-- AlterTable
ALTER TABLE "ReviewResult" DROP COLUMN "updatedAt";

-- AlterTable
ALTER TABLE "TestResult" DROP COLUMN "updatedAt";

-- CreateIndex
CREATE INDEX "ApprovalRecord_reviewResultId_idx" ON "ApprovalRecord"("reviewResultId");

-- CreateIndex
CREATE INDEX "ReviewBranch_name_idx" ON "ReviewBranch"("name");

-- AddForeignKey
ALTER TABLE "ApprovalRecord" ADD CONSTRAINT "ApprovalRecord_mrRecordId_fkey" FOREIGN KEY ("mrRecordId") REFERENCES "MRRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApprovalRecord" ADD CONSTRAINT "ApprovalRecord_reviewResultId_fkey" FOREIGN KEY ("reviewResultId") REFERENCES "ReviewResult"("id") ON DELETE CASCADE ON UPDATE CASCADE;
