-- CreateTable
CREATE TABLE "review_schedule" (
    "id" BIGSERIAL NOT NULL,
    "scheduleDate" DATE NOT NULL,
    "isRoutineReview" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "branchIds" BIGINT[],
    "projectManager" TEXT[],
    "platformPm" TEXT[],
    "se" TEXT[],
    "securitySe" TEXT[],
    "tes" TEXT[],

    CONSTRAINT "review_schedule_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "review_schedule_scheduleDate_key" ON "review_schedule"("scheduleDate");

-- CreateIndex
CREATE INDEX "review_schedule_scheduleDate_idx" ON "review_schedule"("scheduleDate");

-- CreateIndex
CREATE INDEX "review_schedule_isRoutineReview_idx" ON "review_schedule"("isRoutineReview");
