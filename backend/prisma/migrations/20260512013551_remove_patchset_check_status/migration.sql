/*
  Warnings:

  - The values [MOUSE_PATCHSET_CHECKING,MOUSE_PATCHSET_CHECK_PASS,MOUSE_PATCHSET_CHECK_FAIL] on the enum `ReviewStatus` will be removed. If these variants are still used in the database, this will fail.
  - You are about to drop the column `patchCheckFailReason` on the `MRRecord` table. All the data in the column will be lost.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "ReviewStatus_new" AS ENUM ('PENDING', 'MOUSE_REVIEW_APPROVED', 'MOUSE_REVIEW_REJECTED', 'REVIEW_WITH_MOUSE_ONLY', 'MOUSE_WAIT_RELEASE', 'MOUSE_RELEASE_REJECTED', 'MOUSE_RELEASE_APPROVED', 'MOUSE_RELEASE_PARTIAL_APPROVED', 'COMMERCIAL_PENDING', 'COMMERCIAL_REVIEW_APPROVED', 'COMMERCIAL_REVIEW_REJECTED', 'COMMERCIAL_REVIEW_PARTIAL_APPROVED', 'COMMERCIAL_MOUSE_WAIT_RELEASE', 'COMMERCIAL_MOUSE_RELEASE_REJECTED', 'COMMERCIAL_MOUSE_RELEASE_APPROVED', 'COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED', 'ARCHIVED');
ALTER TABLE "MRRecord" ALTER COLUMN "reviewStatus" DROP DEFAULT;
ALTER TABLE "ReviewRecord" ALTER COLUMN "status" DROP DEFAULT;
ALTER TABLE "MRRecord" ALTER COLUMN "reviewStatus" TYPE "ReviewStatus_new" USING ("reviewStatus"::text::"ReviewStatus_new");
ALTER TABLE "ReviewRecord" ALTER COLUMN "status" TYPE "ReviewStatus_new" USING ("status"::text::"ReviewStatus_new");
ALTER TYPE "ReviewStatus" RENAME TO "ReviewStatus_old";
ALTER TYPE "ReviewStatus_new" RENAME TO "ReviewStatus";
DROP TYPE "ReviewStatus_old";
ALTER TABLE "MRRecord" ALTER COLUMN "reviewStatus" SET DEFAULT 'PENDING';
ALTER TABLE "ReviewRecord" ALTER COLUMN "status" SET DEFAULT 'PENDING';
COMMIT;

-- AlterTable
ALTER TABLE "MRRecord" DROP COLUMN "patchCheckFailReason";
