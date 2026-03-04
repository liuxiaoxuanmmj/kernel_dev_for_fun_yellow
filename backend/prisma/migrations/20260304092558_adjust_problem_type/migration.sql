/*
  Warnings:

  - The values [PENETRATION,STABILITY,PERFORMANCE,CONSISTENCY] on the enum `ProblemType` will be removed. If these variants are still used in the database, this will fail.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "ProblemType_new" AS ENUM ('TWO_C_BETA', 'WEEKLY_MUST_FIX', 'MAIN_BRANCH', 'OTHER');
ALTER TYPE "ProblemType" RENAME TO "ProblemType_old";
ALTER TYPE "ProblemType_new" RENAME TO "ProblemType";
DROP TYPE "ProblemType_old";
COMMIT;
