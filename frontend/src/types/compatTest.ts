export enum AgentType {
  GENERATE = 'GENERATE',
  CHECK = 'CHECK',
  REFACTOR = 'REFACTOR',
  FIX = 'FIX',
}

export enum TaskStatusEnum {
  CREATED = 'CREATED',
  PENDING = 'PENDING',
  QUEUED = 'QUEUED',
  RUNNING = 'RUNNING',
  COMPLETED = 'COMPLETED',
  FAILED = 'FAILED',
  CANCELLED = 'CANCELLED',
  ERROR = 'ERROR',
}

export interface CreateTaskDto {
  agentType: AgentType;
  deviceId?: string;
  serverId?: string;
  version?: string;
}

export interface Device {
  deviceId: string;
  deviceName: string;
  deviceSn: string;
  deviceIp: string;
  status: string;
}

export interface Server {
  serverId: string;
  serverName: string;
  serverUrl: string;
  status: string;
}

export interface Version {
  version: string;
  releaseDate: string;
  description: string;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
}
