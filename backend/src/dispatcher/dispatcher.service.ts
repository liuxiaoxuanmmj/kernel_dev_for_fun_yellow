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
    { name: 'hm-test' },
    { name: 'hulk' },
    { name: 'long-run' },
    { name: 'micro-perf' },
    { name: 'system-func' },
    { name: 'system-stability' },
    { name: 'system-perf' },
    { name: 'compatibility' },
    { name: 'fuzzing' },
    { name: 'module' },
  ];

  private testcaseSuites = {
    'hm-test': [
      {
        name: 'system',
        cases: [
          {
            test_case_id: 'hm_system_1',
            name: '系统启动测试',
            suite_name: 'system',
          },
          {
            test_case_id: 'hm_system_2',
            name: '系统关机测试',
            suite_name: 'system',
          },
          {
            test_case_id: 'hm_system_3',
            name: '系统重启测试',
            suite_name: 'system',
          },
          {
            test_case_id: 'hm_system_4',
            name: '系统休眠测试',
            suite_name: 'system',
          },
          {
            test_case_id: 'hm_system_5',
            name: '系统唤醒测试',
            suite_name: 'system',
          },
          {
            test_case_id: 'hm_system_6',
            name: '系统时钟测试',
            suite_name: 'system',
          },
          {
            test_case_id: 'hm_system_7',
            name: '系统日历测试',
            suite_name: 'system',
          },
          {
            test_case_id: 'hm_system_8',
            name: '系统定时器测试',
            suite_name: 'system',
          },
          {
            test_case_id: 'hm_system_9',
            name: '系统看门狗测试',
            suite_name: 'system',
          },
          {
            test_case_id: 'hm_system_10',
            name: '系统省电模式测试',
            suite_name: 'system',
          },
        ],
      },
      {
        name: 'network',
        cases: [
          {
            test_case_id: 'hm_network_1',
            name: '网络连接测试',
            suite_name: 'network',
          },
          {
            test_case_id: 'hm_network_2',
            name: '网络配置测试',
            suite_name: 'network',
          },
          {
            test_case_id: 'hm_network_3',
            name: '网络断开测试',
            suite_name: 'network',
          },
          {
            test_case_id: 'hm_network_4',
            name: '网络重连测试',
            suite_name: 'network',
          },
          {
            test_case_id: 'hm_network_5',
            name: '网络速度测试',
            suite_name: 'network',
          },
          {
            test_case_id: 'hm_network_6',
            name: '网络延迟测试',
            suite_name: 'network',
          },
          {
            test_case_id: 'hm_network_7',
            name: '网络丢包测试',
            suite_name: 'network',
          },
          {
            test_case_id: 'hm_network_8',
            name: '网络流量测试',
            suite_name: 'network',
          },
          {
            test_case_id: 'hm_network_9',
            name: '网络DNS测试',
            suite_name: 'network',
          },
          {
            test_case_id: 'hm_network_10',
            name: '网络DHCP测试',
            suite_name: 'network',
          },
        ],
      },
      {
        name: 'storage',
        cases: [
          {
            test_case_id: 'hm_storage_1',
            name: '存储读写测试',
            suite_name: 'storage',
          },
          {
            test_case_id: 'hm_storage_2',
            name: '存储格式化测试',
            suite_name: 'storage',
          },
          {
            test_case_id: 'hm_storage_3',
            name: '存储分区测试',
            suite_name: 'storage',
          },
          {
            test_case_id: 'hm_storage_4',
            name: '存储挂载测试',
            suite_name: 'storage',
          },
          {
            test_case_id: 'hm_storage_5',
            name: '存储卸载测试',
            suite_name: 'storage',
          },
          {
            test_case_id: 'hm_storage_6',
            name: '存储空间测试',
            suite_name: 'storage',
          },
          {
            test_case_id: 'hm_storage_7',
            name: '存储健康测试',
            suite_name: 'storage',
          },
          {
            test_case_id: 'hm_storage_8',
            name: '存储加密测试',
            suite_name: 'storage',
          },
          {
            test_case_id: 'hm_storage_9',
            name: '存储备份测试',
            suite_name: 'storage',
          },
          {
            test_case_id: 'hm_storage_10',
            name: '存储恢复测试',
            suite_name: 'storage',
          },
        ],
      },
      {
        name: 'memory',
        cases: [
          {
            test_case_id: 'hm_memory_1',
            name: '内存分配测试',
            suite_name: 'memory',
          },
          {
            test_case_id: 'hm_memory_2',
            name: '内存释放测试',
            suite_name: 'memory',
          },
          {
            test_case_id: 'hm_memory_3',
            name: '内存泄漏测试',
            suite_name: 'memory',
          },
          {
            test_case_id: 'hm_memory_4',
            name: '内存压力测试',
            suite_name: 'memory',
          },
          {
            test_case_id: 'hm_memory_5',
            name: '内存拷贝测试',
            suite_name: 'memory',
          },
          {
            test_case_id: 'hm_memory_6',
            name: '内存访问测试',
            suite_name: 'memory',
          },
          {
            test_case_id: 'hm_memory_7',
            name: '内存对齐测试',
            suite_name: 'memory',
          },
          {
            test_case_id: 'hm_memory_8',
            name: '内存交换测试',
            suite_name: 'memory',
          },
          {
            test_case_id: 'hm_memory_9',
            name: '内存缓存测试',
            suite_name: 'memory',
          },
          {
            test_case_id: 'hm_memory_10',
            name: '内存虚拟化测试',
            suite_name: 'memory',
          },
        ],
      },
      {
        name: 'cpu',
        cases: [
          { test_case_id: 'hm_cpu_1', name: 'CPU频率测试', suite_name: 'cpu' },
          { test_case_id: 'hm_cpu_2', name: 'CPU温度测试', suite_name: 'cpu' },
          { test_case_id: 'hm_cpu_3', name: 'CPU功耗测试', suite_name: 'cpu' },
          { test_case_id: 'hm_cpu_4', name: 'CPU调度测试', suite_name: 'cpu' },
          { test_case_id: 'hm_cpu_5', name: 'CPU负载测试', suite_name: 'cpu' },
          { test_case_id: 'hm_cpu_6', name: 'CPU中断测试', suite_name: 'cpu' },
          {
            test_case_id: 'hm_cpu_7',
            name: 'CPU亲和性测试',
            suite_name: 'cpu',
          },
          { test_case_id: 'hm_cpu_8', name: 'CPU缓存测试', suite_name: 'cpu' },
          { test_case_id: 'hm_cpu_9', name: 'CPU核数测试', suite_name: 'cpu' },
          {
            test_case_id: 'hm_cpu_10',
            name: 'CPU指令集测试',
            suite_name: 'cpu',
          },
        ],
      },
      {
        name: 'display',
        cases: [
          {
            test_case_id: 'hm_display_1',
            name: '显示屏驱动测试',
            suite_name: 'display',
          },
          {
            test_case_id: 'hm_display_2',
            name: '屏幕亮度测试',
            suite_name: 'display',
          },
          {
            test_case_id: 'hm_display_3',
            name: '屏幕对比度测试',
            suite_name: 'display',
          },
          {
            test_case_id: 'hm_display_4',
            name: '屏幕分辨率测试',
            suite_name: 'display',
          },
          {
            test_case_id: 'hm_display_5',
            name: '屏幕刷新率测试',
            suite_name: 'display',
          },
          {
            test_case_id: 'hm_display_6',
            name: '屏幕色彩测试',
            suite_name: 'display',
          },
          {
            test_case_id: 'hm_display_7',
            name: '屏幕触摸测试',
            suite_name: 'display',
          },
          {
            test_case_id: 'hm_display_8',
            name: '屏幕休眠测试',
            suite_name: 'display',
          },
          {
            test_case_id: 'hm_display_9',
            name: '屏幕唤醒测试',
            suite_name: 'display',
          },
          {
            test_case_id: 'hm_display_10',
            name: '屏幕旋转测试',
            suite_name: 'display',
          },
        ],
      },
      {
        name: 'audio',
        cases: [
          {
            test_case_id: 'hm_audio_1',
            name: '音频播放测试',
            suite_name: 'audio',
          },
          {
            test_case_id: 'hm_audio_2',
            name: '音频录制测试',
            suite_name: 'audio',
          },
          {
            test_case_id: 'hm_audio_3',
            name: '音频编码测试',
            suite_name: 'audio',
          },
          {
            test_case_id: 'hm_audio_4',
            name: '音频解码测试',
            suite_name: 'audio',
          },
          {
            test_case_id: 'hm_audio_5',
            name: '音频增益测试',
            suite_name: 'audio',
          },
          {
            test_case_id: 'hm_audio_6',
            name: '音频降噪测试',
            suite_name: 'audio',
          },
          {
            test_case_id: 'hm_audio_7',
            name: '音频回声测试',
            suite_name: 'audio',
          },
          {
            test_case_id: 'hm_audio_8',
            name: '音频延迟测试',
            suite_name: 'audio',
          },
          {
            test_case_id: 'hm_audio_9',
            name: '音频采样率测试',
            suite_name: 'audio',
          },
          {
            test_case_id: 'hm_audio_10',
            name: '音频通道测试',
            suite_name: 'audio',
          },
        ],
      },
      {
        name: 'gpu',
        cases: [
          { test_case_id: 'hm_gpu_1', name: 'GPU渲染测试', suite_name: 'gpu' },
          { test_case_id: 'hm_gpu_2', name: 'GPU加速测试', suite_name: 'gpu' },
          { test_case_id: 'hm_gpu_3', name: 'GPU功耗测试', suite_name: 'gpu' },
          { test_case_id: 'hm_gpu_4', name: 'GPU温度测试', suite_name: 'gpu' },
          { test_case_id: 'hm_gpu_5', name: 'GPU内存测试', suite_name: 'gpu' },
          { test_case_id: 'hm_gpu_6', name: 'GPU频率测试', suite_name: 'gpu' },
          { test_case_id: 'hm_gpu_7', name: 'GPU驱动测试', suite_name: 'gpu' },
          {
            test_case_id: 'hm_gpu_8',
            name: 'GPU缓冲区测试',
            suite_name: 'gpu',
          },
          { test_case_id: 'hm_gpu_9', name: 'GPU纹理测试', suite_name: 'gpu' },
          {
            test_case_id: 'hm_gpu_10',
            name: 'GPU着色器测试',
            suite_name: 'gpu',
          },
        ],
      },
      {
        name: 'bluetooth',
        cases: [
          {
            test_case_id: 'hm_bluetooth_1',
            name: '蓝牙扫描测试',
            suite_name: 'bluetooth',
          },
          {
            test_case_id: 'hm_bluetooth_2',
            name: '蓝牙配对测试',
            suite_name: 'bluetooth',
          },
          {
            test_case_id: 'hm_bluetooth_3',
            name: '蓝牙连接测试',
            suite_name: 'bluetooth',
          },
          {
            test_case_id: 'hm_bluetooth_4',
            name: '蓝牙断开测试',
            suite_name: 'bluetooth',
          },
          {
            test_case_id: 'hm_bluetooth_5',
            name: '蓝牙数据传输测试',
            suite_name: 'bluetooth',
          },
          {
            test_case_id: 'hm_bluetooth_6',
            name: '蓝牙音频测试',
            suite_name: 'bluetooth',
          },
          {
            test_case_id: 'hm_bluetooth_7',
            name: '蓝牙BLE测试',
            suite_name: 'bluetooth',
          },
          {
            test_case_id: 'hm_bluetooth_8',
            name: '蓝牙功耗测试',
            suite_name: 'bluetooth',
          },
          {
            test_case_id: 'hm_bluetooth_9',
            name: '蓝牙距离测试',
            suite_name: 'bluetooth',
          },
          {
            test_case_id: 'hm_bluetooth_10',
            name: '蓝牙兼容性测试',
            suite_name: 'bluetooth',
          },
        ],
      },
      {
        name: 'wifi',
        cases: [
          {
            test_case_id: 'hm_wifi_1',
            name: 'WiFi扫描测试',
            suite_name: 'wifi',
          },
          {
            test_case_id: 'hm_wifi_2',
            name: 'WiFi连接测试',
            suite_name: 'wifi',
          },
          {
            test_case_id: 'hm_wifi_3',
            name: 'WiFi断开测试',
            suite_name: 'wifi',
          },
          {
            test_case_id: 'hm_wifi_4',
            name: 'WiFi信号测试',
            suite_name: 'wifi',
          },
          {
            test_case_id: 'hm_wifi_5',
            name: 'WiFi速率测试',
            suite_name: 'wifi',
          },
          {
            test_case_id: 'hm_wifi_6',
            name: 'WiFi漫游测试',
            suite_name: 'wifi',
          },
          {
            test_case_id: 'hm_wifi_7',
            name: 'WiFi功耗测试',
            suite_name: 'wifi',
          },
          {
            test_case_id: 'hm_wifi_8',
            name: 'WiFi加密测试',
            suite_name: 'wifi',
          },
          {
            test_case_id: 'hm_wifi_9',
            name: 'WiFi热点测试',
            suite_name: 'wifi',
          },
          {
            test_case_id: 'hm_wifi_10',
            name: 'WiFi频段测试',
            suite_name: 'wifi',
          },
        ],
      },
      {
        name: 'usb',
        cases: [
          { test_case_id: 'hm_usb_1', name: 'USB插入测试', suite_name: 'usb' },
          { test_case_id: 'hm_usb_2', name: 'USB拔出测试', suite_name: 'usb' },
          { test_case_id: 'hm_usb_3', name: 'USB识别测试', suite_name: 'usb' },
          { test_case_id: 'hm_usb_4', name: 'USB传输测试', suite_name: 'usb' },
          { test_case_id: 'hm_usb_5', name: 'USB充电测试', suite_name: 'usb' },
          { test_case_id: 'hm_usb_6', name: 'USB调试测试', suite_name: 'usb' },
          {
            test_case_id: 'hm_usb_7',
            name: 'USB兼容性测试',
            suite_name: 'usb',
          },
          { test_case_id: 'hm_usb_8', name: 'USB枚举测试', suite_name: 'usb' },
          { test_case_id: 'hm_usb_9', name: 'USB带宽测试', suite_name: 'usb' },
          {
            test_case_id: 'hm_usb_10',
            name: 'USB设备驱动测试',
            suite_name: 'usb',
          },
        ],
      },
    ],
    hulk: [
      {
        name: 'cpu',
        cases: [
          {
            test_case_id: 'hulk_cpu_1',
            name: 'CPU压测',
            suite_name: 'cpu',
          },
          {
            test_case_id: 'hulk_cpu_2',
            name: 'CPU多线程压测',
            suite_name: 'cpu',
          },
        ],
      },
      {
        name: 'memory',
        cases: [
          {
            test_case_id: 'hulk_memory_1',
            name: '内存压测',
            suite_name: 'memory',
          },
        ],
      },
      {
        name: 'network',
        cases: [
          {
            test_case_id: 'hulk_network_1',
            name: '网络带宽压测',
            suite_name: 'network',
          },
          {
            test_case_id: 'hulk_network_2',
            name: '网络并发压测',
            suite_name: 'network',
          },
        ],
      },
    ],
    'long-run': [
      {
        name: 'system',
        cases: [
          {
            test_case_id: 'longrun_system_1',
            name: '系统长时运行测试',
            suite_name: 'system',
          },
          {
            test_case_id: 'longrun_system_2',
            name: '系统稳定性长时测试',
            suite_name: 'system',
          },
        ],
      },
      {
        name: 'memory',
        cases: [
          {
            test_case_id: 'longrun_memory_1',
            name: '内存泄漏长时测试',
            suite_name: 'memory',
          },
          {
            test_case_id: 'longrun_memory_2',
            name: '内存使用长时监控',
            suite_name: 'memory',
          },
        ],
      },
    ],
    'micro-perf': [
      {
        name: 'api',
        cases: [
          {
            test_case_id: 'micro_api_1',
            name: '系统调用性能测试',
            suite_name: 'api',
          },
          {
            test_case_id: 'micro_api_2',
            name: '文件操作性能测试',
            suite_name: 'api',
          },
          {
            test_case_id: 'micro_api_3',
            name: '网络接口性能测试',
            suite_name: 'api',
          },
        ],
      },
      {
        name: 'memory',
        cases: [
          {
            test_case_id: 'micro_memory_1',
            name: '内存分配性能测试',
            suite_name: 'memory',
          },
          {
            test_case_id: 'micro_memory_2',
            name: '内存拷贝性能测试',
            suite_name: 'memory',
          },
        ],
      },
    ],
    'system-func': [
      {
        name: 'basic',
        cases: [
          {
            test_case_id: 'system_basic_1',
            name: '系统启动功能测试',
            suite_name: 'basic',
          },
          {
            test_case_id: 'system_basic_2',
            name: '系统关机功能测试',
            suite_name: 'basic',
          },
          {
            test_case_id: 'system_basic_3',
            name: '系统重启功能测试',
            suite_name: 'basic',
          },
        ],
      },
      {
        name: 'network',
        cases: [
          {
            test_case_id: 'system_network_1',
            name: '网络连接功能测试',
            suite_name: 'network',
          },
          {
            test_case_id: 'system_network_2',
            name: '网络配置功能测试',
            suite_name: 'network',
          },
        ],
      },
    ],
    'system-stability': [
      {
        name: 'stress',
        cases: [
          {
            test_case_id: 'stability_stress_1',
            name: '系统压力测试',
            suite_name: 'stress',
          },
          {
            test_case_id: 'stability_stress_2',
            name: '系统负载测试',
            suite_name: 'stress',
          },
        ],
      },
      {
        name: 'reboot',
        cases: [
          {
            test_case_id: 'stability_reboot_1',
            name: '系统重启稳定性测试',
            suite_name: 'reboot',
          },
          {
            test_case_id: 'stability_reboot_2',
            name: '系统长时间运行稳定性测试',
            suite_name: 'reboot',
          },
        ],
      },
    ],
    'system-perf': [
      {
        name: 'cpu',
        cases: [
          {
            test_case_id: 'perf_cpu_1',
            name: 'CPU性能测试',
            suite_name: 'cpu',
          },
          {
            test_case_id: 'perf_cpu_2',
            name: 'CPU多线程性能测试',
            suite_name: 'cpu',
          },
        ],
      },
      {
        name: 'memory',
        cases: [
          {
            test_case_id: 'perf_memory_1',
            name: '内存性能测试',
            suite_name: 'memory',
          },
          {
            test_case_id: 'perf_memory_2',
            name: '内存带宽测试',
            suite_name: 'memory',
          },
        ],
      },
      {
        name: 'storage',
        cases: [
          {
            test_case_id: 'perf_storage_1',
            name: '存储性能测试',
            suite_name: 'storage',
          },
          {
            test_case_id: 'perf_storage_2',
            name: '存储IO测试',
            suite_name: 'storage',
          },
        ],
      },
    ],
    compatibility: [
      {
        name: 'xts',
        cases: [
          {
            test_case_id: 'compat_xts_1',
            name: 'XTS兼容性测试',
            suite_name: 'xts',
          },
          {
            test_case_id: 'compat_xts_2',
            name: 'XTS安全测试',
            suite_name: 'xts',
          },
        ],
      },
      {
        name: 'app',
        cases: [
          {
            test_case_id: 'compat_app_1',
            name: '应用兼容性测试',
            suite_name: 'app',
          },
          {
            test_case_id: 'compat_app_2',
            name: '应用稳定性测试',
            suite_name: 'app',
          },
        ],
      },
    ],
    fuzzing: [
      {
        name: 'syzkaller',
        cases: [
          {
            test_case_id: 'fuzz_syzkaller_1',
            name: 'Syzkaller内核模糊测试',
            suite_name: 'syzkaller',
          },
          {
            test_case_id: 'fuzz_syzkaller_2',
            name: 'Syzkaller系统调用测试',
            suite_name: 'syzkaller',
          },
        ],
      },
      {
        name: 'ai',
        cases: [
          {
            test_case_id: 'fuzz_ai_1',
            name: 'AI生成测试用例',
            suite_name: 'ai',
          },
          { test_case_id: 'fuzz_ai_2', name: 'AI模糊测试', suite_name: 'ai' },
        ],
      },
    ],
    module: [
      {
        name: 'memory',
        cases: [
          {
            test_case_id: 'module_memory_1',
            name: '内存模块专项测试',
            suite_name: 'memory',
          },
          {
            test_case_id: 'module_memory_2',
            name: '内存管理测试',
            suite_name: 'memory',
          },
        ],
      },
      {
        name: 'filesystem',
        cases: [
          {
            test_case_id: 'module_fs_1',
            name: '文件系统专项测试',
            suite_name: 'filesystem',
          },
          {
            test_case_id: 'module_fs_2',
            name: '文件系统性能测试',
            suite_name: 'filesystem',
          },
          {
            test_case_id: 'module_fs_3',
            name: '文件系统稳定性测试',
            suite_name: 'filesystem',
          },
        ],
      },
      {
        name: 'network',
        cases: [
          {
            test_case_id: 'module_network_1',
            name: '网络模块专项测试',
            suite_name: 'network',
          },
          {
            test_case_id: 'module_network_2',
            name: '网络协议测试',
            suite_name: 'network',
          },
        ],
      },
    ],
  };

  private tasks = [
    {
      task_id: 'task_1',
      device_id: 'device_1',
      test_cases: ['suite_1+Test Case 1', 'suite_1+Test Case 2'],
      test_type: 'hm-test',
      status: 'completed',
      created_at: '2024-01-01T00:00:00Z',
      started_at: '2024-01-01T00:01:00Z',
      completed_at: '2024-01-01T00:02:00Z',
      result: 'All tests passed',
    },
    {
      task_id: 'task_2',
      device_id: 'device_2',
      test_cases: ['suite_3+Test Case 4'],
      test_type: 'hulk',
      status: 'running',
      created_at: '2024-01-01T00:03:00Z',
      started_at: '2024-01-01T00:04:00Z',
    },
    {
      task_id: 'task_3',
      device_id: 'local_device_1',
      test_cases: ['suite_4+Test Case 5', 'suite_4+Test Case 6'],
      test_type: 'long-run',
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
