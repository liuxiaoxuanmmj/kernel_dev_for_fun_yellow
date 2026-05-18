-- AlterTable
ALTER TABLE "issue_group" ALTER COLUMN "family_id" DROP NOT NULL,
ALTER COLUMN "family_id" SET DATA TYPE TEXT;

-- AlterTable
ALTER TABLE "issues" ALTER COLUMN "family" SET DATA TYPE BIGINT;

-- AddForeignKey
ALTER TABLE "issues" ADD CONSTRAINT "issues_family_fkey" FOREIGN KEY ("family") REFERENCES "issue_group"("id") ON DELETE SET NULL ON UPDATE CASCADE;
