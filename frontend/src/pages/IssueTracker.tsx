import { useState, useRef, useEffect, useMemo } from 'react';
import { Button, message, Tag, Space, Upload, Select, Flex, Modal, Form, Input, DatePicker, Tooltip, Checkbox } from 'antd';
import { FileExcelOutlined, ExportOutlined, UnorderedListOutlined, EditOutlined, PlusOutlined, DeleteOutlined, DownOutlined, RightOutlined } from '@ant-design/icons';
import { ProTable } from '@ant-design/pro-components';
import type { ProColumns, ActionType } from '@ant-design/pro-components';
import dayjs, { Dayjs } from 'dayjs';
import * as XLSX from 'xlsx';
import issueService from '../services/issue.service';
import ProgressTooltip from '../components/ProgressTooltip';
import ProgressEditor from '../components/ProgressEditor';
import InlineDatePicker from '../components/InlineDatePicker';
import InlineDomainSelect from '../components/InlineDomainSelect';
import IssueGroupExpandContent from '../components/IssueGroupExpandContent';
import { useAuth } from '../contexts/AuthContext';
import Sider from 'antd/es/layout/Sider';

const tooltipStyles = `
  .issue-tooltip-content,
  .issue-tooltip-content * {
    color: #fff !important;
  }
  .issue-table-small .ant-table,
  .issue-table-small .ant-table-thead > tr > th,
  .issue-table-small .ant-table-tbody > tr > td {
    font-size: 12px !important;
  }
  .issue-table-small .ant-table-thead > tr > th {
    font-weight: 600 !important;
  }
  .issue-table-small .ant-table-thead > tr > th,
  .issue-table-small .ant-table-tbody > tr > td {
    padding: 2px 2px !important;
  }
  .issue-table-small .ant-table {
    cell-spacing: 0 !important;
    border-spacing: 0 !important;
  }
`;

interface Issue {
  id: string; // BigInt序列化为字符串
  issueNumber: string;
  description: string;
  source: string;
  domain: string;
  severity: string;
  tags: string[];
  status: string;
  versionId: number;
  version?: {
    id: number;
    version: string;
    versionType: string;
  };
  bVersion: string;
  assignee: {
    email: string;
    username: string;
    displayName?: string;
  };
  pl?: {
    email: string;
    username: string;
    displayName?: string;
  };
  xm?: {
    email: string;
    username: string;
    displayName?: string;
  };
  plannedResolutionTime: string | null;
  criticalType?: string;
  impactScope: string;
  rootCause: string;
  progress?: string;
  fourElements?: string;
  createdAt?: string;
  updatedAt?: string;
  parentNo?: string;
  affectedVersions: string[]; // 修改：影响版本数组（空数组表示未设置）
  family?: string; // 群组ID，指向IssueGroup.id (BigInt序列化为string)
  issueGroupWarnings?: Record<string, boolean>; // 版本预警状态映射 {versionName: isWarning}
}

interface Version {
  id: number;
  name: string;
  isActive: boolean;
}

