-- CreateTable
CREATE TABLE "compat_test_result" (
    "id" BIGSERIAL NOT NULL,
    "syscall_support_id" BIGINT NOT NULL,
    "test_case_id" BIGINT NOT NULL,
    "device_id" BIGINT NOT NULL,
    "assignee_id" TEXT,
    "actual_result" "TestResultType",
    "expect_result" "TestResultType",
    "log_content" TEXT,
    "conclusion" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "compat_test_result_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "compat_test_result_syscall_support_id_idx" ON "compat_test_result"("syscall_support_id");

-- CreateIndex
CREATE INDEX "compat_test_result_test_case_id_idx" ON "compat_test_result"("test_case_id");

-- CreateIndex
CREATE INDEX "compat_test_result_device_id_idx" ON "compat_test_result"("device_id");

-- CreateIndex
CREATE INDEX "compat_test_result_assignee_id_idx" ON "compat_test_result"("assignee_id");

-- CreateIndex
CREATE INDEX "compat_test_result_created_at_idx" ON "compat_test_result"("created_at");

-- CreateIndex
CREATE UNIQUE INDEX "compat_test_result_syscall_support_id_test_case_id_key" ON "compat_test_result"("syscall_support_id", "test_case_id");

-- AddForeignKey
ALTER TABLE "compat_test_result" ADD CONSTRAINT "compat_test_result_syscall_support_id_fkey" FOREIGN KEY ("syscall_support_id") REFERENCES "syscall_support"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "compat_test_result" ADD CONSTRAINT "compat_test_result_test_case_id_fkey" FOREIGN KEY ("test_case_id") REFERENCES "test_case"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "compat_test_result" ADD CONSTRAINT "compat_test_result_device_id_fkey" FOREIGN KEY ("device_id") REFERENCES "device"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "compat_test_result" ADD CONSTRAINT "compat_test_result_assignee_id_fkey" FOREIGN KEY ("assignee_id") REFERENCES "User"("email") ON DELETE SET NULL ON UPDATE CASCADE;
