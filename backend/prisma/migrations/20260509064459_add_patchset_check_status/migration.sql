/*
  Warnings:

  - The primary key for the `paper_to_tag` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The primary key for the `papertag` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - Made the column `color` on table `papertag` required. This step will fail if there are existing NULL values in that column.

*/
-- AlterEnum（幂等）
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'ReviewStatus') AND enumlabel = 'MOUSE_PATCHSET_CHECKING') THEN
        ALTER TYPE "ReviewStatus" ADD VALUE 'MOUSE_PATCHSET_CHECKING';
    END IF;
END $$;
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'ReviewStatus') AND enumlabel = 'MOUSE_PATCHSET_CHECK_PASS') THEN
        ALTER TYPE "ReviewStatus" ADD VALUE 'MOUSE_PATCHSET_CHECK_PASS';
    END IF;
END $$;
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_enum WHERE enumtypid = (SELECT oid FROM pg_type WHERE typname = 'ReviewStatus') AND enumlabel = 'MOUSE_PATCHSET_CHECK_FAIL') THEN
        ALTER TYPE "ReviewStatus" ADD VALUE 'MOUSE_PATCHSET_CHECK_FAIL';
    END IF;
END $$;

-- DropForeignKey（幂等）
ALTER TABLE "paper_to_tag" DROP CONSTRAINT IF EXISTS "paper_to_tag_tag_id_fkey";

-- DropIndex（幂等）
DROP INDEX IF EXISTS "paper_to_tag_paper_id_idx";

-- DropIndex
DROP INDEX IF EXISTS "paper_to_tag_tag_id_idx";

-- AlterTable（幂等）
ALTER TABLE "MRRecord" ADD COLUMN IF NOT EXISTS "patchCheckFailReason" TEXT;

-- AlterTable（幂等：检查是否已有NOT NULL约束）
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'issues' AND column_name = 'assignee_id' AND is_nullable = 'NO') THEN
        ALTER TABLE "issues" ALTER COLUMN "assignee_id" DROP NOT NULL;
    END IF;
END $$;

-- AlterTable（幂等）
ALTER TABLE "paper" ALTER COLUMN "created_by" SET DATA TYPE TEXT;

-- AlterTable（幂等：主键修改需要检查）
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'paper_to_tag_pkey' AND contype = 'p') THEN
        ALTER TABLE "paper_to_tag" DROP CONSTRAINT "paper_to_tag_pkey";
    END IF;
END $$;
ALTER TABLE "paper_to_tag" ALTER COLUMN "tag_id" SET DATA TYPE TEXT;
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'paper_to_tag_pkey' AND contype = 'p') THEN
        ALTER TABLE "paper_to_tag" ADD CONSTRAINT "paper_to_tag_pkey" PRIMARY KEY ("paper_id", "tag_id");
    END IF;
END $$;

-- AlterTable（幂等）
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'papertag_pkey' AND contype = 'p') THEN
        ALTER TABLE "papertag" DROP CONSTRAINT "papertag_pkey";
    END IF;
END $$;
ALTER TABLE "papertag" ALTER COLUMN "id" SET DATA TYPE TEXT;
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'papertag' AND column_name = 'color' AND is_nullable = 'YES') THEN
        ALTER TABLE "papertag" ALTER COLUMN "color" SET NOT NULL;
    END IF;
END $$;
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'papertag_pkey' AND contype = 'p') THEN
        ALTER TABLE "papertag" ADD CONSTRAINT "papertag_pkey" PRIMARY KEY ("id");
    END IF;
END $$;

-- CreateIndex（幂等）
CREATE INDEX IF NOT EXISTS "paper_to_attachment_attachment_name_idx" ON "paper_to_attachment"("attachment_name");

-- AddForeignKey（幂等）
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'paper_to_tag_tag_id_fkey') THEN
        ALTER TABLE "paper_to_tag" ADD CONSTRAINT "paper_to_tag_tag_id_fkey" FOREIGN KEY ("tag_id") REFERENCES "papertag"("id") ON DELETE CASCADE ON UPDATE CASCADE;
    END IF;
END $$;
