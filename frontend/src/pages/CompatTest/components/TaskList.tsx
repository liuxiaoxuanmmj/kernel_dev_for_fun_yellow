import React, { useEffect, useState } from 'react';
import { Table, Tag, Button, Spin } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import { compatTestService } from '../../../services/compatTest.service';
import type { CompatTestTask, TaskStatusEnum, AgentType } from '../../../types/compatTest';

interface TaskListProps {
  refreshTrigger?: number;
  onTaskSelect?: (task: CompatTestTask) => void;
}

export const TaskList: React.FC<TaskListProps> = ({
  refreshTrigger,
  onTaskSelect,
}) => {
  const [tasks, setTasks] = useState<CompatTestTask[]>([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });

  useEffect(() => {
    loadTasks();
  }, [refreshTrigger, pagination.current]);

  const loadTasks = async () => {
    setLoading(true);
    try {
      const result = await compatTestService.getTaskList({
        page: pagination.current,
        limit: pagination.pageSize,
      });
      setTasks(result.items);
      setPagination((prev) => ({ ...prev, total: result.total }));
    } catch (error) {
      console.error('Failed to load tasks:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRefresh = () => {
    loadTasks();
  };

  const getAgentTypeText = (type: AgentType) => {
    const map: Record<AgentType, string> = {
      GENERATE: '生成',
      CHECK: '检查',
      REFACTOR: '重构',
      FIX: '修复',
    };
    return map[type] || type;
  };

  const getStatusColor = (status: TaskStatusEnum) => {
    const colorMap: Record<TaskStatusEnum, string> = {
      CREATED: 'default',
      PENDING: 'processing',
      QUEUED: 'default',
      RUNNING: 'processing',
      COMPLETED: 'success',
      FAILED: 'error',
      CANCELLED: 'default',
      ERROR: 'error',
    };
    return colorMap[status] || 'default';
  };

  const getStatusText = (status: TaskStatusEnum) => {
    const map: Record<TaskStatusEnum, string> = {
      CREATED: '已创建',
      PENDING: '待处理',
      QUEUED: '排队中',
      RUNNING: '运行中',
      COMPLETED: '已完成',
      FAILED: '失败',
      CANCELLED: '已取消',
      ERROR: '错误',
    };
    return map[status] || status;
  };

  const columns = [
    {
      title: '任务ID',
      dataIndex: 'taskId',
      key: 'taskId',
      width: 200,
      ellipsis: true,
    },
    {
      title: '智能体类型',
      dataIndex: 'agentType',
      key: 'agentType',
      width: 120,
      render: (type: AgentType) => getAgentTypeText(type),
    },
    {
      title: '设备ID',
      dataIndex: 'deviceId',
      key: 'deviceId',
      width: 150,
      ellipsis: true,
    },
    {
      title: '服务器ID',
      dataIndex: 'serverId',
      key: 'serverId',
      width: 150,
      ellipsis: true,
    },
    {
      title: '版本',
      dataIndex: 'version',
      key: 'version',
      width: 120,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      render: (status: TaskStatusEnum) => (
        <Tag color={getStatusColor(status)}>{getStatusText(status)}</Tag>
      ),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (date: string) => new Date(date).toLocaleString('zh-CN'),
    },
    {
      title: '操作',
      key: 'action',
      width: 100,
      render: (_: any, record: CompatTestTask) => (
        <Button
          type="link"
          size="small"
          onClick={() => onTaskSelect?.(record)}
        >
          查看详情
        </Button>
      ),
    },
  ];

  return (
    <div>
      <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h3>任务历史</h3>
        <Button
          icon={<ReloadOutlined />}
          onClick={handleRefresh}
          loading={loading}
        >
          刷新
        </Button>
      </div>
      <Spin spinning={loading}>
        <Table
          columns={columns}
          dataSource={tasks}
          rowKey="taskId"
          pagination={{
            current: pagination.current,
            pageSize: pagination.pageSize,
            total: pagination.total,
            onChange: (page) => setPagination((prev) => ({ ...prev, current: page })),
          }}
          scroll={{ x: 1200 }}
        />
      </Spin>
    </div>
  );
};
