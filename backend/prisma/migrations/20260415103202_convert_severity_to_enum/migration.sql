-- CreateEnum (with IF NOT EXISTS logic)
DO $$ BEGIN
    CREATE TYPE "IssueSeverityType" AS ENUM ('HINT', 'GENERAL', 'SEVERE');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- AlterTable (only if severity is TEXT type)
DO $$ BEGIN
    -- Check if severity column is TEXT type
    IF EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'issues' 
        AND column_name = 'severity' 
        AND data_type = 'text'
    ) THEN
        -- Convert from TEXT to IssueSeverityType
        ALTER TABLE "issues" ALTER COLUMN "severity" TYPE "IssueSeverityType" USING (
            CASE
                WHEN "severity" = '提示' THEN 'HINT'::"IssueSeverityType"
                WHEN "severity" = '一般' THEN 'GENERAL'::"IssueSeverityType"
                WHEN "severity" = '严重' THEN 'SEVERE'::"IssueSeverityType"
                ELSE 'GENERAL'::"IssueSeverityType"
            END
        );
    END IF;
END $$;
