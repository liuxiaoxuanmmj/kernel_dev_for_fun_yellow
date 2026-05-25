import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Table, Button, Tag, Space, Modal, Select, Input, Tabs, Card, Row, Col, Statistic, Popconfirm, message, Popover, Checkbox, Switch, InputNumber } from 'antd';
import type { ColumnType } from 'antd/es/table';
import { EditOutlined, UploadOutlined, SearchOutlined, CloseOutlined, SaveOutlined, DatabaseOutlined, BarChartOutlined, DownloadOutlined, RestOutlined, DeleteOutlined, PlusOutlined, SettingOutlined, ArrowUpOutlined, ArrowDownOutlined } from '@ant-design/icons';
import * as XLSX from 'xlsx';
import { saveAs } from 'file-saver';
import type { FilterDropdownProps } from 'antd/es/table/interface';
import ReactECharts from 'echarts-for-react';
import dayjs from 'dayjs';
import { useAuth } from '../../contexts/AuthContext';
import { Resizable } from 'react-resizable';
import './SyscallDetail.css';

interface SyscallSupport {
  id: string;
  version: string;
  architecture: string;
  isSupported?: boolean;
  supportLevel: 'CONSISTENT' | 'DIFFERENT' | 'UNSUPPORTED';
  differenceDesc?: string;
  remark: string;
  updatedBy: string;
  updatedAt: string;
}

interface CustomFieldValue {
  id: string;
  syscallDetailId: string;
  fieldId: string;
  version: string;
  architecture: string;
  value: string;
  updatedBy?: string;
  field: {
    id: string;
    fieldName: string;
    fieldLabel: string;
  };
}

interface CustomFieldDef {
  id: string;
  fieldName: string;
  fieldLabel: string;
  createdBy?: string;
}

interface SyscallData {
  id: string;
  module: string;
  syscallId?: string;
  syscallName: string;
  parameter: string;
  parameterDesc: string;
  parameterOption: string;
  moduleOwner: string;
  testCases?: string[];
  syscallSupport: SyscallSupport[];
  customFieldValues?: CustomFieldValue[];
}

interface ResizableTitleProps {
  onResize: (e: React.SyntheticEvent, data: { size: { width: number } }) => void;
  width: number;
  [key: string]: any;
}

const ResizableTitle: React.FC<ResizableTitleProps> = (props) => {
  const { onResize, width, ...restProps } = props;

  if (!width) {
    return <th {...restProps} />;
  }

  return (
    <Resizable
      width={width}
      height={0}
      handle={
        <span
          className="react-resizable-handle"
          onClick={(e) => e.stopPropagation()}
        />
      }
      onResize={onResize}
      draggableOpts={{ enableUserSelectHack: false }}
    >
      <th {...restProps} />
    </Resizable>
  );
};

const mockSyscallData: SyscallData[] = [
  { id: '1', module: 'fs', syscallName: 'open', parameter: 'pathname', parameterDesc: '文件路径', parameterOption: 'const char *', moduleOwner: 'wangwu', syscallSupport: [] },
  { id: '2', module: 'fs', syscallName: 'open', parameter: 'flags', parameterDesc: '打开标志', parameterOption: 'int', moduleOwner: 'wangwu', syscallSupport: [] },
  { id: '3', module: 'fs', syscallName: 'open', parameter: 'mode', parameterDesc: '文件权限', parameterOption: 'mode_t', moduleOwner: 'wangwu', syscallSupport: [] },
  { id: '4', module: 'fs', syscallName: 'close', parameter: 'fd', parameterDesc: '文件描述符', parameterOption: 'int', moduleOwner: 'wangwu', syscallSupport: [] },
  { id: '5', module: 'fs', syscallName: 'read', parameter: 'fd', parameterDesc: '文件描述符', parameterOption: 'int', moduleOwner: 'zhangsan', syscallSupport: [] },
  { id: '6', module: 'fs', syscallName: 'read', parameter: 'buf', parameterDesc: '缓冲区指针', parameterOption: 'void *', moduleOwner: 'zhangsan', syscallSupport: [] },
  { id: '7', module: 'fs', syscallName: 'read', parameter: 'count', parameterDesc: '读取字节数', parameterOption: 'size_t', moduleOwner: 'zhangsan', syscallSupport: [] },
  { id: '8', module: 'process', syscallName: 'fork', parameter: '-', parameterDesc: '无参数', parameterOption: 'void', moduleOwner: 'lisi', syscallSupport: [] },
  { id: '9', module: 'ipc', syscallName: 'pipe', parameter: 'pipefd', parameterDesc: '管道描述符数组', parameterOption: 'int[2]', moduleOwner: 'zhaoliu', syscallSupport: [] },
];

