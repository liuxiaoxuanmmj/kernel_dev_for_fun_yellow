-- CreateEnum
DO $$ BEGIN
    CREATE TYPE "TestTypeLevel1" AS ENUM ('FUNCTIONAL', 'PERFORMANCE', 'STABILITY', 'COMPATIBILITY', 'RELIABILITY', 'SECURITY');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
    CREATE TYPE "TestTypeLevel2" AS ENUM ('KERNEL_FUNC', 'SYSTEM_FUNC', 'MICRO_PERF', 'SYSTEM_PERF', 'KERNEL_STABILITY', 'SYSTEM_STABILITY', 'COMPAT_OPEN_SOURCE', 'HMKCTS', 'APP_COMPAT', 'RHONGMENG', 'SYZKALLER', 'DT_FUZZ', 'TRINITY', 'COCCINELLE');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- CreateEnum
DO $$ BEGIN
    CREATE TYPE "FeedbackOperationType" AS ENUM ('CREATE', 'UPDATE', 'CLAIM', 'MERGE', 'REJECT', 'CLOSE', 'REOPEN');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- AlterEnum (FeedbackStatus)
DO $$ BEGIN
    ALTER TYPE "FeedbackStatus" ADD VALUE 'MERGED';
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- AlterEnum (IssueType)
DO $$ BEGIN
    ALTER TYPE "IssueType" ADD VALUE 'PANIC';
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TYPE "IssueType" ADD VALUE 'FSCK';
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
    ALTER TYPE "IssueType" ADD VALUE 'CONSISTENCY';
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- DropForeignKey
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '_IssueToProblemTag_A_fkey') THEN
        ALTER TABLE "_IssueToProblemTag" DROP CONSTRAINT "_IssueToProblemTag_A_fkey";
    END IF;
END $$;

DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '_IssueToProblemTag_B_fkey') THEN
        ALTER TABLE "_IssueToProblemTag" DROP CONSTRAINT "_IssueToProblemTag_B_fkey";
    END IF;
END $$;

-- AlterTable (PerformanceTestResult)
ALTER TABLE "PerformanceTestResult" ADD COLUMN IF NOT EXISTS "baseline_value" DOUBLE PRECISION;
ALTER TABLE "PerformanceTestResult" ADD COLUMN IF NOT EXISTS "value" DOUBLE PRECISION;

-- AlterTable (feedback)
ALTER TABLE "feedback" DROP COLUMN IF EXISTS "title";
ALTER TABLE "feedback" ADD COLUMN IF NOT EXISTS "claimed_at" TIMESTAMP(3);
ALTER TABLE "feedback" ADD COLUMN IF NOT EXISTS "claimed_by" TEXT;
ALTER TABLE "feedback" ADD COLUMN IF NOT EXISTS "close_description" TEXT;
ALTER TABLE "feedback" ADD COLUMN IF NOT EXISTS "close_mr_link" VARCHAR(500);
ALTER TABLE "feedback" ADD COLUMN IF NOT EXISTS "closed_at" TIMESTAMP(3);
ALTER TABLE "feedback" ADD COLUMN IF NOT EXISTS "closed_by" TEXT;
ALTER TABLE "feedback" ADD COLUMN IF NOT EXISTS "merge_note" TEXT;
ALTER TABLE "feedback" ADD COLUMN IF NOT EXISTS "merged_at" TIMESTAMP(3);
ALTER TABLE "feedback" ADD COLUMN IF NOT EXISTS "merged_by" TEXT;
ALTER TABLE "feedback" ADD COLUMN IF NOT EXISTS "merged_to_id" BIGINT;
ALTER TABLE "feedback" ADD COLUMN IF NOT EXISTS "reject_reason" TEXT;
ALTER TABLE "feedback" ADD COLUMN IF NOT EXISTS "rejected_at" TIMESTAMP(3);
ALTER TABLE "feedback" ADD COLUMN IF NOT EXISTS "rejected_by" TEXT;

-- 先修改feedback.module列的类型，然后再删除FeedbackModule枚举
ALTER TABLE "feedback" ALTER COLUMN "module" TYPE VARCHAR(100) USING "module"::text;

