-- 插入个人任务测试数据
INSERT INTO personal_tasks (task_id, task_name, creator_id, creator_name, task_source, created_at, current_duration, test_services, status, log_links, report_links) VALUES
(
  'PERSONAL-20250321-001',
  '内核功能全面测试',
  'zhang.san@huawei.com',
  '张三',
  'MANUAL',
  NOW() - INTERVAL '2 hours',
  7200,
  '{
    "功能": ["FINISHED", "FINISHED", "EXECUTING", "WAITING"],
    "性能": ["FINISHED", "WAITING"],
    "稳定性": ["FINISHED", "FINISHED", "FINISHED", "FINISHED", "FINISHED", "FINISHED", "FINISHED"],
    "兼容性": ["FINISHED", "FINISHED", "FINISHED"],
    "可靠性": ["FINISHED"],
    "安全": ["FINISHED", "FINISHED", "FINISHED", "FINISHED", "FINISHED"]
  }'::jsonb,
  'RUNNING',
  '{
    "功能": "http://logs.example.com/personal-001-functional.log",
    "性能": "http://logs.example.com/personal-001-performance.log"
  }'::jsonb,
  '{
    "功能": "http://reports.example.com/personal-001-functional.pdf",
    "性能": "http://reports.example.com/personal-001-performance.pdf"
  }'::jsonb
),
(
  'PERSONAL-20250321-002',
  '性能压测任务',
  'li.si@huawei.com',
  '李四',
  'MANUAL',
  NOW() - INTERVAL '1 day',
  86400,
  '{
    "功能": ["FINISHED", "FINISHED"],
    "性能": ["FINISHED", "FINISHED", "FINISHED", "FINISHED", "FINISHED", "FINISHED", "FINISHED"],
    "稳定性": ["FINISHED", "FINISHED", "FINISHED", "FINISHED", "FINISHED", "FINISHED", "FINISHED"],
    "兼容性": ["FINISHED", "FINISHED", "FINISHED"],
    "可靠性": ["FINISHED"],
    "安全": ["FINISHED", "FINISHED", "FINISHED", "FINISHED", "FINISHED"]
  }'::jsonb,
  'COMPLETED',
  NOW() - INTERVAL '1 day',
  '{
    "性能": "http://logs.example.com/personal-002-performance.log",
    "稳定性": "http://logs.example.com/personal-002-stability.log"
  }'::jsonb,
  '{
    "性能": "http://reports.example.com/personal-002-performance.pdf",
    "稳定性": "http://reports.example.com/personal-002-stability.pdf"
  }'::jsonb
),
(
  'PERSONAL-20250321-003',
  '兼容性测试',
  'wang.wu@huawei.com',
  '王五',
  'AUTO',
  NOW() - INTERVAL '30 minutes',
  1800,
  '{
    "功能": ["NOT_EXECUTED", "NOT_EXECUTED"],
    "性能": ["NOT_EXECUTED", "NOT_EXECUTED"],
    "稳定性": ["NOT_EXECUTED", "NOT_EXECUTED", "NOT_EXECUTED", "NOT_EXECUTED", "NOT_EXECUTED", "NOT_EXECUTED", "NOT_EXECUTED"],
    "兼容性": ["EXECUTING", "WAITING", "WAITING"],
    "可靠性": ["NOT_EXECUTED"],
    "安全": ["NOT_EXECUTED", "NOT_EXECUTED", "NOT_EXECUTED", "NOT_EXECUTED", "NOT_EXECUTED"]
  }'::jsonb,
  'RUNNING',
  NULL,
  '{
    "兼容性": "http://logs.example.com/personal-003-compatibility.log"
  }'::jsonb,
  '{
    "兼容性": "http://reports.example.com/personal-003-compatibility.pdf"
  }'::jsonb
),
(
  'PERSONAL-20250321-004',
  '安全测试任务',
  'zhao.liu@huawei.com',
  '赵六',
  'MANUAL',
  NOW() - INTERVAL '3 hours',
  10800,
  '{
    "功能": ["FINISHED", "FINISHED"],
    "性能": ["FINISHED", "FINISHED"],
    "稳定性": ["FINISHED", "FINISHED", "FINISHED", "FINISHED", "FINISHED", "FINISHED", "FINISHED"],
    "兼容性": ["FINISHED", "FINISHED", "FINISHED"],
    "可靠性": ["FINISHED"],
    "安全": ["ERROR", "EXECUTING", "WAITING", "WAITING", "WAITING"]
  }'::jsonb,
  'RUNNING',
  NULL,
  '{
    "安全": "http://logs.example.com/personal-004-security.log"
  }'::jsonb,
  '{
    "安全": "http://reports.example.com/personal-004-security.pdf"
  }'::jsonb
);

