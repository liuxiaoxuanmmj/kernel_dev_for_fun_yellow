import api from './api';

export interface Node {
  id: number;
  hostname: string;
  ipAddress: string;
  description?: string;
  lastHeartbeat?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  creator?: {
    username: string;
    email: string;
  };
  // SSH连接信息
  sshUsername?: string;
  sshPassword?: string;
  sshPort?: number;
  // 系统信息
  osType?: string;
  // Docker环境配置
  isDocker?: boolean;
  dockerContainerName?: string;
  // 是否启用
  enabled?: boolean;
  // 资源信息
  totalCpuCores?: number;
  totalMemoryBytes?: bigint;
  totalStorageBytes?: bigint;
  loadScore?: number;
  // 实时负载信息（通过SSH获取）
  usedMemoryBytes?: bigint;
  usedStorageBytes?: bigint;
  cpuUsagePercent?: number;
  memoryUsagePercent?: number;
  storageUsagePercent?: number;
  // Worker能力配置
  isWorkerEnabled?: boolean;
  maxConcurrentDevices?: number;
  currentDeviceCount?: number;
  // 节点类型标识
  isMasterNode?: boolean;
  masterIp?: string;
}

export interface CreateNodeDto {
  hostname: string;
  ipAddress: string;
  description?: string;
  // SSH连接信息
  sshUsername?: string;
  sshPassword?: string;
  sshPort?: number;
  // 系统信息
  osType?: string;
  // Docker环境配置
  isDocker?: boolean;
  dockerContainerName?: string;
  // 是否启用
  enabled?: boolean;
  // Worker能力配置（可选，用于注册为worker）
  isWorkerEnabled?: boolean;
  maxConcurrentDevices?: number;
  // 节点类型（可选，默认为worker）
  isMasterNode?: boolean;
  masterIp?: string;
}

export interface UpdateNodeDto {
  description?: string;
  // SSH连接信息
  sshUsername?: string;
  sshPassword?: string;
  sshPort?: number;
  // 系统信息
  osType?: string;
  // Docker环境配置
  isDocker?: boolean;
  dockerContainerName?: string;
  // 是否启用
  enabled?: boolean;
  isWorkerEnabled?: boolean;
  maxConcurrentDevices?: number;
}

export interface LoadReportDto {
  cpuUsagePercent: number;        // CPU使用率(0-100)
  memoryUsagePercent: number;     // 内存使用率(0-100)
  storageUsagePercent: number;    // 存储使用率(0-100)
  cpuCores: number;               // CPU核心数
  memoryUsedBytes: bigint;        // 已使用内存字节数
  memoryTotalBytes: bigint;       // 总内存字节数
  storageUsedBytes: bigint;       // 已使用存储字节数
  storageTotalBytes: bigint;      // 总存储字节数
}

export interface NodeLoadHistory {
  id: number;
  nodeId: number;
  timestamp: string;
  cpuUsagePercent: number;
  memoryUsagePercent: number;
  storageUsagePercent: number;
  cpuCores: number;
  memoryUsedBytes: bigint;
  memoryTotalBytes: bigint;
  storageUsedBytes: bigint;
  storageTotalBytes: bigint;
}

export interface NodeStats {
  hostname: string;
  ipAddress: string;
  cpuUsage: number;
  memUsage: number;
  totalSpace: number;
  usedSpace: number;
  availSpace: number;
  storagePercent: number;
  deviceCount: number;
  osType: string;
}

