-- CreateEnum for CoverageScope
DO $$ BEGIN
    CREATE TYPE "CoverageScope" AS ENUM ('FULL_SCOPE', 'SYSTEM_MEMBERS_ONLY');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- CreateEnum for IssueVersionType (新增：Issue版本类型枚举)
DO $$ BEGIN
    CREATE TYPE "IssueVersionType" AS ENUM ('sProdRNoName', 'sProdCNoName', 'sProdBNoName');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- AlterTable: 添加coverage_scope字段
ALTER TABLE "Version" ADD COLUMN IF NOT EXISTS "coverage_scope" "CoverageScope" NOT NULL DEFAULT 'SYSTEM_MEMBERS_ONLY';

-- AlterTable: 将r_version字段重命名为version（幂等）
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'Version' AND column_name = 'r_version') THEN
        ALTER TABLE "Version" RENAME COLUMN "r_version" TO "version";
    END IF;
END $$;

-- AlterTable: 添加version_type字段
ALTER TABLE "Version" ADD COLUMN IF NOT EXISTS "version_type" "IssueVersionType" NOT NULL DEFAULT 'sProdRNoName';

-- DropIndex: 删除旧的r_version唯一索引
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_indexes WHERE indexname = 'Version_r_version_key') THEN
        DROP INDEX "Version_r_version_key";
    END IF;
END $$;

-- CreateUniqueIndex: 创建新的version唯一索引
CREATE UNIQUE INDEX IF NOT EXISTS "Version_version_key" ON "Version"("version");

-- CreateIndex: 创建version_type索引（幂等）
CREATE INDEX IF NOT EXISTS "Version_version_type_idx" ON "Version"("version_type");

-- 添加字段备注
COMMENT ON COLUMN "Version"."version" IS '版本名';
COMMENT ON COLUMN "Version"."version_type" IS '版本类型：sProdRNoName=正式版本, sProdCNoName=候选版本, sProdBNoName=测试版本';
