-- AlterTable
ALTER TABLE "User" ALTER COLUMN "updatedAt" DROP DEFAULT;

-- CreateTable
CREATE TABLE "XMTeam" (
    "id" BIGSERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "xmId" TEXT,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "description" TEXT,

    CONSTRAINT "XMTeam_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "XMTeam_name_key" ON "XMTeam"("name");

-- CreateIndex
CREATE INDEX "XMTeam_xmId_idx" ON "XMTeam"("xmId");

-- CreateIndex
CREATE INDEX "XMTeam_active_idx" ON "XMTeam"("active");

-- CreateIndex
CREATE INDEX "XMTeam_name_idx" ON "XMTeam"("name");

-- AddForeignKey
ALTER TABLE "XMTeam" ADD CONSTRAINT "XMTeam_xmId_fkey" FOREIGN KEY ("xmId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
