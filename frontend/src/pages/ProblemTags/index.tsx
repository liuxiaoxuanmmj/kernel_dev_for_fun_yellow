import { useState, useEffect, useRef, useCallback } from 'react';
import { Table, Button, Input, Modal, Form, message, Popconfirm, Space } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import {
  problemTagService,
  ProblemTag,
  CreateProblemTagData,
  UpdateProblemTagData,
} from '../../services/problemTag.service';
import { useTheme } from '../../hooks/useTheme';
import './styles.css';

interface FormData {
  name: string;
  description?: string;
}

function ProblemTags() {
  const { theme } = useTheme();
  const [tags, setTags] = useState<ProblemTag[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [loading, setLoading] = useState(false);
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTag, setEditingTag] = useState<ProblemTag | null>(null);
  const [form] = Form.useForm<FormData>();
  const [submitLoading, setSubmitLoading] = useState(false);
  const isFirstRender = useRef(true);
  const isFetching = useRef(false);
  const lastRequestParams = useRef('');

  const fetchTags = useCallback(
    async (currentPage: number, currentPageSize: number) => {
      const requestSignature = JSON.stringify({
        page: currentPage,
        pageSize: currentPageSize,
      });

      if (isFetching.current && requestSignature === lastRequestParams.current) {
        return;
      }

      lastRequestParams.current = requestSignature;
      isFetching.current = true;

      setLoading(true);
      try {
        const result = await problemTagService.getProblemTags({
          page: currentPage,
          pageSize: currentPageSize,
        });
        setTags(result.data);
        setTotal(result.total);
      } catch (error) {
        message.error('获取标签列表失败');
        console.error(error);
      } finally {
        setLoading(false);
        isFetching.current = false;
      }
    },
    []
  );

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      fetchTags(1, pageSize);
      return;
    }
    fetchTags(page, pageSize);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, pageSize]);

  const handlePaginationChange = (newPage: number, newPageSize: number) => {
    if (newPageSize !== pageSize) {
      setPageSize(newPageSize);
      setPage(1);
    } else {
      setPage(newPage);
    }
  };

  const openCreateModal = () => {
    setEditingTag(null);
    form.resetFields();
    setModalVisible(true);
  };

  const openEditModal = (tag: ProblemTag) => {
    setEditingTag(tag);
    form.setFieldsValue({
      name: tag.name,
      description: tag.description,
    });
    setModalVisible(true);
  };

  const handleSubmit = async (values: FormData) => {
    setSubmitLoading(true);
    try {
      if (editingTag) {
        await problemTagService.updateProblemTag(
          editingTag.id,
          values as UpdateProblemTagData
        );
        message.success('标签更新成功');
      } else {
        await problemTagService.createProblemTag(values as CreateProblemTagData);
        message.success('标签创建成功');
      }
      setModalVisible(false);
      fetchTags(page, pageSize);
    } catch (error: any) {
      const errorMsg = error.response?.data?.message || '操作失败';
      message.error(errorMsg);
    } finally {
      setSubmitLoading(false);
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await problemTagService.deleteProblemTag(id);
      message.success('标签删除成功');
      fetchTags(page, pageSize);
    } catch (error: any) {
      const errorMsg = error.response?.data?.message || '删除失败';
      message.error(errorMsg);
    }
  };

  const renderSkeleton = () => (
    <div className="skeleton-wrapper">
      {[...Array(5)].map((_, index) => (
        <div
          key={index}
          className="skeleton-row"
          style={{ animationDelay: `${index * 0.1}s` }}
        >
          <div className="skeleton-cell" style={{ width: '20%' }} />
          <div className="skeleton-cell" style={{ width: '60%' }} />
          <div className="skeleton-cell" style={{ width: '20%' }} />
        </div>
      ))}
    </div>
  );

  const renderEmptyState = () => (
    <div className="empty-state">
      <svg
        className="empty-state-icon"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
      >
        <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
        <line x1="7" y1="7" x2="7.01" y2="7" />
      </svg>
      <h3 className="empty-state-title">暂无问题标签</h3>
      <p className="empty-state-description">
        系统中还没有问题标签，点击下方按钮创建第一个标签
      </p>
      <button className="empty-state-btn" onClick={openCreateModal}>
        <PlusOutlined />
        <span>创建标签</span>
      </button>
    </div>
  );

  const columns = [
    {
      title: '标签名称',
      dataIndex: 'name',
      key: 'name',
      width: 200,
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      render: (text: string) => text || '-',
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      render: (_: any, record: ProblemTag) => (
        <Space>
          <Button
            type="link"
            icon={<EditOutlined />}
            onClick={() => openEditModal(record)}
          >
            编辑
          </Button>
          <Popconfirm
            title="确认删除"
            description={`确定要删除标签 "${record.name}" 吗？`}
            onConfirm={() => handleDelete(record.id)}
            okText="确定"
            cancelText="取消"
          >
            <Button type="link" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className={`problem-tags-container ${theme}`}>
      <div className="problem-tags-header">
        <div className="problem-tags-header-left">
          <svg
            className="problem-tags-header-icon"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
          >
            <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" />
            <line x1="7" y1="7" x2="7.01" y2="7" />
          </svg>
          <h1 className="problem-tags-title">问题标签管理</h1>
        </div>
        <div className="problem-tags-header-actions">
          <button className="add-tag-btn" onClick={openCreateModal}>
            <PlusOutlined />
            <span>创建标签</span>
          </button>
        </div>
      </div>

      <div className="problem-tags-table-wrapper">
        {loading ? (
          renderSkeleton()
        ) : (
          <Table
            className="problem-tags-table"
            columns={columns}
            dataSource={tags}
            rowKey="id"
            size="small"
            loading={false}
            scroll={{ x: 800, y: 'calc(100vh - 380px)' }}
            pagination={{
              current: page,
              pageSize: pageSize,
              total: total,
              showSizeChanger: true,
              showTotal: (total) => `共 ${total} 条`,
              pageSizeOptions: ['10', '20', '50', '100'],
              onChange: handlePaginationChange,
            }}
            locale={{ emptyText: renderEmptyState() }}
          />
        )}
      </div>

      <Modal
        className="problem-tags-modal"
        title={null}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        width={520}
      >
        <Form form={form} layout="vertical" onFinish={handleSubmit}>
          <Form.Item
            label="标签名称"
            name="name"
            rules={[
              { required: true, message: '请输入标签名称' },
              { max: 50, message: '标签名称最多50个字符' },
            ]}
          >
            <Input placeholder="请输入标签名称" />
          </Form.Item>

          <Form.Item
            label="描述"
            name="description"
            rules={[{ max: 200, message: '描述最多200个字符' }]}
          >
            <Input.TextArea
              rows={3}
              placeholder="请输入描述（可选）"
              showCount
              maxLength={200}
            />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0, marginTop: 24 }}>
            <Button
              type="primary"
              htmlType="submit"
              block
              loading={submitLoading}
            >
              {editingTag ? '更新' : '创建'}
            </Button>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default ProblemTags;
