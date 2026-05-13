-- 20260513000000_add_issue_group_tables
-- 为问题单添加群组评审功能

-- 1. 创建IssueGroup表
CREATE TABLE "issue_group" (
    "id" BIGSERIAL PRIMARY KEY,
    "family_id" INT,  -- 群组标识ID（多个问题单可以共享同一个familyId）
    "issue_number" TEXT NOT NULL,
    "problem_version" TEXT NOT NULL,
    "review_conclusion" TEXT,
    "review_time" TIMESTAMP(3),
    "is_warning" BOOLEAN,
    "legacy_issue" TEXT,
    "operation_records" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- 2. 添加唯一约束
CREATE UNIQUE INDEX "issue_group_issue_number_key" ON "issue_group"("issue_number");

-- 3. 添加外键约束（IssueGroup.issueNumber -> Issue.issueNumber）
ALTER TABLE "issue_group" 
ADD CONSTRAINT "issue_group_issue_number_fkey" 
FOREIGN KEY ("issue_number") REFERENCES "issues"("issueNumber") ON DELETE CASCADE ON UPDATE CASCADE;

-- 4. 添加索引
CREATE INDEX "issue_group_issue_number_idx" ON "issue_group"("issue_number");
CREATE INDEX "issue_group_problem_version_idx" ON "issue_group"("problem_version");
CREATE INDEX "issue_group_review_time_idx" ON "issue_group"("review_time");
CREATE INDEX "issue_group_created_at_idx" ON "issue_group"("created_at");
CREATE INDEX "issue_group_family_id_idx" ON "issue_group"("family_id");

-- 5. Issue表新增字段
ALTER TABLE "issues" ADD COLUMN "affected_versions" TEXT[] NOT NULL DEFAULT '{}';  -- 空数组表示未设置
ALTER TABLE "issues" ADD COLUMN "family" INT;  -- 群组ID（不使用外键约束，通过应用层逻辑关联）

-- 6. 添加索引
CREATE INDEX "issues_family_idx" ON "issues"("family");
