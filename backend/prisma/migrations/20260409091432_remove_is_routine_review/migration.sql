-- 删除 review_schedule 表的 isRoutineReview 列（如存在）
ALTER TABLE "review_schedule" DROP COLUMN IF EXISTS "isRoutineReview";
