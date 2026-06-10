import { useState, useEffect, useCallback, useMemo, useRef, lazy, Suspense } from 'react';
import { Tabs, Card, Row, Col, Statistic, Modal, Spin } from 'antd';
import { DatabaseOutlined, TagOutlined, ClockCircleOutlined, WarningOutlined } from '@ant-design/icons';
import { Button, Tag } from 'antd';
import { ProTable } from '@ant-design/pro-components';
import type { ActionType } from '@ant-design/pro-components';
import { UploadOutlined, DownloadOutlined, SearchOutlined } from '@ant-design/icons';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import { TextFilterDropdown } from '../components/TextFilterDropdown';
import { MultiSelectFilterDropdown } from '../components/MultiSelectFilterDropdown';
import './Devices.css';

// 性能优化：懒加载ECharts（减少2.9MB初始加载）
const ReactECharts = lazy(() => import('echarts-for-react'));

// ECharts包装组件，带Suspense
const EChartsWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Suspense fallback={<Spin size="small" style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: 170 }} />}>
    {children}
  </Suspense>
);

interface Device {
  id: string;
  sn: string;
  executor: string;
  status: 'NORMAL' | 'FASTBOOT' | 'RECOVERY' | 'OFFLINE';
  assetCode: string;
  deviceName: string;
  deviceModel: string;
  cpu: string;
  ram: string;
  rom: string;
  storageDevice: string | null;
  ohosVersion: string | null;
  internalVersion: string | null;
  batteryLevel: number;
  remark: string | null;
  createdAt: string;
  updatedAt: string;
}

interface DeviceListResponse {
  data: Device[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

const DEVICE_STATUS_OPTIONS = [
  { value: 'NORMAL', label: 'NORMAL' },
  { value: 'FASTBOOT', label: 'FASTBOOT' },
  { value: 'RECOVERY', label: 'RECOVERY' },
  { value: 'OFFLINE', label: 'OFFLINE' },
];

function DevicesPage() {
  const { user } = useAuth();
  const actionRef = useRef<ActionType>(null);
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [totalPages, setTotalPages] = useState(0);
  
  // 需要高亮的设备SN
  const [highlightSn, setHighlightSn] = useState<string | null>(null);
  
  // 标签页状态
  const [activeTabKey, setActiveTabKey] = useState('detail-list');
  
  // 统计数据
  const [statistics, setStatistics] = useState({
    totalDevices: 0,
    totalModels: 0,
    weekNotUpdated: 0,
    monthNotUpdated: 0,
    statusStats: [],
    modelStats: [],
    cpuStats: [],
    ramStats: [],
    romStats: [],
    storageDeviceStats: [],
    ohosVersionStats: [],
    internalVersionStats: [],
    remarkStats: [],
  });

  // 饼图弹窗状态
  const [pieChartModal, setPieChartModal] = useState({
    visible: false,
    title: '',
    data: [] as { name: string; value: number }[],
    total: 0,
  });

  // 筛选条件 - 从localStorage恢复初始值，同时检查URL参数
  const [filters, setFilters] = useState(() => {
    const savedFilters = localStorage.getItem('deviceFilters');
    const urlParams = new URLSearchParams(window.location.search);
    const urlSn = urlParams.get('sn');
    
    const defaultFilters = savedFilters ? JSON.parse(savedFilters) : {
      sn: '',
      executor: '',
      status: '',
      assetCode: '',
      deviceName: '',
      deviceModel: '',
      cpu: '',
      ram: '',
      rom: '',
      storageDevice: '',
      ohosVersion: '',
      internalVersion: '',
      remark: '',
    };
    
    // 如果URL中有sn参数，优先使用URL参数（不在这里调用setHighlightSn）
    if (urlSn) {
      return { ...defaultFilters, sn: urlSn };
    }
    
    return defaultFilters;
  });

  // 导出加载状态
  const [exporting, setExporting] = useState(false);

  // 导入状态
  const [importing, setImporting] = useState(false);

  // 备注编辑状态
  const [editingRemark, setEditingRemark] = useState<string | null>(null);
  const [remarkValue, setRemarkValue] = useState('');

  // 处理URL参数中的高亮SN
  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const urlSn = urlParams.get('sn');
    if (urlSn) {
      setHighlightSn(urlSn);
    }
  }, []);

  // 列状态管理 - 使用 ProTable 内置的 columnsState
  const [columnsStateMap, setColumnsStateMap] = useState<Record<string, { show: boolean; fixed?: 'left' | 'right' }>>({
    index: { show: true },
    sn: { show: true },
    executor: { show: true },
    status: { show: true },
    assetCode: { show: true },
    deviceName: { show: true },
    deviceModel: { show: true },
    cpu: { show: true },
    ram: { show: true },
    rom: { show: true },
    storageDevice: { show: true },
    ohosVersion: { show: true },
    internalVersion: { show: true },
    batteryLevel: { show: true },
    updatedAt: { show: true },
    remark: { show: true },
    action: { show: true },
  });

