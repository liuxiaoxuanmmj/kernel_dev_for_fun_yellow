// 测试类型枚举 - 对应二级分类
type TestType =
  | 'KERNEL_FUNC_MEMORY'
  | 'KERNEL_FUNC_STORAGE'
  | 'KERNEL_FUNC_NETWORK'
  | 'KERNEL_FUNC_DRIVER'
  | 'KERNEL_FUNC_SCHEDULE'
  | 'KERNEL_FUNC_POWER'
  | 'KERNEL_FUNC_DFX'
  | 'KERNEL_FUNC_SECURITY'
  | 'KERNEL_FUNC_MICROKERNEL'
  | 'SYSTEM_FUNC'
  | 'MICRO_PERF'
  | 'SYSTEM_PERF'
  | 'KERNEL_STABILITY'
  | 'SYSTEM_STABILITY'
  | 'COMPAT_OPEN_SOURCE'
  | 'HMKCTS'
  | 'APP_COMPAT'
  | 'RHONGMENG'
  | 'SYZKALLER'
  | 'DT_FUZZ'
  | 'TRINITY'
  | 'COCCINELLE';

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
