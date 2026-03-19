import React, { useState, useEffect } from 'react';
import { Card, Row, Col, Statistic, Progress, Table, Tag, DatePicker, Spin, Empty, Select, Upload, Button, message, Dropdown, Menu, Tabs } from 'antd';
import {
  CheckCircleOutlined,
  ClockCircleOutlined,
  BugOutlined,
  RiseOutlined,
  FallOutlined,
  LineChartOutlined,
  BarChartOutlined,
  FileTextOutlined,
  SafetyOutlined,
  ThunderboltOutlined,
  UploadOutlined,
  DownOutlined,
  ImportOutlined
} from '@ant-design/icons';
import type { Dayjs } from 'dayjs';
import dayjs from 'dayjs';
import * as XLSX from 'xlsx';
import ReactECharts from 'echarts-for-react';
import { compatTestService } from '../../services/compatTest.service';
import { CompatTestReportImport } from './components/CompatTestReportImport';
import './CompatTestOverview.css';

const { RangePicker } = DatePicker;

interface CoverageHistoryItem {
  date: string;
  coverageRate: number;
  totalSyscalls?: number;
  coveredSyscalls?: number;
  totalPaths?: number;
  coveredPaths?: number;
  totalKapis?: number;
  coveredKapis?: number;
}

interface SingleCoverageChartProps {
  title: string;
  data: CoverageHistoryItem[];
  color: string;
}

const SingleCoverageChart: React.FC<SingleCoverageChartProps> = ({ title, data, color }) => {
  const hexToRgba = (hex: string, alpha: number) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return `rgba(${r}, ${g}, ${b}, ${alpha})`;
  };

  const option = {
    title: {
      text: title,
      left: 'center',
      textStyle: {
        fontSize: 14,
        fontWeight: 600,
        color: '#333',
      },
    },
    tooltip: {
      trigger: 'axis',
      formatter: (params: any) => {
        if (!params || params.length === 0) return '';
        const item = params[0];
        return `${item.axisValue}<br/>${item.marker} 覆盖率: ${(item.value * 100).toFixed(1)}%`;
      }
    },
    grid: {
      left: '3%',
      right: '3%',
      bottom: '15%',
      top: '18%',
      containLabel: true,
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: data.map(d => d.date),
      axisLabel: {
        rotate: 45,
        fontSize: 11,
        interval: 0,
      },
    },
    yAxis: {
      type: 'value',
      min: 0,
      max: 1,
      axisLabel: {
        formatter: (value: number) => (value * 100).toFixed(0) + '%'
      }
    },
    series: [
      {
        name: title,
        type: 'line',
        smooth: true,
        data: data.map(d => d.coverageRate),
        itemStyle: { color },
        areaStyle: {
          color: {
            type: 'linear',
            x: 0, y: 0, x2: 0, y2: 1,
            colorStops: [
              { offset: 0, color: hexToRgba(color, 0.3) },
              { offset: 1, color: hexToRgba(color, 0.05) }
            ]
          }
        }
      },
    ],
  };

  return (
    <div style={{ width: '100%' }}>
      <ReactECharts option={option} style={{ height: '280px', width: '100%' }} opts={{ renderer: 'canvas' }} />
    </div>
  );
};

// 模拟数据接口
interface TestCaseStats {
  total: number;
  passed: number;
  failed: number;
  skipped: number;
  passRate: number;
}

interface FailureReason {
  name: string;
  value: number;
}

interface ModuleTestCaseStats {
  moduleName: string;
  stats: TestCaseStats;
  failureReasons: FailureReason[];
}

interface CoverageData {
  date: string;
  syscallCoverage: number;
  procSysCoverage: number;
  ldkCoverage: number;
}

interface TestResult {
  id: string;
  taskId: string;
  agentType: string;
  status: string;
  duration: number;
  createdAt: string;
}

interface QualityMetrics {
  stability: number;
  maintainability: number;
  efficiency: number;
  completeness: number;
}

interface SyscallCoverageData {
  importBatchId: string;
  totalSyscalls: number;
  coveredSyscalls: number;
  coverageRate: number;
  previousCoverage: number | null;
  coverageChange: number | null;
  importedBy: string;
  createdAt: string;
}

interface ProcSysCoverageData {
  importBatchId: string;
  totalPaths: number;
  coveredPaths: number;
  coverageRate: number;
  previousCoverage: number | null;
  coverageChange: number | null;
  importedBy: string;
  createdAt: string;
}

