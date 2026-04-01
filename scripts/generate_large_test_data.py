#!/usr/bin/env python3
import random
import json
import sys
from datetime import datetime, timedelta

# 任务状态枚举
TASK_STATUSES = ['CREATED', 'RUNNING', 'COMPLETED', 'FAILED', 'CANCELLED', 'TERMINATED']

# 测试服务项状态
TEST_SERVICE_STATUSES = ['NOT_EXECUTED', 'WAITING', 'EXECUTING', 'FINISHED', 'ERROR']

# 测试分类
TEST_CATEGORIES = {
    '功能': ['白盒功能', '整机功能'],
    '性能': ['hmbenchmark', 'muslbenchmark'],
    '稳定性': ['底层压测', '数据一致性', '整机压测', '存储模块压测', '内存模块压测', '快照模块压测', '7*24h长时压测'],
    '兼容性': ['XTS', '应用兼容', 'hm-kcts'],
    '可靠性': ['rHongmeng'],
    '安全': ['hm-fuzz-test', 'hm-syzkaller', 'dt-fuzz', 'trinity', 'cocci']
}

# 版本测试结果
VERSION_RESULTS = ['SUCCESS', 'FAILED', 'RUNNING', 'NOT_EXECUTED']

# 版本类型
VERSION_TYPES = ['HMDEV', 'HMCC', 'TRUNKXBS', 'XBS0830', 'XBS0212', 'COMMERCIAL_6_0', 'COMMERCIAL_6_1']

# 任务来源
TASK_SOURCES = ['PERSONAL', 'VERSION', 'PULLREQ']

# 创建者列表
CREATORS = [
    ('zhang.san@huawei.com', '张三'),
    ('li.si@huawei.com', '李四'),
    ('wang.wu@huawei.com', '王五'),
    ('zhao.liu@huawei.com', '赵六'),
    ('qian.qi@huawei.com', '钱七'),
    ('sun.ba@huawei.com', '孙八'),
    ('zhou.jiu@huawei.com', '周九'),
    ('wu.shi@huawei.com', '吴十'),
]

# 任务名称模板
PERSONAL_TASK_NAMES = [
    '内核功能测试',
    '性能压测任务',
    '兼容性测试',
    '安全测试任务',
    '稳定性压力测试',
    '内存模块测试',
    '存储模块测试',
    '网络功能测试',
    '接口兼容性测试',
    '系统可靠性测试',
]

# 版本名称模板
VERSION_TASK_NAMES = [
    'hmdev-v',
    'hmcc-v',
    'trunkxbs-v',
    '0830xbs-v',
    '0212xbs-v',
    '6.0商分-v',
    '6.1商分-v',
]

def generate_test_services():
    """生成测试服务项状态"""
    test_services = {}
    for category, services in TEST_CATEGORIES.items():
        test_services[category] = [random.choice(TEST_SERVICE_STATUSES) for _ in services]
    return test_services

def generate_personal_task(index):
    """生成个人任务数据"""
    creator_email, creator_name = random.choice(CREATORS)
    task_name = f'{random.choice(PERSONAL_TASK_NAMES)}-{index}'
    
    # 生成测试服务项状态
    test_services = generate_test_services()
    
    # 计算完成进度
    all_statuses = sum(test_services.values(), [])
    completed_count = all_statuses.count('FINISHED')
    total_count = len(all_statuses)
    
    # 根据进度设置任务状态
    if completed_count == total_count:
        status = 'COMPLETED'
    elif completed_count == 0:
        status = random.choice(['CREATED', 'RUNNING', 'CANCELLED'])
    elif 'ERROR' in all_statuses:
        status = 'RUNNING'  # 有异常仍在执行
    else:
        status = random.choice(['RUNNING', 'TERMINATED', 'CANCELLED'])
    
    # 生成执行时长（秒）
    duration = random.randint(0, 86400)  # 0-24小时
    
    # 创建时间
    created_at = datetime.now() - timedelta(hours=random.randint(0, 720))  # 0-30天前
    
    # 完成时间
    completed_at = None
    if status == 'COMPLETED':
        completed_at = created_at + timedelta(seconds=duration)
    
    # 生成日志和报告链接
    log_links = {}
    report_links = {}
    if status in ['RUNNING', 'COMPLETED']:
        for category in ['功能', '性能']:
            log_links[category] = f'http://logs.example.com/personal-{index}-{category}.log'
        if status == 'COMPLETED':
            for category in ['功能', '性能']:
                report_links[category] = f'http://reports.example.com/personal-{index}-{category}.pdf'
    
    return {
        'task_name': task_name,
        'version_alias': None,
        'version_type': None,
        'created_by': creator_email,
        'task_source': 'PERSONAL',
        'test_services': json.dumps(test_services),
        'tasklog_links': json.dumps(log_links) if log_links else None,
        'taskreport_links': json.dumps(report_links) if report_links else None,
        'cancelled_at': created_at + timedelta(seconds=random.randint(100, 3600)) if status == 'CANCELLED' else None,
        'construction_id': None,
        'flash_version': f'flash-v{random.randint(1, 10)}.{random.randint(0, 9)}.{random.randint(0, 9)}',
        'status': status,
        'message': f'任务 {task_name} 状态更新',
        'progress': json.dumps({'completed': completed_count, 'total': total_count, 'percentage': round(completed_count/total_count*100, 2)}),
        'forwarder': None,
        'supertest_task_id': None,
        'log_link': f'http://logs.example.com/personal-{index}.log' if status in ['RUNNING', 'COMPLETED'] else None,
        'is_local': random.choice([True, False]),
        'current_test': json.dumps({'category': '功能', 'service': '白盒功能'}) if status == 'RUNNING' else None,
        'test_type': random.choice(['FUNCTIONAL', 'PERFORMANCE', 'STABILITY', 'COMPATIBILITY', 'RELIABILITY', 'SECURITY']),
        'device_id_array': [random.randint(1, 100) for _ in range(random.randint(1, 5))],
        'updated_at': datetime.now(),
        'submitted_at': created_at,
        'completed_at': completed_at,
        'current_duration': duration,
    }

