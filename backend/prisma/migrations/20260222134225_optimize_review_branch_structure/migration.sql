/*
  Warnings:

  - You are about to drop the column `commercial0510ReviewStatus` on the `MRRecord` table. All the data in the column will be lost.
  - You are about to drop the column `commercial0510ReviewTime` on the `MRRecord` table. All the data in the column will be lost.
  - You are about to drop the column `commercial0830ReviewStatus` on the `MRRecord` table. All the data in the column will be lost.
  - You are about to drop the column `commercial0830ReviewTime` on the `MRRecord` table. All the data in the column will be lost.
  - You are about to drop the column `commercial0903ReviewStatus` on the `MRRecord` table. All the data in the column will be lost.
  - You are about to drop the column `commercial0903ReviewTime` on the `MRRecord` table. All the data in the column will be lost.
  - You are about to drop the column `commercial1214ReviewStatus` on the `MRRecord` table. All the data in the column will be lost.
  - You are about to drop the column `commercial1214ReviewTime` on the `MRRecord` table. All the data in the column will be lost.
  - You are about to drop the column `hioneMainReviewStatus` on the `MRRecord` table. All the data in the column will be lost.
  - You are about to drop the column `hioneMainReviewTime` on the `MRRecord` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "BranchType" AS ENUM ('HIONE', 'COMMERCIAL');

-- CreateEnum
CREATE TYPE "BranchStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- AlterTable
ALTER TABLE "MRRecord" DROP COLUMN "commercial0510ReviewStatus",
DROP COLUMN "commercial0510ReviewTime",
DROP COLUMN "commercial0830ReviewStatus",
DROP COLUMN "commercial0830ReviewTime",
DROP COLUMN "commercial0903ReviewStatus",
DROP COLUMN "commercial0903ReviewTime",
DROP COLUMN "commercial1214ReviewStatus",
DROP COLUMN "commercial1214ReviewTime",
DROP COLUMN "hioneMainReviewStatus",
DROP COLUMN "hioneMainReviewTime";

-- CreateTable
CREATE TABLE "ReviewBranch" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "BranchType" NOT NULL,
    "status" "BranchStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReviewBranch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReviewResult" (
    "id" TEXT NOT NULL,
    "mrRecordId" TEXT NOT NULL,
    "branchId" TEXT NOT NULL,
    "status" "ReviewStatus" NOT NULL DEFAULT 'PENDING',
    "reviewTime" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ReviewResult_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ReviewBranch_name_key" ON "ReviewBranch"("name");

-- CreateIndex
CREATE INDEX "ReviewBranch_type_idx" ON "ReviewBranch"("type");

-- CreateIndex
CREATE INDEX "ReviewBranch_status_idx" ON "ReviewBranch"("status");

-- CreateIndex
CREATE INDEX "ReviewResult_branchId_idx" ON "ReviewResult"("branchId");

-- CreateIndex
CREATE INDEX "ReviewResult_mrRecordId_idx" ON "ReviewResult"("mrRecordId");

-- CreateIndex
CREATE INDEX "ReviewResult_status_idx" ON "ReviewResult"("status");

-- CreateIndex
CREATE UNIQUE INDEX "ReviewResult_mrRecordId_branchId_key" ON "ReviewResult"("mrRecordId", "branchId");

-- AddForeignKey
ALTER TABLE "ReviewResult" ADD CONSTRAINT "ReviewResult_mrRecordId_fkey" FOREIGN KEY ("mrRecordId") REFERENCES "MRRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewResult" ADD CONSTRAINT "ReviewResult_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "ReviewBranch"("id") ON DELETE CASCADE ON UPDATE CASCADE;
