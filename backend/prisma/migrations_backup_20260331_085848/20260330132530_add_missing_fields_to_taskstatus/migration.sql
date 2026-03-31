-- AlterTable
ALTER TABLE "tasks" ADD COLUMN     "creator_id" TEXT,
ADD COLUMN     "creator_name" TEXT,
ADD COLUMN     "schedule_date" TIMESTAMP(3),
ADD COLUMN     "started_at" TIMESTAMP(3),
ADD COLUMN     "test_results" JSONB,
ADD COLUMN     "test_strategy" JSONB;
