/*
  Warnings:

  - You are about to drop the column `platformPm` on the `review_schedule` table. All the data in the column will be lost.
  - You are about to drop the column `projectManager` on the `review_schedule` table. All the data in the column will be lost.
  - You are about to drop the column `se` on the `review_schedule` table. All the data in the column will be lost.
  - You are about to drop the column `securitySe` on the `review_schedule` table. All the data in the column will be lost.
  - You are about to drop the column `tes` on the `review_schedule` table. All the data in the column will be lost.

*/
-- CreateEnum
CREATE TYPE "ParticipantType" AS ENUM ('PROJECT_MANAGER', 'PLATFORM_PM', 'SE', 'SECURITY_SE', 'TSE');

-- AlterTable
ALTER TABLE "review_schedule" DROP COLUMN "platformPm",
DROP COLUMN "projectManager",
DROP COLUMN "se",
DROP COLUMN "securitySe",
DROP COLUMN "tes";

-- CreateTable
CREATE TABLE "review_schedule_participant" (
    "id" BIGSERIAL NOT NULL,
    "scheduleId" BIGINT NOT NULL,
    "userEmail" TEXT NOT NULL,
    "participantType" "ParticipantType" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "review_schedule_participant_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "review_schedule_participant_scheduleId_idx" ON "review_schedule_participant"("scheduleId");

-- CreateIndex
CREATE INDEX "review_schedule_participant_userEmail_idx" ON "review_schedule_participant"("userEmail");

-- CreateIndex
CREATE INDEX "review_schedule_participant_participantType_idx" ON "review_schedule_participant"("participantType");

-- CreateIndex
CREATE UNIQUE INDEX "review_schedule_participant_scheduleId_userEmail_participan_key" ON "review_schedule_participant"("scheduleId", "userEmail", "participantType");

-- AddForeignKey
ALTER TABLE "review_schedule_participant" ADD CONSTRAINT "review_schedule_participant_scheduleId_fkey" FOREIGN KEY ("scheduleId") REFERENCES "review_schedule"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "review_schedule_participant" ADD CONSTRAINT "review_schedule_participant_userEmail_fkey" FOREIGN KEY ("userEmail") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;
