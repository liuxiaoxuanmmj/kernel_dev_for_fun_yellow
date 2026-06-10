import React, { useState, useEffect, useRef } from 'react';
import { Table, Tabs, Card, Row, Col, Statistic, Select, Tag, Space, Input, Button, Modal, Form, message } from 'antd';
import type { ColumnType } from 'antd/es/table';
import type { FilterDropdownProps } from 'antd/es/table/interface';
import { SearchOutlined, DatabaseOutlined, BarChartOutlined, PlusOutlined, CloseOutlined, SaveOutlined } from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import compatTestResultService from '../../services/compat-test-result.service';
import type { CompatTestResult, QueryParams } from '../../services/compat-test-result.service';
import './SyscallDetail.css';

const getResultTagColor = (result: string | undefined) => {
  if (!result) return 'default';
  const colorMap: Record<string, string> = {
    'PASS': 'green',
    'FAIL': 'red',
    'TIMEOUT': 'orange',
    'SKIP': 'default',
    'BLOCK': 'volcano',
    'ERROR': 'magenta',
  };
  return colorMap[result.toUpperCase()] || 'default';
};

const truncateLogContent = (content: string | undefined, maxLen: number = 50) => {
  if (!content) return '-';
  if (content.length <= maxLen) return content;
  return content.substring(0, maxLen) + '...';
};

