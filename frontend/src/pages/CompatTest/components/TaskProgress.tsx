import React from 'react';
import { Card, Progress, Alert } from 'antd';
import {
  LoadingOutlined,
  CheckCircleOutlined,
  CloseCircleOutlined,
  ClockCircleOutlined,
} from '@ant-design/icons';
import type { TaskStatusEnum } from '../../../types/compatTest';

interface TaskProgressProps {
  taskId: string;
  status: TaskStatusEnum;
  progress?: {
    stage: string;
    percentage: number;
    message?: string;
  };
  errorMessage?: string;
}

export const TaskProgress: React.FC<TaskProgressProps> = ({
  taskId,
  status,
  progress,
  errorMessage,
}) => {
  const getStatusIcon = (status: TaskStatusEnum) => {
    switch (status) {
      case 'RUNNING':
        return <LoadingOutlined style={{ fontSize: 24 }} />;
      case 'COMPLETED':
        return <CheckCircleOutlined style={{ fontSize: 24, color: '#52c41a' }} />;
      case 'FAILED':
        return <CloseCircleOutlined style={{ fontSize: 24, color: '#ff4d4f' }} />;
      default:
        return <ClockCircleOutlined style={{ fontSize: 24 }} />;
    }
  };

  const getStatusText = (status: TaskStatusEnum) => {
    const statusMap: Record<TaskStatusEnum, string> = {
      CREATED: '已创建',
      PENDING: '待处理',
      QUEUED: '排队中',
      RUNNING: '运行中',
      COMPLETED: '已完成',
      FAILED: '失败',
      CANCELLED: '已取消',
      ERROR: '错误',
    };
    return statusMap[status] || status;
  };

  return (
    <Card
      title={
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <span>任务ID: {taskId}</span>
          {getStatusIcon(status)}
        </div>
      }
      style={{ marginBottom: 24 }}
    >
      <div style={{ marginBottom: 16 }}>
        <strong>状态：</strong>
        <span style={{ marginLeft: 8 }}>{getStatusText(status)}</span>
      </div>

      {status === 'RUNNING' && progress && (
        <div>
          <div style={{ marginBottom: 8 }}>
            <strong>当前阶段：</strong>
            <span style={{ marginLeft: 8 }}>{progress.stage}</span>
          </div>
          <Progress percent={progress.percentage} />
          {progress.message && (
            <div style={{ marginTop: 8, color: '#666' }}>{progress.message}</div>
          )}
        </div>
      )}

      {status === 'FAILED' && errorMessage && (
        <Alert
          message="任务失败"
          description={errorMessage}
          type="error"
          showIcon
        />
      )}
    </Card>
  );
};
