-- CreateTable
CREATE TABLE "file_analysis" (
    "id" BIGSERIAL NOT NULL,
    "file_name" TEXT NOT NULL,
    "file_path" TEXT NOT NULL,
    "file_size" BIGINT NOT NULL,
    "file_hash" TEXT NOT NULL,
    "tables" JSONB NOT NULL DEFAULT '[]',
    "table_count" INTEGER NOT NULL DEFAULT 0,
    "record_count" BIGINT NOT NULL DEFAULT 0,
    "analysis_result" JSONB,
    "error_message" TEXT,
    "uploaded_by" TEXT NOT NULL,
    "analyzed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "file_analysis_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "file_analysis_uploaded_by_idx" ON "file_analysis"("uploaded_by");

-- CreateIndex
CREATE INDEX "file_analysis_created_at_idx" ON "file_analysis"("created_at");

-- CreateIndex
CREATE INDEX "file_analysis_file_hash_idx" ON "file_analysis"("file_hash");

-- AddForeignKey
ALTER TABLE "file_analysis" ADD CONSTRAINT "file_analysis_uploaded_by_fkey" FOREIGN KEY ("uploaded_by") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;
