-- 修改Version表的id字段，移除自增属性
-- PostgreSQL的SERIAL类型会自动创建sequence，需要先删除sequence依赖

-- 步骤1: 删除现有的主键约束
ALTER TABLE "Version" DROP CONSTRAINT IF EXISTS "Version_pkey";

-- 步骤2: 将id列从SERIAL改为普通的INTEGER（移除自增）
-- 先创建临时列
ALTER TABLE "Version" ADD COLUMN "id_new" INTEGER;

-- 复制现有数据
UPDATE "Version" SET "id_new" = "id";

-- 删除旧的id列
ALTER TABLE "Version" DROP COLUMN "id";

-- 重命名新列为id
ALTER TABLE "Version" RENAME COLUMN "id_new" TO "id";

-- 步骤3: 添加NOT NULL约束
ALTER TABLE "Version" ALTER COLUMN "id" SET NOT NULL;

-- 步骤4: 添加唯一约束
CREATE UNIQUE INDEX IF NOT EXISTS "Version_id_key" ON "Version"("id");

-- 步骤5: 重新设置主键
ALTER TABLE "Version" ADD CONSTRAINT "Version_pkey" PRIMARY KEY ("id");

-- 步骤6: 删除自动创建的sequence（如果存在）
DROP SEQUENCE IF EXISTS "Version_id_seq" CASCADE;
