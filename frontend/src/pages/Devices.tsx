import { useState, useEffect } from 'react';
import { Pagination, Button, Table, Input, Select, Tag } from 'antd';
import { UploadOutlined, DownloadOutlined, SearchOutlined, ReloadOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import './Devices.css';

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

  // 筛选条件 - 从localStorage恢复初始值
  const [filters, setFilters] = useState(() => {
    const savedFilters = localStorage.getItem('deviceFilters');
    return savedFilters ? JSON.parse(savedFilters) : {
      sn: '',
      executor: '',
      status: '',
      assetCode: '',
      deviceModel: '',
      cpu: '',
      ram: '',
      rom: '',
      storageDevice: '',
      internalVersion: '',
      remark: '',
    };
  });

  // 导出加载状态
  const [exporting, setExporting] = useState(false);

  // 导入状态
  const [importing, setImporting] = useState(false);

  // 备注编辑状态
  const [editingRemark, setEditingRemark] = useState<string | null>(null);
  const [remarkValue, setRemarkValue] = useState('');

  // 获取设备列表
  const fetchDevices = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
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
      alert('获取设备列表失败');
    } finally {
      setLoading(false);
    }
  };

  // 加载设备列表
  useEffect(() => {
    fetchDevices();
  }, [page, pageSize]);

  // 处理筛选
  const handleFilter = () => {
    setPage(1);
    fetchDevices();
  };

  // 重置筛选
  const handleResetFilter = () => {
    const defaultFilters = {
      sn: '',
      executor: '',
      status: '',
      assetCode: '',
      deviceModel: '',
      cpu: '',
      ram: '',
      rom: '',
      storageDevice: '',
      internalVersion: '',
      remark: '',
    };
    setFilters(defaultFilters);
    // 清除localStorage
    localStorage.removeItem('deviceFilters');
    setPage(1);
    fetchDevices();
  };

  // 处理输入变化
  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    const newFilters = {
      ...filters,
      [name]: value,
    };
    setFilters(newFilters);
    localStorage.setItem('deviceFilters', JSON.stringify(newFilters));
  };

  // 处理列筛选
  const handleColumnFilter = (key: string, value: React.Key | undefined) => {
    const newFilters = { ...filters, [key]: value ? String(value) : '' };
    setFilters(newFilters);
    localStorage.setItem('deviceFilters', JSON.stringify(newFilters));
    setPage(1);
    const queryParams = new URLSearchParams();
    Object.entries(newFilters).forEach(([k, v]) => {
      if (v) queryParams.append(k, v as string);
    });
    queryParams.append('page', '1');
    queryParams.append('pageSize', pageSize.toString());
    setLoading(true);
    api.get(`/devices?${queryParams.toString()}`).then((response) => {
      const result: DeviceListResponse = response.data;
      setDevices(result.data);
      setTotal(result.total);
      setTotalPages(result.totalPages);
    }).catch((error) => {
      console.error('获取设备列表失败:', error);
    }).finally(() => {
      setLoading(false);
    });
  };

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
      alert('导出失败');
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
    // 这里可以添加实际的打卡逻辑,比如调用API记录打卡时间等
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

  const textFilterDropdown = (key: string, placeholder: string) => ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
    <div style={{ padding: 8 }}>
      <Input placeholder={placeholder} value={selectedKeys[0] || ''} onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])} onPressEnter={() => { confirm(); handleColumnFilter(key, selectedKeys[0]); }} />
      <div style={{ marginTop: 8, display: 'flex', gap: 4 }}>
        <Button size="small" type="primary" onClick={() => { confirm(); handleColumnFilter(key, selectedKeys[0]); }}>确定</Button>
        <Button size="small" onClick={() => { clearFilters?.(); handleColumnFilter(key, ''); }}>重置</Button>
      </div>
    </div>
  );

  // 状态颜色映射
  const getStatusColor = (status: string) => {
    switch (status) {
      case 'NORMAL':
        return '#52c41a'; // 绿色
      case 'FASTBOOT':
        return '#faad14'; // 橙色
      case 'RECOVERY':
        return '#fa8c16'; // 深橙色
      case 'OFFLINE':
        return '#ff4d4f'; // 红色
      default:
        return '#d9d9d9';
    }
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
          columns={[
            {
              title: '序号',
              width: 60,
              render: (_, __, index) => (page - 1) * pageSize + index + 1,
            },
            {
              title: 'SN',
              dataIndex: 'sn',
              width: 160,
              filterDropdown: textFilterDropdown('sn', '搜索SN'),
              filterIcon: (filtered: boolean) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
            },
            {
              title: '执行机',
              dataIndex: 'executor',
              width: 160,
              filterDropdown: textFilterDropdown('executor', '搜索执行机'),
              filterIcon: (filtered: boolean) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
            },
            {
              title: '设备状态',
              dataIndex: 'status',
              width: 100,
              filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
                <div style={{ padding: 8 }}>
                  <Select
                    style={{ width: 120 }}
                    placeholder="选择状态"
                    value={selectedKeys[0] || undefined}
                    onChange={(val) => setSelectedKeys(val ? [val] : [])}
                    options={[
                      { value: 'NORMAL', label: 'NORMAL' },
                      { value: 'FASTBOOT', label: 'FASTBOOT' },
                      { value: 'RECOVERY', label: 'RECOVERY' },
                      { value: 'OFFLINE', label: 'OFFLINE' },
                    ]}
                    allowClear
                  />
                  <div style={{ marginTop: 8, display: 'flex', gap: 4 }}>
                    <Button size="small" type="primary" onClick={() => { confirm(); handleColumnFilter('status', selectedKeys[0]); }}>确定</Button>
                    <Button size="small" onClick={() => { clearFilters?.(); handleColumnFilter('status', ''); }}>重置</Button>
                  </div>
                </div>
              ),
              render: (status) => <Tag color={status === 'NORMAL' ? 'green' : status === 'OFFLINE' ? 'red' : status === 'FASTBOOT' ? 'orange' : 'blue'}>{status}</Tag>,
            },
            {
              title: '资产编码',
              dataIndex: 'assetCode',
              width: 130,
              filterDropdown: textFilterDropdown('assetCode', '搜索资产编码'),
              filterIcon: (filtered: boolean) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
            },
            { title: '设备名', dataIndex: 'deviceName', width: 160 },
            {
              title: '设备型号',
              dataIndex: 'deviceModel',
              width: 110,
              filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
                <div style={{ padding: 8 }}>
                  <Input placeholder="搜索设备型号" value={selectedKeys[0] || ''} onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])} onPressEnter={() => { confirm(); handleColumnFilter('deviceModel', selectedKeys[0]); }} />
                  <div style={{ marginTop: 8, display: 'flex', gap: 4 }}>
                    <Button size="small" type="primary" onClick={() => { confirm(); handleColumnFilter('deviceModel', selectedKeys[0]); }}>确定</Button>
                    <Button size="small" onClick={() => { clearFilters?.(); handleColumnFilter('deviceModel', ''); }}>重置</Button>
                  </div>
                </div>
              ),
              filterIcon: (filtered) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
            },
            {
              title: 'CPU',
              dataIndex: 'cpu',
              width: 110,
              filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
                <div style={{ padding: 8 }}>
                  <Input placeholder="搜索CPU" value={selectedKeys[0] || ''} onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])} onPressEnter={() => { confirm(); handleColumnFilter('cpu', selectedKeys[0]); }} />
                  <div style={{ marginTop: 8, display: 'flex', gap: 4 }}>
                    <Button size="small" type="primary" onClick={() => { confirm(); handleColumnFilter('cpu', selectedKeys[0]); }}>确定</Button>
                    <Button size="small" onClick={() => { clearFilters?.(); handleColumnFilter('cpu', ''); }}>重置</Button>
                  </div>
                </div>
              ),
              filterIcon: (filtered) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
            },
            {
              title: 'RAM',
              dataIndex: 'ram',
              width: 80,
              filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
                <div style={{ padding: 8 }}>
                  <Input placeholder="搜索RAM" value={selectedKeys[0] || ''} onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])} onPressEnter={() => { confirm(); handleColumnFilter('ram', selectedKeys[0]); }} />
                  <div style={{ marginTop: 8, display: 'flex', gap: 4 }}>
                    <Button size="small" type="primary" onClick={() => { confirm(); handleColumnFilter('ram', selectedKeys[0]); }}>确定</Button>
                    <Button size="small" onClick={() => { clearFilters?.(); handleColumnFilter('ram', ''); }}>重置</Button>
                  </div>
                </div>
              ),
              filterIcon: (filtered) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
            },
            {
              title: 'ROM',
              dataIndex: 'rom',
              width: 80,
              filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
                <div style={{ padding: 8 }}>
                  <Input placeholder="搜索ROM" value={selectedKeys[0] || ''} onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])} onPressEnter={() => { confirm(); handleColumnFilter('rom', selectedKeys[0]); }} />
                  <div style={{ marginTop: 8, display: 'flex', gap: 4 }}>
                    <Button size="small" type="primary" onClick={() => { confirm(); handleColumnFilter('rom', selectedKeys[0]); }}>确定</Button>
                    <Button size="small" onClick={() => { clearFilters?.(); handleColumnFilter('rom', ''); }}>重置</Button>
                  </div>
                </div>
              ),
              filterIcon: (filtered) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
            },
            {
              title: '存储器件',
              dataIndex: 'storageDevice',
              width: 140,
              filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
                <div style={{ padding: 8 }}>
                  <Input placeholder="搜索存储器件" value={selectedKeys[0] || ''} onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])} onPressEnter={() => { confirm(); handleColumnFilter('storageDevice', selectedKeys[0]); }} />
                  <div style={{ marginTop: 8, display: 'flex', gap: 4 }}>
                    <Button size="small" type="primary" onClick={() => { confirm(); handleColumnFilter('storageDevice', selectedKeys[0]); }}>确定</Button>
                    <Button size="small" onClick={() => { clearFilters?.(); handleColumnFilter('storageDevice', ''); }}>重置</Button>
                  </div>
                </div>
              ),
              filterIcon: (filtered) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
              render: (val) => val || '-',
            },
            {
              title: 'OHOS版本号',
              dataIndex: 'ohosVersion',
              width: 180,
              render: (val) => val || '-',
            },
            {
              title: '内部版本号',
              dataIndex: 'internalVersion',
              width: 100,
              filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
                <div style={{ padding: 8 }}>
                  <Input placeholder="搜索内部版本号" value={selectedKeys[0] || ''} onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])} onPressEnter={() => { confirm(); handleColumnFilter('internalVersion', selectedKeys[0]); }} />
                  <div style={{ marginTop: 8, display: 'flex', gap: 4 }}>
                    <Button size="small" type="primary" onClick={() => { confirm(); handleColumnFilter('internalVersion', selectedKeys[0]); }}>确定</Button>
                    <Button size="small" onClick={() => { clearFilters?.(); handleColumnFilter('internalVersion', ''); }}>重置</Button>
                  </div>
                </div>
              ),
              filterIcon: (filtered) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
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
              title: '备注',
              dataIndex: 'remark',
              width: 140,
              filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
                <div style={{ padding: 8 }}>
                  <Input placeholder="搜索备注" value={selectedKeys[0] || ''} onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])} onPressEnter={() => { confirm(); handleColumnFilter('remark', selectedKeys[0]); }} />
                  <div style={{ marginTop: 8, display: 'flex', gap: 4 }}>
                    <Button size="small" type="primary" onClick={() => { confirm(); handleColumnFilter('remark', selectedKeys[0]); }}>确定</Button>
                    <Button size="small" onClick={() => { clearFilters?.(); handleColumnFilter('remark', ''); }}>重置</Button>
                  </div>
                </div>
              ),
              filterIcon: (filtered) => <SearchOutlined style={{ color: filtered ? '#1890ff' : undefined }} />,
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
