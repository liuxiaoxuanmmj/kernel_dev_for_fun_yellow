/*
  Warnings:

  - The values [LOCAL_SE,BUSINESS_OWNER] on the enum `Role` will be removed. If these variants are still used in the database, this will fail.
  - The primary key for the `ApprovalRecord` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The `id` column on the `ApprovalRecord` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The primary key for the `AuditLog` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The `id` column on the `AuditLog` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The primary key for the `BuildTask` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The `id` column on the `BuildTask` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The primary key for the `MRRecord` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The `id` column on the `MRRecord` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The primary key for the `Project` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The `id` column on the `Project` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - The primary key for the `TestResult` table will be changed. If it partially fails, the table could be left without primary key constraint.
  - The `id` column on the `TestResult` table would be dropped and recreated. This will lead to data loss if there is data in the column.
  - Changed the type of `mrRecordId` on the `ApprovalRecord` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `mrRecordId` on the `BuildTask` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `projectId` on the `MRRecord` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `projectId` on the `ProjectMember` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `mrRecordId` on the `ReviewResult` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.
  - Changed the type of `mrRecordId` on the `TestResult` table. No cast exists, the column would be dropped and recreated, which cannot be done if there is data, since the column is required.

*/
-- AlterEnum
BEGIN;
CREATE TYPE "Role_new" AS ENUM ('PL', 'XM', 'SE', 'LOCAL_CHIEF_SE', 'DEVELOPER', 'TESTER', 'CHIEF_ARCHITECT', 'PRODUCT_PM', 'ADMINISTRATOR');
ALTER TABLE "User" ALTER COLUMN "role" TYPE "Role_new" USING ("role"::text::"Role_new");
ALTER TYPE "Role" RENAME TO "Role_old";
ALTER TYPE "Role_new" RENAME TO "Role";
DROP TYPE "Role_old";
COMMIT;

-- DropForeignKey
ALTER TABLE "ApprovalRecord" DROP CONSTRAINT "ApprovalRecord_mrRecordId_fkey";

-- DropForeignKey
ALTER TABLE "BuildTask" DROP CONSTRAINT "BuildTask_mrRecordId_fkey";

-- DropForeignKey
ALTER TABLE "MRRecord" DROP CONSTRAINT "MRRecord_projectId_fkey";

-- DropForeignKey
ALTER TABLE "ProjectMember" DROP CONSTRAINT "ProjectMember_projectId_fkey";

-- DropForeignKey
ALTER TABLE "ReviewResult" DROP CONSTRAINT "ReviewResult_mrRecordId_fkey";

-- DropForeignKey
ALTER TABLE "TestResult" DROP CONSTRAINT "TestResult_mrRecordId_fkey";

-- AlterTable
ALTER TABLE "ApprovalRecord" DROP CONSTRAINT "ApprovalRecord_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" BIGSERIAL NOT NULL,
DROP COLUMN "mrRecordId",
ADD COLUMN     "mrRecordId" BIGINT NOT NULL,
ADD CONSTRAINT "ApprovalRecord_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "AuditLog" DROP CONSTRAINT "AuditLog_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" BIGSERIAL NOT NULL,
ADD CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "BuildTask" DROP CONSTRAINT "BuildTask_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" BIGSERIAL NOT NULL,
DROP COLUMN "mrRecordId",
ADD COLUMN     "mrRecordId" BIGINT NOT NULL,
ADD CONSTRAINT "BuildTask_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "MRRecord" DROP CONSTRAINT "MRRecord_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" BIGSERIAL NOT NULL,
DROP COLUMN "projectId",
ADD COLUMN     "projectId" BIGINT NOT NULL,
ADD CONSTRAINT "MRRecord_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "Project" DROP CONSTRAINT "Project_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" BIGSERIAL NOT NULL,
ADD CONSTRAINT "Project_pkey" PRIMARY KEY ("id");

-- AlterTable
ALTER TABLE "ProjectMember" DROP COLUMN "projectId",
ADD COLUMN     "projectId" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "ReviewResult" DROP COLUMN "mrRecordId",
ADD COLUMN     "mrRecordId" BIGINT NOT NULL;

-- AlterTable
ALTER TABLE "TestResult" DROP CONSTRAINT "TestResult_pkey",
DROP COLUMN "id",
ADD COLUMN     "id" BIGSERIAL NOT NULL,
DROP COLUMN "mrRecordId",
ADD COLUMN     "mrRecordId" BIGINT NOT NULL,
ADD CONSTRAINT "TestResult_pkey" PRIMARY KEY ("id");

-- CreateIndex
CREATE INDEX "ApprovalRecord_mrRecordId_idx" ON "ApprovalRecord"("mrRecordId");

-- CreateIndex
CREATE INDEX "BuildTask_mrRecordId_idx" ON "BuildTask"("mrRecordId");

-- CreateIndex
CREATE INDEX "MRRecord_projectId_idx" ON "MRRecord"("projectId");

-- CreateIndex
CREATE INDEX "ProjectMember_projectId_idx" ON "ProjectMember"("projectId");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectMember_userId_projectId_key" ON "ProjectMember"("userId", "projectId");

-- CreateIndex
CREATE INDEX "ReviewResult_mrRecordId_idx" ON "ReviewResult"("mrRecordId");

-- CreateIndex
CREATE UNIQUE INDEX "ReviewResult_mrRecordId_branchId_key" ON "ReviewResult"("mrRecordId", "branchId");

-- CreateIndex
CREATE INDEX "TestResult_mrRecordId_idx" ON "TestResult"("mrRecordId");

-- AddForeignKey
ALTER TABLE "ApprovalRecord" ADD CONSTRAINT "ApprovalRecord_mrRecordId_fkey" FOREIGN KEY ("mrRecordId") REFERENCES "MRRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuildTask" ADD CONSTRAINT "BuildTask_mrRecordId_fkey" FOREIGN KEY ("mrRecordId") REFERENCES "MRRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MRRecord" ADD CONSTRAINT "MRRecord_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProjectMember" ADD CONSTRAINT "ProjectMember_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewResult" ADD CONSTRAINT "ReviewResult_mrRecordId_fkey" FOREIGN KEY ("mrRecordId") REFERENCES "MRRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TestResult" ADD CONSTRAINT "TestResult_mrRecordId_fkey" FOREIGN KEY ("mrRecordId") REFERENCES "MRRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;