-- AlterTable (issues)
ALTER TABLE "issues" ALTER COLUMN "tags" DROP DEFAULT;
ALTER TABLE "issues" ALTER COLUMN "r_version" DROP DEFAULT;
ALTER TABLE "issues" ALTER COLUMN "b_version" DROP DEFAULT;

-- DropTable
DROP TABLE IF EXISTS "_IssueToProblemTag";

-- DropEnum
DROP TYPE IF EXISTS "FeedbackModule";

-- CreateTable (test_category)
CREATE TABLE IF NOT EXISTS "test_category" (
    "id" BIGSERIAL NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "test_category_pkey" PRIMARY KEY ("id")
);

-- CreateTable (test_sub_category)
CREATE TABLE IF NOT EXISTS "test_sub_category" (
    "id" BIGSERIAL NOT NULL,
    "category_id" BIGINT NOT NULL,
    "test_type" "TestType" NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "items" JSONB NOT NULL DEFAULT '[]',
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "test_sub_category_pkey" PRIMARY KEY ("id")
);

-- CreateTable (feedback_module_config)
CREATE TABLE IF NOT EXISTS "feedback_module_config" (
    "id" BIGSERIAL NOT NULL,
    "name" VARCHAR(100) NOT NULL,
    "description" TEXT,
    "feedback_count" INTEGER NOT NULL DEFAULT 0,
    "is_enabled" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "feedback_module_config_pkey" PRIMARY KEY ("id")
);

-- CreateTable (feedback_module_owner)
CREATE TABLE IF NOT EXISTS "feedback_module_owner" (
    "id" BIGSERIAL NOT NULL,
    "module_id" BIGINT NOT NULL,
    "user_email" TEXT NOT NULL,
    "is_primary" BOOLEAN NOT NULL DEFAULT false,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "feedback_module_owner_pkey" PRIMARY KEY ("id")
);

-- CreateTable (feedback_operation_log)
CREATE TABLE IF NOT EXISTS "feedback_operation_log" (
    "id" BIGSERIAL NOT NULL,
    "feedback_id" BIGINT NOT NULL,
    "operation_type" "FeedbackOperationType" NOT NULL,
    "operator" TEXT NOT NULL,
    "operation_note" TEXT,
    "old_value" TEXT,
    "new_value" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "feedback_operation_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable (_IssueProblemTags)
CREATE TABLE IF NOT EXISTS "_IssueProblemTags" (
    "A" BIGINT NOT NULL,
    "B" BIGINT NOT NULL
);

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'test_category_code_key') THEN
        CREATE UNIQUE INDEX "test_category_code_key" ON "test_category"("code");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'test_sub_category_test_type_key') THEN
        CREATE UNIQUE INDEX "test_sub_category_test_type_key" ON "test_sub_category"("test_type");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'test_sub_category_code_key') THEN
        CREATE UNIQUE INDEX "test_sub_category_code_key" ON "test_sub_category"("code");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'test_sub_category_category_id_idx') THEN
        CREATE INDEX "test_sub_category_category_id_idx" ON "test_sub_category"("category_id");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'feedback_module_config_is_enabled_idx') THEN
        CREATE INDEX "feedback_module_config_is_enabled_idx" ON "feedback_module_config"("is_enabled");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'feedback_module_config_feedback_count_idx') THEN
        CREATE INDEX "feedback_module_config_feedback_count_idx" ON "feedback_module_config"("feedback_count");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'feedback_module_config_name_key') THEN
        CREATE UNIQUE INDEX "feedback_module_config_name_key" ON "feedback_module_config"("name");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'feedback_module_owner_module_id_idx') THEN
        CREATE INDEX "feedback_module_owner_module_id_idx" ON "feedback_module_owner"("module_id");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'feedback_module_owner_user_email_idx') THEN
        CREATE INDEX "feedback_module_owner_user_email_idx" ON "feedback_module_owner"("user_email");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'feedback_module_owner_module_id_user_email_key') THEN
        CREATE UNIQUE INDEX "feedback_module_owner_module_id_user_email_key" ON "feedback_module_owner"("module_id", "user_email");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'feedback_operation_log_feedback_id_idx') THEN
        CREATE INDEX "feedback_operation_log_feedback_id_idx" ON "feedback_operation_log"("feedback_id");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'feedback_operation_log_operation_type_idx') THEN
        CREATE INDEX "feedback_operation_log_operation_type_idx" ON "feedback_operation_log"("operation_type");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'feedback_operation_log_created_at_idx') THEN
        CREATE INDEX "feedback_operation_log_created_at_idx" ON "feedback_operation_log"("created_at");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = '_IssueProblemTags_AB_unique') THEN
        CREATE UNIQUE INDEX "_IssueProblemTags_AB_unique" ON "_IssueProblemTags"("A", "B");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = '_IssueProblemTags_B_index') THEN
        CREATE INDEX "_IssueProblemTags_B_index" ON "_IssueProblemTags"("B");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'feedback_module_idx') THEN
        CREATE INDEX "feedback_module_idx" ON "feedback"("module");
    END IF;
