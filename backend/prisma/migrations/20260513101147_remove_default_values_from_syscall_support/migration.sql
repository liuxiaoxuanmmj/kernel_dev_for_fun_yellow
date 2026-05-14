-- AlterTable
ALTER TABLE "syscall_support" ALTER COLUMN "support_level" DROP NOT NULL,
ALTER COLUMN "support_level" DROP DEFAULT,
ALTER COLUMN "is_supported" DROP NOT NULL,
ALTER COLUMN "is_supported" DROP DEFAULT;
