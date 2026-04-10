import React, { useState, useRef, useEffect } from 'react';
import { Badge, Tooltip } from 'antd';
import { MessageOutlined, PlusOutlined, FileTextOutlined } from '@ant-design/icons';
import { CreateFeedbackModal } from './CreateFeedbackModal';
import { FeedbackListModal } from './FeedbackListModal';
import { feedbackService } from '../../services/feedback.service';

export const FeedbackButton: React.FC = () => {
  const [createVisible, setCreateVisible] = useState(false);
  const [listVisible, setListVisible] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);
  const [expanded, setExpanded] = useState(false);
  
  // 拖动相关状态
  const [position, setPosition] = useState({ right: 10, top: 10 });
  const [isDragging, setIsDragging] = useState(false);
  const dragStartPos = useRef({ x: 0, y: 0 });
  const buttonRef = useRef<HTMLDivElement>(null);
  const [darkMode, setDarkMode] = useState(false);

  // 检测主题
  useEffect(() => {
    const checkDarkMode = () => {
      const isDark = document.documentElement.classList.contains('dark') ||
                     document.body.classList.contains('dark') ||
                     window.matchMedia('(prefers-color-scheme: dark)').matches;
      setDarkMode(isDark);
    };

    checkDarkMode();

    const observer = new MutationObserver(checkDarkMode);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    observer.observe(document.body, { attributes: true, attributeFilter: ['class'] });

    return () => observer.disconnect();
  }, []);

  // 注入动画样式
  useEffect(() => {
    const styleId = 'feedback-button-animations';
    if (!document.getElementById(styleId)) {
      const style = document.createElement('style');
      style.id = styleId;
      style.textContent = `
        @keyframes fadeIn {
          from {
            opacity: 0;
            transform: translateX(20px);
          }
          to {
            opacity: 1;
            transform: translateX(0);
          }
        }
      `;
      document.head.appendChild(style);
    }
  }, []);
  
  // 【2026-04-09】使用ref防止重复请求
  const hasFetched = useRef(false);

  useEffect(() => {
    // 【2026-04-09】防止React StrictMode导致的重复请求
    if (!hasFetched.current) {
      hasFetched.current = true;
      fetchPendingCount();
    }

    // 每30秒刷新一次待处理数量
    const interval = setInterval(fetchPendingCount, 30000);

    return () => {
      clearInterval(interval);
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

  // 拖动处理
  const handleMouseDown = (e: React.MouseEvent) => {
    // 如果点击的是按钮内部，不触发拖动
    if ((e.target as HTMLElement).closest('.feedback-action-btn')) {
      return;
    }
    
    setIsDragging(true);
    dragStartPos.current = {
      x: e.clientX + position.right,
      y: e.clientY - position.top
    };
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;

      const newRight = dragStartPos.current.x - e.clientX;
      const newTop = e.clientY - dragStartPos.current.y;

      // 限制在可视区域内
      const maxRight = window.innerWidth - 60;
      const maxTop = window.innerHeight - 60;

      setPosition({
        right: Math.max(0, Math.min(newRight, maxRight)),
        top: Math.max(0, Math.min(newTop, maxTop))
      });
    };

    const handleMouseUp = () => {
      setIsDragging(false);
    };

    if (isDragging) {
      document.addEventListener('mousemove', handleMouseMove);
      document.addEventListener('mouseup', handleMouseUp);
    }

    return () => {
      document.removeEventListener('mousemove', handleMouseMove);
      document.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging]);

  // 窗口大小变化时调整位置
  useEffect(() => {
    const handleResize = () => {
      setPosition(prev => ({
        right: Math.min(prev.right, window.innerWidth - 60),
        top: Math.min(prev.top, window.innerHeight - 60)
      }));
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  return (
    <>
      <div
        ref={buttonRef}
        style={{
          position: 'absolute',
          right: position.right,
          top: position.top,
          zIndex: 1000,
          cursor: isDragging ? 'grabbing' : 'grab',
          userSelect: 'none',
        }}
        onMouseDown={handleMouseDown}
      >
        {/* 主按钮 */}
        <div
          onClick={() => !isDragging && setExpanded(!expanded)}
          style={{
            width: 50,
            height: 50,
            borderRadius: '50%',
            backgroundColor: darkMode ? 'rgba(30, 41, 59, 0.85)' : 'rgba(255, 255, 255, 0.85)',
            border: darkMode ? '1px solid rgba(148, 163, 184, 0.1)' : '1px solid rgba(255, 255, 255, 0.5)',
            backdropFilter: 'blur(20px)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: darkMode ? '0 4px 16px rgba(0, 0, 0, 0.2)' : '0 4px 16px rgba(0, 0, 0, 0.06)',
            cursor: 'pointer',
            transition: 'all 0.3s',
            transform: expanded ? 'rotate(45deg)' : 'rotate(0deg)',
          }}
        >
          <Badge 
            count={pendingCount} 
            size="small"
            style={{ 
              backgroundColor: '#ff4d4f',
              minWidth: 16,
              height: 16,
              fontSize: 10,
              lineHeight: '16px',
            }}
          >
            <MessageOutlined style={{ fontSize: 20, color: darkMode ? '#a78bfa' : '#667eea' }} />
          </Badge>
        </div>

        {/* 展开的菜单 - 横向排列 */}
        {expanded && (
          <div
            style={{
              position: 'absolute',
              right: 60,
              top: 0,
              display: 'flex',
              gap: 8,
              animation: 'fadeIn 0.3s ease',
            }}
          >
            <Tooltip title="新增意见" placement="top">
              <div
                className="feedback-action-btn"
                onClick={() => {
                  setCreateVisible(true);
                  setExpanded(false);
                }}
                style={{
                  width: 50,
                  height: 50,
                  borderRadius: '50%',
                  backgroundColor: darkMode ? 'rgba(30, 41, 59, 0.85)' : 'rgba(255, 255, 255, 0.85)',
                  border: darkMode ? '1px solid rgba(148, 163, 184, 0.1)' : '1px solid rgba(255, 255, 255, 0.5)',
                  backdropFilter: 'blur(20px)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: darkMode ? '0 4px 16px rgba(0, 0, 0, 0.2)' : '0 4px 16px rgba(0, 0, 0, 0.06)',
                  cursor: 'pointer',
                  transition: 'all 0.3s',
                }}
              >
                <PlusOutlined style={{ fontSize: 20, color: darkMode ? '#a78bfa' : '#667eea' }} />
              </div>
            </Tooltip>

            <Tooltip title="查看意见" placement="top">
              <div
                className="feedback-action-btn"
                onClick={() => {
                  setListVisible(true);
                  setExpanded(false);
                }}
                style={{
                  width: 50,
                  height: 50,
                  borderRadius: '50%',
                  backgroundColor: darkMode ? 'rgba(30, 41, 59, 0.85)' : 'rgba(255, 255, 255, 0.85)',
                  border: darkMode ? '1px solid rgba(148, 163, 184, 0.1)' : '1px solid rgba(255, 255, 255, 0.5)',
                  backdropFilter: 'blur(20px)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  boxShadow: darkMode ? '0 4px 16px rgba(0, 0, 0, 0.2)' : '0 4px 16px rgba(0, 0, 0, 0.06)',
                  cursor: 'pointer',
                  transition: 'all 0.3s',
                }}
              >
                <FileTextOutlined style={{ fontSize: 20, color: darkMode ? '#a78bfa' : '#667eea' }} />
              </div>
            </Tooltip>
          </div>
        )}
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