  const columnsState = useMemo(() => ({
    value: columnsStateMap,
    onChange: (map: Record<string, { show: boolean; fixed?: 'left' | 'right' }>) => {
      // 使用queueMicrotask避免在渲染期间更新状态
      queueMicrotask(() => setColumnsStateMap(map));
    },
  }), [columnsStateMap]);

  // 获取统计数据（全量）
  const fetchStatistics = async () => {
    try {
      const response = await api.get('/devices/statistics');
      const result = response.data;
      setStatistics(result);
    } catch (error) {
      console.error('获取设备统计数据失败:', error);
    }
  };

  // 加载统计数据（延迟加载，不阻塞表格）
  useEffect(() => {
    // 延迟加载统计数据，优先显示表格
    const timer = setTimeout(() => {
      fetchStatistics();
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  // 清除所有筛选
  const clearFilters = useCallback(() => {
    const emptyFilters: Record<string, string> = {};
    setFilters(emptyFilters);
    localStorage.removeItem('deviceFilters');
    setPage(1);
    actionRef.current?.reload();
  }, []);

  // 处理标签页切换
  const handleTabChange = useCallback((key: string) => {
    // 如果从详细列表切换到统计概览，清除筛选
    if (activeTabKey === 'detail-list' && key === 'statistics') {
      clearFilters();
    }
    setActiveTabKey(key);
  }, [activeTabKey, clearFilters]);

  // 处理列筛选变更
  const handleColumnFilter = useCallback((key: string, value: string) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    localStorage.setItem('deviceFilters', JSON.stringify(newFilters));
    setPage(1);
    actionRef.current?.reload();
  }, [filters]);

  // 处理多选列筛选变更
  const handleMultiColumnFilter = useCallback((key: string, values: string[]) => {
    const value = values.length > 0 ? values.join(',') : '';
    handleColumnFilter(key, value);
  }, [handleColumnFilter]);

  // SN筛选
  const snFilter = useCallback((props: any) => (
    <TextFilterDropdown
      {...props}
      placeholder="搜索SN"
      width={270}
      onChange={(value) => {
        handleColumnFilter('sn', value);
      }}
    />
  ), [handleColumnFilter]);

  // 执行机筛选
  const executorFilter = useCallback((props: any) => (
    <TextFilterDropdown
      {...props}
      placeholder="搜索执行机"
      width={270}
      onChange={(value) => {
        handleColumnFilter('executor', value);
      }}
    />
  ), [handleColumnFilter]);

  // 设备状态筛选
  const statusFilter = useCallback((props: any) => (
    <MultiSelectFilterDropdown
      {...props}
      placeholder="搜索状态"
      options={DEVICE_STATUS_OPTIONS}
      width={270}
      onChange={(values) => {
        handleMultiColumnFilter('status', values);
      }}
    />
  ), [handleMultiColumnFilter]);

  // 资产编码筛选
  const assetCodeFilter = useCallback((props: any) => (
    <TextFilterDropdown
      {...props}
      placeholder="搜索资产编码"
      width={270}
      onChange={(value) => {
        handleColumnFilter('assetCode', value);
      }}
    />
  ), [handleColumnFilter]);

  // 设备名筛选
  const deviceNameFilter = useCallback((props: any) => (
    <TextFilterDropdown
      {...props}
      placeholder="搜索设备名"
      width={270}
      onChange={(value) => {
        handleColumnFilter('deviceName', value);
      }}
    />
  ), [handleColumnFilter]);

  // 设备型号筛选
  const deviceModelFilter = useCallback((props: any) => (
    <TextFilterDropdown
      {...props}
      placeholder="搜索设备型号"
      width={270}
      onChange={(value) => {
        handleColumnFilter('deviceModel', value);
      }}
    />
  ), [handleColumnFilter]);

  // CPU筛选
  const cpuFilter = useCallback((props: any) => (
    <TextFilterDropdown
      {...props}
      placeholder="搜索CPU"
      width={270}
      onChange={(value) => {
        handleColumnFilter('cpu', value);
      }}
    />
  ), [handleColumnFilter]);

  // RAM筛选
  const ramFilter = useCallback((props: any) => (
    <TextFilterDropdown
      {...props}
      placeholder="搜索RAM"
      width={270}
      onChange={(value) => {
        handleColumnFilter('ram', value);
      }}
    />
  ), [handleColumnFilter]);

  // ROM筛选
  const romFilter = useCallback((props: any) => (
    <TextFilterDropdown
      {...props}
      placeholder="搜索ROM"
      width={270}
      onChange={(value) => {
        handleColumnFilter('rom', value);
      }}
    />
  ), [handleColumnFilter]);

  // 存储器件筛选
  const storageDeviceFilter = useCallback((props: any) => (
    <TextFilterDropdown
      {...props}
      placeholder="搜索存储器件"
      width={270}
      onChange={(value) => {
        handleColumnFilter('storageDevice', value);
      }}
    />
  ), [handleColumnFilter]);

  // 内部版本号筛选
  const internalVersionFilter = useCallback((props: any) => (
    <TextFilterDropdown
      {...props}
      placeholder="搜索内部版本号"
      width={270}
      onChange={(value) => {
        handleColumnFilter('internalVersion', value);
      }}
    />
  ), [handleColumnFilter]);

  // OHOS版本号筛选
  const ohosVersionFilter = useCallback((props: any) => (
    <TextFilterDropdown
      {...props}
      placeholder="搜索OHOS版本号"
      width={270}
      onChange={(value) => {
        handleColumnFilter('ohosVersion', value);
      }}
    />
  ), [handleColumnFilter]);

  // 备注筛选
  const remarkFilter = useCallback((props: any) => (
    <TextFilterDropdown
      {...props}
      placeholder="搜索备注"
      width={270}
      onChange={(value) => {
        handleColumnFilter('remark', value);
      }}
    />
  ), [handleColumnFilter]);

  // 导出Excel
  const handleExport = async () => {
    setExporting(true);
    try {
      const queryParams = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) queryParams.append(key, value as string);
      });

      const response = await api.get(`/devices/export/excel?${queryParams.toString()}`, {
        responseType: 'blob',
      });

      const blob = response.data;
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `devices-${Date.now()}.xlsx`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('导出失败:', error);
    } finally {
      setExporting(false);
    }
  };

