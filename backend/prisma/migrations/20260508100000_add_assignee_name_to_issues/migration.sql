-- 为 issues 表添加 assignee_name 字段
-- 该字段用于存储责任人原始姓名（当 assigneeId 为空时显示）

-- AlterTable
ALTER TABLE "issues" ADD COLUMN IF NOT EXISTS "assignee_name" TEXT;

-- 添加注释
COMMENT ON COLUMN "issues"."assignee_name" IS '责任人原始姓名（当assigneeId为空时显示）';
