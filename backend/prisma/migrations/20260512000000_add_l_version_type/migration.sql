-- ============================================================================
-- 添加L版本类型到IssueVersionType枚举
-- ============================================================================

-- 添加新的枚举值sProdLNoName到IssueVersionType
ALTER TYPE "IssueVersionType" ADD VALUE IF NOT EXISTS 'sProdLNoName';

-- 添加备注
COMMENT ON TYPE "IssueVersionType" IS 'Issue版本类型枚举：sProdRNoName=正式版本, sProdCNoName=候选版本, sProdBNoName=测试版本, sProdLNoName=实验室版本';
