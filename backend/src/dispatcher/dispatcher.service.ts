import { Injectable } from '@nestjs/common';

@Injectable()
export class DispatcherService {
  // 模拟数据
  private forwarders = [
    {
      forwarder_id: 'forwarder_1',
      name: 'Forwarder 1',
      host: '192.168.1.100',
      port: 8080,
      supertest_port: 8081,
      callback_url: 'http://192.168.1.100:8080/callback',
      devices: [
        {
          device_id: 'device_1',
          device_name: 'Device 1',
          device_model: 'Model A',
          device_sn: 'SN101',
          ip_address: '192.168.1.101',
          status: 'online',
        },
        {
          device_id: 'device_2',
          device_name: 'Device 2',
          device_model: 'Model B',
          device_sn: 'SN102',
          ip_address: '192.168.1.101',
          status: 'online',
        },
        {
          device_id: 'device_3',
          device_name: 'Device 3',
          device_model: 'Model C',
          device_sn: 'SN103',
          ip_address: '192.168.1.101',
          status: 'offline',
        },
      ],
      status: 'online',
      registered_at: '2024-01-01T00:00:00Z',
      last_heartbeat: '2024-01-01T00:00:00Z',
    },
    {
      forwarder_id: 'forwarder_2',
      name: 'Forwarder 2',
      host: '192.168.1.200',
      port: 8080,
      supertest_port: 8081,
      callback_url: 'http://192.168.1.200:8080/callback',
      devices: [
        {
          device_id: 'device_4',
          device_name: 'Device 4',
          device_model: 'Model D',
          ip_address: '192.168.1.201',
          status: 'online',
        },
        {
          device_id: 'device_5',
          device_name: 'Device 5',
          device_model: 'Model E',
          ip_address: '192.168.1.201',
          status: 'online',
        },
      ],
      status: 'online',
      registered_at: '2024-01-01T00:00:00Z',
      last_heartbeat: '2024-01-01T00:00:00Z',
    },
  ];

  private localDevices = [
    {
      device_id: 'local_device_1',
      device_sn: 'SN001',
      device_model: 'Model-A',
      ip_address: '127.0.0.1',
      status: 'online',
    },
    {
      device_id: 'local_device_2',
      device_sn: 'SN002',
      device_model: 'Model-B',
      ip_address: '127.0.0.1',
      status: 'online',
    },
  ];

  private testcasePrefixes = [
    { name: 'kernel-func' },
    { name: 'system-func' },
    { name: 'micro-perf' },
    { name: 'system-perf' },
    { name: 'kernel-stability' },
    { name: 'system-stability' },
    { name: 'compatibility' },
    { name: 'reliability' },
    { name: 'security' },
  ];

