/*
  Warnings:

  - Added the required column `versionType` to the `TestResult` table without a default value. This is not possible if the table is not empty.
  - Changed the type of `testType` on the `TestResult` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterTable
ALTER TABLE "TestResult" ADD COLUMN     "deviceType" TEXT,
ADD COLUMN     "versionType" "BranchType" NOT NULL,
DROP COLUMN "testType",
ADD COLUMN     "testType" "TestType" NOT NULL;

-- CreateIndex
CREATE INDEX "TestResult_versionType_idx" ON "TestResult"("versionType");

-- CreateIndex
CREATE INDEX "TestResult_testType_idx" ON "TestResult"("testType");

-- CreateIndex
CREATE INDEX "TestResult_deviceType_idx" ON "TestResult"("deviceType");
