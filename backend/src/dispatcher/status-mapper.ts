import { Logger } from '@nestjs/common';

const logger = new Logger('StatusMapper');

export type MasterTaskStatus = 'pending' | 'assigned' | 'running' | 'paused' | 'completed' | 'failed' | 'cancelled' | 'expired';

export type DbTaskStatus = 'CREATED' | 'PENDING' | 'QUEUED' | 'SCHEDULED' | 'RUNNING' | 'TERMINATED' | 'COMPLETED' | 'FAILED' | 'CANCELLED' | 'ERROR';

export type TestServiceStatus = 'NOT_EXECUTED' | 'WAITING' | 'EXECUTING' | 'COMPLETED' | 'TERMINATED' | 'ERROR';

const DB_TO_SERVICE_STATUS_MAP: Record<DbTaskStatus, TestServiceStatus> = {
  CREATED: 'NOT_EXECUTED',
  PENDING: 'WAITING',
  QUEUED: 'WAITING',
  SCHEDULED: 'WAITING',
  RUNNING: 'EXECUTING',
  TERMINATED: 'TERMINATED',
  COMPLETED: 'COMPLETED',
  FAILED: 'ERROR',
  CANCELLED: 'TERMINATED',
  ERROR: 'ERROR',
};

export function mapDbStatusToServiceStatus(dbStatus: string): TestServiceStatus {
  const normalizedStatus = dbStatus.toUpperCase() as DbTaskStatus;
  if (DB_TO_SERVICE_STATUS_MAP[normalizedStatus]) {
    return DB_TO_SERVICE_STATUS_MAP[normalizedStatus];
  }
  logger.warn(`未知的数据库状态: ${dbStatus}, 默认映射为 NOT_EXECUTED`);
  return 'NOT_EXECUTED';
}

const MASTER_TO_DB_STATUS_MAP: Record<MasterTaskStatus, DbTaskStatus> = {
  pending: 'PENDING',
  assigned: 'SCHEDULED',
  running: 'RUNNING',
  paused: 'QUEUED',
  completed: 'COMPLETED',
  failed: 'FAILED',
  cancelled: 'CANCELLED',
  expired: 'ERROR',
};

const DB_STATUS_VALUES: Set<string> = new Set([
  'CREATED',
  'PENDING',
  'QUEUED',
  'SCHEDULED',
  'RUNNING',
  'TERMINATED',
  'COMPLETED',
  'FAILED',
  'CANCELLED',
  'ERROR',
]);

export function mapMasterStatusToDb(masterStatus: string): DbTaskStatus {
  if (DB_STATUS_VALUES.has(masterStatus.toUpperCase())) {
    return masterStatus.toUpperCase() as DbTaskStatus;
  }

  const normalizedStatus = masterStatus.toLowerCase() as MasterTaskStatus;
  
  if (MASTER_TO_DB_STATUS_MAP[normalizedStatus]) {
    return MASTER_TO_DB_STATUS_MAP[normalizedStatus];
  }

  logger.warn(`未知的Master状态: ${masterStatus}, 默认映射为 ERROR`);
  return 'ERROR';
}

export function isValidDbStatus(status: string): status is DbTaskStatus {
  return DB_STATUS_VALUES.has(status.toUpperCase());
}

export function getMasterStatusMapping(): Record<MasterTaskStatus, DbTaskStatus> {
  return { ...MASTER_TO_DB_STATUS_MAP };
}