  private testcaseSuites = {
    'kernel-func': [
      {
        name: 'kernel',
        cases: [
          { test_case_id: 'kernel_func_1', name: '内核功能测试-系统调用', suite_name: 'kernel' },
          { test_case_id: 'kernel_func_2', name: '内核功能测试-进程管理', suite_name: 'kernel' },
          { test_case_id: 'kernel_func_3', name: '内核功能测试-内存管理', suite_name: 'kernel' },
          { test_case_id: 'kernel_func_4', name: '内核功能测试-文件系统', suite_name: 'kernel' },
          { test_case_id: 'kernel_func_5', name: '内核功能测试-设备驱动', suite_name: 'kernel' },
        ],
      },
    ],
    'system-func': [
      {
        name: 'system',
        cases: [
          { test_case_id: 'system_func_1', name: '整机功能测试-系统启动', suite_name: 'system' },
          { test_case_id: 'system_func_2', name: '整机功能测试-系统关机', suite_name: 'system' },
          { test_case_id: 'system_func_3', name: '整机功能测试-系统重启', suite_name: 'system' },
          { test_case_id: 'system_func_4', name: '整机功能测试-网络功能', suite_name: 'system' },
          { test_case_id: 'system_func_5', name: '整机功能测试-存储功能', suite_name: 'system' },
        ],
      },
    ],
    'micro-perf': [
      {
        name: 'micro',
        cases: [
          { test_case_id: 'micro_perf_1', name: '微观性能测试-系统调用性能', suite_name: 'micro' },
          { test_case_id: 'micro_perf_2', name: '微观性能测试-内存操作性能', suite_name: 'micro' },
          { test_case_id: 'micro_perf_3', name: '微观性能测试-文件IO性能', suite_name: 'micro' },
          { test_case_id: 'micro_perf_4', name: '微观性能测试-网络接口性能', suite_name: 'micro' },
        ],
      },
    ],
    'system-perf': [
      {
        name: 'system',
        cases: [
          { test_case_id: 'system_perf_1', name: '整机性能测试-CPU性能', suite_name: 'system' },
          { test_case_id: 'system_perf_2', name: '整机性能测试-内存性能', suite_name: 'system' },
          { test_case_id: 'system_perf_3', name: '整机性能测试-存储性能', suite_name: 'system' },
          { test_case_id: 'system_perf_4', name: '整机性能测试-网络性能', suite_name: 'system' },
        ],
      },
    ],
    'kernel-stability': [
      {
        name: 'kernel',
        cases: [
          { test_case_id: 'kernel_stab_1', name: '内核压测-系统调用压测', suite_name: 'kernel' },
          { test_case_id: 'kernel_stab_2', name: '内核压测-内存压测', suite_name: 'kernel' },
          { test_case_id: 'kernel_stab_3', name: '内核压测-并发压测', suite_name: 'kernel' },
          { test_case_id: 'kernel_stab_4', name: '内核压测-长时运行压测', suite_name: 'kernel' },
        ],
      },
    ],
    'system-stability': [
      {
        name: 'system',
        cases: [
          { test_case_id: 'system_stab_1', name: '整机压测-系统负载压测', suite_name: 'system' },
          { test_case_id: 'system_stab_2', name: '整机压测-系统重启压测', suite_name: 'system' },
          { test_case_id: 'system_stab_3', name: '整机压测-长时运行压测', suite_name: 'system' },
          { test_case_id: 'system_stab_4', name: '整机压测-混合场景压测', suite_name: 'system' },
        ],
      },
    ],
    compatibility: [
      {
        name: 'xts',
        cases: [
          { test_case_id: 'compat_xts_1', name: 'XTS兼容性测试', suite_name: 'xts' },
          { test_case_id: 'compat_xts_2', name: 'XTS安全测试', suite_name: 'xts' },
        ],
      },
      {
        name: 'libc-test',
        cases: [
          { test_case_id: 'compat_libc_1', name: 'libc-test标准库测试', suite_name: 'libc-test' },
          { test_case_id: 'compat_libc_2', name: 'libc-test接口兼容性', suite_name: 'libc-test' },
        ],
      },
      {
        name: 'VTS-ltp',
        cases: [
          { test_case_id: 'compat_vts_1', name: 'VTS-ltp内核测试', suite_name: 'VTS-ltp' },
          { test_case_id: 'compat_vts_2', name: 'VTS-ltp系统测试', suite_name: 'VTS-ltp' },
        ],
      },
      {
        name: 'HM-KCTS',
        cases: [
          { test_case_id: 'compat_kcts_1', name: 'HM-KCTS内核兼容性测试', suite_name: 'HM-KCTS' },
          { test_case_id: 'compat_kcts_2', name: 'HM-KCTS系统兼容性测试', suite_name: 'HM-KCTS' },
        ],
      },
      {
        name: 'app',
        cases: [
          { test_case_id: 'compat_app_1', name: '应用兼容性测试', suite_name: 'app' },
          { test_case_id: 'compat_app_2', name: '应用稳定性测试', suite_name: 'app' },
        ],
      },
    ],
    reliability: [
      {
        name: 'rhongmeng',
        cases: [
          { test_case_id: 'reliability_1', name: 'rHongmeng可靠性测试', suite_name: 'rhongmeng' },
          { test_case_id: 'reliability_2', name: 'rHongmeng稳定性测试', suite_name: 'rhongmeng' },
        ],
      },
    ],
    security: [
      {
        name: 'syzkaller',
        cases: [
          { test_case_id: 'security_syzkaller_1', name: 'syzkaller内核模糊测试', suite_name: 'syzkaller' },
          { test_case_id: 'security_syzkaller_2', name: 'syzkaller系统调用测试', suite_name: 'syzkaller' },
        ],
      },
      {
        name: 'dt-fuzz',
        cases: [
          { test_case_id: 'security_dtfuzz_1', name: 'dt-fuzz设备树模糊测试', suite_name: 'dt-fuzz' },
          { test_case_id: 'security_dtfuzz_2', name: 'dt-fuzz驱动模糊测试', suite_name: 'dt-fuzz' },
        ],
      },
      {
        name: 'trinity',
        cases: [
          { test_case_id: 'security_trinity_1', name: 'trinity系统调用模糊测试', suite_name: 'trinity' },
          { test_case_id: 'security_trinity_2', name: 'trinity内核模糊测试', suite_name: 'trinity' },
        ],
      },
      {
        name: 'coccinelle',
        cases: [
          { test_case_id: 'security_coccinelle_1', name: 'coccinelle静态代码分析', suite_name: 'coccinelle' },
          { test_case_id: 'security_coccinelle_2', name: 'coccinelle模式匹配检测', suite_name: 'coccinelle' },
        ],
      },
    ],
  };

