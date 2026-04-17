import React, { useState, useEffect } from 'react';
import { Card, Table, Tag, Row, Col, Badge, Tooltip } from 'antd';
import { 
  ExperimentOutlined, 
  CodeOutlined, 
  BranchesOutlined, 
  AlertOutlined, 
  CheckCircleOutlined,
  SyncOutlined,
  ApiOutlined,
  DatabaseOutlined,
  PartitionOutlined,
  FilterOutlined,
  BugOutlined
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import './XFMEAPage.css';

interface ModuleData {
  key: string;
  module: string;
  keyAssets: number;
  riskPaths: number;
  failureRate: number;
}

interface ModulePipeline {
  module: string;
  steps: {
    key: string;
    title: string;
    status: 'wait' | 'process' | 'finish' | 'error';
    icon: React.ReactNode;
  }[];
}

const mockModuleData: ModuleData[] = [
  { key: 'module_1', module: 'module_1', keyAssets: 270, riskPaths: 48, failureRate: 0.001 },
  { key: 'module_2', module: 'module_2', keyAssets: 285, riskPaths: 75, failureRate: 0.003 },
  { key: 'module_3', module: 'module_3', keyAssets: 552, riskPaths: 322, failureRate: 0.0005 },
  { key: 'total', module: '总体', keyAssets: 1107, riskPaths: 445, failureRate: 0.0003 },
];

const pipelineSteps = [
  { key: 'data', title: '数据集处理', icon: <DatabaseOutlined /> },
  { key: 'topology', title: '拓扑特征提取', icon: <PartitionOutlined /> },
  { key: 'pooling', title: '多层次池化', icon: <FilterOutlined /> },
  { key: 'convolution', title: '多尺度卷积', icon: <ApiOutlined /> },
  { key: 'risk', title: '风险路径识别', icon: <AlertOutlined /> },
  { key: 'testcase', title: '用例自动生成', icon: <BugOutlined /> },
];

const mockModulePipelines: ModulePipeline[] = [
  {
    module: 'module_1',
    steps: [
      { key: 'data', title: '数据集处理', status: 'finish', icon: <DatabaseOutlined /> },
      { key: 'topology', title: '拓扑特征提取', status: 'finish', icon: <PartitionOutlined /> },
      { key: 'pooling', title: '多层次池化', status: 'finish', icon: <FilterOutlined /> },
      { key: 'convolution', title: '多尺度卷积', status: 'finish', icon: <ApiOutlined /> },
      { key: 'risk', title: '风险路径识别', status: 'process', icon: <AlertOutlined /> },
      { key: 'testcase', title: '用例自动生成', status: 'wait', icon: <BugOutlined /> },
    ]
  },
  {
    module: 'module_2',
    steps: [
      { key: 'data', title: '数据集处理', status: 'finish', icon: <DatabaseOutlined /> },
      { key: 'topology', title: '拓扑特征提取', status: 'finish', icon: <PartitionOutlined /> },
      { key: 'pooling', title: '多层次池化', status: 'finish', icon: <FilterOutlined /> },
      { key: 'convolution', title: '多尺度卷积', status: 'finish', icon: <ApiOutlined /> },
      { key: 'risk', title: '风险路径识别', status: 'finish', icon: <AlertOutlined /> },
      { key: 'testcase', title: '用例自动生成', status: 'finish', icon: <BugOutlined /> },
    ]
  },
  {
    module: 'module_3',
    steps: [
      { key: 'data', title: '数据集处理', status: 'finish', icon: <DatabaseOutlined /> },
      { key: 'topology', title: '拓扑特征提取', status: 'process', icon: <PartitionOutlined /> },
      { key: 'pooling', title: '多层次池化', status: 'wait', icon: <FilterOutlined /> },
      { key: 'convolution', title: '多尺度卷积', status: 'wait', icon: <ApiOutlined /> },
      { key: 'risk', title: '风险路径识别', status: 'wait', icon: <AlertOutlined /> },
      { key: 'testcase', title: '用例自动生成', status: 'wait', icon: <BugOutlined /> },
    ]
  },
  {
    module: 'module_4',
    steps: [
      { key: 'data', title: '数据集处理', status: 'finish', icon: <DatabaseOutlined /> },
      { key: 'topology', title: '拓扑特征提取', status: 'finish', icon: <PartitionOutlined /> },
      { key: 'pooling', title: '多层次池化', status: 'finish', icon: <FilterOutlined /> },
      { key: 'convolution', title: '多尺度卷积', status: 'finish', icon: <ApiOutlined /> },
      { key: 'risk', title: '风险路径识别', status: 'finish', icon: <AlertOutlined /> },
      { key: 'testcase', title: '用例自动生成', status: 'process', icon: <BugOutlined /> },
    ]
  },
];

export const XFMEAPage: React.FC = () => {
  const [modulePipelines, setModulePipelines] = useState<ModulePipeline[]>(mockModulePipelines);

  useEffect(() => {
    const interval = setInterval(() => {
      setModulePipelines(prev => {
        const newPipelines = [...prev];
        const randomIndex = Math.floor(Math.random() * newPipelines.length);
        const pipeline = { ...newPipelines[randomIndex] };
        const steps = [...pipeline.steps];
        
        const processIndex = steps.findIndex(s => s.status === 'process');
        if (processIndex !== -1 && processIndex < steps.length - 1) {
          steps[processIndex] = { ...steps[processIndex], status: 'finish' };
          steps[processIndex + 1] = { ...steps[processIndex + 1], status: 'process' };
        } else if (processIndex === steps.length - 1) {
          steps[processIndex] = { ...steps[processIndex], status: 'finish' };
        }
        
        pipeline.steps = steps;
        newPipelines[randomIndex] = pipeline;
        return newPipelines;
      });
    }, 3000);

    return () => clearInterval(interval);
  }, []);

  const moduleColumns = [
    {
      title: '模块',
      dataIndex: 'module',
      key: 'module',
      width: 100,
      align: 'center' as const,
      render: (text: string) => <Tag color="blue">{text}</Tag>,
    },
    {
      title: '关键资产（函数/数据结构）',
      dataIndex: 'keyAssets',
      key: 'keyAssets',
      width: 200,
      align: 'center' as const,
      render: (value: number) => <span style={{ fontWeight: 600, color: '#2563eb' }}>{value}</span>,
    },
    {
      title: '风险路径',
      dataIndex: 'riskPaths',
      key: 'riskPaths',
      width: 120,
      align: 'center' as const,
      render: (value: number) => <span style={{ fontWeight: 600, color: '#f59e0b' }}>{value}</span>,
    },
    {
      title: '风险路径失效概率',
      dataIndex: 'failureRate',
      key: 'failureRate',
      width: 200,
      align: 'center' as const,
      render: (value: number, record: ModuleData) => {
        if (record.key === 'total') {
          const target = 0.0005;
          const isAchieved = value <= target;
          return (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
              <span style={{ fontWeight: 600, color: '#52c41a' }}>{value}</span>
              <Tag color={isAchieved ? 'success' : 'error'}>
                {isAchieved ? `达标 ✓ (目标: ${target})` : `未达标 (目标: ${target})`}
              </Tag>
            </div>
          );
        }
        return (
          <span style={{ fontWeight: 600, color: value > 0.002 ? '#ef4444' : '#52c41a' }}>
            {value}
          </span>
        );
      },
    },
  ];

  const getTrendChartOption = () => {
    const versions = ['V1.0', 'V1.1', 'V1.2', 'HM1.12'];
    const module1Data = [0.005, 0.003, 0.002, 0.001];
    const module2Data = [0.008, 0.006, 0.004, 0.003];
    const module3Data = [0.004, 0.003, 0.001, 0.0005];

    return {
      tooltip: {
        trigger: 'axis',
        axisPointer: { type: 'cross' }
      },
      legend: {
        bottom: 0,
        left: 'center',
        data: ['module_1', 'module_2', 'module_3']
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '12%',
        top: '10%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: versions
      },
      yAxis: {
        type: 'value',
        name: '失效概率',
        axisLabel: {
          formatter: '{value}'
        }
      },
      series: [
        {
          name: 'module_1',
          type: 'line',
          smooth: true,
          itemStyle: { color: '#3b82f6' },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(59, 130, 246, 0.3)' },
                { offset: 1, color: 'rgba(59, 130, 246, 0.05)' }
              ]
            }
          },
          data: module1Data
        },
        {
          name: 'module_2',
          type: 'line',
          smooth: true,
          itemStyle: { color: '#f59e0b' },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(245, 158, 11, 0.3)' },
                { offset: 1, color: 'rgba(245, 158, 11, 0.05)' }
              ]
            }
          },
          data: module2Data
        },
        {
          name: 'module_3',
          type: 'line',
          smooth: true,
          itemStyle: { color: '#22c55e' },
          areaStyle: {
            color: {
              type: 'linear',
              x: 0, y: 0, x2: 0, y2: 1,
              colorStops: [
                { offset: 0, color: 'rgba(34, 197, 94, 0.3)' },
                { offset: 1, color: 'rgba(34, 197, 94, 0.05)' }
              ]
            }
          },
          data: module3Data
        }
      ]
    };
  };

  const renderStepStatus = (status: string) => {
    switch (status) {
      case 'finish':
        return <CheckCircleOutlined style={{ color: '#52c41a', fontSize: 18 }} />;
      case 'process':
        return <SyncOutlined spin style={{ color: '#1677ff', fontSize: 18 }} />;
      case 'error':
        return <AlertOutlined style={{ color: '#ef4444', fontSize: 18 }} />;
      default:
        return <div className="status-dot-wait" />;
    }
  };

  return (
    <div className="xfmea-page">
      <div className="page-header">
        <div className="page-header-left">
          <ExperimentOutlined className="page-header-icon" />
          <h1 className="page-title">xFMEA 可靠性分析</h1>
        </div>
      </div>

      <div className="section-container">
        <Card className="intro-card">
          <div className="intro-content">
            <p>
              <strong>xFMEA</strong> 是一个全流程白盒可靠性分析评估智能体，结合路径失效评估模型、质量预测模型、缺陷自动正向排序完成最终质量数据可视化。该智能体可自动基于源码完成以下分析流程：
            </p>
            <ul className="feature-list">
              <li><DatabaseOutlined /> 数据集处理 - 源码解析与数据预处理</li>
              <li><PartitionOutlined /> 全局拓扑编码 - 代码结构拓扑分析</li>
              <li><FilterOutlined /> 多层次池化 - 特征聚合与降维</li>
              <li><ApiOutlined /> 多尺度卷积 - 深度特征学习</li>
              <li><AlertOutlined /> LLM辅助风险识别 - 智能风险路径识别</li>
              <li><BugOutlined /> 用例自动生成 - 智能测试用例生成</li>
            </ul>
          </div>
        </Card>
      </div>

      <div className="section-container">
        <div className="section-header">
          <h2 className="section-title">
            <CodeOutlined style={{ marginRight: 8 }} />
            HM1.12版本质量情况
          </h2>
        </div>
        <Row gutter={[24, 24]}>
          <Col xs={24}>
            <Card title="各模块质量数据" className="data-card">
              <Table
                columns={moduleColumns}
                dataSource={mockModuleData}
                pagination={false}
                size="middle"
                rowClassName={(record) => record.key === 'total' ? 'total-row' : ''}
              />
            </Card>
          </Col>
        </Row>
        <Row gutter={[24, 24]} style={{ marginTop: 24 }}>
          <Col xs={24}>
            <Card title="各模块风险趋势" className="chart-card">
              <ReactECharts
                option={getTrendChartOption()}
                style={{ height: 350 }}
              />
            </Card>
          </Col>
        </Row>
      </div>

      <div className="section-container">
        <div className="section-header">
          <h2 className="section-title">
            <BranchesOutlined style={{ marginRight: 8 }} />
            各模块评估实时状态
          </h2>
        </div>
        <Card className="pipeline-card">
          <div className="pipeline-container">
            <div className="pipeline-header">
              <div className="pipeline-header-module">模块</div>
              {pipelineSteps.map(step => (
                <div key={step.key} className="pipeline-header-step">
                  <div className="pipeline-step-icon">{step.icon}</div>
                  <div className="pipeline-step-title">{step.title}</div>
                </div>
              ))}
            </div>
            {modulePipelines.map(pipeline => (
              <div key={pipeline.module} className="pipeline-row">
                <div className="pipeline-module-name">
                  <Tag color="blue">{pipeline.module}</Tag>
                </div>
                {pipeline.steps.map((step, index) => (
                  <div key={step.key} className="pipeline-step-cell">
                    <Tooltip title={step.title}>
                      <div className={`pipeline-step-status ${step.status}`}>
                        {renderStepStatus(step.status)}
                      </div>
                    </Tooltip>
                    {index < pipeline.steps.length - 1 && (
                      <div className={`pipeline-step-line ${step.status === 'finish' ? 'active' : ''}`} />
                    )}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
};

export default XFMEAPage;