def generate_version_task(index, version_type):
    """生成版本任务数据"""
    creator_email, creator_name = random.choice(CREATORS)
    version_alias = f'{version_type.lower()}-{random.randint(1, 10)}.{random.randint(0, 9)}.{random.randint(0, 9)}'
    task_name = f'{version_type}版本测试-{index}'
    
    # 生成测试策略
    test_services = []
    if version_type == 'HMDEV':
        test_services = [
            {'category': 'FUNCTIONAL', 'services': ['白盒功能', '整机功能']},
            {'category': 'PERFORMANCE', 'services': ['hmbenchmark', 'muslbenchmark']},
            {'category': 'COMPATIBILITY', 'services': ['XTS', '应用兼容', 'hm-kcts']}
        ]
    elif version_type == 'HMCC' or version_type == 'TRUNKXBS':
        test_services = [
            {'category': 'FUNCTIONAL', 'services': ['白盒功能', '整机功能']},
            {'category': 'PERFORMANCE', 'services': ['hmbenchmark', 'muslbenchmark']},
            {'category': 'STABILITY', 'services': TEST_CATEGORIES['稳定性']},
            {'category': 'COMPATIBILITY', 'services': ['XTS', '应用兼容', 'hm-kcts']}
        ]
    elif version_type in ['XBS0830', 'XBS0212']:
        test_services = [
            {'category': 'FUNCTIONAL', 'services': ['白盒功能', '整机功能']},
            {'category': 'PERFORMANCE', 'services': ['hmbenchmark', 'muslbenchmark']},
            {'category': 'STABILITY', 'services': TEST_CATEGORIES['稳定性']},
            {'category': 'COMPATIBILITY', 'services': ['XTS', '应用兼容', 'hm-kcts']}
        ]
    elif version_type in ['COMMERCIAL_6_0', 'COMMERCIAL_6_1']:
        test_services = [
            {'category': 'FUNCTIONAL', 'services': ['白盒功能', '整机功能']},
            {'category': 'PERFORMANCE', 'services': ['hmbenchmark', 'muslbenchmark']},
            {'category': 'STABILITY', 'services': TEST_CATEGORIES['稳定性']},
            {'category': 'COMPATIBILITY', 'services': ['XTS', '应用兼容', 'hm-kcts']},
            {'category': 'RELIABILITY', 'services': ['rHongmeng']},
            {'category': 'STABILITY', 'services': ['7*24h长时压测']}
        ]
    
    # 生成测试结果
    test_results = {}
    all_services = []
    for service_group in test_services:
        all_services.extend(service_group['services'])
    
    # 根据状态决定测试结果
    status = random.choice(TASK_STATUSES)
    if status == 'COMPLETED':
        # 大部分成功，少部分失败
        for service in all_services:
            test_results[service] = random.choice(['SUCCESS'] * 8 + ['FAILED'] * 2)
    elif status == 'FAILED':
        # 部分成功，部分失败
        for service in all_services:
            test_results[service] = random.choice(['SUCCESS'] * 6 + ['FAILED'] * 4)
    elif status == 'RUNNING':
        # 部分成功，部分执行中，部分等待
        for service in all_services:
            test_results[service] = random.choice(['SUCCESS'] * 5 + ['RUNNING'] * 3 + ['WAITING'] * 2)
    elif status == 'CREATED':
        # 全部未执行
        for service in all_services:
            test_results[service] = 'NOT_EXECUTED'
    
    # 创建时间
    created_at = datetime.now() - timedelta(days=random.randint(0, 30))
    
    # 完成时间
    completed_at = None
    if status == 'COMPLETED' or status == 'FAILED':
        completed_at = created_at + timedelta(hours=random.randint(1, 24))
    
    # 生成日志和报告链接
    log_links = {}
    report_links = {}
    if status in ['RUNNING', 'COMPLETED']:
        for category in ['功能', '性能']:
            log_links[category] = f'http://logs.example.com/version-{index}-{category}.log'
        if status == 'COMPLETED':
            for category in ['功能', '性能']:
                report_links[category] = f'http://reports.example.com/version-{index}-{category}.pdf'
    
    # 计算完成进度
    completed_count = sum(1 for r in test_results.values() if r == 'SUCCESS')
    total_count = len(test_results)
    percentage = 0 if total_count == 0 else round(completed_count/total_count*100, 2)
    
    return {
        'task_name': task_name,
        'version_alias': version_alias,
        'version_type': version_type,
        'created_by': creator_email,
        'task_source': 'VERSION',
        'test_services': json.dumps(test_services),
        'tasklog_links': json.dumps(log_links) if log_links else None,
        'taskreport_links': json.dumps(report_links) if report_links else None,
        'cancelled_at': created_at + timedelta(seconds=random.randint(100, 3600)) if status == 'CANCELLED' else None,
        'construction_id': f'CONSTR-{version_type}-{index}',
        'flash_version': f'flash-v{random.randint(1, 10)}.{random.randint(0, 9)}.{random.randint(0, 9)}',
        'status': status,
        'message': f'版本任务 {version_alias} 状态更新',
        'progress': json.dumps({'completed': completed_count, 'total': total_count, 'percentage': percentage}),
        'forwarder': None,
        'supertest_task_id': f'SUPER-{version_type}-{index}',
        'log_link': f'http://logs.example.com/version-{index}.log' if status in ['RUNNING', 'COMPLETED'] else None,
        'is_local': random.choice([True, False]),
        'current_test': json.dumps({'category': '功能', 'service': '白盒功能'}) if status == 'RUNNING' else None,
        'test_type': random.choice(['FUNCTIONAL', 'PERFORMANCE', 'STABILITY', 'COMPATIBILITY', 'RELIABILITY', 'SECURITY']),
        'device_id_array': [random.randint(1, 100) for _ in range(random.randint(1, 5))],
        'updated_at': datetime.now(),
        'submitted_at': created_at,
        'completed_at': completed_at,
        'current_duration': random.randint(0, 86400),  # 0-24小时
    }

