import { useState, useEffect, useCallback } from 'react';
import {
  Table,
  Button,
  Input,
  Modal,
  Form,
  message,
  Popconfirm,
  Space,
  Empty,
  Card,
  Tag,
} from 'antd';
import {
  PlusOutlined,
  SearchOutlined,
  EditOutlined,
  DeleteOutlined,
  TagsOutlined,
} from '@ant-design/icons';
import {
  problemTagService,
  ProblemTag,
  CreateProblemTagData,
  UpdateProblemTagData,
} from '../../services/problemTag.service';
import type { ColumnsType } from 'antd/es/table';
import { useTheme } from '../../hooks/useTheme';
import './styles.css';

interface FormData {
  name: string;
  description?: string;
}

function ProblemTags() {
  const { theme } = useTheme();
  const [tags, setTags] = useState<ProblemTag[]>([]);
  const [loading, setLoading] = useState(false);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [keyword, setKeyword] = useState('');
  const [searchKeyword, setSearchKeyword] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [modalTitle, setModalTitle] = useState('');
  const [editingTag, setEditingTag] = useState<ProblemTag | null>(null);
  const [form] = Form.useForm<FormData>();
  const [submitLoading, setSubmitLoading] = useState(false);

  // 获取标签列表
  const fetchTags = useCallback(async () => {
    setLoading(true);
    try {
      const result = await problemTagService.getProblemTags({
        keyword: searchKeyword || undefined,
        page,
        pageSize,
      });
      setTags(result.data);
      setTotal(result.total);
    } catch (error) {
      message.error('获取标签列表失败');
      console.error(error);
    } finally {
      setLoading(false);
    }
  }, [searchKeyword, page, pageSize]);

  useEffect(() => {
    fetchTags();
  }, [fetchTags]);

  // 搜索处理
  const handleSearch = () => {
    setSearchKeyword(keyword);
    setPage(1);
  };

  // 重置搜索
  const handleReset = () => {
    setKeyword('');
    setSearchKeyword('');
    setPage(1);
  };

  // 打开创建模态框
  const openCreateModal = () => {
    setEditingTag(null);
    setModalTitle('创建标签');
    form.resetFields();
    setModalVisible(true);
  };

  // 打开编辑模态框
  const openEditModal = (tag: ProblemTag) => {
    setEditingTag(tag);
    setModalTitle('编辑标签');
    form.setFieldsValue({
      name: tag.name,
      description: tag.description,
    });
    setModalVisible(true);
  };

  // 提交表单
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
      fetchTags();
    } catch (error: any) {
      const errorMsg = error.response?.data?.message || '操作失败';
      message.error(errorMsg);
    } finally {
      setSubmitLoading(false);
    }
  };

  // 删除标签
  const handleDelete = async (id: string) => {
    try {
      await problemTagService.deleteProblemTag(id);
      message.success('标签删除成功');
      fetchTags();
    } catch (error: any) {
      const errorMsg = error.response?.data?.message || '删除失败';
      message.error(errorMsg);
    }
  };

  // 表格列定义
  const columns: ColumnsType<ProblemTag> = [
    {
      title: '标签名称',
      dataIndex: 'name',
      key: 'name',
      width: 200,
      render: (text) => (
        <Tag 
          icon={<TagsOutlined />} 
          className={`problem-tag-item ${theme}`}
        >
          {text}
        </Tag>
      ),
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
      render: (text) => (
        <span className={`tag-description-cell ${theme}`}>
          {text || '-'}
        </span>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      align: 'center',
      fixed: 'right',
      render: (_, record) => (
        <Space size="small">
          <Button
            type="link"
            size="small"
            icon={<EditOutlined />}
            onClick={() => openEditModal(record)}
            className={`action-btn-edit ${theme}`}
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
            <Button
              type="link"
              size="small"
              danger
              icon={<DeleteOutlined />}
              className={`action-btn-delete ${theme}`}
            >
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <div className={`problem-tags-container ${theme}`}>
      {/* 页面头部 */}
      <div className={`page-header-section ${theme}`}>
        <div className="page-title-wrapper">
          <div className={`page-title-icon-wrapper ${theme}`}>
            <TagsOutlined className="page-title-icon" />
          </div>
          <h1 className={`page-title ${theme}`}>问题标签管理</h1>
        </div>
        <Button
          type="primary"
          icon={<PlusOutlined />}
          onClick={openCreateModal}
          className={`create-btn ${theme}`}
          size="large"
        >
          创建标签
        </Button>
      </div>

      {/* 搜索区域 */}
      <Card 
        className={`search-card ${theme}`} 
        variant="borderless"
      >
        <Space size="middle" wrap className="search-space">
          <Input
            placeholder="搜索标签名称"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onPressEnter={handleSearch}
            prefix={<SearchOutlined className={`search-input-icon ${theme}`} />}
            allowClear
            className={`search-input ${theme}`}
            size="large"
          />
          <Button
            type="primary"
            onClick={handleSearch}
            icon={<SearchOutlined />}
            className={`search-btn ${theme}`}
            size="large"
          >
            搜索
          </Button>
          <Button
            onClick={handleReset}
            className={`reset-btn ${theme}`}
            size="large"
          >
            重置
          </Button>
        </Space>
      </Card>

      {/* 表格区域 */}
      <Card 
        className={`table-card ${theme}`} 
        variant="borderless"
      >
        <Table
          columns={columns}
          dataSource={tags}
          rowKey="id"
          loading={loading}
          scroll={{ x: 800 }}
          pagination={{
            current: page,
            pageSize,
            total,
            showSizeChanger: true,
            showQuickJumper: true,
            showTotal: (t) => `共 ${t} 条`,
            pageSizeOptions: ['10', '20', '50', '100'],
            onChange: (newPage, newPageSize) => {
              setPage(newPage);
              if (newPageSize) setPageSize(newPageSize);
            },
          }}
          className={`problem-tags-table ${theme}`}
          locale={{
            emptyText: (
              <Empty
                image={
                  <div className={`empty-icon-wrapper ${theme}`}>
                    <TagsOutlined className="empty-icon" />
                  </div>
                }
                description={
                  <div className="empty-text-wrapper">
                    <p className={`empty-title ${theme}`}>暂无问题标签</p>
                    <p className={`empty-subtitle ${theme}`}>
                      {searchKeyword
                        ? '没有找到匹配的标签，请尝试其他关键词'
                        : '点击右上角按钮创建第一个标签'}
                    </p>
                  </div>
                }
              />
            ),
          }}
        />
      </Card>

      {/* 创建/编辑模态框 */}
      <Modal
        title={modalTitle}
        open={modalVisible}
        onCancel={() => setModalVisible(false)}
        footer={null}
        destroyOnHidden
        width={480}
        className={`tag-modal ${theme}`}
        centered
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          className={`tag-form ${theme}`}
        >
          <Form.Item
            name="name"
            label="标签名称"
            rules={[
              { required: true, message: '请输入标签名称' },
              { max: 50, message: '标签名称最多50个字符' },
            ]}
          >
            <Input 
              placeholder="请输入标签名称" 
              size="large" 
              className={`form-input ${theme}`}
            />
          </Form.Item>

          <Form.Item
            name="description"
            label="描述"
            rules={[{ max: 200, message: '描述最多200个字符' }]}
          >
            <Input.TextArea
              rows={3}
              placeholder="请输入描述（可选）"
              showCount
              maxLength={200}
              size="large"
              className={`form-textarea ${theme}`}
            />
          </Form.Item>

          <Form.Item className="form-footer">
            <Space>
              <Button
                onClick={() => setModalVisible(false)}
                size="large"
                className={`cancel-btn ${theme}`}
              >
                取消
              </Button>
              <Button
                type="primary"
                htmlType="submit"
                loading={submitLoading}
                size="large"
                className={`submit-btn ${theme}`}
              >
                确定
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}

export default ProblemTags;
