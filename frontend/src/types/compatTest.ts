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

export interface CompatTestTask {
  id: number;
  taskId: string;
  agentType: AgentType;
  deviceId?: string;
  serverId?: string;
  version?: string;
  status: TaskStatusEnum;
  progress?: any;
  errorMessage?: string;
  createdBy: string;
  createdAt: string;
  updatedAt: string;
  submittedAt?: string;
  completedAt?: string;
}

export interface CompatTestResult {
  id: number;
  taskId: string;
  time: string;
  stage: string;
  testcases: string;
  testcasePath: string;
  summary: string;
  detail?: string;
  createdAt: string;
}

export interface CompatTestNotification {
  id: number;
  resultId: number;
  userId: string;
  content: string;
  isRead: boolean;
  readAt?: string;
  createdAt: string;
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