def generate_tasks_sql(count, task_type, batch_size=1000):
    """生成任务SQL，分批生成"""
    sql_files = []
    batch_num = 0
    
    for start in range(1, count + 1, batch_size):
        end = min(start + batch_size - 1, count)
        batch_num += 1
        
        sql = f"-- 插入{task_type}任务测试数据 (批次 {batch_num}/{(count + batch_size - 1) // batch_size})\n"
        sql += "INSERT INTO tasks (task_name, version_alias, version_type, created_by, task_source, test_services, tasklog_links, taskreport_links, cancelled_at, construction_id, flash_version, status, message, progress, forwarder, supertest_task_id, log_link, is_local, current_test, test_type, device_id_array, updated_at, submitted_at, completed_at, current_duration) VALUES\n"
        
        values = []
        for i in range(start, end + 1):
            if task_type == '个人':
                task = generate_personal_task(i)
            else:
                version_type = random.choice(VERSION_TYPES)
                task = generate_version_task(i, version_type)
            
            # 格式化SQL值
            version_alias = f"'{task['version_alias']}'" if task['version_alias'] else 'NULL'
            version_type = f"'{task['version_type']}'" if task['version_type'] else 'NULL'
            test_services = f"'{task['test_services']}'::jsonb"
            tasklog_links = f"'{task['tasklog_links']}'::jsonb" if task['tasklog_links'] else 'NULL'
            taskreport_links = f"'{task['taskreport_links']}'::jsonb" if task['taskreport_links'] else 'NULL'
            cancelled_at = f"'{task['cancelled_at']}'" if task['cancelled_at'] else 'NULL'
            construction_id = f"'{task['construction_id']}'" if task['construction_id'] else 'NULL'
            flash_version = f"'{task['flash_version']}'" if task['flash_version'] else 'NULL'
            progress = f"'{task['progress']}'::jsonb"
            forwarder = f"'{task['forwarder']}'" if task['forwarder'] else 'NULL'
            supertest_task_id = f"'{task['supertest_task_id']}'" if task['supertest_task_id'] else 'NULL'
            log_link = f"'{task['log_link']}'" if task['log_link'] else 'NULL'
            current_test = f"'{task['current_test']}'::jsonb" if task['current_test'] else 'NULL'
            test_type = f"'{task['test_type']}'" if task['test_type'] else 'NULL'
            device_id_array = f"ARRAY{task['device_id_array']}"
            completed_at = f"'{task['completed_at']}'" if task['completed_at'] else 'NULL'
            
            values.append(f"(\n  '{task['task_name']}',\n  {version_alias},\n  {version_type},\n  '{task['created_by']}',\n  '{task['task_source']}',\n  {test_services},\n  {tasklog_links},\n  {taskreport_links},\n  {cancelled_at},\n  {construction_id},\n  {flash_version},\n  '{task['status']}',\n  '{task['message']}',\n  {progress},\n  {forwarder},\n  {supertest_task_id},\n  {log_link},\n  {task['is_local']},\n  {current_test},\n  {test_type},\n  {device_id_array},\n  '{task['updated_at']}',\n  '{task['submitted_at']}',\n  {completed_at},\n  {task['current_duration']}\n)")
        
        sql += ',\n'.join(values) + ';\n'
        
        # 保存到文件
        filename = f'/tmp/{task_type}_tasks_batch_{batch_num:03d}.sql'
        with open(filename, 'w', encoding='utf-8') as f:
            f.write(sql)
        sql_files.append(filename)
    
    return sql_files



