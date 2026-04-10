import React, { useState, useEffect } from 'react';
import { Modal, Table, Tag, Button, Space, Card, Descriptions, message, Tabs, Badge } from 'antd';
import { EyeOutlined, CheckCircleOutlined, CloseCircleOutlined, ClockCircleOutlined, DownloadOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { feedbackService, Feedback, FeedbackStatus, FeedbackPriority, FeedbackCategory, FeedbackModule } from '../../services/feedback.service';

interface FeedbackListModalProps {
  visible: boolean;
  onCancel: () => void;
}

const { TabPane } = Tabs;

export const FeedbackListModal: React.FC<FeedbackListModalProps> = ({
  visible,
  onCancel,
}) => {
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [selectedFeedback, setSelectedFeedback] = useState<Feedback | null>(null);
  const [detailVisible, setDetailVisible] = useState(false);
  const [activeTab, setActiveTab] = useState<FeedbackStatus | 'all'>(FeedbackStatus.PENDING);

  useEffect(() => {
    if (visible) {
      fetchFeedbacks();
    }
  }, [visible, pagination.current, pagination.pageSize, activeTab]);

  const fetchFeedbacks = async () => {
    try {
      setLoading(true);
      const params: any = {
        page: pagination.current,
        limit: pagination.pageSize,
      };

      if (activeTab !== 'all') {
        params.status = activeTab;
      }

      const data = await feedbackService.getFeedbackList(params);
      setFeedbacks(data.items);
      setPagination(prev => ({ ...prev, total: data.total }));
    } catch (error: any) {
      console.error('获取意见列表失败:', error);
      message.error(error.message || '获取意见列表失败');
    } finally {
      setLoading(false);
    }
  };

  const handleViewDetail = (feedback: Feedback) => {
    setSelectedFeedback(feedback);
    setDetailVisible(true);
  };

  const handleProcess = async (feedback: Feedback, status: FeedbackStatus) => {
    try {
      const processNote = status === FeedbackStatus.RESOLVED
        ? '问题已解决'
        : status === FeedbackStatus.REJECTED
        ? '问题已拒绝'
        : '正在处理中';

      await feedbackService.updateFeedback(feedback.id, { status, processNote });
      message.success('处理成功');
      fetchFeedbacks();
    } catch (error: any) {
      console.error('处理失败:', error);
      message.error(error.message || '处理失败');
    }
  };

  const handleTabChange = (key: string) => {
    setActiveTab(key as FeedbackStatus | 'all');
  };

  const handleExport = async () => {
    try {
      message.loading('正在导出数据...', 0);

      // 获取所有数据（不分页）
      const allData = await feedbackService.getFeedbackList({
        status: activeTab === 'all' ? undefined : activeTab,
        page: 1,
        limit: 10000, // 获取所有数据
      });

      // 准备导出数据
      const exportData = allData.items.map((item, index) => ({
        '序号': index + 1,
        'ID': item.id,
        '标题': item.title,
        '分类': getCategoryText(item.category),
        '模块': getModuleText(item.module),
        '优先级': getPriorityText(item.priority),
        '状态': getStatusText(item.status),
        '创建人': item.User?.displayName || item.User?.username || '-',
        '创建时间': new Date(item.createdAt).toLocaleString(),
        '处理人': item.Processor?.displayName || item.Processor?.username || '-',
        '处理时间': item.processedAt ? new Date(item.processedAt).toLocaleString() : '-',
        '处理备注': item.processNote || '-',
        '详细描述': item.content,
      }));

      // 创建工作簿
      const ws = XLSX.utils.json_to_sheet(exportData);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, '意见列表');

      // 设置列宽
      const wscols = [
        { wch: 6 },  // 序号
        { wch: 10 }, // ID
        { wch: 30 }, // 标题
        { wch: 12 }, // 分类
        { wch: 15 }, // 模块
        { wch: 8 },  // 优先级
        { wch: 10 }, // 状态
        { wch: 15 }, // 创建人
        { wch: 20 }, // 创建时间
        { wch: 15 }, // 处理人
        { wch: 20 }, // 处理时间
        { wch: 20 }, // 处理备注
        { wch: 50 }, // 详细描述
      ];
      ws['!cols'] = wscols;

      // 生成文件名
      const fileName = `意见列表_${new Date().toISOString().slice(0, 10)}.xlsx`;

      // 导出文件
      XLSX.writeFile(wb, fileName);

      message.destroy();
      message.success('导出成功！');
    } catch (error: any) {
      console.error('导出失败:', error);
      message.destroy();
      message.error(error.message || '导出失败');
    }
  };

  const getStatusColor = (status: FeedbackStatus) => {
    const colorMap = {
      [FeedbackStatus.PENDING]: 'default',
      [FeedbackStatus.IN_PROGRESS]: 'processing',
      [FeedbackStatus.RESOLVED]: 'success',
      [FeedbackStatus.CLOSED]: 'default',
      [FeedbackStatus.REJECTED]: 'error',
    };
    return colorMap[status] || 'default';
  };

  const getStatusText = (status: FeedbackStatus) => {
    const textMap = {
      [FeedbackStatus.PENDING]: '待处理',
      [FeedbackStatus.IN_PROGRESS]: '处理中',
      [FeedbackStatus.RESOLVED]: '已解决',
      [FeedbackStatus.CLOSED]: '已关闭',
      [FeedbackStatus.REJECTED]: '已拒绝',
    };
    return textMap[status] || status;
  };

  const getPriorityColor = (priority: FeedbackPriority) => {
    const colorMap = {
      [FeedbackPriority.LOW]: 'default',
      [FeedbackPriority.MEDIUM]: 'blue',
      [FeedbackPriority.HIGH]: 'orange',
      [FeedbackPriority.URGENT]: 'red',
    };
    return colorMap[priority] || 'default';
  };

  const getPriorityText = (priority: FeedbackPriority) => {
    const textMap = {
      [FeedbackPriority.LOW]: '低',
      [FeedbackPriority.MEDIUM]: '中',
      [FeedbackPriority.HIGH]: '高',
      [FeedbackPriority.URGENT]: '紧急',
    };
    return textMap[priority] || priority;
  };

  const getCategoryText = (category: FeedbackCategory) => {
    const textMap = {
      [FeedbackCategory.BUG_REPORT]: 'Bug报告',
      [FeedbackCategory.FEATURE_REQUEST]: '功能需求',
      [FeedbackCategory.IMPROVEMENT]: '改进建议',
      [FeedbackCategory.UI_UX]: '界面体验',
      [FeedbackCategory.PERFORMANCE]: '性能问题',
      [FeedbackCategory.DOCUMENTATION]: '文档问题',
      [FeedbackCategory.OTHER]: '其他',
    };
    return textMap[category] || category;
  };

  const getModuleText = (module: FeedbackModule) => {
    const textMap = {
      [FeedbackModule.DASHBOARD]: '仪表板',
      [FeedbackModule.MR_MANAGEMENT]: 'MR管理',
      [FeedbackModule.REVIEW_MANAGEMENT]: '评审管理',
      [FeedbackModule.DEVICE_MANAGEMENT]: '设备管理',
      [FeedbackModule.TASK_MANAGEMENT]: '任务管理',
      [FeedbackModule.USER_MANAGEMENT]: '用户管理',
      [FeedbackModule.SYSTEM_SETTINGS]: '系统设置',
      [FeedbackModule.AI_TESTING]: 'AI自主测试',
      [FeedbackModule.COMPATIBILITY_TEST]: '兼容性测试',
      [FeedbackModule.OTHER]: '其他',
    };
    return textMap[module] || module;
  };

  const columns: ColumnsType<Feedback> = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: '8%',
    },
    {
      title: '标题',
      dataIndex: 'title',
      key: 'title',
      width: '20%',
      ellipsis: true,
    },
    {
      title: '分类',
      dataIndex: 'category',
      key: 'category',
      width: '10%',
      render: (category: FeedbackCategory) => (
        <Tag>{getCategoryText(category)}</Tag>
      ),
    },
    {
      title: '模块',
      dataIndex: 'module',
      key: 'module',
      width: '12%',
      render: (module: FeedbackModule) => (
        <Tag>{getModuleText(module)}</Tag>
      ),
    },
    {
      title: '优先级',
      dataIndex: 'priority',
      key: 'priority',
      width: '8%',
      render: (priority: FeedbackPriority) => (
        <Tag color={getPriorityColor(priority)}>
          {getPriorityText(priority)}
        </Tag>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: '10%',
      render: (status: FeedbackStatus) => (
        <Badge
          status={getStatusColor(status) as any}
          text={getStatusText(status)}
        />
      ),
    },
    {
      title: '创建人',
      dataIndex: 'User',
      key: 'User',
      width: '12%',
      render: (user: Feedback['User']) => user?.displayName || user?.username || '-',
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: '12%',
      render: (text: string) => new Date(text).toLocaleString(),
    },
    {
      title: '操作',
      key: 'action',
      width: '8%',
      render: (_: any, record: Feedback) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EyeOutlined />}
            onClick={() => handleViewDetail(record)}
          >
            详情
          </Button>
          {record.status === FeedbackStatus.PENDING && (
            <Button
              type="link"
              size="small"
              onClick={() => handleProcess(record, FeedbackStatus.IN_PROGRESS)}
            >
              处理
            </Button>
          )}
          {record.status === FeedbackStatus.IN_PROGRESS && (
            <Button
              type="link"
              size="small"
              onClick={() => handleProcess(record, FeedbackStatus.RESOLVED)}
            >
              完成
            </Button>
          )}
        </Space>
      ),
    },
  ];

  return (
    <>
      <Modal
        title="意见列表"
        open={visible}
        onCancel={onCancel}
        footer={
          <Button icon={<DownloadOutlined />} onClick={handleExport}>
            导出Excel
          </Button>
        }
        width={1200}
      >
        <Tabs activeKey={activeTab} onChange={handleTabChange}>
          <TabPane tab="待处理" key={FeedbackStatus.PENDING} />
          <TabPane tab="全部" key="all" />
          <TabPane tab="处理中" key={FeedbackStatus.IN_PROGRESS} />
          <TabPane tab="已解决" key={FeedbackStatus.RESOLVED} />
        </Tabs>

        <Table
          columns={columns}
          dataSource={feedbacks}
          rowKey="id"
          loading={loading}
          size="small"
          bordered
          pagination={{
            current: pagination.current,
            pageSize: pagination.pageSize,
            total: pagination.total,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total, range) => `第 ${range[0]}-${range[1]} 条，共 ${total} 条`,
            pageSizeOptions: ['10', '20', '50', '100'],
            onChange: (page, pageSize) => {
              console.log('Page changed:', page, 'PageSize:', pageSize);
              setPagination({ current: page, pageSize: Number(pageSize) || 10, total: pagination.total });
            },
            onShowSizeChange: (current, size) => {
              console.log('Size changed:', current, size);
              setPagination({ current: 1, pageSize: Number(size), total: pagination.total });
              fetchFeedbacks();
            },
          }}
        />
      </Modal>

      <Modal
        title="意见详情"
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={
          selectedFeedback &&
          (selectedFeedback.status === FeedbackStatus.PENDING ||
            selectedFeedback.status === FeedbackStatus.IN_PROGRESS) ? (
            <Space>
              {selectedFeedback.status === FeedbackStatus.PENDING && (
                <Button onClick={() => handleProcess(selectedFeedback, FeedbackStatus.IN_PROGRESS)}>
                  开始处理
                </Button>
              )}
              {selectedFeedback.status === FeedbackStatus.IN_PROGRESS && (
                <Button
                  type="primary"
                  onClick={() => handleProcess(selectedFeedback, FeedbackStatus.RESOLVED)}
                >
                  标记已解决
                </Button>
              )}
              <Button
                danger
                onClick={() => handleProcess(selectedFeedback, FeedbackStatus.REJECTED)}
              >
                拒绝
              </Button>
            </Space>
          ) : null
        }
        width={800}
      >
        {selectedFeedback && (
          <Card>
            <Descriptions column={2} bordered>
              <Descriptions.Item label="ID">{selectedFeedback.id}</Descriptions.Item>
              <Descriptions.Item label="状态">
                <Badge
                  status={getStatusColor(selectedFeedback.status) as any}
                  text={getStatusText(selectedFeedback.status)}
                />
              </Descriptions.Item>
              <Descriptions.Item label="标题" span={2}>
                {selectedFeedback.title}
              </Descriptions.Item>
              <Descriptions.Item label="分类">
                {getCategoryText(selectedFeedback.category)}
              </Descriptions.Item>
              <Descriptions.Item label="模块">
                {getModuleText(selectedFeedback.module)}
              </Descriptions.Item>
              <Descriptions.Item label="优先级">
                <Tag color={getPriorityColor(selectedFeedback.priority)}>
                  {getPriorityText(selectedFeedback.priority)}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="创建人">
                {selectedFeedback.User?.displayName || selectedFeedback.User?.username || '-'}
              </Descriptions.Item>
              <Descriptions.Item label="创建时间" span={2}>
                {new Date(selectedFeedback.createdAt).toLocaleString()}
              </Descriptions.Item>
              <Descriptions.Item label="详细描述" span={2}>
                <div
                  style={{
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-word',
                    maxHeight: '300px',
                    overflow: 'auto',
                  }}
                >
                  {selectedFeedback.content}
                </div>
              </Descriptions.Item>
              {selectedFeedback.attachments && selectedFeedback.attachments.length > 0 && (
                <Descriptions.Item label="附件" span={2}>
                  {selectedFeedback.attachments.map((url, index) => (
                    <div key={index}>
                      <a href={url} target="_blank" rel="noopener noreferrer">
                        附件 {index + 1}
                      </a>
                    </div>
                  ))}
                </Descriptions.Item>
              )}
              {selectedFeedback.processedBy && (
                <>
                  <Descriptions.Item label="处理人">
                    {selectedFeedback.Processor?.displayName ||
                      selectedFeedback.Processor?.username ||
                      '-'}
                  </Descriptions.Item>
                  <Descriptions.Item label="处理时间">
                    {selectedFeedback.processedAt
                      ? new Date(selectedFeedback.processedAt).toLocaleString()
                      : '-'}
                  </Descriptions.Item>
                  {selectedFeedback.processNote && (
                    <Descriptions.Item label="处理备注" span={2}>
                      {selectedFeedback.processNote}
                    </Descriptions.Item>
                  )}
                </>
              )}
            </Descriptions>
          </Card>
        )}
      </Modal>
    </>
  );
};
