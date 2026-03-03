/*
  Warnings:

  - You are about to drop the `MRType` table. If the table is not empty, all the data it contains will be lost.
  - You are about to drop the `MRTypeRelation` table. If the table is not empty, all the data it contains will be lost.

*/
-- CreateEnum
CREATE TYPE "MrType" AS ENUM ('PERFORMANCE_OPTIMIZATION', 'POWER_OPTIMIZATION', 'FEATURE_COMPLETION', 'BUGFIX', 'OTHER');

-- DropForeignKey
ALTER TABLE "MRTypeRelation" DROP CONSTRAINT "MRTypeRelation_mrRecordId_fkey";

-- DropForeignKey
ALTER TABLE "MRTypeRelation" DROP CONSTRAINT "MRTypeRelation_mrTypeId_fkey";

-- AlterTable
ALTER TABLE "MRRecord" ADD COLUMN     "mrTypes" "MrType"[];

-- DropTable
DROP TABLE "MRType";

-- DropTable
DROP TABLE "MRTypeRelation";
