-- CreateEnum
CREATE TYPE "BranchType" AS ENUM ('HIONE_DEV', 'HIONE_MAIN', 'COMMERCIAL');

-- CreateEnum
CREATE TYPE "BranchStatus" AS ENUM ('ACTIVE', 'INACTIVE');

-- CreateEnum
CREATE TYPE "ApprovalStatus" AS ENUM ('PENDING', 'APPROVED', 'REJECTED');

-- CreateEnum
CREATE TYPE "BuildStatus" AS ENUM ('PENDING', 'BUILDING', 'SUCCESS', 'FAILED');

-- CreateEnum
CREATE TYPE "ImpactFactor" AS ENUM ('POWER', 'PERFORMANCE', 'SECURITY');

-- CreateEnum
CREATE TYPE "ProblemType" AS ENUM ('PENETRATION', 'STABILITY', 'PERFORMANCE', 'CONSISTENCY');

-- CreateEnum
CREATE TYPE "ReviewStatus" AS ENUM ('PENDING', 'APPROVED_WITH_MOUSE', 'APPROVED_AND_RELEASED', 'REJECTED', 'ARCHIVED');

-- CreateEnum
CREATE TYPE "Role" AS ENUM ('PL', 'XM', 'SE', 'LOCAL_CHIEF_SE', 'DEVELOPER', 'TESTER', 'CHIEF_ARCHITECT', 'PRODUCT_PM', 'ADMINISTRATOR');

-- CreateEnum
CREATE TYPE "TestStatus" AS ENUM ('PENDING', 'TESTING', 'PASSED', 'FAILED');