-- 插入版本任务测试数据
INSERT INTO version_tasks (task_id, version_name, version_type, schedule_date, created_at, test_strategy, status, test_results) VALUES
(
  'VERSION-20250321-001',
  'hmdev-v1.0.0',
  'HMDEV',
  NOW() - INTERVAL '1 day',
  NOW() - INTERVAL '2 days',
  '{
    "versionType": "HMDEV",
    "scheduleRule": "DAILY",
    "testServices": [
      {
        "category": "FUNCTIONAL",
        "services": ["白盒功能", "整机功能"]
      },
      {
        "category": "PERFORMANCE",
        "services": ["hmbenchmark", "muslbenchmark"]
      },
      {
        "category": "COMPATIBILITY",
        "services": ["XTS", "应用兼容", "hm-kcts"]
      }
    ]
  }'::jsonb,
  'COMPLETED',
  NOW() - INTERVAL '1 day',
  '{
    "白盒功能": "SUCCESS",
    "整机功能": "SUCCESS",
    "hmbenchmark": "SUCCESS",
    "muslbenchmark": "SUCCESS",
    "XTS": "SUCCESS",
    "应用兼容": "SUCCESS",
    "hm-kcts": "SUCCESS"
  }'::jsonb
),
(
  'VERSION-20250321-002',
  'hmdev-v1.1.0',
  'HMDEV',
  NOW(),
  NOW() - INTERVAL '1 day',
  '{
    "versionType": "HMDEV",
    "scheduleRule": "DAILY",
    "testServices": [
      {
        "category": "FUNCTIONAL",
        "services": ["白盒功能", "整机功能"]
      },
      {
        "category": "PERFORMANCE",
        "services": ["hmbenchmark", "muslbenchmark"]
      },
      {
        "category": "COMPATIBILITY",
        "services": ["XTS", "应用兼容", "hm-kcts"]
      }
    ]
  }'::jsonb,
  'RUNNING',
  NOW(),
  '{
    "白盒功能": "SUCCESS",
    "整机功能": "SUCCESS",
    "hmbenchmark": "SUCCESS",
    "muslbenchmark": "RUNNING",
    "XTS": "SUCCESS",
    "应用兼容": "SUCCESS",
    "hm-kcts": "WAITING"
  }'::jsonb
),
(
  'VERSION-20250321-003',
  'hmcc-v2.0.0',
  'HMCC',
  NOW() + INTERVAL '1 day',
  NOW(),
  '{
    "versionType": "HMCC",
    "scheduleRule": "DAILY",
    "testServices": [
      {
        "category": "FUNCTIONAL",
        "services": ["白盒功能", "整机功能"]
      },
      {
        "category": "PERFORMANCE",
        "services": ["hmbenchmark", "muslbenchmark"]
      },
      {
        "category": "STABILITY",
        "services": ["底层压测", "数据一致性", "整机压测", "存储模块压测", "内存模块压测", "快照模块压测", "7*24h长时压测"]
      },
      {
        "category": "COMPATIBILITY",
        "services": ["XTS", "应用兼容", "hm-kcts"]
      }
    ]
  }'::jsonb,
  'SCHEDULED',
  NULL,
  '{
    "白盒功能": "NOT_EXECUTED",
    "整机功能": "NOT_EXECUTED",
    "hmbenchmark": "NOT_EXECUTED",
    "muslbenchmark": "NOT_EXECUTED",
    "底层压测": "NOT_EXECUTED",
    "数据一致性": "NOT_EXECUTED",
    "整机压测": "NOT_EXECUTED",
    "存储模块压测": "NOT_EXECUTED",
    "内存模块压测": "NOT_EXECUTED",
    "快照模块压测": "NOT_EXECUTED",
    "7*24h长时压测": "NOT_EXECUTED",
    "XTS": "NOT_EXECUTED",
    "应用兼容": "NOT_EXECUTED",
    "hm-kcts": "NOT_EXECUTED"
  }'::jsonb
),
(
  'VERSION-20250321-004',
  'trunkxbs-v3.0.0',
  'TRUNKXBS',
  NOW() - INTERVAL '2 days',
  NOW() - INTERVAL '3 days',
  '{
    "versionType": "TRUNKXBS",
    "scheduleRule": "DAILY",
    "testServices": [
      {
        "category": "FUNCTIONAL",
        "services": ["白盒功能", "整机功能"]
      },
      {
        "category": "PERFORMANCE",
        "services": ["hmbenchmark", "muslbenchmark"]
      },
      {
        "category": "STABILITY",
        "services": ["底层压测", "数据一致性", "整机压测", "存储模块压测", "内存模块压测", "快照模块压测", "7*24h长时压测"]
      },
      {
        "category": "COMPATIBILITY",
        "services": ["XTS", "应用兼容", "hm-kcts"]
      }
    ]
  }'::jsonb,
  'FAILED',
  NOW() - INTERVAL '2 days',
  '{
    "白盒功能": "SUCCESS",
    "整机功能": "SUCCESS",
    "hmbenchmark": "FAILED",
    "muslbenchmark": "SUCCESS",
    "底层压测": "SUCCESS",
    "数据一致性": "SUCCESS",
    "整机压测": "SUCCESS",
    "存储模块压测": "FAILED",
    "内存模块压测": "SUCCESS",
    "快照模块压测": "SUCCESS",
    "7*24h长时压测": "SUCCESS",
    "XTS": "SUCCESS",
    "应用兼容": "SUCCESS",
    "hm-kcts": "SUCCESS"
  }'::jsonb
),
(
  'VERSION-20250321-005',
  '0830xbs-v1.5.0',
  'XBS0830',
  NOW() + INTERVAL '2 days',
  NOW(),
  '{
    "versionType": "XBS0830",
    "scheduleRule": "MON_WED_FRI",
    "testServices": [
      {
        "category": "FUNCTIONAL",
        "services": ["白盒功能", "整机功能"]
      },
      {
        "category": "PERFORMANCE",
        "services": ["hmbenchmark", "muslbenchmark"]
      },
      {
        "category": "STABILITY",
        "services": ["底层压测", "数据一致性", "整机压测", "存储模块压测", "内存模块压测", "快照模块压测", "7*24h长时压测"]
      },
      {
        "category": "COMPATIBILITY",
        "services": ["XTS", "应用兼容", "hm-kcts"]
      }
    ]
  }'::jsonb,
  'SCHEDULED',
  NULL,
  '{
    "白盒功能": "NOT_EXECUTED",
    "整机功能": "NOT_EXECUTED",
    "hmbenchmark": "NOT_EXECUTED",
    "muslbenchmark": "NOT_EXECUTED",
    "底层压测": "NOT_EXECUTED",
    "数据一致性": "NOT_EXECUTED",
    "整机压测": "NOT_EXECUTED",
    "存储模块压测": "NOT_EXECUTED",
    "内存模块压测": "NOT_EXECUTED",
    "快照模块压测": "NOT_EXECUTED",
    "7*24h长时压测": "NOT_EXECUTED",
    "XTS": "NOT_EXECUTED",
    "应用兼容": "NOT_EXECUTED",
    "hm-kcts": "NOT_EXECUTED"
  }'::jsonb
),
(
  'VERSION-20250321-006',
  '0212xbs-v2.2.0',
  'XBS0212',
  NOW() + INTERVAL '3 days',
  NOW(),
  '{
    "versionType": "XBS0212",
    "scheduleRule": "MON_WED_FRI",
    "testServices": [
      {
        "category": "FUNCTIONAL",
        "services": ["白盒功能", "整机功能"]
      },
      {
        "category": "PERFORMANCE",
        "services": ["hmbenchmark", "muslbenchmark"]
      },
      {
        "category": "STABILITY",
        "services": ["底层压测", "数据一致性", "整机压测", "存储模块压测", "内存模块压测", "快照模块压测", "7*24h长时压测"]
      },
      {
        "category": "COMPATIBILITY",
        "services": ["XTS", "应用兼容", "hm-kcts"]
      }
    ]
  }'::jsonb,
  'SCHEDULED',
  NULL,
  '{
    "白盒功能": "NOT_EXECUTED",
    "整机功能": "NOT_EXECUTED",
    "hmbenchmark": "NOT_EXECUTED",
    "muslbenchmark": "NOT_EXECUTED",
    "底层压测": "NOT_EXECUTED",
    "数据一致性": "NOT_EXECUTED",
    "整机压测": "NOT_EXECUTED",
    "存储模块压测": "NOT_EXECUTED",
    "内存模块压测": "NOT_EXECUTED",
    "快照模块压测": "NOT_EXECUTED",
    "7*24h长时压测": "NOT_EXECUTED",
    "XTS": "NOT_EXECUTED",
    "应用兼容": "NOT_EXECUTED",
    "hm-kcts": "NOT_EXECUTED"
  }'::jsonb
),
(
  'VERSION-20250321-007',
  '6.0商分-v1.0.0',
  'COMMERCIAL_6_0',
  NOW() - INTERVAL '1 week',
  NOW() - INTERVAL '2 weeks',
  '{
    "versionType": "COMMERCIAL_6_0",
    "scheduleRule": "WEEKLY",
    "testServices": [
      {
        "category": "FUNCTIONAL",
        "services": ["白盒功能", "整机功能"]
      },
      {
        "category": "PERFORMANCE",
        "services": ["hmbenchmark", "muslbenchmark"]
      },
      {
        "category": "STABILITY",
        "services": ["底层压测", "数据一致性", "整机压测", "存储模块压测", "内存模块压测", "快照模块压测", "7*24h长时压测"]
      },
      {
        "category": "COMPATIBILITY",
        "services": ["XTS", "应用兼容", "hm-kcts"]
      },
      {
        "category": "RELIABILITY",
        "services": ["rHongmeng"]
      },
      {
        "category": "STABILITY",
        "services": ["7*24h长时压测"]
      }
    ]
  }'::jsonb,
  'COMPLETED',
  NOW() - INTERVAL '1 week',
  '{
    "白盒功能": "SUCCESS",
    "整机功能": "SUCCESS",
    "hmbenchmark": "SUCCESS",
    "muslbenchmark": "SUCCESS",
    "底层压测": "SUCCESS",
    "数据一致性": "SUCCESS",
    "整机压测": "SUCCESS",
    "存储模块压测": "SUCCESS",
    "内存模块压测": "SUCCESS",
    "快照模块压测": "SUCCESS",
    "7*24h长时压测": "SUCCESS",
    "XTS": "SUCCESS",
    "应用兼容": "SUCCESS",
    "hm-kcts": "SUCCESS",
    "rHongmeng": "SUCCESS"
  }'::jsonb
),
(
  'VERSION-20250321-008',
  '6.1商分-v2.0.0',
  'COMMERCIAL_6_1',
  NOW() + INTERVAL '1 week',
  NOW(),
  '{
    "versionType": "COMMERCIAL_6_1",
    "scheduleRule": "WEEKLY",
    "testServices": [
      {
        "category": "FUNCTIONAL",
        "services": ["白盒功能", "整机功能"]
      },
      {
        "category": "PERFORMANCE",
        "services": ["hmbenchmark", "muslbenchmark"]
      },
      {
        "category": "STABILITY",
        "services": ["底层压测", "数据一致性", "整机压测", "存储模块压测", "内存模块压测", "快照模块压测", "7*24h长时压测"]
      },
      {
        "category": "COMPATIBILITY",
        "services": ["XTS", "应用兼容", "hm-kcts"]
      },
      {
        "category": "RELIABILITY",
        "services": ["rHongmeng"]
      },
      {
        "category": "STABILITY",
        "services": ["7*24h长时压测"]
      }
    ]
  }'::jsonb,
  'SCHEDULED',
  NULL,
  '{
    "白盒功能": "NOT_EXECUTED",
    "整机功能": "NOT_EXECUTED",
    "hmbenchmark": "NOT_EXECUTED",
    "muslbenchmark": "NOT_EXECUTED",
    "底层压测": "NOT_EXECUTED",
    "数据一致性": "NOT_EXECUTED",
    "整机压测": "NOT_EXECUTED",
    "存储模块压测": "NOT_EXECUTED",
    "内存模块压测": "NOT_EXECUTED",
    "快照模块压测": "NOT_EXECUTED",
    "7*24h长时压测": "NOT_EXECUTED",
    "XTS": "NOT_EXECUTED",
    "应用兼容": "NOT_EXECUTED",
    "hm-kcts": "NOT_EXECUTED",
    "rHongmeng": "NOT_EXECUTED"
  }'::jsonb
);
