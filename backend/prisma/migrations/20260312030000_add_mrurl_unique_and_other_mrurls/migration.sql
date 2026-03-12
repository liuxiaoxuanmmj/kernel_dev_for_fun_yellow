-- AlterTable
ALTER TABLE "MRRecord" ADD COLUMN IF NOT EXISTS "otherMrUrls" TEXT[];

-- CreateIndex
CREATE UNIQUE INDEX IF NOT EXISTS "MRRecord_mrUrl_key" ON "MRRecord"("mrUrl");
