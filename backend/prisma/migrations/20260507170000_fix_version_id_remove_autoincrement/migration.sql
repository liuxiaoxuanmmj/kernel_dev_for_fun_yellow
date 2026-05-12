-- 修改Version表的id字段，移除自增属性
-- PostgreSQL的SERIAL类型会自动创建sequence，需要先删除sequence依赖

-- 步骤1: 删除现有的主键约束
ALTER TABLE "Version" DROP CONSTRAINT IF EXISTS "Version_pkey";

-- 步骤2: 将id列从SERIAL改为普通的INTEGER（移除自增）
-- 检查id列是否仍为SERIAL类型（是否还依赖sequence）
DO $$ BEGIN
    -- 检查是否存在id_new临时列（部分迁移状态）
    IF NOT EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'Version' AND column_name = 'id_new') THEN
        -- 检查id列是否已经是普通INTEGER（幂等性检查）
        IF EXISTS (
            SELECT 1 FROM pg_attrdef ad
            JOIN pg_attribute a ON a.attrelid = ad.adrelid AND a.attnum = ad.adnum
            JOIN pg_class c ON c.oid = a.attrelid
            WHERE c.relname = 'Version' AND a.attname = 'id'
        ) THEN
            -- 存在默认值（可能是SERIAL），需要转换
            -- 先创建临时列
            ALTER TABLE "Version" ADD COLUMN "id_new" INTEGER;
            
            -- 复制现有数据
            UPDATE "Version" SET "id_new" = "id";
            
            -- 删除旧的id列
            ALTER TABLE "Version" DROP COLUMN "id";
            
            -- 重命名新列为id
            ALTER TABLE "Version" RENAME COLUMN "id_new" TO "id";
        END IF;
    ELSE
        -- 存在id_new列，完成迁移
        -- 删除旧的id列
        ALTER TABLE "Version" DROP COLUMN IF EXISTS "id";
        
        -- 重命名新列为id
        ALTER TABLE "Version" RENAME COLUMN "id_new" TO "id";
    END IF;
END $$;

-- 步骤3: 添加NOT NULL约束（幂等）
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_name = 'Version' AND column_name = 'id' AND is_nullable = 'YES') THEN
        ALTER TABLE "Version" ALTER COLUMN "id" SET NOT NULL;
    END IF;
END $$;

-- 步骤4: 添加唯一约束（幂等）
CREATE UNIQUE INDEX IF NOT EXISTS "Version_id_key" ON "Version"("id");

-- 步骤5: 重新设置主键（幂等）
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'Version_pkey' AND contype = 'p') THEN
        ALTER TABLE "Version" ADD CONSTRAINT "Version_pkey" PRIMARY KEY ("id");
    END IF;
END $$;

-- 步骤6: 删除自动创建的sequence（如果存在，幂等）
DROP SEQUENCE IF EXISTS "Version_id_seq" CASCADE;