interface LdkCoverageData {
  importBatchId: string;
  totalKapis: number;
  coveredKapis: number;
  coverageRate: number;
  previousCoverage: number | null;
  coverageChange: number | null;
  importedBy: string;
  createdAt: string;
}

export const CompatTestOverviewPage: React.FC = () => {
  const [loading, setLoading] = useState(false);
  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs]>([
    dayjs().subtract(30, 'days'),
    dayjs()
  ]);
  const [testCaseStats, setTestCaseStats] = useState<TestCaseStats | null>(null);
  const [coverageData, setCoverageData] = useState<CoverageData[]>([]);
  const [testResults, setTestResults] = useState<TestResult[]>([]);
  const [qualityMetrics, setQualityMetrics] = useState<QualityMetrics | null>(null);
  const [syscallCoverageData, setSyscallCoverageData] = useState<SyscallCoverageData | null>(null);
  const [procSysCoverageData, setProcSysCoverageData] = useState<ProcSysCoverageData | null>(null);
  const [ldkCoverageData, setLdkCoverageData] = useState<LdkCoverageData | null>(null);
  const [importing, setImporting] = useState(false);
  const [activeTab, setActiveTab] = useState('syscall');
  const [syscallTestStats, setSyscallTestStats] = useState<ModuleTestCaseStats | null>(null);
  const [procSysTestStats, setProcSysTestStats] = useState<ModuleTestCaseStats | null>(null);
  const [ldkTestStats, setLdkTestStats] = useState<ModuleTestCaseStats | null>(null);
  const [importModalVisible, setImportModalVisible] = useState(false);
  const [importBatches, setImportBatches] = useState<any[]>([]);
  const [selectedBatchId, setSelectedBatchId] = useState<string | undefined>(undefined);
  const [loadingBatches, setLoadingBatches] = useState(false);
  const [syscallHistory, setSyscallHistory] = useState<any[]>([]);
  const [procSysHistory, setProcSysHistory] = useState<any[]>([]);
  const [ldkHistory, setLdkHistory] = useState<any[]>([]);

  useEffect(() => {
    loadData();
    loadImportBatches();
    loadCoverageHistory();
  }, []); // 只在组件挂载时加载一次

  // 添加点击外部关闭菜单的事件监听器
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const menu = document.getElementById('import-menu') as HTMLElement;
      const button = document.getElementById('import-coverage-btn') as HTMLElement;
      if (menu && button) {
        if (!menu.contains(event.target as Node) && !button.contains(event.target as Node)) {
          menu.style.display = 'none';
        }
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => {
      document.removeEventListener('click', handleClickOutside);
    };
  }, []);

  const loadSyscallCoverageData = async () => {
    try {
      console.log('正在获取最新的系统调用覆盖率数据...');
      const data = await compatTestService.getLatestSyscallCoverage();
      console.log('获取到的覆盖率数据:', data);
      setSyscallCoverageData(data);
    } catch (error) {
      console.error('Failed to load syscall coverage data:', error);
    }
  };

  const loadProcSysCoverageData = async () => {
    try {
      console.log('正在获取最新的proc/sys节点覆盖率数据...');
      const data = await compatTestService.getLatestProcSysCoverage();
      console.log('获取到的覆盖率数据:', data);
      setProcSysCoverageData(data);
    } catch (error) {
      console.error('Failed to load proc/sys coverage data:', error);
    }
  };

  const loadLdkCoverageData = async () => {
    try {
      console.log('正在获取最新的ldk覆盖率数据...');
      const data = await compatTestService.getLatestLdkCoverage();
      console.log('获取到的覆盖率数据:', data);
      setLdkCoverageData(data);
    } catch (error) {
      console.error('Failed to load ldk coverage data:', error);
    }
  };

  const loadCoverageHistory = async () => {
    try {
      const [syscall, procSys, ldk] = await Promise.all([
        compatTestService.getSyscallCoverageHistory(30),
        compatTestService.getProcSysCoverageHistory(30),
        compatTestService.getLdkCoverageHistory(30),
      ]);
      setSyscallHistory(syscall || []);
      setProcSysHistory(procSys || []);
      setLdkHistory(ldk || []);
    } catch (error) {
      console.error('Failed to load coverage history:', error);
    }
  };

  const loadTestReportStatistics = async () => {
    try {
      console.log('正在获取测试报告统计数据...');
      const stats = await compatTestService.getAllStatistics();
      
      if (stats.syscall) {
        setSyscallTestStats({
          moduleName: '系统调用',
          stats: {
            total: stats.syscall.total || 0,
            passed: stats.syscall.success || 0,
            failed: stats.syscall.failed || 0,
            skipped: 0,
            passRate: stats.syscall.passRate || 0
          },
          failureReasons: stats.syscall.failureReasons || []
        });
      }

      if (stats.procSys) {
        setProcSysTestStats({
          moduleName: 'proc/sys节点',
          stats: {
            total: stats.procSys.total || 0,
            passed: stats.procSys.success || 0,
            failed: stats.procSys.failed || 0,
            skipped: 0,
            passRate: stats.procSys.passRate || 0
          },
          failureReasons: stats.procSys.failureReasons || []
        });
      }

      if (stats.ldk) {
        setLdkTestStats({
          moduleName: 'ldk',
          stats: {
            total: stats.ldk.total || 0,
            passed: stats.ldk.success || 0,
            failed: stats.ldk.failed || 0,
            skipped: 0,
            passRate: stats.ldk.passRate || 0
          },
          failureReasons: stats.ldk.failureReasons || []
        });
      }
    } catch (error) {
      console.error('Failed to load test report statistics:', error);
      console.log('使用模拟数据...');
    }
  };

  const loadImportBatches = async () => {
    try {
      setLoadingBatches(true);
      const batches = await compatTestService.getImportBatches();
      setImportBatches(batches);
      if (batches.length > 0 && !selectedBatchId) {
        const firstBatchId = batches[0].batchId || batches[0].importBatchId;
        setSelectedBatchId(firstBatchId);
        handleBatchChange(firstBatchId);
      }
    } catch (error) {
      console.error('Failed to load import batches:', error);
    } finally {
      setLoadingBatches(false);
    }
  };

  const handleBatchChange = async (batchId: string) => {
    setSelectedBatchId(batchId);
    try {
      const stats = await compatTestService.getStatisticsByBatch(batchId);

      if (stats.syscall) {
        setSyscallTestStats({
          moduleName: '系统调用',
          stats: {
            total: stats.syscall.total || 0,
            passed: stats.syscall.success || 0,
            failed: stats.syscall.failed || 0,
            skipped: 0,
            passRate: stats.syscall.passRate || 0
          },
          failureReasons: stats.syscall.failureReasons || []
        });
      }

      if (stats.procSys) {
        setProcSysTestStats({
          moduleName: 'proc/sys节点',
          stats: {
            total: stats.procSys.total || 0,
            passed: stats.procSys.success || 0,
            failed: stats.procSys.failed || 0,
            skipped: 0,
            passRate: stats.procSys.passRate || 0
          },
          failureReasons: stats.procSys.failureReasons || []
        });
      }

      if (stats.ldk) {
        setLdkTestStats({
          moduleName: 'ldk',
          stats: {
            total: stats.ldk.total || 0,
            passed: stats.ldk.success || 0,
            failed: stats.ldk.failed || 0,
            skipped: 0,
            passRate: stats.ldk.passRate || 0
          },
          failureReasons: stats.ldk.failureReasons || []
        });
      }
    } catch (error) {
      console.error('Failed to load statistics by batch:', error);
    }
  };

  const loadData = async () => {
    setLoading(true);
    try {
      // 加载所有覆盖率数据
      await Promise.all([
        loadSyscallCoverageData(),
        loadProcSysCoverageData(),
        loadLdkCoverageData(),
        loadTestReportStatistics(),
      ]);

      // 如果API调用失败，使用模拟数据
      if (!syscallTestStats) {
        console.log('系统调用统计数据未加载，使用空数据');
        setSyscallTestStats({
          moduleName: '系统调用',
          stats: {
            total: 0,
            passed: 0,
            failed: 0,
            skipped: 0,
            passRate: 0
          },
          failureReasons: []
        });
      }

      if (!procSysTestStats) {
        console.log('proc/sys节点统计数据未加载，使用空数据');
        setProcSysTestStats({
          moduleName: 'proc/sys节点',
          stats: {
            total: 0,
            passed: 0,
            failed: 0,
            skipped: 0,
            passRate: 0
          },
          failureReasons: []
        });
      }

      if (!ldkTestStats) {
        console.log('ldk统计数据未加载，使用空数据');
        setLdkTestStats({
          moduleName: 'ldk',
          stats: {
            total: 0,
            passed: 0,
            failed: 0,
            skipped: 0,
            passRate: 0
          },
          failureReasons: []
        });
      }

      // 覆盖率趋势数据 - 如果没有真实数据，使用空数组
      if (coverageData.length === 0) {
        console.log('覆盖率趋势数据未加载，使用空数据');
        setCoverageData([]);
      }

      // 测试结果数据 - 如果没有真实数据，使用空数组
      if (testResults.length === 0) {
        console.log('测试结果数据未加载，使用空数据');
        setTestResults([]);
      }

      // 质量指标 - 如果没有真实数据，使用默认值
      if (!qualityMetrics) {
        console.log('质量指标未加载，使用默认值');
        setQualityMetrics({
          stability: 0,
          maintainability: 0,
          efficiency: 0,
          completeness: 0
        });
      }
    } catch (error) {
      console.error('Failed to load data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStatusColor = (status: string) => {
    const colorMap: Record<string, string> = {
      'COMPLETED': 'success',
      'FAILED': 'error',
      'RUNNING': 'processing',
    };
    return colorMap[status] || 'default';
  };

  const getStatusText = (status: string) => {
    const textMap: Record<string, string> = {
      'COMPLETED': '已完成',
      'FAILED': '失败',
      'RUNNING': '运行中',
    };
    return textMap[status] || status;
  };

  const getTrendIcon = (value: number, threshold: number = 0) => {
    if (value > threshold) {
      return <RiseOutlined style={{ color: '#22c55e' }} />;
    } else if (value < threshold) {
      return <FallOutlined style={{ color: '#ef4444' }} />;
    }
    return null;
  };

  const getPieChartOption = (failureReasons: FailureReason[]) => {
    const colors = ['#ef4444', '#f97316', '#eab308', '#3b82f6', '#8b5cf6'];
    const total = failureReasons.reduce((sum, item) => sum + item.value, 0);

    return {
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c} ({d}%)'
      },
      legend: {
        show: true,
        orient: 'vertical',
        right: 10,
        top: 'center',
        formatter: (name: string) => {
          const item = failureReasons.find(f => f.name === name);
          if (item) {
            const percent = total > 0 ? ((item.value / total) * 100).toFixed(1) : 0;
            return `${name}: ${item.value} (${percent}%)`;
          }
          return name;
        }
      },
      series: [
        {
          name: '失败原因',
          type: 'pie',
          radius: ['40%', '65%'],
          center: ['35%', '50%'],
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: 6,
            borderColor: '#fff',
            borderWidth: 2
          },
          label: {
            show: true,
            position: 'outside',
            formatter: (params: any) => {
              const percent = total > 0 ? ((params.value / total) * 100).toFixed(1) : 0;
              return `${params.name}\n${params.value} (${percent}%)`;
            },
            fontSize: 12,
            color: '#666'
          },
          labelLine: {
            show: true,
            length: 10,
            length2: 10
          },
          emphasis: {
            label: {
              show: true,
              fontSize: 14,
              fontWeight: 'bold'
            }
          },
          data: failureReasons.map((item, index) => ({
            name: item.name,
            value: item.value,
            itemStyle: {
              color: colors[index % colors.length]
            }
          }))
        }
      ]
    };
  };

  const handleImportFile = async (file: File, importType: 'syscall' | 'procSys' | 'ldk') => {
    setImporting(true);
    try {
      console.log('开始导入文件:', file.name, '类型:', importType);
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data, { type: 'array' });
      const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 }) as any[][];

      console.log('解析的表格数据:', jsonData);

      let result;
      let dataToImport;

      if (importType === 'syscall') {
        // 系统调用覆盖率导入
        dataToImport = jsonData.slice(1).map((row) => {
          const isCoveredText = row[3]?.toString().trim().toLowerCase();
          return {
            syscallName: row[0]?.toString().trim() || '',
            parameter: row[1]?.toString().trim() || '',
            parameterOption: row[2]?.toString().trim() || undefined,
            isCovered: isCoveredText === '是' || isCoveredText === 'yes' || isCoveredText === 'true',
          };
        }).filter(item => item.syscallName && item.parameter);

        if (dataToImport.length === 0) {
          message.error('表格中没有有效的数据');
          setImporting(false);
          return false;
        }

        console.log('处理后的覆盖率数据:', dataToImport);
        console.log('调用API导入系统调用覆盖率数据...');
        result = await compatTestService.importSyscallCoverage({ data: dataToImport });
        await Promise.all([loadSyscallCoverageData(), loadCoverageHistory()]);

      } else if (importType === 'procSys') {
        // Proc/Sys节点覆盖率导入
        dataToImport = jsonData.slice(1).map((row) => {
          const isCoveredText = row[1]?.toString().trim().toLowerCase();
          return {
            path: row[0]?.toString().trim() || '',
            isCovered: isCoveredText === '是' || isCoveredText === 'yes' || isCoveredText === 'true',
          };
        }).filter(item => item.path);

        if (dataToImport.length === 0) {
          message.error('表格中没有有效的数据');
          setImporting(false);
          return false;
        }

        console.log('处理后的覆盖率数据:', dataToImport);
        console.log('调用API导入proc/sys节点覆盖率数据...');
        result = await compatTestService.importProcSysCoverage({ data: dataToImport });
        await Promise.all([loadProcSysCoverageData(), loadCoverageHistory()]);

      } else if (importType === 'ldk') {
        // LDK覆盖率导入
        dataToImport = jsonData.slice(1).map((row) => {
          const isCoveredText = row[1]?.toString().trim().toLowerCase();
          return {
            kapi: row[0]?.toString().trim() || '',
            isCovered: isCoveredText === '是' || isCoveredText === 'yes' || isCoveredText === 'true',
          };
        }).filter(item => item.kapi);

        if (dataToImport.length === 0) {
          message.error('表格中没有有效的数据');
          setImporting(false);
          return false;
        }

        console.log('处理后的覆盖率数据:', dataToImport);
        console.log('调用API导入ldk覆盖率数据...');
        result = await compatTestService.importLdkCoverage({ data: dataToImport });
        await Promise.all([loadLdkCoverageData(), loadCoverageHistory()]);
      }

      console.log('导入结果:', result);
      message.success('导入成功');

    } catch (error) {
      console.error('Import failed:', error);
      message.error('导入失败: ' + (error as Error).message);
    } finally {
      setImporting(false);
    }

    return false; // 阻止默认上传行为
  };

  const resultColumns = [
    {
      title: '测试ID',
      dataIndex: 'id',
      key: 'id',
      width: 120,
    },
    {
      title: '任务ID',
      dataIndex: 'taskId',
      key: 'taskId',
      width: 120,
    },
    {
      title: '智能体类型',
      dataIndex: 'agentType',
      key: 'agentType',
      width: 100,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 100,
      render: (status: string) => (
        <Tag color={getStatusColor(status)}>{getStatusText(status)}</Tag>
      ),
    },
    {
      title: '耗时(秒)',
      dataIndex: 'duration',
      key: 'duration',
      width: 100,
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: 180,
    },
  ];

  const renderModuleStats = (moduleStats: ModuleTestCaseStats | null, title: string, key: string) => {
    if (!moduleStats) {
      return (
        <Card className="stat-card" style={{ height: '100%' }} bodyStyle={{ padding: 20, display: 'flex', alignItems: 'center', justifyContent: 'center', minHeight: 120 }}>
          <div style={{ textAlign: 'center', color: '#94a3b8', fontSize: 15 }}>
            暂无{title}数据
          </div>
        </Card>
      );
    }

    const passRateColor = moduleStats.stats.passRate >= 80 ? '#22c55e' : moduleStats.stats.passRate >= 60 ? '#f59e0b' : '#ef4444';

    const pieData = moduleStats.failureReasons.length > 0 
      ? moduleStats.failureReasons.map(item => ({
          name: item.name,
          value: item.value
        }))
      : [
          { name: '通过', value: moduleStats.stats.passed },
          { name: '失败', value: moduleStats.stats.failed }
        ];

    return (
      <Card className="stat-card" style={{ height: '100%' }} bodyStyle={{ padding: 16 }}>
        <div style={{ fontWeight: 600, fontSize: 15, color: '#0f172a', marginBottom: 12, textAlign: 'center' }}>
          {title}
        </div>
        <div style={{ display: 'flex', alignItems: 'center' }}>
          <div style={{ width: 180, flexShrink: 0 }}>
            <Row gutter={[8, 8]} style={{ marginBottom: 12 }}>
              <Col span={8}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>总数</div>
                  <div style={{ fontSize: 22, fontWeight: 600, color: '#0f172a' }}>{moduleStats.stats.total}</div>
                </div>
              </Col>
              <Col span={8}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>通过</div>
                  <div style={{ fontSize: 22, fontWeight: 600, color: '#22c55e' }}>{moduleStats.stats.passed}</div>
                </div>
              </Col>
              <Col span={8}>
                <div style={{ textAlign: 'center' }}>
                  <div style={{ fontSize: 12, color: '#64748b', marginBottom: 4 }}>失败</div>
                  <div style={{ fontSize: 22, fontWeight: 600, color: '#ef4444' }}>{moduleStats.stats.failed}</div>
                </div>
              </Col>
            </Row>
            <div style={{ textAlign: 'center' }}>
              <span style={{ fontSize: 12, color: '#64748b' }}>通过率: </span>
              <span style={{ fontSize: 14, fontWeight: 600, color: passRateColor }}>{moduleStats.stats.passRate.toFixed(1)}%</span>
            </div>
          </div>
          <div style={{ width: 1, height: 100, backgroundColor: '#e2e8f0', margin: '0 12px' }} />
          <div style={{ flex: 1, height: 180, minWidth: 280 }}>
            <ReactECharts
              option={{
                tooltip: {
                  trigger: 'item',
                  formatter: '{b}: {c} ({d}%)'
                },
                legend: {
                  orient: 'vertical',
                  right: 5,
                  top: 'center',
                  itemWidth: 14,
                  itemHeight: 14,
                  itemGap: 10,
                  textStyle: { fontSize: 12, color: '#0f172a' }
                },
                series: [
                  {
                    type: 'pie',
                    radius: ['30%', '55%'],
                    center: ['25%', '50%'],
                    avoidLabelOverlap: true,
                    itemStyle: {
                      borderRadius: 6,
                      borderColor: '#fff',
                      borderWidth: 2
                    },
                    label: {
                      show: false
                    },
                    data: pieData
                  }
                ],
                color: moduleStats.failureReasons.length > 0 
                  ? ['#3b82f6', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4', '#84cc16']
                  : ['#22c55e', '#ef4444']
              }}
              style={{ height: '100%', width: '100%' }}
            />
          </div>
        </div>
      </Card>
    );
  };

  return (
    <div className="compat-test-overview-page">
      <div className="page-header">
        <div className="page-header-left">
          <svg className="page-header-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <path d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01"/>
          </svg>
          <h1 className="page-title">总览</h1>
        </div>
        <div className="page-header-actions">
          <RangePicker
            value={dateRange}
            onChange={(dates) => dates && setDateRange(dates as [Dayjs, Dayjs])}
          />
        </div>
      </div>

      <Spin spinning={loading}>
        {/* 测试用例统计与分析 */}
        <div className="section-container">
          <div className="section-header">
            <h2 className="section-title">
              <CheckCircleOutlined className="section-icon" />
              测试用例统计与分析
            </h2>
            <div className="header-actions">
              <Select
                placeholder="选择测试版本"
                style={{ width: 200, marginRight: 12 }}
                value={selectedBatchId}
                onChange={handleBatchChange}
                loading={loadingBatches}
              >
                {importBatches.map((batch) => {
                  const batchId = batch.batchId || batch.importBatchId;
                  const label = `批次 ${batchId?.slice(-6) || ''} (${batch.count || 0}条)`;
                  return (
                    <Select.Option key={batchId} value={batchId}>
                      {label}
                    </Select.Option>
                  );
                })}
              </Select>
              <Button
                type="primary"
                icon={<ImportOutlined />}
                onClick={() => setImportModalVisible(true)}
              >
                导入测试结果
              </Button>
            </div>
          </div>
          <Row gutter={[16, 16]}>
            <Col xs={24} md={8}>
              {renderModuleStats(syscallTestStats, '系统调用', 'syscall')}
            </Col>
            <Col xs={24} md={8}>
              {renderModuleStats(procSysTestStats, 'proc/sys节点', 'procSys')}
            </Col>
            <Col xs={24} md={8}>
              {renderModuleStats(ldkTestStats, 'ldk', 'ldk')}
            </Col>
          </Row>
        </div>

        {/* 测试覆盖率趋势图 */}
        <div className="section-container">
          <div className="section-header">
            <h2 className="section-title">
              <LineChartOutlined className="section-icon" />
              测试覆盖率趋势图
            </h2>
            <div style={{ position: 'relative' }}>
              <Button
                type="primary"
                icon={<UploadOutlined />}
                loading={importing}
                id="import-coverage-btn"
                name="import-coverage-btn"
                onClick={() => {
                  const menu = document.getElementById('import-menu') as HTMLElement;
                  if (menu) {
                    menu.style.display = menu.style.display === 'block' ? 'none' : 'block';
                  }
                }}
              >
                {importing ? '导入中...' : '导入覆盖率表格'}
                <DownOutlined style={{ marginLeft: 6 }} />
              </Button>
              <div
                id="import-menu"
                style={{
                  position: 'absolute',
                  top: '100%',
                  right: 0,
                  marginTop: 8,
                  backgroundColor: 'white',
                  borderRadius: 8,
                  boxShadow: '0 4px 12px rgba(0, 0, 0, 0.15)',
                  zIndex: 1000,
                  minWidth: 200,
                  display: 'none',
                  padding: '8px 0',
                }}
              >
                <div
                  style={{
                    padding: '12px 16px',
                    cursor: 'pointer',
                    transition: 'background 0.2s',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = '#f5f5f5'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'white'}
                  onClick={() => {
                    const input = document.createElement('input');
                    input.type = 'file';
                    input.accept = '.xlsx,.xls';
                    input.onchange = (e: any) => {
                      const file = e.target.files?.[0];
                      if (file) handleImportFile(file, 'syscall');
                    };
                    input.click();
                    const menu = document.getElementById('import-menu') as HTMLElement;
                    if (menu) menu.style.display = 'none';
                  }}
                >
                  系统调用覆盖率
                </div>
                <div
                  style={{
                    padding: '12px 16px',
                    cursor: 'pointer',
                    transition: 'background 0.2s',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = '#f5f5f5'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'white'}
                  onClick={() => {
                    const input = document.createElement('input');
                    input.type = 'file';
                    input.accept = '.xlsx,.xls';
                    input.onchange = (e: any) => {
                      const file = e.target.files?.[0];
                      if (file) handleImportFile(file, 'procSys');
                    };
                    input.click();
                    const menu = document.getElementById('import-menu') as HTMLElement;
                    if (menu) menu.style.display = 'none';
                  }}
                >
                  proc/sys节点覆盖率
                </div>
                <div
                  style={{
                    padding: '12px 16px',
                    cursor: 'pointer',
                    transition: 'background 0.2s',
                  }}
                  onMouseEnter={(e) => e.currentTarget.style.background = '#f5f5f5'}
                  onMouseLeave={(e) => e.currentTarget.style.background = 'white'}
                  onClick={() => {
                    const input = document.createElement('input');
                    input.type = 'file';
                    input.accept = '.xlsx,.xls';
                    input.onchange = (e: any) => {
                      const file = e.target.files?.[0];
                      if (file) handleImportFile(file, 'ldk');
                    };
                    input.click();
                    const menu = document.getElementById('import-menu') as HTMLElement;
                    if (menu) menu.style.display = 'none';
                  }}
                >
                  ldk覆盖率
                </div>
              </div>
            </div>
          </div>
          <Card className="chart-card">
            <div className="coverage-chart">
              {syscallHistory.length > 0 || procSysHistory.length > 0 || ldkHistory.length > 0 ? (
                <Row gutter={[16, 16]}>
                  <Col xs={24} md={8}>
                    {syscallHistory.length > 0 ? (
                      <Card size="small" bordered={false} style={{ background: '#fafafa', width: '100%' }}>
                        <SingleCoverageChart 
                          title="系统调用覆盖率" 
                          data={syscallHistory} 
                          color="#1890ff" 
                        />
                      </Card>
                    ) : (
                      <Empty description="暂无系统调用覆盖率数据" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                    )}
                  </Col>
                  <Col xs={24} md={8}>
                    {procSysHistory.length > 0 ? (
                      <Card size="small" bordered={false} style={{ background: '#fafafa', width: '100%' }}>
                        <SingleCoverageChart 
                          title="proc/sys节点覆盖率" 
                          data={procSysHistory} 
                          color="#52c41a" 
                        />
                      </Card>
                    ) : (
                      <Empty description="暂无proc/sys节点覆盖率数据" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                    )}
                  </Col>
                  <Col xs={24} md={8}>
                    {ldkHistory.length > 0 ? (
                      <Card size="small" bordered={false} style={{ background: '#fafafa', width: '100%' }}>
                        <SingleCoverageChart 
                          title="ldk覆盖率" 
                          data={ldkHistory} 
                          color="#faad14" 
                        />
                      </Card>
                    ) : (
                      <Empty description="暂无ldk覆盖率数据" image={Empty.PRESENTED_IMAGE_SIMPLE} />
                    )}
                  </Col>
                </Row>
              ) : (
                <Empty description="暂无数据，请导入覆盖率表格" />
              )}
            </div>
          </Card>
        </div>

        {/* 测试结果数据看板 */}
        <div className="section-container">
          <div className="section-header">
            <h2 className="section-title">
              <BarChartOutlined className="section-icon" />
              测试结果数据看板
            </h2>
          </div>
          <Card className="data-card">
            <Table
              columns={resultColumns}
              dataSource={testResults}
              rowKey="id"
              pagination={{
                pageSize: 5,
                showSizeChanger: false,
              }}
              scroll={{ x: 800 }}
              size="small"
            />
          </Card>
        </div>

        {/* 测试执行历史记录 */}
        <div className="section-container">
          <div className="section-header">
            <h2 className="section-title">
              <ClockCircleOutlined className="section-icon" />
              测试执行历史记录
            </h2>
          </div>
          <Row gutter={[24, 24]}>
            <Col xs={24} lg={12}>
              <Card className="history-card" title="最近执行">
                <div className="history-list">
                  {testResults.slice(0, 5).map(result => (
                    <div key={result.id} className="history-item">
                      <div className="history-item-left">
                        <Tag color={getStatusColor(result.status)}>
                          {getStatusText(result.status)}
                        </Tag>
                        <span className="history-item-id">{result.id}</span>
                      </div>
                      <div className="history-item-right">
                        <span className="history-item-time">{result.createdAt}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            </Col>
            <Col xs={24} lg={12}>
              <Card className="history-card" title="执行统计">
                <div className="execution-stats">
                  <div className="stat-row">
                    <span className="stat-label">今日执行</span>
                    <span className="stat-value">15 次</span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">本周执行</span>
                    <span className="stat-value">87 次</span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">本月执行</span>
                    <span className="stat-value">342 次</span>
                  </div>
                  <div className="stat-row">
                    <span className="stat-label">平均耗时</span>
                    <span className="stat-value">156 秒</span>
                  </div>
                </div>
              </Card>
            </Col>
          </Row>
        </div>

        {/* 测试质量评估报告 */}
        <div className="section-container">
          <div className="section-header">
            <h2 className="section-title">
              <SafetyOutlined className="section-icon" />
              测试质量评估报告
            </h2>
          </div>
          <Row gutter={[24, 24]}>
            <Col xs={24} sm={12} lg={6}>
              <Card className="quality-card">
                <div className="quality-metric">
                  <div className="quality-icon stability">
                    <ThunderboltOutlined />
                  </div>
                  <div className="quality-info">
                    <div className="quality-label">稳定性</div>
                    <div className="quality-value">{qualityMetrics?.stability || 0}%</div>
                    <Progress
                      percent={qualityMetrics?.stability || 0}
                      strokeColor="#667eea"
                      showInfo={false}
                      size="small"
                    />
                  </div>
                </div>
              </Card>
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <Card className="quality-card">
                <div className="quality-metric">
                  <div className="quality-icon maintainability">
                    <SafetyOutlined />
                  </div>
                  <div className="quality-info">
                    <div className="quality-label">可维护性</div>
                    <div className="quality-value">{qualityMetrics?.maintainability || 0}%</div>
                    <Progress
                      percent={qualityMetrics?.maintainability || 0}
                      strokeColor="#22c55e"
                      showInfo={false}
                      size="small"
                    />
                  </div>
                </div>
              </Card>
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <Card className="quality-card">
                <div className="quality-metric">
                  <div className="quality-icon efficiency">
                    <RiseOutlined />
                  </div>
                  <div className="quality-info">
                    <div className="quality-label">效率性</div>
                    <div className="quality-value">{qualityMetrics?.efficiency || 0}%</div>
                    <Progress
                      percent={qualityMetrics?.efficiency || 0}
                      strokeColor="#f59e0b"
                      showInfo={false}
                      size="small"
                    />
                  </div>
                </div>
              </Card>
            </Col>
            <Col xs={24} sm={12} lg={6}>
              <Card className="quality-card">
                <div className="quality-metric">
                  <div className="quality-icon completeness">
                    <CheckCircleOutlined />
                  </div>
                  <div className="quality-info">
                    <div className="quality-label">完整性</div>
                    <div className="quality-value">{qualityMetrics?.completeness || 0}%</div>
                    <Progress
                      percent={qualityMetrics?.completeness || 0}
                      strokeColor="#ef4444"
                      showInfo={false}
                      size="small"
                    />
                  </div>
                </div>
              </Card>
            </Col>
          </Row>
        </div>
      </Spin>

      {/* 导入测试结果弹窗 */}
      <CompatTestReportImport
        visible={importModalVisible}
        onClose={() => setImportModalVisible(false)}
        onSuccess={() => {
          loadData();
          message.success('导入成功，统计数据已更新');
        }}
      />
    </div>
  );
};
