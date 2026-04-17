-- 将version字段拆分为r_version和b_version
-- 1. 添加新字段
ALTER TABLE "issues" ADD COLUMN "r_version" TEXT NOT NULL DEFAULT '';
ALTER TABLE "issues" ADD COLUMN "b_version" TEXT NOT NULL DEFAULT '';

-- 2. 将现有version数据迁移到r_version
UPDATE "issues" SET "r_version" = "version" WHERE "version" IS NOT NULL;

-- 3. 删除旧的version字段和索引
DROP INDEX IF EXISTS "issues_version_idx";
DROP INDEX IF EXISTS "issues_version_planned_resolution_time_idx";
ALTER TABLE "issues" DROP COLUMN "version";

-- 4. 创建新索引
CREATE INDEX "issues_r_version_idx" ON "issues"("r_version");
CREATE INDEX "issues_b_version_idx" ON "issues"("b_version");
CREATE INDEX "issues_r_version_planned_resolution_time_idx" ON "issues"("r_version", "planned_resolution_time");
