/*
  Warnings:

  - The values [FULL,PARTIAL,NONE] on the enum `SupportLevel` will be removed.
    Existing data will be migrated: FULL->CONSISTENT, PARTIAL->DIFFERENT, NONE->UNSUPPORTED

*/

-- AlterEnum: migrate existing SupportLevel values
BEGIN;
CREATE TYPE "SupportLevel_new" AS ENUM ('CONSISTENT', 'DIFFERENT', 'UNSUPPORTED');
ALTER TABLE "syscall_support" ALTER COLUMN "support_level" DROP DEFAULT;
ALTER TABLE "syscall_support" ALTER COLUMN "support_level" TYPE "SupportLevel_new" USING (
  CASE
    WHEN "support_level"::text = 'FULL' THEN 'CONSISTENT'
    WHEN "support_level"::text = 'PARTIAL' THEN 'DIFFERENT'
    WHEN "support_level"::text = 'NONE' THEN 'UNSUPPORTED'
    ELSE 'UNSUPPORTED'
  END::"SupportLevel_new"
);
ALTER TYPE "SupportLevel" RENAME TO "SupportLevel_old";
ALTER TYPE "SupportLevel_new" RENAME TO "SupportLevel";
DROP TYPE "SupportLevel_old";
ALTER TABLE "syscall_support" ALTER COLUMN "support_level" SET DEFAULT 'UNSUPPORTED';
COMMIT;

-- AlterTable: add syscall_id to syscall_detail
ALTER TABLE "syscall_detail" ADD COLUMN     "syscall_id" TEXT;

-- AlterTable: add is_supported and difference_desc to syscall_support
ALTER TABLE "syscall_support" ADD COLUMN     "difference_desc" TEXT,
ADD COLUMN     "is_supported" BOOLEAN NOT NULL DEFAULT true;

-- Migrate is_supported based on existing support_level
UPDATE "syscall_support" SET "is_supported" = (CASE
  WHEN "support_level" = 'UNSUPPORTED' THEN false
  ELSE true
END);
