/*
  Warnings:

  - The values [APPROVED_WITH_MOUSE,APPROVED_AND_RELEASED,REJECTED] on the enum `ReviewStatus` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `reviewerId` on the `ReviewRecord` table. All the data in the column will be lost.
  - A unique constraint covering the columns `[mrRecordId,branchType]` on the table `ReviewRecord` will be added. If there are existing duplicate values, this will fail.
  - Added the required column `branchType` to the `ReviewRecord` table without a default value. This is not possible if the table is not empty.
  - Made the column `branchId` on table `ReviewRecord` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "ReviewStatus_new" AS ENUM ('PENDING', 'MOUSE_REVIEW_APPROVED', 'MOUSE_REVIEW_REJECTED', 'REVIEW_WITH_MOUSE_ONLY', 'MOUSE_READY_TO_EXIT', 'COMMERCIAL_PENDING', 'MOUSE_EXIT_REJECTED', 'COMMERCIAL_REVIEW_APPROVED', 'COMMERCIAL_REVIEW_REJECTED', 'ARCHIVED');
ALTER TABLE "MRRecord" ALTER COLUMN "reviewStatus" DROP DEFAULT;
ALTER TABLE "ReviewRecord" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "MRRecord" ALTER COLUMN "reviewStatus" TYPE "ReviewStatus_new" USING ("reviewStatus"::text::"ReviewStatus_new");
ALTER TABLE "ReviewRecord" ALTER COLUMN "status" TYPE "ReviewStatus_new" USING ("status"::text::"ReviewStatus_new");
ALTER TYPE "ReviewStatus" RENAME TO "ReviewStatus_old";
ALTER TYPE "ReviewStatus_new" RENAME TO "ReviewStatus";
DROP TYPE "ReviewStatus_old";
ALTER TABLE "MRRecord" ALTER COLUMN "reviewStatus" SET DEFAULT 'PENDING';
ALTER TABLE "ReviewRecord" ALTER COLUMN "status" SET DEFAULT 'PENDING';
COMMIT;

-- DropForeignKey
ALTER TABLE "ReviewRecord" DROP CONSTRAINT "ReviewRecord_reviewerId_fkey";

-- DropIndex
DROP INDEX "ReviewRecord_mrRecordId_branchId_key";

-- DropIndex
DROP INDEX "ReviewRecord_reviewerId_idx";

-- AlterTable
ALTER TABLE "ReviewRecord" DROP COLUMN "reviewerId",
ADD COLUMN     "branchType" "BranchType" NOT NULL,
ALTER COLUMN "branchId" SET NOT NULL;

-- CreateTable
CREATE TABLE "ReviewRecordReviewer" (
    "id" BIGSERIAL NOT NULL,
    "reviewRecordId" BIGINT NOT NULL,
    "reviewerId" TEXT NOT NULL,

    CONSTRAINT "ReviewRecordReviewer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ReviewRecordReviewer_reviewRecordId_idx" ON "ReviewRecordReviewer"("reviewRecordId");

-- CreateIndex
CREATE INDEX "ReviewRecordReviewer_reviewerId_idx" ON "ReviewRecordReviewer"("reviewerId");

-- CreateIndex
CREATE UNIQUE INDEX "ReviewRecordReviewer_reviewRecordId_reviewerId_key" ON "ReviewRecordReviewer"("reviewRecordId", "reviewerId");

-- CreateIndex
CREATE INDEX "ReviewRecord_branchType_idx" ON "ReviewRecord"("branchType");

-- CreateIndex
CREATE UNIQUE INDEX "ReviewRecord_mrRecordId_branchType_key" ON "ReviewRecord"("mrRecordId", "branchType");

-- AddForeignKey
ALTER TABLE "ReviewRecordReviewer" ADD CONSTRAINT "ReviewRecordReviewer_reviewRecordId_fkey" FOREIGN KEY ("reviewRecordId") REFERENCES "ReviewRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewRecordReviewer" ADD CONSTRAINT "ReviewRecordReviewer_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;
