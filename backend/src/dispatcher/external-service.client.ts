import { Injectable, Logger } from '@nestjs/common';
import axios, { AxiosInstance } from 'axios';

export interface ServiceConfig {
  deviceServiceUrl?: string;
  taskServiceUrl?: string;
}

export interface TaskSubmitRequest {
  task_id: string;
  callback_url: string;
  device_selection: {
    mode: 'specific' | 'pool';
    device_ids?: number[];
    device_model?: string;
  };
  test_type: string;
  test_cases: string[];
  test_commands: string[];
  flash_options?: any;
  run_duration?: number;
  is_remote?: boolean;
  device_type?: 'local' | 'remote';
}

export interface DeviceSelectRequest {
  device_model?: string;
  device_id?: string;
}

export interface DeviceSelectResponse {
  success: boolean;
  device?: {
    device_id: string;
    device_sn: string;
    device_model: string;
    status: string;
  };
  message?: string;
}

export interface DevicePoolInfo {
  device_model: string;
  total_count: number;
  available_count: number;
  busy_count: number;
  offline_count: number;
  error_count: number;
}

export interface DevicePoolResponse {
  device_pools: DevicePoolInfo[];
  total_devices: number;
  total_available: number;
}

export interface DevicePoolRawData {
  [deviceModel: string]: string[];
}

@Injectable()
export class ExternalServiceClient {
  private readonly logger = new Logger(ExternalServiceClient.name);
  private deviceServiceClient: AxiosInstance | null = null;
  private taskServiceClient: AxiosInstance | null = null;

  constructor() {
    const deviceServiceUrl = process.env.DEVICE_SERVICE_URL;
    const taskServiceUrl = process.env.TASK_SERVICE_URL;

    if (deviceServiceUrl) {
      this.deviceServiceClient = axios.create({
        baseURL: deviceServiceUrl,
        timeout: 30000,
        headers: { 'Content-Type': 'application/json' },
      });
      this.logger.log(`Device service client initialized: ${deviceServiceUrl}`);
    } else {
      this.logger.warn('DEVICE_SERVICE_URL is not configured');
    }

    if (taskServiceUrl) {
      this.taskServiceClient = axios.create({
        baseURL: taskServiceUrl,
        timeout: 30000,
        headers: { 'Content-Type': 'application/json' },
      });
      this.logger.log(`Task service client initialized: ${taskServiceUrl}`);
    } else {
      this.logger.warn('TASK_SERVICE_URL is not configured');
    }
  }

  isDeviceServiceAvailable(): boolean {
    return this.deviceServiceClient !== null;
  }

  isTaskServiceAvailable(): boolean {
    return this.taskServiceClient !== null;
  }

  getDeviceClient(): AxiosInstance | null {
    return this.deviceServiceClient;
  }

  getTaskClient(): AxiosInstance | null {
    return this.taskServiceClient;
  }

  async healthCheck(): Promise<{ device: boolean; task: boolean }> {
    const result = { device: false, task: false };

    if (this.deviceServiceClient) {
      try {
        await this.deviceServiceClient.get('/health');
        result.device = true;
      } catch (error) {
        this.logger.warn('Device service health check failed');
      }
    }

    if (this.taskServiceClient) {
      try {
        await this.taskServiceClient.get('/health');
        result.task = true;
      } catch (error) {
        this.logger.warn('Task service health check failed');
      }
    }

    return result;
  }

  async forwardToDeviceService(method: string, path: string, data?: any): Promise<any> {
    this.logger.log(`[forwardToDeviceService] 转发请求到Device Service`);
    this.logger.log(`[forwardToDeviceService] method: ${method}, path: ${path}`);
    this.logger.log(`[forwardToDeviceService] data: ${JSON.stringify(data)}`);

    if (!this.deviceServiceClient) {
      this.logger.error(`[forwardToDeviceService] Device service未配置, 请设置DEVICE_SERVICE_URL环境变量`);
      throw new Error('Device service is not configured. Please set DEVICE_SERVICE_URL environment variable.');
    }

    try {
      this.logger.log(`[forwardToDeviceService] 发送请求...`);
      const response = await this.deviceServiceClient.request({
        method,
        url: path,
        data,
      });
      this.logger.log(`[forwardToDeviceService] 请求成功, path: ${path}`);
      this.logger.log(`[forwardToDeviceService] 响应数据: ${JSON.stringify(response.data)}`);
      return response.data;
    } catch (error) {
      this.logger.error(`[forwardToDeviceService] 请求失败, method: ${method}, path: ${path}`);
      this.logger.error(`[forwardToDeviceService] 错误信息: ${error.message}`);
      if (error.response) {
        this.logger.error(`[forwardToDeviceService] 响应状态: ${error.response.status}`);
        this.logger.error(`[forwardToDeviceService] 响应数据: ${JSON.stringify(error.response.data)}`);
      }
      throw error;
    }
  }

