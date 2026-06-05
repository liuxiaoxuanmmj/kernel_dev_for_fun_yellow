/*
  Warnings:

  - You are about to drop the column `buildType` on the `BuildTask` table. All the data in the column will be lost.
  - Added the required column `branchId` to the `BuildTask` table without a default value. This is not possible if the table is not empty.

*/
-- AlterEnum
ALTER TYPE "BuildStatus" ADD VALUE 'TERMINATED';

-- AlterEnum
ALTER TYPE "DeviceStatus" ADD VALUE 'TESTING';

-- DropForeignKey
ALTER TABLE "BuildTask" DROP CONSTRAINT "BuildTask_createdBy_fkey";

-- DropIndex
DROP INDEX "BuildTask_buildType_idx";

-- AlterTable
ALTER TABLE "BuildTask" DROP COLUMN "buildType",
ADD COLUMN     "branchId" BIGINT NOT NULL,
ADD COLUMN     "jenkinsTaskUrl" TEXT,
ADD COLUMN     "remark" TEXT,
ALTER COLUMN "createdBy" DROP NOT NULL;

-- CreateIndex
CREATE INDEX "BuildTask_branchId_idx" ON "BuildTask"("branchId");

-- CreateIndex
CREATE INDEX "BuildTask_createdBy_idx" ON "BuildTask"("createdBy");

-- AddForeignKey
ALTER TABLE "BuildTask" ADD CONSTRAINT "BuildTask_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "ReviewBranch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuildTask" ADD CONSTRAINT "BuildTask_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("email") ON DELETE SET NULL ON UPDATE CASCADE;