  private tasks = [
    {
      task_id: 'task_1',
      device_id: 'device_1',
      test_cases: ['kernel+内核功能测试-系统调用', 'kernel+内核功能测试-进程管理'],
      test_type: 'kernel-func',
      status: 'completed',
      created_at: '2024-01-01T00:00:00Z',
      started_at: '2024-01-01T00:01:00Z',
      completed_at: '2024-01-01T00:02:00Z',
      result: 'All tests passed',
    },
    {
      task_id: 'task_2',
      device_id: 'device_2',
      test_cases: ['kernel+内核压测-系统调用压测'],
      test_type: 'kernel-stability',
      status: 'running',
      created_at: '2024-01-01T00:03:00Z',
      started_at: '2024-01-01T00:04:00Z',
    },
    {
      task_id: 'task_3',
      device_id: 'local_device_1',
      test_cases: ['system+整机功能测试-系统启动', 'system+整机功能测试-网络功能'],
      test_type: 'system-func',
      status: 'pending',
      created_at: '2024-01-01T00:05:00Z',
    },
  ];

  // 获取远程设备列表
  getForwarders() {
    return {
      forwarders: this.forwarders,
      total: this.forwarders.length,
      online: this.forwarders.filter((f) => f.status === 'online').length,
    };
  }

  // 获取本地设备列表
  getLocalDevices() {
    return this.localDevices;
  }

  // 获取测试用例前缀
  getTestcasePrefixes(filter?: string) {
    let prefixes = this.testcasePrefixes;
    if (filter) {
      prefixes = this.testcasePrefixes.filter((p) => p.name.startsWith(filter));
    }
    return {
      prefixes: prefixes,
      total: prefixes.length,
    };
  }

  // 获取指定前缀下的套件
  getTestcaseSuites(prefix: string) {
    return {
      prefix: prefix,
      suites: this.testcaseSuites[prefix] || [],
      total: this.testcaseSuites[prefix]
        ? this.testcaseSuites[prefix].length
        : 0,
    };
  }

  // 提交任务
  submitTask(taskData: {
    device_id: string;
    device_sn: string;
    device_ip: string;
    test_cases: string[];
    test_type: string;
    is_remote: boolean;
    flash_options?: {
      enable_flash: boolean;
      image_url: string;
    };
  }) {
    const newTask = {
      task_id: `task_${Date.now()}`,
      device_id: taskData.device_id,
      device_sn: taskData.device_sn,
      device_ip: taskData.device_ip,
      test_cases: taskData.test_cases,
      test_type: taskData.test_type,
      is_remote: taskData.is_remote,
      flash_options: taskData.flash_options,
      status: 'pending',
      created_at: new Date().toISOString(),
    };
    this.tasks.push(newTask);
    return newTask;
  }

  // 获取任务列表
  getTasks() {
    return {
      tasks: this.tasks,
      total: this.tasks.length,
      page: 1,
      page_size: 10,
    };
  }

  // 获取任务详情
  getTaskDetail(taskId: string) {
    return this.tasks.find((task) => task.task_id === taskId);
  }

  // 获取任务状态
  getTaskStatus(taskId: string) {
    const task = this.tasks.find((task) => task.task_id === taskId);
    return { status: task ? task.status : 'not_found' };
  }

  // 获取任务结果
  getTaskResult(taskId: string) {
    const task = this.tasks.find((task) => task.task_id === taskId);
    if (!task) {
      return { test_cases: [], log_link: null };
    }

    return {
      test_cases: task.test_cases || [],
      log_link: `http://logs.example.com/tasks/${taskId}`,
      result: task.result,
    };
  }

  // 获取任务测试用例状态
  getTaskTestCases(taskId: string) {
    const task = this.tasks.find((task) => task.task_id === taskId);
    if (!task) {
      return { test_cases: [] };
    }

    const testCases = (task.test_cases || []).map((testCase, index) => ({
      name: testCase,
      status:
        task.status === 'completed'
          ? 'passed'
          : task.status === 'failed'
            ? index % 2 === 0
              ? 'failed'
              : 'passed'
            : task.status === 'running'
              ? index === 0
                ? 'running'
                : 'pending'
              : 'pending',
      message:
        task.status === 'completed'
          ? '执行成功'
          : task.status === 'failed'
            ? index % 2 === 0
              ? '执行失败'
              : '执行成功'
            : '',
    }));

    return { test_cases: testCases };
  }
}
