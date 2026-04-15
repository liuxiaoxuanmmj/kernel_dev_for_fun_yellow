import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Modal, Table, Tag, Button, Space, message, Tabs, Badge, Steps, Select, Tooltip } from 'antd';
import { CheckCircleOutlined, CloseCircleOutlined, DownloadOutlined, PlusCircleOutlined, MinusCircleOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import { feedbackService, Feedback, FeedbackStatus, FeedbackPriority, FeedbackCategory } from '../../services/feedback.service';
import { MergeFeedbackModal } from './MergeFeedbackModal';
import { RejectFeedbackModal } from './RejectFeedbackModal';
import { CloseFeedbackModal } from './CloseFeedbackModal';
import { MarkdownPreview } from '../MarkdownEditor';
import '../MarkdownEditor/MarkdownEditor.css';

interface FeedbackListModalProps {
  visible: boolean;
  onCancel: () => void;
}

export const FeedbackListModal: React.FC<FeedbackListModalProps> = ({
  visible,
  onCancel,
}) => {
  const [feedbacks, setFeedbacks] = useState<Feedback[]>([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [activeTab, setActiveTab] = useState<FeedbackStatus | 'all'>(FeedbackStatus.PENDING);

  // 筛选状态
  const [filters, setFilters] = useState<any>({});
  const filtersRef = useRef<any>({});
  const paginationRef = useRef({ current: 1, pageSize: 10 });

  // 新增状态：处理弹窗
  const [mergeVisible, setMergeVisible] = useState(false);
  const [rejectVisible, setRejectVisible] = useState(false);
  const [closeVisible, setCloseVisible] = useState(false);
  const [currentFeedbackId, setCurrentFeedbackId] = useState<number | null>(null);

  // 模块配置状态
  const [moduleConfigs, setModuleConfigs] = useState<any[]>([]);

  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);

  useEffect(() => {
    paginationRef.current = { current: pagination.current, pageSize: pagination.pageSize };
  }, [pagination]);

  useEffect(() => {
    if (visible) {
      fetchFeedbacks();
      fetchModuleConfigs();
    }
  }, [visible, pagination.current, pagination.pageSize, activeTab, filters]);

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

  const fetchFeedbacks = useCallback(async (filterParams?: any, pageParams?: any) => {
    try {
      setLoading(true);
      const currentFilters = filterParams || filtersRef.current;
      const currentPagination = pageParams || paginationRef.current;

      const params: any = {
        page: currentPagination.current,
        limit: currentPagination.pageSize,
      };

      if (activeTab !== 'all') {
        params.status = activeTab;
      }

      // 添加筛选参数
      if (currentFilters.category && currentFilters.category.length > 0) {
        params.category = currentFilters.category;
      }
      if (currentFilters.module && currentFilters.module.length > 0) {
        params.module = currentFilters.module;
      }
      if (currentFilters.priority && currentFilters.priority.length > 0) {
        params.priority = currentFilters.priority;
      }
      if (currentFilters.status && currentFilters.status.length > 0 && activeTab === 'all') {
        params.status = currentFilters.status;
      }
      if (currentFilters.createdBy && currentFilters.createdBy.length > 0) {
        params.createdBy = currentFilters.createdBy;
      }

      const data = await feedbackService.getFeedbackList(params);

      // 前端过滤处理责任人
      let filteredItems = data.items;
      if (currentFilters.primaryOwner && currentFilters.primaryOwner.length > 0) {
        filteredItems = data.items.filter((item: Feedback) => {
          const owner = getPrimaryOwner(item.module);
          return currentFilters.primaryOwner.includes(owner);
        });
      }

      setFeedbacks(filteredItems);
      setPagination(prev => ({ ...prev, total: currentFilters.primaryOwner ? filteredItems.length : data.total }));
    } catch (error: any) {
      console.error('获取意见列表失败:', error);
      message.error(error.message || '获取意见列表失败');
    } finally {
      setLoading(false);
    }
  }, [activeTab]);

  // 新增处理函数
  const handleClaim = async (feedback: Feedback) => {
    try {
      await feedbackService.claimFeedback(feedback.id);
      message.success('认领成功');
      fetchFeedbacks();
    } catch (error: any) {
      console.error('认领失败:', error);
      const errorMsg = error.response?.data?.message || error.message || '认领失败';
      message.error(errorMsg);
    }
  };

  const handleMerge = (feedback: Feedback) => {
    setCurrentFeedbackId(feedback.id);
    setMergeVisible(true);
  };

  const handleReject = (feedback: Feedback) => {
    setCurrentFeedbackId(feedback.id);
    setRejectVisible(true);
  };

  const handleClose = (feedback: Feedback) => {
    setCurrentFeedbackId(feedback.id);
    setCloseVisible(true);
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
        '内容摘要': item.content.length > 100 ? item.content.substring(0, 100) + '...' : item.content,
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
      [FeedbackStatus.PENDING]: '待认领',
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

  const getModuleText = (module: string) => {
    // module现在是动态字符串,直接返回
    return module;
  };

  const getOperationText = (operationType: string) => {
    const textMap: Record<string, string> = {
      'CREATE': '创建意见',
      'UPDATE': '修改意见',
      'CLAIM': '认领意见',
      'MERGE': '归并意见',
      'REJECT': '拒绝意见',
      'CLOSE': '关闭意见',
      'REOPEN': '重新打开',
    };
    return textMap[operationType] || operationType;
  };

  const handleTableChange = (p: any, f: any) => {
    const newPagination = { current: p.current || 1, pageSize: p.pageSize || 10, total: p.total || pagination.total };
    setPagination(newPagination);

    // 处理 filters，注意 null 值处理
    const processedFilters: any = {};
    Object.keys(f || {}).forEach(key => {
      const value = f[key];
      // 跳过 null、undefined、空数组
      if (value === null || value === undefined || (Array.isArray(value) && value.length === 0)) return;
      processedFilters[key] = value;
    });

    setFilters(processedFilters);
    // 直接传递参数，避免闭包问题
    fetchFeedbacks(processedFilters, newPagination);
  };

  const columns: ColumnsType<Feedback> = [
    {
      title: 'ID',
      dataIndex: 'id',
      key: 'id',
      width: '4%',
    },
    {
      title: '内容摘要',
      dataIndex: 'content',
      key: 'content',
      width: '18%',
      ellipsis: {
        showTitle: false,
      },
      render: (content: string) => {
        // 提取纯文本摘要（去除 Markdown 语法）
        const plainText = content
          .replace(/!\[.*?\]\(.*?\)/g, '[图片]')
          .replace(/\[([^\]]*)\]\(.*?\)/g, '$1')
          .replace(/#{1,6}\s/g, '')
          .replace(/[*_~`]/g, '')
          .replace(/\n/g, ' ');
        const summary = plainText.length > 20 ? plainText.substring(0, 20) + '...' : plainText;
        return (
          <Tooltip
            placement="topLeft"
            title={
              <div style={{
                maxWidth: 400,
                maxHeight: 300,
                overflow: 'auto',
              }}>
                <MarkdownPreview source={content} />
              </div>
            }
          >
            {summary}
          </Tooltip>
        );
      },
    },
    {
      title: '分类',
      dataIndex: 'category',
      key: 'category',
      width: '8%',
      filteredValue: filters.category || null,
      filters: [
        { text: 'Bug报告', value: FeedbackCategory.BUG_REPORT },
        { text: '功能需求', value: FeedbackCategory.FEATURE_REQUEST },
        { text: '改进建议', value: FeedbackCategory.IMPROVEMENT },
        { text: '界面体验', value: FeedbackCategory.UI_UX },
        { text: '性能问题', value: FeedbackCategory.PERFORMANCE },
        { text: '文档问题', value: FeedbackCategory.DOCUMENTATION },
        { text: '其他', value: FeedbackCategory.OTHER },
      ],
      render: (category: FeedbackCategory) => (
        <Tag>{getCategoryText(category)}</Tag>
      ),
    },
    {
      title: '模块',
      dataIndex: 'module',
      key: 'module',
      width: '10%',
      filteredValue: filters.module || null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Select
            placeholder="请选择模块"
            mode="multiple"
            allowClear
            showSearch
            maxTagCount="responsive"
            value={selectedKeys}
            onChange={(values) => setSelectedKeys(values)}
            style={{ width: 200, marginBottom: 8 }}
          >
            {moduleConfigs.map(config => (
              <Select.Option key={config.name} value={config.name}>{config.name}</Select.Option>
            ))}
          </Select>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button
              onClick={() => {
                const newFilters = { ...filtersRef.current, module: undefined };
                setFilters(newFilters);
                fetchFeedbacks(newFilters);
                clearFilters();
                confirm();
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
            <Button
              type="primary"
              onClick={() => {
                const newFilters = { ...filtersRef.current, module: selectedKeys };
                setFilters(newFilters);
                fetchFeedbacks(newFilters);
                confirm();
              }}
              size="small"
              style={{ width: 90 }}
            >
              确定
            </Button>
          </div>
        </div>
      ),
      render: (module: string) => (
        <Tag>{getModuleText(module)}</Tag>
      ),
    },
    {
      title: '优先级',
      dataIndex: 'priority',
      key: 'priority',
      width: '8%',
      filteredValue: filters.priority || null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Select
            placeholder="请选择优先级"
            mode="multiple"
            allowClear
            maxTagCount="responsive"
            value={selectedKeys}
            onChange={(values) => setSelectedKeys(values)}
            style={{ width: 150, marginBottom: 8 }}
          >
            <Select.Option value={FeedbackPriority.LOW}>低</Select.Option>
            <Select.Option value={FeedbackPriority.MEDIUM}>中</Select.Option>
            <Select.Option value={FeedbackPriority.HIGH}>高</Select.Option>
            <Select.Option value={FeedbackPriority.URGENT}>紧急</Select.Option>
          </Select>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button
              onClick={() => {
                const newFilters = { ...filtersRef.current, priority: undefined };
                setFilters(newFilters);
                fetchFeedbacks(newFilters);
                clearFilters();
                confirm();
              }}
              size="small"
              style={{ width: 70 }}
            >
              重置
            </Button>
            <Button
              type="primary"
              onClick={() => {
                const newFilters = { ...filtersRef.current, priority: selectedKeys };
                setFilters(newFilters);
                fetchFeedbacks(newFilters);
                confirm();
              }}
              size="small"
              style={{ width: 70 }}
            >
              确定
            </Button>
          </div>
        </div>
      ),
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
      width: '7%',
      filteredValue: activeTab === 'all' ? (filters.status || null) : null,
      filterDropdown: activeTab === 'all' ? ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Select
            placeholder="请选择状态"
            mode="multiple"
            allowClear
            maxTagCount="responsive"
            value={selectedKeys}
            onChange={(values) => setSelectedKeys(values)}
            style={{ width: 150, marginBottom: 8 }}
          >
            <Select.Option value={FeedbackStatus.PENDING}>待认领</Select.Option>
            <Select.Option value={FeedbackStatus.IN_PROGRESS}>处理中</Select.Option>
            <Select.Option value={FeedbackStatus.RESOLVED}>已解决</Select.Option>
            <Select.Option value={FeedbackStatus.CLOSED}>已关闭</Select.Option>
            <Select.Option value={FeedbackStatus.REJECTED}>已拒绝</Select.Option>
          </Select>
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button
              onClick={() => {
                const newFilters = { ...filtersRef.current, status: undefined };
                setFilters(newFilters);
                fetchFeedbacks(newFilters);
                clearFilters();
                confirm();
              }}
              size="small"
              style={{ width: 70 }}
            >
              重置
            </Button>
            <Button
              type="primary"
              onClick={() => {
                const newFilters = { ...filtersRef.current, status: selectedKeys };
                setFilters(newFilters);
                fetchFeedbacks(newFilters);
                confirm();
              }}
              size="small"
              style={{ width: 70 }}
            >
              确定
            </Button>
          </div>
        </div>
      ) : false,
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
      key: 'createdBy',
      width: '10%',
      filteredValue: filters.createdBy || null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => {
        // 获取所有创建人
        const creators = Array.from(new Set(feedbacks.map(f => f.User?.email).filter(Boolean)));
        return (
          <div style={{ padding: 8 }}>
            <Select
              placeholder="请选择创建人"
              mode="multiple"
              allowClear
              showSearch
              maxTagCount="responsive"
              value={selectedKeys}
              onChange={(values) => setSelectedKeys(values)}
              style={{ width: 200, marginBottom: 8 }}
            >
              {creators.map(email => {
                const user = feedbacks.find(f => f.User?.email === email)?.User;
                return (
                  <Select.Option key={email} value={email}>
                    {user?.displayName || user?.username || email}
                  </Select.Option>
                );
              })}
            </Select>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <Button
                onClick={() => {
                  const newFilters = { ...filtersRef.current, createdBy: undefined };
                  setFilters(newFilters);
                  fetchFeedbacks(newFilters);
                  clearFilters();
                  confirm();
                }}
                size="small"
                style={{ width: 90 }}
              >
                重置
              </Button>
              <Button
                type="primary"
                onClick={() => {
                  const newFilters = { ...filtersRef.current, createdBy: selectedKeys };
                  setFilters(newFilters);
                  fetchFeedbacks(newFilters);
                  confirm();
                }}
                size="small"
                style={{ width: 90 }}
              >
                确定
              </Button>
            </div>
          </div>
        );
      },
      render: (user: Feedback['User']) => user?.displayName || user?.username || '-',
    },
    {
      title: '处理责任人',
      key: 'primaryOwner',
      width: '10%',
      filteredValue: filters.primaryOwner || null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => {
        // 获取所有处理责任人
        const owners = Array.from(new Set(
          feedbacks
            .map(f => {
              const owner = getPrimaryOwner(f.module);
              return owner !== '-' ? owner : null;
            })
            .filter(Boolean)
        ));
        return (
          <div style={{ padding: 8 }}>
            <Select
              placeholder="请选择处理责任人"
              mode="multiple"
              allowClear
              showSearch
              maxTagCount="responsive"
              value={selectedKeys}
              onChange={(values) => setSelectedKeys(values)}
              style={{ width: 200, marginBottom: 8 }}
            >
              {owners.map(owner => (
                <Select.Option key={owner} value={owner}>{owner}</Select.Option>
              ))}
            </Select>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
              <Button
                onClick={() => {
                  const newFilters = { ...filtersRef.current, primaryOwner: undefined };
                  setFilters(newFilters);
                  fetchFeedbacks(newFilters);
                  clearFilters();
                  confirm();
                }}
                size="small"
                style={{ width: 70 }}
              >
                重置
              </Button>
              <Button
                type="primary"
                onClick={() => {
                  const newFilters = { ...filtersRef.current, primaryOwner: selectedKeys };
                  setFilters(newFilters);
                  fetchFeedbacks(newFilters);
                  confirm();
                }}
                size="small"
                style={{ width: 70 }}
              >
                确定
              </Button>
            </div>
          </div>
        );
      },
      render: (_: any, record: Feedback) => getPrimaryOwner(record.module),
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: '8%',
      render: (text: string) => {
        const date = new Date(text);
        return `${date.getFullYear()}/${date.getMonth() + 1}/${date.getDate()}`;
      },
    },
    {
      title: '操作',
      key: 'action',
      width: '17%',
      render: (_: any, record: Feedback) => (
        <Space size={0} wrap={false}>
          {record.status === FeedbackStatus.PENDING && (
            <>
              <Button
                type="link"
                size="small"
                onClick={() => handleClaim(record)}
              >
                认领
              </Button>
              <Button
                type="link"
                size="small"
                onClick={() => handleMerge(record)}
              >
                归并
              </Button>
              <Button
                type="link"
                size="small"
                danger
                onClick={() => handleReject(record)}
              >
                拒绝
              </Button>
            </>
          )}
          {record.status === FeedbackStatus.IN_PROGRESS && (
            <>
              <Button
                type="link"
                size="small"
                onClick={() => handleClose(record)}
              >
                关闭
              </Button>
              <Button
                type="link"
                size="small"
                danger
                onClick={() => handleReject(record)}
              >
                拒绝
              </Button>
            </>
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
        footer={null}
        width={1200}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <Tabs 
            activeKey={activeTab} 
            onChange={handleTabChange} 
            style={{ marginBottom: 0 }}
            items={[
              { key: FeedbackStatus.PENDING, label: '待认领' },
              { key: FeedbackStatus.IN_PROGRESS, label: '处理中' },
              { key: 'all', label: '全部意见' },
            ]}
          />
          <Button icon={<DownloadOutlined />} onClick={handleExport}>
            导出Excel
          </Button>
        </div>

        <Table
          columns={columns}
          dataSource={feedbacks}
          rowKey="id"
          loading={loading}
          size="small"
          bordered
          onChange={handleTableChange}
          expandable={{
            expandedRowRender: (record: Feedback) => {
              const logs = (record as any).OperationLogs || record.operationLogs || [];
              return (
                <div style={{ padding: '12px 0', overflowX: 'auto' }}>
                  <div style={{ marginBottom: 16 }}>
                    <div style={{ fontWeight: 600, marginBottom: 8, color: '#666' }}>意见内容:</div>
                    <MarkdownPreview source={record.content} />
                  </div>
                  {logs.length > 0 && (
                    <>
                      <div style={{ fontWeight: 600, marginBottom: 8, color: '#666' }}>处理记录:</div>
                      <Steps
                        current={-1}
                        items={logs.map((log: any) => {
                      // 根据操作类型设置图标和颜色
                      let icon;
                      const operationType = log.operationType;
                      
                      if (operationType === 'CREATE') {
                        // 创建意见 - 蓝色
                        icon = <PlusCircleOutlined style={{ color: '#1890ff', fontSize: 24 }} />;
                      } else if (operationType === 'CLAIM') {
                        // 认领意见 - 橙色
                        icon = <CheckCircleOutlined style={{ color: '#fa8c16', fontSize: 24 }} />;
                      } else if (operationType === 'REJECT') {
                        // 拒绝意见 - 橙色
                        icon = <CloseCircleOutlined style={{ color: '#fa8c16', fontSize: 24 }} />;
                      } else if (operationType === 'MERGE') {
                        // 归并意见 - 绿色
                        icon = <CheckCircleOutlined style={{ color: '#52c41a', fontSize: 24 }} />;
                      } else if (operationType === 'CLOSE') {
                        // 关闭意见 - 绿色
                        icon = <MinusCircleOutlined style={{ color: '#52c41a', fontSize: 24 }} />;
                      } else {
                        // 其他操作 - 蓝色
                        icon = <CheckCircleOutlined style={{ color: '#1890ff', fontSize: 24 }} />;
                      }
                      
                      return {
                        icon,
                        title: getOperationText(log.operationType),
                        content: (
                          <div>
                            <div style={{ color: '#666', fontSize: '12px' }}>
                              操作人: {log.User?.displayName || log.User?.username || log.operator}
                            </div>
                            <div style={{ color: '#999', fontSize: '12px' }}>
                              {new Date(log.createdAt).toLocaleString()}
                            </div>
                            {log.operationNote && (
                              <div style={{ marginTop: 4, color: '#666', fontSize: '12px' }}>
                                {log.operationNote}
                              </div>
                            )}
                          </div>
                        ),
                      };
                    })}
                  />
                    </>
                  )}
                </div>
              );
            },
            rowExpandable: () => true,
          }}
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

      {/* 处理操作弹窗 */}
      {currentFeedbackId && (
        <>
          <MergeFeedbackModal
            visible={mergeVisible}
            feedbackId={currentFeedbackId}
            onCancel={() => setMergeVisible(false)}
            onSuccess={fetchFeedbacks}
          />
          <RejectFeedbackModal
            visible={rejectVisible}
            feedbackId={currentFeedbackId}
            onCancel={() => setRejectVisible(false)}
            onSuccess={fetchFeedbacks}
          />
          <CloseFeedbackModal
            visible={closeVisible}
            feedbackId={currentFeedbackId}
            onCancel={() => setCloseVisible(false)}
            onSuccess={fetchFeedbacks}
          />
        </>
      )}
    </>
  );
};
