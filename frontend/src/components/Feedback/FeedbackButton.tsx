import React, { useState, useRef, useEffect } from 'react';
import { Button, Dropdown, Badge } from 'antd';
import { MessageOutlined, PlusOutlined, FileTextOutlined } from '@ant-design/icons';
import type { MenuProps } from 'antd';
import { CreateFeedbackModal } from './CreateFeedbackModal';
import { FeedbackListModal } from './FeedbackListModal';
import { feedbackService } from '../../services/feedback.service';

export const FeedbackButton: React.FC = () => {
  const [createVisible, setCreateVisible] = useState(false);
  const [listVisible, setListVisible] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [darkMode, setDarkMode] = useState(true);
  const buttonRef = useRef<HTMLDivElement>(null);
  // 【2026-04-09】使用ref防止重复请求
  const hasFetched = useRef(false);

  useEffect(() => {
    // 检测当前主题
    const checkDarkMode = () => {
      const isDark = document.documentElement.classList.contains('dark') ||
                     document.body.classList.contains('dark') ||
                     window.matchMedia('(prefers-color-scheme: dark)').matches;
      setDarkMode(isDark);
    };

    checkDarkMode();
    
    // 【2026-04-09】防止React StrictMode导致的重复请求
    if (!hasFetched.current) {
      hasFetched.current = true;
      fetchPendingCount();
    }

    // 每30秒刷新一次待处理数量
    const interval = setInterval(fetchPendingCount, 30000);

    // 监听主题变化
    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });

    return () => {
      clearInterval(interval);
      observer.disconnect();
    };
  }, []);

  const fetchPendingCount = async () => {
    try {
      const stats = await feedbackService.getStatistics();
      setPendingCount(stats.pending);
    } catch (error) {
      console.error('获取待处理数量失败:', error);
    }
  };

  const handleCreateSuccess = () => {
    fetchPendingCount();
  };

  const handleListClose = () => {
    setListVisible(false);
    fetchPendingCount();
  };

  const menuItems: MenuProps['items'] = [
    {
      key: 'create',
      icon: <PlusOutlined />,
      label: '新增意见',
      onClick: () => setCreateVisible(true),
    },
    {
      key: 'list',
      icon: <FileTextOutlined />,
      label: '查看意见',
      onClick: () => setListVisible(true),
    },
  ];

  return (
    <>
      <div ref={buttonRef}>
        <Badge count={pendingCount} offset={[-5, 5]} style={{ backgroundColor: '#ff4d4f' }}>
          <Dropdown 
            menu={{ 
              items: menuItems,
              style: { minWidth: '150px' }
            }} 
            trigger={['click']} 
            placement="bottomRight"
          >
            <Button
              type="text"
              icon={<MessageOutlined />}
              style={{
                color: darkMode ? '#fff' : '#1890ff',
                fontSize: '14px',
                height: '32px',
                padding: '0 12px',
                fontWeight: '600',
                backgroundColor: darkMode ? 'rgba(255, 255, 255, 0.15)' : 'rgba(24, 144, 255, 0.1)',
                borderRadius: '4px',
                border: darkMode ? '1px solid rgba(255, 255, 255, 0.3)' : '1px solid rgba(24, 144, 255, 0.3)',
                backdropFilter: 'blur(4px)',
              }}
              onMouseEnter={(e) => {
                e.currentTarget.style.backgroundColor = darkMode ? 'rgba(255, 255, 255, 0.25)' : 'rgba(24, 144, 255, 0.2)';
                e.currentTarget.style.borderColor = darkMode ? 'rgba(255, 255, 255, 0.5)' : 'rgba(24, 144, 255, 0.5)';
              }}
              onMouseLeave={(e) => {
                e.currentTarget.style.backgroundColor = darkMode ? 'rgba(255, 255, 255, 0.15)' : 'rgba(24, 144, 255, 0.1)';
                e.currentTarget.style.borderColor = darkMode ? 'rgba(255, 255, 255, 0.3)' : 'rgba(24, 144, 255, 0.3)';
              }}
            >
              意见
            </Button>
          </Dropdown>
        </Badge>
      </div>

      <CreateFeedbackModal
        visible={createVisible}
        onCancel={() => setCreateVisible(false)}
        onSuccess={handleCreateSuccess}
      />

      <FeedbackListModal
        visible={listVisible}
        onCancel={handleListClose}
      />
    </>
  );
};