END $$;

-- CreateIndex
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'feedback_merged_to_id_idx') THEN
        CREATE INDEX "feedback_merged_to_id_idx" ON "feedback"("merged_to_id");
    END IF;
END $$;

-- AddForeignKey
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'test_sub_category_category_id_fkey') THEN
        ALTER TABLE "test_sub_category" ADD CONSTRAINT "test_sub_category_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "test_category"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'feedback_merged_by_fkey') THEN
        ALTER TABLE "feedback" ADD CONSTRAINT "feedback_merged_by_fkey" FOREIGN KEY ("merged_by") REFERENCES "User"("email") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'feedback_closed_by_fkey') THEN
        ALTER TABLE "feedback" ADD CONSTRAINT "feedback_closed_by_fkey" FOREIGN KEY ("closed_by") REFERENCES "User"("email") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'feedback_rejected_by_fkey') THEN
        ALTER TABLE "feedback" ADD CONSTRAINT "feedback_rejected_by_fkey" FOREIGN KEY ("rejected_by") REFERENCES "User"("email") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'feedback_claimed_by_fkey') THEN
        ALTER TABLE "feedback" ADD CONSTRAINT "feedback_claimed_by_fkey" FOREIGN KEY ("claimed_by") REFERENCES "User"("email") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'feedback_merged_to_id_fkey') THEN
        ALTER TABLE "feedback" ADD CONSTRAINT "feedback_merged_to_id_fkey" FOREIGN KEY ("merged_to_id") REFERENCES "feedback"("id") ON DELETE SET NULL ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'feedback_module_owner_module_id_fkey') THEN
        ALTER TABLE "feedback_module_owner" ADD CONSTRAINT "feedback_module_owner_module_id_fkey" FOREIGN KEY ("module_id") REFERENCES "feedback_module_config"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'feedback_module_owner_user_email_fkey') THEN
        ALTER TABLE "feedback_module_owner" ADD CONSTRAINT "feedback_module_owner_user_email_fkey" FOREIGN KEY ("user_email") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'feedback_operation_log_feedback_id_fkey') THEN
        ALTER TABLE "feedback_operation_log" ADD CONSTRAINT "feedback_operation_log_feedback_id_fkey" FOREIGN KEY ("feedback_id") REFERENCES "feedback"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'feedback_operation_log_operator_fkey') THEN
        ALTER TABLE "feedback_operation_log" ADD CONSTRAINT "feedback_operation_log_operator_fkey" FOREIGN KEY ("operator") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '_IssueProblemTags_A_fkey') THEN
        ALTER TABLE "_IssueProblemTags" ADD CONSTRAINT "_IssueProblemTags_A_fkey" FOREIGN KEY ("A") REFERENCES "issues"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;

-- AddForeignKey
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = '_IssueProblemTags_B_fkey') THEN
        ALTER TABLE "_IssueProblemTags" ADD CONSTRAINT "_IssueProblemTags_B_fkey" FOREIGN KEY ("B") REFERENCES "ProblemTag"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
