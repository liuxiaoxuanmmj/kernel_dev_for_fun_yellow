import React, { useState, useEffect } from 'react';
import { Modal, Spin, message } from 'antd';
import { Column } from '@ant-design/charts';
import { feedbackService } from '../../services/feedback.service';

interface FeedbackStatisticsModalProps {
  visible: boolean;
  onCancel: () => void;
}

interface StatisticsData {
  module: string;
  moduleWithOwner: string;
  status: string;
  count: number;
}

export const FeedbackStatisticsModal: React.FC<FeedbackStatisticsModalProps> = ({
  visible,
  onCancel,
}) => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<StatisticsData[]>([]);
  const [moduleConfigs, setModuleConfigs] = useState<any[]>([]);

  useEffect(() => {
    if (visible) {
      fetchModuleConfigs();
    }
  }, [visible]);

  useEffect(() => {
    if (visible && moduleConfigs.length > 0) {
      fetchStatistics();
    }
  }, [visible, moduleConfigs]);

  const fetchModuleConfigs = async () => {
    try {
      const configs = await feedbackService.getModuleConfigs();
      setModuleConfigs(configs);
    } catch (error: any) {
      console.error('获取模块配置失败:', error);
    }
  };

  const getPrimaryOwner = (moduleName: string): string => {
    const config = moduleConfigs.find(c => c.name === moduleName);
    if (!config || !config.Owners || config.Owners.length === 0) {
      return '-';
    }
    const primaryOwner = config.Owners.find((owner: any) => owner.isPrimary);
    if (primaryOwner) {
      return primaryOwner.User.displayName || primaryOwner.User.username;
    }
    // 如果没有主责任人,返回第一个责任人
    return config.Owners[0].User.displayName || config.Owners[0].User.username;
  };

  const fetchStatistics = async () => {
    try {
      setLoading(true);
      // 获取所有意见
      const result = await feedbackService.getFeedbackList({ page: 1, limit: 1000 });
      const feedbacks = result.items;

      // 统计每个模块各状态的数量
      const stats: { [key: string]: { [key: string]: number } } = {};

      feedbacks.forEach((feedback: any) => {
        const module = feedback.module || '未分类';
        const status = feedback.status;

        if (!stats[module]) {
          stats[module] = {};
        }
        if (!stats[module][status]) {
          stats[module][status] = 0;
        }
        stats[module][status]++;
      });

      // 转换为图表数据
      const chartData: StatisticsData[] = [];
      Object.keys(stats).forEach(module => {
        const owner = getPrimaryOwner(module);
        const moduleWithOwner = `${module}\n(${owner})`;
        Object.keys(stats[module]).forEach(status => {
          chartData.push({
            module,
            moduleWithOwner,
            status: getStatusText(status),
            count: stats[module][status],
          });
        });
      });

      setData(chartData);
    } catch (error: any) {
      console.error('获取统计数据失败:', error);
      message.error(error.message || '获取统计数据失败');
    } finally {
      setLoading(false);
    }
  };

  const getStatusText = (status: string): string => {
    const statusMap: { [key: string]: string } = {
      PENDING: '待认领',
      IN_PROGRESS: '处理中',
      RESOLVED: '已解决',
      REJECTED: '已拒绝',
      CLOSED: '已关闭',
      MERGED: '已归并',
    };
    return statusMap[status] || status;
  };

  // 根据状态设置不同颜色
  const getStatusColor = (status: string): string => {
    const colorMap: { [key: string]: string } = {
      '待认领': '#1890ff',      // 蓝色
      '处理中': '#722ed1',      // 紫色
      '已解决': '#52c41a',      // 绿色
      '已拒绝': '#ff4d4f',      // 红色
      '已关闭': '#8c8c8c',      // 灰色
      '已归并': '#13c2c2',      // 青色
    };
    return colorMap[status] || '#d9d9d9';
  };

  // 获取所有状态并按顺序排列
  const statusOrder = ['待认领', '处理中', '已解决', '已归并', '已拒绝', '已关闭'];
  const uniqueStatuses = Array.from(new Set(data.map(d => d.status)));
  const sortedStatuses = statusOrder.filter(s => uniqueStatuses.includes(s));
  const colors = sortedStatuses.map(status => getStatusColor(status));

  const config = {
    data,
    isStack: true,
    xField: 'moduleWithOwner',
    yField: 'count',
    seriesField: 'status',
    color: colors,
    label: {
      position: 'middle' as const,
      layout: [
        { type: 'interval-adjust-label' },
      ],
    },
    interactions: [
      { type: 'active-region', enable: false },
    ],
    legend: {
      position: 'top' as const,
    },
    xAxis: {
      label: {
        autoRotate: false,
        rotate: -45,
        style: {
          fontSize: 12,
        },
      },
    },
    yAxis: {
      label: {
        formatter: (text: string) => `${text}`,
      },
    },
    meta: {
      moduleWithOwner: {
        alias: '模块(责任人)',
      },
      count: {
        alias: '数量',
      },
    },
  };

  return (
    <Modal
      title="意见统计报表"
      open={visible}
      onCancel={onCancel}
      footer={null}
      width={1000}
    >
      {loading ? (
        <Spin />
      ) : (
        <Column {...config} />
      )}
    </Modal>
  );
};
