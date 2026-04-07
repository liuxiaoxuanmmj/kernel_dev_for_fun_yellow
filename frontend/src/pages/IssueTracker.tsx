import React, { useState, useEffect } from 'react';
import { Table, Select, Button, Upload, message, Modal, Form, Input, Tag, Space, Dropdown, DatePicker } from 'antd';
import { UploadOutlined, SyncOutlined, FileExcelOutlined, PlusOutlined, ExportOutlined } from '@ant-design/icons';
import type { MenuProps } from 'antd';
import type { RangePickerProps } from 'antd/es/date-picker';
import dayjs, { Dayjs } from 'dayjs';
import { useNavigate } from 'react-router-dom';
import dtsService from '../services/dts.service';
import './IssueTracker.css';

interface Issue {
  id: string;
  issueNumber: string;
  description: string;
  domain: string;
  severity: string;
  tags: string[];
  status: string;
  version: string;
  assignee: string;
  pl: string;
  xm: string;
  plannedResolutionTime: string;
  isCriticalIssue: boolean;
  impactScope: string;
  rootCause: string;
}

interface Version {
  id: string;
  name: string;
}

const IssueTracker: React.FC = () => {
  const navigate = useNavigate();
  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedVersion, setSelectedVersion] = useState<string>(undefined);
  const [importModalVisible, setImportModalVisible] = useState(false);
  const [importFile, setImportFile] = useState<File | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs] | null>(null);
  const [totalIssues, setTotalIssues] = useState<number>(0);
  const pageSize = 10;

  const versions: Version[] = [
    { id: '1', name: '版本demo1.0' },
    { id: '2', name: '版本demo2.0' },
    { id: '3', name: '版本demo3.0' },
  ];

  const mockIssues: Issue[] = [
    {
      id: '1',
      issueNumber: 'TS0001',
      description: '测试问题1：系统在高并发场景下出现内存泄漏',
      domain: '性能',
      severity: '严重',
      tags: ['内存', '泄漏'],
      status: '开发人员实施修改',
      version: '版本demo1.0',
      assignee: '张三',
      pl: '李四',
      xm: '王五',
      plannedResolutionTime: '2026-03-20',
      isCriticalIssue: true,
      impactScope: '影响所有用户',
      rootCause: '缓存管理模块存在内存泄漏',
    },
    {
      id: '2',
      issueNumber: 'TS0002',
      description: '测试问题2：数据库连接池耗尽导致服务不可用',
      domain: '稳定性',
      severity: '一般',
      tags: ['数据库', '连接池'],
      status: '开发人员实施修改',
      version: '版本demo1.0',
      assignee: '赵六',
      pl: '钱七',
      xm: '孙八',
      plannedResolutionTime: '2026-03-21',
      isCriticalIssue: false,
      impactScope: '影响核心服务',
      rootCause: '连接池配置不合理',
    },
    {
      id: '3',
      issueNumber: 'TS0003',
      description: '测试问题3：第三方库版本冲突导致编译失败',
      domain: '三方',
      severity: '提示',
      tags: ['编译', '版本冲突'],
      status: '开发人员实施修改',
      version: '版本demo2.0',
      assignee: '周九',
      pl: '吴十',
      xm: '郑十一',
      plannedResolutionTime: '2026-03-22',
      isCriticalIssue: false,
      impactScope: '影响构建流程',
      rootCause: '依赖版本不兼容',
    },
    {
      id: '4',
      issueNumber: 'TS0004',
      description: '测试问题4：网络连接超时导致请求失败',
      domain: '网络',
      severity: '一般',
      tags: ['网络', '超时'],
      status: '开发人员实施修改',
      version: '版本demo1.0',
      assignee: '陈十二',
      pl: '韩十三',
      xm: '杨十四',
      plannedResolutionTime: '2026-03-23',
      isCriticalIssue: false,
      impactScope: '影响部分用户',
      rootCause: '网络配置不合理',
    },
    {
      id: '5',
      issueNumber: 'TS0005',
      description: '测试问题5：升级过程中数据丢失',
      domain: '升级',
      severity: '严重',
      tags: ['升级', '数据丢失'],
      status: '开发人员实施修改',
      version: '版本demo2.0',
      assignee: '朱十五',
      pl: '秦十六',
      xm: '尤十七',
      plannedResolutionTime: '2026-03-24',
      isCriticalIssue: true,
      impactScope: '影响所有数据',
      rootCause: '升级脚本存在bug',
    },
    {
      id: '6',
      issueNumber: 'TS0006',
      description: '测试问题6：自提单功能无法正常使用',
      domain: '自提单',
      severity: '一般',
      tags: ['自提单', '功能'],
      status: '开发人员实施修改',
      version: '版本demo1.0',
      assignee: '许十八',
      pl: '何十九',
      xm: '吕二十',
      plannedResolutionTime: '2026-03-25',
      isCriticalIssue: false,
      impactScope: '影响自提单用户',
      rootCause: '权限配置错误',
    },
    {
      id: '7',
      issueNumber: 'TS0007',
      description: '测试问题7：DFX测试覆盖率不足',
      domain: 'DFX',
      severity: '提示',
      tags: ['DFX', '覆盖率'],
      status: '开发人员实施修改',
      version: '版本demo3.0',
      assignee: '施二十一',
      pl: '张二十二',
      xm: '孔二十三',
      plannedResolutionTime: '2026-03-26',
      isCriticalIssue: false,
      impactScope: '影响测试质量',
      rootCause: '测试用例不完整',
    },
    {
      id: '8',
      issueNumber: 'TS0008',
      description: '测试问题8：安全漏洞导致数据泄露',
      domain: '安全',
      severity: '严重',
      tags: ['安全', '漏洞'],
      status: '开发人员实施修改',
      version: '版本demo2.0',
      assignee: '曹二十四',
      pl: '严二十五',
      xm: '华二十六',
      plannedResolutionTime: '2026-03-27',
      isCriticalIssue: true,
      impactScope: '影响所有用户数据',
      rootCause: '加密算法存在缺陷',
    },
    {
      id: '9',
      issueNumber: 'TS0009',
      description: '测试问题9：一致性校验失败',
      domain: '一致性',
      severity: '一般',
      tags: ['一致性', '校验'],
      status: '开发人员实施修改',
      version: '版本demo1.0',
      assignee: '金二十七',
      pl: '魏二十八',
      xm: '陶二十九',
      plannedResolutionTime: '2026-03-28',
      isCriticalIssue: false,
      impactScope: '影响数据一致性',
      rootCause: '校验逻辑错误',
    },
    {
      id: '10',
      issueNumber: 'TS0010',
      description: '测试问题10：PC端界面显示异常',
      domain: 'PC',
      severity: '提示',
      tags: ['PC', '界面'],
      status: '开发人员实施修改',
      version: '版本demo3.0',
      assignee: '戚三十',
      pl: '邹三十一',
      xm: '喻三十二',
      plannedResolutionTime: '2026-03-29',
      isCriticalIssue: false,
      impactScope: '影响PC用户',
      rootCause: 'CSS样式冲突',
    },
    {
      id: '11',
      issueNumber: 'TS0011',
      description: '测试问题11：同步功能导致数据冲突',
      domain: 'sync',
      severity: '一般',
      tags: ['同步', '冲突'],
      status: '开发人员实施修改',
      version: '版本demo2.0',
      assignee: '柏三十三',
      pl: '窦三十四',
      xm: '章三十五',
      plannedResolutionTime: '2026-03-30',
      isCriticalIssue: false,
      impactScope: '影响同步用户',
      rootCause: '同步机制不完善',
    },
    {
      id: '12',
      issueNumber: 'TS0012',
      description: '测试问题12：花粉用户反馈问题',
      domain: 'PC-花粉',
      severity: '提示',
      tags: ['花粉', '反馈'],
      status: '开发人员实施修改',
      version: '版本demo1.0',
      assignee: '云三十六',
      pl: '苏三十七',
      xm: '潘三十八',
      plannedResolutionTime: '2026-03-31',
      isCriticalIssue: false,
      impactScope: '影响花粉用户',
      rootCause: '用户反馈处理不及时',
    },
    {
      id: '13',
      issueNumber: 'TS0013',
      description: '测试问题13：应用快照功能异常',
      domain: '应用快照',
      severity: '一般',
      tags: ['快照', '功能'],
      status: '开发人员实施修改',
      version: '版本demo3.0',
      assignee: '葛三十九',
      pl: '范四十',
      xm: '彭四十一',
      plannedResolutionTime: '2026-04-01',
      isCriticalIssue: false,
      impactScope: '影响快照功能',
      rootCause: '快照存储机制有问题',
    },
    {
      id: '14',
      issueNumber: 'TS0014',
      description: '测试问题14：红蓝对抗测试失败',
      domain: '红蓝对抗',
      severity: '严重',
      tags: ['红蓝', '对抗'],
      status: '开发人员实施修改',
      version: '版本demo2.0',
      assignee: '郎四十二',
      pl: '鲁四十三',
      xm: '韦四十四',
      plannedResolutionTime: '2026-04-02',
      isCriticalIssue: true,
      impactScope: '影响安全测试',
      rootCause: '对抗测试用例不足',
    },
    {
      id: '15',
      issueNumber: 'TS0015',
      description: '测试问题15：功耗异常导致设备发热',
      domain: '功耗',
      severity: '一般',
      tags: ['功耗', '发热'],
      status: '开发人员实施修改',
      version: '版本demo1.0',
      assignee: '昌四十五',
      pl: '马四十六',
      xm: '苗四十七',
      plannedResolutionTime: '2026-04-03',
      isCriticalIssue: false,
      impactScope: '影响设备性能',
      rootCause: '功耗管理策略不当',
    },
    {
      id: '16',
      issueNumber: 'TS0016',
      description: '测试问题16：东湖模块功能异常',
      domain: '东湖',
      severity: '提示',
      tags: ['东湖', '功能'],
      status: '开发人员实施修改',
      version: '版本demo3.0',
      assignee: '凤四十八',
      pl: '花四十九',
      xm: '方五十',
      plannedResolutionTime: '2026-04-04',
      isCriticalIssue: false,
      impactScope: '影响东湖功能',
      rootCause: '模块接口变更',
    },
    {
      id: '17',
      issueNumber: 'TS0017',
      description: '测试问题17：功能需求未实现',
      domain: '功能',
      severity: '一般',
      tags: ['功能', '需求'],
      status: '开发人员实施修改',
      version: '版本demo2.0',
      assignee: '俞五十一',
      pl: '任五十二',
      xm: '姚五十三',
      plannedResolutionTime: '2026-04-05',
      isCriticalIssue: false,
      impactScope: '影响功能完整性',
      rootCause: '需求理解偏差',
    },
    {
      id: '18',
      issueNumber: 'TS0018',
      description: '测试问题18：性能优化未达到预期',
      domain: '性能',
      severity: '提示',
      tags: ['性能', '优化'],
      status: '开发人员实施修改',
      version: '版本demo1.0',
      assignee: '邵五十四',
      pl: '湛五十五',
      xm: '汪五十六',
      plannedResolutionTime: '2026-04-06',
      isCriticalIssue: false,
      impactScope: '影响用户体验',
      rootCause: '优化策略不合理',
    },
    {
      id: '19',
      issueNumber: 'TS0019',
      description: '测试问题19：稳定性测试失败',
      domain: '稳定性',
      severity: '一般',
      tags: ['稳定性', '测试'],
      status: '开发人员实施修改',
      version: '版本demo3.0',
      assignee: '祁五十七',
      pl: '毛五十八',
      xm: '禹五十九',
      plannedResolutionTime: '2026-04-07',
      isCriticalIssue: false,
      impactScope: '影响系统稳定性',
      rootCause: '稳定性测试用例不完整',
    },
    {
      id: '20',
      issueNumber: 'TS0020',
      description: '测试问题20：三方库兼容性问题',
      domain: '三方',
      severity: '提示',
      tags: ['三方', '兼容性'],
      status: '开发人员实施修改',
      version: '版本demo2.0',
      assignee: '米六十',
      pl: '贝六十一',
      xm: '明六十二',
      plannedResolutionTime: '2026-04-08',
      isCriticalIssue: false,
      impactScope: '影响三方库使用',
      rootCause: '版本兼容性检查不足',
    },
  ];

  const columns = [
    {
      title: '问题单号',
      dataIndex: 'issueNumber',
      key: 'issueNumber',
      width: 120,
      sorter: true,
    },
    {
      title: '问题描述',
      dataIndex: 'description',
      key: 'description',
      width: 200,
      sorter: true,
      className: 'cell-wrap',
    },
    {
      title: '领域',
      dataIndex: 'domain',
      key: 'domain',
      width: 80,
      sorter: true,
    },
    {
      title: '严重程度',
      dataIndex: 'severity',
      key: 'severity',
      width: 100,
      sorter: true,
      render: (text: string) => {
        const colorMap: Record<string, string> = {
          '严重': '#D8383A',
          '一般': '#F3D266',
          '提示': '#2F7FC1',
        };
        // return <span style={{ color: colorMap[text as keyof typeof colorMap] || 'black' }}>{text}</span>;
        return <Tag color={ colorMap[text as keyof typeof colorMap] || 'black' }>{text}</Tag>;
      },
    },
    {
      title: '标签属性',
      dataIndex: 'tags',
      key: 'tags',
      width: 120,
      render: (tags: string[]) => (
        <div>
          {tags.map((tag, index) => (
            <Tag key={index} color="blue">{tag}</Tag>
          ))}
        </div>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 120,
      sorter: true,
      render: (status: string) => (
        <div>
          <Tag key={`status_${status}`} color="green">{status}</Tag>
        </div>
      ),
    },
    {
      title: '版本',
      dataIndex: 'version',
      key: 'version',
      width: 130,
      sorter: true,
    },
    {
      title: '责任人',
      dataIndex: 'assignee',
      key: 'assignee',
      width: 100,
      sorter: true,
    },
    {
      title: 'PL',
      dataIndex: 'pl',
      key: 'pl',
      width: 80,
      sorter: true,
    },
    {
      title: 'XM',
      dataIndex: 'xm',
      key: 'xm',
      width: 80,
      sorter: true,
    },
    {
      title: '计划解决时间',
      dataIndex: 'plannedResolutionTime',
      key: 'plannedResolutionTime',
      width: 130,
      sorter: true,
    },
    {
      title: '关键问题标记',
      dataIndex: 'isCriticalIssue',
      key: 'isCriticalIssue',
      width: 100,
      render: (isCritical: boolean) => (
        isCritical ? <Tag color="#FA7F6F">关键问题</Tag> : <Tag color="#82B0D2">一般问题</Tag>
      ),
    },
    {
      title: '自提单影响和原因',
      dataIndex: 'impactScope',
      key: 'impactScope',
      width: 160,
      sorter: true,
      className: 'cell-wrap',
    },
  ];

  useEffect(() => {
    // 如果选择了版本和时间范围,则从DTS API获取数据
    if (selectedVersion && dateRange) {
      fetchDTSData();
    } else {
      // 否则使用mock数据
      setLoading(true);
      setTimeout(() => {
        setIssues(mockIssues);
        setTotalIssues(mockIssues.length);
        setLoading(false);
      }, 1000);
    }
  }, [selectedVersion, dateRange]);

  // 从DTS API获取数据
  const fetchDTSData = async () => {
    if (!selectedVersion || !dateRange) {
      message.warning('请选择项目群和时间范围');
      return;
    }

    setLoading(true);
    try {
      const [startTime, endTime] = dateRange;
      const response = await dtsService.queryIssues({
        projectName: selectedVersion,
        startTime: startTime.valueOf(),
        endTime: endTime.valueOf(),
      });

      setIssues(response.data || []);
      setTotalIssues(response.total || 0);
      message.success(`成功获取 ${response.total} 条数据`);
    } catch (error: any) {
      console.error('获取DTS数据失败:', error);
      message.error(error?.response?.data?.message || '获取数据失败,请稍后重试');
      // 失败时使用mock数据
      setIssues(mockIssues);
      setTotalIssues(mockIssues.length);
    } finally {
      setLoading(false);
    }
  };

  // 时间范围变化处理
  const handleDateRangeChange: RangePickerProps['onChange'] = (dates) => {
    if (dates && dates[0] && dates[1]) {
      // 验证时间范围不超过3天
      const diffDays = dates[1].diff(dates[0], 'day');
      if (diffDays > 3) {
        message.warning('时间范围不能超过3天,请重新选择');
        // 清空时间范围,不触发更新
        setDateRange(null);
        return;
      }
      setDateRange([dates[0], dates[1]]);
    } else {
      setDateRange(null);
    }
  };

  // 禁用未来日期
  const disabledDate: RangePickerProps['disabledDate'] = (current) => {
    return current && current > dayjs().endOf('day');
  };

  const handleImport = (file: File) => {
    setImportFile(file);
  };

  const handleImportSubmit = () => {
    if (!importFile) {
      message.warning('请选择要导入的文件');
      return;
    }
    
    message.loading('正在导入...');
    
    setTimeout(() => {
      message.success('导入成功！');
      setImportModalVisible(false);
      setImportFile(null);
    }, 1500);
  };

  const handleSync = () => {
    message.loading('正在同步...');
    
    setTimeout(() => {
      message.success('同步成功！');
    }, 1000);
  };

  const handleExport = () => {
    message.loading('正在导出...');
    
    setTimeout(() => {
      message.success('导出成功！');
    }, 1000);
  };

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const rowSelection = {
    type: 'checkbox' as const,
    selectedRowKeys: selectedRowKeys,
    onChange: (selectedRowKeys: React.Key[]) => {
      console.log('Selected rows:', selectedRowKeys);
      setSelectedRowKeys(selectedRowKeys);
    }
  };

  return (
    <div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
      <h1 style={{ margin: 0 }}>问题单</h1>
        
        <div style={{ display: 'flex', gap: '16px', alignItems: 'center' }}>
          <Select
            placeholder="请选择项目群..."
            style={{ width: 200 }}
            value={selectedVersion}
            onChange={setSelectedVersion}
            options={versions.map(version => ({ label: version.name, value: version.name }))}
          />
          
          <DatePicker.RangePicker
            placeholder={['起始时间', '截至时间']}
            value={dateRange}
            onChange={handleDateRangeChange}
            disabledDate={disabledDate}
            style={{ width: 280 }}
            format="YYYY-MM-DD"
          />
          
          <Button 
            icon={<SyncOutlined />}
            onClick={fetchDTSData}
            loading={loading}
            disabled={!selectedVersion || !dateRange}
          >
            同步更新
          </Button>
        </div>
        
        <div style={{ display: 'flex', gap: '8px' }}>
          <Upload
            accept=".xlsx,.xls"
            showUploadList={false}
            beforeUpload={(file) => {
              handleImport(file);
              return false;
            }}
          >
            <Button icon={<FileExcelOutlined />}>导入</Button>
          </Upload>
          <Button 
            icon={<ExportOutlined />}
            onClick={handleExport}
          >
            导出
          </Button>
        </div>
      </div>

      <Table
        className="issue-tracker-table"
        columns={columns}
        dataSource={issues}
        rowSelection={rowSelection}
        pagination={{
          current: currentPage,
          pageSize: pageSize,
          total: issues.length,
          onChange: handlePageChange,
        }}
        loading={loading}
        scroll={{ y: 400 }}
        rowKey="id"
      />

      <Modal
        title="手动导入问题单"
        open={importModalVisible}
        onOk={handleImportSubmit}
        onCancel={() => {
          setImportModalVisible(false);
          setImportFile(null);
        }}
        width={600}
      >
        <Form layout="vertical">
          <Form.Item label="问题单号">
            <Input placeholder="请输入问题单号，例如：TS0001" />
          </Form.Item>
          
          <Form.Item>
            <Button type="primary" onClick={() => {}}>
              浏览文件
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default IssueTracker;
