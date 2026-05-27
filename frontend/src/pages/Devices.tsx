import { useState, useEffect, useCallback, type ReactNode } from 'react';
import { Pagination, Button, Table, Tag } from 'antd';
import { UploadOutlined, DownloadOutlined, FilterOutlined } from '@ant-design/icons';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import { useControlledFilterColumn } from '../hooks/useControlledFilterColumn';
import { TextFilterDropdown } from '../components/TextFilterDropdown';
import { MultiSelectFilterDropdown } from '../components/MultiSelectFilterDropdown';
import './Devices.css';

// 生成内嵌筛选图标的列标题（与评审管理页面一致）
function filterTitle(label: string, filter: { toggle: () => void; filterIconNode: ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
      <span>{label}</span>
      <span
        role="img"
        aria-label="filter"
        style={{ cursor: 'pointer' }}
        onClick={(e) => { e.stopPropagation(); filter.toggle(); }}
      >
        {filter.filterIconNode}
      </span>
    </div>
  );
}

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
  const [devices, setDevices] = useState<Device[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(() => {
    const savedPageSize = localStorage.getItem('devicePageSize');
    return savedPageSize ? parseInt(savedPageSize) : 10;
  });
  const [totalPages, setTotalPages] = useState(0);
  
  // 需要高亮的设备SN
  const [highlightSn, setHighlightSn] = useState<string | null>(null);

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
      internalVersion: '',
      remark: '',
    };
    
    // 如果URL中有sn参数，优先使用URL参数
    if (urlSn) {
      setHighlightSn(urlSn);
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

  // 获取设备列表
  const fetchDevices = async (overrideFilters?: Record<string, string>) => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      const activeFilters = overrideFilters || filters;
      Object.entries(activeFilters).forEach(([key, value]) => {
        if (value) queryParams.append(key, value as string);
      });
      queryParams.append('page', page.toString());
      queryParams.append('pageSize', pageSize.toString());

      const response = await api.get(`/devices?${queryParams.toString()}`);
      const result: DeviceListResponse = response.data;
      setDevices(result.data);
      setTotal(result.total);
      setTotalPages(result.totalPages);
    } catch (error) {
      console.error('获取设备列表失败:', error);
    } finally {
      setLoading(false);
    }
  };

  // 加载设备列表
  useEffect(() => {
    fetchDevices();
  }, [page, pageSize]);

  // 处理列筛选变更
  const handleColumnFilter = useCallback((key: string, value: string) => {
    const newFilters = { ...filters, [key]: value };
    setFilters(newFilters);
    localStorage.setItem('deviceFilters', JSON.stringify(newFilters));
    setPage(1);
    fetchDevices(newFilters);
  }, [filters, page, pageSize]);

  // 处理多选列筛选变更
  const handleMultiColumnFilter = useCallback((key: string, values: string[]) => {
    const value = values.length > 0 ? values.join(',') : '';
    handleColumnFilter(key, value);
  }, [handleColumnFilter]);

  // 使用 useControlledFilterColumn 创建各列筛选
  const snFilter = useControlledFilterColumn({
    filteredValue: filters.sn ? [filters.sn] : null,
    filterIcon: <FilterOutlined style={{ color: filters.sn ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <TextFilterDropdown {...props} placeholder="搜索SN" onChange={(v) => handleColumnFilter('sn', v)} />
    ),
  });

  const executorFilter = useControlledFilterColumn({
    filteredValue: filters.executor ? [filters.executor] : null,
    filterIcon: <FilterOutlined style={{ color: filters.executor ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <TextFilterDropdown {...props} placeholder="搜索执行机" onChange={(v) => handleColumnFilter('executor', v)} />
    ),
  });

  const statusFilter = useControlledFilterColumn({
    filteredValue: filters.status ? filters.status.split(',') : null,
    filterIcon: <FilterOutlined style={{ color: filters.status ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <MultiSelectFilterDropdown {...props} options={DEVICE_STATUS_OPTIONS} placeholder="搜索状态" onChange={(v) => handleMultiColumnFilter('status', v)} />
    ),
  });

  const assetCodeFilter = useControlledFilterColumn({
    filteredValue: filters.assetCode ? [filters.assetCode] : null,
    filterIcon: <FilterOutlined style={{ color: filters.assetCode ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <TextFilterDropdown {...props} placeholder="搜索资产编码" onChange={(v) => handleColumnFilter('assetCode', v)} />
    ),
  });

  const deviceModelFilter = useControlledFilterColumn({
    filteredValue: filters.deviceModel ? [filters.deviceModel] : null,
    filterIcon: <FilterOutlined style={{ color: filters.deviceModel ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <TextFilterDropdown {...props} placeholder="搜索设备型号" onChange={(v) => handleColumnFilter('deviceModel', v)} />
    ),
  });

  const cpuFilter = useControlledFilterColumn({
    filteredValue: filters.cpu ? [filters.cpu] : null,
    filterIcon: <FilterOutlined style={{ color: filters.cpu ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <TextFilterDropdown {...props} placeholder="搜索CPU" onChange={(v) => handleColumnFilter('cpu', v)} />
    ),
  });

  const ramFilter = useControlledFilterColumn({
    filteredValue: filters.ram ? [filters.ram] : null,
    filterIcon: <FilterOutlined style={{ color: filters.ram ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <TextFilterDropdown {...props} placeholder="搜索RAM" onChange={(v) => handleColumnFilter('ram', v)} />
    ),
  });

  const romFilter = useControlledFilterColumn({
    filteredValue: filters.rom ? [filters.rom] : null,
    filterIcon: <FilterOutlined style={{ color: filters.rom ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <TextFilterDropdown {...props} placeholder="搜索ROM" onChange={(v) => handleColumnFilter('rom', v)} />
    ),
  });

  const storageDeviceFilter = useControlledFilterColumn({
    filteredValue: filters.storageDevice ? [filters.storageDevice] : null,
    filterIcon: <FilterOutlined style={{ color: filters.storageDevice ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <TextFilterDropdown {...props} placeholder="搜索存储器件" onChange={(v) => handleColumnFilter('storageDevice', v)} />
    ),
  });

  const internalVersionFilter = useControlledFilterColumn({
    filteredValue: filters.internalVersion ? [filters.internalVersion] : null,
    filterIcon: <FilterOutlined style={{ color: filters.internalVersion ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <TextFilterDropdown {...props} placeholder="搜索内部版本号" onChange={(v) => handleColumnFilter('internalVersion', v)} />
    ),
  });

  const deviceNameFilter = useControlledFilterColumn({
    filteredValue: filters.deviceName ? [filters.deviceName] : null,
    filterIcon: <FilterOutlined style={{ color: filters.deviceName ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <TextFilterDropdown {...props} placeholder="搜索设备名" onChange={(v) => handleColumnFilter('deviceName', v)} />
    ),
  });

  const remarkFilter = useControlledFilterColumn({
    filteredValue: filters.remark ? [filters.remark] : null,
    filterIcon: <FilterOutlined style={{ color: filters.remark ? '#2563eb' : undefined }} />,
    renderContent: (props) => (
      <TextFilterDropdown {...props} placeholder="搜索备注" onChange={(v) => handleColumnFilter('remark', v)} />
    ),
  });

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
      fetchDevices();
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
      fetchDevices();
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

  return (
    <div className="devices-page">
      <div className="devices-header">
        <div className="header-actions">
          <input
            type="file"
            accept=".xlsx,.xls"
            onChange={handleImport}
            style={{ display: 'none' }}
            id="import-file"
          />
          <Button
            icon={<UploadOutlined />}
            onClick={() => document.getElementById('import-file')?.click()}
            loading={importing}
          >
            导入
          </Button>
          <Button
            icon={<DownloadOutlined />}
            onClick={handleExport}
            loading={exporting}
          >
            导出
          </Button>
        </div>
      </div>

      <div className="devices-table-container">
        <Table
          dataSource={devices}
          rowKey="id"
          loading={loading}
          size="small"
          scroll={{ x: 1800, y: 'calc(100vh - 200px)' }}
          pagination={false}
          rowClassName={(record) => record.sn === highlightSn ? 'highlight-row' : ''}
          columns={[
            {
              title: '序号',
              width: 60,
              render: (_, __, index) => (page - 1) * pageSize + index + 1,
            },
            {
              title: filterTitle('SN', snFilter),
              dataIndex: 'sn',
              width: 160,
              filteredValue: snFilter.filteredValue,
              filterDropdownProps: snFilter.filterDropdownProps,
              filterDropdown: snFilter.filterDropdown,
              filterIcon: () => null,
            },
            {
              title: filterTitle('执行机', executorFilter),
              dataIndex: 'executor',
              width: 160,
              filteredValue: executorFilter.filteredValue,
              filterDropdownProps: executorFilter.filterDropdownProps,
              filterDropdown: executorFilter.filterDropdown,
              filterIcon: () => null,
            },
            {
              title: filterTitle('设备状态', statusFilter),
              dataIndex: 'status',
              width: 100,
              filteredValue: statusFilter.filteredValue,
              filterDropdownProps: statusFilter.filterDropdownProps,
              filterDropdown: statusFilter.filterDropdown,
              filterIcon: () => null,
              render: (status) => <Tag color={status === 'NORMAL' ? 'green' : status === 'OFFLINE' ? 'red' : status === 'FASTBOOT' ? 'orange' : 'blue'}>{status}</Tag>,
            },
            {
              title: filterTitle('资产编码', assetCodeFilter),
              dataIndex: 'assetCode',
              width: 130,
              filteredValue: assetCodeFilter.filteredValue,
              filterDropdownProps: assetCodeFilter.filterDropdownProps,
              filterDropdown: assetCodeFilter.filterDropdown,
              filterIcon: () => null,
            },
            {
              title: filterTitle('设备名', deviceNameFilter),
              dataIndex: 'deviceName',
              width: 160,
              filteredValue: deviceNameFilter.filteredValue,
              filterDropdownProps: deviceNameFilter.filterDropdownProps,
              filterDropdown: deviceNameFilter.filterDropdown,
              filterIcon: () => null,
            },
            {
              title: filterTitle('设备型号', deviceModelFilter),
              dataIndex: 'deviceModel',
              width: 110,
              filteredValue: deviceModelFilter.filteredValue,
              filterDropdownProps: deviceModelFilter.filterDropdownProps,
              filterDropdown: deviceModelFilter.filterDropdown,
              filterIcon: () => null,
            },
            {
              title: filterTitle('CPU', cpuFilter),
              dataIndex: 'cpu',
              width: 110,
              filteredValue: cpuFilter.filteredValue,
              filterDropdownProps: cpuFilter.filterDropdownProps,
              filterDropdown: cpuFilter.filterDropdown,
              filterIcon: () => null,
            },
            {
              title: filterTitle('RAM', ramFilter),
              dataIndex: 'ram',
              width: 80,
              filteredValue: ramFilter.filteredValue,
              filterDropdownProps: ramFilter.filterDropdownProps,
              filterDropdown: ramFilter.filterDropdown,
              filterIcon: () => null,
            },
            {
              title: filterTitle('ROM', romFilter),
              dataIndex: 'rom',
              width: 80,
              filteredValue: romFilter.filteredValue,
              filterDropdownProps: romFilter.filterDropdownProps,
              filterDropdown: romFilter.filterDropdown,
              filterIcon: () => null,
            },
            {
              title: filterTitle('存储器件', storageDeviceFilter),
              dataIndex: 'storageDevice',
              width: 140,
              filteredValue: storageDeviceFilter.filteredValue,
              filterDropdownProps: storageDeviceFilter.filterDropdownProps,
              filterDropdown: storageDeviceFilter.filterDropdown,
              filterIcon: () => null,
              render: (val) => val || '-',
            },
            {
              title: 'OHOS版本号',
              dataIndex: 'ohosVersion',
              width: 180,
              render: (val) => val || '-',
            },
            {
              title: filterTitle('内部版本号', internalVersionFilter),
              dataIndex: 'internalVersion',
              width: 100,
              filteredValue: internalVersionFilter.filteredValue,
              filterDropdownProps: internalVersionFilter.filterDropdownProps,
              filterDropdown: internalVersionFilter.filterDropdown,
              filterIcon: () => null,
              render: (val) => val || '-',
            },
            {
              title: '电量',
              dataIndex: 'batteryLevel',
              width: 70,
              render: (level) => <span style={{ color: getBatteryColor(level), fontWeight: 600 }}>{level}%</span>,
            },
            {
              title: '更新时间',
              dataIndex: 'updatedAt',
              width: 170,
              render: (val) => new Date(val).toLocaleString('zh-CN'),
            },
            {
              title: filterTitle('备注', remarkFilter),
              dataIndex: 'remark',
              width: 140,
              filteredValue: remarkFilter.filteredValue,
              filterDropdownProps: remarkFilter.filterDropdownProps,
              filterDropdown: remarkFilter.filterDropdown,
              filterIcon: () => null,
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
              width: 80,
              render: (_, record) => (
                <Button type="link" size="small" onClick={() => handleCheckIn(record)}>打卡</Button>
              ),
            },
          ]}
        />
      </div>

      <Pagination
        current={page}
        pageSize={pageSize}
        total={total}
        size="small"
        showSizeChanger={true}
        showTotal={(total) => `共 ${total} 条`}
        pageSizeOptions={['10', '20', '50', '100']}
        style={{ justifyContent: 'flex-end' }}
        onChange={(newPage, newPageSize) => {
          if (newPageSize !== pageSize) {
            setPage(1);
            setPageSize(newPageSize);
            localStorage.setItem('devicePageSize', newPageSize.toString());
          } else {
            setPage(newPage);
          }
        }}
      />
    </div>
  );
}

export default DevicesPage;