export const SyscallDetailPage: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [messageApi, contextHolder] = message.useMessage();
  const [syscallData, setSyscallData] = useState<SyscallData[]>([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [isModalVisible, setIsModalVisible] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 20, total: 0 });
  const fileInputRef = useRef<HTMLInputElement>(null);
  const searchInput = useRef<any>(null);
  const tableRef = useRef<any>(null);
  const [searchText, setSearchText] = useState('');
  const [searchedColumn, setSearchedColumn] = useState('');
  const [batchFormData, setBatchFormData] = useState({
    supportLevel: '',
    remark: '',
    module: '',
    moduleOwner: '',
    isSupported: '',
    differenceDesc: '',
    customFields: {} as Record<string, string>,
  });
  const [activeTabKey, setActiveTabKey] = useState('list');
  const [filters, setFilters] = useState<any>({});
  const [tableFilters, setTableFilters] = useState<any>({});
  const [tableKey, setTableKey] = useState(0);
  const [customFields, setCustomFields] = useState<CustomFieldDef[]>([]);
  const [fieldConfigModalVisible, setFieldConfigModalVisible] = useState(false);
  const [editingFieldConfig, setEditingFieldConfig] = useState<CustomFieldDef | null>(null);
  const [fieldConfigForm, setFieldConfigForm] = useState({ fieldName: '', fieldLabel: '' });

  const defaultColumnWidths: Record<string, number> = {
    module: 80,
    syscallId: 70,
    syscallName: 100,
    parameter: 80,
    parameterDesc: 120,
    parameterOption: 100,
    moduleOwner: 70,
    isSupported: 80,
    supportLevel: 90,
    differenceDesc: 120,
    remark: 90,
    testCases: 60,
    updatedAt: 100,
    updatedBy: 70,
    action: 60,
  };
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>(defaultColumnWidths);

  const handleResize = useCallback((key: string) => {
    return (_e: React.SyntheticEvent, data: { size: { width: number } }) => {
      setColumnWidths(prev => ({ ...prev, [key]: data.size.width }));
    };
  }, []);

  const [hiddenColumns, setHiddenColumns] = useState<string[]>(() => {
    const saved = localStorage.getItem('syscall_hidden_columns');
    return saved ? JSON.parse(saved) : ['testCases', 'updatedAt', 'updatedBy'];
  });
  
  const [versions, setVersions] = useState<string[]>(['linux-6.6', 'linux-5.10', 'linux-5.4']);
  const [architectures, setArchitectures] = useState<string[]>(['aarch64', 'arm', 'x86_64']);
  const [selectedVersion, setSelectedVersion] = useState<string>(() => {
    return localStorage.getItem('syscall_selected_version') || '';
  });
  const [selectedArchitecture, setSelectedArchitecture] = useState<string>(() => {
    return localStorage.getItem('syscall_selected_architecture') || '';
  });

  const handleSetVersion = (value: string) => {
    setSelectedVersion(value || '');
    localStorage.setItem('syscall_selected_version', value || '');
  };

  const handleSetArchitecture = (value: string) => {
    setSelectedArchitecture(value || '');
    localStorage.setItem('syscall_selected_architecture', value || '');
  };

  const getCurrentSupportInfo = (syscall: SyscallData) => {
    if (!selectedVersion || !selectedArchitecture) {
      return { supportLevel: '' as '', isSupported: '' as '', differenceDesc: '', remark: '', updatedBy: '', updatedAt: '' };
    }
    
    const support = syscall.syscallSupport?.find(
      s => s.version === selectedVersion && s.architecture === selectedArchitecture
    );
    
    if (!support) {
      return { supportLevel: '' as '', isSupported: '' as '', differenceDesc: '', remark: '', updatedBy: '', updatedAt: '' };
    }
    
    return {
      supportLevel: support.supportLevel || '',
      isSupported: support.isSupported === true ? true : support.isSupported === false ? false : '',
      differenceDesc: support.differenceDesc || '',
      remark: support.remark || '',
      updatedBy: support.updatedBy || '',
      updatedAt: support.updatedAt || '',
    };
  };

  const getCustomFieldValue = (record: SyscallData, fieldId: string): string => {
    if (!record.customFieldValues) return '';
    const cfv = record.customFieldValues.find(v => v.fieldId === fieldId);
    return cfv?.value || '';
  };

  const filteredData = React.useMemo(() => {
    let data = [...syscallData];
    
    Object.keys(filters).forEach(key => {
      const filterValue = filters[key];
      if (filterValue !== undefined && filterValue !== null && filterValue !== '') {
        if (key === 'supportLevel') {
          data = data.filter(item => {
            const supportInfo = getCurrentSupportInfo(item);
            if (filterValue === '__blank__') {
              return !supportInfo.supportLevel;
            }
            return supportInfo.supportLevel === filterValue;
          });
        } else if (key === 'isSupported') {
          data = data.filter(item => {
            const support = item.syscallSupport?.find(
              s => s.version === selectedVersion && s.architecture === selectedArchitecture
            );
            const value = support?.isSupported;
            const searchLower = String(filterValue).toLowerCase();
            const displayText = value === true ? '是' : value === false ? '否' : '';
            return displayText.toLowerCase().includes(searchLower);
          });
        } else if (key === 'differenceDesc' || key === 'remark') {
          data = data.filter(item => {
            const support = item.syscallSupport?.find(
              s => s.version === selectedVersion && s.architecture === selectedArchitecture
            );
            const value = support ? (support as any)[key] || '' : '';
            return String(value).toLowerCase().includes(String(filterValue).toLowerCase());
          });
        } else if (key === 'moduleOwner') {
          data = data.filter(item => {
            if (filterValue === '未填写') {
              return !item.moduleOwner || item.moduleOwner === '' || item.moduleOwner === '未填写';
            }
            const itemValue = item.moduleOwner;
            if (itemValue === undefined || itemValue === null) return false;
            return String(itemValue).toLowerCase().includes(String(filterValue).toLowerCase());
          });
        } else if (key === 'testCases') {
          data = data.filter(item => {
            const testCases = item.testCases || [];
            const searchLower = String(filterValue).toLowerCase();
            return testCases.some(casePath => 
              String(casePath).toLowerCase().includes(searchLower)
            );
          });
        } else if (key.startsWith('custom_')) {
          data = data.filter(item => {
            const fieldId = key.replace('custom_', '');
            const value = getCustomFieldValue(item, fieldId);
            return String(value).toLowerCase().includes(String(filterValue).toLowerCase());
          });
        } else {
          data = data.filter(item => {
            const itemValue = item[key as keyof SyscallData];
            if (itemValue === undefined || itemValue === null) return false;
            return String(itemValue).toLowerCase().includes(String(filterValue).toLowerCase());
          });
        }
      }
    });

    Object.keys(tableFilters).forEach(key => {
      const filterValues = tableFilters[key];
      if (filterValues && filterValues.length > 0) {
        if (key === 'isSupported') {
          data = data.filter(item => {
            const supportInfo = getCurrentSupportInfo(item);
            const displayText = supportInfo.isSupported === true ? '是' : supportInfo.isSupported === false ? '否' : '';
            return filterValues.some((v: string | number | boolean) => {
              if (String(v) === '__blank__') return displayText === '';
              return displayText === String(v);
            });
          });
        } else if (key === 'supportLevel') {
          data = data.filter(item => {
            const supportInfo = getCurrentSupportInfo(item);
            const level = supportInfo.supportLevel;
            const displayText = level === 'CONSISTENT' ? '与linux一致' : level === 'DIFFERENT' ? '与linux有差异' : level === 'UNSUPPORTED' ? '不支持' : '';
            return filterValues.some((v: string | number | boolean) => {
              if (String(v) === '__blank__') return displayText === '';
              return displayText === String(v);
            });
          });
        } else if (key === 'differenceDesc' || key === 'remark') {
          data = data.filter(item => {
            const supportInfo = getCurrentSupportInfo(item);
            const fieldValue = supportInfo[key] || '';
            return filterValues.some((v: string | number | boolean) => {
              return fieldValue.toLowerCase().includes(String(v).toLowerCase());
            });
          });
        } else if (key === 'testCases') {
          data = data.filter(item => {
            const testCases = item.testCases || [];
            return filterValues.some((v: string | number | boolean) => {
              const searchLower = String(v).toLowerCase();
              return testCases.some(casePath => 
                String(casePath).toLowerCase().includes(searchLower)
              );
            });
          });
        } else if (key.startsWith('custom_')) {
          data = data.filter(item => {
            const fieldId = key.replace('custom_', '');
            const value = getCustomFieldValue(item, fieldId);
            return filterValues.some((v: string | number | boolean) => {
              return String(value).toLowerCase().includes(String(v).toLowerCase());
            });
          });
        } else {
          data = data.filter(item => {
            const itemValue = item[key as keyof SyscallData];
            if (itemValue === undefined || itemValue === null) return false;
            return filterValues.some((v: string | number | boolean) => {
              return String(itemValue).toLowerCase().includes(String(v).toLowerCase());
            });
          });
        }
      }
    });
    
    data.sort((a, b) => {
      const aNum = parseInt(a.syscallId || '0');
      const bNum = parseInt(b.syscallId || '0');
      if (aNum !== bNum) {
        return aNum - bNum;
      }
      return (a.syscallName || '').localeCompare(b.syscallName || '');
    });
    
    return data;
  }, [syscallData, filters, tableFilters, selectedVersion, selectedArchitecture]);

  useEffect(() => {
    const totalPages = Math.ceil(filteredData.length / pagination.pageSize);
    if (pagination.current > totalPages && totalPages > 0) {
      setPagination(prev => ({ ...prev, current: 1 }));
    }
  }, [filteredData.length]);

  useEffect(() => {
    fetchData();
    fetchVersions();
    fetchArchitectures();
  }, [selectedVersion, selectedArchitecture]);

  useEffect(() => {
    fetchCustomFields();
  }, []);

  const fetchData = async () => {
    setLoading(true);
    try {
      let url = '/api/syscall-detail';
      const params: string[] = [];
      if (selectedVersion) params.push(`version=${encodeURIComponent(selectedVersion)}`);
      if (selectedArchitecture) params.push(`architecture=${encodeURIComponent(selectedArchitecture)}`);
      if (params.length > 0) url += `?${params.join('&')}`;
      
      const response = await fetch(url);
      if (response.ok) {
        const data = await response.json();
        setSyscallData(data);
        setPagination(prev => ({ ...prev, total: data.length }));
      } else {
        setSyscallData(mockSyscallData);
        setPagination(prev => ({ ...prev, total: mockSyscallData.length }));
      }
    } catch {
      setSyscallData(mockSyscallData);
      setPagination(prev => ({ ...prev, total: mockSyscallData.length }));
    } finally {
      setLoading(false);
    }
  };

  const fetchCustomFields = async () => {
    try {
      const response = await fetch('/api/syscall-detail/custom-fields');
      if (response.ok) {
        const data = await response.json();
        setCustomFields(data);
        const knownFieldsStr = localStorage.getItem('syscall_known_custom_fields');
        const knownFields: string[] = knownFieldsStr ? JSON.parse(knownFieldsStr) : [];
        const newFieldKeys = data
          .filter((f: CustomFieldDef) => !knownFields.includes(f.id))
          .map((f: CustomFieldDef) => `custom_${f.id}`);
        if (newFieldKeys.length > 0) {
          setHiddenColumns(prev => [...newFieldKeys.filter(k => !prev.includes(k)), ...prev]);
        }
        const allFieldIds = data.map((f: CustomFieldDef) => f.id);
        localStorage.setItem('syscall_known_custom_fields', JSON.stringify(allFieldIds));
      }
    } catch (error) {
      console.error('Failed to fetch custom fields:', error);
    }
  };

  const fetchVersions = async () => {
    try {
      const response = await fetch('/api/syscall-detail/support/versions');
      if (response.ok) {
        const data = await response.json();
        if (data.length > 0) {
          setVersions(data);
          setVersionList(data);
        }
      }
    } catch (error) {
      console.error('Failed to fetch versions:', error);
    }
  };

  const fetchArchitectures = async () => {
    try {
      const response = await fetch('/api/syscall-detail/support/architectures');
      if (response.ok) {
        const data = await response.json();
        if (data.length > 0) {
          setArchitectures(data);
          setArchitectureList(data);
        }
      }
    } catch (error) {
      console.error('Failed to fetch architectures:', error);
    }
  };

  const fetchBaselineStatistics = async (version: string) => {
    if (!version || !selectedArchitecture) return;
    try {
      const response = await fetch(`/api/syscall-detail/statistics?version=${encodeURIComponent(version)}&architecture=${encodeURIComponent(selectedArchitecture)}`);
      if (response.ok) {
        const data = await response.json();
        setBaselineStatistics({
          totalCount: data.totalCount || 0,
          consistentCount: data.consistentCount || 0,
          differentCount: data.differentCount || 0,
          unsupportedCount: data.unsupportedCount || 0,
          notSupportedCount: data.notSupportedCount || 0,
          moduleData: data.moduleStatistics || [],
        });
      }
    } catch (error) {
      console.error('Failed to fetch baseline statistics:', error);
    }
  };

  const getSupportLevelText = (level: string) => {
    const textMap: Record<string, string> = {
      'CONSISTENT': '与linux一致',
      'DIFFERENT': '与linux有差异',
      'UNSUPPORTED': '不支持',
    };
    return textMap[level] || '';
  };

  const getSupportLevelColor = (level: string) => {
    const colorMap: Record<string, string> = {
      'CONSISTENT': 'green',
      'DIFFERENT': 'orange',
      'UNSUPPORTED': 'red',
    };
    return colorMap[level] || '';
  };

  const formatDateTime = (dateString: string) => {
    if (!dateString) return '';
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')} ${String(date.getHours()).padStart(2, '0')}:${String(date.getMinutes()).padStart(2, '0')}:${String(date.getSeconds()).padStart(2, '0')}`;
  };

  const handleSearch = (selectedKeys: string[], confirm: () => void, dataIndex: string) => {
    setFilters(prev => ({ ...prev, [dataIndex]: selectedKeys[0] || '' }));
    confirm();
  };

  const handleReset = (clearFilters: () => void, dataIndex: string) => {
    clearFilters();
    setFilters(prev => {
      const newFilters = { ...prev };
      delete newFilters[dataIndex];
      return newFilters;
    });
    setSearchText('');
    setSearchedColumn('');
  };

  const getSupportFieldSearchProps = (field: 'isSupported' | 'supportLevel' | 'differenceDesc' | 'remark') => {
    if (field === 'isSupported') {
      const options = [
        { label: '是', value: '是' },
        { label: '否', value: '否' },
        { label: '（空白）', value: '__blank__' },
      ];
      return {
        filterDropdown: ({ setSelectedKeys, selectedKeys, confirm }: FilterDropdownProps) => (
          <div style={{ padding: 8, minWidth: 120 }} onKeyDown={(e) => e.stopPropagation()}>
            <Checkbox.Group
              options={options}
              value={selectedKeys as string[]}
              onChange={(values) => {
                setSelectedKeys(values as string[]);
                confirm({ closeDropdown: false });
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
            />
          </div>
        ),
        filterIcon: (filtered: boolean) => (
          <SearchOutlined style={{ color: filtered ? '#1677ff' : undefined }} />
        ),
      };
    }
    if (field === 'supportLevel') {
      const options = [
        { label: '与linux一致', value: '与linux一致' },
        { label: '与linux有差异', value: '与linux有差异' },
        { label: '不支持', value: '不支持' },
        { label: '（空白）', value: '__blank__' },
      ];
      return {
        filterDropdown: ({ setSelectedKeys, selectedKeys, confirm }: FilterDropdownProps) => (
          <div style={{ padding: 8, minWidth: 140 }} onKeyDown={(e) => e.stopPropagation()}>
            <Checkbox.Group
              options={options}
              value={selectedKeys as string[]}
              onChange={(values) => {
                setSelectedKeys(values as string[]);
                confirm({ closeDropdown: false });
              }}
              style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
            />
          </div>
        ),
        filterIcon: (filtered: boolean) => (
          <SearchOutlined style={{ color: filtered ? '#1677ff' : undefined }} />
        ),
      };
    }
    return {
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: FilterDropdownProps) => (
        <div style={{ padding: 8 }} onKeyDown={(e) => e.stopPropagation()}>
          <Input
            ref={searchInput}
            placeholder={`搜索 ${field === 'differenceDesc' ? '差异描述' : '备注'}`}
            value={selectedKeys[0]}
            onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])}
            onPressEnter={() => handleSearch(selectedKeys as string[], confirm, field)}
            style={{ marginBottom: 8, display: 'block' }}
          />
          <Space>
            <Button
              type="primary"
              onClick={() => handleSearch(selectedKeys as string[], confirm, field)}
              icon={<SearchOutlined />}
              size="small"
              style={{ width: 90 }}
            >
              搜索
            </Button>
            <Button
              onClick={() => clearFilters && handleReset(clearFilters, field)}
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
    };
  };

  const getColumnSearchProps = (dataIndex: string) => ({
    filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: FilterDropdownProps) => (
      <div style={{ padding: 8 }} onKeyDown={(e) => e.stopPropagation()}>
        <Input
          ref={searchInput}
          placeholder={`搜索 ${dataIndex}`}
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

  const handleImportClick = () => {
    if (!selectedVersion || !selectedArchitecture) {
      messageApi.warning('请先选择版本和架构');
      return;
    }
    fileInputRef.current?.click();
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setLoading(true);
    try {
      const formData = new FormData();
      formData.append('file', file);
      formData.append('version', selectedVersion);
      formData.append('architecture', selectedArchitecture);
      const updatedBy = currentUser?.displayName || currentUser?.username || currentUser?.email || 'unknown';
      formData.append('updatedBy', updatedBy);

      const response = await fetch('/api/syscall-detail/import', {
        method: 'POST',
        body: formData,
      });

      if (response.ok) {
        const result = await response.json();
        fetchData();
        let msg = `成功导入 ${result.imported} 条数据`;
        if (result.updated) msg += `，更新 ${result.updated} 条`;
        if (result.skipped) msg += `，跳过 ${result.skipped} 条`;
        messageApi.success(msg);
        
        if (result.skippedRows && result.skippedRows.length > 0) {
          setSkippedRows(result.skippedRows);
          setShowSkippedModal(true);
        }
      } else {
        messageApi.error('导入失败');
      }
    } catch (error) {
      console.error('Failed to import from excel:', error);
      messageApi.error('导入失败，请检查控制台');
    } finally {
      setLoading(false);
      if (event.target) {
        event.target.value = '';
      }
    }
  };

  const handleBatchEdit = () => {
    if (selectedRowKeys.length === 0) {
      messageApi.warning('请先选择要修改的行');
      return;
    }
    setBatchFormData({
      supportLevel: '',
      remark: '',
      module: '',
      moduleOwner: '',
      isSupported: '',
      differenceDesc: '',
      customFields: {},
    });
    setIsModalVisible(true);
  };

  const handleModalOk = async () => {
    const hasSupportData = batchFormData.supportLevel || batchFormData.isSupported || batchFormData.differenceDesc || batchFormData.remark;
    const hasDetailData = batchFormData.module || batchFormData.moduleOwner;
    const hasCustomFieldData = Object.values(batchFormData.customFields).some(v => v.trim() !== '');

    if (!hasSupportData && !hasDetailData && !hasCustomFieldData) {
      messageApi.warning('请至少填写一项修改内容');
      return;
    }

    if (batchFormData.isSupported && !batchFormData.supportLevel) {
      messageApi.warning('请选择支持程度');
      return;
    }

    if (batchFormData.supportLevel === 'DIFFERENT' && !batchFormData.differenceDesc) {
      messageApi.warning('请填写差异描述');
      return;
    }

    if (batchFormData.isSupported === '否' && !batchFormData.differenceDesc) {
      messageApi.warning('不支持时差异描述为必填项');
      return;
    }

    if (hasSupportData && (!selectedVersion || !selectedArchitecture)) {
      messageApi.warning('更新支持信息需要先选择版本和架构');
      return;
    }

    let hasError = false;

    try {
      if (hasSupportData) {
        const supportResponse = await fetch('/api/syscall-detail/support/batch-update', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            syscallDetailIds: selectedRowKeys,
            version: selectedVersion,
            architecture: selectedArchitecture,
            supportLevel: batchFormData.supportLevel || undefined,
            isSupported: batchFormData.isSupported === '是' ? true : batchFormData.isSupported === '否' ? false : undefined,
            differenceDesc: batchFormData.differenceDesc || undefined,
            remark: batchFormData.remark || undefined,
            updatedBy: currentUser?.displayName || currentUser?.username || currentUser?.email || 'unknown',
          }),
        });

        if (supportResponse.ok) {
          const result = await supportResponse.json();
          const failCount = result.results.filter((r: any) => !r.success).length;
          if (failCount > 0) hasError = true;
        } else {
          hasError = true;
          messageApi.error('支持信息更新失败');
        }
      }

      if (hasDetailData) {
        const detailResponse = await fetch('/api/syscall-detail/batch-update', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            syscallDetailIds: selectedRowKeys,
            module: batchFormData.module || undefined,
            moduleOwner: batchFormData.moduleOwner || undefined,
            updatedBy: currentUser?.displayName || currentUser?.username || currentUser?.email || 'unknown',
          }),
        });

        if (detailResponse.ok) {
          const result = await detailResponse.json();
          if (result.updatedCount < selectedRowKeys.length) hasError = true;
        } else {
          hasError = true;
          messageApi.error('模块信息更新失败');
        }
      }

      if (hasError) {
        messageApi.warning(`部分记录更新失败，请检查数据`);
      } else {
        messageApi.success(`成功更新 ${selectedRowKeys.length} 条记录`);
      }

      if (hasCustomFieldData) {
        const username = currentUser?.displayName || currentUser?.username || currentUser?.email || 'unknown';
        const items: Array<{ syscallDetailId: string; fieldId: string; version: string; architecture: string; value: string; updatedBy: string }> = [];
        for (const detailId of selectedRowKeys) {
          for (const [fieldId, value] of Object.entries(batchFormData.customFields)) {
            if (value.trim()) {
              items.push({ syscallDetailId: String(detailId), fieldId, version: selectedVersion, architecture: selectedArchitecture, value, updatedBy: username });
            }
          }
        }
        if (items.length > 0) {
          const response = await fetch('/api/syscall-detail/custom-field-values/batch', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ items }),
          });
          if (response.ok) {
            fetchData();
          }
        }
      }

      if (hasSupportData) {
        setFilters(prev => ({ ...prev, supportLevel: '' }));
      }
      fetchData();
      setIsModalVisible(false);
      setSelectedRowKeys([]);
    } catch (error) {
      console.error('Batch update failed:', error);
      messageApi.error('更新失败');
    }
  };

  const handleModalCancel = () => {
    setIsModalVisible(false);
    setSelectedRowKeys([]);
  };

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [editingRecord, setEditingRecord] = useState<SyscallData | null>(null);
  const [isDataCopied, setIsDataCopied] = useState(false);
  const [showSkippedModal, setShowSkippedModal] = useState(false);
  const [skippedRows, setSkippedRows] = useState<Array<{ rowNumber: number; reason: string; data: Record<string, any> }>>([]);
  const [editFormData, setEditFormData] = useState({
    module: '',
    syscallId: '',
    syscallName: '',
    parameter: '',
    parameterDesc: '',
    parameterOption: '',
    moduleOwner: '',
    testCases: '',
    isSupported: undefined as boolean | undefined,
    supportLevel: '' as '' | 'CONSISTENT' | 'DIFFERENT' | 'UNSUPPORTED',
    differenceDesc: '',
    remark: '',
    customFields: {} as Record<string, string>,
  });
  const [showTestCasesModal, setShowTestCasesModal] = useState(false);
  const [currentTestCases, setCurrentTestCases] = useState<string[]>([]);
  const [addFormData, setAddFormData] = useState({
    module: '',
    syscallId: '',
    syscallName: '',
    parameter: '',
    parameterDesc: '',
    parameterOption: '',
    moduleOwner: '',
    testCases: '',
    isSupported: '' as '' | boolean,
    supportLevel: '' as '' | 'CONSISTENT' | 'DIFFERENT' | 'UNSUPPORTED',
    differenceDesc: '',
    remark: '',
  });

  const handleBatchDelete = () => {
    if (selectedRowKeys.length === 0) {
      messageApi.warning('请先选择要删除的行');
      return;
    }
    setShowDeleteConfirm(true);
  };

  const handleDeleteConfirmOk = async () => {
    try {
      const response = await fetch('/api/syscall-detail/batch-delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          syscallDetailIds: selectedRowKeys,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        messageApi.success(`成功删除 ${result.deletedCount} 条记录`);
        fetchData();
        setSelectedRowKeys([]);
      } else {
        messageApi.error('删除失败');
      }
    } catch (error) {
      console.error('Batch delete failed:', error);
      messageApi.error('删除失败');
    } finally {
      setShowDeleteConfirm(false);
    }
  };

  const handleDeleteConfirmCancel = () => {
    setShowDeleteConfirm(false);
  };

  const handleAddClick = () => {
    if (selectedRowKeys.length > 0) {
      const selectedRecord = filteredData.find(item => item.id === selectedRowKeys[0]);
      if (selectedRecord) {
        const supportInfo = getCurrentSupportInfo(selectedRecord);
        setAddFormData({
          module: selectedRecord.module || '',
          syscallId: selectedRecord.syscallId || '',
          syscallName: selectedRecord.syscallName || '',
          parameter: selectedRecord.parameter || '',
          parameterDesc: selectedRecord.parameterDesc || '',
          parameterOption: selectedRecord.parameterOption || '',
          moduleOwner: selectedRecord.moduleOwner || '',
          testCases: '',
          isSupported: supportInfo.isSupported === true ? true : supportInfo.isSupported === false ? false : '',
          supportLevel: (supportInfo.supportLevel || '') as '' | 'CONSISTENT' | 'DIFFERENT' | 'UNSUPPORTED',
          differenceDesc: supportInfo.differenceDesc || '',
          remark: '',
        });
        setIsDataCopied(true);
        setShowAddModal(true);
        return;
      }
    }
    setAddFormData({
      module: '',
      syscallId: '',
      syscallName: '',
      parameter: '',
      parameterDesc: '',
      parameterOption: '',
      moduleOwner: '',
      testCases: '',
      isSupported: '',
      supportLevel: '',
      differenceDesc: '',
      remark: '',
    });
    setIsDataCopied(false);
    setShowAddModal(true);
  };

  const handleAddModalOk = async () => {
    if (!addFormData.module) {
      messageApi.warning('请填写模块');
      return;
    }
    if (!addFormData.syscallId) {
      messageApi.warning('请填写系统调用号');
      return;
    }
    if (!addFormData.syscallName) {
      messageApi.warning('请填写系统调用');
      return;
    }
    if (!addFormData.parameter) {
      messageApi.warning('请填写参数');
      return;
    }
    if (addFormData.isSupported !== '' && !addFormData.supportLevel) {
      messageApi.warning('请选择支持程度');
      return;
    }
    if (addFormData.supportLevel === 'DIFFERENT' && !addFormData.differenceDesc) {
      messageApi.warning('请填写差异描述');
      return;
    }
    if (addFormData.isSupported === false && !addFormData.differenceDesc) {
      messageApi.warning('不支持时差异描述为必填项');
      return;
    }

    try {
      const testCasesArray = addFormData.testCases
        ?.split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0) || [];

      const response = await fetch('/api/syscall-detail', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          module: addFormData.module,
          syscallId: addFormData.syscallId || undefined,
          syscallName: addFormData.syscallName,
          parameter: addFormData.parameter,
          parameterDesc: addFormData.parameterDesc || undefined,
          parameterOption: addFormData.parameterOption || undefined,
          moduleOwner: addFormData.moduleOwner || undefined,
          testCases: testCasesArray.length > 0 ? testCasesArray : undefined,
        }),
      });

      if (response.ok) {
        const result = await response.json();
        
        if (selectedVersion && selectedArchitecture && (addFormData.isSupported !== '' || addFormData.supportLevel !== '' || addFormData.differenceDesc || addFormData.remark)) {
          await fetch('/api/syscall-detail/support', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              syscallDetailId: result.id.toString(),
              version: selectedVersion,
              architecture: selectedArchitecture,
              isSupported: addFormData.isSupported !== '' ? addFormData.isSupported : undefined,
              supportLevel: addFormData.supportLevel || undefined,
              differenceDesc: addFormData.differenceDesc || undefined,
              remark: addFormData.remark || undefined,
              updatedBy: currentUser?.displayName || currentUser?.username || currentUser?.email || 'unknown',
            }),
          });
        }

        messageApi.success('添加成功');
        fetchData();
        setShowAddModal(false);
      } else if (response.status === 409) {
        const errorData = await response.json();
        messageApi.warning(errorData.message || '重复数据');
      } else {
        messageApi.error('添加失败');
      }
    } catch (error) {
      console.error('Add failed:', error);
      messageApi.error('添加失败');
    }
  };

  const handleAddModalCancel = () => {
    setShowAddModal(false);
  };

  const handleEditRecord = (record: SyscallData) => {
    const supportInfo = getCurrentSupportInfo(record);
    setEditingRecord(record);
    const customFieldValues: Record<string, string> = {};
    if (record.customFieldValues) {
      for (const cfv of record.customFieldValues) {
        customFieldValues[cfv.fieldId] = cfv.value;
      }
    }
    setEditFormData({
      module: record.module || '',
      syscallId: record.syscallId || '',
      syscallName: record.syscallName || '',
      parameter: record.parameter || '',
      parameterDesc: record.parameterDesc || '',
      parameterOption: record.parameterOption || '',
      moduleOwner: record.moduleOwner || '',
      testCases: record.testCases?.join('\n') || '',
      isSupported: supportInfo.isSupported === true ? true : supportInfo.isSupported === false ? false : undefined,
      supportLevel: (supportInfo.supportLevel || '') as '' | 'CONSISTENT' | 'DIFFERENT' | 'UNSUPPORTED',
      differenceDesc: supportInfo.differenceDesc || '',
      remark: supportInfo.remark || '',
      customFields: customFieldValues,
    });
    setShowEditModal(true);
  };

  const handleEditModalOk = async () => {
    if (!editingRecord) return;

    if (editFormData.isSupported !== undefined && !editFormData.supportLevel) {
      messageApi.warning('请选择支持程度');
      return;
    }
    if (editFormData.supportLevel === 'DIFFERENT' && !editFormData.differenceDesc) {
      messageApi.warning('请填写差异描述');
      return;
    }
    if (editFormData.isSupported === false && !editFormData.differenceDesc) {
      messageApi.warning('不支持时差异描述为必填项');
      return;
    }

    try {
      const promises: Promise<Response>[] = [];

      const testCasesArray = editFormData.testCases
        ?.split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0) || [];

      const hasDetailChanges = editFormData.module || editFormData.syscallId || editFormData.syscallName || editFormData.parameter || 
          editFormData.parameterDesc || editFormData.parameterOption || editFormData.moduleOwner || 
          editFormData.testCases !== undefined;
      
      if (hasDetailChanges) {
        promises.push(
          fetch(`/api/syscall-detail/${editingRecord.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              module: editFormData.module || undefined,
              syscallId: editFormData.syscallId || undefined,
              syscallName: editFormData.syscallName || undefined,
              parameter: editFormData.parameter || undefined,
              parameterDesc: editFormData.parameterDesc || undefined,
              parameterOption: editFormData.parameterOption || undefined,
              moduleOwner: editFormData.moduleOwner || undefined,
              testCases: testCasesArray,
              updatedBy: currentUser?.displayName || currentUser?.username || currentUser?.email || 'unknown',
            }),
          })
        );
      }

      if (selectedVersion && selectedArchitecture && (editFormData.isSupported !== undefined || editFormData.supportLevel || editFormData.differenceDesc || editFormData.remark)) {
        promises.push(
          fetch('/api/syscall-detail/support', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              syscallDetailId: editingRecord.id.toString(),
              version: selectedVersion,
              architecture: selectedArchitecture,
              isSupported: editFormData.isSupported,
              supportLevel: editFormData.supportLevel,
              differenceDesc: editFormData.differenceDesc || undefined,
              remark: editFormData.remark || undefined,
              updatedBy: currentUser?.displayName || currentUser?.username || currentUser?.email || 'unknown',
            }),
          })
        );
      }

      if (promises.length > 0) {
        const results = await Promise.all(promises);
        const failedResults = results.filter(r => !r.ok);
        if (failedResults.length === 0) {
          messageApi.success('编辑成功');
          fetchData();
        } else {
          const errorMessages = await Promise.all(
            failedResults.map(async (r) => {
              try {
                const error = await r.json();
                return error.message || r.statusText;
              } catch {
                return r.statusText;
              }
            })
          );
          messageApi.error(`编辑失败: ${errorMessages.join(', ')}`);
          console.error('Edit failed:', failedResults);
        }
      }

      const hasCustomFieldChanges = customFields.some(f => {
        const original = editingRecord?.customFieldValues?.find(v => v.fieldId === f.id)?.value || '';
        const current = editFormData.customFields[f.id] || '';
        return original !== current;
      });
      if (hasCustomFieldChanges && editingRecord) {
        const username = currentUser?.displayName || currentUser?.username || currentUser?.email || 'unknown';
        const items: Array<{ syscallDetailId: string; fieldId: string; version: string; architecture: string; value: string; updatedBy: string }> = [];
        for (const field of customFields) {
          const value = editFormData.customFields[field.id];
          if (value !== undefined) {
            items.push({ syscallDetailId: editingRecord.id.toString(), fieldId: field.id, version: selectedVersion, architecture: selectedArchitecture, value, updatedBy: username });
          }
        }
        if (items.length > 0) {
          const cfvResponse = await fetch('/api/syscall-detail/custom-field-values/batch', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ items }),
          });
          if (cfvResponse.ok) {
            fetchData();
          }
        }
      }

      if (promises.length === 0 && !hasCustomFieldChanges) {
        messageApi.warning('请修改至少一个字段');
        return;
      }

      setShowEditModal(false);
      setEditingRecord(null);
    } catch (error) {
      console.error('Edit failed:', error);
      messageApi.error('编辑失败');
    }
  };

  const handleEditModalCancel = () => {
    setShowEditModal(false);
    setEditingRecord(null);
  };

  const handleShowTestCases = (testCases: string[]) => {
    setCurrentTestCases(testCases);
    setShowTestCasesModal(true);
  };

  const handleTestCasesModalCancel = () => {
    setShowTestCasesModal(false);
    setCurrentTestCases([]);
  };

  const hasActiveFilters = Object.keys(filters).length > 0 || Object.values(tableFilters).some((v: any) => v && v.length > 0);

  const handleClearFilters = () => {
    setFilters({});
    setSearchText('');
    setSearchedColumn('');
    setTableFilters({});
    setPagination(prev => ({ ...prev, current: 1 }));
    setTableKey(prev => prev + 1);
  };

  const handleExportData = () => {
    if (filteredData.length === 0) {
      messageApi.warning('没有可导出的数据');
      return;
    }

    const exportData = filteredData.map((item, index) => {
      const supportInfo = getCurrentSupportInfo(item);
      const baseRow: Record<string, any> = {
        '序号': index + 1,
        '模块': item.module,
        '系统调用号': item.syscallId,
        '系统调用': item.syscallName,
        '参数': item.parameter,
        '参数说明': item.parameterDesc,
        '参数选项': item.parameterOption,
        '模块Owner': item.moduleOwner,
        '测试用例': item.testCases?.length || '',
        '是否支持': supportInfo.isSupported === true ? '是' : supportInfo.isSupported === false ? '否' : '',
        '支持程度': getSupportLevelText(supportInfo.supportLevel),
        '差异描述': supportInfo.differenceDesc,
        '备注': supportInfo.remark,
        '数据更新时间': formatDateTime(supportInfo.updatedAt),
        '修改人': supportInfo.updatedBy,
      };
      for (const field of customFields) {
        baseRow[field.fieldLabel] = getCustomFieldValue(item, field.id);
      }
      return baseRow;
    });

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    const colWidths = [
      { wch: 6 },
      { wch: 10 },
      { wch: 12 },
      { wch: 10 },
      { wch: 20 },
      { wch: 15 },
      { wch: 10 },
      { wch: 12 },
      { wch: 15 },
      { wch: 20 },
      { wch: 10 },
      ...customFields.map(() => ({ wch: 15 })),
    ];
    worksheet['!cols'] = colWidths;

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'syscall详情');

    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const data = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });

    const fileName = `syscall详情_${selectedVersion || 'all'}_${selectedArchitecture || 'all'}_${dayjs().format('YYYY-MM-DD_HH-mm-ss')}.xlsx`;
    saveAs(data, fileName);
    messageApi.success(`成功导出 ${syscallData.length} 条记录`);
  };

  const handleJumpToDetail = (filterType: string, filterValue: string) => {
    setFilters({ [filterType]: filterValue });
    setActiveTabKey('list');
    setPagination(prev => ({ ...prev, current: 1 }));
  };

  const getStatistics = () => {
    const totalCount = syscallData.length;
    const consistentCount = syscallData.filter(item => {
      const supportInfo = getCurrentSupportInfo(item);
      return supportInfo.supportLevel === 'CONSISTENT';
    }).length;
    const differentCount = syscallData.filter(item => {
      const supportInfo = getCurrentSupportInfo(item);
      return supportInfo.supportLevel === 'DIFFERENT';
    }).length;
    const unsupportedCount = syscallData.filter(item => {
      const supportInfo = getCurrentSupportInfo(item);
      return supportInfo.supportLevel === 'UNSUPPORTED';
    }).length;
    const isSupportedCount = syscallData.filter(item => {
      const supportInfo = getCurrentSupportInfo(item);
      return supportInfo.isSupported === true;
    }).length;
    const notIsSupportedCount = totalCount - isSupportedCount;
    
    const withTestCasesCount = syscallData.filter(item => {
      return item.testCases && item.testCases.length > 0;
    }).length;
    const withoutTestCasesCount = totalCount - withTestCasesCount;
    
    const moduleStats = syscallData.reduce((acc, item) => {
      acc[item.module] = (acc[item.module] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const syscallStats = syscallData.reduce((acc, item) => {
      acc[item.syscallName] = (acc[item.syscallName] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const supportLevelStats = syscallData.reduce((acc, item) => {
      const supportInfo = getCurrentSupportInfo(item);
      acc[supportInfo.supportLevel] = (acc[supportInfo.supportLevel] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);
    
    const ownerStats = syscallData.reduce((acc, item) => {
      const owner = item.moduleOwner || '未填写';
      acc[owner] = (acc[owner] || 0) + 1;
      return acc;
    }, {} as Record<string, number>);

    return {
      totalCount,
      consistentCount,
      differentCount,
      unsupportedCount,
      isSupportedCount,
      notIsSupportedCount,
      withTestCasesCount,
      withoutTestCasesCount,
      moduleStats,
      syscallStats,
      supportLevelStats,
      ownerStats,
    };
  };

  const handleTableChange = (paginationParams: any, filtersParams: any, sorter: any) => {
    setTableFilters(filtersParams);
    setPagination({
      current: paginationParams.current,
      pageSize: paginationParams.pageSize,
      total: filteredData.length,
    });
  };

  const columns = [
    {
      title: '模块',
      dataIndex: 'module',
      key: 'module',
      width: columnWidths.module,
      ellipsis: true,
      align: 'center' as const,
      ...getColumnSearchProps('module'),
      onHeaderCell: () => ({ onResize: handleResize('module'), width: columnWidths.module }),
    },
    {
      title: '调用号',
      dataIndex: 'syscallId',
      key: 'syscallId',
      width: columnWidths.syscallId,
      align: 'center' as const,
      ...getColumnSearchProps('syscallId'),
      onHeaderCell: () => ({ onResize: handleResize('syscallId'), width: columnWidths.syscallId }),
    },
    {
      title: '系统调用',
      dataIndex: 'syscallName',
      key: 'syscallName',
      width: columnWidths.syscallName,
      ellipsis: true,
      align: 'center' as const,
      ...getColumnSearchProps('syscallName'),
      onHeaderCell: () => ({ onResize: handleResize('syscallName'), width: columnWidths.syscallName }),
    },
    {
      title: '参数',
      dataIndex: 'parameter',
      key: 'parameter',
      width: columnWidths.parameter,
      ellipsis: true,
      align: 'center' as const,
      ...getColumnSearchProps('parameter'),
      onHeaderCell: () => ({ onResize: handleResize('parameter'), width: columnWidths.parameter }),
    },
    {
      title: '参数说明',
      dataIndex: 'parameterDesc',
      key: 'parameterDesc',
      width: columnWidths.parameterDesc,
      align: 'left' as const,
      ellipsis: true,
      ...getColumnSearchProps('parameterDesc'),
      onHeaderCell: () => ({ onResize: handleResize('parameterDesc'), width: columnWidths.parameterDesc }),
    },
    {
      title: '参数选项',
      dataIndex: 'parameterOption',
      key: 'parameterOption',
      width: columnWidths.parameterOption,
      align: 'center' as const,
      ellipsis: true,
      ...getColumnSearchProps('parameterOption'),
      onHeaderCell: () => ({ onResize: handleResize('parameterOption'), width: columnWidths.parameterOption }),
    },
    {
      title: 'Owner',
      dataIndex: 'moduleOwner',
      key: 'moduleOwner',
      width: columnWidths.moduleOwner,
      ellipsis: true,
      align: 'center' as const,
      ...getColumnSearchProps('moduleOwner'),
      onHeaderCell: () => ({ onResize: handleResize('moduleOwner'), width: columnWidths.moduleOwner }),
    },
    {
      title: '是否支持',
      key: 'isSupported',
      width: columnWidths.isSupported,
      align: 'center' as const,
      ...getSupportFieldSearchProps('isSupported'),
      onHeaderCell: () => ({ onResize: handleResize('isSupported'), width: columnWidths.isSupported }),
      render: (_, record: SyscallData) => {
        const supportInfo = getCurrentSupportInfo(record);
        if (supportInfo.isSupported === '') {
          return '-';
        }
        return (
          <Tag color={supportInfo.isSupported ? 'green' : 'red'}>
            {supportInfo.isSupported ? '是' : '否'}
          </Tag>
        );
      },
    },
    {
      title: '支持程度',
      key: 'supportLevel',
      width: columnWidths.supportLevel,
      align: 'center' as const,
      ...getSupportFieldSearchProps('supportLevel'),
      onHeaderCell: () => ({ onResize: handleResize('supportLevel'), width: columnWidths.supportLevel }),
      render: (_, record: SyscallData) => {
        const supportInfo = getCurrentSupportInfo(record);
        const text = getSupportLevelText(supportInfo.supportLevel);
        if (!text) {
          return '-';
        }
        return (
          <Tag color={getSupportLevelColor(supportInfo.supportLevel)}>
            {text}
          </Tag>
        );
      },
    },
    {
      title: '差异描述',
      key: 'differenceDesc',
      width: columnWidths.differenceDesc,
      align: 'left' as const,
      ellipsis: true,
      ...getSupportFieldSearchProps('differenceDesc'),
      onHeaderCell: () => ({ onResize: handleResize('differenceDesc'), width: columnWidths.differenceDesc }),
      render: (_, record: SyscallData) => {
        const supportInfo = getCurrentSupportInfo(record);
        return supportInfo.differenceDesc || '-';
      },
    },
    {
      title: '备注',
      key: 'remark',
      width: columnWidths.remark,
      align: 'left' as const,
      ellipsis: true,
      ...getSupportFieldSearchProps('remark'),
      onHeaderCell: () => ({ onResize: handleResize('remark'), width: columnWidths.remark }),
      render: (_, record: SyscallData) => {
        const supportInfo = getCurrentSupportInfo(record);
        return supportInfo.remark || '-';
      },
    },
    {
      title: '用例',
      key: 'testCases',
      width: columnWidths.testCases,
      align: 'center' as const,
      ...getColumnSearchProps('testCases'),
      onHeaderCell: () => ({ onResize: handleResize('testCases'), width: columnWidths.testCases }),
      render: (_, record: SyscallData) => {
        const count = record.testCases?.length || 0;
        return count > 0 ? (
          <Button
            type="text"
            onClick={() => handleShowTestCases(record.testCases || [])}
            style={{ color: '#1890ff' }}
          >
            {count}
          </Button>
        ) : '-';
      },
    },
    {
      title: '更新时间',
      key: 'updatedAt',
      width: columnWidths.updatedAt,
      align: 'center' as const,
      ellipsis: true,
      onHeaderCell: () => ({ onResize: handleResize('updatedAt'), width: columnWidths.updatedAt }),
      render: (_, record: SyscallData) => {
        const supportInfo = getCurrentSupportInfo(record);
        return formatDateTime(supportInfo.updatedAt);
      },
    },
    {
      title: '修改人',
      key: 'updatedBy',
      width: columnWidths.updatedBy,
      ellipsis: true,
      align: 'center' as const,
      onHeaderCell: () => ({ onResize: handleResize('updatedBy'), width: columnWidths.updatedBy }),
      render: (_, record: SyscallData) => {
        const supportInfo = getCurrentSupportInfo(record);
        return supportInfo.updatedBy || '-';
      },
    },
    ...customFields.map(field => ({
      title: field.fieldLabel,
      key: `custom_${field.id}`,
      dataIndex: `custom_${field.id}`,
      width: columnWidths[`custom_${field.id}`] || 120,
      align: 'left' as const,
      ellipsis: true,
      ...getColumnSearchProps(`custom_${field.id}`),
      onHeaderCell: () => ({ onResize: handleResize(`custom_${field.id}`), width: columnWidths[`custom_${field.id}`] || 120 }),
      render: (_: any, record: SyscallData) => {
        const value = getCustomFieldValue(record, field.id);
        return value || '';
      },
    })),
    {
      title: '操作',
      key: 'action',
      width: columnWidths.action,
      align: 'center' as const,
      onHeaderCell: () => ({ onResize: handleResize('action'), width: columnWidths.action }),
      render: (_, record: SyscallData) => (
        <Button
          type="text"
          icon={<EditOutlined />}
          onClick={() => handleEditRecord(record)}
        />
      ),
    },
  ];

  const columnConfigOptions = columns
    .filter(col => col.key !== 'action')
    .map(col => ({
      key: col.key as string,
      label: typeof col.title === 'string' ? col.title : (col.key as string),
    }));

  const toggleColumnVisibility = (key: string) => {
    setHiddenColumns(prev => {
      const next = prev.includes(key)
        ? prev.filter(k => k !== key)
        : [...prev, key];
      localStorage.setItem('syscall_hidden_columns', JSON.stringify(next));
      return next;
    });
  };

  const visibleColumns = columns.filter(col => !hiddenColumns.includes(col.key as string));

  const columnConfigContent = (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4, minWidth: 140 }}>
      {columnConfigOptions.map(opt => (
        <Checkbox
          key={opt.key}
          checked={!hiddenColumns.includes(opt.key)}
          onChange={() => toggleColumnVisibility(opt.key)}
        >
          {opt.label}
        </Checkbox>
      ))}
    </div>
  );

  const statistics = getStatistics();

  const moduleChartData = Object.entries(statistics.moduleStats).map(([name, value]) => ({ name, value }));
  const syscallChartData = Object.entries(statistics.syscallStats).map(([name, value]) => ({ name, value }));
  const supportLevelChartData = [
    { name: '与linux一致', value: statistics.supportLevelStats.CONSISTENT || 0 },
    { name: '与linux有差异', value: statistics.supportLevelStats.DIFFERENT || 0 },
    { name: '不支持', value: statistics.supportLevelStats.UNSUPPORTED || 0 },
    { name: '未填写', value: statistics.supportLevelStats[''] || 0 },
  ];
  const ownerChartData = Object.entries(statistics.ownerStats).map(([name, value]) => ({ name, value }));
  const isSupportedChartData = [
    { name: '支持', value: statistics.isSupportedCount },
    { name: '不支持', value: statistics.notIsSupportedCount },
  ];

  const moduleColors = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#ec4899', '#06b6d4', '#84cc16', '#f97316', '#6366f1'];

  const getModuleColor = (index: number) => {
    return moduleColors[index % moduleColors.length];
  };

  const renderDetailList = () => (
    <>
      <input
        ref={fileInputRef}
        type="file"
        accept=".xlsx,.xls"
        onChange={handleFileChange}
        style={{ display: 'none' }}
      />
      <div style={{ display: 'flex', gap: 12, marginBottom: 16, flexWrap: 'wrap' }}>
        <Select
          value={selectedVersion || undefined}
          onChange={handleSetVersion}
          placeholder={<span style={{ color: '#ff4d4f' }}>请选择版本</span>}
          style={{ width: 200 }}
          showSearch
          allowClear
          popupRender={menu => (
            <div>
              {menu}
              <div style={{ padding: 8, borderTop: '1px solid #f0f0f0' }}>
                <div style={{ display: 'flex', gap: 8 }}>
                  <Input
                    value={customVersion}
                    onChange={(e) => setCustomVersion(e.target.value)}
                    placeholder="新增版本..."
                    onPressEnter={handleAddCustomVersion}
                    style={{ flex: 1 }}
                  />
                  <Button type="primary" size="small" onClick={handleAddCustomVersion}>添加</Button>
                </div>
              </div>
            </div>
          )}
        >
          {versionList.map(v => (
            <Select.Option key={v} value={v}>
              {v}
            </Select.Option>
          ))}
        </Select>
        <Select
          value={selectedArchitecture || undefined}
          onChange={handleSetArchitecture}
          placeholder={<span style={{ color: '#ff4d4f' }}>请选择架构</span>}
          style={{ width: 200 }}
          showSearch
          allowClear
          popupRender={menu => (
            <div>
              {menu}
              <div style={{ padding: 8, borderTop: '1px solid #f0f0f0' }}>
                <div style={{ display: 'flex', gap: 8 }}>
                  <Input
                    value={customArchitecture}
                    onChange={(e) => setCustomArchitecture(e.target.value)}
                    placeholder="新增架构..."
                    onPressEnter={handleAddCustomArchitecture}
                    style={{ flex: 1 }}
                  />
                  <Button type="primary" size="small" onClick={handleAddCustomArchitecture}>添加</Button>
                </div>
              </div>
            </div>
          )}
        >
          {architectureList.map(a => (
            <Select.Option key={a} value={a}>
              {a}
            </Select.Option>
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
          icon={<UploadOutlined />}
          onClick={handleImportClick}
          loading={loading}
          disabled={!selectedVersion || !selectedArchitecture}
        >
          导入数据
        </Button>
        <Button
          icon={<DownloadOutlined />}
          onClick={handleExportData}
        >
          导出数据
        </Button>
        <Button
          icon={<SearchOutlined />}
          onClick={handleClearFilters}
          disabled={!hasActiveFilters}
        >
          清除过滤
        </Button>
        <Popover
          title="列配置"
          trigger="click"
          placement="bottomRight"
          content={columnConfigContent}
        >
          <Button icon={<SettingOutlined />}>
            列配置
          </Button>
        </Popover>
        <Button
          type="primary"
          icon={<EditOutlined />}
          onClick={handleBatchEdit}
          disabled={selectedRowKeys.length === 0}
        >
          批量编辑 ({selectedRowKeys.length})
        </Button>
        <Button
          danger
          icon={<DeleteOutlined />}
          onClick={handleBatchDelete}
          disabled={selectedRowKeys.length === 0}
        >
          批量删除 ({selectedRowKeys.length})
        </Button>
        {(selectedVersion || selectedArchitecture) && (
          <div style={{ 
            display: 'flex', 
            alignItems: 'center', 
            gap: 8,
            padding: '6px 12px',
            backgroundColor: '#fff7e6',
            border: '1px solid #ffd591',
            borderRadius: 4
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

      {!selectedVersion || !selectedArchitecture ? (
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '60px 0',
          color: '#999',
        }}>
          <DatabaseOutlined style={{ fontSize: 48, marginBottom: 16, color: '#d9d9d9' }} />
          <p style={{ fontSize: 16, margin: 0 }}>
            请先选择
            {!selectedVersion && <span style={{ color: '#ff4d4f', fontWeight: 'bold' }}>版本</span>}
            {!selectedVersion && !selectedArchitecture && ' 和 '}
            {!selectedArchitecture && <span style={{ color: '#ff4d4f', fontWeight: 'bold' }}>架构</span>}
            ，以查看详细数据
          </p>
        </div>
      ) : (
      <Table
        key={tableKey}
        ref={tableRef}
        columns={visibleColumns}
        dataSource={filteredData}
        rowKey="id"
        rowSelection={{
          selectedRowKeys,
          onChange: setSelectedRowKeys,
        }}
        components={{
          header: {
            cell: ResizableTitle,
          },
        }}
        scroll={{ x: 1200 }}
        pagination={{
          current: pagination.current,
          pageSize: pagination.pageSize,
          total: filteredData.length,
          showSizeChanger: true,
          showQuickJumper: true,
          showTotal: (total) => `共 ${total} 条记录`,
          pageSizeOptions: ['10', '20', '50', '100'],
        }}
        onChange={handleTableChange}
        bordered
        loading={loading}
      />
      )}
    </>
  );

  const renderFieldConfig = () => {
    const handleAddField = () => {
      setEditingFieldConfig(null);
      setFieldConfigForm({ fieldName: '', fieldLabel: '' });
      setFieldConfigModalVisible(true);
    };

    const handleEditField = (field: CustomFieldDef) => {
      setEditingFieldConfig(field);
      setFieldConfigForm({
        fieldName: field.fieldName,
        fieldLabel: field.fieldLabel,
      });
      setFieldConfigModalVisible(true);
    };

    const handleSaveField = async () => {
      if (!fieldConfigForm.fieldName || !fieldConfigForm.fieldLabel) {
        messageApi.warning('字段名和显示名称为必填项');
        return;
      }
      const username = currentUser?.displayName || currentUser?.username || currentUser?.email || 'unknown';
      try {
        if (editingFieldConfig) {
          const response = await fetch(`/api/syscall-detail/custom-fields/${editingFieldConfig.id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fieldLabel: fieldConfigForm.fieldLabel }),
          });
          if (response.ok) {
            messageApi.success('更新字段成功');
            setFieldConfigModalVisible(false);
            fetchCustomFields();
          } else {
            const err = await response.json().catch(() => ({}));
            messageApi.error(err.message || '更新字段失败');
          }
        } else {
          const response = await fetch('/api/syscall-detail/custom-fields', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ ...fieldConfigForm, createdBy: username }),
          });
          if (response.ok) {
            messageApi.success('新增字段成功');
            setFieldConfigModalVisible(false);
            fetchCustomFields();
          } else {
            const err = await response.json().catch(() => ({}));
            messageApi.error(err.message || '新增字段失败');
          }
        }
      } catch {
        messageApi.error('操作失败');
      }
    };

    const handleDeleteField = async (id: string) => {
      try {
        const response = await fetch(`/api/syscall-detail/custom-fields/${id}`, { method: 'DELETE' });
        if (response.ok) {
          messageApi.success('删除字段成功');
          fetchCustomFields();
        } else {
          messageApi.error('删除字段失败');
        }
      } catch {
        messageApi.error('删除字段失败');
      }
    };

    const fieldColumns = [
      { title: '字段名', dataIndex: 'fieldName', key: 'fieldName', width: 200 },
      { title: '显示名称', dataIndex: 'fieldLabel', key: 'fieldLabel', width: 200 },
      { title: '创建人', dataIndex: 'createdBy', key: 'createdBy', width: 120 },
      {
        title: '操作', key: 'action', width: 150,
        render: (_: any, record: CustomFieldDef) => (
          <Space size="small">
            <Button type="link" size="small" icon={<EditOutlined />} onClick={() => handleEditField(record)}>编辑</Button>
            <Popconfirm title="确定删除该字段？删除后字段值也将被清除" onConfirm={() => handleDeleteField(record.id)} okText="确定" cancelText="取消">
              <Button type="link" size="small" danger icon={<DeleteOutlined />}>删除</Button>
            </Popconfirm>
          </Space>
        ),
      },
    ];

    return (
      <div style={{ padding: '0 0 24px' }}>
        <div style={{ marginBottom: 16 }}>
          <h4 style={{ margin: '0 0 8px', fontSize: 14 }}>扩展字段管理</h4>
          <p style={{ margin: 0, color: '#666', fontSize: 13 }}>
            管理Syscall详情表的扩展字段。新增的字段默认不在列表中显示，可通过列配置开启显示，在编辑弹窗中修改内容。
          </p>
        </div>
        <div style={{ marginBottom: 8 }}>
          <Button type="primary" icon={<PlusOutlined />} onClick={handleAddField}>新增字段</Button>
        </div>
        <Table
          columns={fieldColumns}
          dataSource={customFields}
          rowKey="id"
          pagination={false}
          size="middle"
          bordered
        />
        <Modal
          title={editingFieldConfig ? '编辑字段' : '新增字段'}
          open={fieldConfigModalVisible}
          onOk={handleSaveField}
          onCancel={() => setFieldConfigModalVisible(false)}
          okText="保存"
          cancelText="取消"
        >
          <div style={{ padding: '8px 0' }}>
            <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
              <label style={{ width: 80, fontWeight: 500 }}>字段名</label>
              <Input
                value={fieldConfigForm.fieldName}
                onChange={(e) => setFieldConfigForm(prev => ({ ...prev, fieldName: e.target.value }))}
                placeholder="英文字段名，如 dev_rhythm"
                disabled={!!editingFieldConfig}
                style={{ flex: 1 }}
              />
            </div>
            <div style={{ display: 'flex', alignItems: 'center' }}>
              <label style={{ width: 80, fontWeight: 500 }}>显示名称</label>
              <Input
                value={fieldConfigForm.fieldLabel}
                onChange={(e) => setFieldConfigForm(prev => ({ ...prev, fieldLabel: e.target.value }))}
                placeholder="如：开发节奏"
                style={{ flex: 1 }}
              />
            </div>
          </div>
        </Modal>
      </div>
    );
  };

  const renderStatistics = () => (
    <>
      <Row gutter={[16, 16]}>
        <Col xs={24}>
          <Card>
            <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
              <span style={{ fontWeight: 'bold' }}>基线版本对比：</span>
              <Select
                value={baselineVersion}
                onChange={(value) => {
                  setBaselineVersion(value);
                  fetchBaselineStatistics(value);
                }}
                placeholder="选择基线版本"
                style={{ width: 200 }}
                showSearch
              >
                {versionList.filter(v => v !== selectedVersion).map(v => (
                  <Select.Option key={v} value={v}>{v}</Select.Option>
                ))}
              </Select>
              {baselineVersion && (
                <>
                  <span style={{ color: '#999' }}>对比</span>
                  <Tag color="blue">{selectedVersion || '当前版本'}</Tag>
                </>
              )}
            </div>
          </Card>
        </Col>
      </Row>

      {baselineVersion && (
        <>
          <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
            <Col xs={24} sm={12} md={6}>
              <Card title="总数对比">
                <ReactECharts
                  option={{
                    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
                    legend: { data: [selectedVersion, baselineVersion], top: 0 },
                    grid: { left: '10%', right: '10%', bottom: '15%', top: '25%', containLabel: true },
                    xAxis: { type: 'category', data: ['总数'] },
                    yAxis: { type: 'value' },
                    series: [
                      { name: selectedVersion, type: 'bar', data: [statistics.totalCount], itemStyle: { color: '#52c41a' } },
                      { name: baselineVersion, type: 'bar', data: [baselineStatistics.totalCount], itemStyle: { color: '#91d5ff' } },
                    ],
                  }}
                  style={{ height: 220 }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Card title="支持数量对比">
                <ReactECharts
                  option={{
                    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
                    legend: { data: [selectedVersion, baselineVersion], top: 0 },
                    grid: { left: '10%', right: '10%', bottom: '15%', top: '25%', containLabel: true },
                    xAxis: { type: 'category', data: ['完全支持', '部分支持', '不支持'] },
                    yAxis: { type: 'value' },
                    series: [
                      { name: selectedVersion, type: 'bar', data: [statistics.consistentCount, statistics.differentCount, statistics.unsupportedCount], itemStyle: { color: '#52c41a' } },
                      { name: baselineVersion, type: 'bar', data: [baselineStatistics.consistentCount, baselineStatistics.differentCount || 0, baselineStatistics.unsupportedCount || 0], itemStyle: { color: '#91d5ff' } },
                    ],
                  }}
                  style={{ height: 220 }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Card title="支持率对比">
                <ReactECharts
                  option={{
                    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
                    legend: { data: [selectedVersion, baselineVersion], top: 0 },
                    grid: { left: '10%', right: '10%', bottom: '15%', top: '25%', containLabel: true },
                    xAxis: { type: 'category', data: ['完全支持率', '部分支持率'] },
                    yAxis: { type: 'value', max: 100, axisLabel: { formatter: '{value}%' } },
                    series: [
                      { name: selectedVersion, type: 'bar', data: [statistics.totalCount > 0 ? ((statistics.consistentCount / statistics.totalCount) * 100).toFixed(1) : 0, statistics.totalCount > 0 ? ((statistics.differentCount / statistics.totalCount) * 100).toFixed(1) : 0], itemStyle: { color: '#52c41a' } },
                      { name: baselineVersion, type: 'bar', data: [baselineStatistics.totalCount > 0 ? ((baselineStatistics.consistentCount / baselineStatistics.totalCount) * 100).toFixed(1) : 0, baselineStatistics.totalCount > 0 ? ((baselineStatistics.differentCount || 0) / baselineStatistics.totalCount * 100).toFixed(1) : 0], itemStyle: { color: '#91d5ff' } },
                    ],
                  }}
                  style={{ height: 220 }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={12} md={6}>
              <Card title="版本对比">
                <div style={{ padding: 16, height: 220, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ color: '#666' }}>总数对比</span>
                      <span style={{ fontWeight: 'bold', color: statistics.totalCount >= baselineStatistics.totalCount ? '#52c41a' : '#ff4d4f' }}>
                        {statistics.totalCount - baselineStatistics.totalCount > 0 ? '+' : ''}{statistics.totalCount - baselineStatistics.totalCount}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#999' }}>
                      <span>{baselineVersion}: {baselineStatistics.totalCount}</span>
                      <span>{selectedVersion}: {statistics.totalCount}</span>
                    </div>
                  </div>
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ color: '#666' }}>完全支持</span>
                      <span style={{ fontWeight: 'bold', color: statistics.consistentCount >= baselineStatistics.consistentCount ? '#52c41a' : '#ff4d4f' }}>
                        {statistics.consistentCount - baselineStatistics.consistentCount > 0 ? '+' : ''}{statistics.consistentCount - baselineStatistics.consistentCount}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#999' }}>
                      <span>{baselineVersion}: {baselineStatistics.consistentCount}</span>
                      <span>{selectedVersion}: {statistics.consistentCount}</span>
                    </div>
                  </div>
                  <div style={{ marginBottom: 12 }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ color: '#666' }}>部分支持</span>
                      <span style={{ fontWeight: 'bold', color: statistics.differentCount >= (baselineStatistics.differentCount || 0) ? '#f59e0b' : '#ff4d4f' }}>
                        {statistics.differentCount - (baselineStatistics.differentCount || 0) > 0 ? '+' : ''}{statistics.differentCount - (baselineStatistics.differentCount || 0)}
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#999' }}>
                      <span>{baselineVersion}: {baselineStatistics.differentCount || 0}</span>
                      <span>{selectedVersion}: {statistics.differentCount}</span>
                    </div>
                  </div>
                  <div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                      <span style={{ color: '#666' }}>支持率</span>
                      <span style={{ fontWeight: 'bold', color: ((statistics.consistentCount / statistics.totalCount) * 100) >= ((baselineStatistics.consistentCount / baselineStatistics.totalCount) * 100) ? '#52c41a' : '#ff4d4f' }}>
                        {(((statistics.consistentCount / statistics.totalCount) * 100) - ((baselineStatistics.consistentCount / baselineStatistics.totalCount) * 100)).toFixed(1)}%
                      </span>
                    </div>
                    <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, color: '#999' }}>
                      <span>{baselineVersion}: {(baselineStatistics.totalCount > 0 ? ((baselineStatistics.consistentCount / baselineStatistics.totalCount) * 100).toFixed(1) : 0)}%</span>
                      <span>{selectedVersion}: {(statistics.totalCount > 0 ? ((statistics.consistentCount / statistics.totalCount) * 100).toFixed(1) : 0)}%</span>
                    </div>
                  </div>
                </div>
              </Card>
            </Col>
          </Row>

          <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
            <Col xs={24}>
              <Card title="模块数量对比">
                <ReactECharts
                  option={{
                    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
                    legend: { data: [selectedVersion, baselineVersion] },
                    grid: { left: '3%', right: '4%', bottom: '25%', top: '10%', containLabel: true },
                    xAxis: {
                      type: 'category',
                      data: [...new Set([...moduleChartData.map(item => item.name), ...baselineStatistics.moduleData.map(item => item.name)])],
                      axisLabel: { rotate: 45, fontSize: 11, interval: 0 },
                    },
                    yAxis: { type: 'value' },
                    series: [
                      {
                        name: selectedVersion,
                        type: 'bar',
                        data: [...new Set([...moduleChartData.map(item => item.name), ...baselineStatistics.moduleData.map(item => item.name)])].map(name => {
                          const item = moduleChartData.find(m => m.name === name);
                          return item ? item.value : 0;
                        }),
                        itemStyle: { color: '#52c41a' },
                      },
                      {
                        name: baselineVersion,
                        type: 'bar',
                        data: [...new Set([...moduleChartData.map(item => item.name), ...baselineStatistics.moduleData.map(item => item.name)])].map(name => {
                          const item = baselineStatistics.moduleData.find(m => m.name === name);
                          return item ? item.value : 0;
                        }),
                        itemStyle: { color: '#91d5ff' },
                      },
                    ],
                  }}
                  style={{ height: 350 }}
                />
              </Card>
            </Col>
          </Row>
        </>
      )}

      <Row gutter={[8, 8]} style={{ marginTop: 16 }}>
        <Col xs={8} sm={8} md={4}>
          <Card size="small" styles={{ body: { padding: '8px' } }}>
            <Statistic
              title="总数"
              value={statistics.totalCount}
              prefix={<DatabaseOutlined />}
            />
          </Card>
        </Col>
        <Col xs={8} sm={8} md={4}>
          <Card size="small" styles={{ body: { padding: '8px' } }}>
            <Statistic
              title="与linux一致"
              value={statistics.consistentCount}
              prefix={<Tag color="green" style={{ fontSize: 10, padding: '2px 6px' }}>与linux一致</Tag>}
            />
          </Card>
        </Col>
        <Col xs={8} sm={8} md={4}>
          <Card size="small" styles={{ body: { padding: '8px' } }}>
            <Statistic
              title="与linux有差异"
              value={statistics.differentCount}
              prefix={<Tag color="orange" style={{ fontSize: 10, padding: '2px 6px' }}>与linux有差异</Tag>}
            />
          </Card>
        </Col>
        <Col xs={8} sm={8} md={4}>
          <Card size="small" styles={{ body: { padding: '8px' } }}>
            <Statistic
              title="不支持"
              value={statistics.unsupportedCount}
              prefix={<Tag color="red" style={{ fontSize: 10, padding: '2px 6px' }}>不支持</Tag>}
            />
          </Card>
        </Col>
        <Col xs={8} sm={8} md={4}>
          <Card size="small" styles={{ body: { padding: '8px' } }}>
            <Statistic
              title="支持率"
              value={statistics.totalCount > 0 ? (((statistics.consistentCount + statistics.differentCount) / statistics.totalCount) * 100).toFixed(1) : 0}
              suffix="%"
              prefix={<BarChartOutlined />}
            />
          </Card>
        </Col>
        <Col xs={8} sm={8} md={4}>
          <Card size="small" styles={{ body: { padding: '8px' } }}>
            <Statistic
              title="一致率"
              value={statistics.totalCount > 0 ? ((statistics.consistentCount / statistics.totalCount) * 100).toFixed(1) : 0}
              suffix="%"
              prefix={<BarChartOutlined />}
            />
          </Card>
        </Col>
        <Col xs={8} sm={8} md={4}>
          <Card size="small" styles={{ body: { padding: '8px' } }}>
            <Statistic
              title="覆盖度"
              value={statistics.totalCount > 0 ? ((statistics.withTestCasesCount / statistics.totalCount) * 100).toFixed(1) : 0}
              suffix="%"
              prefix={<BarChartOutlined />}
              styles={{ content: { color: statistics.totalCount > 0 && ((statistics.withTestCasesCount / statistics.totalCount) * 100) < 50 ? '#ff4d4f' : '#52c41a' } }}
            />
          </Card>
        </Col>
        <Col xs={8} sm={8} md={4}>
          <Card size="small" styles={{ body: { padding: '8px' } }}>
            <Statistic
              title="无测试用例"
              value={statistics.withoutTestCasesCount}
              prefix={<DatabaseOutlined />}
              styles={{ content: { color: statistics.withoutTestCasesCount > 0 ? '#ff4d4f' : '#52c41a' } }}
            />
          </Card>
        </Col>
      </Row>

      <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
        <Col xs={24}>
          <Card title="按模块分布（点击跳转）">
            {moduleChartData.length > 0 ? (
              <ReactECharts
                option={{
                  tooltip: {
                    trigger: 'axis',
                    axisPointer: { type: 'shadow' },
                  },
                  grid: {
                    left: '3%',
                    right: '4%',
                    bottom: '25%',
                    top: '10%',
                    containLabel: true,
                  },
                  xAxis: {
                    type: 'category',
                    data: moduleChartData.map(item => item.name),
                    axisLabel: {
                      rotate: 45,
                      fontSize: 11,
                      interval: 0,
                    },
                  },
                  yAxis: {
                    type: 'value',
                  },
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
                onEvents={{
                  click: (params: any) => {
                    if (params.name) {
                      handleJumpToDetail('module', params.name);
                    }
                  },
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
          <Card title="按模块Owner分布（点击跳转）">
            {ownerChartData.length > 0 ? (
              <ReactECharts
                option={{
                  tooltip: {
                    trigger: 'axis',
                    axisPointer: { type: 'shadow' },
                  },
                  grid: {
                    left: '3%',
                    right: '4%',
                    bottom: '15%',
                    top: '10%',
                    containLabel: true,
                  },
                  xAxis: {
                    type: 'category',
                    data: ownerChartData.map(item => item.name),
                    axisLabel: {
                      rotate: 45,
                      fontSize: 11,
                      interval: 0,
                    },
                  },
                  yAxis: {
                    type: 'value',
                  },
                  series: [
                    {
                      name: '数量',
                      type: 'bar',
                      data: ownerChartData.map((item, index) => ({
                        value: item.value,
                        itemStyle: { color: getModuleColor(index) },
                      })),
                    },
                  ],
                }}
                onEvents={{
                  click: (params: any) => {
                    if (params.name) {
                      handleJumpToDetail('moduleOwner', params.name);
                    }
                  },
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
          <Card title="按支持程度分布（点击跳转）">
            {supportLevelChartData.length > 0 ? (
              <ReactECharts
                option={{
                  tooltip: {
                    trigger: 'axis',
                    axisPointer: { type: 'shadow' },
                  },
                  grid: {
                    left: '3%',
                    right: '4%',
                    bottom: '15%',
                    top: '10%',
                    containLabel: true,
                  },
                  xAxis: {
                    type: 'category',
                    data: supportLevelChartData.map(item => item.name),
                  },
                  yAxis: {
                    type: 'value',
                  },
                  series: [
                    {
                      name: '数量',
                      type: 'bar',
                      itemStyle: {
                        color: (params: any) => {
                          const colors = ['#52c41a', '#faad14', '#d9d9d9', '#bfbfbf'];
                          return colors[params.dataIndex] || '#3b82f6';
                        },
                      },
                      data: supportLevelChartData.map(item => item.value),
                    },
                  ],
                }}
                onEvents={{
                  click: (params: any) => {
                    if (params.name) {
                      const levelMap: Record<string, string> = {
                        '与linux一致': 'CONSISTENT',
                        '与linux有差异': 'DIFFERENT',
                        '不支持': 'UNSUPPORTED',
                        '未填写': '__blank__',
                      };
                      handleJumpToDetail('supportLevel', levelMap[params.name]);
                    }
                  },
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

  const [versionList, setVersionList] = useState<string[]>([]);
  const [architectureList, setArchitectureList] = useState<string[]>([]);
  const [customVersion, setCustomVersion] = useState('');
  const [customArchitecture, setCustomArchitecture] = useState('');
  
  const [baselineVersion, setBaselineVersion] = useState<string>('');
  const [baselineStatistics, setBaselineStatistics] = useState({
    totalCount: 0,
    consistentCount: 0,
    differentCount: 0,
    unsupportedCount: 0,
    notSupportedCount: 0,
    moduleData: [],
  });

  const handleAddCustomVersion = () => {
    const trimmed = customVersion.trim();
    if (trimmed && !versionList.includes(trimmed)) {
      setVersionList([...versionList, trimmed]);
      handleSetVersion(trimmed);
      setCustomVersion('');
      messageApi.success(`版本 ${trimmed} 添加成功`);
    } else if (!trimmed) {
      messageApi.warning('请输入版本名称');
    } else {
      messageApi.warning('版本已存在');
    }
  };

  const handleAddCustomArchitecture = () => {
    const trimmed = customArchitecture.trim();
    if (trimmed && !architectureList.includes(trimmed)) {
      setArchitectureList([...architectureList, trimmed]);
      handleSetArchitecture(trimmed);
      setCustomArchitecture('');
      messageApi.success(`架构 ${trimmed} 添加成功`);
    } else if (!trimmed) {
      messageApi.warning('请输入架构名称');
    } else {
      messageApi.warning('架构已存在');
    }
  };

  const handleDeleteVersion = (version: string) => {
    if (selectedVersion === version) {
      handleSetVersion('');
    }
    setVersionList(versionList.filter(v => v !== version));
    messageApi.success('版本删除成功');
  };

  const handleDeleteArchitecture = (architecture: string) => {
    if (selectedArchitecture === architecture) {
      handleSetArchitecture('');
    }
    setArchitectureList(architectureList.filter(a => a !== architecture));
    messageApi.success('架构删除成功');
  };

  const tabsItems = [
    {
      key: 'list',
      label: '详细列表',
      children: renderDetailList(),
    },
    {
      key: 'statistics',
      label: '统计概览',
      children: renderStatistics(),
    },
    {
      key: 'page-config',
      label: '页面配置',
      children: renderFieldConfig(),
    },
  ];

  return (
    <div className="syscall-detail-page">
      {contextHolder}
      <Tabs activeKey={activeTabKey} onChange={setActiveTabKey} items={tabsItems} />

      <Modal
        title={<div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>批量编辑 <span style={{ color: '#ff4d4f', fontSize: 12, fontWeight: 400 }}>此功能会批量修改所有选择的数据，请注意确认</span></div>}
        open={isModalVisible}
        onOk={handleModalOk}
        onCancel={handleModalCancel}
        width={600}
        footer={[
          <Button key="back" onClick={handleModalCancel} icon={<CloseOutlined />}>取消</Button>,
          <Button key="submit" type="primary" onClick={handleModalOk} icon={<SaveOutlined />}>保存</Button>,
        ]}
      >
        <div style={{ padding: 8 }}>
          <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
            <label style={{ width: 100, fontWeight: 500 }}>模块</label>
            <Input
              value={batchFormData.module}
              onChange={(e) => setBatchFormData(prev => ({ ...prev, module: e.target.value }))}
              placeholder="请输入模块名称（可选）"
              style={{ flex: 1 }}
            />
          </div>
          <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
            <label style={{ width: 100, fontWeight: 500 }}>模块Owner</label>
            <Input
              value={batchFormData.moduleOwner}
              onChange={(e) => setBatchFormData(prev => ({ ...prev, moduleOwner: e.target.value }))}
              placeholder="请输入模块Owner（可选）"
              style={{ flex: 1 }}
            />
          </div>
          <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
            <label style={{ width: 100, fontWeight: 500 }}>是否支持</label>
            <Select
              value={batchFormData.isSupported || undefined}
              onChange={(value) => {
                setBatchFormData(prev => ({
                  ...prev,
                  isSupported: value || '',
                  supportLevel: value === '否' ? 'UNSUPPORTED' : (value === '是' && prev.supportLevel === 'UNSUPPORTED' ? '' : prev.supportLevel),
                }));
              }}
              placeholder="请选择是否支持（可选）"
              style={{ flex: 1 }}
              allowClear
            >
              <Select.Option value="是">是</Select.Option>
              <Select.Option value="否">否</Select.Option>
            </Select>
          </div>
          <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
            <label style={{ width: 100, fontWeight: 500 }}>支持程度{batchFormData.isSupported && <span style={{ color: '#ff4d4f' }}>*</span>}</label>
            <Select
              value={batchFormData.supportLevel}
              onChange={(value) => setBatchFormData(prev => ({ ...prev, supportLevel: value }))}
              placeholder={batchFormData.isSupported ? '请选择支持程度' : '请选择支持程度（可选）'}
              style={{ flex: 1 }}
              disabled={batchFormData.isSupported === '否'}
            >
              {batchFormData.isSupported === '否' ? (
                <Select.Option value="UNSUPPORTED">不支持</Select.Option>
              ) : batchFormData.isSupported === '是' ? (
                <>
                  <Select.Option value="CONSISTENT">与linux一致</Select.Option>
                  <Select.Option value="DIFFERENT">与linux有差异</Select.Option>
                </>
              ) : (
                <>
                  <Select.Option value="CONSISTENT">与linux一致</Select.Option>
                  <Select.Option value="DIFFERENT">与linux有差异</Select.Option>
                  <Select.Option value="UNSUPPORTED">不支持</Select.Option>
                </>
              )}
            </Select>
          </div>
          <div style={{ marginBottom: 12, display: 'flex' }}>
            <label style={{ width: 100, fontWeight: 500, alignSelf: 'flex-start', paddingTop: 4 }}>差异描述{(batchFormData.supportLevel === 'DIFFERENT' || batchFormData.isSupported === '否') && <span style={{ color: '#ff4d4f' }}>*</span>}</label>
            <Input.TextArea
              value={batchFormData.differenceDesc}
              onChange={(e) => setBatchFormData(prev => ({ ...prev, differenceDesc: e.target.value }))}
              placeholder={(batchFormData.supportLevel === 'DIFFERENT' || batchFormData.isSupported === '否') ? '请输入差异描述' : '请输入差异描述（可选）'}
              rows={2}
              style={{ flex: 1 }}
            />
          </div>
          <div style={{ display: 'flex' }}>
            <label style={{ width: 100, fontWeight: 500, alignSelf: 'flex-start', paddingTop: 4 }}>备注</label>
            <Input.TextArea
              value={batchFormData.remark}
              onChange={(e) => setBatchFormData(prev => ({ ...prev, remark: e.target.value }))}
              placeholder="请输入备注信息（可选）"
              rows={3}
              style={{ flex: 1 }}
            />
          </div>
          {customFields.length > 0 && (
            <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #f0f0f0' }}>
              <div style={{ marginBottom: 8, fontWeight: 500, color: '#666' }}>扩展字段</div>
              <div style={{ maxHeight: 200, overflowY: 'auto', paddingRight: 4 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 16px' }}>
                  {customFields.map(field => (
                    <div key={field.id} style={{ display: 'flex', alignItems: 'center', width: 'calc(50% - 8px)', minWidth: 200 }}>
                      <label style={{ width: 80, flexShrink: 0, fontWeight: 400, fontSize: 13 }}>{field.fieldLabel}</label>
                      <Input
                        value={batchFormData.customFields[field.id] || ''}
                        onChange={(e) => setBatchFormData(prev => ({
                          ...prev,
                          customFields: { ...prev.customFields, [field.id]: e.target.value },
                        }))}
                        placeholder={`可选`}
                        style={{ flex: 1 }}
                        size="small"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </Modal>
      <Modal
        title="确认删除"
        open={showDeleteConfirm}
        onOk={handleDeleteConfirmOk}
        onCancel={handleDeleteConfirmCancel}
        okText="删除"
        okType="danger"
        cancelText="取消"
      >
        <p>确定要删除选中的 {selectedRowKeys.length} 条记录吗？此操作不可撤销。</p>
      </Modal>
      <Modal
        title={
          <span>
            添加数据
            {isDataCopied && (
              <span style={{ marginLeft: 12, color: '#ff4d4f', fontWeight: 500, fontSize: 14 }}>
                已自动将勾选的数据带入，请逐个确认字段内容！
              </span>
            )}
          </span>
        }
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
            <label style={{ width: 100, fontWeight: 500 }}>模块 <span style={{ color: '#ff4d4f' }}>*</span></label>
            <Input
              value={addFormData.module}
              onChange={(e) => setAddFormData(prev => ({ ...prev, module: e.target.value }))}
              placeholder="请输入模块名称"
              style={{ flex: 1 }}
            />
          </div>
          <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
            <label style={{ width: 100, fontWeight: 500 }}>系统调用号 <span style={{ color: '#ff4d4f' }}>*</span></label>
            <Input
              value={addFormData.syscallId}
              onChange={(e) => setAddFormData(prev => ({ ...prev, syscallId: e.target.value }))}
              placeholder="请输入系统调用号"
              style={{ flex: 1 }}
            />
          </div>
          <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
            <label style={{ width: 100, fontWeight: 500 }}>系统调用 <span style={{ color: '#ff4d4f' }}>*</span></label>
            <Input
              value={addFormData.syscallName}
              onChange={(e) => setAddFormData(prev => ({ ...prev, syscallName: e.target.value }))}
              placeholder="请输入系统调用名称"
              style={{ flex: 1 }}
            />
          </div>
          <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
            <label style={{ width: 100, fontWeight: 500 }}>参数 <span style={{ color: '#ff4d4f' }}>*</span></label>
            <Input
              value={addFormData.parameter}
              onChange={(e) => setAddFormData(prev => ({ ...prev, parameter: e.target.value }))}
              placeholder="请输入参数"
              style={{ flex: 1 }}
            />
          </div>
          <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
            <label style={{ width: 100, fontWeight: 500 }}>参数说明</label>
            <Input
              value={addFormData.parameterDesc}
              onChange={(e) => setAddFormData(prev => ({ ...prev, parameterDesc: e.target.value }))}
              placeholder="请输入参数说明（可选）"
              style={{ flex: 1 }}
            />
          </div>
          <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
            <label style={{ width: 100, fontWeight: 500 }}>参数选项</label>
            <Input
              value={addFormData.parameterOption}
              onChange={(e) => setAddFormData(prev => ({ ...prev, parameterOption: e.target.value }))}
              placeholder="请输入参数选项（可选）"
              style={{ flex: 1 }}
            />
          </div>
          <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
            <label style={{ width: 100, fontWeight: 500 }}>模块Owner</label>
            <Input
              value={addFormData.moduleOwner}
              onChange={(e) => setAddFormData(prev => ({ ...prev, moduleOwner: e.target.value }))}
              placeholder="请输入模块Owner（可选）"
              style={{ flex: 1 }}
            />
          </div>
          <div style={{ marginBottom: 12, display: 'flex' }}>
            <label style={{ width: 100, fontWeight: 500, alignSelf: 'flex-start', paddingTop: 4 }}>测试用例</label>
            <Input.TextArea
              value={addFormData.testCases}
              onChange={(e) => setAddFormData(prev => ({ ...prev, testCases: e.target.value }))}
              placeholder="请输入测试用例，每行一个（可选）"
              rows={3}
              style={{ flex: 1 }}
            />
          </div>
          {selectedVersion && selectedArchitecture && (
            <>
              <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
                <label style={{ width: 100, fontWeight: 500 }}>是否支持</label>
                <Select
                  value={addFormData.isSupported === true ? '是' : addFormData.isSupported === false ? '否' : ''}
                  onChange={(value) => {
                    const isSupported = value === '是' ? true : value === '否' ? false : '';
                    setAddFormData(prev => ({
                      ...prev,
                      isSupported,
                      supportLevel: isSupported === false ? 'UNSUPPORTED' : (isSupported === true ? (prev.supportLevel === 'UNSUPPORTED' ? '' : prev.supportLevel) : ''),
                      differenceDesc: isSupported === false ? prev.differenceDesc : prev.differenceDesc,
                    }));
                  }}
                  placeholder="请选择是否支持（可选）"
                  style={{ flex: 1 }}
                >
                  <Select.Option value="是">是</Select.Option>
                  <Select.Option value="否">否</Select.Option>
                </Select>
              </div>
              <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
                <label style={{ width: 100, fontWeight: 500 }}>支持程度{addFormData.isSupported !== '' && <span style={{ color: '#ff4d4f' }}>*</span>}</label>
                <Select
                  value={addFormData.supportLevel}
                  onChange={(value) => setAddFormData(prev => ({ ...prev, supportLevel: value as 'CONSISTENT' | 'DIFFERENT' | 'UNSUPPORTED' }))}
                  placeholder={addFormData.isSupported !== '' ? '请选择支持程度' : '请选择支持程度（可选）'}
                  style={{ flex: 1 }}
                  disabled={addFormData.isSupported === false}
                >
                  {addFormData.isSupported === false ? (
                    <Select.Option value="UNSUPPORTED">不支持</Select.Option>
                  ) : addFormData.isSupported === true ? (
                    <>
                      <Select.Option value="CONSISTENT">与linux一致</Select.Option>
                      <Select.Option value="DIFFERENT">与linux有差异</Select.Option>
                    </>
                  ) : (
                    <>
                      <Select.Option value="CONSISTENT">与linux一致</Select.Option>
                      <Select.Option value="DIFFERENT">与linux有差异</Select.Option>
                      <Select.Option value="UNSUPPORTED">不支持</Select.Option>
                    </>
                  )}
                </Select>
              </div>
              <div style={{ marginBottom: 12, display: 'flex' }}>
                <label style={{ width: 100, fontWeight: 500, alignSelf: 'flex-start', paddingTop: 4 }}>差异描述{(addFormData.supportLevel === 'DIFFERENT' || addFormData.isSupported === false) && <span style={{ color: '#ff4d4f' }}>*</span>}</label>
                <Input.TextArea
                  value={addFormData.differenceDesc}
                  onChange={(e) => setAddFormData(prev => ({ ...prev, differenceDesc: e.target.value }))}
                  placeholder={(addFormData.supportLevel === 'DIFFERENT' || addFormData.isSupported === false) ? '请输入差异描述' : '请输入差异描述（可选）'}
                  rows={2}
                  style={{ flex: 1 }}
                />
              </div>
              <div style={{ display: 'flex' }}>
                <label style={{ width: 100, fontWeight: 500, alignSelf: 'flex-start', paddingTop: 4 }}>备注</label>
                <Input.TextArea
                  value={addFormData.remark}
                  onChange={(e) => setAddFormData(prev => ({ ...prev, remark: e.target.value }))}
                  placeholder="请输入备注信息（可选）"
                  rows={3}
                  style={{ flex: 1 }}
                />
              </div>
            </>
          )}
        </div>
      </Modal>
      <Modal
        title="编辑数据"
        open={showEditModal}
        onOk={handleEditModalOk}
        onCancel={handleEditModalCancel}
        width={600}
        footer={[
          <Button key="back" onClick={handleEditModalCancel} icon={<CloseOutlined />}>取消</Button>,
          <Button key="submit" type="primary" onClick={handleEditModalOk} icon={<SaveOutlined />}>保存</Button>,
        ]}
      >
        <div style={{ padding: 8 }}>
          <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
            <label style={{ width: 100, fontWeight: 500 }}>模块</label>
            <Input
              value={editFormData.module}
              onChange={(e) => setEditFormData(prev => ({ ...prev, module: e.target.value }))}
              placeholder="请输入模块名称"
              style={{ flex: 1 }}
            />
          </div>
          <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
            <label style={{ width: 100, fontWeight: 500 }}>模块Owner</label>
            <Input
              value={editFormData.moduleOwner}
              onChange={(e) => setEditFormData(prev => ({ ...prev, moduleOwner: e.target.value }))}
              placeholder="请输入模块Owner（可选）"
              style={{ flex: 1 }}
            />
          </div>
          <div style={{ marginBottom: 12, display: 'flex' }}>
            <label style={{ width: 100, fontWeight: 500, alignSelf: 'flex-start', paddingTop: 4 }}>测试用例</label>
            <Input.TextArea
              value={editFormData.testCases}
              onChange={(e) => setEditFormData(prev => ({ ...prev, testCases: e.target.value }))}
              placeholder="请输入测试用例，每行一个（可选）"
              rows={3}
              style={{ flex: 1 }}
            />
          </div>
          {selectedVersion && selectedArchitecture && (
            <div>
              <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
                <label style={{ width: 100, fontWeight: 500 }}>是否支持</label>
                <Select
                  value={editFormData.isSupported === true ? '是' : editFormData.isSupported === false ? '否' : ''}
                  onChange={(value) => {
                    const isSupported = value === '是' ? true : value === '否' ? false : undefined;
                    setEditFormData(prev => ({
                      ...prev,
                      isSupported,
                      supportLevel: isSupported === false ? 'UNSUPPORTED' : (isSupported === true ? (prev.supportLevel === 'UNSUPPORTED' ? undefined : prev.supportLevel) : undefined),
                    }));
                  }}
                  placeholder="请选择是否支持（可选）"
                  style={{ flex: 1 }}
                >
                  <Select.Option value="是">是</Select.Option>
                  <Select.Option value="否">否</Select.Option>
                </Select>
              </div>
              <div style={{ marginBottom: 12, display: 'flex', alignItems: 'center' }}>
                <label style={{ width: 100, fontWeight: 500 }}>支持程度{editFormData.isSupported !== undefined && <span style={{ color: '#ff4d4f' }}>*</span>}</label>
                <Select
                  value={editFormData.supportLevel}
                  onChange={(value) => setEditFormData(prev => ({ ...prev, supportLevel: value as 'CONSISTENT' | 'DIFFERENT' | 'UNSUPPORTED' }))}
                  placeholder={editFormData.isSupported !== undefined ? '请选择支持程度' : '请选择支持程度（可选）'}
                  style={{ flex: 1 }}
                  disabled={editFormData.isSupported === false}
                >
                  {editFormData.isSupported === false ? (
                    <Select.Option value="UNSUPPORTED">不支持</Select.Option>
                  ) : editFormData.isSupported === true ? (
                    <>
                      <Select.Option value="CONSISTENT">与linux一致</Select.Option>
                      <Select.Option value="DIFFERENT">与linux有差异</Select.Option>
                    </>
                  ) : (
                    <>
                      <Select.Option value="CONSISTENT">与linux一致</Select.Option>
                      <Select.Option value="DIFFERENT">与linux有差异</Select.Option>
                      <Select.Option value="UNSUPPORTED">不支持</Select.Option>
                    </>
                  )}
                </Select>
              </div>
              <div style={{ marginBottom: 12, display: 'flex' }}>
                <label style={{ width: 100, fontWeight: 500, alignSelf: 'flex-start', paddingTop: 4 }}>差异描述{(editFormData.supportLevel === 'DIFFERENT' || editFormData.isSupported === false) && <span style={{ color: '#ff4d4f' }}>*</span>}</label>
                <Input.TextArea
                  value={editFormData.differenceDesc}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, differenceDesc: e.target.value }))}
                  placeholder={(editFormData.supportLevel === 'DIFFERENT' || editFormData.isSupported === false) ? '请输入差异描述' : '请输入差异描述（可选）'}
                  rows={2}
                  style={{ flex: 1 }}
                />
              </div>
              <div style={{ display: 'flex' }}>
                <label style={{ width: 100, fontWeight: 500, alignSelf: 'flex-start', paddingTop: 4 }}>备注</label>
                <Input.TextArea
                  value={editFormData.remark}
                  onChange={(e) => setEditFormData(prev => ({ ...prev, remark: e.target.value }))}
                  placeholder="请输入备注信息（可选）"
                  rows={3}
                  style={{ flex: 1 }}
                />
              </div>
            </div>
          )}
          {customFields.length > 0 && (
            <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid #f0f0f0' }}>
              <div style={{ marginBottom: 8, fontWeight: 500, color: '#666' }}>扩展字段</div>
              <div style={{ maxHeight: 200, overflowY: 'auto', paddingRight: 4 }}>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 16px' }}>
                  {customFields.map(field => (
                    <div key={field.id} style={{ display: 'flex', alignItems: 'center', width: 'calc(50% - 8px)', minWidth: 200 }}>
                      <label style={{ width: 80, flexShrink: 0, fontWeight: 400, fontSize: 13 }}>{field.fieldLabel}</label>
                      <Input
                        value={editFormData.customFields[field.id] || ''}
                        onChange={(e) => setEditFormData(prev => ({
                          ...prev,
                          customFields: { ...prev.customFields, [field.id]: e.target.value },
                        }))}
                        placeholder="可选"
                        style={{ flex: 1 }}
                        size="small"
                      />
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </Modal>
      <Modal
        title="测试用例详情"
        open={showTestCasesModal}
        onCancel={handleTestCasesModalCancel}
        width={500}
        footer={[
          <Button key="close" onClick={handleTestCasesModalCancel} icon={<CloseOutlined />}>关闭</Button>,
        ]}
      >
        <div style={{ padding: 8 }}>
          {currentTestCases.length > 0 ? (
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {currentTestCases.map((testCase, index) => (
                <li
                  key={index}
                  style={{
                    padding: '8px 12px',
                    borderBottom: '1px solid #f0f0f0',
                    fontSize: 14,
                    color: '#666',
                  }}
                >
                  <a
                    href={`https://codehub-y.huawei.com/HongMengOS/Test/hm-kcts/files?ref=master&filePath=${testCase}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ color: '#1890ff', textDecoration: 'none' }}
                    onMouseEnter={(e) => {
                      e.currentTarget.style.textDecoration = 'underline';
                    }}
                    onMouseLeave={(e) => {
                      e.currentTarget.style.textDecoration = 'none';
                    }}
                  >
                    {testCase}
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p style={{ textAlign: 'center', color: '#999' }}>暂无测试用例</p>
          )}
        </div>
      </Modal>

      <Modal
        title="跳过的数据详情"
        open={showSkippedModal}
        onCancel={() => setShowSkippedModal(false)}
        width={700}
        footer={[
          <Button key="close" onClick={() => setShowSkippedModal(false)} icon={<CloseOutlined />}>关闭</Button>,
        ]}
      >
        <div style={{ padding: 8 }}>
          <Table
            dataSource={skippedRows}
            rowKey="rowNumber"
            pagination={false}
            bordered
            columns={[
              {
                title: '行号',
                dataIndex: 'rowNumber',
                key: 'rowNumber',
                width: 80,
                align: 'center' as const,
              },
              {
                title: '跳过原因',
                dataIndex: 'reason',
                key: 'reason',
                width: 200,
                render: (text: string) => <span style={{ color: '#ff4d4f' }}>{text}</span>,
              },
              {
                title: '模块',
                dataIndex: ['data', 'module'],
                key: 'module',
                width: 120,
                render: (text: string) => text || '-',
              },
              {
                title: '系统调用号',
                dataIndex: ['data', 'syscallId'],
                key: 'syscallId',
                width: 120,
                render: (text: string) => text || '-',
              },
              {
                title: '系统调用',
                dataIndex: ['data', 'syscallName'],
                key: 'syscallName',
                width: 120,
                render: (text: string) => text || '-',
              },
              {
                title: '参数',
                dataIndex: ['data', 'parameter'],
                key: 'parameter',
                width: 120,
                render: (text: string) => text || '-',
              },
            ]}
          />
        </div>
      </Modal>
    </div>
  );
};