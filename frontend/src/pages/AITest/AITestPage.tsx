import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Card, Button, Table, Tag, Space, Row, Col, Badge, message, Modal, Descriptions, Statistic, Empty, Input, DatePicker } from 'antd';
import type { ModalProps } from 'antd';
import type { InputRef } from 'antd';
import { RobotOutlined, CodeOutlined, AuditOutlined, BugOutlined, SyncOutlined, StopOutlined, CheckCircleOutlined, CloseCircleOutlined, ClockCircleOutlined, CheckOutlined, CloseOutlined, SearchOutlined, DownloadOutlined } from '@ant-design/icons';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import type { FilterDropdownProps } from 'antd/es/table/interface';
import ReactECharts from 'echarts-for-react';
import { aiAgentService, AIAgentType, AITaskSource, AITaskStatus, AITaskReviewResult, AIAgentTask, AgentStatus, AIStatistics } from '../../services/ai-agent.service';
import './AITestPage.css';
import dayjs from 'dayjs';
import type { Dayjs } from 'dayjs';

const AGENT_CONFIG = {
  [AIAgentType.GENERATE]: {
    name: '用例生成智能体',
    icon: <CodeOutlined />,
    color: '#3b82f6',
    description: '基于代码分析和AI算法，自动生成高质量的测试用例，识别代码覆盖盲区，生成边界值和异常场景测试。',
  },
  [AIAgentType.REVIEW]: {
    name: '用例审查智能体',
    icon: <AuditOutlined />,
    color: '#f59e0b',
    description: '智能检查测试用例的完整性、有效性和最佳实践，验证语法正确性，评估测试覆盖率达标情况。',
  },
  [AIAgentType.FIX]: {
    name: '代码修复智能体',
    icon: <BugOutlined />,
    color: '#ef4444',
    description: '自动诊断和修复测试中的问题，定位测试失败根本原因，生成修复建议和代码补丁。',
  },
};