export const nodesService = {
  create: async (data: CreateNodeDto): Promise<Node> => {
    const response = await api.post('/nodes', data);
    return response.data;
  },

  findAll: async (): Promise<Node[]> => {
    const response = await api.get('/nodes');
    return response.data;
  },

  findOne: async (id: number): Promise<Node> => {
    const response = await api.get(`/nodes/${id}`);
    return response.data;
  },

  update: async (id: number, data: UpdateNodeDto): Promise<Node> => {
    const response = await api.put(`/nodes/${id}`, data);
    return response.data;
  },

  remove: async (id: number): Promise<void> => {
    await api.delete(`/nodes/${id}`);
  },

  heartbeat: async (id: number): Promise<Node> => {
    const response = await api.post(`/nodes/${id}/heartbeat`);
    return response.data;
  },

  getOnlineNodes: async (): Promise<Node[]> => {
    const response = await api.get('/nodes/status/online');
    return response.data;
  },

  getIdleNodes: async (): Promise<Node[]> => {
    const response = await api.get('/nodes/status/idle');
    return response.data;
  },

  setBusy: async (id: number): Promise<Node> => {
    const response = await api.put(`/nodes/${id}/busy`);
    return response.data;
  },

  setIdle: async (id: number): Promise<Node> => {
    const response = await api.put(`/nodes/${id}/idle`);
    return response.data;
  },

  /**
   * Worker节点上报负载信息
   */
  reportLoad: async (id: number, data: LoadReportDto): Promise<Node> => {
    const response = await api.post(`/nodes/${id}/load-report`, data);
    return response.data;
  },

  /**
   * 获取节点负载历史
   */
  getLoadHistory: async (id: number, minutes: number = 30): Promise<NodeLoadHistory[]> => {
    const response = await api.get(`/nodes/${id}/load-history`, {
      params: { minutes }
    });
    return response.data;
  },

  /**
   * Master选择最佳worker节点
   */
  selectBestWorker: async (): Promise<Node | null> => {
    const response = await api.get('/nodes/select-worker');
    return response.data;
  },

  /**
   * 获取所有节点的负载统计
   */
  getNodesLoadStats: async (): Promise<Node[]> => {
    const response = await api.get('/nodes/load-stats');
    return response.data;
  },

  /**
   * 手动触发计算节点负载评分
   */
  calculateLoadScore: async (id: number, minutes: number = 5): Promise<{ success: boolean; message: string }> => {
    const response = await api.put(`/nodes/${id}/calculate-load-score`, null, {
      params: { minutes }
    });
    return response.data;
  },

  /**
   * 通过SSH主动获取单个节点的状态信息
   */
  getNodeStatusViaSsh: async (id: number): Promise<{ success: boolean; data?: NodeStats }> => {
    const response = await api.post(`/nodes/${id}/ssh-status`);
    return response.data;
  },

  /**
   * 通过SSH主动获取所有节点的状态信息
   */
  getAllNodesStatusViaSsh: async (): Promise<{ success: boolean; data: { nodeId: number; stats: NodeStats | null; success: boolean }[] }> => {
    const response = await api.post('/nodes/ssh-status');
    return response.data;
  },

  /**
   * 通过SSH执行命令
   */
  executeSshCommand: async (id: number, command: string): Promise<{ success: boolean; output?: string; error?: string }> => {
    const response = await api.post(`/nodes/${id}/ssh-exec`, { command });
    return response.data;
  },

  /**
   * 创建SSH会话
   */
  createSshSession: async (id: number): Promise<{ success: boolean; output?: string }> => {
    const response = await api.post(`/nodes/${id}/ssh-connect`);
    return response.data;
  },

  /**
   * 在SSH会话中执行命令
   */
  executeInSshSession: async (id: number, command: string): Promise<{ success: boolean }> => {
    const response = await api.post(`/nodes/${id}/ssh-session-exec`, { command });
    return response.data;
  },

  /**
   * 获取SSH会话输出
   */
  getSshSessionOutput: async (id: number): Promise<{ success: boolean; output?: string }> => {
    const response = await api.get(`/nodes/${id}/ssh-session-output`);
    return response.data;
  },

  /**
   * 关闭SSH会话
   */
  closeSshSession: async (id: number): Promise<void> => {
    await api.delete(`/nodes/${id}/ssh-session`);
  },
};
