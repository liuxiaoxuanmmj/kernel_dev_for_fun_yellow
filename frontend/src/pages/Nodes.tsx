import { useState, useEffect } from 'react';
import { Table, Tag, Button, Modal, Form, Input, message, Tooltip, Switch, InputNumber, Space, Select, Alert } from 'antd';
import { 
  PlusOutlined, 
  EditOutlined, 
  DeleteOutlined, 
  HeartOutlined, 
  PauseCircleOutlined, 
  PlayCircleOutlined,
  DashboardOutlined,
  DatabaseOutlined,
  LineChartOutlined,
  TeamOutlined,
  DockerOutlined,
  CiCircleOutlined,
  CodeOutlined
} from '@ant-design/icons';
import { nodesService, type Node, type CreateNodeDto, type UpdateNodeDto } from '../services/nodes.service';

function formatBytes(bytes?: bigint): string {
  if (!bytes) return '-';
  const num = Number(bytes);
  if (num < 1024) return `${num} B`;
  if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
  if (num < 1024 * 1024 * 1024) return `${(num / (1024 * 1024)).toFixed(1)} MB`;
  return `${(num / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

function formatGB(bytes?: bigint): string {
  if (!bytes) return '-';
  const num = Number(bytes);
  return `${(num / (1024 * 1024 * 1024)).toFixed(1)}`;
}

function getLoadScoreColor(score?: number): string {
  if (!score || score < 60) return 'red';
  if (score < 80) return 'orange';
  return 'green'; // 80分及以上显示绿色
}

function NodesPage() {
  const [nodes, setNodes] = useState<Node[]>([]);
  const [loading, setLoading] = useState(false);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showSshModal, setShowSshModal] = useState(false);
  const [sshNode, setSshNode] = useState<Node | null>(null);
  const [sshConnecting, setSshConnecting] = useState(false);
  const [sshError, setSshError] = useState<string>('');
  const [sshOutput, setSshOutput] = useState<string>('');
  const [sshCommand, setSshCommand] = useState<string>('');
  const [sshConnected, setSshConnected] = useState(false);
  const [editingNode, setEditingNode] = useState<Node | null>(null);
  const [form] = Form.useForm();
  const [sshPollingInterval, setSshPollingInterval] = useState<ReturnType<typeof setInterval> | null>(null);

  const fetchNodes = async () => {
    setLoading(true);
    try {
      // 只获取基本节点信息，不等待SSH统计（快速加载）
      const nodesData = await nodesService.findAll();
      setNodes(nodesData);
    } catch (error) {
      console.error('获取节点列表失败:', error);
      message.error('获取节点列表失败');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNodes();
    const interval = setInterval(fetchNodes, 900000);
    return () => clearInterval(interval);
  }, []);

  const handleAdd = async (values: CreateNodeDto) => {
    try {
      const newNode = await nodesService.create(values);
      message.success('节点创建成功');
      setShowAddModal(false);
      form.resetFields();
      setNodes(prev => [newNode, ...prev]);
    } catch (error) {
      console.error('创建节点失败:', error);
      message.error('创建节点失败');
    }
  };

  const handleEdit = async (values: UpdateNodeDto) => {
    if (!editingNode) return;
    try {
      const updatedNode = await nodesService.update(editingNode.id, values);
      message.success('节点更新成功');
      setShowEditModal(false);
      setEditingNode(null);
      form.resetFields();
      setNodes(prev => prev.map(node => 
        node.id === editingNode.id ? { ...node, ...updatedNode } : node
      ));
    } catch (error) {
      console.error('更新节点失败:', error);
      message.error('更新节点失败');
    }
  };

  const openEditModal = (node: Node) => {
    setEditingNode(node);
    form.setFieldsValue({
      description: node.description || '',
      isWorkerEnabled: node.isWorkerEnabled ?? true,
      maxConcurrentDevices: node.maxConcurrentDevices || 2,
      sshUsername: node.sshUsername || '',
      sshPassword: '',
      sshPort: node.sshPort || 22,
      osType: node.osType || 'Linux',
      isDocker: node.isDocker ?? false,
      dockerContainerName: node.dockerContainerName || '',
    });
    setShowEditModal(true);
  };

  const openSshModal = (node: Node) => {
    if (node.osType !== 'Linux') {
      message.warning('SSH远程访问仅支持Linux主机');
      return;
    }
    if (!node.sshUsername || !node.sshPassword) {
      message.error('该节点未配置SSH凭据，无法连接');
      return;
    }
    setSshNode(node);
    setSshError('');
    setShowSshModal(true);
  };

  const handleSshConnect = async () => {
    if (!sshNode) return;
    setSshConnecting(true);
    setSshError('');
    try {
      // 创建SSH会话并获取初始shell输出
      const result = await nodesService.createSshSession(sshNode.id);
      if (result.success) {
        setSshOutput(result.output || '');
        setSshConnected(true);
        message.success('SSH连接成功');
        
        // 开始轮询获取会话输出
        const interval = setInterval(async () => {
          try {
            const outputResult = await nodesService.getSshSessionOutput(sshNode.id);
            if (outputResult.success && outputResult.output) {
              setSshOutput(prev => prev + outputResult.output);
            }
          } catch (error) {
            console.error('获取SSH会话输出失败:', error);
          }
        }, 500);
        
        setSshPollingInterval(interval);
      } else {
        setSshError('SSH连接失败');
      }
    } catch (error: any) {
      setSshError(error?.message || 'SSH连接失败');
    } finally {
      setSshConnecting(false);
    }
  };

  const handleSshCommandSubmit = async (command: string) => {
    if (!sshNode || !command.trim()) return;
    setSshConnecting(true);
    try {
      // 在会话中执行命令 - SSH服务器会自动回显命令，所以不需要手动添加
      await nodesService.executeInSshSession(sshNode.id, command);
      // 不需要手动处理输出，SSH服务器会自动回显到session中
      // 我们通过轮询或者服务端推送来获取更新的输出
    } catch (error: any) {
      console.error('SSH命令执行失败:', error);
    } finally {
      setSshConnecting(false);
    }
  };

  const handleSshModalClose = async () => {
    // 停止轮询
    if (sshPollingInterval) {
      clearInterval(sshPollingInterval);
      setSshPollingInterval(null);
    }
    
    if (sshNode && sshConnected) {
      try {
        await nodesService.closeSshSession(sshNode.id);
      } catch (error) {
        console.error('关闭SSH会话失败:', error);
      }
    }
    setShowSshModal(false);
    setSshNode(null);
    setSshError('');
    setSshOutput('');
    setSshConnected(false);
    setSshCommand('');
  };

  const handleStartWorker = async () => {
    if (!sshNode || !sshNode.masterIp) {
      message.error('请先配置Master节点IP地址');
      return;
    }
    setSshConnecting(true);
    try {
      // 模拟启动Worker的操作
      message.info(`正在启动Worker...`);
      message.info(`Master IP: ${sshNode.masterIp}`);
      message.info(`1. 修改 hdc_forwarder/worker/config.py 中的 REDIS_HOST 和 MASTER_HOST 为 ${sshNode.masterIp}`);
      message.info(`2. 在 hdc_forwarder 目录下执行 ./start.sh --worker`);
      message.success('Worker启动命令已执行（演示模式）');
    } catch (error: any) {
      setSshError(error?.message || '启动Worker失败');
    } finally {
      setSshConnecting(false);
    }
  };

  const handleDelete = async (id: number, name: string) => {
    Modal.confirm({
      title: '确认删除',
      content: `确定要删除节点 "${name}" 吗？`,
      okText: '删除',
      okType: 'danger',
      cancelText: '取消',
      onOk: async () => {
        try {
          await nodesService.remove(id);
          message.success('节点删除成功');
          setNodes(prev => prev.filter(node => node.id !== id));
        } catch (error) {
          console.error('删除节点失败:', error);
          message.error('删除节点失败');
        }
      },
    });
  };

  const handleHeartbeat = async (id: number) => {
    try {
      await nodesService.heartbeat(id);
      message.success('心跳发送成功');
      fetchNodes();
    } catch (error) {
      console.error('发送心跳失败:', error);
      message.error('发送心跳失败');
    }
  };

  const handleSetIdle = async (id: number) => {
    try {
      await nodesService.setIdle(id);
      message.success('节点已设置为空闲');
      fetchNodes();
    } catch (error) {
      console.error('设置空闲失败:', error);
      message.error('设置空闲失败');
    }
  };

  const handleSetBusy = async (id: number) => {
    try {
      await nodesService.setBusy(id);
      message.success('节点已设置为忙碌');
      fetchNodes();
    } catch (error) {
      console.error('设置忙碌失败:', error);
      message.error('设置忙碌失败');
    }
  };

  const columns = [
    {
      title: '主机名',
      dataIndex: 'hostname',
      key: 'hostname',
      width: 120,
      ellipsis: true,
    },
    {
      title: 'IP地址',
      dataIndex: 'ipAddress',
      key: 'ipAddress',
      width: 130,
    },
    {
      title: (
        <Tooltip title="0-100分，越高负载越小">
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <LineChartOutlined />
            评分
          </span>
        </Tooltip>
      ),
      dataIndex: 'loadScore',
      key: 'loadScore',
      width: 80,
      render: (score?: number) => (
        <Tag color={getLoadScoreColor(score)}>
          {score || '-'}
        </Tag>
      ),
    },
    {
      title: (
        <Tooltip title="CPU使用率">
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <DashboardOutlined />
            CPU
          </span>
        </Tooltip>
      ),
      dataIndex: 'cpuUsagePercent',
      key: 'cpuUsagePercent',
      width: 80,
      render: (val?: number) => {
        if (val === undefined || val === null) return '-';
        const color = val < 60 ? 'green' : val < 80 ? 'yellow' : 'red';
        return <Tag color={color}>{val}%</Tag>;
      },
    },
    {
      title: (
        <Tooltip title="可用/总内存">
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <DatabaseOutlined />
            内存（GB）
          </span>
        </Tooltip>
      ),
      dataIndex: 'totalMemoryBytes',
      key: 'memory',
      width: 120,
      render: (total?: bigint, record?: Node) => {
        if (!total) return '-';
        const used = record?.usedMemoryBytes;
        const available = used !== undefined ? total - used : undefined;
        if (available !== undefined) {
          return `${formatGB(available)} / ${formatGB(total)}`;
        }
        return formatGB(total);
      },
    },
    {
      title: (
        <Tooltip title="可用/总存储">
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <DatabaseOutlined />
            存储（GB）
          </span>
        </Tooltip>
      ),
      dataIndex: 'totalStorageBytes',
      key: 'storage',
      width: 120,
      render: (total?: bigint, record?: Node) => {
        if (!total) return '-';
        const used = record?.usedStorageBytes;
        const available = used !== undefined ? total - used : undefined;
        if (available !== undefined) {
          return `${formatGB(available)} / ${formatGB(total)}`;
        }
        return formatGB(total);
      },
    },
    {
      title: (
        <Tooltip title="操作系统类型">
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            系统
          </span>
        </Tooltip>
      ),
      dataIndex: 'osType',
      key: 'osType',
      width: 80,
      render: (osType?: string) => (
        <Tag color={osType === 'Windows' ? 'blue' : 'green'}>
          {osType || '-'}
        </Tag>
      ),
    },
    {
      title: (
        <Tooltip title="是否Docker环境">
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <DockerOutlined />
            Docker
          </span>
        </Tooltip>
      ),
      dataIndex: 'isDocker',
      key: 'isDocker',
      width: 80,
      render: (isDocker?: boolean) => (
        isDocker ? <Tag color="purple">是</Tag> : <Tag color="gray">否</Tag>
      ),
    },
    {
      title: (
        <Tooltip title="节点状态">
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <CiCircleOutlined />
            状态
          </span>
        </Tooltip>
      ),
      dataIndex: 'currentDeviceCount',
      key: 'status',
      width: 70,
      render: (current?: number, record?: Node) => {
        const max = record?.maxConcurrentDevices || 4;
        const isBusy = current !== undefined && current >= max;
        return (
          <Tag color={isBusy ? 'red' : 'green'}>
            {isBusy ? '忙碌' : '空闲'}
          </Tag>
        );
      },
    },
    {
      title: (
        <Tooltip title="并发任务数（当前/最大）">
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px' }}>
            <TeamOutlined />
            任务
          </span>
        </Tooltip>
      ),
      dataIndex: 'currentDeviceCount',
      key: 'currentDeviceCount',
      width: 80,
      render: (current?: number, record?: Node) => {
        const max = record?.maxConcurrentDevices || 4;
        if (max === 0) return '-';
        const isFull = current !== undefined && current >= max;
        return (
          <Tag color={isFull ? 'red' : 'green'}>
            {current !== undefined ? `${current}/${max}` : `-/${max}`}
          </Tag>
        );
      },
    },
    {
      title: '最后心跳',
      dataIndex: 'lastHeartbeat',
      key: 'lastHeartbeat',
      width: 150,
      render: (val: string) => val ? new Date(val).toLocaleString('zh-CN') : '-',
    },
    {
      title: '操作',
      key: 'actions',
      width: 240,
      render: (_, record: Node) => (
        <div style={{ display: 'flex', gap: '4px', flexWrap: 'nowrap' }}>
          <Button
            icon={<CodeOutlined />}
            size="small"
            onClick={() => openSshModal(record)}
            title="远程访问"
            disabled={record.osType !== 'Linux'}
          />
          <Button
            icon={<HeartOutlined />}
            size="small"
            onClick={() => handleHeartbeat(record.id)}
            title="心跳"
          />
          <Button
            icon={<EditOutlined />}
            size="small"
            onClick={() => openEditModal(record)}
            title="编辑"
          />
          <Button
            icon={<DeleteOutlined />}
            size="small"
            danger
            onClick={() => handleDelete(record.id, record.hostname)}
            title="删除"
          />
        </div>
      ),
    },
  ];

  return (
    <div className="nodes-page" style={{ padding: '20px' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <h2 style={{ margin: 0 }}>节点管理</h2>
        <div style={{ display: 'flex', gap: '10px' }}>
          <Button
            icon={<PlusOutlined />}
            type="primary"
            onClick={() => setShowAddModal(true)}
          >
            添加节点
          </Button>
        </div>
      </div>

      <Table
        dataSource={nodes}
        rowKey="id"
        loading={loading}
        size="small"
        columns={columns}
      />

      <Modal
        title="添加节点"
        open={showAddModal}
        onCancel={() => {
          setShowAddModal(false);
          form.resetFields();
        }}
        footer={null}
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleAdd}
        >
          <Form.Item
            name="hostname"
            label="主机名"
            rules={[{ required: true, message: '请输入主机名' }]}
          >
            <Input placeholder="请输入主机名" />
          </Form.Item>
          <Form.Item
            name="ipAddress"
            label="IP地址"
            rules={[
              { required: true, message: '请输入IP地址' },
              { pattern: /^(\d{1,3}\.){3}\d{1,3}$/, message: '请输入有效的IP地址' },
            ]}
          >
            <Input placeholder="请输入IP地址" />
          </Form.Item>
          <Form.Item
            name="description"
            label="描述"
          >
            <Input.TextArea placeholder="请输入节点描述" rows={2} />
          </Form.Item>
          <Form.Item
            name="isMasterNode"
            label="节点类型"
            valuePropName="checked"
            initialValue={false}
          >
            <Switch checkedChildren="Master" unCheckedChildren="Worker" />
          </Form.Item>
          <Form.Item noStyle shouldUpdate={(prevValues, currentValues) => prevValues.isMasterNode !== currentValues.isMasterNode}>
            {({ getFieldValue }) =>
              !getFieldValue('isMasterNode') ? (
                <Form.Item
                  name="masterIp"
                  label="Master节点IP"
                  tooltip="Worker节点所属的Master节点IP地址（可选）"
                >
                  <Input placeholder="请输入Master节点IP地址（可选）" />
                </Form.Item>
              ) : null
            }
          </Form.Item>
          <Form.Item
            name="isWorkerEnabled"
            label="启用Worker功能"
            valuePropName="checked"
            initialValue={true}
            tooltip="启用后该节点可作为Worker接收任务分发"
          >
            <Switch />
          </Form.Item>
          <Form.Item
            name="maxConcurrentDevices"
            label="最大并发设备数"
            initialValue={4}
            tooltip="该Worker节点同时支持的设备数量"
          >
            <InputNumber min={1} max={32} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="sshUsername"
            label="SSH用户名"
          >
            <Input placeholder="请输入SSH用户名（可选）" />
          </Form.Item>
          <Form.Item
            name="sshPassword"
            label="SSH密码"
          >
            <Input.Password placeholder="请输入SSH密码（可选）" />
          </Form.Item>
          <Form.Item
            name="sshPort"
            label="SSH端口"
            initialValue={22}
          >
            <InputNumber min={1} max={65535} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="osType"
            label="操作系统类型"
            initialValue="Linux"
            rules={[{ required: true, message: '请选择操作系统类型' }]}
          >
            <Select placeholder="请选择操作系统类型">
              <Select.Option value="Linux">Linux</Select.Option>
              <Select.Option value="Windows">Windows</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item
            name="isDocker"
            label="Docker环境"
            valuePropName="checked"
            initialValue={false}
            tooltip="是否运行在Docker容器中"
          >
            <Switch />
          </Form.Item>
          <Form.Item
            name="dockerContainerName"
            label="Docker容器名称"
            tooltip="如果是Docker环境，请输入容器名称"
          >
            <Input placeholder="例如：robot" />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Button onClick={() => { setShowAddModal(false); form.resetFields(); }}>
              取消
            </Button>
            <Button type="primary" htmlType="submit" style={{ marginLeft: '8px' }}>
              确定
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="编辑节点"
        open={showEditModal}
        onCancel={() => {
          setShowEditModal(false);
          setEditingNode(null);
          form.resetFields();
        }}
        footer={null}
        width={600}
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleEdit}
        >
          <Form.Item
            name="description"
            label="描述"
          >
            <Input.TextArea placeholder="请输入节点描述" rows={2} />
          </Form.Item>
          {editingNode && !editingNode.isMasterNode && (
            <>
              <Form.Item
                name="isWorkerEnabled"
                label="启用Worker功能"
                valuePropName="checked"
                initialValue={editingNode.isWorkerEnabled ?? true}
                tooltip="启用后该节点可作为Worker接收任务分发"
              >
                <Switch />
              </Form.Item>
              <Form.Item
                name="maxConcurrentDevices"
                label="最大并发设备数"
                initialValue={editingNode.maxConcurrentDevices || 2}
                tooltip="该Worker节点同时支持的设备数量"
              >
                <InputNumber min={1} max={32} style={{ width: '100%' }} />
              </Form.Item>
            </>
          )}
          <Form.Item
            name="sshUsername"
            label="SSH用户名"
            rules={[{ required: true, message: '请输入SSH用户名' }]}
          >
            <Input placeholder="请输入SSH用户名" />
          </Form.Item>
          <Form.Item
            name="sshPassword"
            label="SSH密码"
          >
            <Input.Password placeholder="请输入SSH密码（不修改请留空）" />
          </Form.Item>
          <Form.Item
            name="sshPort"
            label="SSH端口"
          >
            <InputNumber min={1} max={65535} style={{ width: '100%' }} />
          </Form.Item>
          <Form.Item
            name="osType"
            label="操作系统类型"
            rules={[{ required: true, message: '请选择操作系统类型' }]}
          >
            <Select placeholder="请选择操作系统类型">
              <Select.Option value="Linux">Linux</Select.Option>
              <Select.Option value="Windows">Windows</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item
            name="isDocker"
            label="Docker环境"
            valuePropName="checked"
            tooltip="是否运行在Docker容器中"
          >
            <Switch />
          </Form.Item>
          <Form.Item
            name="dockerContainerName"
            label="Docker容器名称"
            tooltip="如果是Docker环境，请输入容器名称"
          >
            <Input placeholder="例如：robot" />
          </Form.Item>
          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Button onClick={() => { setShowEditModal(false); setEditingNode(null); form.resetFields(); }}>
              取消
            </Button>
            <Button type="primary" htmlType="submit" style={{ marginLeft: '8px' }}>
              确定
            </Button>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title={
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <CodeOutlined />
            <span>SSH远程访问 - {sshNode?.hostname}</span>
          </div>
        }
        open={showSshModal}
        onCancel={handleSshModalClose}
        footer={[
          <Button key="close" onClick={handleSshModalClose}>
            关闭
          </Button>,
          <Button key="connect" type="primary" loading={sshConnecting} onClick={handleSshConnect} disabled={sshConnected}>
            连接
          </Button>,
          <Button 
            key="startWorker" 
            type="primary" 
            loading={sshConnecting} 
            onClick={handleStartWorker}
            disabled={!sshNode?.masterIp}
            title="启动worker需要先配置Master IP"
          >
            启动Worker
          </Button>,
        ]}
        width={800}
      >
        {sshNode && (
          <div>
            <Alert
              title="SSH连接信息"
              description={
                <div>
                  <p><strong>主机:</strong> {sshNode.ipAddress}:{sshNode.sshPort}</p>
                  <p><strong>用户:</strong> {sshNode.sshUsername}</p>
                  <p><strong>操作系统:</strong> {sshNode.osType}</p>
                  {sshNode.isDocker && <p><strong>Docker容器:</strong> {sshNode.dockerContainerName}</p>}
                </div>
              }
              type="info"
              showIcon
              style={{ marginBottom: '16px' }}
            />
            {sshError && (
              <Alert
                title="连接错误"
                description={sshError}
                type="error"
                showIcon
                style={{ marginBottom: '16px' }}
              />
            )}
            <div style={{
              backgroundColor: '#0d1117',
              color: '#c9d1d9',
              padding: '12px',
              borderRadius: '6px',
              fontFamily: '"SF Mono", "Monaco", "Inconsolata", "Roboto Mono", "Ubuntu Mono", monospace',
              minHeight: '350px',
              maxHeight: '450px',
              overflowY: 'auto',
              whiteSpace: 'pre-wrap',
              wordBreak: 'break-all',
              fontSize: '14px',
              lineHeight: '1.5',
            }}>
              {!sshConnected ? (
                <div style={{ color: '#8b949e' }}>
                  <div># 点击"连接"按钮建立SSH连接</div>
                  <div># 安装环境：</div>
                  <div>git clone ssh://git@codehub-dg-y.huawei.com:2222/HongmengOS/Other/kernel-devflow.git</div>
                  <div>cd kernel-devflow</div>
                  <div>pip install -r requirements.txt</div>
                </div>
              ) : (
                <div>
                  <div style={{ color: '#58a6ff' }}>{sshOutput}</div>
                  {!sshConnecting && (
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                      <span style={{ color: '#3fb950' }}>$</span>
                      <span 
                        contentEditable
                        suppressContentEditableWarning
                        style={{
                          outline: 'none',
                          minWidth: '200px',
                          caretColor: '#c9d1d9',
                        }}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            const target = e.target as HTMLElement;
                            const command = target.innerText.trim();
                            if (command) {
                              handleSshCommandSubmit(command);
                              target.innerText = '';
                            }
                          }
                        }}
                      />
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

export default NodesPage;