-- CreateTable
CREATE TABLE "ApprovalRecord" (
    "id" BIGSERIAL NOT NULL,
    "mrRecordId" BIGINT NOT NULL,
    "reviewRecordId" BIGINT,
    "approverId" TEXT NOT NULL,
    "status" "ApprovalStatus" NOT NULL DEFAULT 'PENDING',
    "comments" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ApprovalRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AuditLog" (
    "id" BIGSERIAL NOT NULL,
    "userId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "details" TEXT,
    "ipAddress" TEXT,
    "userAgent" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AuditLog_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BuildTask" (
    "id" BIGSERIAL NOT NULL,
    "mrRecordId" BIGINT NOT NULL,
    "buildType" "BranchType" NOT NULL,
    "status" "BuildStatus" NOT NULL DEFAULT 'PENDING',
    "buildUrl" TEXT,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BuildTask_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReviewBranch" (
    "id" BIGSERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "type" "BranchType" NOT NULL,
    "status" "BranchStatus" NOT NULL DEFAULT 'ACTIVE',
    "description" TEXT,
    "pmOwnerId" TEXT,
    "wikiUrl" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReviewBranch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MRType" (
    "id" BIGSERIAL NOT NULL,
    "name" TEXT NOT NULL,

    CONSTRAINT "MRType_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MRTypeRelation" (
    "id" BIGSERIAL NOT NULL,
    "mrRecordId" BIGINT NOT NULL,
    "mrTypeId" BIGINT NOT NULL,

    CONSTRAINT "MRTypeRelation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MRRecord" (
    "id" BIGSERIAL NOT NULL,
    "arOrDtsNumbers" TEXT[],
    "projectId" BIGINT NOT NULL,
    "description" TEXT NOT NULL,
    "mrUrl" TEXT NOT NULL,
    "branchType" "BranchType"[],
    "selfTestResult" TEXT NOT NULL,
    "problemType" TEXT,
    "createdBy" TEXT NOT NULL,
    "impactFactors" "ImpactFactor"[],
    "performanceImpact" TEXT,
    "powerImpact" TEXT,
    "securityImpact" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "plannedReviewDate" TIMESTAMP(3),
    "reviewStatus" "ReviewStatus" NOT NULL DEFAULT 'PENDING',

    CONSTRAINT "MRRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Project" (
    "id" BIGSERIAL NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "ownerId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Project_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReviewRecord" (
    "id" BIGSERIAL NOT NULL,
    "mrRecordId" BIGINT NOT NULL,
    "branchId" BIGINT,
    "reviewerId" TEXT,
    "status" "ReviewStatus" NOT NULL DEFAULT 'PENDING',
    "reviewTime" TIMESTAMP(3),
    "content" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReviewRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "TestResult" (
    "id" BIGSERIAL NOT NULL,
    "mrRecordId" BIGINT NOT NULL,
    "testType" "BranchType" NOT NULL,
    "status" "TestStatus" NOT NULL DEFAULT 'PENDING',
    "testUrl" TEXT,
    "summary" TEXT,
    "createdBy" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "TestResult_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" TEXT NOT NULL,
    "username" TEXT NOT NULL,
    "password" TEXT NOT NULL,
    "email" TEXT,
    "role" "Role" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "_ProjectMembers" (
    "A" BIGINT NOT NULL,
    "B" TEXT NOT NULL
);

-- CreateIndex
CREATE INDEX "ApprovalRecord_approverId_idx" ON "ApprovalRecord"("approverId");

-- CreateIndex
CREATE INDEX "ApprovalRecord_mrRecordId_idx" ON "ApprovalRecord"("mrRecordId");

-- CreateIndex
CREATE INDEX "ApprovalRecord_status_idx" ON "ApprovalRecord"("status");

-- CreateIndex
CREATE INDEX "AuditLog_action_idx" ON "AuditLog"("action");

-- CreateIndex
CREATE INDEX "AuditLog_createdAt_idx" ON "AuditLog"("createdAt");

-- CreateIndex
CREATE INDEX "AuditLog_userId_idx" ON "AuditLog"("userId");

-- CreateIndex
CREATE INDEX "BuildTask_buildType_idx" ON "BuildTask"("buildType");

-- CreateIndex
CREATE INDEX "BuildTask_mrRecordId_idx" ON "BuildTask"("mrRecordId");

-- CreateIndex
CREATE INDEX "BuildTask_status_idx" ON "BuildTask"("status");

-- CreateIndex
CREATE UNIQUE INDEX "ReviewBranch_name_key" ON "ReviewBranch"("name");

-- CreateIndex
CREATE INDEX "ReviewBranch_type_idx" ON "ReviewBranch"("type");

-- CreateIndex
CREATE INDEX "ReviewBranch_status_idx" ON "ReviewBranch"("status");

-- CreateIndex
CREATE INDEX "ReviewBranch_name_idx" ON "ReviewBranch"("name");

-- CreateIndex
CREATE UNIQUE INDEX "MRType_name_key" ON "MRType"("name");

-- CreateIndex
CREATE UNIQUE INDEX "MRTypeRelation_mrRecordId_mrTypeId_key" ON "MRTypeRelation"("mrRecordId", "mrTypeId");

-- CreateIndex
CREATE INDEX "MRRecord_createdBy_idx" ON "MRRecord"("createdBy");

-- CreateIndex
CREATE INDEX "MRRecord_branchType_idx" ON "MRRecord"("branchType");

-- CreateIndex
CREATE INDEX "MRRecord_projectId_idx" ON "MRRecord"("projectId");

-- CreateIndex
CREATE INDEX "MRRecord_reviewStatus_idx" ON "MRRecord"("reviewStatus");

-- CreateIndex
CREATE UNIQUE INDEX "Project_name_key" ON "Project"("name");

-- CreateIndex
CREATE INDEX "ReviewRecord_branchId_idx" ON "ReviewRecord"("branchId");

-- CreateIndex
CREATE INDEX "ReviewRecord_mrRecordId_idx" ON "ReviewRecord"("mrRecordId");

-- CreateIndex
CREATE INDEX "ReviewRecord_reviewerId_idx" ON "ReviewRecord"("reviewerId");

-- CreateIndex
CREATE INDEX "ReviewRecord_status_idx" ON "ReviewRecord"("status");

-- CreateIndex
CREATE UNIQUE INDEX "ReviewRecord_mrRecordId_branchId_key" ON "ReviewRecord"("mrRecordId", "branchId");

-- CreateIndex
CREATE INDEX "TestResult_mrRecordId_idx" ON "TestResult"("mrRecordId");

-- CreateIndex
CREATE INDEX "TestResult_status_idx" ON "TestResult"("status");

-- CreateIndex
CREATE INDEX "TestResult_testType_idx" ON "TestResult"("testType");

-- CreateIndex
CREATE UNIQUE INDEX "User_id_key" ON "User"("id");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE INDEX "User_id_idx" ON "User"("id");

-- CreateIndex
CREATE INDEX "User_role_idx" ON "User"("role");

-- CreateIndex
CREATE INDEX "User_username_idx" ON "User"("username");

-- CreateIndex
CREATE UNIQUE INDEX "_ProjectMembers_AB_unique" ON "_ProjectMembers"("A", "B");

-- CreateIndex
CREATE INDEX "_ProjectMembers_B_index" ON "_ProjectMembers"("B");

-- AddForeignKey
ALTER TABLE "ApprovalRecord" ADD CONSTRAINT "ApprovalRecord_mrRecordId_fkey" FOREIGN KEY ("mrRecordId") REFERENCES "MRRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApprovalRecord" ADD CONSTRAINT "ApprovalRecord_reviewRecordId_fkey" FOREIGN KEY ("reviewRecordId") REFERENCES "ReviewRecord"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ApprovalRecord" ADD CONSTRAINT "ApprovalRecord_approverId_fkey" FOREIGN KEY ("approverId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AuditLog" ADD CONSTRAINT "AuditLog_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuildTask" ADD CONSTRAINT "BuildTask_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BuildTask" ADD CONSTRAINT "BuildTask_mrRecordId_fkey" FOREIGN KEY ("mrRecordId") REFERENCES "MRRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewBranch" ADD CONSTRAINT "ReviewBranch_pmOwnerId_fkey" FOREIGN KEY ("pmOwnerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MRTypeRelation" ADD CONSTRAINT "MRTypeRelation_mrRecordId_fkey" FOREIGN KEY ("mrRecordId") REFERENCES "MRRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MRTypeRelation" ADD CONSTRAINT "MRTypeRelation_mrTypeId_fkey" FOREIGN KEY ("mrTypeId") REFERENCES "MRType"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MRRecord" ADD CONSTRAINT "MRRecord_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MRRecord" ADD CONSTRAINT "MRRecord_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Project" ADD CONSTRAINT "Project_ownerId_fkey" FOREIGN KEY ("ownerId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewRecord" ADD CONSTRAINT "ReviewRecord_mrRecordId_fkey" FOREIGN KEY ("mrRecordId") REFERENCES "MRRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewRecord" ADD CONSTRAINT "ReviewRecord_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "ReviewBranch"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReviewRecord" ADD CONSTRAINT "ReviewRecord_reviewerId_fkey" FOREIGN KEY ("reviewerId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TestResult" ADD CONSTRAINT "TestResult_createdBy_fkey" FOREIGN KEY ("createdBy") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "TestResult" ADD CONSTRAINT "TestResult_mrRecordId_fkey" FOREIGN KEY ("mrRecordId") REFERENCES "MRRecord"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ProjectMembers" ADD CONSTRAINT "_ProjectMembers_A_fkey" FOREIGN KEY ("A") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "_ProjectMembers" ADD CONSTRAINT "_ProjectMembers_B_fkey" FOREIGN KEY ("B") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
