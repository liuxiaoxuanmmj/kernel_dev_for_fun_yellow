-- CreateEnum
CREATE TYPE "CoverageScope" AS ENUM ('FULL_SCOPE', 'SYSTEM_MEMBERS_ONLY');

-- AlterTable (使用正确的表名大小写)
ALTER TABLE "Version" ADD COLUMN "coverage_scope" "CoverageScope" NOT NULL DEFAULT 'SYSTEM_MEMBERS_ONLY';
