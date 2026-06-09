import React, { useState, useRef, useEffect, useCallback } from 'react';
import { Tag, Button, Modal, Form, Input, DatePicker, Select, App, Tooltip, Tabs, Space, Checkbox, Table, Row, Col, Card, Statistic, Popover } from 'antd';
import { PlusOutlined, SearchOutlined, CloseOutlined, DatabaseOutlined, BarChartOutlined, EditOutlined, SaveOutlined, ClockCircleOutlined, SettingOutlined, DownOutlined, RightOutlined, ReloadOutlined } from '@ant-design/icons';
import type { ColumnType } from 'antd/es/table';
import type { FilterDropdownProps } from 'antd/es/table/interface';
import { Resizable } from 'react-resizable';
import dayjs from 'dayjs';
import innerIssueService, { InnerIssueItem } from '../services/inner-issue.service';
import { usersService } from '../services/users.service';
import api from '../services/api';
import type { User } from '../types';
import { useAuth } from '../contexts/AuthContext';
import ReactECharts from 'echarts-for-react';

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

const { Option } = Select;

const InnerIssuePage: React.FC = () => {
  const { message } = App.useApp();
  const { user: currentUser } = useAuth();
  const [form] = Form.useForm();
  const [createForm] = Form.useForm();
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [createModalVisible, setCreateModalVisible] = useState(false);
  const [selectedRecord, setSelectedRecord] = useState<InnerIssueItem | null>(null);
  const [users, setUsers] = useState<User[]>([]);
  const [activeTabKey, setActiveTabKey] = useState('related');
  const [innerIssueData, setInnerIssueData] = useState<InnerIssueItem[]>([]);
  const [myIssueData, setMyIssueData] = useState<InnerIssueItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [myLoading, setMyLoading] = useState(false);
  const [pagination, setPagination] = useState({ current: 1, pageSize: 20, total: 0 });
  const [myPagination, setMyPagination] = useState({ current: 1, pageSize: 20, total: 0 });
  const [filters, setFilters] = useState<Record<string, string>>({});
  const [myFilters, setMyFilters] = useState<Record<string, string>>({});
  const [selectedIssueCategory, setSelectedIssueCategory] = useState<string | null>(null);
  
  const issueCategoryKeywords: Record<string, string[]> = {
    'L1': [
      '发现fsck问题',
      '发现db一致性问题',
      '发现数据一致性问题',
      '发现fsck问题(ext4)'
    ],
    'L2': [
      '发现hisi_logs异常'
    ],
    'L3': [
      '环境准备异常',
      '一般性异常',
      '设备侧异常',
      '主动退出类异常',
      '功能用例执行失败'
    ]
  };
  
  const defaultColumnWidths: Record<string, number> = {
    'checkbox': 50,
    'sn': 120,
    'issueType': 100,
    'issueAbstract': 200,
    'handlerName': 100,
    'status': 100,
    'version': 100,
    'module': 100,
    'createdAt': 150,
    'updatedAt': 150,
    'action': 80,
    'log': 200,
    'expectedTime': 100,
    'relatedUrl': 100,
    'remark': 120,
  };
  const [columnWidths, setColumnWidths] = useState<Record<string, number>>(defaultColumnWidths);
  
  const handleResize = useCallback((key: string) => {
    return (_e: React.SyntheticEvent, data: { size: { width: number } }) => {
      setColumnWidths(prev => ({ ...prev, [key]: data.size.width }));
    };
  }, []);
  
  const allTableRef = useRef<any>(null);
  const myTableRef = useRef<any>(null);
  const [statistics, setStatistics] = useState({
    totalCount: 0,
    processedCount: 0,
    pendingCount: 0,
    issueTypeStats: {} as Record<string, number>,
    weekCount: 0,
    relatedUrlStats: {} as Record<string, number>,
    versionStats: {} as Record<string, number>,
    deviceTypeStats: {} as Record<string, number>,
  });
  const [showFullStatsModal, setShowFullStatsModal] = useState(false);
  const [fullStatsType, setFullStatsType] = useState('');
  const [fullStatsData, setFullStatsData] = useState<{ name: string; value: number }[]>([]);
  const [fullStatsTitle, setFullStatsTitle] = useState('');
  const [selectedRowKeys, setSelectedRowKeys] = useState<React.Key[]>([]);
  const [hiddenColumns, setHiddenColumns] = useState<string[]>(() => {
    // 四张表新增字段默认隐藏的键列表
    const newTableKeys = [
      'btr_startTime', 'btr_testTime', 'btr_poweroffTimes', 'btr_result', 'btr_conclusion', 'btr_issueType', 'btr_dts', 'btr_module',
      'tc_name', 'tc_suiteName', 'tc_prefix', 'tc_description', 'tc_cidaId', 'tc_level', 'tc_location', 'tc_timeout', 'tc_owner', 'tc_auto', 'tc_syncAt', 'tc_testType', 'tc_command', 'tc_commandArgs', 'tc_createdAt', 'tc_updatedAt',
      'dv_executor', 'dv_status', 'dv_assetCode', 'dv_deviceName', 'dv_deviceModel', 'dv_cpu', 'dv_ram', 'dv_rom', 'dv_storageDevice', 'dv_ohosVersion', 'dv_internalVersion', 'dv_batteryLevel', 'dv_remark', 'dv_createdAt', 'dv_updatedAt',
      'ts_taskId', 'ts_taskName', 'ts_versionAlias', 'ts_versionType', 'ts_creatorId', 'ts_creatorName', 'ts_createdBy', 'ts_taskSource', 'ts_scheduleDate', 'ts_status', 'ts_message', 'ts_isLocal', 'ts_testType', 'ts_startedAt', 'ts_constructionId', 'ts_flashVersion', 'ts_logLink',
      'updatedAt',
    ];
    const saved = localStorage.getItem('inner_issue_hidden_columns');
    if (saved) {
      const savedArr = JSON.parse(saved) as string[];
      // 确保旧数据中缺失的新表字段也默认隐藏
      const merged = [...savedArr, ...newTableKeys.filter(k => !savedArr.includes(k))];
      localStorage.setItem('inner_issue_hidden_columns', JSON.stringify(merged));
      return merged;
    }
    return newTableKeys;
  });
  const [isBatchEditModalVisible, setIsBatchEditModalVisible] = useState(false);
  const [batchFormData, setBatchFormData] = useState({
    handlerName: '',
    status: '',
    remark: '',
    expectedTime: '',
    relatedUrl: '',
  });
  const searchInput = useRef<any>(null);

  useEffect(() => {
    fetchUsers();
  }, []);

  useEffect(() => {
    if (activeTabKey === 'all') {
      fetchData({});
    } else if (activeTabKey === 'related') {
      fetchMyData();
    } else if (activeTabKey === 'statistics') {
      fetchStatistics();
    }
  }, [activeTabKey]);

  const fetchUsers = async () => {
    try {
      const response = await usersService.getAll({ pageSize: 1000 });
      setUsers(response.data);
    } catch (error) {
      console.error('获取用户列表失败:', error);
    }
  };

  const fetchData = async (searchFilters?: Record<string, string>, paginationParams?: { current: number; pageSize: number }, category?: string | null) => {
    setLoading(true);
    try {
      const activeFilters = searchFilters !== undefined ? searchFilters : filters;
      const activePagination = paginationParams || { current: pagination.current, pageSize: pagination.pageSize };
      const activeCategory = category !== undefined ? category : selectedIssueCategory;
      const params: Record<string, any> = {
        page: activePagination.current,
        pageSize: activePagination.pageSize,
      };
      
      Object.keys(activeFilters).forEach(key => {
        if (activeFilters[key]) {
          params[key] = activeFilters[key];
        }
      });

      let response = await innerIssueService.query(params);
      let filteredData = response.data;
      
      if (activeCategory) {
        const keywords = issueCategoryKeywords[activeCategory] || [];
        filteredData = filteredData.filter(item => {
          const trackings = item.innerIssueTrackings || [];
          return trackings.some(tracking => {
            const issueAbstract = tracking.issueAbstract || '';
            return keywords.some(keyword => issueAbstract.includes(keyword));
          });
        });
      }
      
      setInnerIssueData(filteredData);
      setPagination(prev => ({ ...prev, total: filteredData.length }));
    } catch (error) {
      console.error('获取一致性问题列表失败:', error);
      setInnerIssueData([]);
    } finally {
      setLoading(false);
    }
  };

  const fetchMyData = async (paginationParams?: { current: number; pageSize: number }) => {
    if (!currentUser) return;
    setMyLoading(true);
    try {
      const activePagination = paginationParams || { current: myPagination.current, pageSize: myPagination.pageSize };
      const params: Record<string, any> = {
        page: activePagination.current,
        pageSize: activePagination.pageSize,
        handlerName: currentUser.username,
        status: 'PENDING',
      };
      
      Object.keys(myFilters).forEach(key => {
        if (myFilters[key]) {
          params[key] = myFilters[key];
        }
      });

      const response = await innerIssueService.query(params);
      setMyIssueData(response.data);
      setMyPagination(prev => ({ ...prev, total: response.total }));
    } catch (error) {
      console.error('获取待处理问题列表失败:', error);
      setMyIssueData([]);
    } finally {
      setMyLoading(false);
    }
  };

  const fetchStatistics = async () => {
    try {
      const response = await innerIssueService.query({ page: 1, pageSize: 10000 });
      const allData = response.data;
      
      const now = dayjs();
      const weekAgo = now.subtract(7, 'day');
      
      const stats = {
        totalCount: allData.length,
        processedCount: allData.filter(item => {
          const tracking = item.innerIssueTrackings?.[0];
          return tracking?.status === 'PROCESSED';
        }).length,
        pendingCount: allData.filter(item => {
          const tracking = item.innerIssueTrackings?.[0];
          return tracking?.status === 'PENDING';
        }).length,
        issueTypeStats: allData.reduce((acc, item) => {
          const type = item.issueType || '未分类';
          acc[type] = (acc[type] || 0) + 1;
          return acc;
        }, {} as Record<string, number>),
        weekCount: allData.filter(item => {
          const tracking = item.innerIssueTrackings?.[0];
          if (tracking?.expectedTime) {
            const expectedDate = dayjs(tracking.expectedTime);
            return expectedDate.isAfter(weekAgo);
          }
          return false;
        }).length,
        relatedUrlStats: allData.reduce((acc, item) => {
          const relatedUrl = item.innerIssueTrackings?.[0]?.relatedUrl || '未设置';
          acc[relatedUrl] = (acc[relatedUrl] || 0) + 1;
          return acc;
        }, {} as Record<string, number>),
        versionStats: allData.reduce((acc, item) => {
          const version = item.version || '未知版本';
          acc[version] = (acc[version] || 0) + 1;
          return acc;
        }, {} as Record<string, number>),
        deviceTypeStats: allData.reduce((acc, item) => {
          const deviceType = item.deviceType || '未知设备类型';
          acc[deviceType] = (acc[deviceType] || 0) + 1;
          return acc;
        }, {} as Record<string, number>),
      };
      
      setStatistics(stats);
    } catch (error) {
      console.error('获取统计数据失败:', error);
    }
  };

  const handleJumpToDetail = (filterType: string, filterValue: string) => {
    const newFilters = { [filterType]: filterValue };
    setFilters(newFilters);
    setActiveTabKey('all');
    setPagination(prev => ({ ...prev, current: 1 }));
    fetchData(newFilters);
  };

  const handleBatchEdit = () => {
    if (selectedRowKeys.length === 0) {
      message.warning('请先选择要修改的行');
      return;
    }
    setBatchFormData({
      handlerName: '',
      status: '',
      remark: '',
      expectedTime: '',
      relatedUrl: '',
    });
    setIsBatchEditModalVisible(true);
  };

  const handleBatchEditModalOk = async () => {
    if (selectedRowKeys.length === 0) {
      message.warning('请先选择要修改的行');
      return;
    }

    try {
      const response = await fetch('/api/base-test-results/batch-update', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
                ids: selectedRowKeys.map(key => String(key)),
                handlerName: batchFormData.handlerName || undefined,
                status: batchFormData.status || undefined,
                remark: batchFormData.remark || undefined,
                expectedTime: batchFormData.expectedTime || undefined,
                relatedUrl: batchFormData.relatedUrl || undefined,
                updatedBy: currentUser?.username || 'unknown',
              }),
      });

      if (response.ok) {
        const result = await response.json();
        message.success(`成功更新 ${result.updatedCount} 条记录`);
        setIsBatchEditModalVisible(false);
        setSelectedRowKeys([]);
        fetchData();
        fetchMyData();
      } else {
        message.error('批量更新失败');
      }
    } catch (error) {
      console.error('批量更新失败:', error);
      message.error('批量更新失败');
    }
  };

  const handleBatchEditModalCancel = () => {
    setIsBatchEditModalVisible(false);
    setBatchFormData({
      handlerName: '',
      status: '',
      remark: '',
      expectedTime: '',
      relatedUrl: '',
    });
  };

  const getIssueTypeText = (type: string) => {
    const textMap: Record<string, string> = {
      'TESTCASE': '用例问题',
      'VERSION': '版本问题',
      'ENVIRONMENT': '环境问题',
      'PANIC': '内核panic',
      'FSCK': '文件系统fsck失败',
      'CONSISTENCY': '数据一致性问题',
    };
    return textMap[type] || type;
  };

  const getStatusText = (status: string) => {
    const textMap: Record<string, string> = {
      'PENDING': '待处理',
      'PROCESSED': '已处理',
    };
    return textMap[status] || status;
  };

  const handleViewAllStats = (type: string, data: { name: string; value: number }[], title: string) => {
    setFullStatsType(type);
    setFullStatsData(data);
    setFullStatsTitle(title);
    setShowFullStatsModal(true);
  };

  const renderStatistics = () => {
    const issueTypeChartData = Object.entries(statistics.issueTypeStats)
      .map(([name, value]) => ({ name: getIssueTypeText(name), value }))
      .sort((a, b) => b.value - a.value);
    const relatedUrlChartData = Object.entries(statistics.relatedUrlStats)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
    const versionChartData = Object.entries(statistics.versionStats)
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value);
    const deviceTypeChartData = Object.entries(statistics.deviceTypeStats)
      .map(([name, value]) => ({ name, value }));
    const statusChartData = [
      { name: '待处理', value: statistics.pendingCount },
      { name: '已处理', value: statistics.processedCount },
    ];

    return (
      <div>
        <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
          <Col xs={24} sm={12} md={6}>
            <Card size="small" styles={{ body: { padding: '12px' } }}>
              <Statistic
                title="全部问题数量"
                value={statistics.totalCount}
                prefix={<DatabaseOutlined style={{ color: '#3b82f6' }} />}
                styles={{ content: { color: '#3b82f6' } }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card size="small" styles={{ body: { padding: '12px' } }}>
              <Statistic
                title="已处理数量"
                value={statistics.processedCount}
                prefix={<Tag color="green" style={{ fontSize: 10, padding: '2px 6px' }}>已处理</Tag>}
                styles={{ content: { color: '#10b981' } }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card size="small" styles={{ body: { padding: '12px' } }}>
              <Statistic
                title="待处理数量"
                value={statistics.pendingCount}
                prefix={<Tag color="orange" style={{ fontSize: 10, padding: '2px 6px' }}>待处理</Tag>}
                styles={{ content: { color: statistics.pendingCount > 0 ? '#f59e0b' : '#10b981' } }}
              />
            </Card>
          </Col>
          <Col xs={24} sm={12} md={6}>
            <Card size="small" styles={{ body: { padding: '12px' } }}>
              <Statistic
                title="本周问题数量"
                value={statistics.weekCount}
                prefix={<BarChartOutlined style={{ color: '#8b5cf6' }} />}
                styles={{ content: { color: '#8b5cf6' } }}
              />
            </Card>
          </Col>
        </Row>

        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} md={8}>
            <Card size="small" styles={{ body: { padding: '12px' } }}>
              <Statistic
                title="问题类型统计"
                value={Object.keys(statistics.issueTypeStats).length}
                prefix={<BarChartOutlined style={{ color: '#ec4899' }} />}
                styles={{ content: { color: '#ec4899' } }}
              />
              <div style={{ marginTop: 8, fontSize: 12, color: '#666' }}>
                {issueTypeChartData.slice(0, 10).map((item, index) => (
                  <div key={index} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span>{item.name}</span>
                    <span style={{ fontWeight: 500 }}>{item.value}</span>
                  </div>
                ))}
                {issueTypeChartData.length > 10 && (
                  <div 
                    style={{ color: '#1890ff', cursor: 'pointer' }}
                    onClick={() => handleViewAllStats('issueType', issueTypeChartData.slice(10), '问题类型统计')}
                  >
                    ...还有 {issueTypeChartData.length - 10} 种类型 (点击查看全部)
                  </div>
                )}
              </div>
            </Card>
          </Col>
          <Col xs={24} sm={12} md={8}>
            <Card size="small" styles={{ body: { padding: '12px' } }}>
              <Statistic
                title="跟踪号统计"
                value={Object.keys(statistics.relatedUrlStats).length}
                prefix={<BarChartOutlined style={{ color: '#06b6d4' }} />}
                styles={{ content: { color: '#06b6d4' } }}
              />
              <div style={{ marginTop: 8, fontSize: 12, color: '#666' }}>
                {relatedUrlChartData.slice(0, 10).map((item, index) => (
                  <div key={index} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span>{item.name}</span>
                    <span style={{ fontWeight: 500 }}>{item.value}</span>
                  </div>
                ))}
                {relatedUrlChartData.length > 10 && (
                  <div 
                    style={{ color: '#1890ff', cursor: 'pointer' }}
                    onClick={() => handleViewAllStats('relatedUrl', relatedUrlChartData.slice(10), '跟踪号统计')}
                  >
                    ...还有 {relatedUrlChartData.length - 10} 个跟踪号 (点击查看全部)
                  </div>
                )}
              </div>
            </Card>
          </Col>
          <Col xs={24} sm={12} md={8}>
            <Card size="small" styles={{ body: { padding: '12px' } }}>
              <Statistic
                title="版本统计"
                value={Object.keys(statistics.versionStats).length}
                prefix={<BarChartOutlined style={{ color: '#84cc16' }} />}
                styles={{ content: { color: '#84cc16' } }}
              />
              <div style={{ marginTop: 8, fontSize: 12, color: '#666' }}>
                {versionChartData.slice(0, 10).map((item, index) => (
                  <div key={index} style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                    <span>{item.name}</span>
                    <span style={{ fontWeight: 500 }}>{item.value}</span>
                  </div>
                ))}
                {versionChartData.length > 10 && (
                  <div 
                    style={{ color: '#1890ff', cursor: 'pointer' }}
                    onClick={() => handleViewAllStats('version', versionChartData.slice(10), '版本统计')}
                  >
                    ...还有 {versionChartData.length - 10} 个版本 (点击查看全部)
                  </div>
                )}
              </div>
            </Card>
          </Col>
        </Row>

        <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
          <Col xs={24}>
            <Card title="按处理状态分布（点击跳转）">
              {statusChartData.length > 0 ? (
                <ReactECharts
                  option={{
                    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
                    grid: { left: '10%', right: '10%', bottom: '15%', top: '5%', containLabel: true },
                    xAxis: { type: 'category', data: statusChartData.map(item => item.name) },
                    yAxis: { type: 'value' },
                    series: [{ type: 'bar', data: statusChartData.map(item => item.value), itemStyle: { color: '#52c41a' } }],
                  }}
                  style={{ height: 250 }}
                  onEvents={{
                    click: (params: any) => {
                      if (params.name) {
                        const statusValue = params.name === '待处理' ? 'PENDING' : 'PROCESSED';
                        handleJumpToDetail('status', statusValue);
                      }
                    },
                  }}
                />
              ) : (
                <div style={{ height: 250, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>
                  暂无数据
                </div>
              )}
            </Card>
          </Col>
          <Col xs={24}>
            <Card title="按问题类型分布（点击跳转）">
              {issueTypeChartData.length > 0 ? (
                <ReactECharts
                  option={{
                    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
                    grid: { left: '10%', right: '10%', bottom: '15%', top: '5%', containLabel: true },
                    xAxis: { type: 'category', data: issueTypeChartData.map(item => item.name) },
                    yAxis: { type: 'value' },
                    series: [{ type: 'bar', data: issueTypeChartData.map(item => item.value), itemStyle: { color: '#1890ff' } }],
                  }}
                  style={{ height: 250 }}
                  onEvents={{
                    click: (params: any) => {
                      if (params.name) {
                        const typeMap: Record<string, string> = {
                          '用例问题': 'TESTCASE',
                          '版本问题': 'VERSION',
                          '环境问题': 'ENVIRONMENT',
                          '内核panic': 'PANIC',
                          '文件系统fsck失败': 'FSCK',
                          '数据一致性问题': 'CONSISTENCY',
                        };
                        const issueTypeValue = typeMap[params.name] || params.name;
                        handleJumpToDetail('issueType', issueTypeValue);
                      }
                    },
                  }}
                />
              ) : (
                <div style={{ height: 250, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>
                  暂无数据
                </div>
              )}
            </Card>
          </Col>
          <Col xs={24}>
            <Card title="按跟踪号分布（点击跳转）">
              {relatedUrlChartData.length > 0 ? (
                <ReactECharts
                  option={{
                    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
                    grid: { left: '10%', right: '10%', bottom: '15%', top: '5%', containLabel: true },
                    xAxis: { type: 'category', data: relatedUrlChartData.map(item => item.name) },
                    yAxis: { type: 'value' },
                    series: [{ type: 'bar', data: relatedUrlChartData.map(item => item.value), itemStyle: { color: '#722ed1' } }],
                  }}
                  style={{ height: 250 }}
                  onEvents={{
                    click: (params: any) => {
                      if (params.name) {
                        handleJumpToDetail('relatedUrl', params.name);
                      }
                    },
                  }}
                />
              ) : (
                <div style={{ height: 250, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>
                  暂无数据
                </div>
              )}
            </Card>
          </Col>
          <Col xs={24}>
            <Card title="按版本分布（点击跳转）">
              {versionChartData.length > 0 ? (
                <ReactECharts
                  option={{
                    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
                    grid: { left: '10%', right: '10%', bottom: '15%', top: '5%', containLabel: true },
                    xAxis: { type: 'category', data: versionChartData.map(item => item.name) },
                    yAxis: { type: 'value' },
                    series: [{ type: 'bar', data: versionChartData.map(item => item.value), itemStyle: { color: '#13c2c2' } }],
                  }}
                  style={{ height: 250 }}
                  onEvents={{
                    click: (params: any) => {
                      if (params.name) {
                        handleJumpToDetail('version', params.name);
                      }
                    },
                  }}
                />
              ) : (
                <div style={{ height: 250, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>
                  暂无数据
                </div>
              )}
            </Card>
          </Col>
          <Col xs={24}>
            <Card title="按设备类型分布（点击跳转）">
              {deviceTypeChartData.length > 0 ? (
                <ReactECharts
                  option={{
                    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
                    grid: { left: '10%', right: '10%', bottom: '15%', top: '5%', containLabel: true },
                    xAxis: { type: 'category', data: deviceTypeChartData.map(item => item.name) },
                    yAxis: { type: 'value' },
                    series: [{ type: 'bar', data: deviceTypeChartData.map(item => item.value), itemStyle: { color: '#fa8c16' } }],
                  }}
                  style={{ height: 250 }}
                  onEvents={{
                    click: (params: any) => {
                      if (params.name) {
                        handleJumpToDetail('deviceType', params.name);
                      }
                    },
                  }}
                />
              ) : (
                <div style={{ height: 250, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#999' }}>
                  暂无数据
                </div>
              )}
            </Card>
          </Col>
        </Row>
      </div>
    );
  };

  const existingTracking = selectedRecord?.innerIssueTrackings?.[0];

  const renderFullStatsModal = () => {
    const fullStatsColumns = [
      {
        title: '名称',
        dataIndex: 'name',
        key: 'name',
        ellipsis: true,
      },
      {
        title: '数量',
        dataIndex: 'value',
        key: 'value',
        align: 'right' as const,
      },
      {
        title: '操作',
        key: 'action',
        render: (text: any, record: { name: string }) => (
          <Button
            type="link"
            onClick={() => {
              handleJumpToDetail(fullStatsType, record.name);
              setShowFullStatsModal(false);
            }}
          >
            查看详情
          </Button>
        ),
      },
    ];

    return (
      <Modal
        title={fullStatsTitle}
        open={showFullStatsModal}
        onCancel={() => setShowFullStatsModal(false)}
        width={500}
        footer={null}
      >
        <Table
          dataSource={fullStatsData}
          columns={fullStatsColumns}
          rowKey="name"
          pagination={false}
          bordered
        />
      </Modal>
    );
  };

  const handleAddTracking = async (values: any) => {
    if (!selectedRecord) return;
    try {
      const payload = {
        baseTestResultId: selectedRecord.id,
        handlerName: values.handlerName,
        expectedTime: values.expectedTime ? values.expectedTime.format('YYYY-MM-DD') : null,
        relatedUrl: values.relatedUrl,
        issueAbstract: values.issueAbstract,
        status: values.status,
        remark: values.remark,
      };

      if (existingTracking) {
        await api.put(`/test-issue-tracking/${existingTracking.id}`, payload);
        message.success('修改成功');
      } else {
        await api.post('/test-issue-tracking', payload);
        message.success('修改成功');
      }

      setAddModalVisible(false);
      setSelectedRecord(null);
      form.resetFields();
      fetchData();
      fetchMyData();
    } catch (error: any) {
      const errorMsg = error?.response?.data?.message || error?.message || '操作失败';
      message.error(existingTracking ? `更新跟踪记录失败: ${errorMsg}` : `创建跟踪记录失败: ${errorMsg}`);
    }
  };

  const handleCreateIssue = async (values: any) => {
    try {
      const payload = {
        version: values.version,
        deviceType: values.deviceType,
        sn: values.sn,
        testsuite: values.testsuite,
        testcase: values.testcase,
        log: values.log,
        result: values.result,
        issueType: values.issueType,
        module: values.module,
        issueAbstract: values.issueAbstract,
        handlerName: values.handlerName,
        expectedTime: values.expectedTime ? values.expectedTime.format('YYYY-MM-DD') : null,
        relatedUrl: values.relatedUrl,
        status: values.status || 'PENDING',
        remark: values.remark,
      };

      await api.post('/base-test-results', payload);
      message.success('添加成功');
      setCreateModalVisible(false);
      createForm.resetFields();
      fetchData();
      fetchMyData();
    } catch (error: any) {
      const errorMsg = error?.response?.data?.message || error?.message || '添加失败';
      message.error(`添加数据失败: ${errorMsg}`);
    }
  };

  const handleReset = (clearFilters: () => void, dataIndex: string) => {
    clearFilters();
    const newFilters = { ...filters };
    delete newFilters[dataIndex];
    setFilters(newFilters);
    setPagination(prev => ({ ...prev, current: 1 }));
    fetchData(newFilters);
  };

  const getStatusSearchProps = () => {
    const statusValueMap: Record<string, string> = {
      '待处理': 'PENDING',
      '已处理': 'PROCESSED',
    };
    const options = [
      { label: '待处理', value: '待处理' },
      { label: '已处理', value: '已处理' },
    ];
    return {
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: FilterDropdownProps) => (
        <div style={{ padding: 8, minWidth: 120 }} onKeyDown={(e) => e.stopPropagation()}>
          <Checkbox.Group
            options={options}
            value={selectedKeys as string[]}
            onChange={(values) => {
              setSelectedKeys(values as string[]);
            }}
            style={{ display: 'flex', flexDirection: 'column', gap: 8 }}
          />
          <Space style={{ marginTop: 8 }}>
            <Button
              type="primary"
              onClick={() => {
                const selected = selectedKeys as string[];
                const backendStatus = selected.map(v => statusValueMap[v] || v).join(',');
                const newFilters = { ...filters, status: backendStatus };
                setFilters(newFilters);
                setPagination(prev => ({ ...prev, current: 1 }));
                fetchData(newFilters);
              }}
              icon={<SearchOutlined />}
              size="small"
              style={{ width: 90 }}
            >
              搜索
            </Button>
            <Button
              onClick={() => {
                clearFilters();
                const newFilters = { ...filters };
                delete newFilters.status;
                setFilters(newFilters);
                setPagination(prev => ({ ...prev, current: 1 }));
                fetchData(newFilters);
              }}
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
    };
  };

  const getDateSearchProps = (dataIndex: string) => ({
    filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: FilterDropdownProps) => (
      <div style={{ padding: 8 }} onKeyDown={(e) => e.stopPropagation()}>
        <div style={{ marginBottom: 8 }}>
          <DatePicker.RangePicker
            value={selectedKeys[0] ? selectedKeys[0].toString().split('|').map(d => dayjs(d)) as [any, any] : null}
            onChange={(dates) => {
              if (dates && dates.length === 2) {
                setSelectedKeys([`${dates[0].format('YYYY-MM-DD')}|${dates[1].format('YYYY-MM-DD')}`]);
              } else {
                setSelectedKeys([]);
              }
            }}
            style={{ width: 220 }}
          />
        </div>
        <Space>
          <Button
            type="primary"
            onClick={() => {
              const value = String(selectedKeys[0] || '');
              let newFilters = { ...filters };
              if (value) {
                const [start, end] = value.split('|');
                newFilters.expectedTimeStart = start;
                newFilters.expectedTimeEnd = end;
              } else {
                delete newFilters.expectedTimeStart;
                delete newFilters.expectedTimeEnd;
              }
              setFilters(newFilters);
              setPagination(prev => ({ ...prev, current: 1 }));
              fetchData(newFilters);
            }}
            size="small"
            style={{ width: 90 }}
          >
            确定
          </Button>
          <Button
            onClick={() => {
              clearFilters();
              const newFilters = { ...filters };
              delete newFilters.expectedTimeStart;
              delete newFilters.expectedTimeEnd;
              setFilters(newFilters);
              setPagination(prev => ({ ...prev, current: 1 }));
              fetchData(newFilters);
            }}
            size="small"
            style={{ width: 90 }}
          >
            重置
          </Button>
        </Space>
      </div>
    ),
    filterIcon: (filtered: boolean) => (
      <ClockCircleOutlined style={{ color: filtered ? '#1677ff' : undefined }} />
    ),
  });

  const getColumnSearchProps = (dataIndex: string, placeholder?: string) => ({
    filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: FilterDropdownProps) => (
      <div style={{ padding: 8 }} onKeyDown={(e) => e.stopPropagation()}>
        <Input
          ref={searchInput}
          placeholder={placeholder || `搜索 ${dataIndex}`}
          value={selectedKeys[0]}
          onChange={(e) => setSelectedKeys(e.target.value ? [e.target.value] : [])}
          onPressEnter={() => {
            const newFilters = { ...filters, [dataIndex]: String(selectedKeys[0] || '') };
            setFilters(newFilters);
            setPagination(prev => ({ ...prev, current: 1 }));
            fetchData(newFilters);
          }}
          style={{ marginBottom: 8, display: 'block' }}
        />
        <Space>
          <Button
            type="primary"
            onClick={() => {
              const newFilters = { ...filters, [dataIndex]: String(selectedKeys[0] || '') };
              setFilters(newFilters);
              setPagination(prev => ({ ...prev, current: 1 }));
              fetchData(newFilters);
            }}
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

  const getHandlerSearchProps = () => ({
    filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }: FilterDropdownProps) => (
      <div style={{ padding: 8 }} onKeyDown={(e) => e.stopPropagation()}>
        <Select
          placeholder="请选择处理人"
          value={selectedKeys[0]}
          onChange={(value) => {
            setSelectedKeys(value ? [value] : []);
          }}
          showSearch={{
            optionFilterProp: 'children',
            filterOption: (input: string, option) =>
              (option?.children as unknown as string)?.toLowerCase().includes(input.toLowerCase()),
          }}
          style={{ marginBottom: 8, display: 'block', width: '100%' }}
        >
          {users.map((user) => (
            <Option key={user.id} value={user.username}>
              {user.username}
            </Option>
          ))}
        </Select>
        <Space>
          <Button
            type="primary"
            onClick={() => {
              const newFilters = { ...filters, handlerName: String(selectedKeys[0] || '') };
              setFilters(newFilters);
              setPagination(prev => ({ ...prev, current: 1 }));
              fetchData(newFilters);
            }}
            icon={<SearchOutlined />}
            size="small"
            style={{ width: 90 }}
          >
            搜索
          </Button>
          <Button
            onClick={() => {
              clearFilters();
              const newFilters = { ...filters };
              delete newFilters.handlerName;
              setFilters(newFilters);
              setPagination(prev => ({ ...prev, current: 1 }));
              fetchData(newFilters);
            }}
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
  });

  const columns: ColumnType<InnerIssueItem>[] = [
    {
      title: '问题概要',
      dataIndex: 'issueAbstract',
      key: 'issueAbstract',
      width: columnWidths.issueAbstract || 200,
      ellipsis: true,
      ...getColumnSearchProps('issueAbstract', '搜索问题概要'),
      onHeaderCell: () => ({ onResize: handleResize('issueAbstract'), width: columnWidths.issueAbstract }),
      render: (_, record) => {
        const trackings = record.innerIssueTrackings || [];
        if (trackings.length === 0) return '-';
        return trackings.map((t) => t.issueAbstract || '-').join('; ');
      },
    },
    {
      title: '设备SN',
      dataIndex: 'sn',
      key: 'sn',
      width: columnWidths.sn || 120,
      ...getColumnSearchProps('sn', '搜索设备SN'),
      onHeaderCell: () => ({ onResize: handleResize('sn'), width: columnWidths.sn }),
    },
    {
      title: '版本',
      dataIndex: 'version',
      key: 'version',
      width: columnWidths.version || 100,
      ...getColumnSearchProps('version', '搜索版本'),
      onHeaderCell: () => ({ onResize: handleResize('version'), width: columnWidths.version }),
    },
    {
      title: '日志路径',
      dataIndex: 'log',
      key: 'log',
      width: columnWidths.log || 200,
      ellipsis: true,
      ...getColumnSearchProps('log', '搜索日志路径'),
      onHeaderCell: () => ({ onResize: handleResize('log'), width: columnWidths.log }),
      render: (_, record) => {
        const logUrl = record.log;
        if (!logUrl) return '-';
        let clickTimer: ReturnType<typeof setTimeout> | null = null;

        const handleClick = () => {
          if (clickTimer) {
            clearTimeout(clickTimer);
            clickTimer = null;
            return;
          }
          clickTimer = setTimeout(() => {
            const copyText = async () => {
              if (navigator.clipboard && window.isSecureContext) {
                try {
                  await navigator.clipboard.writeText(logUrl);
                  message.success('已复制到剪贴板');
                  return true;
                } catch {
                  return false;
                }
              }
              return false;
            };

            const fallbackCopy = () => {
              const textarea = document.createElement('textarea');
              textarea.value = logUrl;
              textarea.style.position = 'fixed';
              textarea.style.left = '-9999px';
              document.body.appendChild(textarea);
              textarea.select();
              try {
                const successful = document.execCommand('copy');
                if (successful) {
                  message.success('已复制到剪贴板');
                } else {
                  message.error('复制失败');
                }
              } catch {
                message.error('复制失败');
              }
              document.body.removeChild(textarea);
            };

            copyText().then((success) => {
              if (!success) {
                fallbackCopy();
              }
            });
            clickTimer = null;
          }, 250);
        };

        const handleDoubleClick = () => {
          if (clickTimer) {
            clearTimeout(clickTimer);
            clickTimer = null;
          }
          let url = logUrl;
          if (logUrl.startsWith('http')) {
            url = logUrl;
          } else if (logUrl.startsWith('\\\\')) {
            // UNC path: \\server\share -> file://server/share
            url = `file://${logUrl.replace(/\\/g, '/').replace(/^\/\/+/, '')}`;
          } else if (logUrl.startsWith('\\')) {
            // Local path: \path -> file:///path
            url = `file:///${logUrl.replace(/\\/g, '/').replace(/^\/+/, '')}`;
          } else {
            url = `http://${logUrl}`;
          }

          const newWindow = window.open(url, '_blank');
          
          if (!newWindow) {
            // window.open被浏览器阻止，复制原始路径到剪贴板
            navigator.clipboard.writeText(logUrl).then(() => {
              if (url.startsWith('file://')) {
                message.info('浏览器安全策略阻止了file://链接访问，原始路径已复制到剪贴板，可在文件资源管理器中打开');
              } else {
                message.success('链接已复制到剪贴板');
              }
            }).catch(() => {
              message.info('无法打开或复制链接，请手动复制');
            });
          }
        };

        return (
          <span
            style={{ color: '#1890ff', cursor: 'pointer', textDecoration: 'underline' }}
            onClick={handleClick}
            onDoubleClick={handleDoubleClick}
            title="单击复制，双击打开链接"
          >
            {logUrl}
          </span>
        );
      },
    },
    {
      title: '处理人',
      dataIndex: 'handlerName',
      key: 'handlerName',
      width: columnWidths.handlerName || 100,
      ...getHandlerSearchProps(),
      onHeaderCell: () => ({ onResize: handleResize('handlerName'), width: columnWidths.handlerName }),
      render: (_, record) => {
        const trackings = record.innerIssueTrackings || [];
        if (trackings.length === 0) return '-';
        return trackings.map((t) => t.handlerName || '-').join(', ');
      },
    },
    {
      title: '期望时间',
      dataIndex: 'expectedTime',
      key: 'expectedTime',
      width: columnWidths.expectedTime || 100,
      ...getDateSearchProps('expectedTime'),
      onHeaderCell: () => ({ onResize: handleResize('expectedTime'), width: columnWidths.expectedTime }),
      render: (_, record) => {
        const trackings = record.innerIssueTrackings || [];
        if (trackings.length === 0) return '-';
        return trackings.map((t) => (t.expectedTime ? dayjs(t.expectedTime).format('YYYY-MM-DD') : '-')).join(', ');
      },
    },
    {
      title: '处理状态',
      dataIndex: 'status',
      key: 'status',
      width: columnWidths.status || 100,
      ...getStatusSearchProps(),
      onHeaderCell: () => ({ onResize: handleResize('status'), width: columnWidths.status }),
      render: (_, record) => {
        const trackings = record.innerIssueTrackings || [];
        if (trackings.length === 0) return '-';
        return trackings.map((t, index) => {
          const statusMap: Record<string, { color: string; label: string }> = {
            PENDING: { color: 'default', label: '待处理' },
            PROCESSED: { color: 'success', label: '已处理' },
          };
          const status = statusMap[t.status || ''] || { color: 'default', label: t.status || '-' };
          const statusValueMap: Record<string, string> = { '待处理': 'PENDING', '已处理': 'PROCESSED' };
          return (
            <Tag
              key={index}
              color={status.color}
              style={{ cursor: 'pointer' }}
              onDoubleClick={() => {
                const backendStatus = statusValueMap[status.label] || t.status || '';
                if (backendStatus) {
                  const newFilters = { status: backendStatus };
                  setFilters(newFilters);
                  setPagination(prev => ({ ...prev, current: 1 }));
                  fetchData(newFilters);
                }
              }}
              title="双击搜索此状态"
            >
              {status.label}
            </Tag>
          );
        });
      },
    },
    {
      title: '跟踪号',
      dataIndex: 'relatedUrl',
      key: 'relatedUrl',
      width: columnWidths.relatedUrl || 100,
      ellipsis: true,
      ...getColumnSearchProps('relatedUrl', '搜索跟踪号'),
      onHeaderCell: () => ({ onResize: handleResize('relatedUrl'), width: columnWidths.relatedUrl }),
      render: (_, record) => {
        const trackings = record.innerIssueTrackings || [];
        if (trackings.length === 0) return '-';
        const urls = trackings.map((t) => t.relatedUrl).filter(Boolean);
        if (urls.length === 0) return '-';
        return (
          <span
            style={{ cursor: 'pointer' }}
            onDoubleClick={() => {
              const firstUrl = urls[0];
              if (firstUrl) {
                const newFilters = { relatedUrl: firstUrl };
                setFilters(newFilters);
                setPagination(prev => ({ ...prev, current: 1 }));
                fetchData(newFilters);
              }
            }}
            title="双击搜索此跟踪号"
          >
            {urls.join('; ')}
          </span>
        );
      },
    },
    {
      title: '备注',
      dataIndex: 'remark',
      key: 'remark',
      width: columnWidths.remark || 120,
      ellipsis: true,
      ...getColumnSearchProps('remark', '搜索备注'),
      onHeaderCell: () => ({ onResize: handleResize('remark'), width: columnWidths.remark }),
      render: (_, record) => {
        const trackings = record.innerIssueTrackings || [];
        if (trackings.length === 0) return '-';
        return trackings.map((t) => t.remark || '-').join('; ');
      },
    },
    {
      title: '创建时间',
      dataIndex: 'createdAt',
      key: 'createdAt',
      width: columnWidths.createdAt || 150,
      ...getColumnSearchProps('createdAt', '搜索创建时间'),
      onHeaderCell: () => ({ onResize: handleResize('createdAt'), width: columnWidths.createdAt }),
      render: (_, record) => {
        const trackings = record.innerIssueTrackings || [];
        if (trackings.length === 0) return '-';
        return trackings.map((t) => t.createdAt ? dayjs(t.createdAt).format('YYYY-MM-DD HH:mm:ss') : '-').join('; ');
      },
    },
    {
      title: '更新时间',
      dataIndex: 'updatedAt',
      key: 'updatedAt',
      width: columnWidths.updatedAt || 150,
      ...getColumnSearchProps('updatedAt', '搜索更新时间'),
      onHeaderCell: () => ({ onResize: handleResize('updatedAt'), width: columnWidths.updatedAt }),
      render: (_, record) => {
        const trackings = record.innerIssueTrackings || [];
        if (trackings.length === 0) return '-';
        return trackings.map((t) => t.updatedAt ? dayjs(t.updatedAt).format('YYYY-MM-DD HH:mm:ss') : '-').join('; ');
      },
    },
    {
      title: '操作',
      key: 'action',
      width: columnWidths.action || 80,
      fixed: 'right',
      render: (_, record) => (
        <Button
          type="link"
          size="small"
          onClick={() => {
            setSelectedRecord(record);
            const tracking = record.innerIssueTrackings?.[0];
            form.resetFields();
            if (tracking) {
              form.setFieldsValue({
                issueAbstract: tracking.issueAbstract || '',
                handlerName: tracking.handlerName || '',
                expectedTime: tracking.expectedTime ? dayjs(tracking.expectedTime) : undefined,
                relatedUrl: tracking.relatedUrl || '',
                status: tracking.status || 'PENDING',
                remark: tracking.remark || '',
              });
            }
            setAddModalVisible(true);
          }}
        >
          编辑
        </Button>
      ),
    },
    // === BaseTestResult 扩展字段 ===
    { title: '开始时间', dataIndex: 'startTime', key: 'btr_startTime', width: 120, ellipsis: true, ...getColumnSearchProps('btr_startTime', '搜索开始时间') },
    { title: '有效测试时长', dataIndex: 'testTime', key: 'btr_testTime', width: 100, ...getColumnSearchProps('btr_testTime', '搜索测试时长') },
    { title: '累计掉电次数', dataIndex: 'poweroffTimes', key: 'btr_poweroffTimes', width: 100, ...getColumnSearchProps('btr_poweroffTimes', '搜索掉电次数') },
    { title: '测试结果', dataIndex: 'result', key: 'btr_result', width: 100, ...getColumnSearchProps('btr_result', '搜索测试结果') },
    { title: '分析结论', dataIndex: 'conclusion', key: 'btr_conclusion', width: 120, ellipsis: true, ...getColumnSearchProps('btr_conclusion', '搜索分析结论') },
    { title: '问题类型', dataIndex: 'issueType', key: 'btr_issueType', width: 100, ...getColumnSearchProps('btr_issueType', '搜索问题类型') },
    { title: 'DTS单号', dataIndex: 'dts', key: 'btr_dts', width: 100, ellipsis: true, ...getColumnSearchProps('btr_dts', '搜索DTS单号') },
    { title: '测试模块', dataIndex: 'module', key: 'btr_module', width: 100, ...getColumnSearchProps('btr_module', '搜索测试模块') },
    // === TestCase 关联字段 ===
    { title: '用例名称', dataIndex: 'testCase', key: 'tc_name', width: 150, ellipsis: true, render: (_, record) => record.testCase?.name || '-', ...getColumnSearchProps('tc_name', '搜索用例名称') },
    { title: '用例套名', dataIndex: 'testCase', key: 'tc_suiteName', width: 150, ellipsis: true, render: (_, record) => record.testCase?.suiteName || '-', ...getColumnSearchProps('tc_suiteName', '搜索用例套名') },
    { title: '用例前缀', dataIndex: 'testCase', key: 'tc_prefix', width: 100, ellipsis: true, render: (_, record) => record.testCase?.prefix || '-', ...getColumnSearchProps('tc_prefix', '搜索用例前缀') },
    { title: '用例描述', dataIndex: 'testCase', key: 'tc_description', width: 150, ellipsis: true, render: (_, record) => record.testCase?.description || '-', ...getColumnSearchProps('tc_description', '搜索用例描述') },
    { title: 'CIDA ID', dataIndex: 'testCase', key: 'tc_cidaId', width: 120, ellipsis: true, render: (_, record) => record.testCase?.cidaId || '-', ...getColumnSearchProps('tc_cidaId', '搜索CIDA ID') },
    { title: '测试级别', dataIndex: 'testCase', key: 'tc_level', width: 80, render: (_, record) => record.testCase?.level || '-', ...getColumnSearchProps('tc_level', '搜索测试级别') },
    { title: '测试位置', dataIndex: 'testCase', key: 'tc_location', width: 100, render: (_, record) => record.testCase?.location || '-', ...getColumnSearchProps('tc_location', '搜索测试位置') },
    { title: '超时时间', dataIndex: 'testCase', key: 'tc_timeout', width: 80, render: (_, record) => record.testCase?.timeout || '-', ...getColumnSearchProps('tc_timeout', '搜索超时时间') },
    { title: '用例所有者', dataIndex: 'testCase', key: 'tc_owner', width: 100, render: (_, record) => record.testCase?.owner || '-', ...getColumnSearchProps('tc_owner', '搜索用例所有者') },
    { title: '是否自动', dataIndex: 'testCase', key: 'tc_auto', width: 80, render: (_, record) => record.testCase?.auto ? '是' : '否', ...getColumnSearchProps('tc_auto', '搜索是否自动') },
    { title: '同步时间', dataIndex: 'testCase', key: 'tc_syncAt', width: 120, ellipsis: true, render: (_, record) => record.testCase?.syncAt ? dayjs(record.testCase.syncAt).format('YYYY-MM-DD HH:mm:ss') : '-', ...getColumnSearchProps('tc_syncAt', '搜索同步时间') },
    { title: '测试类型', dataIndex: 'testCase', key: 'tc_testType', width: 100, render: (_, record) => record.testCase?.testType || '-', ...getColumnSearchProps('tc_testType', '搜索测试类型') },
    { title: '测试命令', dataIndex: 'testCase', key: 'tc_command', width: 150, ellipsis: true, render: (_, record) => record.testCase?.command || '-', ...getColumnSearchProps('tc_command', '搜索测试命令') },
    { title: '命令参数', dataIndex: 'testCase', key: 'tc_commandArgs', width: 150, ellipsis: true, render: (_, record) => record.testCase?.commandArgs || '-', ...getColumnSearchProps('tc_commandArgs', '搜索命令参数') },
    { title: '创建时间', dataIndex: 'testCase', key: 'tc_createdAt', width: 120, ellipsis: true, render: (_, record) => record.testCase?.createdAt ? dayjs(record.testCase.createdAt).format('YYYY-MM-DD HH:mm:ss') : '-', ...getColumnSearchProps('tc_createdAt', '搜索创建时间') },
    { title: '更新时间', dataIndex: 'testCase', key: 'tc_updatedAt', width: 120, ellipsis: true, render: (_, record) => record.testCase?.updatedAt ? dayjs(record.testCase.updatedAt).format('YYYY-MM-DD HH:mm:ss') : '-', ...getColumnSearchProps('tc_updatedAt', '搜索更新时间') },
    // === Device 关联字段 ===
    { title: '执行机', dataIndex: 'deviceInfo', key: 'dv_executor', width: 150, ellipsis: true, render: (_, record) => record.deviceInfo?.executor || '-', ...getColumnSearchProps('dv_executor', '搜索执行机') },
    { title: '设备状态', dataIndex: 'deviceInfo', key: 'dv_status', width: 80, render: (_, record) => record.deviceInfo?.status || '-', ...getColumnSearchProps('dv_status', '搜索设备状态') },
    { title: '资产编码', dataIndex: 'deviceInfo', key: 'dv_assetCode', width: 120, render: (_, record) => record.deviceInfo?.assetCode || '-', ...getColumnSearchProps('dv_assetCode', '搜索资产编码') },
    { title: '设备名称', dataIndex: 'deviceInfo', key: 'dv_deviceName', width: 120, render: (_, record) => record.deviceInfo?.deviceName || '-', ...getColumnSearchProps('dv_deviceName', '搜索设备名称') },
    { title: '设备型号', dataIndex: 'deviceInfo', key: 'dv_deviceModel', width: 120, render: (_, record) => record.deviceInfo?.deviceModel || '-', ...getColumnSearchProps('dv_deviceModel', '搜索设备型号') },
    { title: 'CPU', dataIndex: 'deviceInfo', key: 'dv_cpu', width: 100, render: (_, record) => record.deviceInfo?.cpu || '-', ...getColumnSearchProps('dv_cpu', '搜索CPU') },
    { title: 'RAM', dataIndex: 'deviceInfo', key: 'dv_ram', width: 80, render: (_, record) => record.deviceInfo?.ram || '-', ...getColumnSearchProps('dv_ram', '搜索RAM') },
    { title: 'ROM', dataIndex: 'deviceInfo', key: 'dv_rom', width: 80, render: (_, record) => record.deviceInfo?.rom || '-', ...getColumnSearchProps('dv_rom', '搜索ROM') },
    { title: '存储器件', dataIndex: 'deviceInfo', key: 'dv_storageDevice', width: 150, ellipsis: true, render: (_, record) => record.deviceInfo?.storageDevice || '-', ...getColumnSearchProps('dv_storageDevice', '搜索存储器件') },
    { title: 'OHOS版本', dataIndex: 'deviceInfo', key: 'dv_ohosVersion', width: 120, ellipsis: true, render: (_, record) => record.deviceInfo?.ohosVersion || '-', ...getColumnSearchProps('dv_ohosVersion', '搜索OHOS版本') },
    { title: '内部版本', dataIndex: 'deviceInfo', key: 'dv_internalVersion', width: 120, render: (_, record) => record.deviceInfo?.internalVersion || '-', ...getColumnSearchProps('dv_internalVersion', '搜索内部版本') },
    { title: '电量', dataIndex: 'deviceInfo', key: 'dv_batteryLevel', width: 80, render: (_, record) => record.deviceInfo?.batteryLevel ?? '-', ...getColumnSearchProps('dv_batteryLevel', '搜索电量') },
    { title: '备注', dataIndex: 'deviceInfo', key: 'dv_remark', width: 150, ellipsis: true, render: (_, record) => record.deviceInfo?.remark || '-', ...getColumnSearchProps('dv_remark', '搜索备注') },
    { title: '创建时间', dataIndex: 'deviceInfo', key: 'dv_createdAt', width: 120, ellipsis: true, render: (_, record) => record.deviceInfo?.createdAt ? dayjs(record.deviceInfo.createdAt).format('YYYY-MM-DD HH:mm:ss') : '-', ...getColumnSearchProps('dv_createdAt', '搜索创建时间') },
    { title: '更新时间', dataIndex: 'deviceInfo', key: 'dv_updatedAt', width: 120, ellipsis: true, render: (_, record) => record.deviceInfo?.updatedAt ? dayjs(record.deviceInfo.updatedAt).format('YYYY-MM-DD HH:mm:ss') : '-', ...getColumnSearchProps('dv_updatedAt', '搜索更新时间') },
    // === TaskStatus 关联字段 ===
    { title: '任务ID', dataIndex: 'taskInfo', key: 'ts_taskId', width: 120, ellipsis: true, render: (_, record) => record.taskInfo?.taskId || '-', ...getColumnSearchProps('ts_taskId', '搜索任务ID') },
    { title: '任务名称', dataIndex: 'taskInfo', key: 'ts_taskName', width: 120, ellipsis: true, render: (_, record) => record.taskInfo?.taskName || '-', ...getColumnSearchProps('ts_taskName', '搜索任务名称') },
    { title: '版本别名', dataIndex: 'taskInfo', key: 'ts_versionAlias', width: 100, render: (_, record) => record.taskInfo?.versionAlias || '-', ...getColumnSearchProps('ts_versionAlias', '搜索版本别名') },
    { title: '版本类型', dataIndex: 'taskInfo', key: 'ts_versionType', width: 80, render: (_, record) => record.taskInfo?.versionType || '-', ...getColumnSearchProps('ts_versionType', '搜索版本类型') },
    { title: '创建人ID', dataIndex: 'taskInfo', key: 'ts_creatorId', width: 120, ellipsis: true, render: (_, record) => record.taskInfo?.creatorId || '-', ...getColumnSearchProps('ts_creatorId', '搜索创建人ID') },
    { title: '创建人', dataIndex: 'taskInfo', key: 'ts_creatorName', width: 100, render: (_, record) => record.taskInfo?.creatorName || '-', ...getColumnSearchProps('ts_creatorName', '搜索创建人') },
    { title: '创建者ID', dataIndex: 'taskInfo', key: 'ts_createdBy', width: 120, ellipsis: true, render: (_, record) => record.taskInfo?.createdBy || '-', ...getColumnSearchProps('ts_createdBy', '搜索创建者ID') },
    { title: '任务来源', dataIndex: 'taskInfo', key: 'ts_taskSource', width: 80, render: (_, record) => record.taskInfo?.taskSource || '-', ...getColumnSearchProps('ts_taskSource', '搜索任务来源') },
    { title: '计划日期', dataIndex: 'taskInfo', key: 'ts_scheduleDate', width: 120, ellipsis: true, render: (_, record) => record.taskInfo?.scheduleDate ? dayjs(record.taskInfo.scheduleDate).format('YYYY-MM-DD') : '-', ...getColumnSearchProps('ts_scheduleDate', '搜索计划日期') },
    { title: '任务状态', dataIndex: 'taskInfo', key: 'ts_status', width: 80, render: (_, record) => record.taskInfo?.status || '-', ...getColumnSearchProps('ts_status', '搜索任务状态') },
    { title: '任务消息', dataIndex: 'taskInfo', key: 'ts_message', width: 150, ellipsis: true, render: (_, record) => record.taskInfo?.message || '-', ...getColumnSearchProps('ts_message', '搜索任务消息') },
    { title: '是否本地', dataIndex: 'taskInfo', key: 'ts_isLocal', width: 80, render: (_, record) => record.taskInfo?.isLocal ? '是' : '否', ...getColumnSearchProps('ts_isLocal', '搜索是否本地') },
    { title: '任务测试类型', dataIndex: 'taskInfo', key: 'ts_testType', width: 100, render: (_, record) => record.taskInfo?.testType || '-', ...getColumnSearchProps('ts_testType', '搜索任务测试类型') },
    { title: '开始时间', dataIndex: 'taskInfo', key: 'ts_startedAt', width: 120, ellipsis: true, render: (_, record) => record.taskInfo?.startedAt ? dayjs(record.taskInfo.startedAt).format('YYYY-MM-DD HH:mm:ss') : '-', ...getColumnSearchProps('ts_startedAt', '搜索开始时间') },
    { title: '构建ID', dataIndex: 'taskInfo', key: 'ts_constructionId', width: 120, ellipsis: true, render: (_, record) => record.taskInfo?.constructionId || '-', ...getColumnSearchProps('ts_constructionId', '搜索构建ID') },
    { title: '刷机版本', dataIndex: 'taskInfo', key: 'ts_flashVersion', width: 120, ellipsis: true, render: (_, record) => record.taskInfo?.flashVersion || '-', ...getColumnSearchProps('ts_flashVersion', '搜索刷机版本') },
    { title: '日志链接', dataIndex: 'taskInfo', key: 'ts_logLink', width: 150, ellipsis: true, render: (_, record) => record.taskInfo?.logLink || '-', ...getColumnSearchProps('ts_logLink', '搜索日志链接') },
  ];

  const toggleColumnVisibility = (key: string) => {
    setHiddenColumns(prev => {
      const next = prev.includes(key)
        ? prev.filter(k => k !== key)
        : [...prev, key];
      localStorage.setItem('inner_issue_hidden_columns', JSON.stringify(next));
      return next;
    });
  };

  const resetColumnVisibility = () => {
    const defaultHidden = [
      'btr_startTime', 'btr_testTime', 'btr_poweroffTimes', 'btr_result', 'btr_conclusion', 'btr_issueType', 'btr_dts', 'btr_module',
      'tc_name', 'tc_suiteName', 'tc_prefix', 'tc_description', 'tc_cidaId', 'tc_level', 'tc_location', 'tc_timeout', 'tc_owner', 'tc_auto', 'tc_syncAt', 'tc_testType', 'tc_command', 'tc_commandArgs', 'tc_createdAt', 'tc_updatedAt',
      'dv_executor', 'dv_status', 'dv_assetCode', 'dv_deviceName', 'dv_deviceModel', 'dv_cpu', 'dv_ram', 'dv_rom', 'dv_storageDevice', 'dv_ohosVersion', 'dv_internalVersion', 'dv_batteryLevel', 'dv_remark', 'dv_createdAt', 'dv_updatedAt',
      'ts_taskId', 'ts_taskName', 'ts_versionAlias', 'ts_versionType', 'ts_creatorId', 'ts_creatorName', 'ts_createdBy', 'ts_taskSource', 'ts_scheduleDate', 'ts_status', 'ts_message', 'ts_isLocal', 'ts_testType', 'ts_startedAt', 'ts_constructionId', 'ts_flashVersion', 'ts_logLink',
      'updatedAt',
    ];
    setHiddenColumns(defaultHidden);
    localStorage.setItem('inner_issue_hidden_columns', JSON.stringify(defaultHidden));
    message.success('已恢复默认列配置');
  };

  const columnConfigGroups = [
    { name: '默认字段', prefix: '', columns: columns.filter(col => { const k = String(col.key); return !k.startsWith('btr_') && !k.startsWith('tc_') && !k.startsWith('dv_') && !k.startsWith('ts_') && k !== 'action'; }) },
    { name: '测试结果', prefix: 'btr_', columns: columns.filter(col => String(col.key).startsWith('btr_')) },
    { name: '测试用例', prefix: 'tc_', columns: columns.filter(col => String(col.key).startsWith('tc_')) },
    { name: '设备信息', prefix: 'dv_', columns: columns.filter(col => String(col.key).startsWith('dv_')) },
    { name: '任务信息', prefix: 'ts_', columns: columns.filter(col => String(col.key).startsWith('ts_')) },
  ];

  const visibleColumns = columns.filter(col => {
    const key = col.key as string || col.dataIndex as string;
    return !hiddenColumns.includes(key);
  });

  const tableScrollX = visibleColumns.reduce((total, col) => {
    const key = col.key as string || col.dataIndex as string;
    return total + (columnWidths[key] || 150);
  }, 0);

  const renderGroupHeader = (group: { name: string; prefix: string; columns: any[] }) => {
    const groupKeys = group.columns.map(col => col.key as string);
    const allVisible = groupKeys.every(key => !hiddenColumns.includes(key));
    const someVisible = groupKeys.some(key => !hiddenColumns.includes(key));
    return (
      <Checkbox
        checked={allVisible}
        indeterminate={someVisible && !allVisible}
        onChange={(e) => {
          if (e.target.checked) {
            setHiddenColumns(prev => {
              const next = prev.filter(k => !groupKeys.includes(k));
              localStorage.setItem('inner_issue_hidden_columns', JSON.stringify(next));
              return next;
            });
          } else {
            setHiddenColumns(prev => {
              const next = [...prev, ...groupKeys.filter(k => !prev.includes(k))];
              localStorage.setItem('inner_issue_hidden_columns', JSON.stringify(next));
              return next;
            });
          }
        }}
      >
        {group.name}
      </Checkbox>
    );
  };

  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({ '全部问题': true });

  const toggleGroupExpand = (groupName: string) => {
    setExpandedGroups(prev => ({ ...prev, [groupName]: !prev[groupName] }));
  };

  const columnConfigContent = (
    <div style={{ minWidth: 160, maxHeight: 400, overflowY: 'auto' }}>
      {columnConfigGroups.map(group => (
        <div key={group.name} style={{ marginBottom: 4 }}>
          <div
            style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: 'pointer', padding: '2px 0', fontWeight: 600 }}
            onClick={() => toggleGroupExpand(group.name)}
          >
            {expandedGroups[group.name] ? <DownOutlined style={{ fontSize: 10 }} /> : <RightOutlined style={{ fontSize: 10 }} />}
            {renderGroupHeader(group)}
          </div>
          {expandedGroups[group.name] && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 2, paddingLeft: 24 }}>
              {group.columns.map(col => (
                <Checkbox
                  key={col.key as string}
                  checked={!hiddenColumns.includes(col.key as string)}
                  onChange={() => toggleColumnVisibility(col.key as string)}
                >
                  {typeof col.title === 'string' ? col.title : (col.key as string)}
                </Checkbox>
              ))}
            </div>
          )}
        </div>
      ))}
    </div>
  );

  const handleTableChange = (paginationParams: any) => {
    const newPagination = {
      current: paginationParams.current,
      pageSize: paginationParams.pageSize,
      total: paginationParams.total,
    };
    setPagination(newPagination);
    fetchData(filters, { current: newPagination.current, pageSize: newPagination.pageSize });
  };

  const hasActiveFilters = Object.keys(filters).length > 0 || 
                          Object.keys(myFilters).length > 0 ||
                          selectedIssueCategory !== null;

  const handleIssueCategoryChange = (category: string | null) => {
    setSelectedIssueCategory(category);
    fetchData({}, { current: 1, pageSize: pagination.pageSize }, category);
  };

  const handleClearFilters = () => {
    setFilters({});
    setMyFilters({});
    setSelectedIssueCategory(null);
    setPagination(prev => ({ ...prev, current: 1 }));
    setMyPagination(prev => ({ ...prev, current: 1 }));
    
    fetchData({});
    fetchMyData();
  };

  const tabItems = [
    {
      key: 'all',
      label: '全部问题',
      children: (
        <>
          <div style={{ overflowX: 'auto', maxWidth: '100%' }}>
            <Table<InnerIssueItem>
              ref={allTableRef}
              rowKey="id"
              tableLayout="fixed"
              scroll={{ x: tableScrollX > 1200 ? tableScrollX : 1200 }}
              size="small"
              components={{
                header: {
                  cell: ResizableTitle,
                },
              }}
            styles={{ 
              body: { 
                cell: { 
                  padding: '4px 8px', 
                  maxHeight: '35px', 
                  overflow: 'hidden', 
                  whiteSpace: 'nowrap',
                  textOverflow: 'ellipsis',
                  lineHeight: '27px'
                },
                row: { 
                  height: '35px',
                  maxHeight: '35px'
                }
              } 
            }}
            rowSelection={{
              type: 'checkbox',
              selectedRowKeys,
              onChange: (newSelectedRowKeys) => {
                setSelectedRowKeys(newSelectedRowKeys);
              },
            }}
            dataSource={innerIssueData}
            columns={visibleColumns}
            loading={loading}
            pagination={{
              ...pagination,
              defaultPageSize: 20,
              showSizeChanger: true,
              showQuickJumper: true,
              showTotal: (total) => `共 ${total} 条记录`,
              pageSizeOptions: ['10', '20', '50', '100'],
            }}
            onChange={handleTableChange}
              />
            </div>
          </>
        ),
      },
      {
        key: 'related',
        label: '待我处理',
        children: (
          <>
            <div style={{ overflowX: 'auto', maxWidth: '100%' }}>
              <Table<InnerIssueItem>
                ref={myTableRef}
                rowKey="id"
                tableLayout="fixed"
                scroll={{ x: tableScrollX > 1200 ? tableScrollX : 1200 }}
                size="small"
                components={{
                  header: {
                    cell: ResizableTitle,
                  },
                }}
                styles={{ 
                  body: { 
                    cell: { 
                      padding: '4px 8px', 
                      maxHeight: '35px', 
                      overflow: 'hidden', 
                      whiteSpace: 'nowrap',
                      textOverflow: 'ellipsis',
                      lineHeight: '27px'
                    },
                    row: { 
                      height: '35px',
                      maxHeight: '35px'
                    }
                  } 
                }}
                rowSelection={{
                  type: 'checkbox',
                  selectedRowKeys,
                  onChange: (newSelectedRowKeys) => {
                    setSelectedRowKeys(newSelectedRowKeys);
                  },
                }}
                dataSource={myIssueData}
                columns={visibleColumns}
                loading={myLoading}
                pagination={{
                  ...myPagination,
                  defaultPageSize: 20,
                  showSizeChanger: true,
                  showQuickJumper: true,
                  showTotal: (total) => `共 ${total} 条记录`,
                  pageSizeOptions: ['10', '20', '50', '100'],
                }}
                onChange={(paginationParams) => {
                  const newPagination = {
                    current: paginationParams.current,
                    pageSize: paginationParams.pageSize,
                    total: myIssueData.length,
                  };
                  setMyPagination(newPagination);
                  fetchMyData({ current: newPagination.current, pageSize: newPagination.pageSize });
                }}
              />
            </div>
          </>
        ),
      },
      {
        key: 'statistics',
      label: '汇总统计',
      children: renderStatistics(),
    },
    ];

  return (
    <div style={{ padding: 12 }}>
      <Tabs
        activeKey={activeTabKey}
        onChange={setActiveTabKey}
        items={tabItems}
        tabBarExtraContent={
          <Space>
            {activeTabKey === 'all' && (
              <>
                <Popover
                  title="问题类别"
                  trigger="click"
                  placement="bottomLeft"
                  content={
                    <div style={{ padding: 8, minWidth: 150 }}>
                      <Select
                        style={{ width: '100%' }}
                        value={selectedIssueCategory || ''}
                        onChange={(value) => handleIssueCategoryChange(value || null)}
                        options={[
                          { label: '全部', value: '' },
                          { label: 'L1问题', value: 'L1' },
                          { label: 'L2问题', value: 'L2' },
                          { label: 'L3问题', value: 'L3' }
                        ]}
                      />
                    </div>
                  }
                >
                  <Button
                    icon={<DatabaseOutlined />}
                  >
                    问题类别 {selectedIssueCategory ? `(${selectedIssueCategory})` : ''}
                  </Button>
                </Popover>
                <Button
                  icon={<SearchOutlined />}
                  onClick={handleClearFilters}
                  disabled={!hasActiveFilters}
                >
                  清除过滤
                </Button>
                <Button
                  type="primary"
                  icon={<EditOutlined />}
                  onClick={handleBatchEdit}
                  disabled={selectedRowKeys.length === 0}
                >
                  批量编辑 ({selectedRowKeys.length})
                </Button>
                <Button type="primary" icon={<PlusOutlined />} onClick={() => setCreateModalVisible(true)}>添加数据</Button>
                <Popover
                  title={
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                      <span>列配置</span>
                      <Button 
                        type="text" 
                        icon={<ReloadOutlined style={{ fontSize: 12 }} />} 
                        onClick={resetColumnVisibility}
                        style={{ fontSize: 12, padding: 0 }}
                      >
                        重置默认
                      </Button>
                    </div>
                  }
                  trigger="click"
                  placement="bottomRight"
                  content={columnConfigContent}
                >
                  <Button icon={<SettingOutlined />} />
                </Popover>
              </>
            )}
            {activeTabKey === 'related' && (
              <>
                <Button
                  icon={<SearchOutlined />}
                  onClick={handleClearFilters}
                  disabled={!hasActiveFilters}
                >
                  清除过滤
                </Button>
                <Button
                  type="primary"
                  icon={<EditOutlined />}
                  onClick={handleBatchEdit}
                  disabled={selectedRowKeys.length === 0}
                >
                  批量编辑 ({selectedRowKeys.length})
                </Button>
                <Popover
                  title={
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%' }}>
                      <span>列配置</span>
                      <Button 
                        type="text" 
                        icon={<ReloadOutlined style={{ fontSize: 12 }} />} 
                        onClick={resetColumnVisibility}
                        style={{ fontSize: 12, padding: 0 }}
                      >
                        重置默认
                      </Button>
                    </div>
                  }
                  trigger="click"
                  placement="bottomRight"
                  content={columnConfigContent}
                >
                  <Button icon={<SettingOutlined />} />
                </Popover>
              </>
            )}
          </Space>
        }
        style={{ marginBottom: 16 }}
      />

      <Modal
        title="编辑记录"
        open={addModalVisible}
        centered
        onCancel={() => {
          setAddModalVisible(false);
          setSelectedRecord(null);
          form.resetFields();
        }}
        onOk={() => form.submit()}
        width={600}
      >
        <Form form={form} layout="horizontal" labelCol={{ span: 5 }} wrapperCol={{ span: 18 }} onFinish={handleAddTracking}>
          <Form.Item name="issueAbstract" label="问题概要">
            <Input.TextArea rows={3} placeholder="请简要描述问题概要" />
          </Form.Item>
          <Form.Item name="handlerName" label="处理人">
            <Select 
              placeholder="请选择处理人" 
              showSearch={{
                optionFilterProp: 'children',
                filterOption: (input: string, option) =>
                  (option?.children as unknown as string)?.toLowerCase().includes(input.toLowerCase())
              }}
              style={{ width: '100%' }}
            >
              {users.map((user) => (
                <Option key={user.id} value={user.username}>
                  {user.username}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="expectedTime" label="期望处理时间">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="relatedUrl" label="相关链接">
            <Input placeholder="请输入相关URL" />
          </Form.Item>
          <Form.Item name="status" label="状态" initialValue="PENDING">
            <Select style={{ width: '100%' }}>
              <Select.Option value="PENDING">待处理</Select.Option>
              <Select.Option value="PROCESSED">已处理</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="remark" label="备注">
            <Input.TextArea rows={4} placeholder="请输入备注" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="添加数据"
        open={createModalVisible}
        centered
        onCancel={() => {
          setCreateModalVisible(false);
          createForm.resetFields();
        }}
        onOk={() => createForm.submit()}
        width={600}
      >
        <Form form={createForm} layout="horizontal" labelCol={{ span: 5 }} wrapperCol={{ span: 18 }} onFinish={handleCreateIssue}>
          <Form.Item name="issueAbstract" label="问题概要" rules={[{ required: true, message: '请输入问题概要' }]}>
            <Input.TextArea rows={3} placeholder="请简要描述问题概要" />
          </Form.Item>
          <Form.Item name="version" label="版本">
            <Input placeholder="请输入版本信息" />
          </Form.Item>
          <Form.Item name="sn" label="设备SN" rules={[{ required: true, message: '请输入设备SN' }]}>
            <Input placeholder="请输入设备SN" />
          </Form.Item>
          <Form.Item name="issueType" label="问题类型">
            <Select style={{ width: '100%' }} allowClear>
              <Select.Option value="TESTCASE">用例问题</Select.Option>
              <Select.Option value="VERSION">版本问题</Select.Option>
              <Select.Option value="ENVIRONMENT">环境问题</Select.Option>
              <Select.Option value="PANIC">内核panic</Select.Option>
              <Select.Option value="FSCK">文件系统fsck失败</Select.Option>
              <Select.Option value="CONSISTENCY">数据一致性问题</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="log" label="日志路径">
            <Input placeholder="请输入日志路径URL" />
          </Form.Item>
          <Form.Item name="handlerName" label="处理人">
            <Select 
              placeholder="请选择处理人" 
              showSearch={{
                optionFilterProp: 'children',
                filterOption: (input: string, option) =>
                  (option?.children as unknown as string)?.toLowerCase().includes(input.toLowerCase())
              }}
              style={{ width: '100%' }}
            >
              {users.map((user) => (
                <Option key={user.id} value={user.username}>
                  {user.username}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="expectedTime" label="期望处理时间">
            <DatePicker style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item name="relatedUrl" label="相关链接">
            <Input placeholder="请输入DTS/MR/AR/ISSUE链接" />
          </Form.Item>
          <Form.Item name="status" label="状态" initialValue="PENDING">
            <Select style={{ width: '100%' }}>
              <Select.Option value="PENDING">待处理</Select.Option>
              <Select.Option value="PROCESSED">已处理</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="remark" label="备注">
            <Input.TextArea rows={4} placeholder="请输入备注" />
          </Form.Item>
        </Form>
      </Modal>
      {renderFullStatsModal()}

      <Modal
        title={<div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>批量编辑 <span style={{ color: '#ff4d4f', fontSize: 12, fontWeight: 400 }}>此功能会批量修改所有选择的数据，请注意确认</span></div>}
        open={isBatchEditModalVisible}
        onOk={handleBatchEditModalOk}
        onCancel={handleBatchEditModalCancel}
        width={600}
        footer={[
          <Button key="back" onClick={handleBatchEditModalCancel} icon={<CloseOutlined />}>取消</Button>,
          <Button key="submit" type="primary" onClick={handleBatchEditModalOk} icon={<SaveOutlined />}>保存</Button>,
        ]}
      >
        <Form layout="horizontal" labelCol={{ span: 5 }} wrapperCol={{ span: 18 }}>
          <Form.Item label="处理人">
            <Select
              value={batchFormData.handlerName}
              onChange={(value) => setBatchFormData(prev => ({ ...prev, handlerName: value }))}
              placeholder="请选择处理人"
              showSearch={{
                optionFilterProp: 'children',
                filterOption: (input: string, option) =>
                  (option?.children as unknown as string)?.toLowerCase().includes(input.toLowerCase())
              }}
              style={{ width: '100%' }}
            >
              {users.map((user) => (
                <Option key={user.id} value={user.username}>
                  {user.username}
                </Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item label="处理状态">
            <Select
              value={batchFormData.status}
              onChange={(value) => setBatchFormData(prev => ({ ...prev, status: value }))}
              placeholder="请选择处理状态"
              style={{ width: '100%' }}
            >
              <Select.Option value="PENDING">待处理</Select.Option>
              <Select.Option value="PROCESSED">已处理</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item label="期望时间">
            <DatePicker
              value={batchFormData.expectedTime ? dayjs(batchFormData.expectedTime) : undefined}
              onChange={(value) => setBatchFormData(prev => ({ ...prev, expectedTime: value?.format('YYYY-MM-DD') || '' }))}
              style={{ width: '100%' }}
            />
          </Form.Item>
          <Form.Item label="相关链接">
            <Input
              value={batchFormData.relatedUrl}
              onChange={(e) => setBatchFormData(prev => ({ ...prev, relatedUrl: e.target.value }))}
              placeholder="请输入相关链接"
              style={{ width: '100%' }}
            />
          </Form.Item>
          <Form.Item label="备注">
            <Input.TextArea
              value={batchFormData.remark}
              onChange={(e) => setBatchFormData(prev => ({ ...prev, remark: e.target.value }))}
              rows={3}
              placeholder="请输入备注"
            />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default InnerIssuePage;