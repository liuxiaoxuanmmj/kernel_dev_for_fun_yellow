import api from './api';

export interface SecurityTestSubmitRequest {
  brainafkEnabled: boolean;       // 前端标记，后端根据 apiKey 是否存在决定行为
  apiKey?: string;                // API Key → 注入到 TOML 的 claude_auth_token（可选，未提供时使用原始 brainafk.toml）
  apiBaseUrl?: string;            // API Base URL → 注入到 TOML 的 claude_base_url（必须与 API Key 配对）
  scanMode?: string;
  scanModules?: string;           // 扫描模块JSON → --modules-json 参数（原 string[]，改为文本输入 string）
  scanModulePath: string;         // 扫描模块路径 → scan 的 PROJECT_PATH 参数（原名 targetPath）
  description?: string;           // 描述 → --description 参数
  phases?: string;                // 扫描阶段 → --phases 参数
  logFile?: string;               // 日志文件名
  dockerContainerName: string;    // Docker 容器名称
  nodeId: number;                 // 从节点选择器获得的节点 ID
  deviceIp?: string;
  device_type?: 'local' | 'remote';
}

export interface SecurityTestSubmitResponse {
  success: boolean;
  task_id?: number;
  message?: string;
  step?: string;
  currentTest?: any;
}

export interface SecurityTestTaskStatusResponse {
  success: boolean;
  task_id?: number;
  status?: string;
  message?: string;
  currentTest?: any;
  logTail?: string;
}

export const securityTestService = {
  submitSecurityTest: async (data: SecurityTestSubmitRequest): Promise<SecurityTestSubmitResponse> => {
    const response = await api.post('/security-test/submit', data, { timeout: 120000 });
    return response.data;
  },

  getTaskStatus: async (taskId: number): Promise<SecurityTestTaskStatusResponse> => {
    const response = await api.get(`/security-test/tasks/${taskId}`);
    return response.data;
  },

  cancelTask: async (taskId: number): Promise<SecurityTestSubmitResponse> => {
    const response = await api.post(`/security-test/tasks/${taskId}/cancel`);
    return response.data;
  },
};

export default securityTestService;