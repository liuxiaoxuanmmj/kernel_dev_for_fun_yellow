/*
  Warnings:

  - You are about to drop the column `ar_or_dts_Numbers` on the `MRRecord` table. All the data in the column will be lost.
  - You are about to drop the column `impactFactors` on the `MRRecord` table. All the data in the column will be lost.
  - You are about to drop the column `mrType` on the `MRRecord` table. All the data in the column will be lost.
  - You are about to drop the column `reviewType` on the `MRRecord` table. All the data in the column will be lost.
  - The `problemType` column on the `MRRecord` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - Added the required column `isPenetrationProblem` to the `MRRecord` table without a default value. This is not possible if the table is not empty.

*/
-- DropIndex
DROP INDEX "MRRecord_mrType_idx";

-- AlterTable
ALTER TABLE "MRRecord" DROP COLUMN "ar_or_dts_Numbers",
DROP COLUMN "impactFactors",
DROP COLUMN "mrType",
DROP COLUMN "reviewType",
ADD COLUMN     "arOrDtsNumbers" TEXT[],
ADD COLUMN     "branchType" "BranchType"[],
ADD COLUMN     "isPenetrationProblem" BOOLEAN NOT NULL,
ADD COLUMN     "performanceImpact" TEXT,
ADD COLUMN     "powerImpact" TEXT,
DROP COLUMN "problemType",
ADD COLUMN     "problemType" TEXT;

-- CreateTable
CREATE TABLE "MRType" (
    "id" BIGSERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "MRType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MRTypeRelation" (
    "id" BIGSERIAL NOT NULL,
    "mrRecordId" BIGINT NOT NULL,
    "mrTypeId" BIGINT NOT NULL,

    CONSTRAINT "MRTypeRelation_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MRType_name_key" ON "MRType"("name");

-- CreateIndex
CREATE UNIQUE INDEX "MRTypeRelation_mrRecordId_mrTypeId_key" ON "MRTypeRelation"("mrRecordId", "mrTypeId");

-- CreateIndex
CREATE INDEX "MRRecord_branchType_idx" ON "MRRecord"("branchType");

-- AddForeignKey
ALTER TABLE "ApprovalRecord" ADD CONSTRAINT "ApprovalRecord_approverId_fkey" FOREIGN KEY ("approverId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MRTypeRelation" ADD CONSTRAINT "MRTypeRelation_mrRecordId_fkey" FOREIGN KEY ("mrRecordId") REFERENCES "MRRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MRTypeRelation" ADD CONSTRAINT "MRTypeRelation_mrTypeId_fkey" FOREIGN KEY ("mrTypeId") REFERENCES "MRType"("id") ON DELETE CASCADE ON UPDATE CASCADE;
