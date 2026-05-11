/*
  Warnings:

  - The primary key for the `syscall_support` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The `support_level` column on the `syscall_support` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - A unique constraint covering the columns `[syscall_detail_id,version,architecture]` on the table `syscall_support` will be added. If there are existing duplicate values, this will fail.

*/
-- CreateEnum
CREATE TYPE "SupportLevel" AS ENUM ('FULL', 'PARTIAL', 'NONE');

-- DropIndex
DROP INDEX "syscall_detail_created_at_idx";

-- DropIndex
DROP INDEX "syscall_detail_module_owner_idx";

-- DropIndex
DROP INDEX "syscall_detail_parameter_idx";

-- DropIndex
DROP INDEX "syscall_detail_parameter_option_idx";

-- DropIndex
DROP INDEX "syscall_support_created_at_idx";

-- DropIndex
DROP INDEX "syscall_support_support_level_idx";

-- DropIndex
DROP INDEX "syscall_support_updated_by_idx";

-- AlterTable
ALTER TABLE "syscall_detail" ALTER COLUMN "module" SET DATA TYPE TEXT,
ALTER COLUMN "syscall_name" SET DATA TYPE TEXT,
ALTER COLUMN "parameter" SET DATA TYPE TEXT,
ALTER COLUMN "parameter_desc" SET DATA TYPE TEXT,
ALTER COLUMN "parameter_option" SET DATA TYPE TEXT,
ALTER COLUMN "module_owner" SET DATA TYPE TEXT,
ALTER COLUMN "test_cases" SET DEFAULT ARRAY[]::TEXT[];

-- AlterTable
ALTER TABLE "syscall_support" DROP CONSTRAINT "syscall_support_pkey",
ADD COLUMN     "id" BIGSERIAL NOT NULL,
ALTER COLUMN "version" SET DATA TYPE TEXT,
ALTER COLUMN "architecture" SET DATA TYPE TEXT,
DROP COLUMN "support_level",
ADD COLUMN     "support_level" "SupportLevel" NOT NULL DEFAULT 'NONE',
ALTER COLUMN "remark" SET DATA TYPE TEXT,
ALTER COLUMN "updated_by" DROP NOT NULL,
ALTER COLUMN "updated_by" DROP DEFAULT,
ALTER COLUMN "updated_by" SET DATA TYPE TEXT,
ADD CONSTRAINT "syscall_support_pkey" PRIMARY KEY ("id");

-- CreateIndex
CREATE INDEX "syscall_support_syscall_detail_id_idx" ON "syscall_support"("syscall_detail_id");

-- CreateIndex
CREATE UNIQUE INDEX "syscall_support_syscall_detail_id_version_architecture_key" ON "syscall_support"("syscall_detail_id", "version", "architecture");