  async forwardToTaskService(method: string, path: string, data?: any): Promise<any> {
    this.logger.log(`[forwardToTaskService] 转发请求到Task Service`);
    this.logger.log(`[forwardToTaskService] method: ${method}, path: ${path}`);
    this.logger.log(`[forwardToTaskService] data: ${JSON.stringify(data)}`);

    if (!this.taskServiceClient) {
      this.logger.error(`[forwardToTaskService] Task service未配置, 请设置TASK_SERVICE_URL环境变量`);
      throw new Error('Task service is not configured. Please set TASK_SERVICE_URL environment variable.');
    }

    try {
      this.logger.log(`[forwardToTaskService] 发送请求...`);
      const response = await this.taskServiceClient.request({
        method,
        url: path,
        data,
      });
      this.logger.log(`[forwardToTaskService] 请求成功, path: ${path}`);
      this.logger.log(`[forwardToTaskService] 响应数据: ${JSON.stringify(response.data)}`);
      return response.data;
    } catch (error) {
      this.logger.error(`[forwardToTaskService] 请求失败, method: ${method}, path: ${path}`);
      this.logger.error(`[forwardToTaskService] 错误信息: ${error.message}`);
      if (error.response) {
        this.logger.error(`[forwardToTaskService] 响应状态: ${error.response.status}`);
        this.logger.error(`[forwardToTaskService] 响应数据: ${JSON.stringify(error.response.data)}`);
      }
      throw error;
    }
  }

  async submitTaskToMaster(taskData: TaskSubmitRequest): Promise<any> {
    this.logger.log(`[submitTaskToMaster] ========== 提交任务到Master ==========`);
    this.logger.log(`[submitTaskToMaster] task_id: ${taskData.task_id}`);
    this.logger.log(`[submitTaskToMaster] test_type: ${taskData.test_type}`);
    this.logger.log(`[submitTaskToMaster] callback_url: ${taskData.callback_url}`);
    this.logger.log(`[submitTaskToMaster] device_selection: ${JSON.stringify(taskData.device_selection)}`);
    this.logger.log(`[submitTaskToMaster] test_cases count: ${taskData.test_cases?.length || 0}`);
    this.logger.log(`[submitTaskToMaster] test_cases: ${JSON.stringify(taskData.test_cases)}`);
    this.logger.log(`[submitTaskToMaster] flash_options: ${JSON.stringify(taskData.flash_options)}`);
    this.logger.log(`[submitTaskToMaster] run_duration: ${taskData.run_duration}`);
    this.logger.log(`[submitTaskToMaster] is_remote: ${taskData.is_remote}`);
    this.logger.log(`[submitTaskToMaster] device_type: ${taskData.device_type}`);

    if (!this.taskServiceClient) {
      this.logger.error(`[submitTaskToMaster] Task service未配置, 请设置TASK_SERVICE_URL环境变量`);
      throw new Error('Task service is not configured. Please set TASK_SERVICE_URL environment variable.');
    }

    try {
      this.logger.log(`[submitTaskToMaster] 发送POST请求到 /master/task/submit`);
      const response = await this.taskServiceClient.post('/master/task/submit', taskData);
      this.logger.log(`[submitTaskToMaster] 任务提交成功, task_id: ${taskData.task_id}`);
      this.logger.log(`[submitTaskToMaster] 响应数据: ${JSON.stringify(response.data)}`);
      return response.data;
    } catch (error) {
      this.logger.error(`[submitTaskToMaster] 任务提交失败, task_id: ${taskData.task_id}`);
      this.logger.error(`[submitTaskToMaster] 错误信息: ${error.message}`);
      if (error.response) {
        this.logger.error(`[submitTaskToMaster] 响应状态: ${error.response.status}`);
        this.logger.error(`[submitTaskToMaster] 响应数据: ${JSON.stringify(error.response.data)}`);
      }
      throw error;
    }
  }

  async selectDeviceFromMaster(request: DeviceSelectRequest): Promise<DeviceSelectResponse> {
    if (!this.deviceServiceClient) {
      throw new Error('Device service is not configured. Please set DEVICE_SERVICE_URL environment variable.');
    }

    try {
      this.logger.log(`Selecting device from master: ${JSON.stringify(request)}`);
      const response = await this.deviceServiceClient.post('/master/device/select', request);
      this.logger.log(`Device selected from master: ${JSON.stringify(response.data)}`);
      return response.data;
    } catch (error) {
      this.logger.error('Failed to select device from master', error);
      throw error;
    }
  }

