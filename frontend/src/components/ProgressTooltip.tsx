import React, { useState, useEffect } from 'react';
import { Popover, Spin, Empty } from 'antd';
import dayjs from 'dayjs';
import issueService, { IssueProgress } from '../services/issue.service';

interface ProgressTooltipProps {
  issueId: string; // BigInt序列化为字符串
  children: React.ReactElement<any>; // 使用ReactElement<any>以支持任意props
  refreshKey?: number; // 用于触发刷新的key
}

const ProgressTooltip: React.FC<ProgressTooltipProps> = ({ issueId, children, refreshKey }) => {
  const [progress, setProgress] = useState<IssueProgress[]>([]);
  const [loading, setLoading] = useState(false);
  const [visible, setVisible] = useState(false);

  // 组件挂载时或refreshKey变化时加载进展数据
  useEffect(() => {
    if (issueId) {
      setLoading(true);
      issueService.getProgress(Number(issueId))
        .then((data) => {
          setProgress(data);
        })
        .catch((error) => {
          console.error('获取进展失败:', error);
          setProgress([]);
        })
        .finally(() => {
          setLoading(false);
        });
    }
  }, [issueId, refreshKey]); // 添加refreshKey依赖

  // 获取最新进展内容
  const latestProgress = progress.length > 0 ? progress[0].content : '';

  const handleVisibleChange = (newVisible: boolean) => {
    setVisible(newVisible);
  };

  const content = (
    <div style={{ maxHeight: 300, overflow: 'auto', minWidth: 200, maxWidth: 400 }}>
      {loading ? (
        <Spin />
      ) : progress.length === 0 ? (
        <Empty description="暂无进展记录" image={Empty.PRESENTED_IMAGE_SIMPLE} />
      ) : (
        progress.map((item) => (
          <div key={item.id} style={{ marginBottom: 8, paddingBottom: 8, borderBottom: '1px solid #f0f0f0' }}>
            <div style={{ fontSize: 12, color: '#666', marginBottom: 4 }}>
              {dayjs(item.createdAt).format('YYYY-MM-DD HH:mm')} - {(item as any).user?.displayName || (item as any).user?.username || '未知用户'}
            </div>
            <div style={{ fontSize: 13 }}>{item.content}</div>
          </div>
        ))
      )}
    </div>
  );

  // 克隆子组件并传递最新进展内容
  const childWithProgress = React.cloneElement(children, {
    currentProgress: latestProgress,
  });

  return (
    <Popover
      content={content}
      title="进展记录"
      open={visible}
      onOpenChange={handleVisibleChange}
      placement="rightTop"
      trigger="hover"
      mouseEnterDelay={0.3}
    >
      <div style={{ display: 'inline-block', width: '100%' }}>
        {childWithProgress}
      </div>
    </Popover>
  );
};

export default ProgressTooltip;
