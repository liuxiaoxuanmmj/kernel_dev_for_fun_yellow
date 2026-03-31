#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
生成更多测试数据脚本
为扩展任务列表页面生成足够的测试数据
"""

import random
from datetime import datetime, timedelta

# 个人任务测试服务
TEST_SERVICES = [
    '功能', '性能', '稳定性', '兼容性', '可靠性', '安全'
]

# 版本任务测试项
VERSION_TEST_ITEMS = [
    '白盒功能', '整机功能', '内核功能', '系统功能',
    '性能测试', '压力测试', '稳定性测试', '兼容性测试',
    'hmbenchmark', 'sysbench', 'iozone', 'fio'
]

# 状态选项
PERSONAL_STATUSES = ['FINISHED', 'EXECUTING', 'WAITING', 'ERROR', 'NOT_EXECUTED']
VERSION_STATUSES = ['SUCCESS', 'FAILED', 'RUNNING', 'NOT_EXECUTED']

# 测试结果选项
TEST_RESULTS = ['SUCCESS', 'FAILED', 'RUNNING', 'NOT_EXECUTED']

# 部门列表
DEPARTMENTS = ['内核开发部', '系统测试部', '性能优化部', '安全实验室', '兼容性测试部']

def generate_personal_task(task_id):
    """生成个人任务"""
    # 随机选择测试服务
    test_services = {}
    for service in TEST_SERVICES:
        if random.random() > 0.3:  # 70%概率包含该服务
            test_services[service] = random.choice([
                {'status': 'FINISHED', 'passed': random.randint(0, 100), 'failed': random.randint(0, 10)},
                {'status': 'EXECUTING', 'passed': random.randint(0, 50), 'failed': random.randint(0, 5)},
                {'status': 'WAITING', 'passed': 0, 'failed': 0},
            ])

    status = random.choices(PERSONAL_STATUSES, weights=[0.4, 0.2, 0.2, 0.1, 0.1])[0]

    # 生成时间
    if status == 'FINISHED':
        started_at = datetime.now() - timedelta(days=random.randint(1, 30))
        completed_at = started_at + timedelta(hours=random.randint(1, 24))
    elif status == 'EXECUTING':
        started_at = datetime.now() - timedelta(hours=random.randint(1, 10))
        completed_at = None
    elif status == 'ERROR':
        started_at = datetime.now() - timedelta(days=random.randint(1, 30))
        completed_at = started_at + timedelta(hours=random.randint(1, 5))
    else:
        started_at = None
        completed_at = None

    return {
        'taskId': f'PERSONAL-{task_id:05d}',
        'taskName': f'个人测试任务-{task_id}',
        'branch': random.choice(['main', 'dev', 'feature/test', 'release/v1.0']),
        'commit': f'commit_{random.randint(10000, 99999)}',
        'status': status,
        'testServices': test_services,
        'startedAt': started_at,
        'completedAt': completed_at,
        'createdAt': datetime.now() - timedelta(days=random.randint(1, 60)),
        'updatedAt': datetime.now(),
        'department': random.choice(DEPARTMENTS),
        'owner': f'用户{random.randint(1, 100)}',
    }

def generate_version_task(task_id):
    """生成版本任务"""
    # 随机选择测试项
    test_results = {}
    for test_item in VERSION_TEST_ITEMS:
        if random.random() > 0.2:  # 80%概率包含该测试项
            test_results[test_item] = random.choice(TEST_RESULTS)

    status = random.choices(VERSION_STATUSES, weights=[0.5, 0.2, 0.2, 0.1])[0]

    # 生成时间
    if status == 'SUCCESS':
        started_at = datetime.now() - timedelta(days=random.randint(1, 30))
        completed_at = started_at + timedelta(hours=random.randint(2, 48))
    elif status == 'FAILED':
        started_at = datetime.now() - timedelta(days=random.randint(1, 30))
        completed_at = started_at + timedelta(hours=random.randint(1, 24))
    elif status == 'RUNNING':
        started_at = datetime.now() - timedelta(hours=random.randint(1, 24))
        completed_at = None
    else:
        started_at = None
        completed_at = None

    return {
        'taskId': f'VERSION-{datetime.now().strftime("%Y%m%d")}-{task_id:03d}',
        'taskName': f'版本测试任务-{task_id}',
        'version': f'v{random.randint(1, 10)}.{random.randint(0, 9)}.{random.randint(0, 9)}',
        'status': status,
        'testResults': test_results,
        'startedAt': started_at,
        'completedAt': completed_at,
        'createdAt': datetime.now() - timedelta(days=random.randint(1, 60)),
        'updatedAt': datetime.now(),
        'department': random.choice(DEPARTMENTS),
        'owner': f'用户{random.randint(1, 100)}',
    }

def generate_personal_tasks_sql(count, batch_size=1000):
    """生成个人任务SQL，分批生成"""
    sql_files = []
    batch_num = 0

    for start in range(1, count + 1, batch_size):
        end = min(start + batch_size - 1, count)
        batch_num += 1

        sql = f"-- 插入个人任务测试数据 (批次 {batch_num}/{(count + batch_size - 1) // batch_size})\n"
        sql += "INSERT INTO personal_tasks (\n"
        sql += "  task_id, task_name, branch, commit, status,\n"
        sql += "  test_services, started_at, completed_at,\n"
        sql += "  created_at, updated_at, department, owner\n"
        sql += ") VALUES\n"

        values = []
        for i in range(start, end + 1):
            task = generate_personal_task(i)

            # 格式化JSON
            import json
            test_services_json = json.dumps(task['testServices'], ensure_ascii=False).replace("'", "''")

            # 处理时间
            started_at = f"'{task['startedAt'].strftime('%Y-%m-%d %H:%M:%S')}'" if task['startedAt'] else 'NULL'
            completed_at = f"'{task['completedAt'].strftime('%Y-%m-%d %H:%M:%S')}'" if task['completedAt'] else 'NULL'
            created_at = f"'{task['createdAt'].strftime('%Y-%m-%d %H:%M:%S')}'"
            updated_at = f"'{task['updatedAt'].strftime('%Y-%m-%d %H:%M:%S')}'"

            values.append(f"  ('{task['taskId']}', '{task['taskName']}', '{task['branch']}', '{task['commit']}', '{task['status']}',\n"
                         f"   '{test_services_json}'::jsonb, {started_at}, {completed_at},\n"
                         f"   {created_at}, {updated_at}, '{task['department']}', '{task['owner']}')")

        sql += ',\n'.join(values) + ';\n'

        filename = f'/tmp/personal_tasks_batch_{batch_num:03d}.sql'
        with open(filename, 'w', encoding='utf-8') as f:
            f.write(sql)
        sql_files.append(filename)
        print(f"✓ 已生成个人任务批次 {batch_num}: {filename}")

    return sql_files

def generate_version_tasks_sql(count, batch_size=200):
    """生成版本任务SQL，分批生成"""
    sql_files = []
    batch_num = 0

    for start in range(1, count + 1, batch_size):
        end = min(start + batch_size - 1, count)
        batch_num += 1

        sql = f"-- 插入版本任务测试数据 (批次 {batch_num}/{(count + batch_size - 1) // batch_size})\n"
        sql += "INSERT INTO version_tasks (\n"
        sql += "  task_id, task_name, version, status,\n"
        sql += "  test_results, started_at, completed_at,\n"
        sql += "  created_at, updated_at, department, owner\n"
        sql += ") VALUES\n"

        values = []
        for i in range(start, end + 1):
            task = generate_version_task(i)

            # 格式化JSON
            import json
            test_results_json = json.dumps(task['testResults'], ensure_ascii=False).replace("'", "''")

            # 处理时间
            started_at = f"'{task['startedAt'].strftime('%Y-%m-%d %H:%M:%S')}'" if task['startedAt'] else 'NULL'
            completed_at = f"'{task['completedAt'].strftime('%Y-%m-%d %H:%M:%S')}'" if task['completedAt'] else 'NULL'
            created_at = f"'{task['createdAt'].strftime('%Y-%m-%d %H:%M:%S')}'"
            updated_at = f"'{task['updatedAt'].strftime('%Y-%m-%d %H:%M:%S')}'"

            values.append(f"  ('{task['taskId']}', '{task['taskName']}', '{task['version']}', '{task['status']}',\n"
                         f"   '{test_results_json}'::jsonb, {started_at}, {completed_at},\n"
                         f"   {created_at}, {updated_at}, '{task['department']}', '{task['owner']}')")

        sql += ',\n'.join(values) + ';\n'

        filename = f'/tmp/version_tasks_batch_{batch_num:03d}.sql'
        with open(filename, 'w', encoding='utf-8') as f:
            f.write(sql)
        sql_files.append(filename)
        print(f"✓ 已生成版本任务批次 {batch_num}: {filename}")

    return sql_files

if __name__ == '__main__':
    print("=" * 60)
    print("开始生成测试数据...")
    print("=" * 60)

    # 生成个人任务（增加到20000个）
    print("\n生成个人任务数据...")
    personal_sql_files = generate_personal_tasks_sql(20000, batch_size=1000)
    print(f"\n✓ 个人任务数据生成完成，共 {len(personal_sql_files)} 个批次")

    # 生成版本任务（增加到5000个）
    print("\n生成版本任务数据...")
    version_sql_files = generate_version_tasks_sql(5000, batch_size=200)
    print(f"\n✓ 版本任务数据生成完成，共 {len(version_sql_files)} 个批次")

    print("\n" + "=" * 60)
    print("所有测试数据生成完成！")
    print("=" * 60)
    print(f"\n个人任务SQL文件：")
    for file in personal_sql_files:
        print(f"  - {file}")
    print(f"\n版本任务SQL文件：")
    for file in version_sql_files:
        print(f"  - {file}")
    print("\n请执行以下SQL文件来插入数据：")
    print("  psql -U postgres -d kernel_quality -f /tmp/personal_tasks_batch_*.sql")
    print("  psql -U postgres -d kernel_quality -f /tmp/version_tasks_batch_*.sql")
