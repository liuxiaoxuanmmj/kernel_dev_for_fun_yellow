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
  status: string;
  count: number;
}

export const FeedbackStatisticsModal: React.FC<FeedbackStatisticsModalProps> = ({
  visible,
  onCancel,
}) => {
  const [loading, setLoading] = useState(false);
  const [data, setData] = useState<StatisticsData[]>([]);

  useEffect(() => {
    if (visible) {
      fetchStatistics();
    }
  }, [visible]);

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
        Object.keys(stats[module]).forEach(status => {
          chartData.push({
            module,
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
    };
    return statusMap[status] || status;
  };

  const config = {
    data,
    isStack: true,
    xField: 'module',
    yField: 'count',
    seriesField: 'status',
    color: ['#1890ff', '#52c41a', '#faad14', '#ff4d4f', '#d9d9d9'],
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
  };

  return (
    <Modal
      title="意见统计报表"
      open={visible}
      onCancel={onCancel}
      footer={null}
      width={900}
    >
      {loading ? (
        <Spin />
      ) : (
        <Column {...config} />
      )}
    </Modal>
  );
};
