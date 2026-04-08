/*
  Warnings:

  - You are about to drop the column `approverId` on the `ApprovalRecord` table. All the data in the column will be lost.
  - You are about to drop the column `comments` on the `ApprovalRecord` table. All the data in the column will be lost.
  - Added the required column `updatedAt` to the `ApprovalRecord` table without a default value. This is not possible if the table is not empty.
  - Made the column `reviewRecordId` on table `ApprovalRecord` required. This step will fail if there are existing NULL values in that column.

*/
-- DropForeignKey
ALTER TABLE "ApprovalRecord" DROP CONSTRAINT "ApprovalRecord_approverId_fkey";

-- DropForeignKey
ALTER TABLE "ApprovalRecord" DROP CONSTRAINT "ApprovalRecord_reviewRecordId_fkey";

-- DropIndex
DROP INDEX "ApprovalRecord_approverId_idx";

-- AlterTable
ALTER TABLE "ApprovalRecord" DROP COLUMN "approverId",
DROP COLUMN "comments",
ADD COLUMN     "architectApproved" BOOLEAN,
ADD COLUMN     "architectApproverId" TEXT,
ADD COLUMN     "architectComments" TEXT,
ADD COLUMN     "architectReviewedAt" TIMESTAMP(3),
ADD COLUMN     "branchOwnerIds" TEXT[],
ADD COLUMN     "ownerApproved" BOOLEAN,
ADD COLUMN     "ownerApproverId" TEXT,
ADD COLUMN     "ownerComments" TEXT,
ADD COLUMN     "ownerReviewedAt" TIMESTAMP(3),
ADD COLUMN     "updatedAt" TIMESTAMP(3) NOT NULL,
ALTER COLUMN "reviewRecordId" SET NOT NULL;

-- CreateIndex
CREATE INDEX "ApprovalRecord_reviewRecordId_idx" ON "ApprovalRecord"("reviewRecordId");

-- CreateIndex
CREATE INDEX "ApprovalRecord_architectApproverId_idx" ON "ApprovalRecord"("architectApproverId");

-- CreateIndex
CREATE INDEX "ApprovalRecord_ownerApproverId_idx" ON "ApprovalRecord"("ownerApproverId");

-- AddForeignKey
ALTER TABLE "ApprovalRecord" ADD CONSTRAINT "ApprovalRecord_reviewRecordId_fkey" FOREIGN KEY ("reviewRecordId") REFERENCES "ReviewRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApprovalRecord" ADD CONSTRAINT "ApprovalRecord_architectApproverId_fkey" FOREIGN KEY ("architectApproverId") REFERENCES "User"("email") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApprovalRecord" ADD CONSTRAINT "ApprovalRecord_ownerApproverId_fkey" FOREIGN KEY ("ownerApproverId") REFERENCES "User"("email") ON DELETE SET NULL ON UPDATE CASCADE;