  async getDevicePoolFromMaster(): Promise<DevicePoolResponse> {
    if (!this.deviceServiceClient) {
      throw new Error('Device service is not configured. Please set DEVICE_SERVICE_URL environment variable.');
    }

    try {
      this.logger.log('Fetching device pool from master...');
      const response = await this.deviceServiceClient.get('/master/device-pool');
      const rawData = response.data;

      this.logger.log(`Raw device pool response: ${JSON.stringify(rawData)}`);

      if (!rawData || !rawData.pools) {
        this.logger.warn('No pools data found in response');
        return { device_pools: [], total_devices: 0, total_available: 0 };
      }

      const excludeKeys = ['hdc_device', 'fastboot_device'];
      const devicePools: DevicePoolInfo[] = [];
      let totalDevices = 0;
      let totalAvailable = 0;

      // pools格式: { "Pixel 6": { "NORMAL": 2, "BUSY": 1, "OFFLINE": 2, "ERROR": 0 }, ... }
      for (const [deviceModel, statusCounts] of Object.entries(rawData.pools)) {
        if (!excludeKeys.includes(deviceModel) && typeof statusCounts === 'object' && statusCounts !== null) {
          const counts = statusCounts as { NORMAL?: number; BUSY?: number; OFFLINE?: number; ERROR?: number };
          
          const availableCount = counts.NORMAL || 0;
          const busyCount = counts.BUSY || 0;
          const offlineCount = counts.OFFLINE || 0;
          const errorCount = counts.ERROR || 0;
          const totalCount = availableCount + busyCount + offlineCount + errorCount;

          devicePools.push({
            device_model: deviceModel,
            total_count: totalCount,
            available_count: availableCount,
            busy_count: busyCount,
            offline_count: offlineCount,
            error_count: errorCount,
          });

          totalDevices += totalCount;
          totalAvailable += availableCount;

          this.logger.log(`Device model '${deviceModel}': total=${totalCount}, available=${availableCount}, busy=${busyCount}, offline=${offlineCount}, error=${errorCount}`);
        } else if (excludeKeys.includes(deviceModel)) {
          this.logger.debug(`Excluded connection type '${deviceModel}' from result`);
        }
      }

      const result: DevicePoolResponse = {
        device_pools: devicePools,
        total_devices: totalDevices,
        total_available: totalAvailable,
      };

      this.logger.log(`Filtered device pool result: ${JSON.stringify(result)}`);
      return result;
    } catch (error) {
      this.logger.error('Failed to get device pool from master', error);
      throw error;
    }
  }

  async updateDeviceStatus(deviceSn: string, status: string, taskId?: string): Promise<any> {
    if (!this.deviceServiceClient) {
      throw new Error('Device service is not configured. Please set DEVICE_SERVICE_URL environment variable.');
    }

    try {
      const response = await this.deviceServiceClient.post('/master/device/status', {
        device_sn: deviceSn,
        status,
        task_id: taskId,
      });
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to update device status: ${deviceSn}`, error);
      throw error;
    }
  }

  async registerClientToMaster(clientData: {
    client_id: string;
    ip: string;
    port: number;
    devices: any[];
  }): Promise<any> {
    if (!this.deviceServiceClient) {
      throw new Error('Device service is not configured. Please set DEVICE_SERVICE_URL environment variable.');
    }

    try {
      this.logger.log(`Registering client to master: ${clientData.client_id}`);
      const response = await this.deviceServiceClient.post('/master/client/register', clientData);
      this.logger.log(`Client registered to master: ${clientData.client_id}`);
      return response.data;
    } catch (error) {
      this.logger.error(`Failed to register client to master: ${clientData.client_id}`, error);
      throw error;
    }
  }

  async getTaskStatusFromMaster(taskId: number): Promise<any> {
    this.logger.log(`[getTaskStatusFromMaster] 查询Master任务状态, taskId: ${taskId}`);

    if (!this.taskServiceClient) {
      this.logger.warn(`[getTaskStatusFromMaster] Task service未配置, 返回null`);
      return null;
    }

    try {
      this.logger.log(`[getTaskStatusFromMaster] 发送GET请求到 /master/task/${taskId}/status`);
      const response = await this.taskServiceClient.get(`/master/task/${taskId}/status`);
      this.logger.log(`[getTaskStatusFromMaster] 查询成功, taskId: ${taskId}, 响应: ${JSON.stringify(response.data)}`);
      return response.data;
    } catch (error) {
      this.logger.error(`[getTaskStatusFromMaster] 查询失败, taskId: ${taskId}`);
      this.logger.error(`[getTaskStatusFromMaster] 错误信息: ${error.message}`);
      if (error.response) {
        this.logger.error(`[getTaskStatusFromMaster] 响应状态: ${error.response.status}`);
        this.logger.error(`[getTaskStatusFromMaster] 响应数据: ${JSON.stringify(error.response.data)}`);
      }
      return null;
    }
  }

  async batchGetTaskStatusFromMaster(taskIds: bigint[]): Promise<Map<bigint, any>> {
    this.logger.log(`[batchGetTaskStatusFromMaster] 批量查询Master任务状态, taskIds: ${JSON.stringify(taskIds)}`);
    
    const results = new Map<bigint, any>();
    
    if (!this.taskServiceClient) {
      this.logger.warn(`[batchGetTaskStatusFromMaster] Task service未配置, 返回空结果`);
      return results;
    }

    const promises = taskIds.map(async (taskId) => {
      try {
        const status = await this.getTaskStatusFromMaster(Number(taskId));
        if (status) {
          results.set(taskId, status);
        }
      } catch (error) {
        this.logger.warn(`[batchGetTaskStatusFromMaster] 查询任务状态失败, taskId: ${taskId}, error: ${error.message}`);
      }
    });

    await Promise.all(promises);
    
    this.logger.log(`[batchGetTaskStatusFromMaster] 批量查询完成, 成功: ${results.size}/${taskIds.length}`);
    return results;
  }
}
