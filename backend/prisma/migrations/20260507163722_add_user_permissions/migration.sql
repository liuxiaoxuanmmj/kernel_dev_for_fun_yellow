-- ============================================================================
-- 用户权限系统重构：从正向权限改为反向权限（禁用模式）
-- ============================================================================

-- 1. 创建菜单配置表（动态菜单配置）
CREATE TABLE IF NOT EXISTS "menu_config" (
    "id" BIGSERIAL NOT NULL,
    "menu_key" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "parent_key" TEXT,
    "sort_order" INTEGER NOT NULL DEFAULT 0,
    "icon" TEXT,
    "is_active" BOOLEAN NOT NULL DEFAULT true,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "menu_config_pkey" PRIMARY KEY ("id")
);

-- 菜单配置表索引
CREATE UNIQUE INDEX IF NOT EXISTS "menu_config_menu_key_key" ON "menu_config"("menu_key");
CREATE INDEX IF NOT EXISTS "menu_config_parent_key_idx" ON "menu_config"("parent_key");
CREATE INDEX IF NOT EXISTS "menu_config_sort_order_idx" ON "menu_config"("sort_order");
CREATE INDEX IF NOT EXISTS "menu_config_is_active_idx" ON "menu_config"("is_active");

-- 2. 创建用户禁用菜单表（反向权限：只存储被禁用的菜单，默认允许访问）
CREATE TABLE IF NOT EXISTS "user_denied_menus" (
    "id" BIGSERIAL NOT NULL,
    "user_email" TEXT NOT NULL,
    "menu_key" TEXT NOT NULL,
    "denied_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "denied_by" TEXT,
    "reason" TEXT,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "user_denied_menus_pkey" PRIMARY KEY ("id")
);

-- 用户禁用菜单表索引
CREATE UNIQUE INDEX IF NOT EXISTS "user_denied_menus_user_email_menu_key_key" ON "user_denied_menus"("user_email", "menu_key");
CREATE INDEX IF NOT EXISTS "user_denied_menus_user_email_idx" ON "user_denied_menus"("user_email");
CREATE INDEX IF NOT EXISTS "user_denied_menus_menu_key_idx" ON "user_denied_menus"("menu_key");

-- 3. 添加外键约束
ALTER TABLE "user_denied_menus" ADD CONSTRAINT "user_denied_menus_user_email_fkey" 
    FOREIGN KEY ("user_email") REFERENCES "User"("email") ON DELETE CASCADE ON UPDATE CASCADE;

-- 4. 插入默认菜单配置数据
INSERT INTO "menu_config" ("menu_key", "label", "parent_key", "sort_order", "is_active", "updated_at") VALUES
-- 一级菜单
('dashboard', '仪表盘', NULL, 1, true, NOW()),
('organization', '组织管理', NULL, 2, true, NOW()),
('defect-management', '缺陷管理', NULL, 3, true, NOW()),
('project-management', '项目管理', NULL, 4, true, NOW()),
('review-management', '评审管理', NULL, 5, true, NOW()),
('version-release', '版本准出', NULL, 6, true, NOW()),
('approvals', '审批管理', NULL, 7, true, NOW()),
('builds', '构建管理', NULL, 8, true, NOW()),
('tests', '测试管理', NULL, 9, true, NOW()),
('task-dispatch', '任务下发', NULL, 10, true, NOW()),
('tasks', '任务管理', NULL, 11, true, NOW()),
('compatibility', '兼容性测试', NULL, 12, true, NOW()),
('intelligent-test', '智能化测试', NULL, 13, true, NOW()),
('platform-management', '工具箱', NULL, 14, true, NOW()),
-- 组织管理子菜单
('users', '用户管理', 'organization', 1, true, NOW()),
('group', 'PL组管理', 'organization', 2, true, NOW()),
('xmteam', '团队管理', 'organization', 3, true, NOW()),
-- 缺陷管理子菜单
('issues', '问题单', 'defect-management', 1, true, NOW()),
('versions', '版本管理', 'defect-management', 2, true, NOW()),
-- 项目管理子菜单
('branches', '分支管理', 'project-management', 1, true, NOW()),
('projects', '项目列表', 'project-management', 2, true, NOW()),
('review-schedule', '评审排班', 'project-management', 3, true, NOW()),
('problem-tags', '标签列表', 'project-management', 4, true, NOW()),
-- 评审管理子菜单
('mr', '创建评审', 'review-management', 1, true, NOW()),
('mainbranch-reviews', '主干评审', 'review-management', 2, true, NOW()),
('commercial-reviews', '商分评审', 'review-management', 3, true, NOW()),
-- 测试管理子菜单
('test-results', '测试结果', 'tests', 1, true, NOW()),
('devices', '设备管理', 'tests', 2, true, NOW()),
-- 任务管理子菜单
('task-list', '任务列表', 'tasks', 1, true, NOW()),
-- 兼容性测试子菜单
('compat-overview', '总览', 'compatibility', 1, true, NOW()),
-- 智能化测试子菜单
('ai-test', 'AI自主测试', 'intelligent-test', 1, true, NOW()),
('xfmea', 'xFMEA评估', 'intelligent-test', 2, true, NOW()),
-- 工具箱子菜单
('feedback-module-config', '意见箱后台', 'platform-management', 1, true, NOW()),
('file-analysis', '文件分析', 'platform-management', 2, true, NOW());
