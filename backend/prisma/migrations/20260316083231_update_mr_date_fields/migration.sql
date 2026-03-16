/*
  Warnings:

  - You are about to drop the column `plannedReviewDate` on the `MRRecord` table. All the data in the column will be lost.
  - Added the required column `plannedCommercialReviewDate` to the `MRRecord` table without a default value. This is not possible if the table is not empty.
  - Added the required column `plannedMainReviewDate` to the `MRRecord` table without a default value. This is not possible if the table is not empty.

*/
-- AlterTable
ALTER TABLE "MRRecord" DROP COLUMN "plannedReviewDate",
ADD COLUMN     "plannedCommercialReviewDate" TIMESTAMP(3) NOT NULL,
ADD COLUMN     "plannedMainReviewDate" TIMESTAMP(3) NOT NULL;

-- CreateIndex
CREATE INDEX "MRRecord_plannedCommercialReviewDate_idx" ON "MRRecord"("plannedCommercialReviewDate");

-- CreateIndex
CREATE INDEX "MRRecord_plannedMainReviewDate_idx" ON "MRRecord"("plannedMainReviewDate");
