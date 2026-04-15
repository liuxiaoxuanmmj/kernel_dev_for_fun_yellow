-- CreateEnum
CREATE TYPE "IssueSeverityType" AS ENUM ('HINT', 'GENERAL', 'SEVERE');

-- AlterTable
ALTER TABLE "issues" ALTER COLUMN "severity" TYPE "IssueSeverityType" USING (
  CASE
    WHEN "severity" = '提示' THEN 'HINT'::"IssueSeverityType"
    WHEN "severity" = '一般' THEN 'GENERAL'::"IssueSeverityType"
    WHEN "severity" = '严重' THEN 'SEVERE'::"IssueSeverityType"
    ELSE 'GENERAL'::"IssueSeverityType"
  END
);
