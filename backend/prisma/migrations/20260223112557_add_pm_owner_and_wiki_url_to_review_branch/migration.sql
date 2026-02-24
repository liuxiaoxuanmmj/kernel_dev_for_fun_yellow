-- AlterTable
ALTER TABLE "ReviewBranch" ADD COLUMN     "pmOwnerId" TEXT,
ADD COLUMN     "wikiUrl" TEXT;

-- AddForeignKey
ALTER TABLE "ReviewBranch" ADD CONSTRAINT "ReviewBranch_pmOwnerId_fkey" FOREIGN KEY ("pmOwnerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
