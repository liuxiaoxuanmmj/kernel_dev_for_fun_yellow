-- CreateTable
CREATE TABLE "syscall_custom_field" (
    "id" BIGSERIAL NOT NULL,
    "field_name" VARCHAR(100) NOT NULL,
    "field_label" VARCHAR(100) NOT NULL,
    "created_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "syscall_custom_field_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "syscall_custom_field_value" (
    "id" BIGSERIAL NOT NULL,
    "syscall_detail_id" BIGINT NOT NULL,
    "field_id" BIGINT NOT NULL,
    "version" TEXT NOT NULL,
    "architecture" TEXT NOT NULL,
    "value" TEXT NOT NULL DEFAULT '',
    "updated_by" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "syscall_custom_field_value_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "syscall_custom_field_field_name_key" ON "syscall_custom_field"("field_name");

-- CreateIndex
CREATE INDEX "syscall_custom_field_value_syscall_detail_id_idx" ON "syscall_custom_field_value"("syscall_detail_id");

-- CreateIndex
CREATE INDEX "syscall_custom_field_value_field_id_idx" ON "syscall_custom_field_value"("field_id");

-- CreateIndex
CREATE INDEX "syscall_custom_field_value_version_idx" ON "syscall_custom_field_value"("version");

-- CreateIndex
CREATE INDEX "syscall_custom_field_value_architecture_idx" ON "syscall_custom_field_value"("architecture");

-- CreateIndex
CREATE UNIQUE INDEX "syscall_custom_field_value_syscall_detail_id_field_id_versi_key" ON "syscall_custom_field_value"("syscall_detail_id", "field_id", "version", "architecture");

-- AddForeignKey
ALTER TABLE "syscall_custom_field_value" ADD CONSTRAINT "syscall_custom_field_value_syscall_detail_id_fkey" FOREIGN KEY ("syscall_detail_id") REFERENCES "syscall_detail"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "syscall_custom_field_value" ADD CONSTRAINT "syscall_custom_field_value_field_id_fkey" FOREIGN KEY ("field_id") REFERENCES "syscall_custom_field"("id") ON DELETE CASCADE ON UPDATE CASCADE;
