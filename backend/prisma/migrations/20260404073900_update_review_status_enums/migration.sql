-- Update ReviewStatus enum values

-- Drop defaults before altering enum-dependent columns
ALTER TABLE "MRRecord" ALTER COLUMN "reviewStatus" DROP DEFAULT;
ALTER TABLE "ReviewRecord" ALTER COLUMN "status" DROP DEFAULT;

-- Create new enum with updated and additional values
CREATE TYPE "ReviewStatus_new" AS ENUM ('PENDING', 'MOUSE_REVIEW_APPROVED', 'MOUSE_REVIEW_REJECTED', 'REVIEW_WITH_MOUSE_ONLY', 'MOUSE_WAIT_RELEASE', 'MOUSE_RELEASE_REJECTED', 'MOUSE_RELEASE_APPROVED', 'MOUSE_RELEASE_PARTIAL_APPROVED', 'COMMERCIAL_PENDING', 'COMMERCIAL_REVIEW_APPROVED', 'COMMERCIAL_REVIEW_REJECTED', 'COMMERCIAL_REVIEW_PARTIAL_APPROVED', 'COMMERCIAL_MOUSE_WAIT_RELEASE', 'COMMERCIAL_MOUSE_RELEASE_REJECTED', 'COMMERCIAL_MOUSE_RELEASE_APPROVED', 'COMMERCIAL_MOUSE_RELEASE_PARTIAL_APPROVED', 'ARCHIVED');

-- Alter columns to use the new enum
ALTER TABLE "MRRecord" ALTER COLUMN "reviewStatus" TYPE "ReviewStatus_new" USING ("reviewStatus"::text::"ReviewStatus_new");
ALTER TABLE "ReviewRecord" ALTER COLUMN "status" TYPE "ReviewStatus_new" USING ("status"::text::"ReviewStatus_new");

-- Restore defaults
ALTER TABLE "MRRecord" ALTER COLUMN "reviewStatus" SET DEFAULT 'PENDING';
ALTER TABLE "ReviewRecord" ALTER COLUMN "status" SET DEFAULT 'PENDING';

-- Replace old enum with new one
ALTER TYPE "ReviewStatus" RENAME TO "ReviewStatus_old";
ALTER TYPE "ReviewStatus_new" RENAME TO "ReviewStatus";
DROP TYPE "ReviewStatus_old";