  // 导入Excel
  const handleImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setImporting(true);
    try {
      const formData = new FormData();
      formData.append('file', file);

      const response = await api.post('/devices/import/excel', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      const result = response.data;
      alert(`导入成功: ${result.success} 条\n失败: ${result.errors.length} 条`);
      actionRef.current?.reload();
      fetchStatistics();
    } catch (error) {
      console.error('导入失败:', error);
      alert('导入失败');
    } finally {
      setImporting(false);
      e.target.value = '';
    }
  };

  // 开始编辑备注
  const startEditRemark = (device: Device) => {
    setEditingRemark(device.id);
    setRemarkValue(device.remark || '');
  };

  // 打卡功能
  const handleCheckIn = (device: Device) => {
    alert(`设备 ${device.sn} 已打卡!`);
  };

  // 保存备注
  const saveRemark = async (deviceId: string) => {
    try {
      await api.patch(`/devices/${deviceId}`, { remark: remarkValue });
      setEditingRemark(null);
      actionRef.current?.reload();
      fetchStatistics();
    } catch (error) {
      console.error('保存备注失败:', error);
      alert('保存备注失败');
    }
  };

  // 取消编辑备注
  const cancelEditRemark = () => {
    setEditingRemark(null);
    setRemarkValue('');
  };

  // 电量颜色
  const getBatteryColor = (level: number) => {
    if (level > 80) return '#52c41a';
    if (level > 50) return '#faad14';
    if (level > 20) return '#fa8c16';
    return '#ff4d4f';
  };

