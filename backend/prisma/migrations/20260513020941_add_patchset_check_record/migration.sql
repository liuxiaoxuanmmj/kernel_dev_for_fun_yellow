-- CreateTable
CREATE TABLE "PatchsetCheckRecord" (
    "id" BIGSERIAL NOT NULL,
    "mrRecordId" BIGINT NOT NULL,
    "success" BOOLEAN NOT NULL,
    "reason" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PatchsetCheckRecord_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "PatchsetCheckRecord_mrRecordId_idx" ON "PatchsetCheckRecord"("mrRecordId");

-- CreateIndex
CREATE INDEX "PatchsetCheckRecord_success_idx" ON "PatchsetCheckRecord"("success");

-- CreateIndex
CREATE INDEX "PatchsetCheckRecord_createdAt_idx" ON "PatchsetCheckRecord"("createdAt");

-- AddForeignKey
ALTER TABLE "PatchsetCheckRecord" ADD CONSTRAINT "PatchsetCheckRecord_mrRecordId_fkey" FOREIGN KEY ("mrRecordId") REFERENCES "MRRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;