export const AITestPage: React.FC = () => {
  const [agentStatuses, setAgentStatuses] = useState<AgentStatus[]>([]);
  const [tasks, setTasks] = useState<AIAgentTask[]>([]);
  const [statistics, setStatistics] = useState<AIStatistics>({
    generateCount: 0,
    reviewIssueCount: 0,
    fixIssueCount: 0,
    generateAdopted: 0,
    reviewAdopted: 0,
    fixAdopted: 0,
    pendingTasks: 0,
    processedTasks: 0,
    generateRejected: 0,
    reviewRejected: 0,
    fixRejected: 0,
  });
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [selectedTask, setSelectedTask] = useState<AIAgentTask | null>(null);
  const [detailVisible, setDetailVisible] = useState(false);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [batchUrls, setBatchUrls] = useState<string[]>([]);
  const [batchVisible, setBatchVisible] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [searchedColumn, setSearchedColumn] = useState('');
  const searchInput = useRef<InputRef>(null);
  const [filters, setFilters] = useState<any>({});
  const filtersRef = useRef<any>({});
  const paginationRef = useRef({ current: 1, pageSize: 10 });

  useEffect(() => {
    filtersRef.current = filters;
  }, [filters]);

  useEffect(() => {
    paginationRef.current = pagination;
  }, [pagination]);

  const fetchData = useCallback(async (filterParams?: any, pageParams?: any) => {
    try {
      setLoading(true);
      const currentFilters = filterParams || filtersRef.current;
      const currentPagination = pageParams || paginationRef.current;
      
      const params: any = {
        page: currentPagination.current,
        limit: currentPagination.pageSize,
      };

      console.log('fetchData called with filters:', JSON.stringify(currentFilters));

      if (currentFilters.taskId) params.taskId = currentFilters.taskId;
      if (currentFilters.source) params.source = currentFilters.source;
      if (currentFilters.agentType) params.agentType = currentFilters.agentType;
      if (currentFilters.result) params.result = currentFilters.result;
      if (currentFilters.reviewResult) {
        params.reviewResult = currentFilters.reviewResult.map((value: string) => {
          if (value === 'pending') {
            return AITaskReviewResult.PENDING;
          } else if (value === 'adopted') {
            return AITaskReviewResult.ADOPTED;
          } else if (value === 'rejected') {
            return AITaskReviewResult.REJECTED;
          }
          return value;
        });
      }
      if (currentFilters.createdAt && currentFilters.createdAt.length === 2) {
        params.startDate = currentFilters.createdAt[0];
        params.endDate = currentFilters.createdAt[1];
      }

      console.log('API params:', JSON.stringify(params));

      const [statusData, taskData, allTasksData] = await Promise.all([
        aiAgentService.getAgentStatus(),
        aiAgentService.getTaskList(params),
        aiAgentService.getTaskList({ page: 1, limit: 10000 }),
      ]);
      setAgentStatuses(statusData);
      setTasks(taskData.items);
      setPagination(prev => ({ ...prev, total: taskData.total }));
      calculateStatistics(allTasksData.items);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 10000);
    return () => clearInterval(interval);
  }, [fetchData]);

  const calculateStatistics = (taskList: AIAgentTask[]) => {
    // 1. 计算待处理和已处理的数量
    const pendingTasks = taskList.filter(t => !t.reviewResult || t.reviewResult === AITaskReviewResult.PENDING).length;
    const processedTasks = taskList.filter(t => t.reviewResult === AITaskReviewResult.ADOPTED || t.reviewResult === AITaskReviewResult.REJECTED).length;

    // 2. 计算每个智能体的任务数量
    const generateCount = taskList.filter(t => t.agentType === AIAgentType.GENERATE).length;
    const reviewIssueCount = taskList.filter(t => t.agentType === AIAgentType.REVIEW).length;
    const fixIssueCount = taskList.filter(t => t.agentType === AIAgentType.FIX).length;

    // 3. 计算每个智能体的采纳和不采纳数量
    const generateAdopted = taskList.filter(t => t.agentType === AIAgentType.GENERATE && t.reviewResult === AITaskReviewResult.ADOPTED).length;
    const generateRejected = taskList.filter(t => t.agentType === AIAgentType.GENERATE && t.reviewResult === AITaskReviewResult.REJECTED).length;
    const reviewAdopted = taskList.filter(t => t.agentType === AIAgentType.REVIEW && t.reviewResult === AITaskReviewResult.ADOPTED).length;
    const reviewRejected = taskList.filter(t => t.agentType === AIAgentType.REVIEW && t.reviewResult === AITaskReviewResult.REJECTED).length;
    const fixAdopted = taskList.filter(t => t.agentType === AIAgentType.FIX && t.reviewResult === AITaskReviewResult.ADOPTED).length;
    const fixRejected = taskList.filter(t => t.agentType === AIAgentType.FIX && t.reviewResult === AITaskReviewResult.REJECTED).length;

    setStatistics({
      generateCount,
      reviewIssueCount,
      fixIssueCount,
      generateAdopted,
      reviewAdopted,
      fixAdopted,
      pendingTasks,
      processedTasks,
      generateRejected,
      reviewRejected,
      fixRejected,
    });
  };

  const handleTableChange = (p: any, f: any) => {
    console.log('handleTableChange called with filters:', JSON.stringify(f));
    const newPagination = { current: p.current || 1, pageSize: p.pageSize || 10, total: p.total || pagination.total };
    setPagination(newPagination);
    
    const processedFilters: any = {};
    Object.keys(f || {}).forEach(key => {
      const value = f[key];
      if (value === null || value === undefined || (Array.isArray(value) && value.length === 0)) return;
      if (key === 'taskId' || key === 'result') {
        if (value[0]) processedFilters[key] = value[0];
      } else if (key === 'createdAt') {
        const dateStr = value[0];
        if (dateStr && dateStr.includes('|')) {
          processedFilters[key] = dateStr.split('|');
        }
      } else {
        processedFilters[key] = value;
      }
    });
    console.log('Processed filters:', JSON.stringify(processedFilters));
    setFilters(processedFilters);
    fetchData(processedFilters, newPagination);
  };

  const handleSearch = (
    selectedKeys: string[],
    confirm: FilterDropdownProps['confirm'],
    dataIndex: string,
  ) => {
    confirm();
  };

  const handleReset = (clearFilters: () => void, dataIndex: string) => {
    clearFilters();
  };

  const getColumnSearchProps = (dataIndex: string) => ({
    filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: FilterDropdownProps) => (
      <div style={{ padding: 8 }} onKeyDown={(e) => e.stopPropagation()}>
        <Input
          ref={searchInput}
          placeholder={`搜索 ${dataIndex}`}
          value={selectedKeys[0]}
          onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])}
          onPressEnter={() => handleSearch(selectedKeys as string[], confirm, dataIndex)}
          style={{ marginBottom: 8, display: 'block' }}
        />
        <Space>
          <Button
            type="primary"
            onClick={() => handleSearch(selectedKeys as string[], confirm, dataIndex)}
            icon={<SearchOutlined />}
            size="small"
            style={{ width: 90 }}
          >
            搜索
          </Button>
          <Button
            onClick={() => clearFilters && handleReset(clearFilters, dataIndex)}
            size="small"
            style={{ width: 90 }}
          >
            重置
          </Button>
        </Space>
      </div>
    ),
    filterIcon: (filtered: boolean) => (
      <SearchOutlined style={{ color: filtered ? '#1677ff' : undefined }} />
    ),
    filterDropdownProps: {
      onOpenChange(open: boolean) {
        if (open) {
          setTimeout(() => searchInput.current?.select(), 100);
        }
      },
    },
  });

  const getDateRangeFilterProps = (dataIndex: string) => ({
    filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: FilterDropdownProps) => (
      <div style={{ padding: 8 }} onKeyDown={(e) => e.stopPropagation()}>
        <div style={{ marginBottom: 8 }}>
          <DatePicker.RangePicker
            value={selectedKeys[0] ? selectedKeys[0].toString().split('|').map(d => dayjs(d)) as [Dayjs, Dayjs] : null}
            onChange={(dates) => {
              if (dates && dates.length === 2) {
                setSelectedKeys([`${dates[0].toISOString()}|${dates[1].toISOString()}`]);
              } else {
                setSelectedKeys([]);
              }
            }}
            style={{ width: 220 }}
          />
        </div>
        <Space>
          <Button
            type="primary"
            onClick={() => {
              confirm();
            }}
            size="small"
            style={{ width: 90 }}
          >
            确定
          </Button>
          <Button
            onClick={() => {
              clearFilters && clearFilters();
            }}
            size="small"
            style={{ width: 90 }}
          >
            重置
          </Button>
        </Space>
      </div>
    ),
    filterIcon: (filtered: boolean) => (
      <ClockCircleOutlined style={{ color: filtered ? '#1677ff' : undefined }} />
    ),
  });

  const handleStartAgent = async (agentType: AIAgentType) => {
    try {
      setLoading(true);
      await aiAgentService.createTask({
        agentType,
        source: AITaskSource.MANUAL,
      });
      message.success(`${AGENT_CONFIG[agentType].name} 已启动`);
      fetchData();
    } catch (error: any) {
      message.error(error.message || '启动失败');
    } finally {
      setLoading(false);
    }
  };

  const handleStopAgent = async (taskId: string) => {
    try {
      setLoading(true);
      await aiAgentService.stopTask(taskId);
      message.success('任务已停止');
      fetchData();
    } catch (error: any) {
      message.error(error.message || '停止失败');
    } finally {
      setLoading(false);
    }
  };

  const handleReview = (task: AIAgentTask) => {
    setSelectedTask(task);
    setDetailVisible(true);
  };

  const extractUrls = (text: string): string[] => {
    if (!text) return [];
    const urlRegex = /https?:\/\/[^\s<>"{}|\\^`\[\]]+/gi;
    const matches = text.match(urlRegex);
    return matches || [];
  };

  const handleBatchReview = () => {
    const selectedTasks = tasks.filter(t => selectedRowKeys.includes(t.id));
    const allUrls: string[] = [];
    selectedTasks.forEach(task => {
      if (task.result) {
        allUrls.push(...extractUrls(task.result));
      }
    });
    setBatchUrls([...new Set(allUrls)]);
    setBatchVisible(true);
  };

  const handleBatchDelete = async () => {
    Modal.confirm({
      title: '确认删除',
      content: `确定要删除选中的 ${selectedRowKeys.length} 个任务吗？此操作不可恢复。`,
      okText: '确定',
      cancelText: '取消',
      okButtonProps: { danger: true },
      onOk: async () => {
        try {
          await Promise.all(
            selectedRowKeys.map(id => aiAgentService.deleteTask(String(id)))
          );
          message.success(`成功删除 ${selectedRowKeys.length} 个任务`);
          setSelectedRowKeys([]);
          fetchData();
        } catch (error: any) {
          message.error(error.message || '删除失败');
        }
      },
    });
  };

  const handleBatchReviewResult = async (result: AITaskReviewResult) => {
    try {
      await Promise.all(
        selectedRowKeys.map(id => aiAgentService.updateTask(String(id), { reviewResult: result }))
      );
      message.success(result === AITaskReviewResult.ADOPTED ? `已全部采纳 ${selectedRowKeys.length} 个任务` : `已全部不采纳 ${selectedRowKeys.length} 个任务`);
      setBatchVisible(false);
      setSelectedRowKeys([]);
      fetchData();
    } catch (error: any) {
      message.error(error.message || '操作失败');
    }
  };

  const handleReviewResult = async (result: AITaskReviewResult) => {
    if (!selectedTask) return;
    try {
      await aiAgentService.updateTask(selectedTask.id, { reviewResult: result });
      message.success(result === AITaskReviewResult.ADOPTED ? '已采纳' : '不采纳');
      setDetailVisible(false);
      fetchData();
    } catch (error: any) {
      message.error(error.message || '操作失败');
    }
  };

  const handleExportTasks = async () => {
    try {
      setLoading(true);
      const currentFilters = filtersRef.current;
      const params: any = { page: 1, limit: 10000 };

      if (currentFilters.taskId) params.taskId = currentFilters.taskId;
      if (currentFilters.source) params.source = currentFilters.source;
      if (currentFilters.agentType) params.agentType = currentFilters.agentType;
      if (currentFilters.result) params.result = currentFilters.result;
      if (currentFilters.reviewResult) {
        params.reviewResult = currentFilters.reviewResult.map((value: string) => {
          if (value === 'pending') return AITaskReviewResult.PENDING;
          if (value === 'adopted') return AITaskReviewResult.ADOPTED;
          if (value === 'rejected') return AITaskReviewResult.REJECTED;
          return value;
        });
      }
      if (currentFilters.createdAt && currentFilters.createdAt.length === 2) {
        params.startDate = currentFilters.createdAt[0];
        params.endDate = currentFilters.createdAt[1];
      }

      const taskData = await aiAgentService.getTaskList(params);
      const exportTasks = taskData.items;

      if (exportTasks.length === 0) {
        message.warning('没有可导出的数据');
        return;
      }

      const exportData = exportTasks.map((task, index) => ({
        '序号': index + 1,
        '任务ID': task.taskId,
        '任务时间': new Date(task.createdAt).toLocaleString(),
        '任务来源': task.source === AITaskSource.AUTO ? '自主运行' : '人工创建',
        '所属智能体': AGENT_CONFIG[task.agentType]?.name || task.agentType,
        '运行状态': task.status,
        '审核状态': task.reviewResult === AITaskReviewResult.ADOPTED 
          ? '已采纳' 
          : task.reviewResult === AITaskReviewResult.REJECTED 
            ? '不采纳' 
            : '待审核',
        '运行结果': task.result || '',
      }));

      const worksheet = XLSX.utils.json_to_sheet(exportData);
      const colWidths = [
        { wch: 6 },
        { wch: 10 },
        { wch: 20 },
        { wch: 10 },
        { wch: 16 },
        { wch: 10 },
        { wch: 10 },
        { wch: 80 },
      ];
      worksheet['!cols'] = colWidths;

      const workbook = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(workbook, worksheet, '任务列表');

      const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
      const data = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      
      const fileName = `AI任务列表_${dayjs().format('YYYY-MM-DD_HH-mm-ss')}.xlsx`;
      saveAs(data, fileName);
      message.success(`成功导出 ${exportTasks.length} 条任务记录`);
    } catch (error: any) {
      console.error('Export failed:', error);
      message.error(error.message || '导出失败');
    } finally {
      setLoading(false);
    }
  };

  const getAgentStatus = (agentType: AIAgentType) => {
    const status = agentStatuses.find(s => s.agentType === agentType);
    return status?.status || 'stopped';
  };

  const getRunningTaskId = (agentType: AIAgentType) => {
    const runningTask = tasks.find(t => t.agentType === agentType && t.status === AITaskStatus.RUNNING);
    return runningTask?.id;
  };

  const columns = [
    {
      title: 'ID',
      dataIndex: 'taskId',
      key: 'taskId',
      width: 60,
      align: 'center' as const,
      ...getColumnSearchProps('taskId'),
    },
    {
      title: '任务时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 160,
      align: 'center' as const,
      ...getDateRangeFilterProps('createdAt'),
      render: (text: string) => new Date(text).toLocaleString(),
    },
    {
      title: '任务来源',
      dataIndex: 'source',
      key: 'source',
      width: 100,
      align: 'center' as const,
      filters: [
        { text: '自主运行', value: AITaskSource.AUTO },
        { text: '人工创建', value: AITaskSource.MANUAL },
      ],
      render: (source: AITaskSource) => (
        <Tag color={source === AITaskSource.AUTO ? 'blue' : 'green'}>
          {source === AITaskSource.AUTO ? '自主运行' : '人工创建'}
        </Tag>
      ),
    },
    {
      title: '所属智能体',
      dataIndex: 'agentType',
      key: 'agentType',
      width: 140,
      align: 'center' as const,
      filters: [
        { text: '用例生成智能体', value: AIAgentType.GENERATE },
        { text: '用例审查智能体', value: AIAgentType.REVIEW },
        { text: '代码修复智能体', value: AIAgentType.FIX },
      ],
      render: (agentType: AIAgentType) => {
        const config = AGENT_CONFIG[agentType];
        return (
          <Tag color={config.color} icon={config.icon}>
            {config.name}
          </Tag>
        );
      },
    },
    {
      title: '运行结果',
      dataIndex: 'result',
      key: 'result',
      align: 'left' as const,
      ellipsis: true,
      ...getColumnSearchProps('result'),
      render: (result: string) => result || '-',
    },
    {
      title: '操作',
      key: 'reviewResult',
      dataIndex: 'reviewResult',
      width: 100,
      align: 'center' as const,
      filters: [
        { text: '待审核', value: 'pending' },
        { text: '已采纳', value: 'adopted' },
        { text: '不采纳', value: 'rejected' },
      ],
      render: (_: any, record: AIAgentTask) => {
        if (record.reviewResult === AITaskReviewResult.ADOPTED) {
          return (
            <Tag color="success" icon={<CheckOutlined />}>
              采纳
            </Tag>
          );
        } else if (record.reviewResult === AITaskReviewResult.REJECTED) {
          return (
            <Tag color="error" icon={<CloseOutlined />}>
              不采纳
            </Tag>
          );
        } else {
          return (
            <Button type="link" size="small" onClick={() => handleReview(record)}>
              审核
            </Button>
          );
        }
      },
    },
  ];

  const pieData = [
    { type: '用例生成数', value: statistics.generateCount },
    { type: '审查问题数', value: statistics.reviewIssueCount },
    { type: '修复问题数', value: statistics.fixIssueCount },
  ].filter(item => item.value > 0);

  const statusPieData = [
    { type: '待处理', value: statistics.pendingTasks },
    { type: '已处理', value: statistics.processedTasks },
  ].filter(item => item.value > 0);

  return (
    <div className="ai-test-page">
      <div className="page-header">
        <div className="page-header-left">
          <RobotOutlined className="page-header-icon" />
          <h1 className="page-title">AI自主测试</h1>
        </div>
      </div>

      {/* 1. 智能体运行状态 */}
      <div className="section-container">
        <div className="section-header">
          <h2 className="section-title">智能体运行状态</h2>
        </div>
        <Row gutter={[24, 24]}>
          {(Object.keys(AGENT_CONFIG) as AIAgentType[]).map((agentType) => {
            const config = AGENT_CONFIG[agentType];
            const status = getAgentStatus(agentType);
            const runningTaskId = getRunningTaskId(agentType);

            return (
              <Col xs={24} md={8} key={agentType}>
                <Card className="agent-status-card">
                  <div className="agent-header">
                    <div className="agent-icon" style={{ backgroundColor: config.color }}>
                      {config.icon}
                    </div>
                    <div className="agent-info">
                      <h3>{config.name}</h3>
                      <div className="agent-status-display">
                        {status === 'running' ? (
                          <>
                            <SyncOutlined style={{ fontSize: '20px', color: '#52c41a', marginRight: '8px' }} />
                            <span className="status-text-running">运行中</span>
                          </>
                        ) : (
                          <>
                            <StopOutlined style={{ fontSize: '20px', color: '#8c8c8c', marginRight: '8px' }} />
                            <span className="status-text-stopped">已停止</span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                  <p className="agent-description">{config.description}</p>
                </Card>
              </Col>
            );
          })}
        </Row>
      </div>

      {/* 2. 智能体运行统计 */}
      <div className="section-container">
        <div className="section-header">
          <h2 className="section-title">智能体运行统计</h2>
        </div>
        <Row gutter={[24, 24]}>
          <Col xs={24} md={8}>
            <Card title="任务处理状态" style={{ height: 400 }}>
              {statusPieData.length > 0 ? (
                <ReactECharts
                  option={{
                    tooltip: {
                      trigger: 'item',
                      formatter: '{b}: {c} ({d}%)'
                    },
                    legend: {
                      bottom: 0,
                      left: 'center'
                    },
                    color: ['#faad14', '#52c41a'],
                    series: [
                      {
                        name: '任务处理状态',
                        type: 'pie',
                        radius: ['40%', '70%'],
                        avoidLabelOverlap: false,
                        itemStyle: {
                          borderRadius: 10,
                          borderColor: '#fff',
                          borderWidth: 2
                        },
                        label: {
                          show: true,
                          formatter: '{b}\n{c}'
                        },
                        emphasis: {
                          label: {
                            show: true,
                            fontSize: 14,
                            fontWeight: 'bold'
                          }
                        },
                        data: statusPieData.map(item => ({
                          name: item.type,
                          value: item.value
                        }))
                      }
                    ]
                  }}
                  style={{ height: 300 }}
                />
              ) : (
                <Empty description="暂无数据" />
              )}
            </Card>
          </Col>
          <Col xs={24} md={8}>
            <Card title="智能体产出" style={{ height: 400 }}>
              {pieData.length > 0 ? (
                <ReactECharts
                  option={{
                    tooltip: {
                      trigger: 'item',
                      formatter: '{b}: {c} ({d}%)'
                    },
                    legend: {
                      bottom: 0,
                      left: 'center'
                    },
                    color: ['#3b82f6', '#f59e0b', '#ef4444'],
                    series: [
                      {
                        name: '智能体产出',
                        type: 'pie',
                        radius: ['40%', '70%'],
                        avoidLabelOverlap: false,
                        itemStyle: {
                          borderRadius: 10,
                          borderColor: '#fff',
                          borderWidth: 2
                        },
                        label: {
                          show: true,
                          formatter: '{b}\n{c}'
                        },
                        emphasis: {
                          label: {
                            show: true,
                            fontSize: 14,
                            fontWeight: 'bold'
                          }
                        },
                        data: pieData.map(item => ({
                          name: item.type,
                          value: item.value
                        }))
                      }
                    ]
                  }}
                  style={{ height: 300 }}
                />
              ) : (
                <Empty description="暂无数据" />
              )}
            </Card>
          </Col>
          <Col xs={24} md={8}>
            <Card title="智能体有效性" style={{ height: 400 }}>
              <div style={{ width: '100%', height: 320 }}>
                <ReactECharts
                  option={{
                    tooltip: {
                      trigger: 'axis',
                      axisPointer: { type: 'shadow' }
                    },
                    legend: {
                      bottom: 0,
                      left: 'center'
                    },
                    grid: {
                      left: '3%',
                      right: '4%',
                      bottom: '15%',
                      top: '10%',
                      containLabel: true
                    },
                    xAxis: {
                      type: 'category',
                      data: ['用例生成', '用例审查', '代码修复']
                    },
                    yAxis: {
                      type: 'value'
                    },
                    series: [
                      {
                        name: '已采纳',
                        type: 'bar',
                        stack: 'total',
                        itemStyle: { color: '#52c41a' },
                        data: [
                          statistics.generateAdopted,
                          statistics.reviewAdopted,
                          statistics.fixAdopted
                        ]
                      },
                      {
                        name: '不采纳',
                        type: 'bar',
                        stack: 'total',
                        itemStyle: { color: '#ff7875' },
                        data: [
                          statistics.generateRejected,
                          statistics.reviewRejected,
                          statistics.fixRejected
                        ]
                      }
                    ]
                  }}
                  style={{ height: 300 }}
                />
              </div>
            </Card>
          </Col>
        </Row>
      </div>

      {/* 3. 任务列表 */}
      <div className="section-container">
        <div className="section-header">
          <h2 className="section-title">任务列表</h2>
          <Space>
            <Button 
              type="default" 
              icon={<DownloadOutlined />} 
              onClick={handleExportTasks}
              loading={loading}
            >
              导出任务
            </Button>
            {selectedRowKeys.length > 0 && (
              <>
                <Button type="primary" onClick={handleBatchReview}>
                  批量审核 ({selectedRowKeys.length})
                </Button>
                <Button danger onClick={handleBatchDelete}>
                  批量删除 ({selectedRowKeys.length})
                </Button>
              </>
            )}
          </Space>
        </div>
        <Table
          columns={columns}
          dataSource={tasks}
          rowKey="id"
          rowSelection={{
            selectedRowKeys,
            onChange: setSelectedRowKeys,
          }}
          pagination={{
            current: pagination.current,
            pageSize: pagination.pageSize,
            total: pagination.total,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (total) => `共 ${total} 条记录`,
            pageSizeOptions: ['10', '20', '50', '100'],
          }}
          onChange={handleTableChange}
          getPopupContainer={(triggerNode) => triggerNode.parentNode as HTMLElement}
        />
      </div>

      <Modal
        title="任务详情"
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={
          selectedTask?.reviewResult === undefined || selectedTask?.reviewResult === AITaskReviewResult.PENDING ? (
            <Space>
              <Button type="primary" onClick={() => handleReviewResult(AITaskReviewResult.ADOPTED)} style={{ backgroundColor: '#52c41a', borderColor: '#52c41a' }}>
                采纳
              </Button>
              <Button danger onClick={() => handleReviewResult(AITaskReviewResult.REJECTED)}>
                不采纳
              </Button>
            </Space>
          ) : null
        }
        width={700}
      >
        {selectedTask && (
          <>
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="任务ID">
                {selectedTask.taskId}
              </Descriptions.Item>
              <Descriptions.Item label="智能体类型">
                {AGENT_CONFIG[selectedTask.agentType].name}
              </Descriptions.Item>
              <Descriptions.Item label="状态">
                <Tag color={selectedTask.status === AITaskStatus.COMPLETED ? 'success' : 'default'}>
                  {selectedTask.status}
                </Tag>
              </Descriptions.Item>
              <Descriptions.Item label="来源">
                {selectedTask.source === AITaskSource.AUTO ? '自主运行' : '人工创建'}
              </Descriptions.Item>
            </Descriptions>
            
            {selectedTask.result && (
              <div style={{ marginTop: 16 }}>
                <div style={{ fontWeight: 600, marginBottom: 8, color: '#0f172a' }}>
                  相关链接
                </div>
                {extractUrls(selectedTask.result).length > 0 ? (
                  <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8 }}>
                    {extractUrls(selectedTask.result).map((url, index) => (
                      <div key={index} style={{ marginBottom: 8 }}>
                        <a 
                          href={url} 
                          target="_blank" 
                          rel="noopener noreferrer"
                          style={{ color: '#2563eb', wordBreak: 'break-all' }}
                        >
                          {url}
                        </a>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8, color: '#94a3b8' }}>
                    未检测到链接
                  </div>
                )}
              </div>
            )}

            {selectedTask.result && (
              <div style={{ marginTop: 16 }}>
                <div style={{ fontWeight: 600, marginBottom: 8, color: '#0f172a' }}>
                  运行结果
                </div>
                <div style={{ 
                  background: '#f8fafc', 
                  padding: 12, 
                  borderRadius: 8, 
                  whiteSpace: 'pre-wrap',
                  wordBreak: 'break-all',
                  maxHeight: 200,
                  overflow: 'auto'
                }}>
                  {selectedTask.result}
                </div>
              </div>
            )}
          </>
        )}
      </Modal>

      <Modal
        title="批量审核"
        open={batchVisible}
        onCancel={() => setBatchVisible(false)}
        footer={
          <Space>
            <Button onClick={() => setBatchVisible(false)}>
              取消
            </Button>
            <Button type="primary" onClick={() => handleBatchReviewResult(AITaskReviewResult.ADOPTED)} style={{ backgroundColor: '#52c41a', borderColor: '#52c41a' }}>
              全部采纳
            </Button>
            <Button danger onClick={() => handleBatchReviewResult(AITaskReviewResult.REJECTED)}>
              全部不采纳
            </Button>
          </Space>
        }
        width={700}
      >
        <div style={{ marginBottom: 12, color: '#64748b' }}>
          已选择 {selectedRowKeys.length} 个任务，共提取到 {batchUrls.length} 个链接
        </div>
        {batchUrls.length > 0 ? (
          <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8, maxHeight: 400, overflow: 'auto' }}>
            {batchUrls.map((url, index) => (
              <div key={index} style={{ marginBottom: 8 }}>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: '#2563eb', wordBreak: 'break-all' }}
                >
                  {url}
                </a>
              </div>
            ))}
          </div>
        ) : (
          <div style={{ background: '#f8fafc', padding: 12, borderRadius: 8, color: '#94a3b8' }}>
            未检测到链接
          </div>
        )}
      </Modal>
    </div>
  );
};

export default AITestPage;
