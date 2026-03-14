// 转发器信息接口
export interface ForwarderInfo {
  forwarder_id: string;
  name: string;
  host: string;
  port: number;
  supertest_port: number;
  callback_url: string;
  devices: DeviceInfo[];
  status: string;
  registered_at: string;
  last_heartbeat: string;
}

// 设备信息接口
export interface DeviceInfo {
  device_id: string;
  device_name?: string;
  device_model?: string;
  device_sn: string;
  ip_address: string;
  status: 'online' | 'offline' | 'busy' | 'free' | 'error';
  device_version?: string;
  capabilities?: string[];
  last_health_check?: string;
  error_message?: string;
}

// 测试用例服务接口
export interface TestcaseServiceInterface {
  create(data: any): Promise<any>;
  findAll(params?: {
    skip?: number;
    take?: number;
    where?: any;
    orderBy?: any;
  }): Promise<{ testcases: any[]; total: number }>;
  findOne(id: number): Promise<any>;
  update(id: number, data: any): Promise<any>;
  delete(id: number): Promise<any>;
  getPrefixes(): Promise<string[]>;
  getSuitesByPrefix(prefix: string): Promise<string[]>;
  syncFromCIDA(): Promise<{ success: boolean; message: string; synced_count: number; created_count: number; updated_count: number }>;
  getTestcasesBySuite(prefix: string, suite: string): Promise<any[]>;
}

// 任务服务接口
export interface TaskServiceInterface {
  create(data: any): Promise<any>;
  findAll(params?: {
    skip?: number;
    take?: number;
    where?: any;
  }): Promise<any[]>;
  findOne(taskId: string): Promise<any>;
  update(taskId: string, data: any): Promise<any>;
  delete(taskId: string): Promise<any>;
  updateStatus(taskId: string, status: string): Promise<any>;
}

// 转发器服务接口
export interface ForwarderServiceInterface {
  getForwarders(): Promise<ForwarderInfo[]>;
  getForwarderById(id: string): Promise<ForwarderInfo | null>;
  registerForwarder(forwarder: any): Promise<ForwarderInfo>;
  updateHeartbeat(id: string): Promise<ForwarderInfo | null>;
  unregisterForwarder(id: string): Promise<ForwarderInfo | null>;
  getForwarderDevices(id: string): Promise<any[]>;
  addDeviceToForwarder(forwarderId: string, device: any): Promise<any>;
  removeDeviceFromForwarder(
    forwarderId: string,
    deviceId: string,
  ): Promise<any>;
  cleanupExpiredForwarders(): Promise<void>;
  // 新添加的接口方法
  register(forwarder: any): Promise<ForwarderInfo>;
  heartbeat(forwarderId: string): Promise<ForwarderInfo | null>;
  refreshDevices(
    forwarderId: string,
    devices: DeviceInfo[],
  ): Promise<DeviceInfo[]>;
  unregister(forwarderId: string): Promise<ForwarderInfo | null>;
  getOnlineForwarders(): Promise<ForwarderInfo[]>;
  getForwarder(forwarderId: string): Promise<ForwarderInfo | null>;
  selectForwarder(criteria: any): Promise<ForwarderInfo | null>;
  submitTask(forwarderId: string, task: any): Promise<any>;
  getDeviceStats(): Promise<any>;
}

// 设备服务接口
export interface DeviceServiceInterface {
  getDevices(): Promise<DeviceInfo[]>;
  getDeviceById(id: string): Promise<DeviceInfo | null>;
  getLocalDevices(): Promise<DeviceInfo[]>;
  getRemoteDevices(): Promise<DeviceInfo[]>;
  getDevicesByStatus(
    status: 'online' | 'offline' | 'busy' | 'free',
  ): Promise<DeviceInfo[]>;
  registerDevice(device: any): Promise<DeviceInfo>;
  updateHeartbeat(id: string): Promise<DeviceInfo | null>;
  updateStatus(
    id: string,
    status: 'online' | 'offline' | 'busy' | 'free',
  ): Promise<DeviceInfo | null>;
  unregisterDevice(id: string): Promise<DeviceInfo | null>;
  cleanupExpiredDevices(): Promise<void>;
}

// 回调服务接口
export interface CallbackServiceInterface {
  handleTaskCallback(taskId: string, data: any): Promise<any>;
  handleDeviceCallback(deviceId: string, data: any): Promise<any>;
  handleForwarderCallback(forwarderId: string, data: any): Promise<any>;
}

// 设备状态服务接口
export interface DeviceStatusServiceInterface {
  markDeviceBusy(
    ip: string,
    sn: string,
    taskId: string,
    expiration?: number,
  ): Promise<boolean>;
  markDeviceFree(ip: string, sn: string): Promise<boolean>;
  getDeviceStatus(
    ip: string,
    sn: string,
  ): Promise<{ status: 'busy' | 'free'; taskId?: string }>;
  getDevicesStatus(
    devices: Array<{ ip: string; sn: string }>,
  ): Promise<
    Array<{ ip: string; sn: string; status: 'busy' | 'free'; taskId?: string }>
  >;
}

// 任务状态服务接口
export interface TaskStatusServiceInterface {
  create(data: any): Promise<any>;
  findOne(taskId: string): Promise<any>;
  update(taskId: string, data: any): Promise<any>;
  delete(taskId: string): Promise<any>;
  getTasks(params?: {
    skip?: number;
    take?: number;
    where?: any;
    orderBy?: any;
  }): Promise<{ tasks: any[]; total: number }>;
  updateSupertestInfo(taskId: string, supertestTaskId: string): Promise<any>;
  cleanupExpiredStatuses(): Promise<number>;
  getTasksByStatus(status: string): Promise<any[]>;
  getTasksByDeviceId(deviceId: string): Promise<any[]>;
}

// 自定义任务发送服务接口
export interface CustomTaskSenderServiceInterface {
  submitCustomTask(taskData: any): Promise<any>;
  pollTaskResult(taskId: string, timeout?: number): Promise<any>;
  saveTaskResult(taskId: string, result: any): Promise<any>;
  buildCommand(testType: string, testCase: string): string;
  stopStressTask(taskId: string): Promise<any>;
  getStressLog(taskId: string): Promise<any>;
  getStressStatus(taskId: string): Promise<any>;
}
