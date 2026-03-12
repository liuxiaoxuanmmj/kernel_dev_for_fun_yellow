/*
  Warnings:

  - The `otherMrUrls` column on the `MRRecord` table would be dropped and recreated. This will lead to data loss if there is data in the column.

*/
-- AlterEnum
ALTER TYPE "BranchType" ADD VALUE 'INTERNAL';

-- AlterTable
ALTER TABLE "MRRecord" DROP COLUMN "otherMrUrls",
ADD COLUMN     "otherMrUrls" JSONB;
