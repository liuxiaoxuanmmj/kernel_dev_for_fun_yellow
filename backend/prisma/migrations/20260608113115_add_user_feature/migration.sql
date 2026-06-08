-- CreateTable
CREATE TABLE "feature" (
    "id" BIGSERIAL NOT NULL,
    "featureKey" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "description" TEXT,
    "moduleId" BIGINT,
    "isActive" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "feature_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "user_feature" (
    "id" BIGSERIAL NOT NULL,
    "userEmail" TEXT NOT NULL,
    "featureKey" TEXT NOT NULL,
    "grantedBy" TEXT,
    "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "expiresAt" TIMESTAMP(3),
    "isActive" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "user_feature_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "feature_featureKey_key" ON "feature"("featureKey");

-- CreateIndex
CREATE INDEX "feature_moduleId_idx" ON "feature"("moduleId");

-- CreateIndex
CREATE INDEX "feature_isActive_idx" ON "feature"("isActive");

-- CreateIndex
CREATE INDEX "user_feature_userEmail_idx" ON "user_feature"("userEmail");

-- CreateIndex
CREATE INDEX "user_feature_featureKey_idx" ON "user_feature"("featureKey");

-- CreateIndex
CREATE UNIQUE INDEX "user_feature_userEmail_featureKey_key" ON "user_feature"("userEmail", "featureKey");

-- AddForeignKey
ALTER TABLE "feature" ADD CONSTRAINT "feature_moduleId_fkey" FOREIGN KEY ("moduleId") REFERENCES "feedback_module_config"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_feature" ADD CONSTRAINT "user_feature_userEmail_fkey" FOREIGN KEY ("userEmail") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "user_feature" ADD CONSTRAINT "user_feature_featureKey_fkey" FOREIGN KEY ("featureKey") REFERENCES "feature"("featureKey") ON DELETE CASCADE ON UPDATE CASCADE;
