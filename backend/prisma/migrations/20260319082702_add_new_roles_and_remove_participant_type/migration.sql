/*
  Warnings:

  - Changed the type of `participantType` on the `review_schedule_participant` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "Role" ADD VALUE 'PROJECT_MANAGER';
ALTER TYPE "Role" ADD VALUE 'COMMERCIAL_REVIEW_SE';
ALTER TYPE "Role" ADD VALUE 'PLATFORM_PM';
ALTER TYPE "Role" ADD VALUE 'SECURITY_SE';
ALTER TYPE "Role" ADD VALUE 'TSE';

-- AlterTable
ALTER TABLE "review_schedule_participant" DROP COLUMN "participantType",
ADD COLUMN     "participantType" "Role" NOT NULL;

-- DropEnum
DROP TYPE "ParticipantType";

-- CreateIndex
CREATE INDEX "review_schedule_participant_participantType_idx" ON "review_schedule_participant"("participantType");

-- CreateIndex
CREATE UNIQUE INDEX "review_schedule_participant_scheduleId_userEmail_participan_key" ON "review_schedule_participant"("scheduleId", "userEmail", "participantType");