  // 渲染详细列表
  const renderDetailList = () => (
    <>
      <input
        type="file"
        accept=".xlsx,.xls"
        onChange={handleImport}
        style={{ display: 'none' }}
        id="import-file"
      />

      <ProTable
          toolBarRender={() => [
            <Button
              key="import"
              icon={<UploadOutlined />}
              onClick={() => document.getElementById('import-file')?.click()}
              loading={importing}
            >
              导入
            </Button>,
            <Button
              key="export"
              icon={<DownloadOutlined />}
              onClick={handleExport}
              loading={exporting}
            >
              导出
            </Button>,
          ]}
          request={async (params, sorter, filter) => {
            try {
              const queryParams = new URLSearchParams();
              Object.entries(filters).forEach(([key, value]) => {
                if (value) queryParams.append(key, value as string);
              });
              queryParams.append('page', params.current?.toString() || '1');
              queryParams.append('pageSize', pageSize.toString());

              const response = await api.get(`/devices?${queryParams.toString()}`);
              const result: DeviceListResponse = response.data;
              
              // 批量更新状态，减少重渲染
              queueMicrotask(() => {
                setTotal(result.total);
                setDevices(result.data);
              });
              
              return {
                data: result.data,
                total: result.total,
                success: true,
              };
            } catch (error) {
              console.error('获取设备列表失败:', error);
              return {
                data: [],
                total: 0,
                success: false,
              };
            }
          }}
          debounceTime={300}
          rowKey="id"
          size="small"
          className="issue-table-small"
          scroll={{ x: '100%', y: 'calc(100vh - 280px)' }}
          pagination={{
            showSizeChanger: true,
            showTotal: (total) => `共 ${total} 条`,
            pageSizeOptions: ['10', '20', '50', '100'],
            pageSize: pageSize,
            defaultPageSize: pageSize,
            onChange: (newPage, newPageSize) => {
              queueMicrotask(() => {
                if (newPageSize !== pageSize) {
                  setPage(1);
                  setPageSize(newPageSize);
                  localStorage.setItem('devicePageSize', newPageSize.toString());
                } else {
                  setPage(newPage);
                }
              });
            },
          }}
          rowClassName={(record) => record.sn === highlightSn ? 'highlight-row' : ''}
          options={{
            reload: true,
            density: true,
            setting: {
              draggable: true,
              checkable: true,
              checkedReset: true,
              listsHeight: 400,
            },
          }}
          columnsState={columnsState}
          search={false}
          actionRef={actionRef}
          headerTitle={
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <span style={{ fontSize: 28, fontWeight: 700, letterSpacing: -0.5 }}>设备管理</span>
            </div>
          }
          columns={[
            {
              title: '序号',
              key: 'index',
              width: 60,
              render: (_, __, index) => (page - 1) * pageSize + index + 1,
            },
            {
              title: 'SN',
              key: 'sn',
              dataIndex: 'sn',
              width: 160,
              ellipsis: true,
              filteredValue: filters.sn ? [filters.sn] : null,
              filterDropdown: snFilter,
              filterIcon: (filtered: boolean) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
            },
            {
              title: '执行机',
              key: 'executor',
              dataIndex: 'executor',
              width: 160,
              ellipsis: true,
              filteredValue: filters.executor ? [filters.executor] : null,
              filterDropdown: executorFilter,
              filterIcon: (filtered: boolean) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
              render: (val) => val && val !== 'unknown' ? val : '-',
            },
            {
              title: '设备状态',
              key: 'status',
              dataIndex: 'status',
              width: 100,
              ellipsis: true,
              filteredValue: filters.status ? filters.status.split(',') : null,
              filterDropdown: statusFilter,
              filterIcon: (filtered: boolean) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
              render: (status) => <Tag color={status === 'NORMAL' ? 'green' : status === 'OFFLINE' ? 'red' : status === 'FASTBOOT' ? 'orange' : 'blue'}>{status}</Tag>,
            },
            {
              title: '资产编码',
              key: 'assetCode',
              dataIndex: 'assetCode',
              width: 130,
              ellipsis: true,
              filteredValue: filters.assetCode ? [filters.assetCode] : null,
              filterDropdown: assetCodeFilter,
              filterIcon: (filtered: boolean) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
            },
            {
              title: '设备名',
              key: 'deviceName',
              dataIndex: 'deviceName',
              width: 160,
              ellipsis: true,
              filteredValue: filters.deviceName ? [filters.deviceName] : null,
              filterDropdown: deviceNameFilter,
              filterIcon: (filtered: boolean) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
            },
            {
              title: '设备型号',
              key: 'deviceModel',
              dataIndex: 'deviceModel',
              width: 110,
              ellipsis: true,
              filteredValue: filters.deviceModel ? [filters.deviceModel] : null,
              filterDropdown: deviceModelFilter,
              filterIcon: (filtered: boolean) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
              render: (val) => val && val !== 'unknown' ? val : '-',
            },
            {
              title: 'CPU',
              key: 'cpu',
              dataIndex: 'cpu',
              width: 110,
              ellipsis: true,
              filteredValue: filters.cpu ? [filters.cpu] : null,
              filterDropdown: cpuFilter,
              filterIcon: (filtered: boolean) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
              render: (val) => val && val !== 'unknown' ? val : '-',
            },
            {
              title: 'RAM',
              key: 'ram',
              dataIndex: 'ram',
              width: 80,
              ellipsis: true,
              filteredValue: filters.ram ? [filters.ram] : null,
              filterDropdown: ramFilter,
              filterIcon: (filtered: boolean) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
              render: (val) => val && val !== 'unknown' ? val : '-',
            },
            {
              title: 'ROM',
              key: 'rom',
              dataIndex: 'rom',
              width: 80,
              ellipsis: true,
              filteredValue: filters.rom ? [filters.rom] : null,
              filterDropdown: romFilter,
              filterIcon: (filtered: boolean) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
              render: (val) => val && val !== 'unknown' ? val : '-',
            },
            {
              title: '存储器件',
              key: 'storageDevice',
              dataIndex: 'storageDevice',
              width: 140,
              ellipsis: true,
              filteredValue: filters.storageDevice ? [filters.storageDevice] : null,
              filterDropdown: storageDeviceFilter,
              filterIcon: (filtered: boolean) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
              render: (val) => val || '-',
            },
            {
              title: 'OHOS版本号',
              key: 'ohosVersion',
              dataIndex: 'ohosVersion',
              width: 180,
              ellipsis: true,
              filteredValue: filters.ohosVersion ? [filters.ohosVersion] : null,
              filterDropdown: ohosVersionFilter,
              filterIcon: (filtered: boolean) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
              render: (val) => val || '-',
            },
            {
              title: '内部版本号',
              key: 'internalVersion',
              dataIndex: 'internalVersion',
              width: 100,
              ellipsis: true,
              filteredValue: filters.internalVersion ? [filters.internalVersion] : null,
              filterDropdown: internalVersionFilter,
              filterIcon: (filtered: boolean) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
              render: (val) => val || '-',
            },
            {
              title: '电量',
              key: 'batteryLevel',
              dataIndex: 'batteryLevel',
              width: 70,
              render: (level) => <span style={{ color: getBatteryColor(level as number), fontWeight: 600 }}>{level}%</span>,
            },
            {
              title: '更新时间',
              key: 'updatedAt',
              dataIndex: 'updatedAt',
              width: 170,
              ellipsis: true,
              render: (_, record) => {
                const val = record.updatedAt;
                if (!val) return '-';
                const date = new Date(val);
                return isNaN(date.getTime()) ? '-' : date.toLocaleString('zh-CN');
              },
            },
            {
              title: '备注',
              key: 'remark',
              dataIndex: 'remark',
              width: 140,
              ellipsis: true,
              filteredValue: filters.remark ? [filters.remark] : null,
              filterDropdown: remarkFilter,
              filterIcon: (filtered: boolean) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
              render: (remark, record) =>
                editingRemark === record.id ? (
                  <div className="remark-edit">
                    <input type="text" value={remarkValue} onChange={(e) => setRemarkValue(e.target.value)} autoFocus />
                    <button onClick={() => saveRemark(record.id)}>保存</button>
                    <button onClick={cancelEditRemark}>取消</button>
                  </div>
                ) : (
                  <span className="remark-text" onClick={() => startEditRemark(record)} title="点击编辑">
                    {remark || '-'}
                  </span>
                ),
            },
            {
              title: '操作',
              key: 'action',
              width: 80,
              render: (_, record) => (
                <Button type="link" size="small" onClick={() => handleCheckIn(record)}>打卡</Button>
              ),
            },
          ]}
        />
      </>
    );
    
