-- CreateTable
CREATE TABLE "syscall_detail" (
    "id" BIGSERIAL NOT NULL,
    "module" VARCHAR(100) NOT NULL,
    "syscall_name" VARCHAR(200) NOT NULL,
    "parameter" VARCHAR(500) NOT NULL,
    "parameter_desc" VARCHAR(1000),
    "parameter_option" VARCHAR(500),
    "module_owner" VARCHAR(100),
    "test_cases" TEXT[],
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "syscall_detail_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "syscall_support" (
    "syscall_detail_id" BIGINT NOT NULL,
    "version" VARCHAR(50) NOT NULL,
    "architecture" VARCHAR(20) NOT NULL,
    "support_level" VARCHAR(20) NOT NULL DEFAULT 'NONE',
    "remark" VARCHAR(1000),
    "updated_by" VARCHAR(100) NOT NULL DEFAULT 'admin',
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "syscall_support_pkey" PRIMARY KEY ("syscall_detail_id", "version", "architecture")
);

-- CreateIndex
CREATE INDEX "syscall_detail_module_idx" ON "syscall_detail"("module");

-- CreateIndex
CREATE INDEX "syscall_detail_syscall_name_idx" ON "syscall_detail"("syscall_name");

-- CreateIndex
CREATE INDEX "syscall_detail_parameter_idx" ON "syscall_detail"("parameter");

-- CreateIndex
CREATE INDEX "syscall_detail_parameter_option_idx" ON "syscall_detail"("parameter_option");

-- CreateIndex
CREATE INDEX "syscall_detail_module_owner_idx" ON "syscall_detail"("module_owner");

-- CreateIndex
CREATE INDEX "syscall_detail_created_at_idx" ON "syscall_detail"("created_at");

-- CreateIndex
CREATE INDEX "syscall_support_version_idx" ON "syscall_support"("version");

-- CreateIndex
CREATE INDEX "syscall_support_architecture_idx" ON "syscall_support"("architecture");

-- CreateIndex
CREATE INDEX "syscall_support_support_level_idx" ON "syscall_support"("support_level");

-- CreateIndex
CREATE INDEX "syscall_support_updated_by_idx" ON "syscall_support"("updated_by");

-- CreateIndex
CREATE INDEX "syscall_support_created_at_idx" ON "syscall_support"("created_at");

-- AddForeignKey
ALTER TABLE "syscall_support" ADD CONSTRAINT "syscall_support_syscall_detail_id_fkey" FOREIGN KEY ("syscall_detail_id") REFERENCES "syscall_detail"("id") ON DELETE CASCADE ON UPDATE CASCADE;