const IssueTracker: React.FC = () => {
  const { user } = useAuth();
  const actionRef = useRef<ActionType>(null);
  const isFirstRender = useRef(true);
  const isFirstXMRender = useRef(true);
  const isFirstSeverityRender = useRef(true);
  const isFirstCriticalTypeRender = useRef(true);
  const isFirstPlRender = useRef(true);
  const isFirstDomainRender = useRef(true);
  const isFirstTagsRender = useRef(true);

  // 列显示状态管理
  const [columnsStateMap, setColumnsStateMap] = useState<Record<string, { show: boolean; fixed?: 'left' | 'right' }>>({
    issueNumber: { show: true, fixed: 'left' },
    description: { show: true },
    source: { show: true },
    domain: { show: true },
    severity: { show: false },
    tags: { show: false },
    status: { show: true },
    bVersion: { show: true },
    versionId: { show: false },
    assignee: { show: true },
    pl: { show: true },
    xm: { show: false },
    plannedResolutionTime: { show: true },
    criticalType: { show: false },
    impactScope: { show: false },
    progress: { show: true },
    fourElements: { show: false },
    rootCause: { show: false },
    parentNo: { show: false },
    createdAt: { show: false },
    updatedAt: { show: false },
    affectedVersions: { show: false }, // 新增：影响版本列，默认不展示
    action: { show: true, fixed: 'right' },
  });

  const columnsState = useMemo(() => ({
    value: columnsStateMap,
    onChange: (map: Record<string, { show: boolean; fixed?: 'left' | 'right' }>) => {
      setTimeout(() => setColumnsStateMap(map), 0);
    },
  }), [columnsStateMap]);

  // 使用ref存储最新的filter值,避免闭包陷阱
  const domainFilterRef = useRef<string[]>([]);

  // 从环境变量获取配置
  const dtsUrlPrefix = import.meta.env.VITE_DTS_URL_PREFIX || '';

  // 版本列表（从数据库获取）
  const [versions, setVersions] = useState<Version[]>([]);

  // 设置默认值
  const [selectedVersion, setSelectedVersion] = useState<(number | string)[]>([]);
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [versionSearchValue, setVersionSearchValue] = useState<string>('');

  // 筛选状态
  const [issueNumberFilter, setIssueNumberFilter] = useState<string[]>([]);
  const [domainFilter, setDomainFilter] = useState<string[]>([]);
  const [tagsFilter, setTagsFilter] = useState<string[]>([]);
  const [severityFilter, setSeverityFilter] = useState<string | undefined>(undefined);
  const [versionFilter, setVersionFilter] = useState<string[]>([]);
  const [bVersionFilter, setBVersionFilter] = useState<string[]>([]);
  const [assigneeFilter, setAssigneeFilter] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState<string[]>([]);
  const [xmFilter, setXMFilter] = useState<string | undefined>(undefined);
  const [criticalTypeFilter, setCriticalTypeFilter] = useState<string | undefined>(undefined);
  const [plFilter, setPlFilter] = useState<string[]>([]);
  const [affectedVersionsFilter, setAffectedVersionsFilter] = useState<string[]>([]);
  const [hideClosedFilter, setHideClosedFilter] = useState<boolean>(true); // 默认勾选，隐藏关闭的问题单

  // 筛选选项数据（从数据库获取）
  const [issueNumberOptions, setIssueNumberOptions] = useState<{ value: string; label: string }[]>([]);
  const [domainOptions, setDomainOptions] = useState<{ value: string; label: string }[]>([]);
  const [tagsOptions, setTagsOptions] = useState<{ value: string; label: string }[]>([]);
  const [severityOptions, setSeverityOptions] = useState<{ value: string; label: string }[]>([]);
  const [versionOptions, setVersionOptions] = useState<{ value: string; label: string }[]>([]);
  const [bVersionOptions, setBVersionOptions] = useState<{ value: string; label: string }[]>([]);
  const [assigneeOptions, setAssigneeOptions] = useState<{ value: string; label: string }[]>([]);
  const [statusOptions, setStatusOptions] = useState<{ value: string; label: string }[]>([]);
  const [xmOptions, setXMOptions] = useState<{ value: string; label: string }[]>([]);
  const [criticalTypeOptions, setCriticalTypeOptions] = useState<{ value: string; label: string }[]>([]);
  const [plOptions, setPlOptions] = useState<{ value: string; label: string }[]>([]);
  const [affectedVersionsOptions, setAffectedVersionsOptions] = useState<{ value: string; label: string }[]>([]);

  // 编辑弹框状态
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [editingIssue, setEditingIssue] = useState<Issue | null>(null);
  const [form] = Form.useForm();
  const [addForm] = Form.useForm();

  // 删除弹框状态
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deletingIssue, setDeletingIssue] = useState<Issue | null>(null);

  // 同步时间状态
  const [syncMessage, setSyncMessage] = useState<string | null>(null);

  // 进展刷新key,用于触发ProgressTooltip重新加载
  const [progressRefreshKey, setProgressRefreshKey] = useState(0);
  
  // 自定义展开状态管理
  const [expandedRowKeys, setExpandedRowKeys] = useState<React.Key[]>([]);

  // 获取版本列表
  useEffect(() => {
    const fetchVersions = async () => {
      try {
        const versionList = await issueService.getVersions();
        setVersions(versionList);
      } catch (error) {
        console.error('获取版本列表失败:', error);
      }
    };
    fetchVersions();
  }, []);

  // 获取筛选选项数据
  useEffect(() => {
    const fetchFilterOptions = async () => {
      
      try {
        // 从API获取领域列表
        const domains = await issueService.getDomains();
        const domainLabelMap: Record<string, string> = {
          'STORAGE': '存储',
          'PERFORMANCE': '性能',
          'STABILITY': '稳定性',
          'FUNCTION': '功能',
          'COMPATIBILITY': '兼容性',
          'RELIABILITY': '可靠性',
          'SECURITY': '安全',
          'OTHER': '其他',
        };
        setDomainOptions(
          domains.map(domain => ({
            value: domain,
            label: domainLabelMap[domain] || domain,
          }))
        );

        // 从API获取用户列表
        const versionIdForFilter = selectedVersion.length > 0 ? undefined : undefined;
        
        const users = await issueService.getUsers(versionIdForFilter);
        setAssigneeOptions(
          users.map(user => ({
            value: user.email,
            label: user.displayName || user.username || user.email,
          }))
        );

        const xmUsers = await issueService.getXMUsers(versionIdForFilter);
        setXMOptions(
          xmUsers.map(user => ({
            value: user.email,
            label: user.displayName || user.username || user.email,
          }))
        );

        // 设置关键问题标记选项（固定值）
        setCriticalTypeOptions([
          { value: 'PERFORMANCE_POWER', label: '性能功耗专项' },
          { value: 'TWO_D', label: '2D专项' },
          { value: 'STABILITY', label: '稳定性专项' },
        ]);

        // 从API获取标签列表
        const tags = await issueService.getTags();
        setTagsOptions(
          tags.map(tag => ({
            value: tag.name,
            label: tag.name,
          }))
        );

        // 从API获取问题单号列表
        const issueNumbers = await issueService.getIssueNumbers(versionIdForFilter);
        setIssueNumberOptions(
          issueNumbers.map(number => ({
            value: number,
            label: number,
          }))
        );

        const statuses = await issueService.getStatuses(versionIdForFilter);
        setStatusOptions(
          statuses.map(status => ({
            value: status,
            label: status,
          }))
        );

        const bVersions = await issueService.getBVersions(versionIdForFilter);
        setBVersionOptions(
          bVersions.map(version => ({
            value: version,
            label: version,
          }))
        );

        const plUsers = await issueService.getPLUsers(versionIdForFilter);
        setPlOptions(
          plUsers.map(user => ({
            value: user.email,
            label: user.displayName || user.username || user.email,
          }))
        );

        // 从API获取版本列表（从Version表获取所有激活的版本）
        const versions = await issueService.getVersions();
        setVersionOptions(
          versions.map(version => ({
            value: version.id.toString(),
            label: version.name,
          }))
        );

        // 从API获取影响版本列表
        const affectedVersions = await issueService.getAffectedVersions(versionIdForFilter);
        setAffectedVersionsOptions(
          affectedVersions.map(version => ({
            value: version,
            label: version,
          }))
        );
      } catch (error) {
        console.error('获取筛选选项失败:', error);
      }
    };

    fetchFilterOptions();
  }, [selectedVersion]); // 依赖selectedVersion，当选择的项目群变化时重新获取筛选选项

  // 监听selectedVersion变化，自动刷新表格
  useEffect(() => {
    actionRef.current?.reload();
  }, [selectedVersion]);

  // 获取同步时间
  useEffect(() => {
    const fetchSyncTime = async () => {
      try {
        const result = await issueService.getLastSyncTime();
        if (result && result.message) {
          setSyncMessage(result.message);
        }
      } catch (error) {
        console.error('获取同步时间失败:', error);
      }
    };
    fetchSyncTime();
  }, []);

  // 刷新同步时间的函数
  const refreshSyncTime = async () => {
    try {
      const result = await issueService.getLastSyncTime();
      if (result && result.message) {
        setSyncMessage(result.message);
      }
    } catch (error) {
      console.error('获取同步时间失败:', error);
    }
  };

  // 监听XM筛选变化
  useEffect(() => {
    if (isFirstXMRender.current) {
      isFirstXMRender.current = false;
      return;
    }
    actionRef.current?.reload();
  }, [xmFilter]);

  // 监听严重程度筛选变化
  useEffect(() => {
    if (isFirstSeverityRender.current) {
      isFirstSeverityRender.current = false;
      return;
    }
    actionRef.current?.reload();
  }, [severityFilter]);

  // 监听关键问题标记筛选变化
  useEffect(() => {
    if (isFirstCriticalTypeRender.current) {
      isFirstCriticalTypeRender.current = false;
      return;
    }
    actionRef.current?.reload();
  }, [criticalTypeFilter]);

  // 监听领域筛选变化
  useEffect(() => {
    if (isFirstDomainRender.current) {
      isFirstDomainRender.current = false;
      return;
    }
    actionRef.current?.reload();
  }, [domainFilter]);

  // 监听标签属性筛选变化
  useEffect(() => {
    if (isFirstTagsRender.current) {
      isFirstTagsRender.current = false;
      return;
    }
    actionRef.current?.reload();
  }, [tagsFilter]);


  const columns: ProColumns<Issue>[] = [
    {
      title: '问题单号',
      hideInTable: false,
      fixed: 'left',
      dataIndex: 'issueNumber',
      key: 'issueNumber',
      width: '9%',
      filteredValue: issueNumberFilter.length > 0 ? issueNumberFilter : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8, minWidth: 270 }}>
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
            style={{ width: '100%', marginBottom: 8 }}
            options={issueNumberOptions}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button
              onClick={() => {
                setIssueNumberFilter([]);
                clearFilters?.();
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
                setTimeout(() => {
                  actionRef.current?.reload();
                }, 0);
              }}
              size="small"
              style={{ width: 90 }}
            >
              确定
            </Button>
          </div>
        </div>
      ),
      render: (text: string) => {
        if (dtsUrlPrefix && text) {
          return (
            <a href={`${dtsUrlPrefix}/${text}`} target="_blank" rel="noopener noreferrer">
              {text}
            </a>
          );
        }
        return text;
      },
    },
    {
      title: '问题描述',
      hideInTable: false,
      dataIndex: 'description',
      key: 'description',
      width: '20%',
      ellipsis: {
        showTitle: false,
      },
      render: (text: string) => (
        <Tooltip
          title={<div className="issue-tooltip-content">{text}</div>}
          placement="topLeft"
          color="#1f1f1f"
          styles={{
            root: { maxWidth: 'min(400px, 90vw)' },
            container: {
              maxHeight: 'min(200px, 50vh)',
              overflow: 'auto',
              wordBreak: 'break-word'
            },
          }}
        >
          <span style={{ cursor: 'pointer' }}>{text}</span>
        </Tooltip>
      ),
    },
    {
      title: '问题来源',
      hideInTable: false,
      dataIndex: 'source',
      key: 'source',
      width: '4%',
      render: (text: string) => {
        const sourceLabelMap: Record<string, string> = {
          'SELF_RAISED': '自提单',
          'DOWNSTREAM': '下游单',
        };
        return sourceLabelMap[text] || text || '下游单';
      },
    },
    {
      title: '领域',
      hideInTable: false,
      dataIndex: 'domain',
      key: 'domain',
      width: '4%',
      render: (text: string, record: Issue) => (
        <InlineDomainSelect
          value={text}
          onSave={async (domains: string[]) => {
            await issueService.updateIssue(Number(record.id), {
              domain: domains[0],
            });
            actionRef.current?.reload();
          }}
        />
      ),
      filteredValue: domainFilter.length > 0 ? domainFilter : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8, minWidth: 270 }}>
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
            style={{ width: '100%', marginBottom: 8 }}
            options={domainOptions}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button
              onClick={() => {
                setDomainFilter([]);
                clearFilters?.();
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
                const values = selectedKeys as string[];
                domainFilterRef.current = values;
                setDomainFilter(values);
                confirm();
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
      hideInTable: false,
      dataIndex: 'severity',
      key: 'severity',
      width: '6%',
      filteredValue: severityFilter ? [severityFilter] : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8, minWidth: 270 }}>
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
            style={{ width: '100%', marginBottom: 8 }}
            options={severityOptions}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button
              onClick={() => {
                setSeverityFilter(undefined);
                clearFilters?.();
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
                setSeverityFilter((selectedKeys as string[])[0]);
                confirm();
                setTimeout(() => {
                  actionRef.current?.reload();
                }, 0);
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
          '致命': '#8B0000',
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
      hideInTable: false,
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
                setTimeout(() => {
                  actionRef.current?.reload();
                }, 0);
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
      hideInTable: false,
      dataIndex: 'status',
      key: 'status',
      width: '7%',
      filteredValue: statusFilter.length > 0 ? statusFilter : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8, minWidth: 270 }}>
          <Select
            placeholder="请选择状态"
            mode="multiple"
            allowClear
            showSearch
            filterOption={(input, option) =>
              (option?.label as string)?.toLowerCase().includes(input.toLowerCase())
            }
            maxTagCount="responsive"
            value={selectedKeys}
            onChange={(values) => setSelectedKeys(values)}
            style={{ width: '100%', marginBottom: 8 }}
            options={statusOptions}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button
              onClick={() => {
                setStatusFilter([]);
                clearFilters?.();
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
                setStatusFilter(selectedKeys as string[]);
                confirm();
                setTimeout(() => {
                  actionRef.current?.reload();
                }, 0);
              }}
              size="small"
              style={{ width: 90 }}
            >
              确定
            </Button>
          </div>
        </div>
      ),
      render: (status: string) => status || '-',
    },
    {
      title: 'B版本',
      hideInTable: false,
      dataIndex: 'bVersion',
      key: 'bVersion',
      width: '8%',
      filteredValue: bVersionFilter.length > 0 ? bVersionFilter : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Select
            placeholder="请选择B版本"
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
            options={bVersionOptions}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button
              onClick={() => {
                setBVersionFilter([]);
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
                setBVersionFilter(selectedKeys as string[]);
                confirm();
                setTimeout(() => {
                  actionRef.current?.reload();
                }, 0);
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
      title: '上层版本ID',
      hideInTable: false,
      dataIndex: 'versionId',
      key: 'versionId',
      width: '8%',
      render: (_: number, record: Issue) => record.version?.version || '-',
    },
    {
      title: '责任人',
      dataIndex: 'assignee',
      key: 'assignee',
      filteredValue: assigneeFilter.length > 0 ? assigneeFilter : null,
      onFilter: (value: any, record: any) => {
        return record.assignee?.email === value;
      },
      width: '4%',
      ellipsis: true,
      render: (assignee: any, record: any) => {
        // 优先显示assignee关联的User信息
        if (record.assignee && record.assignee.username) {
          return <span>{record.assignee.username}</span>;
        }
        // 如果assigneeId为空但assigneeName有值，显示assigneeName
        if (record.assigneeName) {
          return <span style={{ color: '#8c8c8c' }}>{record.assigneeName}</span>;
        }
        // 其他情况显示空
        return <span style={{ color: '#d9d9d9' }}>-</span>;
      },
    },
    {
      title: 'PL',
      hideInTable: false,
      dataIndex: 'pl',
      key: 'pl',
      width: '4%',
      filteredValue: plFilter.length > 0 ? plFilter : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
          <Select
            placeholder="请选择PL"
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
            options={plOptions}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button
              onClick={() => {
                setPlFilter([]);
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
                setPlFilter(selectedKeys as string[]);
                confirm();
                setTimeout(() => {
                  actionRef.current?.reload();
                }, 0);
              }}
              size="small"
              style={{ width: 90 }}
            >
              确定
            </Button>
          </div>
        </div>
      ),
      render: (pl: any) => pl?.displayName || pl?.username || pl?.email || '-',
    },
    {
      title: 'XM',
      hideInTable: false,
      dataIndex: 'xm',
      key: 'xm',
      width: '4%',
      render: (xm: any) => xm?.displayName || xm?.username || xm?.email || '-',
    },
    {
      title: '计划解决',
      hideInTable: false,
      dataIndex: 'plannedResolutionTime',
      key: 'plannedResolutionTime',
      sorter: true,
      width: '6%',
      render: (time: string | null, record: Issue) => (
        <InlineDatePicker
          value={time}
          onSave={async (newTime: string | null) => {
            await issueService.updateIssue(Number(record.id), {
              plannedResolutionTime: newTime,
            });
            actionRef.current?.reload();
          }}
        />
      ),
    },
    {
      title: '关键问题标记',
      hideInTable: false,
      dataIndex: 'criticalType',
      key: 'criticalType',
      width: '8%',
      render: (criticalType?: string) => {
        if (!criticalType) return null;
        const colorMap: Record<string, string> = {
          'PERFORMANCE_POWER': '#FA7F6F',
          'TWO_D': '#FFB347',
          'STABILITY': '#87CEEB',
        };
        const labelMap: Record<string, string> = {
          'PERFORMANCE_POWER': '性能功耗专项',
          'TWO_D': '2D专项',
          'STABILITY': '稳定性专项',
        };
        return (
          <Tag color={colorMap[criticalType] || '#82B0D2'} style={{ whiteSpace: 'normal', wordBreak: 'break-word' }}>
            {labelMap[criticalType] || criticalType}
          </Tag>
        );
      },
    },
    {
      title: '自提单影响和原因',
      hideInTable: false,
      dataIndex: 'impactScope',
      key: 'impactScope',
      width: '13%',
      ellipsis: {
        showTitle: false,
      },
      render: (text: string) => {
        if (!text || text.trim() === '') return '-';
        return (
          <Tooltip
            title={<div className="issue-tooltip-content">{text}</div>}
            placement="topLeft"
            color="#1f1f1f"
            styles={{
              root: { maxWidth: 'min(400px, 90vw)' },
            container: {
              maxHeight: 'min(200px, 50vh)',
              overflow: 'auto',
              wordBreak: 'break-word',
              backgroundColor: '#1f1f1f',
              color: '#fff',
            },
            }}
          >
            <span style={{ cursor: 'pointer' }}>{text}</span>
          </Tooltip>
        );
      },
    },
    {
      title: '影响版本',
      hideInTable: false,
      dataIndex: 'affectedVersions',
      key: 'affectedVersions',
      width: '10%',
      filteredValue: affectedVersionsFilter.length > 0 ? affectedVersionsFilter : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8, minWidth: 270 }}>
          <Select
            placeholder="请选择影响版本"
            mode="multiple"
            allowClear
            showSearch
            filterOption={(input, option) =>
              (option?.label as string)?.toLowerCase().includes(input.toLowerCase())
            }
            maxTagCount="responsive"
            value={selectedKeys}
            onChange={(values) => setSelectedKeys(values)}
            style={{ width: '100%', marginBottom: 8 }}
            options={affectedVersionsOptions}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button
              onClick={() => {
                setAffectedVersionsFilter([]);
                clearFilters?.();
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
                setAffectedVersionsFilter(selectedKeys as string[]);
                confirm();
                setTimeout(() => {
                  actionRef.current?.reload();
                }, 0);
              }}
              size="small"
              style={{ width: 90 }}
            >
              确定
            </Button>
          </div>
        </div>
      ),
      render: (versions: string[], record: Issue) => {
        const canExpand = versions && versions.length >= 2;
        const isExpanded = expandedRowKeys.includes(record.id);
        
        return (
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <div style={{ flex: 1 }}>
              {!versions || versions.length === 0 ? '-' : (
                <Space size={4} wrap>
                  {versions.map((v, index) => {
                    const isWarning = record.issueGroupWarnings?.[v] === true;
                    return (
                      <Tag key={index} color={isWarning ? 'error' : 'blue'}>
                        {v}
                      </Tag>
                    );
                  })}
                </Space>
              )}
            </div>
            {canExpand && (
              <Button
                type="text"
                size="small"
                icon={isExpanded ? <DownOutlined /> : <RightOutlined />}
                onClick={() => {
                  if (isExpanded) {
                    setExpandedRowKeys(expandedRowKeys.filter(key => key !== record.id));
                  } else {
                    setExpandedRowKeys([...expandedRowKeys, record.id]);
                  }
                }}
                style={{ padding: '0 4px' }}
              />
            )}
          </div>
        );
      },
    },
    {
      title: '问题进展',
      hideInTable: false,
      dataIndex: 'progress',
      key: 'progress',
      width: '16%',
      ellipsis: true,
      render: (text: string, record: Issue) => (
        <ProgressTooltip issueId={record.id} refreshKey={progressRefreshKey}>
          <ProgressEditor
            issueId={record.id}
            onSave={() => {
              setProgressRefreshKey(prev => prev + 1);
              actionRef.current?.reload();
            }}
          />
        </ProgressTooltip>
      ),
    },
    {
      title: '四要素',
      hideInTable: false,
      dataIndex: 'fourElements',
      key: 'fourElements',
      width: '10%',
      ellipsis: {
        showTitle: false,
      },
      render: (_: any, record: Issue) => {
        try {
          const text = record.fourElements;
          
          if (!text || text.trim() === '') {
            return '-';
          }
          
          return (
            <Tooltip
              title={<div className="issue-tooltip-content">{text}</div>}
              placement="topLeft"
              color="#1f1f1f"
              styles={{
                root: { maxWidth: 'min(400px, 90vw)' },
              container: {
                maxHeight: 'min(200px, 50vh)',
                overflow: 'auto',
                wordBreak: 'break-word',
                backgroundColor: '#1f1f1f',
                color: '#fff',
              },
              }}
            >
              <span style={{ cursor: 'pointer' }}>{text}</span>
            </Tooltip>
          );
        } catch (error) {
          console.error('四要素列渲染错误:', error);
          return '-';
        }
      },
    },
    {
      title: '根本原因',
      hideInTable: false,
      dataIndex: 'rootCause',
      key: 'rootCause',
      width: '10%',
      ellipsis: {
        showTitle: false,
      },
      render: (_: any, record: Issue) => {
        const text = record.rootCause;
        if (!text || text.trim() === '') return '-';
        return (
          <Tooltip
            title={<div className="issue-tooltip-content">{text}</div>}
            placement="topLeft"
            color="#1f1f1f"
            styles={{
              root: { maxWidth: 'min(400px, 90vw)' },
            container: {
              maxHeight: 'min(200px, 50vh)',
              overflow: 'auto',
              wordBreak: 'break-word',
              backgroundColor: '#1f1f1f',
              color: '#fff',
            },
            }}
          >
            <span style={{ cursor: 'pointer' }}>{text}</span>
          </Tooltip>
        );
      },
    },
    {
      title: '父问题单号',
      hideInTable: false,
      dataIndex: 'parentNo',
      key: 'parentNo',
      width: '10%',
      ellipsis: {
        showTitle: false,
      },
      render: (_: any, record: Issue) => {
        const text = record.parentNo;
        if (!text || text.trim() === '') return '-';
        return (
          <Tooltip
            title={<div className="issue-tooltip-content">{text}</div>}
            placement="topLeft"
            color="#1f1f1f"
            styles={{
              root: { maxWidth: 'min(300px, 80vw)' },
              container: {
                maxHeight: 'min(150px, 40vh)',
                overflow: 'auto',
                wordBreak: 'break-all',
                backgroundColor: '#1f1f1f',
                color: '#fff',
              },
            }}
          >
            <span style={{ cursor: 'pointer' }}>{text}</span>
          </Tooltip>
        );
      },
    },
    {
      title: '创建时间',
      hideInTable: false,
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: '10%',
      render: (time: string) => {
        if (!time) return '-';
        return dayjs(time).format('YYYY-MM-DD HH:mm:ss');
      },
    },
    {
      title: '更新时间',
      hideInTable: false,
      dataIndex: 'updatedAt',
      key: 'updatedAt',
      width: '10%',
      render: (time: string) => {
        if (!time) return '-';
        return dayjs(time).format('YYYY-MM-DD HH:mm:ss');
      },
    },
    {
      title: '操作',
      hideInTable: false,
      dataIndex: 'action',
      key: 'action',
      width: '6%',
      fixed: 'right',
      render: (_, record) => {
        // 检查删除权限：只有XM或管理员可以删除
        const canDelete = user?.role === 'ADMINISTRATOR' ||
                          user?.email === record.xm?.email;
        
        return (
          <Space>
            <Button
              type="link"
              icon={<EditOutlined />}
              onClick={() => handleEdit(record)}
            />
            {canDelete && (
              <Button
                type="link"
                icon={<DeleteOutlined />}
                onClick={() => handleDelete(record)}
                danger
              />
            )}
          </Space>
        );
      },
    },
  ];

  // 编辑处理
  const handleEdit = (issue: Issue) => {
    setEditingIssue(issue);
    form.setFieldsValue({
      description: issue.description,
      domain: issue.domain,
      severity: issue.severity,
      tags: issue.tags,
      status: issue.status,
      versionId: issue.versionId,
      bVersion: issue.bVersion,
      plannedResolutionTime: issue.plannedResolutionTime ? dayjs(issue.plannedResolutionTime) : undefined,
      criticalType: issue.criticalType,
      impactScope: issue.impactScope,
      rootCause: issue.rootCause,
      progress: issue.progress,
      fourElements: issue.fourElements,
    });
    setEditModalVisible(true);
  };

  // 保存编辑
  const handleSaveEdit = async () => {
    try {
      const values = await form.validateFields();
      if (!editingIssue) return;

      // 提取progress字段，不更新到Issue表
      const { progress, ...otherValues } = values;

      // 更新问题单其他字段
      await issueService.updateIssue(Number(editingIssue.id), {
        ...otherValues,
        plannedResolutionTime: otherValues.plannedResolutionTime ? otherValues.plannedResolutionTime.toISOString() : null,
      });

      // 如果进展字段有值，创建进展记录
      if (progress && progress.trim()) {
        await issueService.createProgress(Number(editingIssue.id), progress);
      }

      message.success('保存成功');
      setEditModalVisible(false);
      setEditingIssue(null);
      
      // 更新进展刷新key,触发ProgressTooltip重新加载
      setProgressRefreshKey(prev => prev + 1);
      
      // 确保状态更新后再刷新表格
      await new Promise(resolve => setTimeout(resolve, 50));
      actionRef.current?.reload();
    } catch (error) {
      message.error('保存失败');
    }
  };

  // 删除处理
  const handleDelete = (issue: Issue) => {
    setDeletingIssue(issue);
    setDeleteModalVisible(true);
  };

  // 确认删除
  const confirmDelete = async () => {
    if (!deletingIssue) return;
    try {
      await issueService.deleteIssue(Number(deletingIssue.id));
      message.success('删除成功');
      setDeleteModalVisible(false);
      setDeletingIssue(null);
      actionRef.current?.reload();
    } catch (error: any) {
      message.error(error.response?.data?.message || '删除失败');
    }
  };

  // 新增处理
  const handleAdd = () => {
    addForm.resetFields();
    setAddModalVisible(true);
  };

  // 保存新增
  const handleSaveAdd = async () => {
    try {
      const values = await addForm.validateFields();
      await issueService.createIssue({
        ...values,
        plannedResolutionTime: values.plannedResolutionTime.toISOString(),
      });
      message.success('新增成功');
      setAddModalVisible(false);
      actionRef.current?.reload();
    } catch (error: any) {
      message.error(error.response?.data?.message || '新增失败');
    }
  };

  // 导出
  const handleExport = async () => {
    try {
      // 如果有选中数据,直接导出选中数据
      if (selectedRowKeys.length > 0) {
        message.loading({ content: '正在导出选中数据...', key: 'export' });
        
        // 获取选中行的完整数据
        const selectedIssues = await Promise.all(
          selectedRowKeys.map(key => issueService.getIssueById(String(key)))
        );
        
        exportToExcel(selectedIssues, '问题单-选中数据');
        message.success({ content: `成功导出 ${selectedIssues.length} 条数据`, key: 'export' });
      } else {
        // 没有选中数据,弹框询问是否导出全部
        Modal.confirm({
          title: '导出确认',
          content: '是否导出此次查询全部结果?',
          okText: '确定',
          cancelText: '取消',
          onOk: async () => {
            message.loading({ content: '正在导出全部数据...', key: 'export' });
            
            // 查询所有数据(设置pageSize为10000)
            const versionIds = selectedVersion
              .filter(v => typeof v === 'number')
              .map(v => Number(v));
            
            const result = await issueService.queryIssues({
              versionId: undefined,
              pageSize: 10000,
              issueNumbers: issueNumberFilter.length > 0 ? issueNumberFilter : undefined,
              domains: domainFilterRef.current.length > 0 ? domainFilterRef.current : undefined,
              tags: tagsFilter.length > 0 ? tagsFilter : undefined,
              severities: severityFilter ? [severityFilter] : undefined,
              versions: versionIds.length > 0 
                ? versionIds.map(v => String(v)) 
                : (versionFilter.length > 0 ? versionFilter : undefined),
              bVersions: bVersionFilter.length > 0 ? bVersionFilter : undefined,
              assignees: assigneeFilter.length > 0 ? assigneeFilter : undefined,
              statuses: statusFilter.length > 0 ? statusFilter : undefined,
              xms: xmFilter ? [xmFilter] : undefined,
              pls: plFilter.length > 0 ? plFilter : undefined,
              criticalType: criticalTypeFilter,
              affectedVersions: affectedVersionsFilter.length > 0 ? affectedVersionsFilter : undefined,
              hideClosed: hideClosedFilter ? true : undefined,
            });
            
            exportToExcel(result.data, '问题单-全部数据');
            message.success({ content: `成功导出 ${result.total} 条数据`, key: 'export' });
          },
        });
      }
    } catch (error) {
      message.error({ content: '导出失败', key: 'export' });
      console.error('导出失败:', error);
    }
  };

  // 导出Excel函数
  const exportToExcel = (data: Issue[], filename: string) => {
    // 准备导出数据
    const exportData = data.map((item, index) => ({
      '序号': index + 1,
      '问题单号': item.issueNumber,
      '问题描述': item.description,
      '问题来源': item.source === 'SELF_RAISED' ? '自提单' : '下游单',
      '领域': item.domain,
      '严重程度': item.severity,
      '标签属性': item.tags?.join(', ') || '',
      '状态': item.status,
      'R版本': item.version?.version || '',
      'B版本': item.bVersion,
      '责任人': item.assignee?.displayName || item.assignee?.username || item.assignee?.email || '',
      'PL': item.pl?.displayName || item.pl?.username || item.pl?.email || '',
      'XM': item.xm?.displayName || item.xm?.username || item.xm?.email || '',
      '计划解决时间': (item.plannedResolutionTime && item.plannedResolutionTime !== 'null') 
        ? dayjs(item.plannedResolutionTime).format('YYYY-MM-DD') 
        : '',
      '关键问题标记': item.criticalType || '',
      '创建时间': item.createdAt ? dayjs(item.createdAt).format('YYYY-MM-DD HH:mm:ss') : '',
      '更新时间': item.updatedAt ? dayjs(item.updatedAt).format('YYYY-MM-DD HH:mm:ss') : '',
    }));

    // 创建工作表
    const worksheet = XLSX.utils.json_to_sheet(exportData);
    
    // 设置列宽
    worksheet['!cols'] = [
      { wch: 6 },   // 序号
      { wch: 15 },  // 问题单号
      { wch: 40 },  // 问题描述
      { wch: 15 },  // 领域
      { wch: 10 },  // 严重程度
      { wch: 20 },  // 标签属性
      { wch: 15 },  // 状态
      { wch: 15 },  // 版本
      { wch: 15 },  // 责任人
      { wch: 15 },  // PL
      { wch: 15 },  // XM
      { wch: 15 },  // 计划解决时间
      { wch: 15 },  // 关键问题标记
      { wch: 20 },  // 创建时间
      { wch: 20 },  // 更新时间
    ];

    // 创建工作簿
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, '问题单');

    // 导出文件
    const timestamp = dayjs().format('YYYY-MM-DD_HH-mm-ss');
    XLSX.writeFile(workbook, `${filename}_${timestamp}.xlsx`);
  };

  return (
    <div>
      <style>{tooltipStyles}</style>
      {/* 同步时间滚动显示 */}
      {syncMessage && (
        <div style={{
          overflow: 'hidden',
          whiteSpace: 'nowrap',
          marginBottom: 16,
          padding: '8px 16px',
          background: '#f0f0f0',
          borderRadius: 4,
          position: 'relative',
        }}>
          <div style={{
            display: 'inline-block',
            animation: 'marquee 20s linear infinite',
            color: '#006400',
            fontWeight: 500,
            fontSize: 14,
            paddingRight: '100%',
          }}>
            {syncMessage}
          </div>
          <style>{`
            @keyframes marquee {
              0% { transform: translateX(0); }
              100% { transform: translateX(-100%); }
            }
          `}</style>
        </div>
      )}

      <ProTable<Issue>
        columns={columns}
        actionRef={actionRef}
        rowKey="id"
        size="small"
        className="issue-table-small"
        columnsState={columnsState}
        expandable={{
          expandedRowKeys,
          onExpandedRowsChange: (keys) => setExpandedRowKeys(keys as React.Key[]),
          rowExpandable: (record: Issue) => 
            record.affectedVersions && record.affectedVersions.length >= 2,
          expandedRowRender: (record: Issue) => (
            <div style={{ padding: '12px 24px' }}>
              <IssueGroupExpandContent 
                family={record.family?.toString()} 
                onRefresh={() => actionRef.current?.reload()}
              />
            </div>
          ),
          showExpandColumn: false, // 隐藏左侧默认展开列
        }}
        headerTitle={
          <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
            <UnorderedListOutlined style={{ fontSize: 32, color: '#2563eb' }} />
            <span style={{ fontSize: 28, fontWeight: 700, letterSpacing: -0.5 }}>问题单</span>
          </div>
        }
        request={async (params) => {
          const { current, pageSize } = params;

          if (!selectedVersion) {
            return { data: [], total: 0, success: true };
          }

          try {
            const versionIds = selectedVersion
              .filter(v => typeof v === 'number')
              .map(v => Number(v));
            
            const result = await issueService.queryIssues({
              versionId: undefined,
              page: current,
              pageSize: pageSize,
              issueNumbers: issueNumberFilter.length > 0 ? issueNumberFilter : undefined,
              domains: domainFilterRef.current.length > 0 ? domainFilterRef.current : undefined,
              tags: tagsFilter.length > 0 ? tagsFilter : undefined,
              severities: severityFilter ? [severityFilter] : undefined,
              versions: versionIds.length > 0 
                ? versionIds.map(v => String(v)) 
                : (versionFilter.length > 0 ? versionFilter : undefined),
              bVersions: bVersionFilter.length > 0 ? bVersionFilter : undefined,
              assignees: assigneeFilter.length > 0 ? assigneeFilter : undefined,
              statuses: statusFilter.length > 0 ? statusFilter : undefined,
              xms: xmFilter ? [xmFilter] : undefined,
              pls: plFilter.length > 0 ? plFilter : undefined,
              criticalType: criticalTypeFilter,
              affectedVersions: affectedVersionsFilter.length > 0 ? affectedVersionsFilter : undefined,
              hideClosed: hideClosedFilter ? true : undefined,
            });

            refreshSyncTime();

            return {
              data: result.data,
              total: result.total,
              success: true,
            };
          } catch (error) {
            message.error('查询失败');
            return { data: [], total: 0, success: false };
          }
        }}
        rowSelection={{
          selectedRowKeys,
          onChange: (newSelectedRowKeys) => setSelectedRowKeys(newSelectedRowKeys),
          columnWidth: '3%',
          fixed: true,
        }}
        tableAlertRender={false}
        toolBarRender={() => [
          <Flex key="toolbar" gap="small" wrap="wrap" align="center">
            <Checkbox
              checked={hideClosedFilter}
              onChange={(e) => {
                setHideClosedFilter(e.target.checked);
                setTimeout(() => {
                  actionRef.current?.reload();
                }, 0);
              }}
              style={{ fontSize: 12 }}
            >
              <span style={{ fontSize: 12 }}>仅展示开启中问题单</span>
            </Checkbox>
            <Select
              placeholder="请选择项目群（可多选，空则展示全部）..."
              style={{ minWidth: 250 }}
              mode="multiple"
              allowClear
              showSearch
              filterOption={(input, option) =>
                (option?.label as string)?.toLowerCase().includes(input.toLowerCase())
              }
              maxTagCount="responsive"
              value={selectedVersion}
              onSearch={(value) => {
                setVersionSearchValue(value);
              }}
              dropdownRender={(menu) => (
                <div>
                  {menu}
                  {versionSearchValue && versionSearchValue.trim() !== '' && (
                    <div style={{ padding: '8px', borderTop: '1px solid #f0f0f0' }}>
                      <Button
                        type="link"
                        size="small"
                        onClick={() => {
                          const matchedVersions = versions
                            .filter(v => v.name.toLowerCase().includes(versionSearchValue.toLowerCase()))
                            .map(v => v.id);
                          if (matchedVersions.length > 0) {
                            const newValues = [...new Set([...selectedVersion, ...matchedVersions])];
                            setSelectedVersion(newValues);
                          }
                        }}
                        style={{ width: '100%', textAlign: 'left' }}
                      >
                        选中所有匹配项 ({versions.filter(v => v.name.toLowerCase().includes(versionSearchValue.toLowerCase())).length} 个)
                      </Button>
                    </div>
                  )}
                </div>
              )}
              onChange={(values) => {
                setSelectedVersion(values);
              }}
              options={versions.map(version => ({ label: version.name, value: version.id }))}
            />
            <Select
              placeholder="请选择XM..."
              style={{ minWidth: 150 }}
              allowClear
              showSearch
              filterOption={(input, option) =>
                (option?.label as string)?.toLowerCase().includes(input.toLowerCase())
              }
              value={xmFilter}
              onChange={(value) => setXMFilter(value)}
              options={xmOptions}
            />
            <Select
              placeholder="请选择严重程度..."
              style={{ minWidth: 150 }}
              allowClear
              value={severityFilter}
              onChange={(value) => setSeverityFilter(value)}
              options={[
                { label: '提示', value: 'HINT' },
                { label: '一般', value: 'GENERAL' },
                { label: '严重', value: 'SEVERE' },
                { label: '致命', value: 'FATAL' },
              ]}
            />
            <Select
              placeholder="请选择关键问题标记..."
              style={{ minWidth: 150 }}
              allowClear
              showSearch
              filterOption={(input, option) =>
                (option?.label as string)?.toLowerCase().includes(input.toLowerCase())
              }
              value={criticalTypeFilter}
              onChange={(value) => setCriticalTypeFilter(value)}
              options={criticalTypeOptions}
            />
            <Select
              placeholder="请选择标签属性..."
              style={{ minWidth: 150 }}
              mode="multiple"
              allowClear
              showSearch
              filterOption={(input, option) =>
                (option?.label as string)?.toLowerCase().includes(input.toLowerCase())
              }
              maxTagCount="responsive"
              value={tagsFilter}
              onChange={(value) => setTagsFilter(value)}
              options={tagsOptions}
            />
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={handleAdd}
              style={{ borderRadius: 6, backgroundColor: '#1890ff' }}
            >
              新增
            </Button>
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
        scroll={{ x: '100%', y: 'calc(100vh - 280px)' }}
      />

      {/* 编辑弹框 */}
      <Modal
        title="编辑问题单"
        open={editModalVisible}
        onCancel={() => setEditModalVisible(false)}
        footer={[
          <Button key="cancel" onClick={() => setEditModalVisible(false)}>
            取消
          </Button>,
          <Button key="save" type="primary" onClick={handleSaveEdit}>
            保存
          </Button>,
        ]}
        width={800}
        bodyStyle={{ maxHeight: '60vh', overflowY: 'auto' }}
      >
        <Form form={form} layout="vertical">
          <Form.Item label="问题单号">
            <Input value={editingIssue?.issueNumber} disabled />
          </Form.Item>
          <Form.Item label="责任人">
            <Input value={editingIssue?.assignee?.displayName || editingIssue?.assignee?.username} disabled />
          </Form.Item>
          <Form.Item label="PL">
            <Input value={editingIssue?.pl?.displayName || editingIssue?.pl?.username} disabled />
          </Form.Item>
          <Form.Item label="XM">
            <Input value={editingIssue?.xm?.displayName || editingIssue?.xm?.username} disabled />
          </Form.Item>
          <Form.Item label="R版本">
            <Input value={editingIssue?.version?.version} disabled />
          </Form.Item>
          <Form.Item label="B版本">
            <Input value={editingIssue?.bVersion} disabled />
          </Form.Item>
          <Form.Item name="description" label="问题描述" rules={[{ required: true }]}>
            <Input.TextArea rows={3} />
          </Form.Item>
          <Form.Item name="domain" label="领域" rules={[{ required: true }]}>
            <Select
              showSearch
              allowClear
              filterOption={(input, option) =>
                (option?.label as string)?.toLowerCase().includes(input.toLowerCase())
              }
              options={domainOptions}
            />
          </Form.Item>
          <Form.Item name="severity" label="严重程度" rules={[{ required: true }]}>
            <Select
              options={[
                { label: '提示', value: 'HINT' },
                { label: '一般', value: 'GENERAL' },
                { label: '严重', value: 'SEVERE' },
                { label: '致命', value: 'FATAL' },
              ]}
              allowClear
            />
          </Form.Item>
          <Form.Item name="tags" label="标签属性">
            <Select
              mode="multiple"
              allowClear
              showSearch
              filterOption={(input, option) =>
                (option?.label as string)?.toLowerCase().includes(input.toLowerCase())
              }
              options={tagsOptions}
            />
          </Form.Item>
          <Form.Item name="status" label="状态" rules={[{ required: true }]}>
            <Input />
          </Form.Item>
          <Form.Item name="plannedResolutionTime" label="计划解决时间">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="criticalType" label="关键问题标记">
            <Select
              options={[
                { value: 'PERFORMANCE_POWER', label: '性能功耗专项' },
                { value: 'TWO_D', label: '2D专项' },
                { value: 'STABILITY', label: '稳定性专项' },
              ]}
              allowClear
            />
          </Form.Item>
          <Form.Item name="impactScope" label="自提单影响和原因">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.Item name="rootCause" label="根本原因">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.Item name="progress" label="问题进展">
            <Input.TextArea rows={2} />
          </Form.Item>
          <Form.Item name="fourElements" label="四要素">
            <Input.TextArea rows={2} />
          </Form.Item>
        </Form>
      </Modal>

      {/* 删除确认对话框 */}
      <Modal
        title="确认删除"
        open={deleteModalVisible}
        onOk={confirmDelete}
        onCancel={() => {
          setDeleteModalVisible(false);
          setDeletingIssue(null);
        }}
        okText="确认"
        cancelText="取消"
        okButtonProps={{ danger: true }}
      >
        <p>确定要删除问题单 <strong>{deletingIssue?.issueNumber}</strong> 吗？</p>
        <p style={{ color: '#ff4d4f' }}>此操作不可恢复，请谨慎操作。</p>
      </Modal>

      {/* 新增问题单弹框 */}
      <Modal
        title="新增问题单"
        open={addModalVisible}
        onCancel={() => setAddModalVisible(false)}
        onOk={handleSaveAdd}
        okText="保存"
        cancelText="取消"
        width={600}
        style={{ top: 20 }}
        bodyStyle={{ 
          maxHeight: 'calc(100vh - 200px)', 
          overflowY: 'auto',
          paddingRight: '10px'
        }}
      >
        <Form form={addForm} layout="vertical">
          <Form.Item name="issueNumber" label="问题单号" rules={[{ required: true, message: '请输入问题单号' }]}>
            <Input placeholder="请输入问题单号" />
          </Form.Item>
          <Form.Item name="description" label="问题描述" rules={[{ required: true, message: '请输入问题描述' }]}>
            <Input.TextArea rows={3} placeholder="请输入问题描述" />
          </Form.Item>
          <Form.Item name="domain" label="领域" rules={[{ required: true, message: '请选择领域' }]}>
            <Select
              showSearch
              allowClear
              placeholder="请选择领域"
              filterOption={(input, option) =>
                (option?.label as string)?.toLowerCase().includes(input.toLowerCase())
              }
              options={domainOptions}
            />
          </Form.Item>
          <Form.Item name="versionId" label="R版本" rules={[{ required: true, message: '请选择R版本' }]}>
            <Select
              showSearch
              allowClear
              placeholder="请选择R版本"
              filterOption={(input, option) =>
                (option?.label as string)?.toLowerCase().includes(input.toLowerCase())
              }
              options={versions.map(v => ({ label: v.name, value: v.id }))}
            />
          </Form.Item>
          <Form.Item name="bVersion" label="B版本" rules={[{ required: true, message: '请输入B版本' }]}>
            <Input placeholder="请输入B版本" />
          </Form.Item>
          <Form.Item name="assigneeId" label="责任人" rules={[{ required: true, message: '请选择责任人' }]}>
            <Select
              showSearch
              allowClear
              placeholder="请选择责任人"
              filterOption={(input, option) =>
                (option?.label as string)?.toLowerCase().includes(input.toLowerCase())
              }
              options={assigneeOptions}
            />
          </Form.Item>
          <Form.Item name="plannedResolutionTime" label="计划解决时间" rules={[{ required: true, message: '请选择计划解决时间' }]}>
            <DatePicker placement='topRight' style={{ width: '100%' }} />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default IssueTracker;
