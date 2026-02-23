/*
  Warnings:

  - The values [HIONE] on the enum `BranchType` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `arNumbers` on the `MRRecord` table. All the data in the column will be lost.
  - You are about to drop the column `dtsNumbers` on the `MRRecord` table. All the data in the column will be lost.
  - The `mrType` column on the `MRRecord` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - A unique constraint covering the columns `[id]` on the table `User` will be added. If there are existing duplicate values, this will fail.
  - Changed the type of `buildType` on the `BuildTask` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `testType` on the `TestResult` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "BranchType_new" AS ENUM ('HIONE_DEV', 'HIONE_MAIN', 'COMMERCIAL');
ALTER TABLE "BuildTask" ALTER COLUMN "buildType" TYPE "BranchType_new" USING ("buildType"::text::"BranchType_new");
ALTER TABLE "ReviewBranch" ALTER COLUMN "type" TYPE "BranchType_new" USING ("type"::text::"BranchType_new");
ALTER TABLE "MRRecord" ALTER COLUMN "mrType" TYPE "BranchType_new"[] USING ("mrType"::text::"BranchType_new"[]);
ALTER TABLE "TestResult" ALTER COLUMN "testType" TYPE "BranchType_new" USING ("testType"::text::"BranchType_new");
ALTER TYPE "BranchType" RENAME TO "BranchType_old";
ALTER TYPE "BranchType_new" RENAME TO "BranchType";
DROP TYPE "BranchType_old";
COMMIT;

-- AlterTable
ALTER TABLE "BuildTask" DROP COLUMN "buildType",
ADD COLUMN     "buildType" "BranchType" NOT NULL;

-- AlterTable
ALTER TABLE "MRRecord" DROP COLUMN "arNumbers",
DROP COLUMN "dtsNumbers",
ADD COLUMN     "ar_or_dts_Numbers" TEXT[],
DROP COLUMN "mrType",
ADD COLUMN     "mrType" "BranchType"[];

-- AlterTable
ALTER TABLE "TestResult" DROP COLUMN "testType",
ADD COLUMN     "testType" "BranchType" NOT NULL;

-- DropEnum
DROP TYPE "MRType";

-- CreateIndex
CREATE INDEX "BuildTask_buildType_idx" ON "BuildTask"("buildType");

-- CreateIndex
CREATE INDEX "MRRecord_mrType_idx" ON "MRRecord"("mrType");

-- CreateIndex
CREATE INDEX "TestResult_testType_idx" ON "TestResult"("testType");

-- CreateIndex
CREATE UNIQUE INDEX "User_id_key" ON "User"("id");
