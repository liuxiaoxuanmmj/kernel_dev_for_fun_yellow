-- 1. 先清空Issue表的family字段（避免外键约束冲突）
UPDATE "issues" SET "family" = NULL WHERE "family" IS NOT NULL;

-- 2. 修改IssueGroup表的familyId字段类型
ALTER TABLE "issue_group" ALTER COLUMN "family_id" DROP NOT NULL,
ALTER COLUMN "family_id" SET DATA TYPE TEXT;

-- 3. 修改Issue表的family字段类型
ALTER TABLE "issues" ALTER COLUMN "family" SET DATA TYPE BIGINT;

-- 4. 添加外键约束
ALTER TABLE "issues" ADD CONSTRAINT "issues_family_fkey" FOREIGN KEY ("family") REFERENCES "issue_group"("id") ON DELETE SET NULL ON UPDATE CASCADE;
