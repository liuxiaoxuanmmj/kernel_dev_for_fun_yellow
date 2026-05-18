/*
  Warnings:

  - Made the column `family_id` on table `issue_group` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterTable
ALTER TABLE "issue_group" ALTER COLUMN "family_id" SET NOT NULL,
ALTER COLUMN "updated_at" DROP DEFAULT;
