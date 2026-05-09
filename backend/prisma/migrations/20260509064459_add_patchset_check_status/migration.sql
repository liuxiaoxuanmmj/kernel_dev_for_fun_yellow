/*
  Warnings:

  - The primary key for the `paper_to_tag` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `papertag` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - Made the column `color` on table `papertag` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "ReviewStatus" ADD VALUE 'MOUSE_PATCHSET_CHECKING';
ALTER TYPE "ReviewStatus" ADD VALUE 'MOUSE_PATCHSET_CHECK_PASS';
ALTER TYPE "ReviewStatus" ADD VALUE 'MOUSE_PATCHSET_CHECK_FAIL';

-- DropForeignKey
ALTER TABLE "issues" DROP CONSTRAINT "issues_assignee_id_fkey";

-- DropForeignKey
ALTER TABLE "paper_to_tag" DROP CONSTRAINT "paper_to_tag_tag_id_fkey";

-- DropIndex
DROP INDEX "paper_to_tag_paper_id_idx";

-- DropIndex
DROP INDEX "paper_to_tag_tag_id_idx";

-- AlterTable
ALTER TABLE "MRRecord" ADD COLUMN     "patchCheckFailReason" TEXT;

-- AlterTable
ALTER TABLE "issues" ALTER COLUMN "assignee_id" DROP NOT NULL;

-- AlterTable
ALTER TABLE "paper" ALTER COLUMN "created_by" SET DATA TYPE TEXT;

-- AlterTable
ALTER TABLE "paper_to_tag" DROP CONSTRAINT "paper_to_tag_pkey",
ALTER COLUMN "tag_id" SET DATA TYPE TEXT,
ADD CONSTRAINT "paper_to_tag_pkey" PRIMARY KEY ("paper_id", "tag_id");

-- AlterTable
ALTER TABLE "papertag" DROP CONSTRAINT "papertag_pkey",
ALTER COLUMN "id" SET DATA TYPE TEXT,
ALTER COLUMN "color" SET NOT NULL,
ADD CONSTRAINT "papertag_pkey" PRIMARY KEY ("id");

-- CreateIndex
CREATE INDEX "paper_to_attachment_attachment_name_idx" ON "paper_to_attachment"("attachment_name");

-- AddForeignKey
ALTER TABLE "issues" ADD CONSTRAINT "issues_assignee_id_fkey" FOREIGN KEY ("assignee_id") REFERENCES "User"("email") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "paper_to_tag" ADD CONSTRAINT "paper_to_tag_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "papertag"("id") ON DELETE CASCADE ON UPDATE CASCADE;
