import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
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

  // 页码跳转状态
  const [inputPage, setInputPage] = useState('');

  // 处理页码跳转
  const handlePageJump = () => {
    const pageNumber = parseInt(inputPage);
    if (pageNumber >= 1 && pageNumber <= totalPages) {
      setPage(pageNumber);
      setInputPage('');
    } else {
      alert(`请输入1到${totalPages}之间的页码`);
    }
  };

  // 处理回车键跳转
  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handlePageJump();
    }
  };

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

      const apiUrl = import.meta.env.VITE_API_URL_DEV?.replace(/\/api$/, '') || 'http://localhost:3000';
      const fullUrl = `${apiUrl}/api/devices?${queryParams.toString()}`;
      console.log('Fetching devices from:', fullUrl);
      const response = await fetch(fullUrl, {
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('获取设备列表失败');
      }

      const result: DeviceListResponse = await response.json();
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
    // 保存到localStorage
    localStorage.setItem('deviceFilters', JSON.stringify(newFilters));
  };

  // 导出Excel
  const handleExport = async () => {
    setExporting(true);
    try {
      const queryParams = new URLSearchParams();
      Object.entries(filters).forEach(([key, value]) => {
        if (value) queryParams.append(key, value as string);
      });

      const apiUrl = import.meta.env.VITE_API_URL_DEV?.replace(/\/api$/, '') || 'http://localhost:3000';
      const response = await fetch(`${apiUrl}/api/devices/export/excel?${queryParams.toString()}`, {
        credentials: 'include',
      });

      if (!response.ok) {
        throw new Error('导出失败');
      }

      const blob = await response.blob();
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

      const apiUrl = import.meta.env.VITE_API_URL_DEV?.replace(/\/api$/, '') || 'http://localhost:3000';
      const response = await fetch(`${apiUrl}/api/devices/import/excel`, {
        method: 'POST',
        credentials: 'include',
        body: formData,
      });

      if (!response.ok) {
        throw new Error('导入失败');
      }

      const result = await response.json();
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
      const apiUrl = import.meta.env.VITE_API_URL_DEV?.replace(/\/api$/, '') || 'http://localhost:3000';
      const response = await fetch(`${apiUrl}/api/devices/${deviceId}`, {
        method: 'PATCH',
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ remark: remarkValue }),
      });

      if (!response.ok) {
        throw new Error('保存备注失败');
      }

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
        <h1>设备管理</h1>
        <div className="header-actions">
          <input
            type="file"
            accept=".xlsx,.xls"
            onChange={handleImport}
            style={{ display: 'none' }}
            id="import-file"
          />
          <button
            className="action-button"
            onClick={() => document.getElementById('import-file')?.click()}
            disabled={importing}
          >
            {importing ? '导入中...' : '导入Excel'}
          </button>
          <button
            className="action-button"
            onClick={handleExport}
            disabled={exporting}
          >
            {exporting ? '导出中...' : '导出Excel'}
          </button>
        </div>
      </div>

      <div className="filters-section">
        <div className="filter-row">
          <div className="filter-group">
            <label>SN:</label>
            <input
              type="text"
              name="sn"
              value={filters.sn}
              onChange={handleInputChange}
              placeholder="输入SN"
            />
          </div>
          <div className="filter-group">
            <label>执行机:</label>
            <input
              type="text"
              name="executor"
              value={filters.executor}
              onChange={handleInputChange}
              placeholder="输入执行机"
            />
          </div>
          <div className="filter-group">
            <label>设备状态:</label>
            <select name="status" value={filters.status} onChange={handleInputChange}>
              <option value="">全部</option>
              <option value="NORMAL">NORMAL</option>
              <option value="FASTBOOT">FASTBOOT</option>
              <option value="RECOVERY">RECOVERY</option>
              <option value="OFFLINE">OFFLINE</option>
            </select>
          </div>
          <div className="filter-group">
            <label>设备型号:</label>
            <input
              type="text"
              name="deviceModel"
              value={filters.deviceModel}
              onChange={handleInputChange}
              placeholder="输入设备型号"
            />
          </div>
        </div>
        <div className="filter-row">
          <div className="filter-group">
            <label>CPU:</label>
            <input
              type="text"
              name="cpu"
              value={filters.cpu}
              onChange={handleInputChange}
              placeholder="输入CPU"
            />
          </div>
          <div className="filter-group">
            <label>RAM:</label>
            <input
              type="text"
              name="ram"
              value={filters.ram}
              onChange={handleInputChange}
              placeholder="输入RAM"
            />
          </div>
          <div className="filter-group">
            <label>ROM:</label>
            <input
              type="text"
              name="rom"
              value={filters.rom}
              onChange={handleInputChange}
              placeholder="输入ROM"
            />
          </div>
          <div className="filter-group">
            <label>存储器件:</label>
            <input
              type="text"
              name="storageDevice"
              value={filters.storageDevice}
              onChange={handleInputChange}
              placeholder="输入存储器件"
            />
          </div>
        </div>
        <div className="filter-row">
          <div className="filter-group">
            <label>内部版本号:</label>
            <input
              type="text"
              name="internalVersion"
              value={filters.internalVersion}
              onChange={handleInputChange}
              placeholder="输入内部版本号"
            />
          </div>
          <div className="filter-group">
            <label>备注:</label>
            <input
              type="text"
              name="remark"
              value={filters.remark}
              onChange={handleInputChange}
              placeholder="输入备注"
            />
          </div>
          <div className="filter-actions">
            <button className="filter-button" onClick={handleFilter}>
              筛选
            </button>
            <button className="filter-button secondary" onClick={handleResetFilter}>
              重置
            </button>
          </div>
        </div>
      </div>

      <div className="devices-table-container">
        <table className="devices-table">
          <thead>
            <tr>
              <th>序号</th>
              <th>SN</th>
              <th>执行机</th>
              <th>设备状态</th>
              <th>资产编码</th>
              <th>设备名</th>
              <th>设备型号</th>
              <th>CPU</th>
              <th>RAM</th>
              <th>ROM</th>
              <th>存储器件</th>
              <th>OHOS版本号</th>
              <th>内部版本号</th>
              <th>电量</th>
              <th>更新时间</th>
              <th>备注</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr>
                <td colSpan={17} style={{ textAlign: 'center' }}>
                  加载中...
                </td>
              </tr>
            ) : devices.length === 0 ? (
              <tr>
                <td colSpan={17} style={{ textAlign: 'center' }}>
                  暂无数据
                </td>
              </tr>
            ) : (
              devices.map((device, index) => (
                <tr key={device.id}>
                  <td>{(page - 1) * pageSize + index + 1}</td>
                  <td>{device.sn}</td>
                  <td>{device.executor}</td>
                  <td>
                    <span
                      className="status-badge"
                      style={{ backgroundColor: getStatusColor(device.status) }}
                    >
                      {device.status}
                    </span>
                  </td>
                  <td>{device.assetCode}</td>
                  <td>{device.deviceName}</td>
                  <td>{device.deviceModel}</td>
                  <td>{device.cpu}</td>
                  <td>{device.ram}</td>
                  <td>{device.rom}</td>
                  <td>{device.storageDevice || '-'}</td>
                  <td>{device.ohosVersion || '-'}</td>
                  <td>{device.internalVersion || '-'}</td>
                  <td>
                    <span
                      className="battery-badge"
                      style={{ color: getBatteryColor(device.batteryLevel) }}
                    >
                      {device.batteryLevel}%
                    </span>
                  </td>
                  <td>{new Date(device.updatedAt).toLocaleString('zh-CN')}</td>
                  <td>
                    {editingRemark === device.id ? (
                      <div className="remark-edit">
                        <input
                          type="text"
                          value={remarkValue}
                          onChange={(e) => setRemarkValue(e.target.value)}
                          autoFocus
                        />
                        <button onClick={() => saveRemark(device.id)}>保存</button>
                        <button onClick={cancelEditRemark}>取消</button>
                      </div>
                    ) : (
                      <span
                        className="remark-text"
                        onClick={() => startEditRemark(device)}
                        title="点击编辑"
                      >
                        {device.remark || '-'}
                      </span>
                    )}
                  </td>
                  <td>
                    <button className="action-link" onClick={() => handleCheckIn(device)}>
                      打卡
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="pagination">
        <span className="pagination-info">
          共 {total} 条，第 {page} / {totalPages} 页
        </span>
        <div className="pagination-controls">
          <button
            className="pagination-button"
            onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            disabled={page === 1}
          >
            上一页
          </button>
          <button
            className="pagination-button"
            onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
            disabled={page === totalPages}
          >
            下一页
          </button>
          <div className="page-jump">
            <input
              type="number"
              className="page-input"
              placeholder="页码"
              min={1}
              max={totalPages}
              value={inputPage}
              onChange={(e) => setInputPage(e.target.value)}
              onKeyPress={handleKeyPress}
            />
            <button
              className="pagination-button jump-button"
              onClick={handlePageJump}
              disabled={!inputPage}
            >
              跳转
            </button>
          </div>
          <select
            value={pageSize}
            onChange={(e) => {
              const newSize = parseInt(e.target.value);
              setPageSize(newSize);
              localStorage.setItem('devicePageSize', newSize.toString());
            }}
            className="page-size-select"
          >
            <option value={10}>10条/页</option>
            <option value={20}>20条/页</option>
            <option value={50}>50条/页</option>
            <option value={100}>100条/页</option>
          </select>
        </div>
      </div>
    </div>
  );
}

export default DevicesPage;
