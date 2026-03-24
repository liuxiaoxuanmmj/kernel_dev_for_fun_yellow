-- DropIndex
DROP INDEX IF EXISTS "ReviewRecord_mrRecordId_branchType_key";

-- CreateIndex
CREATE UNIQUE INDEX "ReviewRecord_mrRecordId_branchId_key" ON "ReviewRecord"("mrRecordId", "branchId");
