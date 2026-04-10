import { useState, useRef } from 'react';
import { Button, Modal, Form, Input, message, Popconfirm, Space } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import { ProTable } from '@ant-design/pro-components';
import type { ProColumns, ActionType } from '@ant-design/pro-components';
import {
  problemTagService,
  ProblemTag,
  CreateProblemTagData,
  UpdateProblemTagData,
} from '../services/problemTag.service';

interface FormData {
  name: string;
  description?: string;
}

function ProblemTags() {
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTag, setEditingTag] = useState<ProblemTag | null>(null);
  const [form] = Form.useForm<FormData>();
  const [submitLoading, setSubmitLoading] = useState(false);
  const actionRef = useRef<ActionType>(null);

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
      actionRef.current?.reload();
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
      actionRef.current?.reload();
    } catch (error: any) {
      const errorMsg = error.response?.data?.message || '删除失败';
      message.error(errorMsg);
    }
  };

  const columns: ProColumns<ProblemTag>[] = [
    {
      title: '标签名称',
      dataIndex: 'name',
      key: 'name',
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
      render: (_, record) => (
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
    <div style={{ padding: 24 }}>
      <ProTable<ProblemTag>
        columns={columns}
        actionRef={actionRef}
        rowKey="id"
        headerTitle="问题标签管理"
        toolBarRender={() => [
          <Button
            key="create"
            type="primary"
            icon={<PlusOutlined />}
            onClick={openCreateModal}
          >
            创建标签
          </Button>,
        ]}
        request={async (params) => {
          const { current, pageSize } = params;
          try {
            const result = await problemTagService.getProblemTags({
              page: current,
              pageSize: pageSize,
            });
            return {
              data: result.data,
              total: result.total,
              success: true,
            };
          } catch (error) {
            message.error('获取标签列表失败');
            return {
              data: [],
              total: 0,
              success: false,
            };
          }
        }}
        pagination={{
          defaultPageSize: 10,
          showSizeChanger: true,
          pageSizeOptions: ['10', '20', '50', '100'],
        }}
        search={false}
        options={{
          reload: true,
          density: true,
          setting: true,
        }}
      />

      <Modal
        title={editingTag ? '编辑标签' : '创建标签'}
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