    // 渲染统计概览
    const renderStatistics = () => (
      <div className="devices-statistics">
        <Row gutter={[16, 16]} style={{ marginBottom: 16, display: 'flex', alignItems: 'stretch' }}>
          <Col xs={12} sm={12} md={6} lg={6} style={{ display: 'flex' }}>
            <Card style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
              <Statistic
                title="设备总数"
                value={statistics.totalDevices}
                prefix={<DatabaseOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={12} md={6} lg={6} style={{ display: 'flex' }}>
            <Card style={{ flex: 1, display: 'flex', alignItems: 'center' }}>
              <Statistic
                title="设备型号总数"
                value={statistics.totalModels}
                prefix={<TagOutlined />}
              />
            </Card>
          </Col>
          <Col xs={12} sm={12} md={6} lg={6} style={{ display: 'flex' }}>
            <Card
              style={{ flex: 1, display: 'flex', alignItems: 'center', cursor: 'pointer' }}
              onClick={() => {
                setPieChartModal({
                  visible: true,
                  title: '连续一周未更新设备占比',
                  data: [
                    { name: '一周内已更新', value: statistics.totalDevices - statistics.weekNotUpdated },
                    { name: '一周未更新', value: statistics.weekNotUpdated },
                  ],
                  total: statistics.totalDevices,
                });
              }}
            >
              <Statistic
                title="连续一周未更新总数"
                value={statistics.weekNotUpdated}
                prefix={<ClockCircleOutlined style={{ color: '#faad14' }} />}
                styles={{ content: { color: statistics.weekNotUpdated > 0 ? '#faad14' : '#52c41a' } }}
              />
            </Card>
          </Col>
          <Col xs={12} sm={12} md={6} lg={6} style={{ display: 'flex' }}>
            <Card
              style={{ flex: 1, display: 'flex', alignItems: 'center', cursor: 'pointer' }}
              onClick={() => {
                setPieChartModal({
                  visible: true,
                  title: '连续一个月未更新设备占比',
                  data: [
                    { name: '一月内已更新', value: statistics.totalDevices - statistics.monthNotUpdated },
                    { name: '一月未更新', value: statistics.monthNotUpdated },
                  ],
                  total: statistics.totalDevices,
                });
              }}
            >
              <Statistic
                title="连续一个月未更新总数"
                value={statistics.monthNotUpdated}
                prefix={<WarningOutlined style={{ color: '#ff4d4f' }} />}
                styles={{ content: { color: statistics.monthNotUpdated > 0 ? '#ff4d4f' : '#52c41a' } }}
              />
            </Card>
          </Col>
        </Row>

        <div style={{ 
          overflow: 'auto', 
          maxHeight: 'calc(100vh - 400px)', 
          marginBottom: 16,
        }}>
          <Suspense fallback={<div style={{ textAlign: 'center', padding: 40 }}><Spin size="large" /></div>}>
          <Row gutter={[16, 16]} style={{ 
            display: 'grid', 
            gridTemplateColumns: 'repeat(4, 1fr)',
            gap: '16px',
            width: '100%'
          }}>
            <div style={{ display: 'flex' }}>
              <Card style={{ flex: 1, display: 'flex', flexDirection: 'column' }} title="按设备状态分布" styles={{ body: { flex: 1, minHeight: 200, padding: 8 } }}>
                <ReactECharts
                  option={{
                    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
                    grid: { left: '5%', right: '5%', bottom: '20%', top: '12%', containLabel: true },
                    xAxis: {
                      type: 'category',
                      data: statistics.statusStats.map(item => item.name),
                      axisLabel: { rotate: 45, fontSize: 10 },
                    },
                    yAxis: { type: 'value' },
                    series: [
                      {
                        type: 'bar',
                        data: statistics.statusStats.map(item => item.count),
                        itemStyle: { color: '#1890ff' },
                        emphasis: { itemStyle: { color: '#40a9ff' } },
                      },
                    ],
                  }}
                  style={{ width: '100%', height: '100%', minHeight: 170 }}
                  opts={{ renderer: 'svg' }}
                  onEvents={{
                    click: (params: any) => {
                      const name = params.name;
                      handleColumnFilter('status', name);
                      setActiveTabKey('detail-list');
                    },
                  }}
                />
              </Card>
            </div>
            <div style={{ display: 'flex' }}>
              <Card style={{ flex: 1, display: 'flex', flexDirection: 'column' }} title="按设备型号分布" styles={{ body: { flex: 1, minHeight: 200, padding: 8 } }}>
                <ReactECharts
                  option={{
                    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
                    grid: { left: '5%', right: '5%', bottom: '20%', top: '12%', containLabel: true },
                    xAxis: {
                      type: 'category',
                      data: statistics.modelStats.map(item => item.name),
                      axisLabel: { rotate: 45, fontSize: 9 },
                    },
                    yAxis: { type: 'value' },
                    series: [
                      {
                        type: 'bar',
                        data: statistics.modelStats.map(item => item.count),
                        itemStyle: { color: '#52c41a' },
                        emphasis: { itemStyle: { color: '#73d13d' } },
                      },
                    ],
                  }}
                  style={{ width: '100%', height: '100%', minHeight: 170 }}
                  opts={{ renderer: 'svg' }}
                  onEvents={{
                    click: (params: any) => {
                      const name = params.name;
                      handleColumnFilter('deviceModel', name);
                      setActiveTabKey('detail-list');
                    },
                  }}
                />
              </Card>
            </div>
            <div style={{ display: 'flex' }}>
              <Card style={{ flex: 1, display: 'flex', flexDirection: 'column' }} title="按CPU分布" styles={{ body: { flex: 1, minHeight: 200, padding: 8 } }}>
                <ReactECharts
                  option={{
                    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
                    grid: { left: '5%', right: '5%', bottom: '20%', top: '12%', containLabel: true },
                    xAxis: {
                      type: 'category',
                      data: statistics.cpuStats.map(item => item.name),
                      axisLabel: { rotate: 45, fontSize: 10 },
                    },
                    yAxis: { type: 'value' },
                    series: [
                      {
                        type: 'bar',
                        data: statistics.cpuStats.map(item => item.count),
                        itemStyle: { color: '#fa8c16' },
                        emphasis: { itemStyle: { color: '#faad14' } },
                      },
                    ],
                  }}
                  style={{ width: '100%', height: '100%', minHeight: 170 }}
                  opts={{ renderer: 'svg' }}
                  onEvents={{
                    click: (params: any) => {
                      const name = params.name;
                      handleColumnFilter('cpu', name);
                      setActiveTabKey('detail-list');
                    },
                  }}
                />
              </Card>
            </div>
            <div style={{ display: 'flex' }}>
              <Card style={{ flex: 1, display: 'flex', flexDirection: 'column' }} title="按RAM分布" styles={{ body: { flex: 1, minHeight: 200, padding: 8 } }}>
                <ReactECharts
                  option={{
                    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
                    grid: { left: '5%', right: '5%', bottom: '20%', top: '12%', containLabel: true },
                    xAxis: {
                      type: 'category',
                      data: statistics.ramStats.map(item => item.name),
                      axisLabel: { rotate: 45, fontSize: 10 },
                    },
                    yAxis: { type: 'value' },
                    series: [
                      {
                        type: 'bar',
                        data: statistics.ramStats.map(item => item.count),
                        itemStyle: { color: '#722ed1' },
                        emphasis: { itemStyle: { color: '#9254de' } },
                      },
                    ],
                  }}
                  style={{ width: '100%', height: '100%', minHeight: 170 }}
                  opts={{ renderer: 'svg' }}
                  onEvents={{
                    click: (params: any) => {
                      const name = params.name;
                      handleColumnFilter('ram', name);
                      setActiveTabKey('detail-list');
                    },
                  }}
                />
              </Card>
            </div>
            <div style={{ display: 'flex' }}>
              <Card style={{ flex: 1, display: 'flex', flexDirection: 'column' }} title="按ROM分布" styles={{ body: { flex: 1, minHeight: 200, padding: 8 } }}>
                <ReactECharts
                  option={{
                    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
                    grid: { left: '5%', right: '5%', bottom: '20%', top: '12%', containLabel: true },
                    xAxis: {
                      type: 'category',
                      data: statistics.romStats.map(item => item.name),
                      axisLabel: { rotate: 45, fontSize: 10 },
                    },
                    yAxis: { type: 'value' },
                    series: [
                      {
                        type: 'bar',
                        data: statistics.romStats.map(item => item.count),
                        itemStyle: { color: '#eb2f96' },
                        emphasis: { itemStyle: { color: '#f759ab' } },
                      },
                    ],
                  }}
                  style={{ width: '100%', height: '100%', minHeight: 170 }}
                  opts={{ renderer: 'svg' }}
                  onEvents={{
                    click: (params: any) => {
                      const name = params.name;
                      handleColumnFilter('rom', name);
                      setActiveTabKey('detail-list');
                    },
                  }}
                />
              </Card>
            </div>
            <div style={{ display: 'flex' }}>
              <Card style={{ flex: 1, display: 'flex', flexDirection: 'column' }} title="按存储器件分布" styles={{ body: { flex: 1, minHeight: 200, padding: 8 } }}>
                <ReactECharts
                  option={{
                    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
                    grid: { left: '5%', right: '5%', bottom: '20%', top: '12%', containLabel: true },
                    xAxis: {
                      type: 'category',
                      data: statistics.storageDeviceStats.map(item => item.name),
                      axisLabel: { rotate: 45, fontSize: 9 },
                    },
                    yAxis: { type: 'value' },
                    series: [
                      {
                        type: 'bar',
                        data: statistics.storageDeviceStats.map(item => item.count),
                        itemStyle: { color: '#13c2c2' },
                        emphasis: { itemStyle: { color: '#36cfc9' } },
                      },
                    ],
                  }}
                  style={{ width: '100%', height: '100%', minHeight: 170 }}
                  opts={{ renderer: 'svg' }}
                  onEvents={{
                    click: (params: any) => {
                      const name = params.name;
                      handleColumnFilter('storageDevice', name);
                      setActiveTabKey('detail-list');
                    },
                  }}
                />
              </Card>
            </div>
            <div style={{ display: 'flex' }}>
              <Card style={{ flex: 1, display: 'flex', flexDirection: 'column' }} title="按内部版本号分布" styles={{ body: { flex: 1, minHeight: 200, padding: 8 } }}>
                <ReactECharts
                  option={{
                    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
                    grid: { left: '5%', right: '5%', bottom: '20%', top: '12%', containLabel: true },
                    xAxis: {
                      type: 'category',
                      data: statistics.internalVersionStats.map(item => item.name),
                      axisLabel: { rotate: 45, fontSize: 9 },
                    },
                    yAxis: { type: 'value' },
                    series: [
                      {
                        type: 'bar',
                        data: statistics.internalVersionStats.map(item => item.count),
                        itemStyle: { color: '#fa541c' },
                        emphasis: { itemStyle: { color: '#ff7a45' } },
                      },
                    ],
                  }}
                  style={{ width: '100%', height: '100%', minHeight: 170 }}
                  opts={{ renderer: 'svg' }}
                  onEvents={{
                    click: (params: any) => {
                      const name = params.name;
                      handleColumnFilter('internalVersion', name);
                      setActiveTabKey('detail-list');
                    },
                  }}
                />
              </Card>
            </div>
            <div style={{ display: 'flex' }}>
              <Card style={{ flex: 1, display: 'flex', flexDirection: 'column' }} title="按OHOS版本号分布" styles={{ body: { flex: 1, minHeight: 200, padding: 8 } }}>
                <ReactECharts
                  option={{
                    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
                    grid: { left: '5%', right: '5%', bottom: '20%', top: '12%', containLabel: true },
                    xAxis: {
                      type: 'category',
                      data: statistics.ohosVersionStats.map(item => item.name),
                      axisLabel: { rotate: 45, fontSize: 9 },
                    },
                    yAxis: { type: 'value' },
                    series: [
                      {
                        type: 'bar',
                        data: statistics.ohosVersionStats.map(item => item.count),
                        itemStyle: { color: '#1890ff' },
                        emphasis: { itemStyle: { color: '#40a9ff' } },
                      },
                    ],
                  }}
                  style={{ width: '100%', height: '100%', minHeight: 170 }}
                  opts={{ renderer: 'svg' }}
                  onEvents={{
                    click: (params: any) => {
                      const name = params.name;
                      handleColumnFilter('ohosVersion', name);
                      setActiveTabKey('detail-list');
                    },
                  }}
                />
              </Card>
            </div>
            <div style={{ display: 'flex' }}>
              <Card style={{ flex: 1, display: 'flex', flexDirection: 'column' }} title="按备注分布" styles={{ body: { flex: 1, minHeight: 200, padding: 8 } }}>
                <ReactECharts
                  option={{
                    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
                    grid: { left: '5%', right: '5%', bottom: '5%', top: '12%', containLabel: true },
                    xAxis: {
                      type: 'category',
                      data: statistics.remarkStats.map(item => item.name),
                      axisLabel: { fontSize: 10 },
                    },
                    yAxis: { type: 'value' },
                    series: [
                      {
                        type: 'bar',
                        data: statistics.remarkStats.map(item => item.count),
                        itemStyle: { color: '#531dab' },
                        emphasis: { itemStyle: { color: '#6b21a8' } },
                      },
                    ],
                  }}
                  style={{ width: '100%', height: '100%', minHeight: 170 }}
                  opts={{ renderer: 'svg' }}
                  onEvents={{
                    click: (params: any) => {
                      const name = params.name;
                      if (name === '有备注') {
                        handleColumnFilter('remark', '');
                      }
                      setActiveTabKey('detail-list');
                    },
                  }}
                />
              </Card>
            </div>
          </Row>
          </Suspense>
        </div>
      </div>
    );
    
    const tabsItems = [
      {
        key: 'detail-list',
        label: '详细列表',
        children: renderDetailList(),
      },
      {
        key: 'statistics',
        label: '统计概览',
        children: renderStatistics(),
      },
    ];

    return (
      <div className="devices-page">
        <Tabs
          activeKey={activeTabKey}
          onChange={handleTabChange}
          items={tabsItems}
        />

        {/* 饼图弹窗 */}
        <Modal
          title={pieChartModal.title}
          open={pieChartModal.visible}
          onCancel={() => setPieChartModal({ ...pieChartModal, visible: false })}
          footer={null}
          width={600}
        >
          {pieChartModal.data.length > 0 && (
            <>
              <ReactECharts
                option={{
                  tooltip: {
                    trigger: 'item',
                    formatter: '{b}: {c} ({d}%)',
                  },
                  legend: {
                    orient: 'horizontal',
                    bottom: 10,
                  },
                  series: [
                    {
                      type: 'pie',
                      radius: ['40%', '70%'],
                      avoidLabelOverlap: false,
                      itemStyle: {
                        borderRadius: 10,
                        borderColor: '#fff',
                        borderWidth: 2,
                      },
                      label: {
                        show: true,
                        formatter: '{b}: {c} ({d}%)',
                      },
                      emphasis: {
                        label: {
                          show: true,
                          fontSize: 16,
                          fontWeight: 'bold',
                        },
                      },
                      data: pieChartModal.data.map((item, index) => ({
                        ...item,
                        itemStyle: {
                          color: index === 0 ? '#52c41a' : '#ff4d4f',
                        },
                      })),
                    },
                  ],
                }}
                style={{ height: 350 }}
              />
              <div style={{ textAlign: 'center', marginTop: 16, fontSize: 14, color: '#666' }}>
                总设备数：{pieChartModal.total}
              </div>
            </>
          )}
        </Modal>
      </div>
    );
}

export default DevicesPage;
