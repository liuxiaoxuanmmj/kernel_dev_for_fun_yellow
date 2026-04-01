-- 添加新字段到 ReviewBranch 表
ALTER TABLE "ReviewBranch" ADD COLUMN IF NOT EXISTS "branchName" TEXT;
ALTER TABLE "ReviewBranch" ADD COLUMN IF NOT EXISTS "repoUrl" VARCHAR(300);

-- 创建 ReviewBranchPMOwner 中间表
CREATE TABLE IF NOT EXISTS "ReviewBranchPMOwner" (
    "id" BIGSERIAL NOT NULL,
    "branchId" BIGINT NOT NULL,
    "pmOwnerId" TEXT NOT NULL,

    CONSTRAINT "ReviewBranchPMOwner_pkey" PRIMARY KEY ("id")
);

-- 创建唯一约束
CREATE UNIQUE INDEX IF NOT EXISTS "ReviewBranchPMOwner_branchId_pmOwnerId_key" ON "ReviewBranchPMOwner"("branchId", "pmOwnerId");

-- 创建索引
CREATE INDEX IF NOT EXISTS "ReviewBranchPMOwner_branchId_idx" ON "ReviewBranchPMOwner"("branchId");
CREATE INDEX IF NOT EXISTS "ReviewBranchPMOwner_pmOwnerId_idx" ON "ReviewBranchPMOwner"("pmOwnerId");

-- 添加外键约束
ALTER TABLE "ReviewBranchPMOwner" ADD CONSTRAINT "ReviewBranchPMOwner_branchId_fkey" 
    FOREIGN KEY ("branchId") REFERENCES "ReviewBranch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "ReviewBranchPMOwner" ADD CONSTRAINT "ReviewBranchPMOwner_pmOwnerId_fkey" 
    FOREIGN KEY ("pmOwnerId") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;

-- 迁移现有数据：将现有的 pmOwnerId 迁移到中间表
INSERT INTO "ReviewBranchPMOwner" ("branchId", "pmOwnerId")
SELECT "id", "pmOwnerId" FROM "ReviewBranch" 
WHERE "pmOwnerId" IS NOT NULL AND "pmOwnerId" != ''
ON CONFLICT DO NOTHING;

-- 删除旧的外键约束（如果存在）
ALTER TABLE "ReviewBranch" DROP CONSTRAINT IF EXISTS "ReviewBranch_pmOwnerId_fkey";

-- 删除旧的 pmOwnerId 字段
ALTER TABLE "ReviewBranch" DROP COLUMN IF EXISTS "pmOwnerId";
