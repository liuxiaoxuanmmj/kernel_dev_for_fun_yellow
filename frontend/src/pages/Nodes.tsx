import { useState, useEffect, useRef, useCallback } from 'react';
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
import { io, type Socket } from 'socket.io-client';
import { Terminal } from '@xterm/xterm';
import { FitAddon } from '@xterm/addon-fit';
import '@xterm/xterm/css/xterm.css';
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
  const [sshConnected, setSshConnected] = useState(false);
  const [editingNode, setEditingNode] = useState<Node | null>(null);
  const [form] = Form.useForm();
  const socketRef = useRef<Socket | null>(null);
  const termRef = useRef<Terminal | null>(null);
  const fitAddonRef = useRef<FitAddon | null>(null);
  const termContainerRef = useRef<HTMLDivElement | null>(null);
  const sshSessionIdRef = useRef<string>('');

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

  // 组件卸载时清理WebSocket连接
  useEffect(() => {
    return () => {
      if (socketRef.current) {
        socketRef.current.disconnect();
        socketRef.current = null;
      }
    };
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

  const openSshModal = useCallback(async (node: Node) => {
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
    setSshConnected(false);
    sshSessionIdRef.current = '';
    setShowSshModal(true);

    // 延迟初始化 xterm.js，等 Modal DOM 渲染完成
    setTimeout(() => {
      if (!termContainerRef.current) return;

      // 创建 xterm.js 终端
      const term = new Terminal({
        cursorBlink: true,
        fontSize: 14,
        fontFamily: '"SF Mono", "Monaco", "Inconsolata", "Roboto Mono", "Ubuntu Mono", monospace',
        theme: {
          background: '#0d1117',
          foreground: '#c9d1d9',
          cursor: '#c9d1d9',
          selectionBackground: '#264f78',
        },
        rows: 24,
        cols: 80,
      });
      
      const fitAddon = new FitAddon();
      term.loadAddon(fitAddon);
      term.open(termContainerRef.current);
      fitAddon.fit();

      termRef.current = term;
      fitAddonRef.current = fitAddon;

      // 自动连接SSH
      setSshConnecting(true);
      try {
        const protocol = window.location.protocol === 'https:' ? 'https:' : 'http:';
        const host = window.location.host;
        
        const socket = io(`${protocol}//${host}`, {
          path: '/wssh',
          transports: ['websocket'],
        });
        
        socketRef.current = socket;
        
        socket.on('connect', () => {
          console.log('WebSocket连接成功');
        });
        
        socket.on('ssh_connected', (data: { success: boolean; sessionId: string }) => {
          if (data.success) {
            sshSessionIdRef.current = data.sessionId;
            setSshConnected(true);
          }
          setSshConnecting(false);
        });
        
        socket.on('output', (data: { sessionId: string; data: string }) => {
          if (termRef.current) {
            termRef.current.write(data.data);
          }
        });
        
        socket.on('ssh_error', (data: { message: string }) => {
          setSshError(data.message);
          setSshConnecting(false);
          if (termRef.current) {
            termRef.current.write(`\r\n\x1b[31m错误: ${data.message}\x1b[0m\r\n`);
          }
        });
        
        socket.on('ssh_close', () => {
          setSshConnected(false);
          sshSessionIdRef.current = '';
          if (termRef.current) {
            termRef.current.write('\r\n\x1b[33m连接已关闭\x1b[0m\r\n');
          }
        });
        
        socket.on('disconnect', () => {
          console.log('WebSocket断开连接');
          setSshConnected(false);
          sshSessionIdRef.current = '';
        });

        // 终端输入直接发送到 SSH - 使用函数避免闭包陷阱
        term.onData((data: string) => {
          const currentSessionId = sshSessionIdRef.current;
          if (socketRef.current && currentSessionId) {
            socketRef.current.emit('input', { sessionId: currentSessionId, data });
          }
        });

        // 终端尺寸变化通知后端
        term.onResize(({ cols, rows }) => {
          if (socketRef.current) {
            socketRef.current.emit('resize', { cols, rows });
          }
        });
        
        socket.emit('ssh_connect', {
          nodeId: node.id.toString(),
          ipAddress: node.ipAddress,
          port: node.sshPort || 22,
          username: node.sshUsername || '',
          password: node.sshPassword || '',
        });
      } catch (error: any) {
        setSshError(error?.message || 'SSH连接失败');
        setSshConnecting(false);
      }
    }, 100);
  }, []);

  const handleSshModalClose = useCallback(async () => {
    // 关闭WebSocket连接 - 使用ref避免闭包陷阱
    if (socketRef.current) {
      const currentSessionId = sshSessionIdRef.current;
      if (currentSessionId) {
        socketRef.current.emit('ssh_disconnect', { sessionId: currentSessionId });
      }
      socketRef.current.disconnect();
      socketRef.current = null;
    }
    
    // 销毁终端
    if (termRef.current) {
      termRef.current.dispose();
      termRef.current = null;
    }
    fitAddonRef.current = null;
    
    setShowSshModal(false);
    setSshNode(null);
    setSshError('');
    setSshConnected(false);
    sshSessionIdRef.current = '';
  }, []);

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
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', paddingRight: '32px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <CodeOutlined />
              <span>SSH远程访问 - {sshNode?.hostname}</span>
            </div>
            <Space style={{ marginRight: '8px' }}>
              <Button
                size="small"
                type="default"
                disabled={!sshConnected}
                title="拉取代码到 /home/worker 目录"
                onClick={() => {
                  if (socketRef.current && sshSessionIdRef.current) {
                    // 创建 /home/worker 目录并进入，然后拉取代码
                    const cmd = `mkdir -p /home/worker && cd /home/worker && if [ -d "kernel-devflow" ]; then echo "代码已存在，跳过拉取"; else echo "开始拉取代码..."; git clone https://codehub-dg-y.huawei.com/HongMengOS/Other/kernel-devflow.git || { echo "拉取失败，请手动配置git凭证后重试："; echo "1. 配置git凭证: git config --global credential.helper store"; echo "2. 手动拉取: cd /home/worker && git clone https://codehub-dg-y.huawei.com/HongMengOS/Other/kernel-devflow.git"; }; fi\n`;
                    socketRef.current.emit('input', { sessionId: sshSessionIdRef.current, data: cmd });
                  }
                }}
              >
                拉取代码
              </Button>
              <Button
                size="small"
                type="primary"
                disabled={!sshConnected || !sshNode?.masterIp}
                title={!sshNode?.masterIp ? '请先配置Master IP' : '启动Worker'}
                onClick={() => {
                  if (socketRef.current && sshSessionIdRef.current && sshNode?.masterIp) {
                    // 启动Worker
                    const cmd = `cd /home/worker/kernel-devflow/hdc_forwarder && ./start.sh --worker --redis-host ${sshNode.masterIp} --master-host ${sshNode.masterIp}\n`;
                    socketRef.current.emit('input', { sessionId: sshSessionIdRef.current, data: cmd });
                  }
                }}
              >
                启动Worker
              </Button>
            </Space>
          </div>
        }
        open={showSshModal}
        onCancel={handleSshModalClose}
        footer={null}
        width={820}
        styles={{ body: { padding: '12px' } }}
      >
        {sshNode && (
          <div>
            {sshError && (
              <Alert
                title="连接错误"
                description={sshError}
                type="error"
                showIcon
                style={{ marginBottom: '12px' }}
              />
            )}
            {sshConnecting && (
              <div style={{ 
                color: '#8b949e', 
                padding: '8px',
                fontSize: '14px',
              }}>
                正在连接 {sshNode.ipAddress}:{sshNode.sshPort} ...
              </div>
            )}
            <div 
              ref={termContainerRef}
              style={{ 
                width: '100%',
                height: '460px',
                backgroundColor: '#0d1117',
                borderRadius: '6px',
              }}
            />
          </div>
        )}
      </Modal>
    </div>
  );
}

export default NodesPage;