if __name__ == '__main__':
    # 检查命令行参数
    if len(sys.argv) < 3:
        print("用法: python generate_large_test_data.py <个人任务数量> <版本任务数量>")
        print("示例: python generate_large_test_data.py 10001 1001")
        sys.exit(1)
    
    personal_count = int(sys.argv[1])
    version_count = int(sys.argv[2])
    
    print(f"正在生成 {personal_count} 条个人任务数据...")
    personal_sql_files = generate_tasks_sql(personal_count, '个人', batch_size=1000)
    
    print(f"正在生成 {version_count} 条版本任务数据...")
    version_sql_files = generate_tasks_sql(version_count, '版本', batch_size=200)
    
    print(f"✓ 个人任务SQL已生成 {len(personal_sql_files)} 个批次文件")
    print(f"✓ 版本任务SQL已生成 {len(version_sql_files)} 个批次文件")
    
    # 生成插入脚本
    insert_script = "#!/bin/bash\n\n"
    insert_script += "# 清空现有数据\n"
    insert_script += "PGPASSWORD=postgres psql -h localhost -U postgres -d kernel_quality_db -c \"TRUNCATE TABLE tasks CASCADE;\"\n\n"
    insert_script += "# 插入个人任务数据\n"
    for sql_file in personal_sql_files:
        insert_script += f"echo '插入 {sql_file}...'\n"
        insert_script += f"PGPASSWORD=postgres psql -h localhost -U postgres -d kernel_quality_db -f {sql_file}\n"
    
    insert_script += "\n# 插入版本任务数据\n"
    for sql_file in version_sql_files:
        insert_script += f"echo '插入 {sql_file}...'\n"
        insert_script += f"PGPASSWORD=postgres psql -h localhost -U postgres -d kernel_quality_db -f {sql_file}\n"
    
    insert_script += "\necho '数据插入完成！'\n"
    insert_script += "PGPASSWORD=postgres psql -h localhost -U postgres -d kernel_quality_db -c \"SELECT task_source, COUNT(*) FROM tasks GROUP BY task_source;\"\n"
    
    with open('/tmp/insert_all_data.sh', 'w', encoding='utf-8') as f:
        f.write(insert_script)
    
    print(f"✓ 插入脚本已保存到 /tmp/insert_all_data.sh")
    print(f"\n请运行以下命令插入数据：")
    print(f"chmod +x /tmp/insert_all_data.sh")
    print(f"/tmp/insert_all_data.sh")