export const CompatTestIssuePage: React.FC = () => {
  const [activeTabKey, setActiveTabKey] = useState('list');
  const [data, setData] = useState<CompatTestResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 20, total: 0 });
  const [filters, setFilters] = useState<QueryParams>({});
  const [searchText, setSearchText] = useState('');
  const [searchedColumn, setSearchedColumn] = useState('');
  const searchInput = useRef<any>(null);

  const [versions, setVersions] = useState<string[]>([]);
  const [architectures, setArchitectures] = useState<string[]>([]);
  const [selectedVersion, setSelectedVersion] = useState<string>('');
  const [selectedArchitecture, setSelectedArchitecture] = useState<string>('');

  const [statistics, setStatistics] = useState<any>({});

  // 添加数据相关状态
  const [showAddModal, setShowAddModal] = useState(false);
  const [addFormData, setAddFormData] = useState({
    syscallName: '',
    parameter: '',
    parameterOption: '',
    testCaseId: '',
    deviceId: '',
    assigneeId: '',
    actualResult: '',
    expectResult: '',
    logContent: '',
    conclusion: '',
    version: '',
    architecture: '',
    supportLevel: '',
    differenceDesc: '',
  });
  const [testCaseOptions, setTestCaseOptions] = useState<Array<{ id: string; name: string }>>([]);
  const [deviceOptions, setDeviceOptions] = useState<Array<{ id: string; sn: string; deviceName: string }>>([]);

  useEffect(() => {
    fetchVersions();
    fetchArchitectures();
  }, []);

  useEffect(() => {
    fetchData();
    if (activeTabKey === 'statistics') {
      fetchStatistics();
    }
  }, [selectedVersion, selectedArchitecture, pagination.current, pagination.pageSize, filters]);

  useEffect(() => {
    if (activeTabKey === 'statistics') {
      fetchStatistics();
    }
  }, [data]);

  const fetchData = async () => {
    setLoading(true);
    try {
      const params: QueryParams = {
        page: pagination.current,
        pageSize: pagination.pageSize,
        ...filters,
      };
      if (selectedVersion) params.version = selectedVersion;
      if (selectedArchitecture) params.architecture = selectedArchitecture;

      const result = await compatTestResultService.query(params);
      if (result && result.data) {
        setData(result.data);
        setPagination(prev => ({
          ...prev,
          total: result.total || result.data.length,
        }));
      } else if (Array.isArray(result)) {
        setData(result);
        setPagination(prev => ({ ...prev, total: result.length }));
      }
    } catch (error) {
      console.error('Failed to fetch data:', error);
      setData([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchStatistics = async () => {
    try {
      const params: QueryParams = {};
      if (selectedVersion) params.version = selectedVersion;
      if (selectedArchitecture) params.architecture = selectedArchitecture;
      const result = await compatTestResultService.getStatistics(params);
      setStatistics(result || {});
    } catch (error) {
      console.error('Failed to fetch statistics:', error);
      setStatistics({});
    }
  };

  const fetchVersions = async () => {
    try {
      const result = await compatTestResultService.getVersions();
      setVersions(Array.isArray(result) ? result : []);
    } catch (error) {
      console.error('Failed to fetch versions:', error);
    }
  };

  const fetchArchitectures = async () => {
    try {
      const result = await compatTestResultService.getArchitectures();
      setArchitectures(Array.isArray(result) ? result : []);
    } catch (error) {
      console.error('Failed to fetch architectures:', error);
    }
  };

  const fetchTestCaseOptions = async () => {
    try {
      const response = await fetch('/api/dispatcher/test-cases/?page=1&pageSize=100');
      if (response.ok) {
        const result = await response.json();
        const items = result.test_cases || result.data || result.items || result;
        setTestCaseOptions(items.map((item: any) => ({ id: (item.test_case_id || item.id)?.toString(), name: item.test_case_name || item.name || '' })));
      }
    } catch (error) {
      console.error('Failed to fetch test cases:', error);
    }
  };

  const fetchDeviceOptions = async () => {
    try {
      const response = await fetch('/api/devices?page=1&pageSize=100');
      if (response.ok) {
        const result = await response.json();
        const items = result.devices || result.data || result.items || result;
        setDeviceOptions(items.map((item: any) => ({ id: item.id?.toString(), sn: item.sn || '', deviceName: item.deviceName || '' })));
      }
    } catch (error) {
      console.error('Failed to fetch devices:', error);
    }
  };

  const handleAddClick = () => {
    setAddFormData({
      syscallName: '',
      parameter: '',
      parameterOption: '',
      testCaseId: '',
      deviceId: '',
      assigneeId: '',
      actualResult: '',
      expectResult: '',
      logContent: '',
      conclusion: '',
      version: selectedVersion || '',
      architecture: selectedArchitecture || '',
      supportLevel: '',
      differenceDesc: '',
    });
    fetchTestCaseOptions();
    fetchDeviceOptions();
    setShowAddModal(true);
  };

  const handleAddModalOk = async () => {
    if (!addFormData.syscallName) {
      message.warning('请填写系统调用名称');
      return;
    }
    if (!addFormData.parameter) {
      message.warning('请填写关联参数');
      return;
    }
    if (!addFormData.testCaseId) {
      message.warning('请选择测试用例');
      return;
    }
    if (!addFormData.deviceId) {
      message.warning('请选择测试设备');
      return;
    }
    if (!addFormData.version) {
      message.warning('请填写版本');
      return;
    }
    if (!addFormData.architecture) {
      message.warning('请填写架构');
      return;
    }

    try {
      // Step 1: Create SyscallDetail
      const detailResponse = await fetch('/api/syscall-detail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          module: addFormData.syscallName.split('_')[0] || 'unknown',
          syscallName: addFormData.syscallName,
          parameter: addFormData.parameter,
          parameterDesc: '',
          parameterOption: addFormData.parameterOption || undefined,
          moduleOwner: addFormData.assigneeId || undefined,
        }),
      });

      let syscallDetailId: string;
      if (detailResponse.ok) {
        const detailResult = await detailResponse.json();
        syscallDetailId = detailResult.id?.toString();
      } else if (detailResponse.status === 409) {
        // SyscallDetail already exists, find it
        const searchResponse = await fetch(`/api/syscall-detail?syscallName=${encodeURIComponent(addFormData.syscallName)}&parameter=${encodeURIComponent(addFormData.parameter)}`);
        if (searchResponse.ok) {
          const searchData = await searchResponse.json();
          const existing = (Array.isArray(searchData) ? searchData : searchData.data || []).find(
            (item: any) => item.syscallName === addFormData.syscallName && item.parameter === addFormData.parameter && item.parameterOption === (addFormData.parameterOption || item.parameterOption)
          );
          if (existing) {
            syscallDetailId = existing.id?.toString();
          } else {
            message.error('系统调用详情查找失败');
            return;
          }
        } else {
          message.error('系统调用详情查找失败');
          return;
        }
      } else {
        message.error('创建系统调用详情失败');
        return;
      }

      // Step 2: Create SyscallSupport
      const supportResponse = await fetch('/api/syscall-detail/support', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          syscallDetailId,
          version: addFormData.version,
          architecture: addFormData.architecture,
          isSupported: addFormData.supportLevel === 'UNSUPPORTED' ? false : true,
          supportLevel: addFormData.supportLevel || undefined,
          differenceDesc: addFormData.differenceDesc || undefined,
        }),
      });

      let syscallSupportId: string;
      if (supportResponse.ok) {
        const supportResult = await supportResponse.json();
        syscallSupportId = supportResult.id?.toString();
      } else {
        // SyscallSupport may already exist, try to find it
        const searchSupportResponse = await fetch(`/api/syscall-detail?version=${encodeURIComponent(addFormData.version)}&architecture=${encodeURIComponent(addFormData.architecture)}`);
        if (searchSupportResponse.ok) {
          const searchSupportData = await searchSupportResponse.json();
          const allDetails = Array.isArray(searchSupportData) ? searchSupportData : searchSupportData.data || [];
          const matchingDetail = allDetails.find(
            (item: any) => item.syscallName === addFormData.syscallName && item.parameter === addFormData.parameter && item.parameterOption === (addFormData.parameterOption || item.parameterOption)
          );
          if (matchingDetail?.syscallSupport?.length > 0) {
            const matchingSupport = matchingDetail.syscallSupport.find(
              (s: any) => s.version === addFormData.version && s.architecture === addFormData.architecture
            );
            if (matchingSupport) {
              syscallSupportId = matchingSupport.id?.toString();
            }
          }
        }
        if (!syscallSupportId) {
          message.error('创建系统调用支持信息失败');
          return;
        }
      }

      // Step 3: Create CompatTestResult
      const createData: any = {
        syscallSupportId,
        testCaseId: addFormData.testCaseId,
        deviceId: addFormData.deviceId,
      };
      if (addFormData.assigneeId) createData.assigneeId = addFormData.assigneeId;
      if (addFormData.actualResult) createData.actualResult = addFormData.actualResult;
      if (addFormData.expectResult) createData.expectResult = addFormData.expectResult;
      if (addFormData.logContent) createData.logContent = addFormData.logContent;
      if (addFormData.conclusion) createData.conclusion = addFormData.conclusion;

      const resultResponse = await compatTestResultService.create(createData);
      if (resultResponse) {
        message.success('添加成功');
        fetchData();
        setShowAddModal(false);
      } else {
        message.error('添加失败');
      }
    } catch (error) {
      console.error('Add failed:', error);
      message.error('添加失败');
    }
  };

  const handleAddModalCancel = () => {
    setShowAddModal(false);
  };

  const handleSearch = (selectedKeys: string[], confirm: () => void, dataIndex: string) => {
    setFilters(prev => ({ ...prev, [dataIndex]: selectedKeys[0] || '' }));
    setSearchText(selectedKeys[0]);
    setSearchedColumn(dataIndex);
    confirm();
  };

  const handleReset = (clearFilters: () => void, dataIndex: string) => {
    clearFilters();
    setFilters(prev => {
      const newFilters = { ...prev };
      delete newFilters[dataIndex as keyof QueryParams];
      return newFilters;
    });
    setSearchText('');
    setSearchedColumn('');
  };

  const getColumnSearchProps = (dataIndex: string, placeholder?: string): Partial<ColumnType<CompatTestResult>> => ({
    filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: FilterDropdownProps) => (
      <div style={{ padding: 8 }} onKeyDown={(e) => e.stopPropagation()}>
        <Input
          ref={searchInput}
          placeholder={`搜索 ${placeholder || dataIndex}`}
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

  const handleTableChange = (paginationParams: any) => {
    setPagination({
      current: paginationParams.current,
      pageSize: paginationParams.pageSize,
      total: paginationParams.total,
    });
  };

  const handleClearFilters = () => {
    setFilters({});
    setSearchText('');
    setSearchedColumn('');
    setPagination(prev => ({ ...prev, current: 1 }));
  };

  const columns: ColumnType<CompatTestResult>[] = [
    {
      title: 'syscall',
      dataIndex: 'syscallName',
      key: 'syscallName',
      width: 120,
      ellipsis: true,
      align: 'center',
      ...getColumnSearchProps('syscallName', 'syscall'),
    },
    {
      title: '关联参数',
      dataIndex: 'parameter',
      key: 'parameter',
      width: 100,
      ellipsis: true,
      align: 'center',
      ...getColumnSearchProps('parameter', '关联参数'),
    },
    {
      title: '参数选项',
      dataIndex: 'parameterOption',
      key: 'parameterOption',
      width: 100,
      ellipsis: true,
      align: 'center',
      ...getColumnSearchProps('parameterOption', '参数选项'),
    },
    {
      title: '用例名',
      dataIndex: 'testCaseName',
      key: 'testCaseName',
      width: 150,
      ellipsis: true,
      align: 'center',
      ...getColumnSearchProps('testCaseName', '用例名'),
    },
    {
      title: '测试设备',
      dataIndex: 'deviceSn',
      key: 'deviceSn',
      width: 120,
      align: 'center',
      ...getColumnSearchProps('deviceSn', '测试设备'),
      render: (text: string) => {
        if (!text) return '-';
        return `[${text}]`;
      },
    },
    {
      title: 'linux结果',
      dataIndex: 'actualResult',
      key: 'actualResult',
      width: 100,
      align: 'center',
      render: (text: string) => {
        if (!text) return '-';
        return <Tag color={getResultTagColor(text)}>{text}</Tag>;
      },
    },
    {
      title: '日志',
      dataIndex: 'logContent',
      key: 'logContent',
      width: 120,
      ellipsis: true,
      align: 'left',
      render: (text: string) => {
        if (!text) return '-';
        const truncated = truncateLogContent(text);
        if (text.length <= 50) return truncated;
        return (
          <a
            onClick={() => {
              const modal = document.createElement('div');
              modal.style.cssText = 'position:fixed;top:0;left:0;right:0;bottom:0;z-index:1000;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,0.45)';
              const contentBox = document.createElement('div');
              contentBox.style.cssText = 'background:#fff;padding:24px;border-radius:8px;max-width:600px;max-height:400px;overflow:auto;white-space:pre-wrap;word-break:break-all;font-size:14px;line-height:1.6';
              contentBox.textContent = text;
              const closeBtn = document.createElement('button');
              closeBtn.textContent = '关闭';
              closeBtn.style.cssText = 'margin-top:16px;padding:6px 16px;border:1px solid #d9d9d9;border-radius:4px;cursor:pointer;background:#fff';
              closeBtn.onclick = () => modal.remove();
              const wrapper = document.createElement('div');
              wrapper.appendChild(contentBox);
              wrapper.appendChild(closeBtn);
              modal.appendChild(wrapper);
              modal.onclick = (e) => { if (e.target === modal) modal.remove(); };
              document.body.appendChild(modal);
            }}
            style={{ color: '#1890ff', cursor: 'pointer' }}
          >
            {truncated}
          </a>
        );
      },
    },
    {
      title: 'hongmeng结果',
      dataIndex: 'expectResult',
      key: 'expectResult',
      width: 110,
      align: 'center',
      render: (text: string) => {
        if (!text) return '-';
        return <Tag color={getResultTagColor(text)}>{text}</Tag>;
      },
    },
    {
      title: '日志',
      key: 'hongmengLog',
      width: 80,
      align: 'center',
      render: () => '-',
    },
    {
      title: '责任人',
      dataIndex: 'assigneeName',
      key: 'assigneeName',
      width: 100,
      ellipsis: true,
      align: 'center',
      ...getColumnSearchProps('assigneeName', '责任人'),
      render: (text: string, record: CompatTestResult) => {
        return text || record.assigneeId || '-';
      },
    },
    {
      title: '分析结论',
      dataIndex: 'conclusion',
      key: 'conclusion',
      width: 120,
      ellipsis: true,
      align: 'center',
      ...getColumnSearchProps('conclusion', '分析结论'),
      render: (text: string) => text || '-',
    },
    {
      title: '备注',
      dataIndex: 'differenceDesc',
      key: 'differenceDesc',
      width: 120,
      ellipsis: true,
      align: 'left',
      ...getColumnSearchProps('differenceDesc', '备注'),
      render: (text: string) => text || '-',
    },
  ];

  const renderDetailList = () => (
    <>
      <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        <Select
          value={selectedVersion || undefined}
          onChange={(value) => setSelectedVersion(value || '')}
          placeholder="选择版本"
          style={{ width: 200 }}
          showSearch
          allowClear
        >
          {versions.map(v => (
            <Select.Option key={v} value={v}>{v}</Select.Option>
          ))}
        </Select>
        <Select
          value={selectedArchitecture || undefined}
          onChange={(value) => setSelectedArchitecture(value || '')}
          placeholder="选择架构"
          style={{ width: 200 }}
          showSearch
          allowClear
        >
          {architectures.map(a => (
            <Select.Option key={a} value={a}>{a}</Select.Option>
          ))}
        </Select>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={handleAddClick}
        >
          添加数据
        </Button>
        <Button
          icon={<SearchOutlined />}
          onClick={handleClearFilters}
          disabled={!Object.keys(filters).length}
        >
          清除过滤
        </Button>
        {(selectedVersion || selectedArchitecture) && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            padding: '6px 12px',
            backgroundColor: '#fff7e6',
            border: '1px solid #ffd591',
            borderRadius: 4,
          }}>
            {selectedVersion && (
              <span style={{ color: '#d46b08', fontWeight: 'bold' }}>
                版本: {selectedVersion}
              </span>
            )}
            {selectedVersion && selectedArchitecture && <span style={{ color: '#ccc' }}>|</span>}
            {selectedArchitecture && (
              <span style={{ color: '#d46b08', fontWeight: 'bold' }}>
                架构: {selectedArchitecture}
              </span>
            )}
          </div>
        )}
      </div>

      <Table
        columns={columns}
        dataSource={data}
        rowKey="id"
        scroll={{ x: 1400 }}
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
        bordered
        loading={loading}
      />
    </>
  );

  const totalCount = statistics.totalCount || data.length || 0;
  const passCount = statistics.passCount || 0;
  const failCount = statistics.failCount || 0;
  const passRate = totalCount > 0 ? ((passCount / totalCount) * 100).toFixed(1) : '0';

  const moduleChartData = statistics.moduleStatistics
    ? statistics.moduleStatistics.map((item: any) => ({ name: item.module || item.name, value: item.count || item.value }))
    : [];

  const versionChartData = statistics.versionStatistics
    ? statistics.versionStatistics.map((item: any) => ({ name: item.version || item.name, value: item.count || item.value }))
    : [];

  const deviceChartData = statistics.deviceStatistics
    ? statistics.deviceStatistics.map((item: any) => ({ name: item.deviceSn || item.deviceName || item.name, value: item.count || item.value }))
    : [];

  const resultChartData = statistics.resultStatistics
    ? statistics.resultStatistics.map((item: any) => ({ name: item.result || item.name, value: item.count || item.value }))
    : [];

  const moduleColors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1'];
  const getModuleColor = (index: number) => moduleColors[index % moduleColors.length];

  const renderStatistics = () => (
    <>
      <Row gutter={[8, 8]} style={{ marginTop: 16 }}>
        <Col xs={8} sm={8} md={6}>
          <Card size="small" styles={{ body: { padding: '8px' } }}>
            <Statistic
              title="总数"
              value={totalCount}
              prefix={<DatabaseOutlined />}
            />
          </Card>
        </Col>
        <Col xs={8} sm={8} md={6}>
          <Card size="small" styles={{ body: { padding: '8px' } }}>
            <Statistic
              title="PASS数"
              value={passCount}
              prefix={<Tag color="green" style={{ fontSize: 10, padding: '2px 6px' }}>PASS</Tag>}
            />
          </Card>
        </Col>
        <Col xs={8} sm={8} md={6}>
          <Card size="small" styles={{ body: { padding: '8px' } }}>
            <Statistic
              title="FAIL数"
              value={failCount}
              prefix={<Tag color="red" style={{ fontSize: 10, padding: '2px 6px' }}>FAIL</Tag>}
              styles={{ content: { color: failCount > 0 ? '#ff4d4f' : '#52c41a' } }}
            />
          </Card>
        </Col>
        <Col xs={8} sm={8} md={6}>
          <Card size="small" styles={{ body: { padding: '8px' } }}>
            <Statistic
              title="通过率"
              value={passRate}
              suffix="%"
              prefix={<BarChartOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24}>
          <Card title="按模块分布">
            {moduleChartData.length > 0 ? (
              <ReactECharts
                option={{
                  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
                  grid: { left: '3%', right: '4%', bottom: '25%', top: '10%', containLabel: true },
                  xAxis: {
                    type: 'category',
                    data: moduleChartData.map(item => item.name),
                    axisLabel: { rotate: 45, fontSize: 11, interval: 0 },
                  },
                  yAxis: { type: 'value' },
                  series: [
                    {
                      name: '数量',
                      type: 'bar',
                      data: moduleChartData.map((item, index) => ({
                        value: item.value,
                        itemStyle: { color: getModuleColor(index) },
                      })),
                    },
                  ],
                }}
                style={{ height: 350 }}
              />
            ) : (
              <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>
                暂无数据
              </div>
            )}
          </Card>
        </Col>
        <Col xs={24}>
          <Card title="按版本分布">
            {versionChartData.length > 0 ? (
              <ReactECharts
                option={{
                  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
                  grid: { left: '3%', right: '4%', bottom: '15%', top: '10%', containLabel: true },
                  xAxis: {
                    type: 'category',
                    data: versionChartData.map(item => item.name),
                    axisLabel: { rotate: 45, fontSize: 11, interval: 0 },
                  },
                  yAxis: { type: 'value' },
                  series: [
                    {
                      name: '数量',
                      type: 'bar',
                      data: versionChartData.map((item, index) => ({
                        value: item.value,
                        itemStyle: { color: getModuleColor(index) },
                      })),
                    },
                  ],
                }}
                style={{ height: 350 }}
              />
            ) : (
              <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>
                暂无数据
              </div>
            )}
          </Card>
        </Col>
        <Col xs={24}>
          <Card title="按设备分布">
            {deviceChartData.length > 0 ? (
              <ReactECharts
                option={{
                  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
                  grid: { left: '3%', right: '4%', bottom: '15%', top: '10%', containLabel: true },
                  xAxis: {
                    type: 'category',
                    data: deviceChartData.map(item => item.name),
                    axisLabel: { rotate: 45, fontSize: 11, interval: 0 },
                  },
                  yAxis: { type: 'value' },
                  series: [
                    {
                      name: '数量',
                      type: 'bar',
                      data: deviceChartData.map((item, index) => ({
                        value: item.value,
                        itemStyle: { color: getModuleColor(index) },
                      })),
                    },
                  ],
                }}
                style={{ height: 350 }}
              />
            ) : (
              <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>
                暂无数据
              </div>
            )}
          </Card>
        </Col>
        <Col xs={24}>
          <Card title="按结果分布">
            {resultChartData.length > 0 ? (
              <ReactECharts
                option={{
                  tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
                  grid: { left: '3%', right: '4%', bottom: '15%', top: '10%', containLabel: true },
                  xAxis: {
                    type: 'category',
                    data: resultChartData.map(item => item.name),
                  },
                  yAxis: { type: 'value' },
                  series: [
                    {
                      name: '数量',
                      type: 'bar',
                      itemStyle: {
                        color: (params: any) => {
                          const name = resultChartData[params.dataIndex]?.name;
                          const colorMap: Record<string, string> = {
                            'PASS': '#52c41a',
                            'FAIL': '#ff4d4f',
                            'TIMEOUT': '#faad14',
                            'SKIP': '#d9d9d9',
                            'BLOCK': '#fa541c',
                            'ERROR': '#eb2f96',
                          };
                          return colorMap[name?.toUpperCase()] || '#3b82f6';
                        },
                      },
                      data: resultChartData.map(item => item.value),
                    },
                  ],
                }}
                style={{ height: 300 }}
              />
            ) : (
              <div style={{ height: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>
                暂无数据
              </div>
            )}
          </Card>
        </Col>
      </Row>
    </>
  );

  const tabsItems = [
    {
      key: 'list',
      label: '问题列表',
      children: renderDetailList(),
    },
    {
      key: 'statistics',
      label: '汇总统计',
      children: renderStatistics(),
    },
  ];

  return (
    <div className="syscall-detail-page">
      <Tabs activeKey={activeTabKey} onChange={setActiveTabKey} items={tabsItems} />

      <Modal
        title="添加数据"
        open={showAddModal}
        onOk={handleAddModalOk}
        onCancel={handleAddModalCancel}
        width={600}
        footer={[
          <Button key="back" onClick={handleAddModalCancel} icon={<CloseOutlined />}>取消</Button>,
          <Button key="submit" type="primary" onClick={handleAddModalOk} icon={<SaveOutlined />}>保存</Button>,
        ]}
      >
        <div style={{ padding: 8 }}>
          <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
            <label style={{ width: 100, fontWeight: 500 }}>系统调用 <span style={{ color: '#ff4d4f' }}>*</span></label>
            <Input
              value={addFormData.syscallName}
              onChange={(e) => setAddFormData(prev => ({ ...prev, syscallName: e.target.value }))}
              placeholder="请输入系统调用名称，如 mmap"
              style={{ flex: 1 }}
            />
          </div>
          <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
            <label style={{ width: 100, fontWeight: 500 }}>关联参数 <span style={{ color: '#ff4d4f' }}>*</span></label>
            <Input
              value={addFormData.parameter}
              onChange={(e) => setAddFormData(prev => ({ ...prev, parameter: e.target.value }))}
              placeholder="请输入关联参数，如 flag"
              style={{ flex: 1 }}
            />
          </div>
          <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
            <label style={{ width: 100, fontWeight: 500 }}>参数选项</label>
            <Input
              value={addFormData.parameterOption}
              onChange={(e) => setAddFormData(prev => ({ ...prev, parameterOption: e.target.value }))}
              placeholder="请输入参数选项，如 MAP_POPULATE"
              style={{ flex: 1 }}
            />
          </div>
          <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
            <label style={{ width: 100, fontWeight: 500 }}>版本 <span style={{ color: '#ff4d4f' }}>*</span></label>
            <Select
              value={addFormData.version || undefined}
              onChange={(value) => setAddFormData(prev => ({ ...prev, version: value || '' }))}
              placeholder="选择版本"
              style={{ flex: 1 }}
              showSearch
              allowClear
            >
              {versions.map(v => (
                <Select.Option key={v} value={v}>{v}</Select.Option>
              ))}
            </Select>
          </div>
          <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
            <label style={{ width: 100, fontWeight: 500 }}>架构 <span style={{ color: '#ff4d4f' }}>*</span></label>
            <Select
              value={addFormData.architecture || undefined}
              onChange={(value) => setAddFormData(prev => ({ ...prev, architecture: value || '' }))}
              placeholder="选择架构"
              style={{ flex: 1 }}
              showSearch
              allowClear
            >
              {architectures.map(a => (
                <Select.Option key={a} value={a}>{a}</Select.Option>
              ))}
            </Select>
          </div>
          <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
            <label style={{ width: 100, fontWeight: 500 }}>支持程度</label>
            <Select
              value={addFormData.supportLevel || undefined}
              onChange={(value) => setAddFormData(prev => ({ ...prev, supportLevel: value || '' }))}
              placeholder="选择支持程度（可选）"
              style={{ flex: 1 }}
              allowClear
            >
              <Select.Option value="CONSISTENT">与linux一致</Select.Option>
              <Select.Option value="DIFFERENT">与linux有差异</Select.Option>
              <Select.Option value="UNSUPPORTED">不支持</Select.Option>
            </Select>
          </div>
          <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
            <label style={{ width: 100, fontWeight: 500 }}>测试用例 <span style={{ color: '#ff4d4f' }}>*</span></label>
            <Select
              value={addFormData.testCaseId || undefined}
              onChange={(value) => setAddFormData(prev => ({ ...prev, testCaseId: value || '' }))}
              placeholder="选择测试用例"
              style={{ flex: 1 }}
              showSearch
              allowClear
              filterOption={(input, option) => (option?.children as unknown as string)?.toLowerCase().includes(input.toLowerCase())}
            >
              {testCaseOptions.map(tc => (
                <Select.Option key={tc.id} value={tc.id}>{tc.name}</Select.Option>
              ))}
            </Select>
          </div>
          <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
            <label style={{ width: 100, fontWeight: 500 }}>测试设备 <span style={{ color: '#ff4d4f' }}>*</span></label>
            <Select
              value={addFormData.deviceId || undefined}
              onChange={(value) => setAddFormData(prev => ({ ...prev, deviceId: value || '' }))}
              placeholder="选择测试设备"
              style={{ flex: 1 }}
              showSearch
              allowClear
              filterOption={(input, option) => (option?.children as unknown as string)?.toLowerCase().includes(input.toLowerCase())}
            >
              {deviceOptions.map(dev => (
                <Select.Option key={dev.id} value={dev.id}>[{dev.sn}] {dev.deviceName}</Select.Option>
              ))}
            </Select>
          </div>
          <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
            <label style={{ width: 100, fontWeight: 500 }}>责任人</label>
            <Input
              value={addFormData.assigneeId}
              onChange={(e) => setAddFormData(prev => ({ ...prev, assigneeId: e.target.value }))}
              placeholder="请输入责任人邮箱（可选）"
              style={{ flex: 1 }}
            />
          </div>
          <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
            <label style={{ width: 100, fontWeight: 500 }}>linux结果</label>
            <Select
              value={addFormData.actualResult || undefined}
              onChange={(value) => setAddFormData(prev => ({ ...prev, actualResult: value || '' }))}
              placeholder="选择linux测试结果（可选）"
              style={{ flex: 1 }}
              allowClear
            >
              <Select.Option value="PASS">PASS</Select.Option>
              <Select.Option value="FAIL">FAIL</Select.Option>
              <Select.Option value="TIMEOUT">TIMEOUT</Select.Option>
              <Select.Option value="UNEXECUTED">UNEXECUTED</Select.Option>
              <Select.Option value="PANIC">PANIC</Select.Option>
              <Select.Option value="FSCK">FSCK</Select.Option>
              <Select.Option value="CONSISTENCY">CONSISTENCY</Select.Option>
            </Select>
          </div>
          <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
            <label style={{ width: 100, fontWeight: 500 }}>hongmeng结果</label>
            <Select
              value={addFormData.expectResult || undefined}
              onChange={(value) => setAddFormData(prev => ({ ...prev, expectResult: value || '' }))}
              placeholder="选择hongmeng测试结果（可选）"
              style={{ flex: 1 }}
              allowClear
            >
              <Select.Option value="PASS">PASS</Select.Option>
              <Select.Option value="FAIL">FAIL</Select.Option>
              <Select.Option value="TIMEOUT">TIMEOUT</Select.Option>
              <Select.Option value="UNEXECUTED">UNEXECUTED</Select.Option>
              <Select.Option value="PANIC">PANIC</Select.Option>
              <Select.Option value="FSCK">FSCK</Select.Option>
              <Select.Option value="CONSISTENCY">CONSISTENCY</Select.Option>
            </Select>
          </div>
          <div style={{ marginBottom: 12, display: 'flex' }}>
            <label style={{ width: 100, fontWeight: 500, alignSelf: 'flex-start', paddingTop: 4 }}>日志内容</label>
            <Input.TextArea
              value={addFormData.logContent}
              onChange={(e) => setAddFormData(prev => ({ ...prev, logContent: e.target.value }))}
              placeholder="请输入日志内容（可选）"
              rows={3}
              style={{ flex: 1 }}
            />
          </div>
          <div style={{ marginBottom: 12, display: 'flex' }}>
            <label style={{ width: 100, fontWeight: 500, alignSelf: 'flex-start', paddingTop: 4 }}>分析结论</label>
            <Input.TextArea
              value={addFormData.conclusion}
              onChange={(e) => setAddFormData(prev => ({ ...prev, conclusion: e.target.value }))}
              placeholder="请输入分析结论（可选）"
              rows={2}
              style={{ flex: 1 }}
            />
          </div>
          <div style={{ display: 'flex' }}>
            <label style={{ width: 100, fontWeight: 500, alignSelf: 'flex-start', paddingTop: 4 }}>备注</label>
            <Input.TextArea
              value={addFormData.differenceDesc}
              onChange={(e) => setAddFormData(prev => ({ ...prev, differenceDesc: e.target.value }))}
              placeholder="请输入备注信息（可选）"
              rows={2}
              style={{ flex: 1 }}
            />
          </div>
        </div>
      </Modal>
    </div>
  );
};