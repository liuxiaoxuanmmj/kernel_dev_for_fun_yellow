import { useState, useRef, useEffect } from 'react';
import { Button, message, Tag, Space, Upload, Select, DatePicker, Flex } from 'antd';
import { SyncOutlined, FileExcelOutlined, ExportOutlined, UnorderedListOutlined } from '@ant-design/icons';
import { ProTable } from '@ant-design/pro-components';
import type { ProColumns, ActionType } from '@ant-design/pro-components';
import type { RangePickerProps } from 'antd/es/date-picker';
import dayjs, { Dayjs } from 'dayjs';
import dtsService from '../services/dts.service';

const { RangePicker } = DatePicker;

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
  const actionRef = useRef<ActionType>(null);

  // 从环境变量获取配置
  const enableDts = import.meta.env.VITE_ENABLE_DTS === '1';
  const versions: Version[] = JSON.parse(import.meta.env.VITE_DTS_PROJECT_ID_MAP || '[]');

  // 设置默认值
  const today = dayjs();
  const [selectedVersion, setSelectedVersion] = useState<Version | undefined>(
    versions.length > 0 ? versions[0] : undefined
  );
  const [dateRange, setDateRange] = useState<[Dayjs, Dayjs] | null>([today, today]);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);

  // 筛选状态
  const [issueNumberFilter, setIssueNumberFilter] = useState<string[]>([]);
  const [domainFilter, setDomainFilter] = useState<string[]>([]);
  const [tagsFilter, setTagsFilter] = useState<string[]>([]);
  const [severityFilter, setSeverityFilter] = useState<string[]>([]);
  const [versionFilter, setVersionFilter] = useState<string[]>([]);
  const [assigneeFilter, setAssigneeFilter] = useState<string[]>([]);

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

  // 筛选选项数据
  const issueNumberOptions = Array.from(new Set(mockIssues.map(issue => issue.issueNumber))).map(num => ({
    value: num,
    label: num,
  }));

  const domainOptions = Array.from(new Set(mockIssues.map(issue => issue.domain))).map(domain => ({
    value: domain,
    label: domain,
  }));

  const tagsOptions = Array.from(new Set(mockIssues.flatMap(issue => issue.tags))).map(tag => ({
    value: tag,
    label: tag,
  }));

  const severityOptions = Array.from(new Set(mockIssues.map(issue => issue.severity))).map(severity => ({
    value: severity,
    label: severity,
  }));

  const versionOptions = Array.from(new Set(mockIssues.map(issue => issue.version))).map(version => ({
    value: version,
    label: version,
  }));

  const assigneeOptions = Array.from(new Set(mockIssues.map(issue => issue.assignee))).map(assignee => ({
    value: assignee,
    label: assignee,
  }));

  const columns: ProColumns<Issue>[] = [
    {
      title: '问题单号',
      dataIndex: 'issueNumber',
      key: 'issueNumber',
      width: '8%',
      filteredValue: issueNumberFilter.length > 0 ? issueNumberFilter : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Select
            placeholder="请选择问题单号"
            mode="multiple"
            allowClear
            showSearch
            filterOption={(input, option) =>
              (option?.label as string)?.toLowerCase().includes(input.toLowerCase())
            }
            maxTagCount="responsive"
            value={selectedKeys}
            onChange={(values) => setSelectedKeys(values)}
            style={{ width: 250, marginBottom: 8 }}
            options={issueNumberOptions}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button
              onClick={() => {
                setIssueNumberFilter([]);
                clearFilters();
                confirm();
                actionRef.current?.reload();
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
            <Button
              type="primary"
              onClick={() => {
                setIssueNumberFilter(selectedKeys as string[]);
                confirm();
                actionRef.current?.reload();
              }}
              size="small"
              style={{ width: 90 }}
            >
              确定
            </Button>
          </div>
        </div>
      ),
    },
    {
      title: '问题描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
      width: '16%',
    },
    {
      title: '领域',
      dataIndex: 'domain',
      key: 'domain',
      width: '6%',
      filteredValue: domainFilter.length > 0 ? domainFilter : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Select
            placeholder="请选择领域"
            mode="multiple"
            allowClear
            showSearch
            filterOption={(input, option) =>
              (option?.label as string)?.toLowerCase().includes(input.toLowerCase())
            }
            maxTagCount="responsive"
            value={selectedKeys}
            onChange={(values) => setSelectedKeys(values)}
            style={{ width: 250, marginBottom: 8 }}
            options={domainOptions}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button
              onClick={() => {
                setDomainFilter([]);
                clearFilters();
                confirm();
                actionRef.current?.reload();
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
            <Button
              type="primary"
              onClick={() => {
                setDomainFilter(selectedKeys as string[]);
                confirm();
                actionRef.current?.reload();
              }}
              size="small"
              style={{ width: 90 }}
            >
              确定
            </Button>
          </div>
        </div>
      ),
    },
    {
      title: '严重程度',
      dataIndex: 'severity',
      key: 'severity',
      width: '8%',
      filteredValue: severityFilter.length > 0 ? severityFilter : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Select
            placeholder="请选择严重程度"
            mode="multiple"
            allowClear
            showSearch
            filterOption={(input, option) =>
              (option?.label as string)?.toLowerCase().includes(input.toLowerCase())
            }
            maxTagCount="responsive"
            value={selectedKeys}
            onChange={(values) => setSelectedKeys(values)}
            style={{ width: 250, marginBottom: 8 }}
            options={severityOptions}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button
              onClick={() => {
                setSeverityFilter([]);
                clearFilters();
                confirm();
                actionRef.current?.reload();
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
            <Button
              type="primary"
              onClick={() => {
                setSeverityFilter(selectedKeys as string[]);
                confirm();
                actionRef.current?.reload();
              }}
              size="small"
              style={{ width: 90 }}
            >
              确定
            </Button>
          </div>
        </div>
      ),
      render: (_: unknown, record: Issue) => {
        const colorMap: Record<string, string> = {
          '严重': '#D8383A',
          '一般': '#F3D266',
          '提示': '#2F7FC1',
        };
        const severityValue = record.severity as string;
        return <Tag style={{ whiteSpace: 'normal', wordBreak: 'break-word' }} color={colorMap[severityValue] || 'black'}>{severityValue}</Tag>;
      },
    },
    {
      title: '标签属性',
      dataIndex: 'tags',
      key: 'tags',
      width: '8%',
      filteredValue: tagsFilter.length > 0 ? tagsFilter : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Select
            placeholder="请选择标签属性"
            mode="multiple"
            allowClear
            showSearch
            filterOption={(input, option) =>
              (option?.label as string)?.toLowerCase().includes(input.toLowerCase())
            }
            maxTagCount="responsive"
            value={selectedKeys}
            onChange={(values) => setSelectedKeys(values)}
            style={{ width: 250, marginBottom: 8 }}
            options={tagsOptions}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button
              onClick={() => {
                setTagsFilter([]);
                clearFilters();
                confirm();
                actionRef.current?.reload();
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
            <Button
              type="primary"
              onClick={() => {
                setTagsFilter(selectedKeys as string[]);
                confirm();
                actionRef.current?.reload();
              }}
              size="small"
              style={{ width: 90 }}
            >
              确定
            </Button>
          </div>
        </div>
      ),
      render: (tags: string[]) => (
        <Space size={4} wrap>
          {tags.map((tag, index) => (
            <Tag style={{ whiteSpace: 'normal', wordBreak: 'break-word' }} key={index} color="blue">{tag}</Tag>
          ))}
        </Space>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: '11%',
      render: (status: string) => (
        <Tag color="green" style={{ whiteSpace: 'normal', wordBreak: 'break-word' }}>
          {status}
        </Tag>
      ),
    },
    {
      title: '版本',
      dataIndex: 'version',
      key: 'version',
      width: '10%',
      filteredValue: versionFilter.length > 0 ? versionFilter : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Select
            placeholder="请选择版本"
            mode="multiple"
            allowClear
            showSearch
            filterOption={(input, option) =>
              (option?.label as string)?.toLowerCase().includes(input.toLowerCase())
            }
            maxTagCount="responsive"
            value={selectedKeys}
            onChange={(values) => setSelectedKeys(values)}
            style={{ width: 250, marginBottom: 8 }}
            options={versionOptions}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button
              onClick={() => {
                setVersionFilter([]);
                clearFilters();
                confirm();
                actionRef.current?.reload();
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
            <Button
              type="primary"
              onClick={() => {
                setVersionFilter(selectedKeys as string[]);
                confirm();
                actionRef.current?.reload();
              }}
              size="small"
              style={{ width: 90 }}
            >
              确定
            </Button>
          </div>
        </div>
      ),
    },
    {
      title: '责任人',
      dataIndex: 'assignee',
      key: 'assignee',
      width: '7%',
      filteredValue: assigneeFilter.length > 0 ? assigneeFilter : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Select
            placeholder="请选择责任人"
            mode="multiple"
            allowClear
            showSearch
            filterOption={(input, option) =>
              (option?.label as string)?.toLowerCase().includes(input.toLowerCase())
            }
            maxTagCount="responsive"
            value={selectedKeys}
            onChange={(values) => setSelectedKeys(values)}
            style={{ width: 250, marginBottom: 8 }}
            options={assigneeOptions}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button
              onClick={() => {
                setAssigneeFilter([]);
                clearFilters();
                confirm();
                actionRef.current?.reload();
              }}
              size="small"
              style={{ width: 90 }}
            >
              重置
            </Button>
            <Button
              type="primary"
              onClick={() => {
                setAssigneeFilter(selectedKeys as string[]);
                confirm();
                actionRef.current?.reload();
              }}
              size="small"
              style={{ width: 90 }}
            >
              确定
            </Button>
          </div>
        </div>
      ),
    },
    {
      title: 'PL',
      dataIndex: 'pl',
      key: 'pl',
      width: '6%',
    },
    {
      title: 'XM',
      dataIndex: 'xm',
      key: 'xm',
      width: '6%',
    },
    {
      title: '计划解决时间',
      dataIndex: 'plannedResolutionTime',
      key: 'plannedResolutionTime',
      sorter: true,
      width: '10%',
    },
    {
      title: '关键问题标记',
      dataIndex: 'isCriticalIssue',
      key: 'isCriticalIssue',
      width: '8%',
      render: (isCritical: boolean) => (
        isCritical ? <Tag color="#FA7F6F" style={{ whiteSpace: 'normal', wordBreak: 'break-word' }}>
          关键问题
        </Tag> : <Tag style={{ whiteSpace: 'normal', wordBreak: 'break-word' }} color="#82B0D2">一般问题</Tag>
      ),
    },
    {
      title: '自提单影响和原因',
      dataIndex: 'impactScope',
      key: 'impactScope',
      ellipsis: true,
      width: '13%',
    },
  ];

  // useEffect: 根据 ENABLE_DTS 配置决定数据源
  useEffect(() => {
    if (enableDts && selectedVersion && dateRange) {
      // 如果启用DTS，则通过DTS API获取数据
      const fetchData = async () => {
        try {
          const [startTime, endTime] = dateRange;
          const response = await dtsService.queryIssues({
            productId: parseInt(selectedVersion.id, 10),
            startTime: startTime.valueOf(),
            endTime: endTime.valueOf(),
          });
          message.success(`成功从DTS获取 ${response.total} 条数据`);
          actionRef.current?.reload();
        } catch (error: unknown) {
          console.error('获取DTS数据失败:', error);
          const errorMessage = error instanceof Error ? error.message : '获取DTS数据失败';
          message.error(errorMessage);
        }
      };
      fetchData();
    }
  }, [enableDts, selectedVersion, dateRange]);

  // 时间范围变化处理
  const handleDateRangeChange: RangePickerProps['onChange'] = (dates) => {
    if (dates && dates[0] && dates[1]) {
      // 验证时间范围不超过3天
      const diffDays = dates[1].diff(dates[0], 'day');
      if (diffDays > 3) {
        message.warning('时间范围不能超过3天,请重新选择');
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

  // 同步更新
  const handleSync = async () => {
    if (!selectedVersion || !dateRange) {
      message.warning('请选择项目群和时间范围');
      return;
    }

    try {
      const [startTime, endTime] = dateRange;
      const response = await dtsService.queryIssues({
        productId: parseInt(selectedVersion.id, 10),
        startTime: startTime.valueOf(),
        endTime: endTime.valueOf(),
      });
      message.success(`成功获取 ${response.total} 条数据`);
      actionRef.current?.reload();
    } catch (error: unknown) {
      console.error('获取DTS数据失败:', error);
      const errorMessage = error instanceof Error ? error.message : '获取数据失败,请稍后重试';
      message.error(errorMessage);
    }
  };

  // 导出
  const handleExport = () => {
    message.loading('正在导出...');
    setTimeout(() => {
      message.success('导出成功！');
    }, 1000);
  };

  return (
    <div style={{ padding: '16px 24px' }}>
      <ProTable<Issue>
        columns={columns}
        actionRef={actionRef}
        rowKey="id"
        size="small"
        headerTitle={
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <UnorderedListOutlined style={{ fontSize: 32, color: '#2563eb' }} />
            <span style={{ fontSize: 28, fontWeight: 700, letterSpacing: -0.5 }}>问题单</span>
          </div>
        }
        request={async (params) => {
          const { current, pageSize } = params;

          // 应用筛选逻辑
          let filteredData = [...mockIssues];

          // 问题单号筛选
          if (issueNumberFilter.length > 0) {
            filteredData = filteredData.filter(issue =>
              issueNumberFilter.includes(issue.issueNumber)
            );
          }

          // 领域筛选
          if (domainFilter.length > 0) {
            filteredData = filteredData.filter(issue =>
              domainFilter.includes(issue.domain)
            );
          }

          // 标签属性筛选（支持多选）
          if (tagsFilter.length > 0) {
            filteredData = filteredData.filter(issue =>
              issue.tags.some(tag => tagsFilter.includes(tag))
            );
          }

          // 严重程度筛选
          if (severityFilter.length > 0) {
            filteredData = filteredData.filter(issue =>
              severityFilter.includes(issue.severity)
            );
          }

          // 版本筛选
          if (versionFilter.length > 0) {
            filteredData = filteredData.filter(issue =>
              versionFilter.includes(issue.version)
            );
          }

          // 责任人筛选
          if (assigneeFilter.length > 0) {
            filteredData = filteredData.filter(issue =>
              assigneeFilter.includes(issue.assignee)
            );
          }

          // 根据 ENABLE_DTS 配置决定数据源
          if (enableDts && selectedVersion && dateRange) {
            // 启用DTS，从DTS API获取数据
            try {
              const [startTime, endTime] = dateRange;
              const response = await dtsService.queryIssues({
                productId: parseInt(selectedVersion.id, 10),
                startTime: startTime.valueOf(),
                endTime: endTime.valueOf(),
              });

              return {
                data: response.data || [],
                total: response.total || 0,
                success: true,
              };
            } catch (error: unknown) {
              console.error('获取DTS数据失败:', error);
              const errorMessage = error instanceof Error ? error.message : '获取数据失败,使用Mock数据';
              message.error(errorMessage);
              // 失败时使用筛选后的mock数据
              return {
                data: filteredData,
                total: filteredData.length,
                success: true,
              };
            }
          }

          // 未启用DTS或未选择版本和时间范围，使用筛选后的mock数据
          return {
            data: filteredData,
            total: filteredData.length,
            success: true,
          };
        }}
        rowSelection={{
          selectedRowKeys,
          onChange: (newSelectedRowKeys) => setSelectedRowKeys(newSelectedRowKeys),
        }}
        tableAlertRender={false}
        toolBarRender={() => [
          <Flex key="toolbar" gap="small" wrap="wrap" align="center">
            <Select
              placeholder="请选择项目群..."
              style={{ minWidth: 150 }}
              value={selectedVersion?.id}
              onChange={(value) => {
                const version = versions.find(v => v.id === value);
                setSelectedVersion(version);
              }}
              options={versions.map(version => ({ label: version.name, value: version.id }))}
            />
            <RangePicker
              placeholder={['起始时间', '截至时间']}
              value={dateRange}
              onChange={handleDateRangeChange}
              disabledDate={disabledDate}
              style={{ minWidth: 220 }}
              format="YYYY-MM-DD"
            />
            <Button
              icon={<SyncOutlined />}
              onClick={handleSync}
              disabled={!selectedVersion || !dateRange}
              style={{ borderRadius: 6 }}
            >
              同步更新
            </Button>
            <Upload
              accept=".xlsx,.xls"
              showUploadList={false}
              beforeUpload={(file) => {
                message.loading('正在导入...');
                setTimeout(() => {
                  message.success('导入成功！');
                }, 1500);
                return false;
              }}
            >
              <Button icon={<FileExcelOutlined />} style={{ borderRadius: 6 }}>导入</Button>
            </Upload>
            <Button
              icon={<ExportOutlined />}
              onClick={handleExport}
              style={{ borderRadius: 6 }}
            >
              导出
            </Button>
          </Flex>,
        ]}
        pagination={{
          showSizeChanger: true,
          showTotal: (total) => `共 ${total} 条`,
          pageSizeOptions: ['10', '20', '50', '100'],
        }}
        search={false}
        options={false}
      />
    </div>
  );
};

export default IssueTracker;
