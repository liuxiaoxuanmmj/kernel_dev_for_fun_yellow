/*
  Warnings:

  - You are about to drop the column `branchType` on the `MRRecord` table. All the data in the column will be lost.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ImpactFactor" ADD VALUE 'COMPATIBILITY';
ALTER TYPE "ImpactFactor" ADD VALUE 'CONSISTENCY';

-- DropIndex
DROP INDEX "MRRecord_branchType_idx";

-- AlterTable
ALTER TABLE "MRRecord" DROP COLUMN "branchType",
ADD COLUMN     "branchIds" BIGINT[],
ADD COLUMN     "compatibilityImpact" TEXT,
ADD COLUMN     "consistencyImpact" TEXT;
