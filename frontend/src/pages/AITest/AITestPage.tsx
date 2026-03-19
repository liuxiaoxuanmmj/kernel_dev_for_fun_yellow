import React, { useState, useEffect } from 'react';
import { Card, Button, Table, Tag, Space, Row, Col, Badge, message, Modal, Descriptions, Statistic, Empty } from 'antd';
import { PlayCircleOutlined, PauseCircleOutlined, RobotOutlined, CodeOutlined, AuditOutlined, BugOutlined, SyncOutlined, CheckCircleOutlined, CloseCircleOutlined, ClockCircleOutlined } from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import { aiAgentService, AIAgentType, AITaskSource, AITaskStatus, AIAgentTask, AgentStatus, AIStatistics } from '../../services/ai-agent.service';
import './AITestPage.css';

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
  });
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 10, total: 0 });
  const [selectedTask, setSelectedTask] = useState<AIAgentTask | null>(null);
  const [detailVisible, setDetailVisible] = useState(false);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [batchUrls, setBatchUrls] = useState<string[]>([]);
  const [batchVisible, setBatchVisible] = useState(false);

  useEffect(() => {
    fetchData();
    const interval = setInterval(fetchData, 30000);
    return () => clearInterval(interval);
  }, [pagination.current, pagination.pageSize]);

  const fetchData = async () => {
    try {
      const [statusData, taskData, statsData] = await Promise.all([
        aiAgentService.getAgentStatus(),
        aiAgentService.getTaskList({ page: pagination.current, limit: pagination.pageSize }),
        aiAgentService.getStatistics(),
      ]);
      setAgentStatuses(statusData);
      setTasks(taskData.items);
      setPagination(prev => ({ ...prev, total: taskData.total }));
      setStatistics(statsData);
    } catch (error) {
      console.error('Failed to fetch data:', error);
    }
  };

  const handleTableChange = (p: any) => {
    setPagination({ current: p.current || 1, pageSize: p.pageSize || 10, total: p.total || pagination.total });
  };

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

  const handleMarkCompleted = async () => {
    if (!selectedTask) return;
    try {
      await aiAgentService.updateTask(selectedTask.id, { status: AITaskStatus.COMPLETED });
      message.success('任务已标记为已处理');
      setDetailVisible(false);
      fetchData();
    } catch (error: any) {
      message.error(error.message || '操作失败');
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
      title: '任务ID',
      dataIndex: 'taskId',
      key: 'taskId',
      width: 80,
    },
    {
      title: '任务时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
      render: (text: string) => new Date(text).toLocaleString(),
    },
    {
      title: '任务来源',
      dataIndex: 'source',
      key: 'source',
      width: 100,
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
      width: 150,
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
      ellipsis: true,
      render: (result: string) => result || '-',
    },
    {
      title: '操作',
      key: 'action',
      width: 80,
      render: (_: any, record: AIAgentTask) => (
        <Button type="link" size="small" onClick={() => handleReview(record)}>
          审核
        </Button>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: AITaskStatus) => {
        const isCompleted = status === AITaskStatus.COMPLETED;
        return (
          <Tag color={isCompleted ? 'success' : 'default'} icon={isCompleted ? <CheckCircleOutlined /> : <ClockCircleOutlined />}>
            {isCompleted ? '完成' : '待处理'}
          </Tag>
        );
      },
    },
  ];

  const pieData = [
    { type: '用例生成数', value: statistics.generateCount },
    { type: '审查问题数', value: statistics.reviewIssueCount },
    { type: '修复问题数', value: statistics.fixIssueCount },
  ].filter(item => item.value > 0);

  return (
    <div className="ai-test-page">
      <div className="page-header">
        <div className="page-header-left">
          <RobotOutlined className="page-header-icon" />
          <h1 className="page-title">AI自主测试</h1>
        </div>
      </div>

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
                      <Badge
                        status={status === 'running' ? 'processing' : 'default'}
                        text={status === 'running' ? '运行中' : '已停止'}
                      />
                    </div>
                  </div>
                  <p className="agent-description">{config.description}</p>
                  <div className="agent-actions">
                    {status === 'running' && runningTaskId ? (
                      <Button
                        type="primary"
                        danger
                        icon={<PauseCircleOutlined />}
                        onClick={() => handleStopAgent(runningTaskId)}
                        loading={loading}
                      >
                        停止
                      </Button>
                    ) : (
                      <Button
                        type="primary"
                        icon={<PlayCircleOutlined />}
                        onClick={() => handleStartAgent(agentType)}
                        loading={loading}
                        style={{ backgroundColor: config.color, borderColor: config.color }}
                      >
                        运行
                      </Button>
                    )}
                  </div>
                </Card>
              </Col>
            );
          })}
        </Row>
      </div>

      <div className="section-container">
        <div className="section-header">
          <h2 className="section-title">任务列表</h2>
          {selectedRowKeys.length > 0 && (
            <Button type="primary" onClick={handleBatchReview}>
              批量审核 ({selectedRowKeys.length})
            </Button>
          )}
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
          onChange={(p) => setPagination({ current: p.current || 1, pageSize: p.pageSize || 10, total: p.total || 0 })}
          getPopupContainer={(triggerNode) => triggerNode.parentNode as HTMLElement}
        />
      </div>

      <div className="section-container">
        <div className="section-header">
          <h2 className="section-title">智能体运行统计</h2>
        </div>
        <Row gutter={[24, 24]}>
          <Col xs={24} md={12}>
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
          <Col xs={24} md={12}>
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
                        name: '未采纳',
                        type: 'bar',
                        stack: 'total',
                        itemStyle: { color: '#ff7875' },
                        data: [
                          statistics.generateCount - statistics.generateAdopted,
                          statistics.reviewIssueCount - statistics.reviewAdopted,
                          statistics.fixIssueCount - statistics.fixAdopted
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

      <Modal
        title="任务详情"
        open={detailVisible}
        onCancel={() => setDetailVisible(false)}
        footer={
          selectedTask?.status !== AITaskStatus.COMPLETED ? (
            <Button type="primary" onClick={handleMarkCompleted}>
              标记为已处理
            </Button>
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
        footer={null}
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
