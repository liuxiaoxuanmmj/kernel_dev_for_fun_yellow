import { useState, useRef, useEffect } from 'react';
import { Button, message, Tag, Space, Upload, Select, Flex, Modal, Form, Input, DatePicker } from 'antd';
import { SyncOutlined, FileExcelOutlined, ExportOutlined, UnorderedListOutlined, EditOutlined } from '@ant-design/icons';
import { ProTable } from '@ant-design/pro-components';
import type { ProColumns, ActionType } from '@ant-design/pro-components';
import dayjs, { Dayjs } from 'dayjs';
import issueService from '../services/issue.service';

interface Issue {
  id: number;
  issueNumber: string;
  description: string;
  domain: string;
  severity: string;
  tags: string[];
  status: string;
  version: string;
  assignee: {
    email: string;
    username: string;
    displayName?: string;
  };
  pl: {
    email: string;
    username: string;
    displayName?: string;
  };
  xm: {
    email: string;
    username: string;
    displayName?: string;
  };
  plannedResolutionTime: string;
  criticalType?: string;
  impactScope: string;
  rootCause: string;
  progress?: string;
  parentNo?: string;
}

interface Version {
  id: number;
  name: string;
}

const IssueTracker: React.FC = () => {
  const actionRef = useRef<ActionType>(null);
  const isFirstRender = useRef(true);
  const isFirstXMRender = useRef(true);
  const isFirstSeverityRender = useRef(true);
  const isFirstCriticalTypeRender = useRef(true);
  const isFirstPlRender = useRef(true);
  const isFirstDomainRender = useRef(true);

  // 使用ref存储最新的filter值,避免闭包陷阱
  const domainFilterRef = useRef<string[]>([]);

  // 从环境变量获取配置
  const dtsUrlPrefix = import.meta.env.VITE_DTS_URL_PREFIX || '';
  const parsedVersions = JSON.parse(import.meta.env.VITE_DTS_PROJECT_ID_MAP || '[]');
  const versions: Version[] = Array.isArray(parsedVersions) ? parsedVersions.map((v: any) => ({
    id: Number(v.id),
    name: String(v.name)
  })) : [];

  // 设置默认值
  const [selectedVersion, setSelectedVersion] = useState<number | undefined>(
    versions.length > 0 ? versions[0].id : undefined
  );
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);

  // 筛选状态
  const [issueNumberFilter, setIssueNumberFilter] = useState<string[]>([]);
  const [domainFilter, setDomainFilter] = useState<string[]>([]);
  const [tagsFilter, setTagsFilter] = useState<string[]>([]);
  const [severityFilter, setSeverityFilter] = useState<string | undefined>(undefined);
  const [versionFilter, setVersionFilter] = useState<string[]>([]);
  const [assigneeFilter, setAssigneeFilter] = useState<string[]>([]);
  const [statusFilter, setStatusFilter] = useState<string[]>([]);
  const [xmFilter, setXMFilter] = useState<string | undefined>(undefined);
  const [criticalTypeFilter, setCriticalTypeFilter] = useState<string | undefined>(undefined);
  const [plFilter, setPlFilter] = useState<string[]>([]);

  // 筛选选项数据（从数据库获取）
  const [issueNumberOptions, setIssueNumberOptions] = useState<{ value: string; label: string }[]>([]);
  const [domainOptions, setDomainOptions] = useState<{ value: string; label: string }[]>([]);
  const [tagsOptions, setTagsOptions] = useState<{ value: string; label: string }[]>([]);
  const [severityOptions, setSeverityOptions] = useState<{ value: string; label: string }[]>([]);
  const [versionOptions, setVersionOptions] = useState<{ value: string; label: string }[]>([]);
  const [assigneeOptions, setAssigneeOptions] = useState<{ value: string; label: string }[]>([]);
  const [statusOptions, setStatusOptions] = useState<{ value: string; label: string }[]>([]);
  const [xmOptions, setXMOptions] = useState<{ value: string; label: string }[]>([]);
  const [criticalTypeOptions, setCriticalTypeOptions] = useState<{ value: string; label: string }[]>([]);
  const [plOptions, setPlOptions] = useState<{ value: string; label: string }[]>([]);

  // 编辑弹框状态
  const [editModalVisible, setEditModalVisible] = useState(false);
  const [editingIssue, setEditingIssue] = useState<Issue | null>(null);
  const [form] = Form.useForm();

  // 获取筛选选项数据
  useEffect(() => {
    const fetchFilterOptions = async () => {
      if (!selectedVersion) return;

      try {
        // 获取问题单数据
        const result = await issueService.queryIssues({
          versionId: selectedVersion,
          pageSize: 10000,
        });

        const issues = result.data;

        // 生成筛选选项
        setIssueNumberOptions(
          Array.from(new Set(issues.map(issue => issue.issueNumber))).map(num => ({
            value: num,
            label: num,
          }))
        );

        setDomainOptions(
          Array.from(new Set(issues.map(issue => issue.domain))).map(domain => ({
            value: domain,
            label: domain,
          }))
        );

        setSeverityOptions(
          Array.from(new Set(issues.map(issue => issue.severity))).map(severity => ({
            value: severity,
            label: severity,
          }))
        );

        setVersionOptions(
          Array.from(new Set(issues.map(issue => issue.version))).map(version => ({
            value: version,
            label: version,
          }))
        );

        setAssigneeOptions(
          Array.from(new Set(issues.map(issue => issue.assignee.email))).map(email => {
            const user = issues.find(i => i.assignee.email === email)?.assignee;
            return {
              value: email,
              label: user?.displayName || user?.username || email,
            };
          })
        );

        setStatusOptions(
          Array.from(new Set(issues.map(issue => issue.status))).map(status => ({
            value: status,
            label: status,
          }))
        );

        // 设置XM选项（从Issue数据中获取去重集合）
        setXMOptions(
          Array.from(new Set(issues.map(issue => issue.xm.email))).map(email => {
            const user = issues.find(i => i.xm.email === email)?.xm;
            return {
              value: email,
              label: user?.displayName || user?.username || email,
            };
          })
        );

        // 设置PL选项（从Issue数据中获取去重集合）
        setPlOptions(
          Array.from(new Set(issues.map(issue => issue.pl.email))).map(email => {
            const user = issues.find(i => i.pl.email === email)?.pl;
            return {
              value: email,
              label: user?.displayName || user?.username || email,
            };
          })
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
      } catch (error) {
        console.error('获取筛选选项失败:', error);
      }
    };

    fetchFilterOptions();
  }, [selectedVersion]);

  // 监听selectedVersion变化，自动刷新表格
  useEffect(() => {
    if (selectedVersion) {
      actionRef.current?.reload();
    }
  }, [selectedVersion]);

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


  const columns: ProColumns<Issue>[] = [
    {
      title: '问题单号',
      hideInTable: false,
      fixed: 'left',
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
      ellipsis: true,
      width: '12%',
    },
    {
      title: '领域',
      hideInTable: false,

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
                // 同时更新state和ref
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
      hideInTable: true,

      dataIndex: 'severity',
      key: 'severity',
      width: '8%',
      filteredValue: severityFilter ? [severityFilter] : null,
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
                setSeverityFilter(undefined);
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
      width: '8%',
      filteredValue: statusFilter.length > 0 ? statusFilter : null,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: any) => (
        <div style={{ padding: 8 }}>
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
            style={{ width: 250, marginBottom: 8 }}
            options={statusOptions}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', gap: 8 }}>
            <Button
              onClick={() => {
                setStatusFilter([]);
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
      render: (status: string) => (
        <Tag color="green" style={{ whiteSpace: 'normal', wordBreak: 'break-word' }}>
          {status}
        </Tag>
      ),
    },
    {
      title: '版本',
      hideInTable: false,

      dataIndex: 'version',
      key: 'version',
      width: '8%',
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
      title: '责任人',
      hideInTable: false,

      dataIndex: 'assignee',
      key: 'assignee',
      width: '6%',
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
      render: (assignee: any) => assignee?.displayName || assignee?.username || assignee?.email || '-',
    },
    {
      title: 'PL',
      hideInTable: false,

      dataIndex: 'pl',
      key: 'pl',
      width: '6%',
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
      width: '6%',
      render: (xm: any) => xm?.displayName || xm?.username || xm?.email || '-',
    },
    {
      title: '计划解决时间',
      hideInTable: false,

      dataIndex: 'plannedResolutionTime',
      key: 'plannedResolutionTime',
      sorter: true,
      width: '9%',
      render: (time: string) => {
        if (!time) return '-';
        return dayjs(time).format('YYYY-MM-DD');
      },
    },
    {
      title: '关键问题标记',
      hideInTable: true,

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
      hideInTable: true,

      dataIndex: 'impactScope',
      key: 'impactScope',
      ellipsis: true,
      width: '13%',
    },
    {
      title: '问题进展',
      hideInTable: false,

      dataIndex: 'progress',
      key: 'progress',
      width: '9%',
      ellipsis: true,
    },
    {
      title: '根本原因',
      hideInTable: true,

      dataIndex: 'rootCause',
      key: 'rootCause',
      width: '13%',
      ellipsis: true,
    },
    {
      title: '父问题单号',
      hideInTable: true,

      dataIndex: 'parentNo',
      key: 'parentNo',
      width: '10%',
      ellipsis: true,
    },
    {
      title: '创建时间',
      hideInTable: true,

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
      hideInTable: true,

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
      render: (_, record) => (
        <Button
          type="link"
          icon={<EditOutlined />}
          onClick={() => handleEdit(record)}
        >
          编辑
        </Button>
      ),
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
      version: issue.version,
      plannedResolutionTime: dayjs(issue.plannedResolutionTime),
      criticalType: issue.criticalType,
      impactScope: issue.impactScope,
      rootCause: issue.rootCause,
      progress: issue.progress,
    });
    setEditModalVisible(true);
  };

  // 保存编辑
  const handleSaveEdit = async () => {
    try {
      const values = await form.validateFields();
      if (!editingIssue) return;

      await issueService.updateIssue(editingIssue.id, {
        ...values,
        plannedResolutionTime: values.plannedResolutionTime?.toISOString(),
      });

      message.success('保存成功');
      setEditModalVisible(false);
      actionRef.current?.reload();
    } catch (error) {
      message.error('保存失败');
    }
  };

  // 同步更新
  const handleSync = async () => {
    if (!selectedVersion) {
      message.warning('请选择项目群');
      return;
    }

    try {
      message.loading({ content: '正在从DTS同步数据...', key: 'sync' });

      // 计算半年时间范围
      const now = dayjs();
      const halfYearAgo = now.subtract(6, 'month');
      const startTime = halfYearAgo.valueOf();
      const endTime = now.valueOf();

      // 调用DTS API获取数据
      const dtsService = (await import('../services/dts.service')).default;
      const response = await dtsService.queryIssues({
        productId: selectedVersion,
        startTime,
        endTime,
      });

      message.success({ content: `同步成功，共获取 ${response.total} 条数据`, key: 'sync' });
      actionRef.current?.reload();
    } catch (error: unknown) {
      console.error('同步失败:', error);
      const errorMessage = error instanceof Error ? error.message : '同步失败';
      message.error({ content: errorMessage, key: 'sync' });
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

          if (!selectedVersion) {
            return { data: [], total: 0, success: true };
          }

          try {
            const result = await issueService.queryIssues({
              versionId: selectedVersion,
              page: current,
              pageSize: pageSize,
              issueNumbers: issueNumberFilter.length > 0 ? issueNumberFilter : undefined,
              domains: domainFilterRef.current.length > 0 ? domainFilterRef.current : undefined,
              tags: tagsFilter.length > 0 ? tagsFilter : undefined,
              severities: severityFilter ? [severityFilter] : undefined,
              versions: versionFilter.length > 0 ? versionFilter : undefined,
              assignees: assigneeFilter.length > 0 ? assigneeFilter : undefined,
              statuses: statusFilter.length > 0 ? statusFilter : undefined,
              xms: xmFilter ? [xmFilter] : undefined,
              pls: plFilter.length > 0 ? plFilter : undefined,
              criticalType: criticalTypeFilter,
            });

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
        }}
        tableAlertRender={false}
        toolBarRender={() => [
          <Flex key="toolbar" gap="small" wrap="wrap" align="center">
            <Select
              placeholder="请选择项目群..."
              style={{ minWidth: 150 }}
              value={selectedVersion}
              onChange={(value) => {
                setSelectedVersion(value);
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
            <Button
              icon={<SyncOutlined />}
              onClick={handleSync}
              disabled={!selectedVersion}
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
        scroll={{ x: 'max-content' }}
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
          <Form.Item label="版本">
            <Input value={editingIssue?.version} disabled />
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
          <Form.Item name="plannedResolutionTime" label="计划解决时间" rules={[{ required: true }]}>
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
        </Form>
      </Modal>
    </div>
  );
};

export default IssueTracker;
