// 测试类型枚举
type TestType =
  | 'CIDE'
  | 'CONSIST'
  | 'LONG_RUN'
  | 'MICRO_PERF'
  | 'SYSTEM_FUNC'
  | 'SYSTEM_STABILITY'
  | 'SYSTEM_PERF'
  | 'COMPATIBILITY'
  | 'FUZZING'
  | 'MODULE';

// 任务状态枚举
type TaskStatusEnum =
  | 'CREATED'
  | 'PENDING'
  | 'QUEUED'
  | 'RUNNING'
  | 'COMPLETED'
  | 'FAILED'
  | 'CANCELLED'
  | 'ERROR';

export class TaskStatusEntity {
  id: number;
  taskId: string;
  status: TaskStatusEnum;
  message?: string;
  progress?: number;
  result?: string;
  forwarder?: string;
  supertestTaskId?: string;
  logLink?: string;
  isLocal: boolean;
  testCases: string[];
  currentTest?: string;
  testType: TestType;
  deviceId?: string;
  deviceSn?: string;
  deviceIp?: string;
  createdAt: Date;
  updatedAt: Date;
  submittedAt?: Date;
  completedAt?: Date;

  constructor(data: Partial<TaskStatusEntity>) {
    Object.assign(this, data);
  }
}
