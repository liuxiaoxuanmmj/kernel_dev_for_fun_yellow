-- Add FATAL to IssueSeverityType enum
ALTER TYPE "IssueSeverityType" ADD VALUE IF NOT EXISTS 'FATAL';
